// pages/index/func/meetGuide.js
import { callCloudContainer } from '../../../api/request'

Page({

  /**
   * 页面的初始数据
   */
  data: {
    guideImage: ''
  },

  /**
   * 生命周期函数--监听页面加载
   */
  onLoad(options) {
    this.getGuideImage()
  },

  /**
   * 获取参会指南图片
   */
  getGuideImage() {
    callCloudContainer('/api/booth/guide', {}, false, 'GET')
      .then((res) => {
        if (res.code === 200) {
          console.log('获取参会指南图片成功:', res)
          this.setData({
            guideImage: res.data.guide_image || ''
          })
        }
      })
      .catch((err) => {
        console.error('获取参会指南图片失败:', err)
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