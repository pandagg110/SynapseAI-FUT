import request from '../request'

// 创建题目
export const createQuestion = (data) => {
  return request({
    url: '/admin/question/create',
    method: 'post',
    data
  })
}

// 获取题目详情
export const getQuestionDetail = (id) => {
  return request({
    url: `/admin/question/detail/${id}`,
    method: 'get'
  })
}

// 更新题目
export const updateQuestion = (id, data) => {
  return request({
    url: `/admin/question/update/${id}`,
    method: 'put',
    data
  })
}
