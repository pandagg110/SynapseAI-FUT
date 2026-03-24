import request from '../request'

// 获取大会议程配置
export const getAgenda = () => {
  return request({
    url: '/admin/agenda',
    method: 'get'
  })
}

// 保存大会议程配置
export const saveAgenda = (data) => {
  return request({
    url: '/admin/agenda/save',
    method: 'post',
    data
  })
}