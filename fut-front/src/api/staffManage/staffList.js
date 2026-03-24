import request from '../request'

// 获取工作人员列表
export const getStaffList = (params) => {
  return request({
    url: '/admin/staff/list',
    method: 'get',
    params
  })
}

// 强制解绑
export const forceUnbind = (id) => {
  return request({
    url: `/admin/staff/unbind/${id}`,
    method: 'put'
  })
}

// 查看操作日志
export const getOperationLog = (staffId) => {
  return request({
    url: `/admin/staff/operation-log/${staffId}`,
    method: 'get'
  })
}
