jest.mock('../utils/redisCache', () => ({
  buildCacheKey: jest.fn(() => 'mock-key'),
  readCacheJson: jest.fn(),
  writeCacheJson: jest.fn(),
  getCacheTTL: jest.fn(() => 60),
  getNamespaceVersion: jest.fn(() => Promise.resolve(0)),
  bumpNamespaceVersion: jest.fn(() => Promise.resolve())
}));

const {
  readCacheJson,
  writeCacheJson,
  getCacheTTL,
  bumpNamespaceVersion
} = require('../utils/redisCache');
const httpCacheMiddleware = require('../middlewares/httpCache');

function createCtx(method, path) {
  const headers = {};
  return {
    method,
    path,
    query: {},
    request: { body: {} },
    state: {},
    status: 200,
    body: null,
    response: {
      get: jest.fn(() => 'application/json; charset=utf-8')
    },
    set: jest.fn((key, value) => {
      headers[key] = value;
    }),
    _headers: headers
  };
}

describe('http cache middleware', () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  test('GET /api/booth/list miss 时写入缓存', async () => {
    readCacheJson.mockResolvedValueOnce(null);
    const ctx = createCtx('GET', '/api/booth/list');
    const next = jest.fn(async () => {
      ctx.status = 200;
      ctx.body = { code: 200, data: { booths: [] } };
    });

    await httpCacheMiddleware(ctx, next);

    expect(next).toHaveBeenCalledTimes(1);
    expect(readCacheJson).toHaveBeenCalledTimes(1);
    expect(writeCacheJson).toHaveBeenCalledTimes(1);
    expect(writeCacheJson.mock.calls[0][2]).toBe(getCacheTTL());
    expect(ctx.set).toHaveBeenCalledWith('X-Cache', 'MISS');
  });

  test('GET /api/booth/popular hit 时直接返回缓存', async () => {
    readCacheJson.mockResolvedValueOnce({
      status: 200,
      body: { code: 200, data: { booths: [1] } },
      headers: { 'Content-Type': 'application/json; charset=utf-8' }
    });
    const ctx = createCtx('GET', '/api/booth/popular');
    const next = jest.fn();

    await httpCacheMiddleware(ctx, next);

    expect(next).not.toHaveBeenCalled();
    expect(writeCacheJson).not.toHaveBeenCalled();
    expect(ctx.body).toEqual({ code: 200, data: { booths: [1] } });
    expect(ctx.set).toHaveBeenCalledWith('X-Cache', 'HIT');
  });

  test('GET 非目标接口不走缓存', async () => {
    const ctx = createCtx('GET', '/api/ticket/list');
    const next = jest.fn(async () => {
      ctx.status = 200;
      ctx.body = { code: 200, data: [] };
    });

    await httpCacheMiddleware(ctx, next);

    expect(next).toHaveBeenCalledTimes(1);
    expect(readCacheJson).not.toHaveBeenCalled();
    expect(writeCacheJson).not.toHaveBeenCalled();
  });

  test('POST 接口不走缓存，但成功写操作仍触发命名空间版本递增', async () => {
    const ctx = createCtx('POST', '/api/ticket/query-order');
    const next = jest.fn(async () => {
      ctx.status = 200;
      ctx.body = { code: 200, data: {} };
    });

    await httpCacheMiddleware(ctx, next);

    expect(readCacheJson).not.toHaveBeenCalled();
    expect(writeCacheJson).not.toHaveBeenCalled();
    expect(bumpNamespaceVersion).toHaveBeenCalledTimes(1);
  });
});
