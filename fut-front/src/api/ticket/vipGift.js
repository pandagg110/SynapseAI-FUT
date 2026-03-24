import request from '../request'

// 创建VIP赠票
export const createVipGift = (data) => {
  return request({
    url: '/admin/vip/gift',
    method: 'POST',
    data
  })
}

// 保存预留票设置
export const saveVipTicketStock = (data) => {
  return request({
    url: '/admin/vip/ticket/save',
    method: 'POST',
    data
  })
}

// 获取座位库存统计
export const getSeatStockStats = (params) => {
  return request({
    url: '/admin/vip/seat/stats',
    method: 'GET',
    params
  })
}

// 获取VIP赠票列表（包含CDK码和座位信息）
export const getVipTickets = (params) => {
  return request({
    url: '/admin/vip/tickets',
    method: 'GET',
    params
  })
}