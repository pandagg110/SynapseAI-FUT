import request from '../request';

const orderLogApi = {
  // 获取订单日志列表
  getOrderLogs: (params) => {
    return request({
      url: '/admin/order/logs',
      method: 'get',
      params
    });
  }
};

export default orderLogApi;