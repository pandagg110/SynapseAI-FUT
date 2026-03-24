const { createClient } = require('redis');
const crypto = require('crypto');

const DEFAULT_TIMEOUT_MS = 800;
const DEFAULT_CACHE_TTL_SECONDS = 60;
const NAMESPACE_VERSION_CACHE_TTL_MS = 5000;
let redisClient = null;
let redisConnectingPromise = null;
const namespaceVersionLocalCache = new Map();

function getRedisConfig() {
  return {
    host: process.env.REDIS_HOST,
    port: process.env.REDIS_PORT ? parseInt(process.env.REDIS_PORT, 10) : undefined,
    database: process.env.REDIS_DATABASE ? parseInt(process.env.REDIS_DATABASE, 10) : 0,
    username: process.env.REDIS_USERNAME || undefined,
    password: process.env.REDIS_PASSWORD || undefined
  };
}

function shouldBypassCache() {
  return process.env.REDIS_CACHE_FORCE_BYPASS === 'true';
}

function withTimeout(promise, timeoutMs = DEFAULT_TIMEOUT_MS) {
  return Promise.race([
    promise,
    new Promise((_, reject) => {
      setTimeout(() => reject(new Error('timeout')), timeoutMs);
    })
  ]);
}

function getCacheTTL() {
  const ttl = parseInt(process.env.REDIS_CACHE_TTL_SECONDS || `${DEFAULT_CACHE_TTL_SECONDS}`, 10);
  if (!Number.isInteger(ttl) || ttl <= 0) {
    return DEFAULT_CACHE_TTL_SECONDS;
  }
  return ttl;
}

function canonicalizeQuery(query = {}) {
  const sortedKeys = Object.keys(query).sort();
  const parts = sortedKeys.map((key) => {
    const value = query[key];
    const normalizedValue = typeof value === 'string' ? value : JSON.stringify(value);
    return `${encodeURIComponent(key)}=${encodeURIComponent(normalizedValue)}`;
  });
  return parts.join('&');
}

function buildCacheKey(path, query = {}, suffix = '') {
  const canonicalQuery = canonicalizeQuery(query);
  const normalizedSuffix = suffix ? `|${suffix}` : '';
  const hash = crypto
    .createHash('sha256')
    .update(`${path}?${canonicalQuery}${normalizedSuffix}`)
    .digest('hex');
  return `http-cache:${path}:${hash}`;
}

async function ensureRedisClient() {
  if (shouldBypassCache()) {
    return null;
  }
  if (redisClient && redisClient.isOpen) {
    return redisClient;
  }
  const { host, port, database, username, password } = getRedisConfig();
  if (!host || !port) {
    return null;
  }
  if (redisConnectingPromise) {
    try {
      return await withTimeout(redisConnectingPromise);
    } catch (error) {
      return null;
    }
  }
  const client = createClient({
    socket: {
      host,
      port,
      connectTimeout: DEFAULT_TIMEOUT_MS
    },
    database,
    username,
    password
  });
  client.on('error', () => {});
  redisConnectingPromise = client
    .connect()
    .then(() => {
      redisClient = client;
      return redisClient;
    })
    .catch(() => null)
    .finally(() => {
      redisConnectingPromise = null;
    });
  try {
    return await withTimeout(redisConnectingPromise);
  } catch (error) {
    return null;
  }
}

function createCacheLayer(adapter) {
  return {
    async getOrSetJson(key, ttlSeconds, loader) {
      try {
        const cached = await adapter.get(key);
        if (cached !== null && cached !== undefined) {
          return { data: cached, cacheStatus: 'hit' };
        }
      } catch (error) {}
      const freshData = await loader();
      try {
        await adapter.set(key, freshData, ttlSeconds);
      } catch (error) {}
      return { data: freshData, cacheStatus: 'miss' };
    }
  };
}

const redisAdapter = {
  async get(key) {
    const client = await ensureRedisClient();
    if (!client) {
      return null;
    }
    const rawValue = await withTimeout(client.get(key));
    if (!rawValue) {
      return null;
    }
    return JSON.parse(rawValue);
  },
  async set(key, value, ttlSeconds) {
    const client = await ensureRedisClient();
    if (!client) {
      return;
    }
    await withTimeout(client.setEx(key, ttlSeconds, JSON.stringify(value)));
  }
};

const redisCache = createCacheLayer(redisAdapter);

async function readCacheJson(key) {
  try {
    return await redisAdapter.get(key);
  } catch (error) {
    return null;
  }
}

async function writeCacheJson(key, value, ttlSeconds = getCacheTTL()) {
  try {
    await redisAdapter.set(key, value, ttlSeconds);
  } catch (error) {}
}

async function getNamespaceVersion(namespace) {
  const now = Date.now();
  const localCached = namespaceVersionLocalCache.get(namespace);
  if (localCached && localCached.expireAt > now) {
    return localCached.value;
  }
  const key = `http-cache:version:${namespace}`;
  const client = await ensureRedisClient();
  if (!client) {
    return 1;
  }
  try {
    const value = await withTimeout(client.get(key));
    if (!value) {
      await withTimeout(client.set(key, '1'));
      namespaceVersionLocalCache.set(namespace, {
        value: 1,
        expireAt: now + NAMESPACE_VERSION_CACHE_TTL_MS
      });
      return 1;
    }
    const version = parseInt(value, 10);
    if (!Number.isInteger(version) || version <= 0) {
      await withTimeout(client.set(key, '1'));
      namespaceVersionLocalCache.set(namespace, {
        value: 1,
        expireAt: now + NAMESPACE_VERSION_CACHE_TTL_MS
      });
      return 1;
    }
    namespaceVersionLocalCache.set(namespace, {
      value: version,
      expireAt: now + NAMESPACE_VERSION_CACHE_TTL_MS
    });
    return version;
  } catch (error) {
    return 1;
  }
}

async function bumpNamespaceVersion(namespace) {
  const key = `http-cache:version:${namespace}`;
  const client = await ensureRedisClient();
  if (!client) {
    return;
  }
  try {
    const nextVersion = await withTimeout(client.incr(key));
    const now = Date.now();
    namespaceVersionLocalCache.set(namespace, {
      value: Number(nextVersion) || 1,
      expireAt: now + NAMESPACE_VERSION_CACHE_TTL_MS
    });
  } catch (error) {}
}

async function closeRedisClient() {
  if (redisClient && redisClient.isOpen) {
    await redisClient.quit();
  }
  redisClient = null;
  redisConnectingPromise = null;
  namespaceVersionLocalCache.clear();
}

module.exports = {
  buildCacheKey,
  createCacheLayer,
  redisCache,
  readCacheJson,
  writeCacheJson,
  getCacheTTL,
  getNamespaceVersion,
  bumpNamespaceVersion,
  closeRedisClient
};
