const { createCacheLayer } = require('../utils/redisCache');

describe('redis cache layer', () => {
  test('cache hit returns cached data and does not execute loader', async () => {
    const adapter = {
      get: jest.fn().mockResolvedValue({ code: 200, message: 'ok', data: [1] }),
      set: jest.fn().mockResolvedValue(undefined)
    };
    const cache = createCacheLayer(adapter);
    const loader = jest.fn().mockResolvedValue({ code: 200, message: 'from-db', data: [2] });

    const result = await cache.getOrSetJson('k1', 60, loader);

    expect(result.cacheStatus).toBe('hit');
    expect(result.data).toEqual({ code: 200, message: 'ok', data: [1] });
    expect(loader).not.toHaveBeenCalled();
    expect(adapter.set).not.toHaveBeenCalled();
  });

  test('cache miss executes loader and writes cache with ttl', async () => {
    const adapter = {
      get: jest.fn().mockResolvedValue(null),
      set: jest.fn().mockResolvedValue(undefined)
    };
    const cache = createCacheLayer(adapter);
    const loader = jest.fn().mockResolvedValue({ code: 200, message: 'from-db', data: [3] });

    const result = await cache.getOrSetJson('k2', 60, loader);

    expect(result.cacheStatus).toBe('miss');
    expect(result.data).toEqual({ code: 200, message: 'from-db', data: [3] });
    expect(loader).toHaveBeenCalledTimes(1);
    expect(adapter.set).toHaveBeenCalledWith('k2', { code: 200, message: 'from-db', data: [3] }, 60);
  });

  test('redis error degrades gracefully and still returns loader result', async () => {
    const adapter = {
      get: jest.fn().mockRejectedValue(new Error('redis down')),
      set: jest.fn().mockRejectedValue(new Error('redis down'))
    };
    const cache = createCacheLayer(adapter);
    const loader = jest.fn().mockResolvedValue({ code: 200, message: 'from-db', data: [4] });

    const result = await cache.getOrSetJson('k3', 60, loader);

    expect(result.cacheStatus).toBe('miss');
    expect(result.data).toEqual({ code: 200, message: 'from-db', data: [4] });
    expect(loader).toHaveBeenCalledTimes(1);
  });
});
