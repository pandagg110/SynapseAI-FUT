import { callCloudContainer } from './request'

const userApi = {
  // 获取用户信息
  getUserInfo() {
    return callCloudContainer('/api/user/info', {}, true, 'GET')
  },
  
  // 获取用户订单
  getOrders() {
    return callCloudContainer('/api/user/orders', {}, true, 'GET')
  },
  
  // 获取订单详情
  getOrderDetail(orderId) {
    return callCloudContainer(`/api/user/order/detail/${orderId}`, {}, true, 'GET')
  },
  
  // 获取用户票列表
  getUserTickets() {
    return callCloudContainer('/api/ticket/user-tickets', {}, true, 'GET')
  },

  // 更新用户信息（支持头像和昵称）
  updateUserInfo(data) {
    return callCloudContainer('/api/user/update-info', data, true, 'POST')
  },

  // 取消订单
  cancelOrder(orderId) {
    return callCloudContainer('/api/ticket/close-order', { order_id: orderId }, true, 'POST')
  }
}

export default userApi