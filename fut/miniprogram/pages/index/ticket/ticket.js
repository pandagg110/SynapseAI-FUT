// pages/index/ticket/ticket.js
import ticketApi from '../../../api/ticket'
import { callCloudContainer } from '../../../api/request'

Page({
  /**
   * 页面的初始数据
   */
  data: {
    showUnlockModal: false,
    ticketInfo: {},
    agreementChecked: false,
    ticketList: [],
    selectedTicketId: null,
    isTicketTime: false, // 是否到达放票时间
    // CDK兑换相关
    showCdkModal: false,
    cdkLoading: false,
    cdkCode: ''
  },

  /**
   * 获取票种列表
   */
  getTicketList() {
    return new Promise((resolve, reject) => {
      ticketApi.getTicketList()
        .then(res => {
          console.log('获取票种列表成功:', res)
          const ticketList = res.data
          this.setData({
            ticketList: ticketList,
            // 默认选中第一个票种
            selectedTicketId: ticketList.length > 0 ? ticketList[0].id : null
          })
          // 计算当前选中的票种
          this.calculateSelectedTicket()
          resolve()
        })
        .catch(err => {
          console.error('获取票种列表失败:', err)
          reject(err)
        })
    })
  },

  /**
   * 选择票种
   */
  selectTicket(e) {
    const ticketId = e.currentTarget.dataset.id
    this.setData({
      selectedTicketId: ticketId
    })
    // 计算当前选中的票种
    this.calculateSelectedTicket()
  },

  /**
   * 生命周期函数--监听页面显示
   */
  onShow() {
    // 计算当前选中的票种
    this.calculateSelectedTicket()
  },

  /**
   * 计算当前选中的票种
   */
  calculateSelectedTicket() {
    const { ticketList, selectedTicketId } = this.data
    const selectedTicket = ticketList.find(ticket => ticket.id === selectedTicketId)
    this.setData({
      selectedTicket: selectedTicket
    })
  },

  /**
   * 显示解锁弹窗
   */
  showUnlockModal() {
    // 检查购票时间是否在允许范围内
    const now = new Date()
    const startDate = new Date('2026-03-23T18:00:00')
    const endDate = new Date('2026-04-07T12:00:00')
    console.log(now, startDate, endDate)
    // if (now < startDate) {
    //   wx.showToast({
    //     title: '2026年3月23日18:00售票正式开启',
    //     icon: 'none'
    //   })
    //   return
    // }
    
    if (now > endDate) {
      wx.showToast({
        title: '活动已结束',
        icon: 'none'
      })
      return
    }

    // 检查是否为游客
    if (this.checkGuest()) {
      wx.showToast({
        title: '游客',
        icon: 'none'
      })
      return;
    }
    
    // 检查购票限制：不能购买同一种票，单日票和两日票不能同时购买
    wx.showLoading({
      title: '检查中...'
    })
    
    ticketApi.getUserTickets()
      .then(res => {
        wx.hideLoading()
        console.log('检查购票限制返回:', res)
        if (res.code === 200) {
          const userTickets = res.data || []
          const selectedTicket = this.data.selectedTicket
          
          // 检查是否已经购买过同一种票
          const hasSameTicket = userTickets.some(ticket => {
            return ticket.ticket_id === selectedTicket.id
          })
          
          if (hasSameTicket) {
            wx.showToast({
              title: '抱歉，同一身份信息无法重复购买',
              icon: 'none'
            })
            return
          }
          
          // 检查是否同时购买了单日票和两日票
          const hasSingleDayTicket = userTickets.some(ticket => {
            return ticket.ticket_type === 'single_day'
          })
          
          const hasTwoDayTicket = userTickets.some(ticket => {
            return ticket.ticket_type === 'two_day'
          })
          
          if (selectedTicket.ticket_type === 'single_day' && hasTwoDayTicket) {
            wx.showModal({
              title: '提示',
              content: '抱歉，系统监测到您已购买双日票，如需购买单日票，请退票后再次购买',
              showCancel: false,
              confirmText: '确定'
            })
            return
          }
          
          if (selectedTicket.ticket_type === 'two_day' && hasSingleDayTicket) {
            wx.showModal({
              title: '提示',
              content: '抱歉，系统监测到您已购买单日票，如需购买双日票，请退票后再次购买',
              showCancel: false,
              confirmText: '确定'
            })
            return
          }

          // 检查通过，显示解锁弹窗
          this.setData({
            showUnlockModal: true
          })
        } else {
          wx.showToast({
            title: '检查失败，请重试',
            icon: 'none'
          })
        }
      })
      .catch(err => {
        wx.hideLoading()
        console.error('检查购票限制失败:', err)
        wx.showToast({
          title: '网络错误，请重试',
          icon: 'none'
        })
      })
  },

  /**
   * 关闭解锁弹窗
   */
  closeUnlockModal() {
    this.setData({
      showUnlockModal: false
    })
  },

  /**
   * 阻止事件冒泡
   */
  stopPropagation() {
    // 阻止事件冒泡，点击弹窗内容区域时不关闭弹窗
  },


  /**
   * 绑定姓名输入
   */
  bindNameInput(e) {
    this.setData({
      'ticketInfo.name': e.detail.value
    })
  },

  /**
   * 绑定手机号输入
   */
  bindPhoneInput(e) {
    this.setData({
      'ticketInfo.phone': e.detail.value
    })
  },

  /**
   * 绑定身份证输入
   */
  bindIdCardInput(e) {
    this.setData({
      'ticketInfo.idCard': e.detail.value
    })
  },

  /**
   * 绑定协议勾选
   */
  toggleAgreement() {
    this.setData({
      agreementChecked: !this.data.agreementChecked
    })
  },

  /**
   * 显示购票协议
   */
  showTicket() {
    wx.navigateTo({ url: '/pages/protocal/ticketProtocal' })
  },

  /**
   * 显示隐私政策
   */
  showPrivacy() {
    wx.navigateTo({ url: '/pages/protocal/privacyProtocal' })
  },

  /**
   * 提交购票人信息
   */
  submitTicketInfo() {
    const { name, phone, idCard } = this.data.ticketInfo
    
    // 验证输入
    if (!name) {
      wx.showToast({
        title: '请输入姓名',
        icon: 'none'
      })
      return
    }
    
    if (!phone) {
      wx.showToast({
        title: '请输入手机号',
        icon: 'none'
      })
      return
    }
    
    if (!/^1[3-9]\d{9}$/.test(phone)) {
      wx.showToast({
        title: '手机号格式不正确',
        icon: 'none'
      })
      return
    }
    
    if (!idCard) {
      wx.showToast({
        title: '请输入身份证号',
        icon: 'none'
      })
      return
    }
    
    if (!/^[1-9]\d{5}(18|19|20)\d{2}(0[1-9]|1[0-2])(0[1-9]|[12]\d|3[01])\d{3}[\dXx]$/.test(idCard)) {
      wx.showToast({
        title: '身份证号格式不正确',
        icon: 'none'
      })
      return
    }
    
    // 调用后端实名验证接口
    wx.showLoading({
      title: '实名验证中...'
    })
    
    callCloudContainer('/api/user/verify-real-name', {
      phone: phone,
      real_name: name,
      id_card: idCard
    }, true, 'POST')
      .then(res => {
        wx.hideLoading()
        if (res.code === 200) {
          // 验证成功，继续支付流程
          this.setData({
            showUnlockModal: false
          })
          console.log('实名验证成功', res)
          this.handlePay()
        } else {
          wx.showToast({
            title: res.message || '实名验证失败',
            icon: 'none'
          })
        }
      })
      .catch(err => {
        wx.hideLoading()
        console.error('实名验证失败:', err)
        wx.showToast({
          title: err.message || '网络错误',
          icon: 'none'
        })
      })
  },

  /**
   * 检查是否到达放票时间
   */
  checkTicketTime() {
    const now = new Date()
    const startDate = new Date('2026-03-23T18:00:00')
    this.setData({
      isTicketTime: now >= startDate
    })
  },

  /**
   * 生命周期函数--监听页面加载
   */
  onLoad(options) {
    // 检查是否到达放票时间
    this.checkTicketTime()
    // 从本地存储中读取之前保存的购票信息
    const savedTicketInfo = wx.getStorageSync('ticketInfo');
    if (savedTicketInfo) {
      this.setData({
        ticketInfo: savedTicketInfo
      });
    }
    // 正常加载票种列表
    this.getTicketList()
  },

  /**
   * 立即支付
   */
  handlePay() {
    const { selectedTicketId, ticketInfo } = this.data
    
    if (!selectedTicketId) {
      wx.showToast({
        title: '请选择票种',
        icon: 'none'
      })
      return
    }
    
    if (!ticketInfo.name || !ticketInfo.phone || !ticketInfo.idCard) {
      // 显示购票人信息填写弹窗
      this.setData({
        showUnlockModal: true
      })
      return
    }
    
    wx.showLoading({
      title: '处理中...'
    })
    
    // 从用户信息中获取openid
    const userInfo = wx.getStorageSync('userInfo')
    const openid = userInfo && userInfo.openid
    const that = this

    if (!openid) {
      wx.showModal({
        title: '提示',
        content: '您还未登录，请先登录',
        confirmText: '去登录',
        success: (res) => {
          if (res.confirm) {
            wx.navigateTo({
              url: '/pages/login/login'
            })
          }
        }
      })
      wx.hideLoading()
      return
    }
    // 创建订单
    ticketApi.createOrder(selectedTicketId, ticketInfo).then(res => {
      if (res.code === 200) {
        console.log('创建订单成功:', res)
        const { order_id, order_no } = res.data
        // 调用微信支付获取支付参数
        ticketApi.wechatPay(order_id, openid).then(res => {
          if (res.code === 200) {
            console.log('获取支付参数成功:', res)
            const payParams = res.data
            // 调用微信支付API
            wx.requestPayment({
              timeStamp: payParams.timeStamp,
              nonceStr: payParams.nonceStr,
              package: payParams.package,
              signType: payParams.signType,
              paySign: payParams.paySign,
              success(res) {
                console.log('支付成功:', res)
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

                    // // 发送短信通知
                    // const { selectedTicket, ticketInfo } = that.data;
                    // const ticketType = selectedTicket.name.includes('单日') ? '单' : selectedTicket.name.includes('双日') ? '双' : '';
                    // const dateRange = selectedTicket.dateRange || '2026-04-08 至 2026-04-09';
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

                    wx.switchTab({
                      url: '/pages/index/index'
                    })
                  } else {
                    throw new Error(res.message || '支付回调失败')
                  }
                })
              },
              fail(res) {
                console.error('支付失败:', res)
                wx.showToast({
                  title: '支付失败',
                  icon: 'none'
                })
              },
              complete() {
                wx.hideLoading()
              }
            })
          } else {
            throw new Error(res.message || '获取支付参数失败')
          }
        })
      } else {
        throw new Error(res.message || '创建订单失败')
      }
    })
    .catch(err => {
      console.error('购票失败:', err)
      wx.hideLoading()
      wx.showToast({
        title: err.message || '购票失败',
        icon: 'none'
      })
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
    // 检查是否到达放票时间
    this.checkTicketTime()
    // 页面显示时重新获取票列表，确保库存信息及时更新
    this.getTicketList()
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
   * 检查是否为游客，如果是则呼起微信登录
   * @returns {boolean} 是否为游客
   */
  checkGuest() {
    const userInfo = wx.getStorageSync('userInfo');
    if (userInfo && userInfo.user_type === 'guest') {
      wx.showModal({
        title: '提示',
        content: '购票需要登录微信账号',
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

  },

  /**
   * 页面上拉触底事件的处理函数
   */
  onReachBottom() {

  },

  /**
   * CDK兑换按钮点击
   */
  cdkExchange() {
    this.setData({
      showCdkModal: true,
      cdkCode: ''
    });
  },

  /**
   * 关闭CDK兑换弹窗
   */
  closeCdkModal() {
    this.setData({
      showCdkModal: false,
      cdkCode: ''
    });
  },

  /**
   * CDK输入
   */
  onCdkInput(e) {
    this.setData({
      cdkCode: e.detail.value
    });
  },

  /**
   * 提交CDK兑换
   */
  submitCdk() {
    const userInfo = wx.getStorageSync('userInfo');
    
    // 判断是否为游客
    if (userInfo && userInfo.user_type === 'guest') {
      // 游客身份，呼起微信登录
      wx.showModal({
        title: '提示',
        content: 'CDK兑换需要登录账号才能兑换',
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
      const cdkCode = this.data.cdkCode.trim();
      if (!cdkCode) {
        wx.showToast({ title: '请输入CDK码', icon: 'none' });
        return;
      }

      wx.showLoading({ title: '兑换中...' });

      callCloudContainer('/api/cdk/exchange', { cdk_code: cdkCode }, true, 'POST')
        .then((res) => {
          wx.hideLoading();
          if (res.code === 200) {
            this.setData({ showCdkModal: false });
            // 判断是VIP票兑换还是FUT币兑换
            if (res.data.seat_type) {
              wx.showModal({
                title: '兑换成功',
                content: `恭喜获得VIP${res.data.seat_type}！\n座位号：${res.data.seat_number}\n赠送${res.data.gift_coins}个FUT币\n当前FUT币余额：${res.data.remaining_coin}`,
                showCancel: false,
                success: () => {
                  wx.navigateBack();
                }
              });
            } else {
              wx.showToast({ title: '兑换成功', icon: 'success' });
            }
          } else {
            wx.showToast({ title: res.message || '兑换失败', icon: 'none' });
          }
        })
        .catch((err) => {
          wx.hideLoading();
          console.error('CDK兑换失败:', err);
          wx.showToast({ title: '网络错误', icon: 'none' });
        });
    }
  }
})