import request from '../request'

// 获取展台列表（支持分页和类型筛选）
export const getCheckpointBooths = (params) => {
  return request({
    url: '/admin/booth/list',
    method: 'get',
    params
  })
}
