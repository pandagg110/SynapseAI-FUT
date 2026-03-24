// pages/index/schedule.js
import { callCloudContainer } from '../../api/request'

Page({

  /**
   * 页面的初始数据
   */
  data: {
    currentDateIndex: 0,
    dateList: [
      {
        num: 'DAY1',
        date: '4月8日'
      },
      {
        num: 'DAY2',
        date: '4月9日'
      }
    ],
    agenda: {
      first_day_image: '',
      second_day_image: ''
    },
    loading: false
  },

  /**
   * 生命周期函数--监听页面加载
   */
  onLoad(options) {
    this.getAgenda()
  },

  /**
   * 获取大会议程数据
   */
  getAgenda() {
    this.setData({ loading: true })
    
    callCloudContainer('/api/agenda/list', {}, true, 'GET')
      .then((res) => {
        console.log('获取大会议程成功:', res)
        if (res.code === 200 && res.data.agendas) {
          this.setData({
            agenda: res.data.agendas[0]
          })
        }
      })
      .catch((err) => {
        console.error('获取大会议程失败:', err)
      })
      .finally(() => {
        this.setData({ loading: false })
      })
  },

  /**
   * 切换日期
   */
  switchDate(e) {
    const index = e.currentTarget.dataset.index
    this.setData({
      currentDateIndex: index
    })
  },

  /**
   * 图片预览
   */
  previewImg(e) {
    const img = e.target.dataset?.url
    wx.previewImage({
      urls: [img]
    })
  },

  /**
   * 生命周期函数--监听页面初次渲染完成
   */
  onReady() {

  },

  /**
   * 生命周期函数--监听页面显示
   */
  onShow() {

  },

  /**
   * 生命周期函数--监听页面隐藏
   */
  onHide() {

  },

  /**
   * 生命周期函数--监听页面卸载
   */
  onUnload() {

  },

  /**
   * 页面相关事件处理函数--监听用户下拉动作
   */
  onPullDownRefresh() {

  },

  /**
   * 页面上拉触底事件的处理函数
   */
  onReachBottom() {

  }
})