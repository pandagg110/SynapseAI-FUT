// pages/fut/fut.js
import { callCloudContainer } from '../../api/request'
import { priceFixed2 } from '../../utils/index'

Page({

  /**
   * 页面的初始数据
   */
  data: {
    futCoinLog: [],
    loading: false,
    loadingMore: false,
    futBalance: 0,
    futBalanceStr: '0',
    loadingBalance: false,
    showQRCodeModal: false,
    qrCodeUrl: '',
    countdown: 60,
    countdownTimer: null,
    pollTimer: null,
    transactionResult: null,
    refreshing: false,
    // CDK兑换弹窗
    showCdkExchangeModal: false,
    cdkCode: '',
    cdkResult: null,
    cdkLoading: false,
    // 分页相关
    page: 1,
    pageSize: 10,
    hasMore: true
  },

  /**
   * 生命周期函数--监听页面加载
   */
  onLoad(options) {
    if (!this.checkGuest()) {
      this.getFutBalance()
      this.getFutCoinLog()
    }
  },

  /**
   * 生命周期函数--监听页面显示
   */
  onShow() {
    // 设置tabBar选中状态
    if (typeof this.getTabBar === 'function' && this.getTabBar()) {
      this.getTabBar().setData({
        selected: 1
      })
    }
    if (!this.checkGuest()) {
      this.getFutBalance()
      this.getFutCoinLog()
    }
  },

  /**
   * 格式化时间
   * @param {string} dateString - 时间字符串
   * @returns {string} 格式化后的时间字符串 YYYY-MM-DD hh:mm:ss
   */
  formatTime(dateString) {
    if (!dateString) return '';
    const date = new Date(dateString);
    const year = date.getFullYear();
    const month = String(date.getMonth() + 1).padStart(2, '0');
    const day = String(date.getDate()).padStart(2, '0');
    const hours = String(date.getHours()).padStart(2, '0');
    const minutes = String(date.getMinutes()).padStart(2, '0');
    const seconds = String(date.getSeconds()).padStart(2, '0');
    return `${year}-${month}-${day} ${hours}:${minutes}:${seconds}`;
  },

  /**
   * 获取 FUT 余额
   */
  getFutBalance() {
    if (this.data.loadingBalance) return;

    this.setData({ loadingBalance: true });
    callCloudContainer('/api/fut-coin/balance', {}, false, 'GET')
      .then((res) => {
        if (res.code === 200) {
          this.setData({
            futBalance: res.data.balance || 0,
            futBalanceStr: priceFixed2(res.data.balance) || '0'
          })
        }
      })
      .catch((err) => {
        console.error('获取FUT币余额失败:', err)
      })
      .finally(() => {
        this.setData({ loadingBalance: false })
      })
  },

  /**
   * 跳转规则页
   */
  onRule() {
    wx.navigateTo({
      url: '/pages/fut/futRule',
    })
  },

  /**
   * 显示二维码弹窗
   */
  showQRCode() {
    // 检查是否为游客
    if (this.checkGuest()) {
      // 游客身份，呼起微信登录
      wx.showModal({
        title: '提示',
        content: '交易码功能需要登录微信账号',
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
      this.setData({ showQRCodeModal: true })
      this.generateQRCode()
    }
  },

  /**
   * 隐藏二维码弹窗
   */
  hideQRCode() {
    this.clearCountdown()
    this.clearPolling()
    this.setData({ 
      showQRCodeModal: false,
      qrCodeUrl: '',
      countdown: 60,
      transactionResult: null
    })
  },

  /**
   * 阻止事件冒泡
   */
  stopPropagation() {
    // 阻止事件冒泡，防止点击弹窗内容关闭弹窗
  },

  /**
   * 生成二维码
   */
  generateQRCode() {
    callCloudContainer('/api/fut-coin/qr-code', {}, true, 'GET')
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
   * 刷新二维码
   */
  refreshQRCode() {
    this.setData({ refreshing: true });
    // 模拟网络请求延迟
    setTimeout(() => {
      this.clearCountdown();
      this.clearPolling();
      this.setData({ countdown: 60 });
      this.generateQRCode();
      this.setData({ refreshing: false });
    }, 500);
  },

  /**
   * 开始倒计时
   */
  startCountdown() {
    this.clearCountdown() // 先清除之前的计时器
    
    const timer = setInterval(() => {
      this.setData({
        countdown: this.data.countdown - 1
      })
      
      if (this.data.countdown <= 0) {
        this.clearCountdown()
      }
    }, 1000)
    
    this.setData({ countdownTimer: timer })
  },

  /**
   * 清除倒计时
   */
  clearCountdown() {
    if (this.data.countdownTimer) {
      clearInterval(this.data.countdownTimer)
      this.setData({ countdownTimer: null })
    }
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
    callCloudContainer('/api/fut-coin/logs', {}, false, 'GET')
      .then((res) => {
        if (res.code === 200 && res.data.logs && res.data.logs.length > 0) {
          // 查找最近的交易记录
          const recentLog = res.data.logs[0];
          const now = new Date();
          const logTime = new Date(recentLog.created_at);
          
          // 检查是否是最近30秒内的交易
          if (now - logTime < 30000) {
            // 交易成功，显示结果
            this.setData({
              transactionResult: recentLog,
              showQRCodeModal: false
            });
            this.clearPolling();
            this.clearCountdown();
            this.getFutBalance();
            this.getFutCoinLog();
            
            // 显示成功提示
            wx.showToast({
              title: `交易成功，${recentLog.type === 'grant' ? '获得' : '扣除'}${recentLog.amount} FUT币`,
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
   * 获取FUT币收支记录
   * @param {boolean} isLoadMore - 是否加载更多
   */
  getFutCoinLog(isLoadMore = false) {
    console.log('获取FUT币收支记录', isLoadMore)
    // 计算请求页码
    const requestPage = isLoadMore ? this.data.page : 1;

    if (isLoadMore) {
      if (this.data.loadingMore || !this.data.hasMore) return;
      this.setData({ loadingMore: true });
    } else {
      this.setData({ loading: true, page: 1, hasMore: true });
    }

    const params = {
      page: requestPage,
      page_size: this.data.pageSize
    };
    console.log('获取FUT币收支记录参数', params, isLoadMore)
    callCloudContainer('/api/fut-coin/logs', params, false, 'GET')
      .then((res) => {
        if (res.code === 200) {
          // 格式化时间
          const newLogs = (res.data.logs || []).map(item => ({
            ...item,
            formattedTime: this.formatTime(item.created_at)
          }));

          // 判断是否还有更多数据
          const total = res.data.total || 0;
          const currentCount = isLoadMore ? this.data.futCoinLog.length + newLogs.length : newLogs.length;
          const hasMore = currentCount < total;

          this.setData({
            futCoinLog: isLoadMore ? [...this.data.futCoinLog, ...newLogs] : newLogs,
            hasMore: hasMore,
            page: requestPage + 1
          })
        } else {
          wx.showToast({ title: res.message || '获取收支记录失败', icon: 'none' })
        }
      })
      .catch((err) => {
        console.error('获取收支记录失败:', err)
        wx.showToast({ title: '网络错误', icon: 'none' })
      })
      .finally(() => {
        this.setData({ loading: false, loadingMore: false })
        wx.stopPullDownRefresh()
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
    // 加载更多数据
    console.log('onReachBottom', this.data.hasMore)
    if (this.data.hasMore) {
      this.getFutCoinLog(true);
    }
  },

  /**
   * 跳转礼物兑换页
   */
  goGiftList() {
    // 检查是否到了4月8日
    const now = new Date();
    const openDate = new Date('2026-04-08');
    
    if (now >= openDate) {
      // 检查是否为游客
      if (this.checkGuest()) {
        // 游客身份，呼起微信登录
        wx.showModal({
          title: '提示',
          content: '兑换礼品需要登录微信账号',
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
        wx.navigateTo({
          url: '/pages/fut/giftList',
        })
      }
    } else {
      wx.showToast({
        title: '礼品兑换功能将在4月8日开启',
        icon: 'none',
        duration: 2000
      })
    }
  },

  /**
   * 检查是否为游客
   * @returns {boolean} 是否为游客
   */
  checkGuest() {
    const userInfo = wx.getStorageSync('userInfo');
    return userInfo && userInfo.user_type === 'guest';
  },

  /**
   * CDKEY兑换 - 显示弹窗
   */
  goFutExchange() {
    // 显示CDK兑换弹窗
    this.setData({
      showCdkExchangeModal: true,
      cdkCode: '',
      cdkResult: null
    });
  },

  /**
   * CDK兑换弹窗 - 隐藏弹窗
   */
  hideCdkExchange() {
    this.setData({
      showCdkExchangeModal: false,
      cdkCode: '',
      cdkResult: null
    });
  },

  /**
   * CDK兑换 - 阻止事件冒泡
   */
  stopCdkPropagation() {
    // 阻止事件冒泡
  },

  /**
   * CDK兑换 - 输入CDK码
   */
  onInputCdk(e) {
    this.setData({
      cdkCode: e.detail.value
    });
  },

  /**
   * CDK兑换 - 提交兑换
   */
  async exchangeCdk() {
    // 检查是否为游客
    if (this.checkGuest()) {
      // 游客身份，呼起微信登录
      wx.showModal({
        title: '提示',
        content: 'CDKEY兑换需要登录账号才能兑换',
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
      return;
    }

    const { cdkCode } = this.data;

    if (!cdkCode || cdkCode.length !== 12) {
      wx.showToast({
        title: '请输入12位CDK码',
        icon: 'none'
      });
      return;
    }

    this.setData({ cdkLoading: true });

    try {
      const res = await callCloudContainer('/api/cdk/exchange', {
        cdk_code: cdkCode
      }, true, 'POST');

      console.log('CDK兑换结果:', res);

      if (res.code === 200) {
        this.setData({
          cdkResult: {
            success: true,
            futAmount: res.data.fut_amount,
            remainingCoin: res.data.remaining_coin
          }
        });
        // 刷新FUT余额
        this.getFutBalance();
        // 刷新近期兑换记录
        this.getFutCoinLog();
        wx.showToast({
          title: '兑换成功',
          icon: 'success'
        });
      } else {
        this.setData({
          cdkResult: {
            success: false,
            message: res.message
          }
        });
        wx.showToast({
          title: res.message || '兑换失败',
          icon: 'none'
        });
      }
    } catch (error) {
      console.error('CDK兑换失败:', error);
      wx.showToast({
        title: '兑换失败',
        icon: 'none'
      });
    } finally {
      this.setData({ cdkLoading: false });
    }
  },

  /**
   * CDK兑换 - 重置
   */
  resetCdkExchange() {
    this.setData({
      cdkCode: '',
      cdkResult: null
    });
  },
})