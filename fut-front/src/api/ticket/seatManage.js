import request from '../request';

const seatApi = {
  // 获取座位列表
  getSeatList: (params) => {
    return request({
      url: '/admin/seat/list',
      method: 'get',
      params
    });
  },
  
  // 导入座位
  importSeats: (data) => {
    return request({
      url: '/admin/seat/import',
      method: 'post',
      data
    });
  },
  
  // 删除座位
  deleteSeat: (id) => {
    return request({
      url: `/admin/seat/${id}`,
      method: 'delete'
    });
  },
  
  // 获取座位统计
  getStatistics: (params) => {
    return request({
      url: '/admin/seat/statistics',
      method: 'get',
      params
    });
  },
  
  // 更新座位
  updateSeat: (id, data) => {
    return request({
      url: `/admin/seat/${id}`,
      method: 'put',
      data
    });
  }
};

export default seatApi;
