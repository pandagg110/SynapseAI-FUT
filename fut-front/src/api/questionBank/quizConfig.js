import request from '../request'

// 获取抽题规则配置
export const getQuizConfig = () => {
  return request({
    url: '/admin/quiz/config',
    method: 'get'
  })
}

// 保存抽题规则配置
export const saveQuizConfig = (data) => {
  return request({
    url: '/admin/quiz/config/save',
    method: 'post',
    data
  })
}
