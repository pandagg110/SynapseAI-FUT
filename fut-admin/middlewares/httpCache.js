const { buildCacheKey, readCacheJson, writeCacheJson, getCacheTTL, getNamespaceVersion, bumpNamespaceVersion } = require('../utils/redisCache');

const CACHEABLE_READ_PATHS = new Set([
  '/api/booth/list',
  '/api/booth/popular'
]);
const inflightRequestMap = new Map();
const localResponseCache = new Map();
const LOCAL_CACHE_MAX_ENTRIES = 5000;

function getLocalCache(cacheKey) {
  const item = localResponseCache.get(cacheKey);
  if (!item) {
    return null;
  }
  if (item.expireAt <= Date.now()) {
    localResponseCache.delete(cacheKey);
    return null;
  }
  return item.value;
}

function setLocalCache(cacheKey, value, ttlSeconds) {
  if (localResponseCache.size >= LOCAL_CACHE_MAX_ENTRIES) {
    const firstKey = localResponseCache.keys().next().value;
    if (firstKey) {
      localResponseCache.delete(firstKey);
    }
  }
  localResponseCache.set(cacheKey, {
    value,
    expireAt: Date.now() + ttlSeconds * 1000
  });
}

function isApiPath(path) {
  return path.startsWith('/api/');
}

function isWriteMethod(method) {
  return ['POST', 'PUT', 'PATCH', 'DELETE'].includes(method);
}

function isCacheableRequest(method, path) {
  return method === 'GET' && CACHEABLE_READ_PATHS.has(path);
}

function getNamespace(path) {
  const seg = path.split('/').filter(Boolean);
  if (seg.length < 2) {
    return 'api';
  }
  if (seg[1] === 'admin' && seg[2]) {
    return `admin_${seg[2]}`;
  }
  return seg[1];
}

function getUserScope(ctx) {
  const user = ctx.state?.user;
  if (!user) {
    return 'public';
  }
  if (user.admin_id) {
    return `admin:${user.admin_id}`;
  }
  if (user.user_id) {
    return `user:${user.user_id}`;
  }
  return 'public';
}

function shouldPersistResponse(ctx) {
  if (!ctx.body) {
    return false;
  }
  if (typeof ctx.body === 'string') {
    return true;
  }
  if (ctx.body && typeof ctx.body === 'object') {
    if (ctx.body.code === 500) {
      return false;
    }
    return true;
  }
  return false;
}

function isBusinessSuccess(ctx) {
  if (!ctx.body || typeof ctx.body !== 'object') {
    return ctx.status >= 200 && ctx.status < 300;
  }
  if (typeof ctx.body.code === 'number') {
    return ctx.body.code === 200;
  }
  return ctx.status >= 200 && ctx.status < 300;
}

async function httpCacheMiddleware(ctx, next) {
  const method = (ctx.method || 'GET').toUpperCase();
  const path = ctx.path || '';
  const namespace = getNamespace(path);
  if (isCacheableRequest(method, path)) {
    const scope = getUserScope(ctx);
    const namespaceVersion = await getNamespaceVersion(namespace);
    const requestData = method === 'GET' ? ctx.query : (ctx.request.body || {});
    const cacheKey = buildCacheKey(path, requestData, `${scope}|v${namespaceVersion}|m${method}`);
    const localCached = getLocalCache(cacheKey);
    if (localCached) {
      if (localCached.headers && typeof localCached.headers === 'object') {
        Object.keys(localCached.headers).forEach((key) => {
          ctx.set(key, localCached.headers[key]);
        });
      }
      ctx.set('X-Cache', 'HIT-L1');
      ctx.status = localCached.status || 200;
      ctx.body = localCached.body;
      return;
    }
    const cached = await readCacheJson(cacheKey);
    if (cached) {
      setLocalCache(cacheKey, cached, getCacheTTL());
      if (cached.headers && typeof cached.headers === 'object') {
        Object.keys(cached.headers).forEach((key) => {
          ctx.set(key, cached.headers[key]);
        });
      }
      ctx.set('X-Cache', 'HIT');
      ctx.status = cached.status || 200;
      ctx.body = cached.body;
      return;
    }
    const inflight = inflightRequestMap.get(cacheKey);
    if (inflight) {
      try {
        await Promise.race([
          inflight,
          new Promise((resolve) => setTimeout(resolve, 1500))
        ]);
      } catch (error) {}
      const delayedCached = await readCacheJson(cacheKey);
      if (delayedCached) {
        setLocalCache(cacheKey, delayedCached, getCacheTTL());
        if (delayedCached.headers && typeof delayedCached.headers === 'object') {
          Object.keys(delayedCached.headers).forEach((key) => {
            ctx.set(key, delayedCached.headers[key]);
          });
        }
        ctx.set('X-Cache', 'HIT');
        ctx.status = delayedCached.status || 200;
        ctx.body = delayedCached.body;
        return;
      }
    }
    let releaseInflight;
    const inflightPromise = new Promise((resolve) => {
      releaseInflight = resolve;
    });
    inflightRequestMap.set(cacheKey, inflightPromise);
    try {
      await next();
      if (shouldPersistResponse(ctx)) {
        const payload = {
          status: ctx.status || 200,
          body: ctx.body,
          headers: {
            'Content-Type': ctx.response.get('Content-Type') || 'application/json; charset=utf-8'
          }
        };
        const ttl = getCacheTTL();
        setLocalCache(cacheKey, payload, ttl);
        await writeCacheJson(cacheKey, payload, ttl);
      }
    } finally {
      releaseInflight();
      inflightRequestMap.delete(cacheKey);
    }
    ctx.set('X-Cache', 'MISS');
    return;
  }
  await next();
  if (isWriteMethod(method) && isApiPath(path) && isBusinessSuccess(ctx)) {
    await bumpNamespaceVersion(namespace);
  }
}

module.exports = httpCacheMiddleware;
