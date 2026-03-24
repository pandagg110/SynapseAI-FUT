import request from '../request'

// 创建展台任务
export const createBoothTask = (data) => {
  return request({
    url: '/admin/booth/task/create',
    method: 'post',
    data
  })
}

// 获取展台任务详情
export const getBoothTaskDetail = (id) => {
  return request({
    url: `/admin/booth/task/detail/${id}`,
    method: 'get'
  })
}

// 更新展台任务
export const updateBoothTask = (id, data) => {
  return request({
    url: `/admin/booth/task/update/${id}`,
    method: 'put',
    data
  })
}
