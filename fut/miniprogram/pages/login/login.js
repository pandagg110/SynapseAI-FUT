// pages/login.js
import { loginApi } from '../../api/login'

Page({
  /**
   * 页面的初始数据
   */
  data: {
    agreementChecked: false,
    showAgreementModal: false,
    showPhoneModal: false,
    loginCode: '',
    userInfo: {}
  },

  /**
   * 生命周期函数--监听页面加载
   */
  onLoad(options) {
    // 页面加载时的初始化操作
  },

  /**
   * 切换协议勾选状态
   */
  toggleAgreement() {
    this.setData({
      agreementChecked: !this.data.agreementChecked
    })
  },

  /**
   * 显示用户协议
   */
  showAgreement() {
    wx.navigateTo({ url: '/pages/protocal/userProtocal' })
  },

  /**
   * 显示隐私政策
   */
  showPrivacy() {
    wx.navigateTo({ url: '/pages/protocal/privacyProtocal' })
  },

  /**
   * 不同意协议
   */
  disagreeAgreement() {
    // 关闭弹窗
    this.setData({ showAgreementModal: false })
  },

  /**
   * 关闭协议弹窗
   */
  closeAgreementModal() {
    this.setData({ showAgreementModal: false })
  },

  /**
   * 关闭获取手机号弹窗
   */
  closePhoneModal() {
    this.setData({ showPhoneModal: false })
    console.log('用户取消授权手机号，使用游客身份登录')
    this.guestLogin()
  },

  /**
   * 阻止事件冒泡
   */
  stopPropagation() {
    // 阻止事件冒泡，点击弹窗内容区域时不关闭弹窗
  },

  /**
   * 获取手机号后登录
   */
  onLogin(e) {
    wx.showLoading({ title: '登录中...' })
    const { code, encryptedData, iv } = e.detail
    // 调用微信登录接口获取code
    wx.login({
      success: (res) => {
        console.log('wx.login', res)
        const loginCode = res.code
        if (loginCode) {
          loginApi.wechatLogin(loginCode, code).then((result) => {
            if (result.code !== 200) {
              wx.hideLoading()
              wx.showToast({ title: result.message || '登录失败，请重试', icon: 'none' })
              return
            }
            const userInfo = result.data.user
            // 保存用户信息
            wx.setStorageSync('userInfo', userInfo)
            wx.setStorageSync('token', result.data.token)  
        
            console.log('微信登录手机号获取成功:', result)
            // 跳转到首页
            this.redirectToHome(userInfo)
          })
          .catch((err) => {
            console.error('微信登录失败:', err)
            wx.showToast({ title: err.message || '登录失败，请重试', icon: 'none' })
            wx.hideLoading()
          })
        } else {
          wx.hideLoading()
          wx.showToast({ title: '获取登录凭证失败', icon: 'none' })
        }
      },
      fail: (err) => {
        // 登录失败，使用游客身份登录
        wx.hideLoading()
        console.log('微信登录失败，使用游客身份登录')
        this.guestLogin()
      }
    })  
    // console.log('获取手机号成功:', e.detail)
    // if (code) {
    //   // 调用登录接口，传递手机号
    //   loginApi.loginWithPhone(phoneNumber).then(res => {
    //     console.log('登录成功:', res)
    //     // 登录成功，保存用户信息和 token
    //     this.setData({
    //       userInfo: res.userInfo || {},
    //       token: res.token || ''
    //     })
    //     // 跳转回上一页或首页
    //     wx.navigateBack({ delta: 1 })
    //   }).catch(err => {
    //     console.error('登录失败:', err)
    //     // 登录失败，提示用户重试
    //     wx.showToast({ title: '登录失败，请重试', icon: 'none' })
    //   })
    // } else {
    //   // 用户取消授权手机号，使用游客身份登录
    //   this.guestLogin()
    // }
  },

  /**
   * 微信一键登录
   */
  wechatLogin() {
    // 检查是否勾选协议
    if (!this.data.agreementChecked) {
      // 未勾选协议，弹出协议弹窗
      this.setData({ showAgreementModal: true })
      return
    }
  },

  /**
   * 获取用户信息
   */
  getUserInfo() {
    return new Promise((resolve, reject) => {
      // 获取用户信息（包括昵称、头像等）
      wx.getUserProfile({
        desc: '用于完善用户信息',
        success: (userProfile) => {
          console.log('获取用户信息成功:', userProfile.userInfo)
          // 保存用户信息
          this.setData({ userInfo: userProfile.userInfo })
          resolve(userProfile.userInfo)
        },
        fail: (err) => {
          // 用户拒绝授权，继续使用空用户信息
          console.log('用户拒绝微信授权，使用空用户信息')
          resolve({})
        }
      })
    })
  },

  /**
   * 根据用户身份跳转到对应页面
   */
  redirectToHome(userInfo) {
    if (userInfo.user_type === 'staff') {
      console.log('工作人员，进入管理后台');
      // 工作人员身份，进入管理后台
      wx.redirectTo({ 
        url: '/pages/admin/staff',
        success: function(res) {
          console.log('跳转成功:', res);
        },
        fail: function(err) {
          console.error('跳转失败:', err);
        }
      });
    } else {
      console.log('普通用户，进入首页');
      // 普通用户，进入首页（使用 switchTab 因为首页是 tabBar 页面）
      wx.switchTab({
        url: '/pages/index/index',
        success: function(res) {
          console.log('跳转成功:', res);
        },
        fail: function(err) {
          console.error('跳转失败:', err);
        }
      });
    }
  },

  /**
   * 游客模式登录
   */
  async guestLogin() {
    wx.showLoading({ title: '登录中...' })
    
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
      
      // 跳转到首页
      this.redirectToHome(userInfo)
      
    } catch (err) {
      console.error('游客登录失败:', err)
      wx.showToast({ title: '登录失败，请重试', icon: 'none' })
    } finally {
      wx.hideLoading()
    }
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