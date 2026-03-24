import request from '../request'

// 获取集章规则配置
export const getStampRule = () => {
  return request({
    url: '/admin/stamp/rule',
    method: 'get'
  })
}

// 保存集章规则配置
export const saveStampRule = (data) => {
  return request({
    url: '/admin/stamp/rule/save',
    method: 'post',
    data
  })
}
