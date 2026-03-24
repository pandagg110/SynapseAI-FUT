import request from '../request'

// 获取展位位置配置
export const getBoothLocation = () => {
  return request({
    url: '/admin/booth/location',
    method: 'get'
  })
}

// 保存展位位置配置
export const saveBoothLocation = (data) => {
  return request({
    url: '/admin/booth/location/save',
    method: 'post',
    data
  })
}