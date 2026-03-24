// pages/index/ticket/myTicket.js
import ticketApi from '../../../api/ticket'

Page({

  /**
   * 页面的初始数据
   */
  data: {
    userTickets: [],
    currentTicketIndex: 0,
    qrCodeRefreshTimer: null
  },

  /**
   * 生命周期函数--监听页面加载
   */
  onLoad(options) {
    this.getUserTickets()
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
    this.getUserTickets()
    // 启动二维码刷新定时器
    this.startQRCodeRefreshTimer()
  },

  /**
   * 生命周期函数--监听页面隐藏
   */
  onHide() {
    // 停止二维码刷新定时器
    this.stopQRCodeRefreshTimer()
  },

  /**
   * 生命周期函数--监听页面卸载
   */
  onUnload() {
    // 停止二维码刷新定时器
    this.stopQRCodeRefreshTimer()
  },

  /**
   * 页面相关事件处理函数--监听用户下拉动作
   */
  onPullDownRefresh() {
    this.getUserTickets()
    wx.stopPullDownRefresh()
  },

  /**
   * 页面上拉触底事件的处理函数
   */
  onReachBottom() {

  },

  /**
   * 获取用户票务列表
   */
  getUserTickets() {
    // wx.showLoading({
    //   title: '加载中...'
    // })
    
    ticketApi.getUserTickets()
      .then(res => {
        console.log('获取用户票务列表成功:', res)
        if (res.code === 200) {
          const userTickets = this.transData(res.data || [])
          console.log('转换后的票务列表:', userTickets)
          this.setData({
            userTickets: userTickets
          })
        } else {
          wx.showToast({
            title: res.message || '获取票务列表失败',
            icon: 'none'
          })
        }
      })
      .catch(err => {
        console.error('获取用户票务列表失败:', err)
        wx.showToast({
          title: '获取票务列表失败',
          icon: 'none'
        })
      })
      .finally(() => {
        wx.hideLoading()
      })
  },

  /**
   * 手动刷新二维码
   */
  handleToRefreshQrcode() {
    console.log('手动刷新二维码')
    this.refreshQRCodes() // 刷新
    this.startQRCodeRefreshTimer() // 重置定时器
  },
    
  /**
   * 启动二维码刷新定时器
   */
  startQRCodeRefreshTimer() {
    // 清除之前的定时器
    this.stopQRCodeRefreshTimer()
    
    // 每60秒刷新一次二维码
    this.data.qrCodeRefreshTimer = setInterval(() => {
      this.refreshQRCodes()
    }, 60000)
  },

  /**
   * 停止二维码刷新定时器
   */
  stopQRCodeRefreshTimer() {
    if (this.data.qrCodeRefreshTimer) {
      clearInterval(this.data.qrCodeRefreshTimer)
      this.data.qrCodeRefreshTimer = null
    }
  },

  /**
   * 刷新所有二维码
   */
  refreshQRCodes() {
    const { userTickets } = this.data
    
    userTickets.forEach(ticket => {
      ticketApi.refreshQRCode(ticket.id)
        .then(res => {
          if (res.code === 200) {
            // 更新二维码
            this.setData({
              userTickets: userTickets.map(t => {
                if (t.id === ticket.id) {
                  return {
                    ...t,
                    qr_code: res.data.qr_code,
                    qr_code_expire: res.data.qr_code_expire
                  }
                }
                return t
              })
            })
          }
        })
        .catch(err => {
          console.error('刷新二维码失败:', err)
        })
    })
  },

  /**
   * 复制订单号
   */
  copyOrderId(e) {
    const orderId = e.currentTarget.dataset.orderId
    wx.setClipboardData({
      data: orderId,
      success: function(res) {
        wx.showToast({
          title: '复制成功',
          icon: 'success'
        })
      },
      fail: function(err) {
        wx.showToast({
          title: '复制失败',
          icon: 'none'
        })
      }
    })
  },

  /**
   * 切换到上一张票
   */
  switchToPrevTicket() {
    const { userTickets, currentTicketIndex } = this.data
    if (currentTicketIndex > 0) {
      this.setData({
        currentTicketIndex: currentTicketIndex - 1
      })
    }
  },

  /**
   * 切换到下一张票
   */
  switchToNextTicket() {
    const { userTickets, currentTicketIndex } = this.data
    if (currentTicketIndex < userTickets.length - 1) {
      this.setData({
        currentTicketIndex: currentTicketIndex + 1
      })
    }
  },

  transData(tickets) {
    return tickets.map(ticket => ({
      ...ticket,
      attendee_id_card: ticket.ticket_info?.idCard ? this.formatIdCard(ticket.ticket_info.idCard) : ''
    }))
  },
  /**
   * 处理身份证号，在第10~13位上加上掩码
   */
  formatIdCard(idCard) { 
    if (!idCard) return ''
    if (idCard.length < 14) return idCard
    return idCard.substring(0, 9) + 'xxxx' + idCard.substring(13)
  }
})