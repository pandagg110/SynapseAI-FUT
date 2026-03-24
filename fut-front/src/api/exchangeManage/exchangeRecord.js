import request from '../request'

// 获取礼品兑换记录列表
export const getExchangeRecords = (params) => {
  return request({
    url: '/admin/gift/exchange-records',
    method: 'get',
    params
  })
}
