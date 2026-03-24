// pages/fut/giftList.js
import { callCloudContainer } from '../../api/request'

Page({

  /**
   * 页面的初始数据
   */
  data: {
    gifts: [],
    page: 1,
    pageSize: 10,
    loading: false,
    hasMore: true,
    userCoin: 0,
    userType: '', // 用户类型：normal, single_day, two_day, vip, staff, guest
    exchangedGiftIds: [],
    // 二维码弹框
    showQrcodeModal: false,
    qrcodeUrl: '',
    countdown: 60,
    countdownTimer: null,
    pollTimer: null,
    currentExchangeId: '',
    currentGiftName: ''
  },

  /**
   * 生命周期函数--监听页面加载
   */
  onLoad(options) {
    this.getGiftList();
    this.getUserInfo();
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
    this.getUserCoin();
    this.getGiftList();
  },

  /**
   * 获取用户FUT币余额
   */
  getUserCoin() {
    callCloudContainer('/api/fut-coin/balance', {}, true, 'GET')
      .then((res) => {
        if (res.code === 200) {
          this.setData({
            userCoin: res.data.balance || 0
          });
        }
      })
      .catch((err) => {
        console.error('获取用户FUT币余额失败:', err);
      });
  },

  /**
   * 获取用户信息
   */
  getUserInfo() {
    callCloudContainer('/api/user/info', {}, true, 'GET')
      .then((res) => {
        if (res.code === 200 && res.data) {
          this.setData({
            userType: res.data.user_type || ''
          });
        }
      })
      .catch((err) => {
        console.error('获取用户信息失败:', err);
      });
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
    this.clearCountdown();
  },

  /**
   * 页面相关事件处理函数--监听用户下拉动作
   */
  onPullDownRefresh() {
    // 重置分页参数
    this.setData({
      page: 1,
      hasMore: true
    });
    this.getGiftList();
    wx.stopPullDownRefresh();
  },

  /**
   * 滚动到底部触发加载更多
   */
  onScrollToLower() {
    console.log('滚动到底部事件触发');
    if (this.data.hasMore && !this.data.loading) {
      this.getGiftList(true);
    }
  },

  /**
   * 获取礼品列表
   */
  getGiftList(loadMore = false) {
    if (this.data.loading || (!loadMore && !this.data.hasMore)) {
      return;
    }

    this.setData({ loading: true });

    const { page, pageSize, gifts } = this.data;
    const currentPage = loadMore ? page + 1 : 1;

    const params = {
      page: currentPage,
      pageSize: pageSize
    };

    callCloudContainer('/api/gifts/list', params, true, 'GET')
      .then((res) => {
        console.log('获取礼品列表成功:', res);
        if (res.code === 200) {
          const newGifts = res.data.gifts || [];
          // 接口已返回 isExchanged 状态
          const updatedGifts = loadMore ? [...gifts, ...newGifts] : newGifts;

          // 收集已兑换的礼品ID
          const exchangedIds = updatedGifts.filter(g => g.isExchanged).map(g => g.id);

          this.setData({
            gifts: updatedGifts,
            exchangedGiftIds: exchangedIds,
            page: currentPage,
            hasMore: newGifts.length === pageSize,
            loading: false
          });
        } else {
          wx.showToast({
            title: res.message || '获取礼品列表失败',
            icon: 'none'
          });
          this.setData({ loading: false });
        }
      })
      .catch((err) => {
        console.error('获取礼品列表失败:', err);
        this.setData({ loading: false });
      });
  },

  /**
   * 兑换礼品
   */
  exchangeGift(e) {
    const giftId = e.currentTarget.dataset.id;
    const gift = this.data.gifts.find(g => g.id === giftId);
    
    if (!gift) return;
    
    // 检查是否已兑换
    if (gift.isExchanged || this.data.exchangedGiftIds.includes(giftId)) {
      wx.showToast({
        title: '您已兑换过该礼品',
        icon: 'none'
      });
      return;
    }
    
    // 检查用户是否是工作人员
    if (this.data.userType === 'staff') {
      wx.showToast({
        title: '工作人员不能参与FUT币消费',
        icon: 'none'
      });
      return;
    }
    
    // 检查FUT币是否足够
    if (this.data.userCoin < gift.price) {
      wx.showToast({
        title: `FUT币不足，需要${gift.price}个FUT币`,
        icon: 'none'
      });
      return;
    }
    
    wx.showModal({
      title: '确认兑换',
      content: `确定要兑换「${gift.name}」吗？\n将扣除${gift.price}个FUT币`,
      success: (res) => {
        if (res.confirm) {
          wx.showLoading({ title: '兑换中...' });
          callCloudContainer('/api/user/exchange-gift', { gift_id: giftId }, true, 'POST')
            .then((res) => {
              console.log('兑换礼品成功:', res);
              wx.hideLoading();
              if (res.code === 200) {
                wx.showToast({
                  title: '兑换成功',
                  icon: 'success'
                });
                // 更新用户FUT币余额
                this.setData({
                  userCoin: res.data.remaining_coin
                });
                // 更新礼品列表中该礼品的兑换状态和兑换数量
                const exchangeId = res.data.exchange_id;
                const updatedGifts = this.data.gifts.map(g => {
                  if (g.id === giftId) {
                    return {
                      ...g,
                      isExchanged: true,
                      canShowQrcode: true,
                      status: 'exchanged',
                      exchangeId: exchangeId,
                      exchange_count: (g.exchange_count || 0) + 1 // 兑换数量加1，这样库存显示会自动减少
                    };
                  }
                  return g;
                });
                this.setData({
                  gifts: updatedGifts,
                  exchangedGiftIds: [...this.data.exchangedGiftIds, giftId]
                });
              } else {
                wx.showToast({
                  title: res.message || '兑换失败',
                  icon: 'none'
                });
              }
            })
            .catch((err) => {
              console.error('兑换礼品失败:', err);
              wx.hideLoading();
              wx.showToast({
                title: '网络错误',
                icon: 'none'
              });
            });
        }
      }
    });
  },

  /** 弹出核销礼物二维码 */
  showExchangeQrcode(e) {
    const giftId = e.currentTarget.dataset.id;
    const gift = this.data.gifts.find(g => g.id === giftId);
    
    if (!gift || !gift.exchangeId) {
      wx.showToast({
        title: '兑换记录不存在',
        icon: 'none'
      });
      return;
    }
    
    this.setData({
      showQrcodeModal: true,
      currentExchangeId: gift.exchangeId,
      currentGiftName: gift.name || gift.exchangedGiftName,
      countdown: 60
    });
    
    this.generateQrcode(gift.exchangeId);
    this.startPolling(); // 启动轮询
  },
  
  /** 关闭二维码弹框 */
  closeQrcodeModal() {
    this.clearCountdown();
    this.clearPolling();
    this.setData({
      showQrcodeModal: false,
      qrcodeUrl: '',
      currentExchangeId: '',
      currentGiftName: '',
      countdown: 60
    });
  },
  
  /** 生成核销二维码 */
  generateQrcode(exchangeId) {
    wx.showLoading({ title: '生成中...' });
    callCloudContainer('/api/gifts/exchange-qrcode', { exchange_id: exchangeId }, true, 'GET')
      .then((res) => {
        wx.hideLoading();
        if (res.code === 200) {
          this.setData({
            qrcodeUrl: res.data.qr_code_url
          });
          this.startCountdown();
        } else {
          wx.showToast({
            title: res.message || '生成二维码失败',
            icon: 'none'
          });
        }
      })
      .catch((err) => {
        wx.hideLoading();
        console.error('生成二维码失败:', err);
        wx.showToast({
          title: '生成二维码失败',
          icon: 'none'
        });
      });
  },
  
  /** 刷新二维码 */
  refreshQrcode() {
    if (this.data.currentExchangeId) {
      this.setData({ countdown: 60 });
      this.generateQrcode(this.data.currentExchangeId);
    }
  },
  
  /** 开始倒计时 */
  startCountdown() {
    this.clearCountdown();
    const timer = setInterval(() => {
      if (this.data.countdown <= 0) {
        this.clearCountdown();
        return;
      }
      this.setData({
        countdown: this.data.countdown - 1
      });
    }, 1000);
    this.setData({ countdownTimer: timer });
  },
  
  /** 清除倒计时 */
  clearCountdown() {
    if (this.data.countdownTimer) {
      clearInterval(this.data.countdownTimer);
      this.setData({ countdownTimer: null });
    }
  },
  
  /** 开始轮询核销状态 */
  startPolling() {
    this.clearPolling();
    const timer = setInterval(() => {
      this.checkExchangeStatus();
    }, 3000); // 每3秒轮询一次
    this.setData({ pollTimer: timer });
  },
  
  /** 清除轮询 */
  clearPolling() {
    if (this.data.pollTimer) {
      clearInterval(this.data.pollTimer);
      this.setData({ pollTimer: null });
    }
  },
  
  /** 检查核销状态 */
  checkExchangeStatus() {
    const { currentExchangeId } = this.data;
    if (!currentExchangeId) return;
    
    callCloudContainer('/api/gifts/exchange-status', { exchange_id: currentExchangeId }, false, 'GET')
      .then((res) => {
        if (res.code === 200 && res.data.is_verified) {
          // 已核销，关闭弹窗并提示
          this.clearPolling();
          this.clearCountdown();
          wx.showToast({
            title: '该礼品已核销',
            icon: 'success',
            duration: 2000
          });
          this.setData({ showQrcodeModal: false });
          // 刷新礼品列表，更新按钮状态
          this.getGiftList();
        }
      })
      .catch((err) => {
        console.error('查询核销状态失败:', err);
      });
  },
  
  /** 阻止事件冒泡 */
  stopPropagation() {
    // 阻止事件冒泡
  }
})