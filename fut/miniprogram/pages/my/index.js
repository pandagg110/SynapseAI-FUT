// pages/my/index.js
import userApi from '../../api/user'
import ticketApi from '../../api/ticket'
import { callCloudContainer } from '../../api/request'
import { priceFixed2 } from '../../utils/index'

Page({
  data: {
    userInfo: {},
    futBalance: 0,
    futBalanceStr: '',
    orderList: [],
    userTickets: [],
    showRefundModal: false,
    refundOrder: {},
    canRefund: true,
    refundAmount: 0,
    refundPercentage: 100,
    nicknameInput: '',
    avatarInput: null,
    showAvatarModal: false
  },

  onLoad(options) {
    this.getUserInfo();
    this.getFutBalance();
    this.getUserTickets();
    // 检查是否在允许退款的时间范围内
    this.setData({
      canRefund: this.checkRefundTime()
    });
  },

  onShow() {
    // 设置tabBar选中状态
    if (typeof this.getTabBar === 'function' && this.getTabBar()) {
      this.getTabBar().setData({
        selected: 2
      })
    }
    // 检查是否在允许退款的时间范围内
    this.setData({
      canRefund: this.checkRefundTime()
    });
    // 页面显示时刷新数据
    this.getUserInfo();
    this.getFutBalance();
    this.getOrders();
    this.getUserTickets();
  },

  /**
   * 获取用户订单
   */
  getOrders() {
    userApi.getOrders()
      .then((res) => {
        if (res.code === 200) {
          console.log('获取订单成功:', res)
          this.setData({
            orderList: res.data.orders || []
          });
        }
      })
      .catch((err) => {
        console.error('获取订单失败:', err);
      });
  },

  /**
   * 获取用户票列表
   */
  getUserTickets() {
    userApi.getUserTickets()
      .then((res) => {
        if (res.code === 200) {
          console.log('获取用户票列表成功:', res)
          this.setData({
            userTickets: res.data || []
          });
        }
      })
      .catch((err) => {
        console.error('获取用户票列表失败:', err);
      });
  },

  /**
   * 获取用户信息
   */
  getUserInfo() {
    callCloudContainer('/api/user/info', {}, false, 'GET')
      .then((res) => {
        console.log('获取用户信息成功:', res)
        if (res.code === 200) {
          this.setData({
            userInfo: res.data
          });
          // 更新本地存储的用户信息
          wx.setStorageSync('userInfo', res.data);
        } else {
          console.error('获取用户信息失败:', res.message)
          // 如果接口失败，从本地存储获取
          const userInfo = wx.getStorageSync('userInfo');
          if (userInfo) {
            this.setData({
              userInfo: userInfo
            });
          }
        }
      })
      .catch((err) => {
        console.error('获取用户信息失败:', err)
        // 如果网络错误，从本地存储获取
        const userInfo = wx.getStorageSync('userInfo');
        if (userInfo) {
          this.setData({
            userInfo: userInfo
          });
        }
      })
  },

  /**
   * 获取 FUT 余额
   */
  getFutBalance() {
    callCloudContainer('/api/fut-coin/balance', {}, false, 'GET')
      .then((res) => {
        console.log('获取FUT币余额成功:', res)
        if (res.code === 200) {
          this.setData({
            futBalance: res.data.balance || 0,
            futBalanceStr: priceFixed2(res.data.balance) || '0'
          })
        } else {
          console.error('获取FUT币余额失败:', res.message)
        }
      })
      .catch((err) => {
        console.error('获取FUT币余额失败:', err)
      })
  },

  /** 退出登录 */
  onLogout() {
    // 清除本地存储的用户信息和token
    wx.removeStorageSync('userInfo');
    wx.removeStorageSync('token');
    
    // 跳转到登录页面
    wx.redirectTo({
      url: '/pages/login/login'
    });
  },

  /**
   * 跳转至购票页面
   */
  goBuyTicket() {
    wx.navigateTo({ url: '/pages/index/ticket/ticket' })
  },

  /**
   * 跳转至票夹页面
   */
  goToMyTicket() {
    wx.navigateTo({ url: '/pages/index/ticket/myTicket' })
  },

  /**
   * 跳转至订单详情页面
   */
  goOrderDetail(e) {
    const orderId = e.currentTarget.dataset.orderId
    console.log('orderId:', orderId)
    if (orderId) {
      wx.navigateTo({ url: `/pages/index/ticket/ticketDetail?orderId=${orderId}` })
    }
  },

  /**
   * 切换用户身份
   */
  toggleRole() {
    wx.navigateTo({ url: '/pages/admin/staff' })
  },

  /**
   * 计算退款金额和比例
   */
  calculateRefundAmount(amount) {
    const now = new Date();
    const fullRefundDeadline = new Date('2026-04-01T24:00:00');
    const halfRefundDeadline = new Date('2026-04-07T12:00:00');
    
    if (now <= fullRefundDeadline) {
      // 4月1日24:00前，全额退款
      return { amount, percentage: 100 };
    } else if (now > fullRefundDeadline && now <= halfRefundDeadline) {
      // 4月2日00:00到4月7日12:00前，退50%
      const halfAmount = Math.floor(amount * 0.5);
      return { amount: halfAmount, percentage: 50 };
    } else {
      // 4月7日12:00后，不允许退款
      return { amount: 0, percentage: 0 };
    }
  },

  /**
   * 显示退款确认弹窗
   */
  onShowRefundModal(e) {
    // 检查是否在允许退款的时间范围内
    if (!this.checkRefundTime()) {
      wx.showToast({
        title: '退款时间已过，无法申请退款',
        icon: 'none'
      });
      return;
    }

    console.log('显示退款确认弹窗')
    const orderItem = e.currentTarget.dataset.orderItem;
    // 计算退款金额和比例
    const { amount, percentage } = this.calculateRefundAmount(orderItem.amount);
    
    this.setData({
      showRefundModal: true,
      refundOrder: orderItem,
      refundAmount: amount,
      refundPercentage: percentage
    });
  },

  /**
   * 关闭退款确认弹窗
   */
  closeRefundModal() {
    this.setData({
      showRefundModal: false
    });
  },

  /**
   * 阻止事件冒泡
   */
  stopPropagation() {
    // 阻止事件冒泡，防止点击弹窗内容关闭弹窗
  },

  /**
   * 显示退票规则
   */
  showRefundRule() {
    wx.navigateTo({ url: '/pages/protocal/ticketProtocal' });
  },

  /**
   * 检查是否在允许退款的时间范围内
   */
  checkRefundTime() {
    const now = new Date();
    const refundDeadline = new Date('2026-04-07T12:00:00');
    return now < refundDeadline;
  },

  /**
   * 提交退款申请
   */
  submitRefund() {
    // 检查是否在允许退款的时间范围内
    if (!this.checkRefundTime()) {
      wx.showToast({
        title: '退款时间已过，无法申请退款',
        icon: 'none'
      });
      return;
    }

    const orderId = this.data.refundOrder.id;
    if (!orderId) {
      wx.showToast({
        title: '订单信息错误',
        icon: 'none'
      });
      return;
    }

    // wx.showLoading({
    //   title: '处理中...'
    // });

    // 调用退款接口
    callCloudContainer('/api/ticket/refund', {
      order_id: orderId,
      refund_fee: this.data.refundAmount,
      refund_desc: '用户申请退款',
      ticket_name: this.data.refundOrder.ticket_name
    }, true, 'POST')
      .then((res) => {
        console.log('退款申请返回:', res)
        // wx.hideLoading();
        if (res.code === 200) {
          wx.showToast({
            title: '退款申请提交成功',
            icon: 'success'
          });
          this.closeRefundModal();
          // 刷新订单列表和FUT余额
          this.getOrders();
          this.getFutBalance();
        } else {
          wx.showToast({
            title: res.message || '退款申请失败',
            icon: 'none'
          });
        }
      })
      .catch((err) => {
        // wx.hideLoading();
        console.error('退款申请失败:', err);
        wx.showToast({
          title: err.message || '退款申请失败',
          icon: 'none'
        });
      });
  },

  /** 添加头像 */
  getUserAvatar(e) {
    console.log('添加头像:', e)
    const avatarUrl = e.detail.avatarUrl
    this.setData({
      avatarInput: avatarUrl
    })
    // 调用更新用户信息接口
    // userApi.updateUserInfo({ wx_avatar: avatarUrl }).then((res) => {
    //   console.log('更新头像返回:', res)
    //   if (res.code === 200) {
    //     wx.showToast({
    //       title: '头像更新成功',
    //       icon: 'success'
    //     })
    //     // 刷新用户信息
    //     this.getUserInfo()
    //   } else {
    //     wx.showToast({
    //       title: res.message || '头像更新失败',
    //       icon: 'none'
    //     })
    //   }
    // }).catch((err) => {
    //   console.error('更新头像失败:', err)
    //   wx.showToast({
    //     title: err.message || '头像更新失败',
    //     icon: 'none'
    //   })
    // })
  },

  /** 编辑昵称 */
  editNickname() {
    console.log('编辑昵称')
    // 将当前昵称填入输入框
    this.setData({
      nicknameInput: this.data.userInfo.wx_nickname || ''
    })
    // 呼起昵称输入
    wx.showActionSheet({
      itemList: ['修改昵称'],
      success: (res) => {
        if (res.tapIndex === 0) {
          // 这里可以添加更多逻辑，比如聚焦输入框
        }
      }
    })
  },

  /** 监听昵称输入 */
  onNicknameInput(e) {
    this.setData({
      nicknameInput: e.detail.value
    })
  },

  /** 保存昵称 */
  saveNickname() {
    const nickname = this.data.nicknameInput.trim()
    if (!nickname) {
      wx.showToast({
        title: '昵称不能为空',
        icon: 'none'
      })
      return
    }

    // 调用更新用户信息接口
    userApi.updateUserInfo({ wx_nickname: nickname }).then((res) => {
      console.log('更新昵称返回:', res)
      if (res.code === 200) {
        wx.showToast({
          title: '昵称更新成功',
          icon: 'success'
        })
        // 刷新用户信息
        this.getUserInfo()
        // 清空输入框
        this.setData({
          nicknameInput: ''
        })
      } else {
        wx.showToast({
          title: res.message || '昵称更新失败',
          icon: 'none'
        })
      }
    }).catch((err) => {
      console.error('更新昵称失败:', err)
      wx.showToast({
        title: err.message || '昵称更新失败',
        icon: 'none'
      })
    })
  },

  /**
   * 打开获取头像信息弹窗
   */
  getWxAvatarModal() {
    if (this.checkGuest()) {
      // 游客身份，呼起微信登录
      wx.showModal({
        title: '提示',
        content: '请先登录微信账号',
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
    } else this.setData({
      showAvatarModal: true,
      avatarInput: this.data.userInfo.wx_avatar,
      nicknameInput: this.data.userInfo.wx_nickname
    })
  },
  /**
   * 关闭头像弹窗
   */
  closeGetWxAvatarModal() {
    this.setData({
      showAvatarModal: false
    });
  },

  /**
   * 阻止事件冒泡
   */
  stopAvatarPropagation() {
    // 阻止事件冒泡
  },

  /**
   * 允许
   */
  comfirmSubmit() {
    if (!this.data.avatarInput || !this.data.nicknameInput) {
      wx.showToast({
        title: '请完善头像和昵称',
        icon: 'none'
      })
      return
    }
    userApi.updateUserInfo({
      wx_avatar: this.data.avatarInput,
      wx_nickname: this.data.nicknameInput
    }).then((res) => {
      console.log('更新返回:', res)
      if (res.code === 200) {
        wx.showToast({
          title: '信息更新成功',
          icon: 'success'
        })
        // 刷新用户信息
        this.getUserInfo()
        this.closeGetWxAvatarModal()
      } else {
        wx.showToast({
          title: res.message || '信息更新失败',
          icon: 'none'
        })
      }
    }).catch((err) => {
      console.error('更新信息失败:', err)
      wx.showToast({
        title: err.message || '信息更新失败',
        icon: 'none'
      })
    })
  },

  /**
   * 检查是否为游客
   * @returns {boolean} 是否为游客
   */
  checkGuest() {
    const userInfo = wx.getStorageSync('userInfo')
    return userInfo && userInfo.user_type === 'guest'
  },

  /** 取消订单 */
  cancelOrder(e) {
    const orderId = e.currentTarget.dataset.orderId;
    if (!orderId) {
      wx.showToast({
        title: '订单信息错误',
        icon: 'none'
      });
      return;
    }

    wx.showModal({
      title: '确认取消',
      content: '确定要取消该订单吗？',
      cancelText: '取消',
      confirmText: '确定',
      success: (res) => {
        if (res.confirm) {
          // wx.showLoading({
          //   title: '处理中...'
          // });

          userApi.cancelOrder(orderId)
            .then((res) => {
              // wx.hideLoading();
              if (res.code === 200) {
                wx.showToast({
                  title: '订单取消成功',
                  icon: 'success'
                });
                // 刷新订单列表
                this.getOrders();
              } else {
                wx.showToast({
                  title: res.message || '取消订单失败',
                  icon: 'none'
                });
              }
            })
            .catch((err) => {
              // wx.hideLoading();
              console.error('取消订单失败:', err);
              wx.showToast({
                title: err.message || '取消订单失败',
                icon: 'none'
              });
            });
        }
      }
    });
  },

  /** 继续支付 */
  continuePay(e) {
    const orderId = e.currentTarget.dataset.orderId;
    const payParams = e.currentTarget.dataset.payParams;
    const ticketInfo  = that.data;
    console.log('payParams:', payParams)
    if (!orderId) {
      wx.showToast({
        title: '订单信息错误',
        icon: 'none'
      });
      return;
    }

    // wx.showLoading({
    //   title: '处理中...'
    // });

    // 从用户信息中获取openid
    const userInfo = wx.getStorageSync('userInfo');
    const openid = userInfo && userInfo.openid;
    if (!openid) {
      // wx.hideLoading();
      wx.showModal({
        title: '提示',
        content: '您还未登录，请先登录',
        confirmText: '去登录',
        success: (res) => {
          if (res.confirm) {
            wx.navigateTo({
              url: '/pages/login/login'
            });
          }
        }
      });
      return;
    }

    const that = this;
    // 调用微信支付API
    wx.requestPayment({
      timeStamp: payParams.timeStamp,
      nonceStr: payParams.nonceStr,
      package: payParams.package,
      signType: payParams.signType,
      paySign: payParams.paySign,
      success(res) {
        // 支付回调
        ticketApi.payCallback(order_no).then(res => {
          if (res.code === 200) {
            // 支付成功后，微信会通过回调通知后端，无需手动调用
            wx.showToast({
              title: '支付成功',
              icon: 'success'
            })

            // 保存购票信息到本地存储
            wx.setStorageSync('ticketInfo', that.data.ticketInfo);
            // 刷新订单列表
            that.getOrders();

            // // 发送短信通知
            // const ticketType = ticketInfo.ticket_name.includes('单日') ? '单' : ticketInfo.ticket_name.includes('双日') ? '双' : '';
            // const dateRange = ticketInfo.ticket_date;
            // // 调用发送短信接口
            // callCloudContainer('/api/sms/send', {
            //   phoneNumber: ticketInfo.phone,
            //   ticketType: ticketType,
            //   dateRange: dateRange,
            //   orderNo: order_no
            // }, true, 'POST').then(res => {
            //   console.log('发送短信接口调用结果:', res);
            // }).catch(err => {
            //   console.error('调用发送短信接口失败:', err);
            // });
          } else {
            throw new Error(res.message || '支付回调失败')
          }
        })
      },
      fail(res) {
        console.error('支付失败:', res);
        wx.showToast({
          title: '支付失败',
          icon: 'none'
        });
      }
    })
  }
});
