import request from '@/api/request'

const cdkApi = {
  // 获取CDK列表
  getCdkList: (params) => {
    return request({
      url: '/admin/cdk/list',
      method: 'get',
      params
    })
  },
  
  // 生成CDK
  createCdk: (data) => {
    return request({
      url: '/admin/cdk/create',
      method: 'post',
      data
    })
  }
}

export default cdkApi
