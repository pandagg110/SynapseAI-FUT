import request from '../request'

// 获取用户列表
export const getUserList = (params) => {
  return request({
    url: '/admin/user/list',
    method: 'get',
    params
  })
}

// 设置用户为工作人员
export const setAsStaff = (id, data) => {
  return request({
    url: `/admin/user/set-staff/${id}`,
    method: 'put',
    data
  })
}