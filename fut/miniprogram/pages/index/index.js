// index.js
import { callCloudContainer } from '../../api/request'
import { loginApi } from '../../api/login'

Page({
  data: {
    funcList: [
      {
        name: '大会议程',
        icon: 'https://7072-prod-8g0exerpa1a51bdf-1401781226.tcb.qcloud.la/%E5%A4%A7%E4%BC%9A%E8%AE%AE%E7%A8%8B.png?sign=bfc59ab8eeeffc7e97cbe65b441e00c8&t=1774182548',
        url: '/pages/index/schedule'
      },
      {
        name: '展台导览',
        icon: 'https://7072-prod-8g0exerpa1a51bdf-1401781226.tcb.qcloud.la/%E5%B1%95%E5%8F%B0%E5%AF%BC%E8%A7%88.png?sign=41c8f3db4c81f359e7c76dcde64d0b3d&t=1774182577',
        url: '/pages/index/boothList'
      },
      {
        name: '参会指南',
        icon: 'https://7072-prod-8g0exerpa1a51bdf-1401781226.tcb.qcloud.la/%E5%8F%82%E4%BC%9A%E6%8C%87%E5%8D%97.png?sign=ddca67a62e791196d391471c3eea60de&t=1774182641',
        url: '/pages/index/func/meetGuide'
      },
      {
        name: '任务挑战',
        icon: 'https://7072-prod-8g0exerpa1a51bdf-1401781226.tcb.qcloud.la/%E4%BB%BB%E5%8A%A1%E6%8C%91%E6%88%98.png?sign=957179cc536e1d289c6e1ef34b9a156d&t=1774182656',
        url: '/pages/index/taskList'
      },
      {
        name: '常见问题',
        icon: 'https://7072-prod-8g0exerpa1a51bdf-1401781226.tcb.qcloud.la/%E5%B8%B8%E8%A7%81%E9%97%AE%E9%A2%98.png?sign=513b30ebc37f43c5a1d0266f0f0175de&t=1774182669',
        url: '/pages/index/func/qa'
      }
    ],
    boothList: [],
    tickets: [],
    // CDK兑换相关
    showCdkModal: false,    
    cdkLoading: false,
    cdkCode: ''
  },

  jumpPage(e) {
    const { type, page } = e.currentTarget.dataset;
    console.log("jump page", type, page);
    if (type === 'logout') {
      this.handleLogout();
    } else if (type) {
      wx.navigateTo({
        url: `/pages/example/index?envId=${this.data.selectedEnv?.envId}&type=${type}`,
      });
    } else {
      wx.navigateTo({
        url: `/pages/${page}/index?envId=${this.data.selectedEnv?.envId}`,
      });
    }
  },

  /**
   * 生命周期函数--监听页面显示
   */
  onShow() {
    // 设置tabBar选中状态
    if (typeof this.getTabBar === 'function' && this.getTabBar()) {
      this.getTabBar().setData({
        selected: 0
      })
    }
    // 检查用户信息
    this.checkUserInfo();
  },

  /**
   * 获取热门展台列表
   */
  getBoothList() {
    callCloudContainer('/api/booth/popular', {}, true, 'GET')
      .then((res) => {
        console.log('获取热门展台列表成功:', res)
        if (res.code === 200) {
          const data = res.data || {}
          this.setData({
            boothList: data.booths || []
          })
        } else {
          console.error('获取热门展台列表失败:', res.message)
        }
      })
      .catch((err) => {
        console.error('获取热门展台列表失败:', err)
      })
  },

  /**
   * 生成设备ID
   */
  generateDeviceId(systemInfo) {
    // 使用设备型号作为基础，提取数字部分
    const model = systemInfo.model || ''
    
    // 提取数字部分，如果无数字则使用默认值
    let deviceNum = '0000'
    const numMatch = model.match(/\d+/g)
    if (numMatch && numMatch.length > 0) {
      // 取第一个数字组，最多4位
      deviceNum = numMatch[0].substring(0, 4).padStart(4, '0')
    }
    
    // 如果设备型号为空，使用系统平台作为标识
    if (!model) {
      const platform = systemInfo.platform || 'unknown'
      deviceNum = platform.substring(0, 4).padStart(4, '0')
    }
    
    return deviceNum
  },

  /**
   * 检查用户信息
   */
  async checkUserInfo () {
    // 获取展台列表
    this.getBoothList();
    const userInfo = wx.getStorageSync('userInfo');
    const token = wx.getStorageSync('token');
    console.log('userInfo:', userInfo, token);
    // 如果用户信息或token不存在，跳转到登录页
    if (!userInfo || !token) {
      try {
        // 获取设备信息
        const systemInfo = await wx.getSystemInfo()
        
        // 检查本地是否已有游客ID
        let guestId = wx.getStorageSync('guestId')
        
        if (!guestId) {
          // 生成新的游客ID：设备型号编号 + 4位随机数字 + 前缀
          const deviceId = this.generateDeviceId(systemInfo)
          const randomNum = Math.floor(Math.random() * 100000).toString().padStart(5, '0')
          guestId = 'guest_' + deviceId + '_' + randomNum
          
          // 保存到本地
          wx.setStorageSync('guestId', guestId)
          console.log('生成新的游客ID:', guestId)
        } else {
          console.log('使用已有的游客ID:', guestId)
        }
        
        // 调用封装的登录接口
        const result = await loginApi.guestLogin(guestId)
        const userInfo = result.data.user
        console.log('游客登录成功', userInfo)
        
        // 保存用户信息
        wx.setStorageSync('userInfo', userInfo)
        wx.setStorageSync('token', result.data.token)
      } catch (err) {
        console.error('游客登录失败:', err)
      }
    } else {
      // 检查用户类型，如果不是游客和普通用户，获取购票信息
      const userType = userInfo.user_type;
      if (userType !== 'guest') {
        this.getUserTickets();
      }
    }
  },
  
  /**
   * 获取用户购票信息
   */
  getUserTickets() {
    callCloudContainer('/api/ticket/user-tickets', {}, true, 'GET')
      .then((res) => {
        console.log('获取用户购票信息成功:', res)
        if (res.code === 200) {
          // 这里可以处理购票信息，例如存储到本地或显示到页面
          const tickets = res.data || [];
          console.log('用户购票信息:', tickets);
          if (tickets.length > 0) {
            this.setData({
              tickets: tickets[0]
            })
          } else {
            this.setData({
              tickets: []
            })
          }
          // 可以将购票信息存储到本地，供其他页面使用
          wx.setStorageSync('userTickets', tickets);
        } else {
          console.error('获取用户购票信息失败:', res.message)
        }
      })
      .catch((err) => {
        console.error('获取用户购票信息失败:', err)
      })
  },
  
  /**
   * 处理退出登录
   */
  handleLogout() {
    wx.showModal({
      title: '退出登录',
      content: '确定要退出登录吗？',
      cancelText: '取消',
      confirmText: '确定',
      success: (res) => {
        if (res.confirm) {
          // 调用云托管退出登录接口
          wx.cloud.callContainer({
            "config": {
              "env": "prod-8g0exerpa1a51bdf"
            },
            "path": "/api/user/logout",
            "header": {
              "X-WX-SERVICE": "koa-kkjg",
              "content-type": "application/json"
            },
            "method": "POST",
            "data": {},
            "success": (res) => {
              // 无论接口返回什么，都清除本地存储并跳转登录页
              this.clearUserInfo();
            },
            "fail": (err) => {
              console.error('退出登录失败:', err);
              // 即使接口失败，也要清除本地存储并跳转登录页
              this.clearUserInfo();
            }
          });
        }
      }
    });
  },

  /**
   * 清除用户信息并跳转登录页
   */
  clearUserInfo() {
    // 清除本地存储的用户信息和token
    wx.removeStorageSync('userInfo');
    wx.removeStorageSync('token');
    
    // 跳转到登录页面
    wx.redirectTo({
      url: '/pages/login/login'
    });
  },

  /**
   * 跳转到指定页面
   */
  navigateToPage(e) {
    const url = e.currentTarget.dataset.url;
    if (url) {
      // 检查是否是参会指南，判断开启时间
      if (url === '/pages/index/func/meetGuide') {
        // 检查是否到了4月1日
        const now = new Date();
        const openDate = new Date('2026-04-01');
        
        if (now >= openDate) {
          wx.navigateTo({ url })
        } else {
          wx.showToast({
            title: '参会指南功能将在4月1日开启',
            icon: 'none',
            duration: 2000
          })
        }
      } else {
        wx.navigateTo({ url });
      }
    }
  },

  stopCdkPropagation() {

  },

  /**
   * 跳转到展台更多信息页
   */
  onBoothMore(e) {
    wx.navigateTo({
      url: '/pages/index/boothList'
    });
  },

  /**
   * 跳转到展台详情页
   */
  onBoothClick(e) {
    const booth = e.detail.booth
    if (booth) {
      console.log('点击展台:', booth)
      wx.navigateTo({
        url: '/pages/index/boothDetail?id=' + booth.id
      });
    }
  },
  /**
   * 跳转到购票页
   */
  buyTicket() {
    wx.navigateTo({
      url: '/pages/index/ticket/ticket'
    });
  },

  /**
   * CDK兑换按钮点击
   */
  cdkExchange() {
    // 非游客身份，显示CDK兑换弹窗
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
            this.closeCdkModal();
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

      this.setData({
        cdkLoading: true
      })

      console.log('兑换CDK', cdkCode)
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
                showCancel: false
              });
            } else {
              wx.showToast({ title: '兑换成功', icon: 'success' });
            }
            // 刷新票信息
            this.checkUserInfo();
          } else {
            wx.showToast({ title: res.message || '兑换失败', icon: 'none' });
          }
        })
        .catch((err) => {
          console.error('CDK兑换失败:', err);
          wx.showToast({ title: '网络错误', icon: 'none' });
        })
        .finally(() => {
          this.setData({
            cdkLoading: false
          })
        });
    }
  },
  /**
   * 去签到
   */
  goSignIn() {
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
                showCancel: false
              });
            } else {
              wx.showToast({ title: '兑换成功', icon: 'success' });
            }
            // 刷新票信息
            this.checkUserInfo();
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
  },
  /**
   * 去签到
   */
  goSignIn() {
    const taskId = 1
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
          wx.showToast({ title: '不能识别的二维码，请扫描正确的签到二维码', icon: 'none' })
        }
        this.setData({ qrcode: res.result })
      },
      fail: (err) => {
        console.error('扫码失败:', err)
        wx.showToast({ title: '扫码失败', icon: 'none' })
      }
    })
  },

  /**
   * 签到
   */
  signIn(taskId, qrCodeData) {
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
  },

  /**
   * 跳转到我的票页
   */
  goMyTicket() {
    const userInfo = wx.getStorageSync('userInfo');
    
    // 判断是否为游客
    if (userInfo && userInfo.user_type === 'guest') {
      // 游客身份，呼起微信登录
      wx.showModal({
        title: '提示',
        content: '查看我的票需要登录微信账号',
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
      // 非游客身份，直接跳转到我的票页
      wx.navigateTo({
        url: '/pages/index/ticket/myTicket'
      });
    }
  },

  testSms() {
    callCloudContainer('/api/sms/send', {
      phoneNumber: '15011558849',
      ticketType: '单日',
      dateRange: '2026-04-08 至 2026-04-09',
      orderNo: '1234567890'
    }, true, 'POST').then(res => {
      console.log('发送短信接口调用结果:', res);
    }).catch(err => {
      console.error('调用发送短信接口失败:', err);
    });

    // // 调用发送短信云函数
    // wx.cloud.callFunction({
    //   name: 'sendSms',
    //   data: {
    //     phoneNumber: 15011558849,
    //     ticketType: '单日',
    //     dateRange: '2026-04-08 至 2026-04-09',
    //     orderNo: '1234567890'
    //   }
    // }).then(res => {
    //   console.log('发送短信云函数调用结果:', res);
    // }).catch(err => {
    //   console.error('调用发送短信云函数失败:', err);
    // });
  },

  /**
   * 生命周期函数--监听页面加载
   */
  onLoad() {
    // 显示分享按钮
    wx.showShareMenu({
      withShareTicket: true,
      menus: ['shareAppMessage', 'shareTimeline']
    });
  },

  /**
   * 用户点击右上角分享（好友）
   */
  onShareAppMessage(res) {
    console.log('分享到好友')
    // 来自右上角分享按钮，正常分享给好友
    return {
      title: '4月8号、9号，我们北京见～',
      path: '/pages/index/index',
      imageUrl: 'https://7072-prod-8g0exerpa1a51bdf-1401781226.tcb.qcloud.la/%E9%A6%96%E9%A1%B5%E5%88%86%E4%BA%AB%E5%9B%BE.jpg?sign=c09c9918b22c4d8395a59cc99d56412d&t=1774231006'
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
      title: '4月8号、9号，我们北京见～',
      query: 'from=timeline',
      imageUrl: 'https://7072-prod-8g0exerpa1a51bdf-1401781226.tcb.qcloud.la/%E9%A6%96%E9%A1%B5%E5%88%86%E4%BA%AB%E5%9B%BE.jpg?sign=c09c9918b22c4d8395a59cc99d56412d&t=1774231006'
    }
  }
});
