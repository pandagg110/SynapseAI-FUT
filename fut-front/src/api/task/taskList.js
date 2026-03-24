import request from '../request'

// 获取任务列表
export const getTaskList = (params) => {
  return request({
    url: '/admin/task/list',
    method: 'get',
    params
  })
}

// 创建任务
export const createTask = (data) => {
  return request({
    url: '/admin/task/create',
    method: 'post',
    data
  })
}

// 获取任务详情
export const getTaskDetail = (id) => {
  return request({
    url: `/admin/task/detail/${id}`,
    method: 'get'
  })
}

// 更新任务
export const updateTask = (id, data) => {
  return request({
    url: `/admin/task/update/${id}`,
    method: 'put',
    data
  })
}

// 切换任务状态
export const toggleTaskStatus = (id, status) => {
  return request({
    url: `/admin/task/status/${id}`,
    method: 'put',
    data: { status }
  })
}

// 删除任务
export const deleteTask = (id) => {
  return request({
    url: `/admin/task/delete/${id}`,
    method: 'delete'
  })
}
