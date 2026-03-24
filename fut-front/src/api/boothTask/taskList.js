import request from '../request'

// 获取展台详情
export const getBoothDetail = (id) => {
  return request({
    url: `/admin/booth/detail/${id}`,
    method: 'get'
  })
}

// 获取展台任务列表
export const getBoothTasks = (boothId) => {
  return request({
    url: `/admin/booth/${boothId}/tasks`,
    method: 'get'
  })
}

// 切换任务状态
export const toggleTaskStatus = (id, status) => {
  return request({
    url: `/admin/booth/task/status/${id}`,
    method: 'put',
    data: { status }
  })
}

// 删除展台任务
export const deleteBoothTask = (id) => {
  return request({
    url: `/admin/booth/task/${id}`,
    method: 'delete'
  })
}

// 更新任务排序
export const updateTaskSort = (id, sortOrder) => {
  return request({
    url: `/admin/booth/task/sort/${id}`,
    method: 'put',
    data: { sort_order: sortOrder }
  })
}
