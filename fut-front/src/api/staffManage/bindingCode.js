import request from '../request'

// 获取展台列表
export const getBooths = () => {
  return request({
    url: '/admin/booths',
    method: 'get'
  })
}
