import request from '../request'

// 导出数据
export const exportData = (data) => {
  return request({
    url: '/admin/export',
    method: 'post',
    data
  })
}

// 获取导出历史
export const getExportHistory = () => {
  return request({
    url: '/admin/export/history',
    method: 'get'
  })
}
