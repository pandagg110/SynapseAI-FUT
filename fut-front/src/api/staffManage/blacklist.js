import request from '../request'

// 获取黑名单列表
export const getBlacklistList = (params) => {
  return request({
    url: '/admin/blacklist/list',
    method: 'get',
    params
  })
}

// 新增黑名单
export const addBlacklist = (data) => {
  return request({
    url: '/admin/blacklist/add',
    method: 'post',
    data
  })
}

// 更新黑名单
export const updateBlacklist = (id, data) => {
  return request({
    url: `/admin/blacklist/update/${id}`,
    method: 'put',
    data
  })
}

// 删除黑名单
export const deleteBlacklist = (id) => {
  return request({
    url: `/admin/blacklist/delete/${id}`,
    method: 'delete'
  })
}