import request from '../request'

// 获取展台列表
export const getBooths = (params) => {
  return request({
    url: '/admin/booth/list',
    method: 'get',
    params
  })
}

// 创建展台
export const createBooth = (data) => {
  if (data.id) {
    // 编辑展台
    return request({
      url: `/admin/booth/${data.id}`,
      method: 'put',
      data
    })
  } else {
    // 新增展台
    return request({
      url: '/admin/booth/create',
      method: 'post',
      data
    })
  }
}

// 切换集章点状态
export const toggleCheckpoint = (id, isCheckpoint) => {
  return request({
    url: `/admin/booth/checkpoint/${id}`,
    method: 'put',
    data: { is_checkpoint: isCheckpoint }
  })
}

// 切换热门状态
export const toggleHot = (id, isHot) => {
  return request({
    url: `/admin/booth/hot/${id}`,
    method: 'put',
    data: { is_hot: isHot }
  })
}

// 获取展台签到二维码
export const getBoothCheckinQrCode = (boothId) => {
  return request({
    url: `/admin/booth/${boothId}/checkin-qr`,
    method: 'get'
  })
}
