import request from './request'

// 上传文件
export const uploadFile = (formData) => {
  return request({
    url: '/upload/image',
    method: 'post',
    data: formData
  })
}