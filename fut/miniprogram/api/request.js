// 通用接口调用函数

/**
 * 调用云函数
 * @param {string} name - 云函数名称
 * @param {object} data - 调用参数
 * @param {boolean} showLoading - 是否显示加载动画
 * @returns {Promise} - 返回Promise对象
 */
export function callCloudFunction(name, data = {}, showLoading = true) {
  return new Promise((resolve, reject) => {
    // if (showLoading) {
    //   wx.showLoading({ title: '加载中...' })
    // }
    
    wx.cloud.callFunction({
      name,
      data,
      success: (res) => {
        // if (showLoading) {
        //   wx.hideLoading()
        // }
        if (res.result.success) {
          resolve(res.result)
        } else {
          wx.showToast({ title: res.result.message || '操作失败', icon: 'none' })
          reject(res.result)
        }
      },
      fail: (err) => {
        // if (showLoading) {
        //   wx.hideLoading()
        // }
        wx.showToast({ title: '网络错误', icon: 'none' })
        console.error('云函数调用失败:', err)
        reject(err)
      }
    })
  })
}

/**
 * 调用云容器
 * @param {string} path - 容器路径
 * @param {object} data - 调用数据
 * @param {boolean} showLoading - 是否显示加载动画
 * @param {string} method - 请求方法，默认为'POST'
 * @returns {Promise} - 返回Promise对象
 */
export function callCloudContainer(path, data = {}, showLoading = true, method = 'POST') {
  return new Promise((resolve, reject) => {
    // if (showLoading) {
    //   wx.showLoading({ title: '加载中...' })
    // }
    
    // 从本地存储获取token
    const token = wx.getStorageSync('token')
    
    const header = {      
      'X-WX-SERVICE': 'koa-kkjg',  // 线上
      'content-type': 'application/json'
    }
    
    // 如果有token，添加到请求头
    if (token) {
      header['Authorization'] = `Bearer ${token}`
    }
    
    wx.cloud.callContainer({
      config: {
        env: 'prod-8g0exerpa1a51bdf'
      },
      path,
      header,
      method: method,
      data,
      success: (res) => {
        // if (showLoading) {
        //   wx.hideLoading()
        // }
        if (res.statusCode === 200) {
          if (res.data.code === 404 && res.data.message && res.data.message.includes('用户不存在')) {
            // 用户不存在，清除本地存储并跳转到登录页
            wx.removeStorageSync('token')
            wx.removeStorageSync('userInfo')
            wx.showToast({ title: res.data.message || '请重新登录', icon: 'none' })
            setTimeout(() => {
              wx.redirectTo({ url: '/pages/login/login' })
            }, 1500)
            reject(res.data)
          } else if (res.data.code === 403 && res.data.message && res.data.message.includes('黑名单')) {
            // 黑名单用户，清除本地存储并跳转到登录页
            wx.removeStorageSync('token')
            wx.removeStorageSync('userInfo')
            wx.showToast({ title: res.data.message || '您已被列入黑名单，禁止登录', icon: 'none' })
            setTimeout(() => {
              wx.redirectTo({ url: '/pages/login/login' })
            }, 1500)
            reject(res.data)
          } else {
            resolve(res.data)
          }
        } else {
          wx.showToast({ title: res.data.message || '操作失败', icon: 'none' })
          reject(res.data)
        }
      },
      fail: (err) => {
        // if (showLoading) {
        //   wx.hideLoading()
        // }
        wx.showToast({ title: '网络错误', icon: 'none' })
        console.error('云容器调用失败:', err)
        reject(err)
      }
    })
  })
}
