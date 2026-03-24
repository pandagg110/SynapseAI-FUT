import { callCloudContainer } from './request'

const ticketApi = {
  // 获取票种列表
  getTicketList() {
    return callCloudContainer('/api/ticket/list', {}, true, 'GET')
  },
  
  // 创建订单
  createOrder(ticketId, ticketInfo) {
    return callCloudContainer('/api/ticket/create-order', { ticket_id: ticketId, ticket_info: ticketInfo })
  },
  
  // 微信支付
  wechatPay(orderId, openid) {
    return callCloudContainer('/api/ticket/wechat-pay', { order_id: orderId, openid: openid })
  },
  
  // 支付回调
  payCallback(orderNo) {
    return callCloudContainer('/api/ticket/pay-callback', { out_trade_no: orderNo })
  },
  
  // 获取用户票务列表
  getUserTickets() {
    return callCloudContainer('/api/ticket/user-tickets', {}, true, 'GET')
  },
  
  // 刷新票务二维码
  refreshQRCode(id) {
    return callCloudContainer('/api/ticket/refresh-qr-code', { id: id })
  },
  
  // 查询订单
  queryOrder(orderId) {
    return callCloudContainer('/api/ticket/query-order', { order_id: orderId })
  },
  
  // 关闭订单
  closeOrder(orderId) {
    return callCloudContainer('/api/ticket/close-order', { order_id: orderId })
  },
  
  // 申请退款
  refund(orderId, refundFee, refundDesc) {
    return callCloudContainer('/api/ticket/refund', { order_id: orderId, refund_fee: refundFee, refund_desc: refundDesc })
  },
  
  // 查询退款
  queryRefund(orderId, refundId, outRefundNo) {
    return callCloudContainer('/api/ticket/query-refund', { order_id: orderId, refund_id: refundId, out_refund_no: outRefundNo })
  }
}

export default ticketApi