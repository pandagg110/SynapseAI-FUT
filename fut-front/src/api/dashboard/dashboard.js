import request from '../request'

// 获取数据看板核心指标
export const getDashboardData = () => {
  return request({
    url: '/admin/dashboard',
    method: 'get'
  })
}
