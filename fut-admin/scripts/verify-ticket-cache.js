const axios = require('axios');
const { buildCacheKey, readCacheJson, getNamespaceVersion } = require('../utils/redisCache');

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

async function run() {
  const baseUrl = process.env.VERIFY_BASE_URL || 'http://127.0.0.1:80';
  const targets = [
    { path: '/api/booth/list', query: { page: '1', pageSize: '10' } },
    { path: '/api/booth/popular', query: {} },
    { path: '/api/ticket/list', query: { page: '1', pageSize: '10' } }
  ];

  for (const target of targets) {
    const namespace = getNamespace(target.path);
    const namespaceVersion = await getNamespaceVersion(namespace);
    const key = buildCacheKey(target.path, target.query, `public|v${namespaceVersion}|mGET`);
    for (let i = 1; i <= 2; i++) {
      const before = await readCacheJson(key).catch(() => null);
      const start = Date.now();
      const response = await axios.get(`${baseUrl}${target.path}`, { params: target.query, timeout: 10000 });
      const elapsed = Date.now() - start;
      const after = await readCacheJson(key).catch(() => null);
      const hasCode = typeof response.data?.code === 'number';
      const shouldCache = target.path === '/api/booth/list' || target.path === '/api/booth/popular';
      console.log(
        JSON.stringify({
          path: target.path,
          round: i,
          status: response.status,
          validBody: hasCode,
          elapsedMs: elapsed,
          expectedCacheEnabled: shouldCache,
          redisKeyExistedBefore: before !== null,
          redisKeyExistedAfter: after !== null
        })
      );
    }
  }
}

run().catch((error) => {
  console.error(error.message);
  process.exit(1);
});
