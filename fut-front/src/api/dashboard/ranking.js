import request from '../request'

// 获取排行榜数据
export const getRankingData = () => {
  return request({
    url: '/admin/ranking',
    method: 'get'
  })
}
