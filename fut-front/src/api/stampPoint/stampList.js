import request from '../request'

// 获取展台列表（用于集章点管理）
export const getBooths = (params) => {
  return request({
    url: '/admin/booths',
    method: 'get',
    params
  })
}

// 切换集章点状态
export const toggleCheckpoint = (id, isCheckpoint) => {
  return request({
    url: `/admin/booth/checkpoint/${id}`,
    method: 'put',
    data: { is_checkpoint: isCheckpoint }
  })
}

// 批量切换集章点状态
export const batchToggleCheckpoint = (ids, isCheckpoint) => {
  return request({
    url: '/admin/booth/checkpoint/batch',
    method: 'put',
    data: { ids, is_checkpoint: isCheckpoint }
  })
}
