// 登录相关接口
import { callCloudContainer } from './request'

/**
 * 登录相关接口
 */
export const loginApi = {
  /**
   * 校验微信登录code
   * @param {string} code - 微信登录code
   * @returns {Promise} - 返回Promise对象
   */
  checkLoginCode: (code) => {
    return callCloudContainer('/api/user/checkLoginCode', {
      code
    })
  },
  /**
   * 微信一键登录
   * @param {string} code - 微信登录code
   * @param {string} phoneCode - 微信获取手机号code
   * @returns {Promise} - 返回Promise对象
   */
  wechatLogin: (code, phoneCode) => {
    console.log('调用微信登录接口，传递的参数:', { code, phoneCode });
    return callCloudContainer('/api/user/login', {
      loginType: 'wechat',
      code,
      phoneCode
    })
  },
  
  /**
   * 游客登录
   * @param {string} guestId - 游客ID
   * @returns {Promise} - 返回Promise对象
   */
  guestLogin: (guestId) => {
    return callCloudContainer('/api/user/login', {
      loginType: 'guest',
      guestId
    }, true)
  }
}
