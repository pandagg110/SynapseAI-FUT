// 票务管理相关接口
import request from '../request'

/**
 * 票务管理相关接口
 */
export const ticketApi = {
  /**
   * 获取票务列表
   * @returns {Promise} - 返回Promise对象
   */
  getTicketList: () => {
    return request({
      url: '/admin/ticket/list',
      method: 'get'
    })
  },
  
  /**
   * 更新票务信息
   * @param {number} id - 票ID
   * @param {object} data - 更新数据
   * @returns {Promise} - 返回Promise对象
   */
  updateTicket: (id, data) => {
    return request({
      url: `/admin/ticket/update/${id}`,
      method: 'put',
      data
    })
  },
  
  /**
   * 获取票务时间设置
   * @returns {Promise} - 返回Promise对象
   */
  getTimeSetting: () => {
    return request({
      url: '/admin/ticket/time-setting',
      method: 'get'
    })
  },
  
  /**
   * 保存售票时间设置
   * @param {object} data - 售票时间设置数据
   * @returns {Promise} - 返回Promise对象
   */
  saveSaleTime: (data) => {
    return request({
      url: '/admin/ticket/sale-time/save',
      method: 'post',
      data
    })
  },
  
  /**
   * 保存退票时间设置
   * @param {object} data - 退票时间设置数据
   * @returns {Promise} - 返回Promise对象
   */
  saveRefundTime: (data) => {
    return request({
      url: '/admin/ticket/refund-time/save',
      method: 'post',
      data
    })
  },
  
  /**
   * 获取短信记录列表
   * @param {object} params - 查询参数
   * @returns {Promise} - 返回Promise对象
   */
  getSmsLogs: (params) => {
    return request({
      url: '/admin/sms/logs',
      method: 'get',
      params
    })
  }
}
