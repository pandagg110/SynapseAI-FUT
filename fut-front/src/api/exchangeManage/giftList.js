import request from '@/api/request'

const giftApi = {
  // 获取礼物列表
  getGiftList: (params) => {
    return request({
      url: '/admin/gift/list',
      method: 'get',
      params
    })
  },
  
  // 获取礼物详情
  getGiftDetail: (id) => {
    return request({
      url: `/admin/gift/${id}`,
      method: 'get'
    })
  },
  
  // 新增礼物
  createGift: (data) => {
    return request({
      url: '/admin/gift/create',
      method: 'post',
      data
    })
  },
  
  // 更新礼物
  updateGift: (id, data) => {
    return request({
      url: `/admin/gift/${id}`,
      method: 'put',
      data
    })
  },
  
  // 删除礼物
  deleteGift: (id) => {
    return request({
      url: `/admin/gift/${id}`,
      method: 'delete'
    })
  },
  
  // 更新礼物状态（上下架）
  updateGiftStatus: (id, status) => {
    return request({
      url: `/admin/gift/${id}/status`,
      method: 'put',
      data: { status }
    })
  }
}

export default giftApi