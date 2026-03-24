const autocannon = require('autocannon');
const { spawn } = require('child_process');
const axios = require('axios');
const path = require('path');

function delay(ms) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

async function waitForHealth(baseUrl, timeoutMs = 30000) {
  const start = Date.now();
  while (Date.now() - start < timeoutMs) {
    try {
      const res = await axios.get(`${baseUrl}/health`, { timeout: 1000 });
      if (res.data?.code === 200) {
        return;
      }
    } catch (error) {}
    await delay(500);
  }
  throw new Error('health check timeout');
}

async function runAutocannon(url, title) {
  const result = await autocannon({
    url,
    method: 'GET',
    connections: 50,
    duration: 15
  });
  return {
    title,
    qps: Math.round(result.requests.average),
    avgLatencyMs: Number(result.latency.average.toFixed(2)),
    p99LatencyMs: Number(result.latency.p99.toFixed(2))
  };
}

function startServer(forceBypass) {
  const env = {
    ...process.env,
    PORT: '3100',
    REDIS_CACHE_FORCE_BYPASS: forceBypass ? 'true' : 'false'
  };
  const child = spawn(process.execPath, [path.join(process.cwd(), 'index.js')], {
    env,
    stdio: 'inherit'
  });
  return child;
}

async function run() {
  const baseUrl = 'http://127.0.0.1:3100';
  const targetUrl = `${baseUrl}/api/booth/list?page=1&pageSize=10`;

  const beforeServer = startServer(true);
  await waitForHealth(baseUrl);
  const before = await runAutocannon(targetUrl, 'before_cache');
  beforeServer.kill();
  await delay(1500);

  const afterServer = startServer(false);
  await waitForHealth(baseUrl);
  await axios.get(targetUrl, { timeout: 10000 });
  const after = await runAutocannon(targetUrl, 'after_cache');
  afterServer.kill();

  console.log(JSON.stringify({ before, after }, null, 2));
}

run().catch((error) => {
  console.error(error.message);
  process.exit(1);
});
