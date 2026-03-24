import request from '../request'

// 获取题目列表
export const getQuestions = (params) => {
  return request({
    url: '/admin/question/list',
    method: 'get',
    params
  })
}

// 切换题目状态
export const toggleQuestionStatus = (id, status) => {
  return request({
    url: `/admin/question/status/${id}`,
    method: 'put',
    data: { status }
  })
}

// 删除题目
export const deleteQuestion = (id) => {
  return request({
    url: `/admin/question/delete/${id}`,
    method: 'delete'
  })
}

// 批量导入题目
export const importQuestions = (formData) => {
  return request({
    url: '/admin/question/import',
    method: 'post',
    data: formData,
    headers: {
      'Content-Type': 'multipart/form-data'
    }
  })
}

// 导出题目
export const exportQuestions = (params) => {
  return request({
    url: '/admin/question/export',
    method: 'get',
    params,
    responseType: 'blob'
  })
}
