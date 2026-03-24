// 云函数入口文件
const cloud = require('wx-server-sdk')

cloud.init({
  env: cloud.DYNAMIC_CURRENT_ENV
})

// 云函数入口函数
exports.main = async (event, context) => {
  try {
    const { phoneNumber, ticketType, dateRange, orderNo } = event
    
    // 构建短信模板参数
    const templateParamList = [
      `您订购的北京亦庄AI FUTURE未来大会${ticketType}门票，场次时间为 ${dateRange}，订单号:【${orderNo}】信息已更新，您可通过 AI FUT 大会官方小程序查看票品信息、核销方式等大会相关信息。AI FUT 大会组委会预祝您参会愉快。`
    ]
    
    // 调用发送短信接口
    const result = await cloud.openapi.cloudbase.sendSmsV2({
      env: 'prod-8g0exerpa1a51bdf', // 替换为实际的环境ID
      urlLink: 'https://wxmpurl.cn/xxxxxx', // 替换为实际的小程序链接
      templateId: '844110', // 营销类短信模板ID
      templateParamList: templateParamList,
      phoneNumberList: [`+86${phoneNumber}`],
      useShortName: false,
      resourceAppid: 'wx34a1b4736cfa3a14' // 替换为实际的小程序AppID
    })
    
    console.log('发送短信成功:', result)
    return {
      success: true,
      result: result
    }
  } catch (err) {
    console.error('发送短信失败:', err)
    return {
      success: false,
      error: err
    }
  }
}