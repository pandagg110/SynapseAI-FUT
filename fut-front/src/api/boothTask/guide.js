import request from '../request'

// 获取参会指南配置
export const getGuide = () => {
  return request({
    url: '/admin/booth/guide',
    method: 'get'
  })
}

// 保存参会指南配置
export const saveGuide = (data) => {
  return request({
    url: '/admin/booth/guide/save',
    method: 'post',
    data
  })
}