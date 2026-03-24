// pages/index/boothDetail.js
import { callCloudContainer } from '../../api/request'

Page({

  /**
   * 页面的初始数据
   */
  data: {
    boothId: '',
    booth: {},
    tasks: [],
    loading: false,
    showTradeCodeModal: false,
    qrCodeUrl: '',
    countdown: 60,
    countdownTimer: null,
    pollTimer: null,
    currentTaskId: '',
    currentTaskName: '',
    currentTaskType: 'grant',
    currentTaskAmount: 0,
    tradeCode: '',
    showSuccessModal: false,
    transactionResult: null
  },

  /**
   * 生命周期函数--监听页面加载
   */
  onLoad(options) {
    const { id } = options
    this.setData({ boothId: id })
    if (id) {
      this.getBoothDetail(id)
    }
  },

  /**
   * 获取展台详情
   */
  getBoothDetail(id) {
    this.setData({ loading: true })
    
    callCloudContainer(`/api/booth/detail/${id}`, {}, true, 'GET')
      .then((res) => {
        console.log('获取展台详情成功:', res)
        if (res.code === 200) {
          this.setData({
            booth: res.data.booth || {}
          })
          
          // 如果是集章点，获取互动任务
          // if (res.data.booth && res.data.booth.is_checkpoint) {
            this.getBoothTasks(id)
          // }
        } else {
          wx.showToast({ title: res.message || '获取展台详情失败', icon: 'none' })
        }
      })
      .catch((err) => {
        console.error('获取展台详情失败:', err)
        wx.showToast({ title: '网络错误', icon: 'none' })
      })
      .finally(() => {
        this.setData({ loading: false })
        wx.stopPullDownRefresh()
      })
  },

  /**
   * 获取展台互动任务
   */
  getBoothTasks(boothId) {
    callCloudContainer(`/api/booth/${boothId}/tasks`, {}, true, 'GET')
      .then((res) => {
        console.log('获取展台任务成功:', res)
        if (res.code === 200) {
          this.setData({
            tasks: res.data.tasks || []
          })
        }
      })
      .catch((err) => {
        console.error('获取展台任务失败:', err)
      })
  },

  /**
   * 生命周期函数--监听页面初次渲染完成
   */
  onReady() {

  },



  /**
   * 生命周期函数--监听页面隐藏
   */
  onHide() {

  },

  /**
   * 生命周期函数--监听页面卸载
   * 页面卸载时清除定时器
   */
  onUnload() {
    this.clearCountdown();
    this.clearPolling();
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

  },

  /**
   * 显示任务交易码弹窗
   */
  showTaskTradeCode(e) {
    const userInfo = wx.getStorageSync('userInfo');
    
    // 判断是否为游客
    if (userInfo && userInfo.user_type === 'guest') {
      // 游客身份，呼起微信登录
      wx.showModal({
        title: '提示',
        content: '参与互动任务需要登录微信账号',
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
    } else {
      const { taskid, taskname, tasktype, taskamount } = e.currentTarget.dataset;
      this.setData({
        showTradeCodeModal: true,
        currentTaskId: taskid,
        currentTaskName: taskname,
        currentTaskType: tasktype,
        currentTaskAmount: taskamount,
        currentTaskCoinType: tasktype, // 保存任务类型：reward-奖励，consume-消费
        countdown: 60
      });
      this.generateTradeCode();
    }
  },

  /**
   * 关闭交易码弹窗
   */
  closeTradeCodeModal() {
    this.clearCountdown();
    this.clearPolling();
    this.setData({
      showTradeCodeModal: false,
      currentTaskId: '',
      currentTaskName: '',
      tradeCode: '',
      countdown: 60
    });
  },

  /**
   * 生成交易码
   */
  generateTradeCode() {
    const { currentTaskId, currentTaskName, currentTaskAmount, boothId, currentTaskCoinType } = this.data;
    callCloudContainer('/api/fut-coin/qr-code', {
      task_id: currentTaskId,
      task_name: currentTaskName,
      task_amount: currentTaskAmount,
      booth_id: boothId,
      coin_type: currentTaskCoinType
    }, true, 'GET')
      .then((res) => {
        if (res.code === 200) {
          this.setData({ qrCodeUrl: res.data.qr_code_url })
          this.startCountdown()
          this.startPolling()
        } else {
          wx.showToast({ title: res.message || '生成二维码失败', icon: 'none' })
        }
      })
      .catch((err) => {
        console.error('生成二维码失败:', err)
        wx.showToast({ title: '生成二维码失败', icon: 'none' })
      })
  },

  /**
   * 开始轮询交易状态
   */
  startPolling() {
    this.clearPolling();
    const timer = setInterval(() => {
      this.checkTransactionStatus();
    }, 3000); // 每3秒轮询一次
    this.setData({ pollTimer: timer });
  },

  /**
   * 检查交易状态
   */
  checkTransactionStatus() {
    const { boothId, currentTaskId } = this.data;
    const param = {
      booth_id: boothId,
      booth_task_id: currentTaskId
    }
    console.log('检查交易状态参数:', param);
    callCloudContainer('/api/fut-coin/logs', param, false, 'GET')
      .then((res) => {
        if (res.code === 200 && res.data.logs && res.data.logs.length > 0) {
          // 查找最近的与当前任务相关的交易记录
          const recentLog = res.data.logs.find(log => 
            log.description && log.description.includes(this.data.currentTaskName)
          );
          
          if (recentLog) {
            // 交易成功，显示结果
            this.setData({
              transactionResult: recentLog,
              showTradeCodeModal: false,
              showSuccessModal: true
            });
            this.clearPolling();
            this.clearCountdown();
            this.getBoothDetail(this.data.boothId)
            
            // 发送事件通知任务挑战页面刷新数据
            this.sendRefreshEvent();
            
            // 显示成功提示ye 
            wx.showToast({
              title: `交易成功，获得${recentLog.amount} FUT币`,
              icon: 'success',
              duration: 2000
            });
          }
        }
      })
      .catch((err) => {
        console.error('检查交易状态失败:', err);
      });
  },

  /**
   * 清除轮询定时器
   */
  clearPolling() {
    if (this.data.pollTimer) {
      clearInterval(this.data.pollTimer);
      this.setData({ pollTimer: null });
    }
  },

  /**
   * 刷新交易码
   */
  refreshTradeCode() {
    this.setData({ refreshing: true });
    // 模拟网络请求延迟
    setTimeout(() => {
      this.generateTradeCode();
      this.setData({
        countdown: 60,
        refreshing: false
      });
      this.startCountdown();
    }, 500);
  },

  /**
   * 开始倒计时
   */
  startCountdown() {
    this.clearCountdown();
    const timer = setInterval(() => {
      this.setData({
        countdown: this.data.countdown - 1
      });
      if (this.data.countdown <= 0) {
        this.clearCountdown();
      }
    }, 1000);
    this.setData({ countdownTimer: timer });
  },

  /**
   * 清除倒计时
   */
  clearCountdown() {
    if (this.data.countdownTimer) {
      clearInterval(this.data.countdownTimer);
      this.setData({ countdownTimer: null });
    }
  },

  /**
   * 阻止事件冒泡
   */
  stopPropagation() {
    // 阻止事件冒泡，防止点击弹窗内容时关闭弹窗
  },



  /**
   * 关闭结果弹窗
   */
  closeResultModal() {
    this.setData({ showSuccessModal: false })
  },

  /**
   * 发送刷新事件
   */
  sendRefreshEvent() {
    // 获取事件通道
    const eventChannel = this.getOpenerEventChannel();
    // 发送刷新事件
    eventChannel.emit('refreshTaskData', { refresh: true });
    console.log('发送刷新事件到任务挑战页面');
  }
})