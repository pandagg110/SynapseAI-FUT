// 签到日志相关接口
import request from '../request'

/**
 * 签到日志相关接口
 */
export const checkinLogApi = {
  /**
   * 获取签到日志列表
   * @param {Object} params - 查询参数
   * @param {number} params.page - 页码
   * @param {number} params.pageSize - 每页条数
   * @param {number} params.task_id - 任务ID
   * @param {string} params.nickname - 用户昵称
   * @param {string} params.start_date - 开始日期
   * @param {string} params.end_date - 结束日期
   * @returns {Promise} - 返回Promise对象
   */
  getCheckinLogs: (params) => {
    return request({
      url: '/admin/task/checkin-logs',
      method: 'get',
      params
    })
  },
  
  /**
   * 获取任务列表
   * @returns {Promise} - 返回Promise对象
   */
  getTaskList: () => {
    return request({
      url: '/admin/task/list',
      method: 'get'
    })
  }
}

export const { getCheckinLogs, getTaskList } = checkinLogApi