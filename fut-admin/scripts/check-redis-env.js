const fs = require('fs');
const path = require('path');
const net = require('net');
const { performance } = require('perf_hooks');
const dotenv = require('dotenv');
const { createClient } = require('redis');

function now() {
  return new Date().toISOString();
}

function log(level, message, extra) {
  if (extra !== undefined) {
    console.log(`[${now()}] [${level}] ${message}`, extra);
    return;
  }
  console.log(`[${now()}] [${level}] ${message}`);
}

function maskSecret(value) {
  if (!value) {
    return '';
  }
  if (value.length <= 4) {
    return '****';
  }
  return `${value.slice(0, 2)}****${value.slice(-2)}`;
}

function loadEnvConfig() {
  const envPath = path.resolve(process.cwd(), '.env');
  if (!fs.existsSync(envPath)) {
    throw new Error(`未找到 .env 文件: ${envPath}`);
  }
  const content = fs.readFileSync(envPath);
  const parsed = dotenv.parse(content);
  return { envPath, parsed };
}

function buildRedisConfig(parsed) {
  const host = parsed.REDIS_HOST;
  const portRaw = parsed.REDIS_PORT;
  const dbRaw = parsed.REDIS_DATABASE;
  const username = parsed.REDIS_USERNAME || undefined;
  const password = parsed.REDIS_PASSWORD || undefined;
  const port = Number(portRaw);
  const database = dbRaw === undefined || dbRaw === '' ? 0 : Number(dbRaw);
  return {
    host,
    portRaw,
    dbRaw,
    username,
    password,
    port,
    database
  };
}

function validateConfig(config) {
  const errors = [];
  if (!config.host) {
    errors.push('REDIS_HOST 不能为空');
  }
  if (!config.portRaw) {
    errors.push('REDIS_PORT 不能为空');
  } else if (!Number.isInteger(config.port) || config.port <= 0 || config.port > 65535) {
    errors.push(`REDIS_PORT 非法: ${config.portRaw}`);
  }
  if (config.dbRaw !== undefined && config.dbRaw !== '' && (!Number.isInteger(config.database) || config.database < 0)) {
    errors.push(`REDIS_DATABASE 非法: ${config.dbRaw}`);
  }
  return errors;
}

function testTcp(host, port, timeoutMs = 3000) {
  return new Promise((resolve) => {
    const socket = new net.Socket();
    const start = performance.now();
    let done = false;
    const finish = (result) => {
      if (done) {
        return;
      }
      done = true;
      socket.destroy();
      resolve(result);
    };
    socket.setTimeout(timeoutMs);
    socket.on('connect', () => {
      finish({
        ok: true,
        latencyMs: Number((performance.now() - start).toFixed(2))
      });
    });
    socket.on('timeout', () => {
      finish({
        ok: false,
        error: 'TCP 连接超时'
      });
    });
    socket.on('error', (error) => {
      finish({
        ok: false,
        error: error.message,
        code: error.code
      });
    });
    socket.connect(port, host);
  });
}

function withTimeout(promise, timeoutMs, label) {
  return Promise.race([
    promise,
    new Promise((_, reject) => {
      setTimeout(() => reject(new Error(`${label} 超时`)), timeoutMs);
    })
  ]);
}

function getSuggestions(errorMessage, errorCode) {
  const tips = [];
  tips.push('确认 Redis 服务端已启动并允许外网/当前网段访问');
  tips.push('检查安全组/防火墙是否放通 REDIS_HOST:REDIS_PORT');
  tips.push('确认 .env 中 REDIS_HOST、REDIS_PORT、REDIS_DATABASE 与目标实例一致');
  if (errorCode === 'ECONNREFUSED') {
    tips.push('出现 ECONNREFUSED：通常是端口未监听或被防火墙拒绝');
  }
  if (errorCode === 'ENOTFOUND' || errorCode === 'EAI_AGAIN') {
    tips.push('出现 DNS 错误：请检查域名拼写、DNS 解析与网络代理设置');
  }
  if (String(errorMessage || '').toLowerCase().includes('noauth')) {
    tips.push('出现 NOAUTH：请确认 REDIS_PASSWORD 正确且未包含多余空格');
  }
  if (String(errorMessage || '').toLowerCase().includes('wrongpass')) {
    tips.push('出现 WRONGPASS：请核对 REDIS_USERNAME/REDIS_PASSWORD 是否匹配实例账号');
  }
  if (String(errorMessage || '').toLowerCase().includes('timeout')) {
    tips.push('出现超时：建议先执行 TCP 连通性测试并检查网络延迟');
  }
  return tips;
}

async function testRedisPing(config) {
  const client = createClient({
    socket: {
      host: config.host,
      port: config.port,
      connectTimeout: 5000,
      reconnectStrategy: false
    },
    database: config.database,
    username: config.username,
    password: config.password
  });
  const result = {
    connectOk: false,
    pingOk: false,
    connectLatencyMs: null,
    pingLatencyMs: null,
    pingResponse: null,
    errorMessage: null,
    errorCode: null
  };
  try {
    const connectStart = performance.now();
    await withTimeout(client.connect(), 7000, 'Redis 连接');
    result.connectOk = true;
    result.connectLatencyMs = Number((performance.now() - connectStart).toFixed(2));
    const pingStart = performance.now();
    const pong = await withTimeout(client.ping(), 3000, 'Redis PING');
    result.pingLatencyMs = Number((performance.now() - pingStart).toFixed(2));
    result.pingResponse = pong;
    result.pingOk = pong === 'PONG';
  } catch (error) {
    result.errorMessage = error.message;
    result.errorCode = error.code || null;
  } finally {
    try {
      if (client.isOpen) {
        await client.quit();
      }
    } catch (error) {}
  }
  return result;
}

async function run() {
  log('INFO', '开始检查 .env Redis 配置');
  const { envPath, parsed } = loadEnvConfig();
  log('INFO', `.env 路径: ${envPath}`);
  const config = buildRedisConfig(parsed);
  log('INFO', '配置读取结果', {
    REDIS_HOST: config.host || '',
    REDIS_PORT: config.portRaw || '',
    REDIS_DATABASE: config.dbRaw === undefined ? '' : config.dbRaw,
    REDIS_USERNAME: config.username || '',
    REDIS_PASSWORD: maskSecret(config.password)
  });
  const validationErrors = validateConfig(config);
  if (validationErrors.length > 0) {
    log('ERROR', '配置校验失败');
    validationErrors.forEach((item) => log('ERROR', `- ${item}`));
    process.exitCode = 1;
    return;
  }
  log('INFO', '配置校验通过');
  log('INFO', '执行 TCP 连通性检查');
  const tcp = await testTcp(config.host, config.port);
  if (tcp.ok) {
    log('INFO', `TCP 连通成功，耗时 ${tcp.latencyMs} ms`);
  } else {
    log('ERROR', `TCP 连通失败: ${tcp.error}`);
    if (tcp.code) {
      log('ERROR', `TCP 错误码: ${tcp.code}`);
    }
  }
  log('INFO', '执行 Redis PING 检测');
  const ping = await testRedisPing(config);
  const summary = {
    status: ping.pingOk ? 'SUCCESS' : 'FAILED',
    tcpOk: tcp.ok,
    connectOk: ping.connectOk,
    pingOk: ping.pingOk,
    connectLatencyMs: ping.connectLatencyMs,
    pingLatencyMs: ping.pingLatencyMs,
    pingResponse: ping.pingResponse,
    errorCode: ping.errorCode,
    errorMessage: ping.errorMessage
  };
  log('INFO', '检测结果汇总', summary);
  if (!ping.pingOk) {
    log('WARN', '故障排查建议');
    const suggestions = getSuggestions(ping.errorMessage || tcp.error, ping.errorCode || tcp.code);
    suggestions.forEach((item, index) => {
      log('WARN', `${index + 1}. ${item}`);
    });
    process.exitCode = 1;
    return;
  }
  log('INFO', 'Redis 配置可用，连接与 PING 检测通过');
}

run().catch((error) => {
  log('ERROR', `脚本异常: ${error.message}`);
  process.exit(1);
});
