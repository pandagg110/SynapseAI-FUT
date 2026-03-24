const axios = require('axios');

const APPID = 'wx34a1b4736cfa3a14';
const SECRET = '34277ae0f4054649f4afb5d0f80079cc';

async function generateUrlLink() {
  try {
    // 1. 获取 access_token
    console.log('正在获取 access_token...');
    const tokenResponse = await axios.get(
      `https://api.weixin.qq.com/cgi-bin/token?grant_type=client_credential&appid=${APPID}&secret=${SECRET}`
    );
    
    const accessToken = tokenResponse.data.access_token;
    console.log('获取 access_token 成功:', accessToken);
    
    // 2. 生成 URL Link
    console.log('正在生成 URL Link...');
    const linkResponse = await axios.post(
      `https://api.weixin.qq.com/wxa/generate_urllink?access_token=${accessToken}`,
      {
        path: 'pages/index/index',
        query: '',
        is_expire: false,
        expire_type: 0,
        expire_time: 0,
        expire_interval: 0
      }
    );
    
    const urlLink = linkResponse.data.url_link;
    console.log('生成 URL Link 成功:', urlLink);
    
    return urlLink;
  } catch (error) {
    console.error('生成 URL Link 失败:', error.message);
    throw error;
  }
}

generateUrlLink();