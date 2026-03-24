const Router = require('@koa/router');
const crypto = require('crypto');
const http = require('http');
const querystring = require('querystring');
const { SmsLog } = require('../models');

const router = new Router();

// 发送短信接口
router.post('/send', async (ctx) => {
  const { phoneNumber, ticketType, dateRange, orderNo } = ctx.request.body;
  
  if (!phoneNumber) {
    ctx.status = 200;
    ctx.body = {
      code: 400,
      message: '手机号不能为空'
    };
    return;
  }
  
  // 短信宝配置
  const smsapi = 'api.smsbao.com';
  const user = process.env.SMSBAO_USER;
  const password = process.env.SMSBAO_PASSWORD;
  
  // 短信内容
  const content = `【北京虚实空际】AI FUT 大会温馨提示：您订购的北京亦庄AI未来大会门票 ${ticketType}日门票已出票，场次时间为：${dateRange}，您可通过大会官方小程序查看票品信息。特别提醒：本次大会为实名制参会，入场请携带实体身份证件~AI FUT 大会组委会预祝您参会愉快！`;
  
  // 发送短信
  try {
    const result = await sendSms(smsapi, user, password, content, phoneNumber);
    
    // 记录短信发送日志
    const user_id = ctx.state.user?.user_id;
    await SmsLog.create({
      user_id: user_id,
      phone: phoneNumber,
      content: content,
      status: result === '0' ? 'success' : 'failed',
      error_message: result !== '0' ? getStatusMessage(result) : null
    });
    
    if (result === '0') {
      ctx.body = {
        code: 200,
        message: '短信发送成功'
      };
    } else {
      ctx.status = 200;
      ctx.body = {
        code: 500,
        message: `短信发送失败: ${getStatusMessage(result)}`
      };
    }
  } catch (error) {
    console.error('发送短信失败:', error);
    
    // 记录错误日志
    const user_id = ctx.state.user?.user_id;
    await SmsLog.create({
      user_id: user_id,
      phone: phoneNumber,
      content: content,
      status: 'failed',
      error_message: error.message
    });
    
    ctx.status = 200;
    ctx.body = {
      code: 500,
      message: '发送短信失败'
    };
  }
});

// 发送短信函数
function sendSms(smsapi, user, password, content, phone) {
  return new Promise((resolve, reject) => {
    // const pass = crypto.createHash('md5').update(password).digest('hex');
    const data = {
      'u': user,
      'p': password,
      'm': phone,
      'c': content
    };
    const contentStr = querystring.stringify(data);
    const options = {
      hostname: smsapi,
      path: '/sms?' + contentStr,
      method: 'GET'
    };

    const req = http.request(options, function(res) {
      res.setEncoding('utf-8');
      let result = '';
      res.on('data', function(chunk) {
        result += chunk;
      });
      res.on('end', function() {
        resolve(result.trim());
      });
    });
    
    req.on('error', function(err) {
      reject(err);
    });
    
    req.end();
  });
}

// 获取状态消息
function getStatusMessage(status) {
  const statusMap = {
    '0': '发送成功',
    '-1': '参数不全',
    '-2': '服务器空间不支持',
    '30': '密码错误',
    '40': '账户不存在',
    '41': '余额不足',
    '42': '账户已过期',
    '43': 'IP地址限制',
    '50': '内容含有敏感字'
  };
  return statusMap[status] || '未知错误';
}

module.exports = router.routes();
