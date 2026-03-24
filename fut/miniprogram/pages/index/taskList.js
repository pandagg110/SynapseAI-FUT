// pages/index/taskList.js
import { callCloudContainer } from '../../api/request'

Page({

  /**
   * 页面的初始数据
   */
  data: {
    taskList: [],
    loading: false,
    checkText: ['一', '二', '三', '四', '五'],
    qrcode: '',
    futCoin: 0,
    signingIn: false,
    taskId: 4,
    isFromTimeline: false
  },

  /**
   * 生命周期函数--监听页面加载
   */
  onLoad(options) {
    // 处理从朋友圈点击进入的场景
    if (options.from === 'timeline') {
      console.log('从朋友圈分享卡片进入')
      this.setData({ isFromTimeline: true })
      // 只展示分享图片，不请求数据
      return
    }
    
    this.getTaskList()
    if (!this.isGuest()) {
      this.getFutCoinBalance()
    }
    // 启用分享到朋友圈
    wx.showShareMenu({
      withShareTicket: true,
      menus: ['shareAppMessage', 'shareTimeline']
    })
  },

  /**
   * 获取FUT币余额
   */
  getFutCoinBalance() {
    if (this.isGuest()) {
      console.log('游客身份，不获取FUT币余额')
      return
    }
    callCloudContainer('/api/fut-coin/balance', {}, true, 'GET')
      .then((res) => {
        console.log('获取FUT币余额成功:', res)
        if (res.code === 200) {
          this.setData({
            futCoin: res.data.balance || 0
          })
        } else {
          console.error('获取FUT币余额失败:', res.message)
        }
      })
      .catch((err) => {
        console.error('获取FUT币余额失败:', err)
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
    // 从其他页面返回时刷新任务列表和FUT币余额
    if (!this.data.isFromTimeline) {
      this.getTaskList()
      if (!this.isGuest()) {
        this.getFutCoinBalance()
      }
    }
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
   * 检查是否为游客
   * @returns {boolean} 是否为游客
   */
  isGuest() {
    const userInfo = wx.getStorageSync('userInfo');
    return userInfo && userInfo.user_type === 'guest';
  },

  /**
   * 检查是否为游客，如果是则呼起微信登录
   * @returns {boolean} 是否为游客
   */
  checkGuest() {
    if (this.isGuest()) {
      wx.showModal({
        title: '提示',
        content: '完成任务需要登录微信账号',
        cancelText: '取消',
        confirmText: '去登录',
        success: (res) => {
          if (res.confirm) {
            // 跳转到登录页面
            wx.navigateTo({
              url: '/pages/login/login'
            });
          }
        }
      });
      return true;
    }
    return false;
  },

  /**
   * 页面相关事件处理函数--监听用户下拉动作
   */
  onPullDownRefresh() {
    this.getTaskList()
  },

  /**
   * 页面上拉触底事件的处理函数
   */
  onReachBottom() {

  },

  /**
   * 用户点击右上角分享（好友）
   */
  onShareAppMessage(res) {
    console.log('分享到好友')
    // 来自右上角分享按钮，正常分享给好友
    return {
      title: '打卡 AI FUT北京亦庄 AI 未来大会，在科技浪潮里遇见 AI 的无限可能',
      path: '/pages/index/index',
      imageUrl: 'https://7072-prod-8g0exerpa1a51bdf-1401781226.tcb.qcloud.la/%E5%88%86%E4%BA%AB%E6%B5%B7%E6%8A%A5.jpg?sign=d6e3b077b075e562189b540b2ada132f&t=1773802044'
    }
  },

  /**
   * 分享到朋友圈
   * 用户点击朋友圈分享卡片进入小程序时，会携带 query 参数
   */
  onShareTimeline() {
    console.log('分享到朋友圈')

    // 用户确认后，完成分享任务
    this.completeShareTask(this.data.taskId)
    return {
      title: '打卡 AI FUT北京亦庄 AI 未来大会，在科技浪潮里遇见 AI 的无限可能',
      query: 'from=timeline',
      imageUrl: 'https://7072-prod-8g0exerpa1a51bdf-1401781226.tcb.qcloud.la/%E5%88%86%E4%BA%AB%E5%9B%BE%E7%89%87.jpg?sign=2e1fafcd5d142c7e7293807101bf2070&t=1773806731'
    }
  },

  /**
   * 获取任务列表
   */
  getTaskList() {
    this.setData({ loading: true })
    const userInfo = wx.getStorageSync('userInfo')
    const param = { user_id: userInfo ? userInfo.id : '' }
    console.log('获取任务列表', param)
    callCloudContainer('/api/task/list', param, true, 'GET')
      .then((res) => {
        console.log('获取任务列表成功:', res)
        if (res.code === 200) {
          this.setData({
            taskList: res.data.tasks || []
          })
        } else {
          wx.showToast({ title: res.message || '获取任务列表失败', icon: 'none' })
        }
      })
      .catch((err) => {
        console.error('获取任务列表失败:', err)
        wx.showToast({ title: '网络错误', icon: 'none' })
      })
      .finally(() => {
        this.setData({ loading: false })
        wx.stopPullDownRefresh()
      })
  },

  /**
   * 跳转任务详情页
   */
  onQuestion() {
    // 检查是否到了4月8日
    const now = new Date();
    const openDate = new Date('2026-04-08');
    
    if (now < openDate) {
      wx.showToast({
        title: '挑战任务功能将在4月8日开启',
        icon: 'none',
        duration: 2000
      })
      return
    }
    
    // 检查是否为游客
    if (this.checkGuest()) {
      return;
    }
    
    wx.navigateTo({
      url: '/pages/index/task/question'
    })
  },

  /**
   * 去签到
   */
  goSignIn(e) {
    // 检查是否到了4月8日
    const now = new Date();
    const openDate = new Date('2026-04-08');
    
    if (now < openDate) {
      wx.showToast({
        title: '挑战任务功能将在4月8日开启',
        icon: 'none',
        duration: 2000
      })
      return
    }

    // 检查是否为游客
    if (this.checkGuest()) {
      return;
    }
    
    const taskId = e.currentTarget.dataset.taskId
    // this.signIn(taskId, 'task_checkin_1')
    
    // 调用微信扫码API
    wx.scanCode({
      onlyFromCamera: true,
      success: (res) => {
        // 扫码成功后，调用签到接口
        const qrCodeData = res.result
        if (qrCodeData.startsWith('task_checkin_') && qrCodeData.length === 14) {
          this.signIn(taskId, qrCodeData)
        } else {
          wx.showToast({ title: '不能识别的二维码，请扫描正确的签到二维码', icon: 'none', duration: 4000 })
        }
        this.setData({ qrcode: res.result })
      },
      fail: (err) => {
        console.error('扫码失败:', err)
        wx.showToast({ title: '扫码失败', icon: 'none', duration: 4000 })
      }
    })
  },

  /**
   * 签到
   */
  signIn(taskId, qrCodeData) {
    // 防止多次调用签到接口
    if (this.data.signingIn) {
      return;
    }
    
    this.setData({ signingIn: true });
    // wx.showLoading({ title: '签到中...' })
    callCloudContainer('/api/task/sign-in', {
      task_id: taskId,
      qr_code: qrCodeData
    })
      .then((res) => {
        wx.hideLoading()
        if (res.code === 200) {
          wx.showToast({ 
            title: `签到成功，获得${res.data.reward_amount} FUT币`, 
            icon: 'success',
            duration: 2000
          })
          // 重新获取任务列表
          this.getTaskList()
        } else {
          wx.showToast({ 
            title: res.message || '签到失败', 
            icon: 'none',
            duration: 2000
          })
        }
      })
      .catch((err) => {
        wx.hideLoading()
        console.error('签到失败:', err)
        wx.showToast({ 
          title: '网络错误，请稍后重试', 
          icon: 'none',
          duration: 2000
        })
      })
      .finally(() => {
        this.setData({ signingIn: false });
      })
  },

  /**
   * 点击分享按钮，设置待完成任务标记
   */
  onShareTap(e) {
    // 检查是否到了4月8日
    const now = new Date();
    const openDate = new Date('2026-04-08');
    
    if (now < openDate) {
      wx.showToast({
        title: '挑战任务功能将在4月8日开启',
        icon: 'none',
        duration: 2000
      })
      return
    }
    
    this.setData({
      taskId: e.currentTarget.dataset.taskId
    })
    // 显示分享提示
    wx.showModal({
      title: '分享到朋友圈',
      content: '请点击右上角的分享按钮，选择"分享到朋友圈"',
      cancelText: '取消',
      confirmText: '知道了',
      success: (res) => {
        if (res.confirm) {
          console.log('用户确认分享到朋友圈了')
        }
      }
    })
  },

  /**
   * 完成分享任务
   */
  completeShareTask(taskId) {
    console.log('完成分享任务', taskId)
    callCloudContainer('/api/task/complete', {
      task_id: taskId
    })
      .then((res) => {
        if (res.code === 200) {
          wx.showToast({ 
            title: `分享成功，获得${res.data.reward_amount} FUT币`, 
            icon: 'success',
            duration: 2000
          })
          // 刷新任务列表
          this.getTaskList()
        } else {
          wx.showToast({ 
            title: res.message || '分享任务处理失败', 
            icon: 'none',
            duration: 2000
          })
        }
      })
      .catch((err) => {
        console.error('完成分享任务失败:', err)
      })
  },

  /**
   * 跳转集章任务 / 展台导览页，筛选集章点的数据，并且将已集章的排在后面
   */
  goCheckpoint() {
    // 检查是否到了4月8日
    const now = new Date();
    const openDate = new Date('2026-04-08');
    
    if (now < openDate) {
      wx.showToast({
        title: '挑战任务功能将在4月8日开启',
        icon: 'none',
        duration: 2000
      })
      return
    }

    // 检查是否为游客
    if (this.checkGuest()) {
      return;
    }
    
    wx.navigateTo({
      url: '/pages/index/boothList?type=task',
      events: {
        // 监听刷新事件
        refreshTaskData: (data) => {
          console.log('接收到刷新事件:', data);
          // 刷新任务列表和FUT币余额
          this.getTaskList();
          if (!this.isGuest()) {
            this.getFutCoinBalance();
          }
        }
      }
    })
  },

  /**
   * 返回按钮点击事件
   */
  onBackPress() {
    // 检查用户是否已登录
    const userInfo = wx.getStorageSync('userInfo');
    if (userInfo && userInfo.id) {
      // 已登录，跳转到首页
      wx.switchTab({
        url: '/pages/index/index'
      });
    } else {
      // 未登录，跳转到登录页
      wx.navigateTo({
        url: '/pages/login/login'
      });
    }
  },
})