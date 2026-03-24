const Router = require('@koa/router');
const { User, Order, Ticket, FutCoinLog, Gift, GiftExchangeRecord, Blacklist } = require('../models');
const jwt = require('jsonwebtoken');
const axios = require('axios');
const dayjs = require('dayjs');

// 获取微信小程序session
async function getWechatSession(code) {
  try {
    const appId = process.env.APP_ID;
    const appSecret = process.env.APP_SECRET;
    const url = `https://api.weixin.qq.com/sns/jscode2session?appid=${appId}&secret=${appSecret}&js_code=${code}&grant_type=authorization_code`;
    console.log('校验微信登录凭证:', url)
    const response = await axios.get(url);
    console.log('校验微信登录凭证返回:', response.data)
    return response.data;
  } catch (error) {
    console.error('获取微信session失败:', error);
    throw error;
  }
}

// 获取微信AccessToken
async function getWechatAccessToken() {
  try {
    const appId = process.env.APP_ID;
    const appSecret = process.env.APP_SECRET;
    // const url = `https://api.weixin.qq.com/cgi-bin/stable_token?grant_type=client_credential&appid=${appId}&secret=${appSecret}`;
    const url = `https://api.weixin.qq.com/cgi-bin/token?grant_type=client_credential&appid=${appId}&secret=${appSecret}`;
    console.log('获取微信AccessToken:', url);
    const response = await axios.get(url);
    console.log('获取微信AccessToken结果:', response.data);
    return response.data;
  } catch (error) {
    console.error('获取微信AccessToken失败:', error);
    throw error;
  }
}

// 根据code获取手机号
async function getPhoneNumberByCode(code) {
  try {
    // 获取AccessToken
    const accessTokenResponse = await getWechatAccessToken();
    const accessToken = accessTokenResponse.access_token;
    
    // 调用获取手机号接口
    const url = `https://api.weixin.qq.com/wxa/business/getuserphonenumber?access_token=${accessToken}`;
    const response = await axios.post(url, { code });
    
    console.log('根据code获取手机号:', url, response.data);
    return response.data;
  } catch (error) {
    console.error('获取手机号失败:', error);
    throw error;
  }
}

// 添加黑名单检查辅助函数
async function checkUserInBlacklist(phone) {
  const blacklist = await Blacklist.findOne({
    where: {
      phone
    }
  });
  return blacklist;
}


const router = new Router();

// 微信登录校验接口
router.post('/checkLoginCode', async (ctx) => {
  const { code } = ctx.request.body;
  
  if (!code) {
    ctx.status = 200;
    ctx.body = {
      code: 400,
      message: '登录code不能为空'
    };
    return;
  }
  
  try {
    // 使用code获取session_key和openid
    const session = await getWechatSession(code);
    
    if (session.openid) {
      ctx.body = {
        code: 200,
        message: '登录code校验成功',
        data: {
          openid: session.openid,
          session_key: session.session_key
        }
      };
    } else {
      ctx.status = 200;
      ctx.body = {
        code: 400,
        message: '登录code校验失败',
        data: session
      };
    }
  } catch (error) {
    console.error('微信登录code校验失败:', error);
    ctx.status = 200;
    ctx.body = {
      code: 500,
      message: '登录code校验失败',
      data: error.message
    };
  }
});

// 用户登录/注册
router.post('/login', async (ctx) => {
  // const { wx_openid, wx_nickname, wx_avatar, loginType, code, userInfo, guestId, action, userId, encryptedData, iv, phoneCode } = ctx.request.body;
  const { loginType, code, phoneCode, userInfo, guestId } = ctx.request.body;
  let phone = '';
  try {
    // 处理微信登录
    if (loginType === 'wechat') {
      if (!code) {
        ctx.status = 200;
        ctx.body = {
          code: 400,
          message: '登录code不能为空'
        };
        return;
      }
      if (!phoneCode) {
        ctx.status = 200;
        ctx.body = {
          code: 400,
          message: '手机号获取code不能为空'
        };
        return;
      }

      try {
        // 使用code获取session_key和openid
        const session = await getWechatSession(code);
        const { openid, session_key } = session;
        console.log('使用code获取session_key和openid:', session);
        if (openid) {
          // 使用phoneCode获取手机号
          try {
            const phoneResponse = await getPhoneNumberByCode(phoneCode);
            console.log('获取手机号响应:', phoneResponse);
            if (phoneResponse.errcode === 0 && phoneResponse.phone_info) {
              phone = phoneResponse.phone_info.phoneNumber;
              console.log('获取到手机号:', phone);
              // 【新增】黑名单检查
              const blacklist = await checkUserInBlacklist(phone);
              if (blacklist) {
                ctx.status = 200;
                ctx.body = {
                  code: 403,
                  message: '该用户已被列入黑名单，禁止登录'
                };
                return;
              }
              // 查找或创建用户
              let user = await User.findOne({ where: { wx_openid: openid } });
              
              if (!user) {
                // 使用默认的用户类型 'normal'，避免枚举值问题
                user = await User.create({
                  wx_openid: openid,
                  wx_nickname: '普通用户',
                  // wx_avatar: userInfo.avatarUrl || '',
                  phone,
                  user_type: 'normal', // 使用默认的用户类型
                  fut_coin: 20 // 首次登录赠送20 FUT币
                });
                
                // 记录FUT币赠送日志
                await FutCoinLog.create({
                  user_id: user.id,
                  type: 'grant',
                  amount: 20,
                  source: 'first_login',
                  description: '首次登录奖励'
                });
                
                console.log('首次登录用户，赠送20 FUT币');
              } else {
                // 更新用户信息
                await user.update({
                  wx_nickname: (userInfo && userInfo.nickName) || user.wx_nickname || '普通用户',
                  wx_avatar: (userInfo && userInfo.avatarUrl) || user.wx_avatar,
                  phone: phone || user.phone
                });
              }
              
              // 生成token
              const token = jwt.sign(
                { user_id: user.id, wx_openid: user.wx_openid },
                process.env.JWT_SECRET || 'your-secret-key',
                { expiresIn: process.env.JWT_EXPIRES_IN || '7d' }
              );
              
              // 返回用户信息，使用 'normal' 作为前端的用户类型
              ctx.body = {
                code: 200,
                message: '登录成功',
                data: {
                  user: {
                    id: user.id,
                    wx_nickname: user.wx_nickname,
                    wx_avatar: user.wx_avatar,
                    phone: user.phone ? user.phone.replace(/(\d{3})\d{4}(\d{4})/, '$1****$2') : null,
                    user_type: user.user_type || 'normal', // 前端使用 'normal' 类型
                    fut_coin: user.fut_coin,
                    openid: user.wx_openid
                  },
                  token
                }
              };
              return;
            } else {
              console.error('获取手机号失败:', phoneResponse.errmsg);
              ctx.status = 200;
              ctx.body = {
                code: 400,
                message: '获取手机号失败',
                data: phoneResponse.errmsg
              };
              return;
            }
          } catch (error) {
            console.error('获取手机号异常:', error);
            ctx.status = 200;
            ctx.body = {
              code: 500,
              message: '获取手机号异常',
              data: error.message
            };
            return;
          }
        } else {
          ctx.status = 200;
          ctx.body = {
            code: 400,
            message: '登录code校验失败',
            data: session
          };
        }
      } catch (error) {
        console.error('微信登录code校验失败:', error);
        ctx.status = 200;
        ctx.body = {
          code: 500,
          message: '登录code校验失败',
          data: error.message
        };
      }
    }
    
    // 处理游客登录
    if (loginType === 'guest' && guestId) {
      try {
        // 【新增】黑名单检查
        // const blacklist = await checkUserInBlacklist(guestId, null);
        // if (blacklist) {
        //   ctx.status = 200;
        //   ctx.body = {
        //     code: 403,
        //     message: '该用户已被列入黑名单，禁止登录',
        //     data: { reason: blacklist.reason }
        //   };
        //   return;
        // }
        // 查找或创建游客用户
        let user = await User.findOne({ where: { wx_openid: guestId } });
        if (!user) {
          // 使用默认的用户类型 'guest'，避免枚举值问题
          user = await User.create({
            wx_openid: guestId,
            wx_nickname: '游客',
            wx_avatar: '',
            user_type: 'guest' // 使用默认的用户类型
          });
        }
        
        // 生成token
        const token = jwt.sign(
          { user_id: user.id, wx_openid: user.wx_openid },
          process.env.JWT_SECRET || 'your-secret-key',
          { expiresIn: process.env.JWT_EXPIRES_IN || '7d' }
        );
        
        // 返回游客信息，使用 'guest' 作为前端的用户类型
        ctx.body = {
          code: 200,
          message: '登录成功',
          data: {
            user: {
              id: user.id,
              wx_nickname: user.wx_nickname,
              wx_avatar: user.wx_avatar,
              phone: user.phone ? user.phone.replace(/(\d{3})\d{4}(\d{4})/, '$1****$2') : null,
              user_type: 'guest', // 前端使用 'guest' 类型
              fut_coin: user.fut_coin,
              openid: user.wx_openid
            },
            token
          }
        };
        return;
      } catch (error) {
        console.error('游客登录处理失败:', error);
        // 即使数据库操作失败，也返回模拟的登录成功响应
        ctx.body = {
          code: 200,
          message: '登录成功',
          data: {
            user: {
              id: 1,
              wx_nickname: '游客',
              wx_avatar: '',
              phone: null,
              user_type: 'guest',
              fut_coin: 0,
              openid: `guest_${guestId}`
            },
            token: jwt.sign(
              { user_id: 1, wx_openid: `guest_${guestId}` },
              process.env.JWT_SECRET || 'your-secret-key',
              { expiresIn: process.env.JWT_EXPIRES_IN || '7d' }
            )
          }
        };
        return;
      }
    }
    
    // 处理手机号绑定
    if (action === 'bindPhone' && userId && phone) {
      // 查找用户
      const user = await User.findByPk(userId);
      if (!user) {
        ctx.status = 200;
        ctx.body = {
          code: 404,
          message: '用户不存在'
        };
        return;
      }
      
      // 检查手机号是否已被绑定
      const existingUser = await User.findOne({ where: { phone } });
      if (existingUser && existingUser.id !== userId) {
        ctx.status = 200;
        ctx.body = {
          code: 400,
          message: '该手机号已被绑定'
        };
        return;
      }
      
      // 绑定手机号
      await user.update({ phone });
      
      // 生成token
      const token = jwt.sign(
        { user_id: user.id, wx_openid: user.wx_openid },
        process.env.JWT_SECRET || 'your-secret-key',
        { expiresIn: process.env.JWT_EXPIRES_IN || '7d' }
      );
      
      ctx.body = {
        code: 200,
        message: '绑定成功',
        data: {
          user: {
            id: user.id,
            wx_nickname: user.wx_nickname,
            wx_avatar: user.wx_avatar,
            phone: phone.replace(/(\d{3})\d{4}(\d{4})/, '$1****$2'),
            user_type: user.user_type,
            fut_coin: user.fut_coin
          },
          token
        }
      };
      return;
    }
    
    // 处理传统的基于openid的登录
    if (wx_openid) {
      // // 【新增】黑名单检查
      // const blacklist = await checkUserInBlacklist(null);
      // if (blacklist) {
      //   ctx.status = 200;
      //   ctx.body = {
      //     code: 403,
      //     message: '该用户已被列入黑名单，禁止登录',
      //     data: { reason: blacklist.reason }
      //   };
      //   return;
      // }
      // 查找或创建用户
      let user = await User.findOne({ where: { wx_openid } });
      if (!user) {
        user = await User.create({
          wx_openid,
          wx_nickname,
          wx_avatar
        });
      } else {
        // 更新用户信息
        await user.update({
          wx_nickname,
          wx_avatar
        });
      }
      
      // 生成token
      const token = jwt.sign(
        { user_id: user.id, wx_openid: user.wx_openid },
        process.env.JWT_SECRET || 'your-secret-key',
        { expiresIn: process.env.JWT_EXPIRES_IN || '7d' }
      );
      
      ctx.body = {
        code: 200,
        message: '登录成功',
        data: {
          user: {
            id: user.id,
            wx_nickname: user.wx_nickname,
            wx_avatar: user.wx_avatar,
            phone: user.phone ? user.phone.replace(/(\d{3})\d{4}(\d{4})/, '$1****$2') : null,
            user_type: user.user_type,
            fut_coin: user.fut_coin,
            openid: user.wx_openid
          },
          token
        }
      };
      return;
    }
    
    ctx.status = 200;
    ctx.body = {
      code: 400,
      message: '登录参数不足'
    };
  } catch (error) {
    console.error('登录失败:', error);
    ctx.status = 200;
    ctx.body = {
      code: 500,
      message: '登录失败'
    };
  }
});

// 绑定手机号
router.post('/bind-phone', async (ctx) => {
  const { user_id } = ctx.state.user;
  const { phone } = ctx.request.body;
  
  if (!phone) {
    ctx.status = 200;
    ctx.body = {
      code: 400,
      message: '手机号不能为空'
    };
    return;
  }
  
  // 检查手机号是否已被绑定
  const existingUser = await User.findOne({ where: { phone } });
  if (existingUser && existingUser.id !== user_id) {
    ctx.status = 200;
    ctx.body = {
      code: 400,
      message: '该手机号已被绑定'
    };
    return;
  }
  
  // 绑定手机号
  const user = await User.findByPk(user_id);
  await user.update({ phone });
  
  ctx.body = {
    code: 200,
    message: '手机号绑定成功',
    data: {
      phone: phone.replace(/(\d{3})\d{4}(\d{4})/, '$1****$2')
    }
  };
});

// 更新用户信息（支持头像和昵称）
router.post('/update-info', async (ctx) => {
  const { user_id } = ctx.state.user;
  const { wx_avatar, wx_nickname } = ctx.request.body;
  
  // 检查是否有要更新的字段
  if (!wx_avatar && !wx_nickname) {
    ctx.status = 200;
    ctx.body = {
      code: 400,
      message: '至少需要更新一个字段'
    };
    return;
  }
  
  try {
    // 更新用户信息
    const user = await User.findByPk(user_id);
    const updateData = {};
    
    if (wx_avatar) {
      updateData.wx_avatar = wx_avatar;
    }
    
    if (wx_nickname) {
      updateData.wx_nickname = wx_nickname;
    }
    
    await user.update(updateData);
    
    ctx.body = {
      code: 200,
      message: '信息更新成功',
      data: {
        wx_avatar: user.wx_avatar,
        wx_nickname: user.wx_nickname
      }
    };
  } catch (error) {
    console.error('更新用户信息失败:', error);
    ctx.status = 200;
    ctx.body = {
      code: 500,
      message: '更新用户信息失败'
    };
  }
});

// 获取用户信息
router.get('/info', async (ctx) => {
  const { user_id } = ctx.state.user;
  
  const user = await User.findByPk(user_id);
  if (!user) {
    ctx.status = 200;
    ctx.body = {
      code: 404,
      message: '用户不存在'
    };
    return;
  }

  const blacklist = await checkUserInBlacklist(user.phone);
  if (blacklist) {
    ctx.status = 200;
    ctx.body = {
      code: 403,
      message: '该用户已被列入黑名单，禁止登录'
    };
    return;
  }
  
  ctx.body = {
    code: 200,
    message: '获取用户信息成功',
    data: {
      id: user.id,
      wx_nickname: user.wx_nickname,
      wx_avatar: user.wx_avatar,
      phone: user.phone ? user.phone.replace(/(\d{3})\d{4}(\d{4})/, '$1****$2') : null,
      user_type: user.user_type,
      fut_coin: user.fut_coin,
      openid: user.wx_openid
    }
  };
});

// 获取用户订单
router.get('/orders', async (ctx) => {
  try {
    const { user_id } = ctx.state.user;
    
    const orders = await Order.findAll({
      where: { user_id },
      include: [
        {
          model: Ticket,
          attributes: ['id', 'name', 'dateRange']
        }
      ],
      order: [['created_at', 'DESC']]
    });
    
    // 转换订单数据格式
    const formattedOrders = orders.map(order => {
      // 状态文本映射
      const statusTextMap = {
        pending: '待支付',
        paid: '待核销',
        verified: '已核销',
        refunded: '退款成功',
        cancelled: '已取消',
        timeout: '超时未支付'
      };
      
      return {
        id: order.id,
        order_no: order.order_no,
        status: order.status,
        status_text: statusTextMap[order.status] || order.status,
        ticket_id: order.ticket_id,
        ticket_name: order.Ticket?.name || '未知票种',
        ticket_date: order.Ticket?.dateRange || '',
        amount: order.amount,
        pay_type: order.pay_type,
        payment_params: order.payment_params,
        created_at: order.created_at
      };
    });
    
    ctx.body = {
      code: 200,
      message: '获取订单成功',
      data: {
        orders: formattedOrders
      }
    };
  } catch (error) {
    console.error('获取订单失败:', error);
    ctx.status = 200;
    ctx.body = {
      code: 500,
      message: '获取订单失败'
    };
  }
});

// 获取订单详情
router.get('/order/detail/:id', async (ctx) => {
  try {
    const { user_id } = ctx.state.user;
    const { id } = ctx.params;
    
    const order = await Order.findByPk(id, {
      where: { user_id },
      include: [
        {
          model: Ticket,
          attributes: ['id', 'name', 'dateRange', 'price']
        }
      ]
    });
    
    if (!order) {
      ctx.status = 200;
      ctx.body = {
        code: 404,
        message: '订单不存在'
      };
      return;
    }
    
    // 状态文本映射
    const statusTextMap = {
      pending: '待支付',
      paid: '待核销',
      verified: '已核销',
      refunded: '退款成功',
      cancelled: '已取消',
      timeout: '超时未支付'
    };
    
    // 转换订单数据格式
    const formattedOrder = {
      id: order.id,
      order_no: order.order_no,
      status: order.status,
      status_text: statusTextMap[order.status] || order.status,
      ticket_id: order.ticket_id,
      ticket_name: order.Ticket?.name || '未知票种',
      ticket_date: order.Ticket?.dateRange || '',
      ticket_type: '电子票',
      phone: order.ticket_info?.phone || '',
      quantity: 1, // 假设每张订单对应一张票
      unit_price: order.Ticket?.price,
      total_amount: order.amount,
      created_at: dayjs(order.created_at).format('YYYY-MM-DD HH:mm:ss'),
      pay_type: order.pay_type,
      transaction_id: order.transaction_id
    };
    
    ctx.body = {
      code: 200,
      message: '获取订单详情成功',
      data: {
        order: formattedOrder
      }
    };
  } catch (error) {
    console.error('获取订单详情失败:', error);
    ctx.status = 200;
    ctx.body = {
      code: 500,
      message: '获取订单详情失败'
    };
  }
});

// 获取用户已兑换的礼品列表
router.get('/exchanged-gifts', async (ctx) => {
  const { user_id } = ctx.state.user;
  
  try {
    const exchangedGifts = await GiftExchangeRecord.findAll({
      where: {
        user_id,
        status: 'exchanged'
      },
      order: [['created_at', 'DESC']]
    });
    
    ctx.status = 200;
    ctx.body = {
      code: 200,
      message: '获取已兑换礼品列表成功',
      data: {
        gifts: exchangedGifts
      }
    };
  } catch (error) {
    console.error('获取已兑换礼品列表失败:', error);
    ctx.status = 200;
    ctx.body = {
      code: 500,
      message: '获取已兑换礼品列表失败'
    };
  }
});

// 礼品兑换
router.post('/exchange-gift', async (ctx) => {
  const { user_id } = ctx.state.user;
  const { gift_id } = ctx.request.body;
  
  if (!gift_id) {
    ctx.status = 200;
    ctx.body = {
      code: 400,
      message: '礼品ID不能为空'
    };
    return;
  }
  
  try {
    // 检查礼品是否存在
    const gift = await Gift.findByPk(gift_id);
    if (!gift) {
      ctx.status = 200;
      ctx.body = {
        code: 404,
        message: '礼品不存在'
      };
      return;
    }
    
    // 检查礼品是否上架
    if (gift.status !== 'active') {
      ctx.status = 200;
      ctx.body = {
        code: 400,
        message: '该礼品已下架'
      };
      return;
    }
    
    // 检查用户是否已兑换过该礼品
    const existingRecord = await GiftExchangeRecord.findOne({
      where: {
        user_id,
        gift_id,
        status: 'exchanged'
      }
    });
    
    if (existingRecord) {
      ctx.status = 200;
      ctx.body = {
        code: 400,
        message: '您已兑换过该礼品'
      };
      return;
    }
    
    // 获取用户信息
    const user = await User.findByPk(user_id);
    if (!user) {
      ctx.status = 200;
      ctx.body = {
        code: 404,
        message: '用户不存在'
      };
      return;
    }
    
    // 检查用户是否是工作人员
    if (user.user_type === 'staff') {
      ctx.status = 200;
      ctx.body = {
        code: 400,
        message: '工作人员不能参与FUT币消费'
      };
      return;
    }
    
    // 检查用户FUT币是否足够
    if (user.fut_coin < gift.price) {
      ctx.status = 200;
      ctx.body = {
        code: 400,
        message: `FUT币不足，需要${gift.price}个FUT币，当前余额${user.fut_coin}个`
      };
      return;
    }
    
    // 开始事务
    const transaction = await User.sequelize.transaction();
    
    try {
      // 扣除用户FUT币
      await user.update({
        fut_coin: user.fut_coin - gift.price
      }, { transaction });
      
      // 记录FUT币消耗日志
      await FutCoinLog.create({
        user_id,
        amount: gift.price,
        type: 'consume',
        source: 'gift_exchange',
        description: `兑换礼品：${gift.name}`
      }, { transaction });
      
      // 更新礼品兑换数量
      await gift.update({
        exchange_count: gift.exchange_count + 1
      }, { transaction });
      
      // 创建兑换记录
      const exchangeRecord = await GiftExchangeRecord.create({
        user_id,
        gift_id: gift.id,
        gift_name: gift.name,
        gift_image: gift.image,
        price: gift.price,
        status: 'exchanged'
      }, { transaction });

      // 提交事务
      await transaction.commit();

      console.log(`用户${user_id}兑换礼品${gift.name}成功，扣除${gift.price}FUT币`);

      ctx.status = 200;
      ctx.body = {
        code: 200,
        message: '兑换成功',
        data: {
          gift_name: gift.name,
          price: gift.price,
          remaining_coin: user.fut_coin - gift.price,
          exchange_id: exchangeRecord.id
        }
      };
    } catch (error) {
      // 回滚事务
      await transaction.rollback();
      throw error;
    }
  } catch (error) {
    console.error('礼品兑换失败:', error);
    ctx.status = 200;
    ctx.body = {
      code: 500,
      message: '礼品兑换失败'
    };
  }
});

// 退出登录
router.post('/logout', async (ctx) => {
  try {
    // 这里可以添加退出登录的逻辑，比如清除token黑名单等
    // 由于使用的是JWT，服务端不需要特殊处理，客户端清除token即可
    
    ctx.body = {
      code: 200,
      message: '退出登录成功'
    };
  } catch (error) {
    console.error('退出登录失败:', error);
    ctx.status = 200;
    ctx.body = {
      code: 500,
      message: '退出登录失败'
    };
  }
});

// 引入腾讯云SDK
const tencentcloud = require("tencentcloud-sdk-nodejs-faceid");
const {Op} = require("sequelize");
const FaceidClient = tencentcloud.faceid.v20180301.Client;

// 手机三要素验证
router.post('/verify-real-name', async (ctx) => {
  const { real_name, id_card } = ctx.request.body;
  const { user_id } = ctx.state.user;
  
  if (!real_name || !id_card) {
    ctx.status = 200;
    ctx.body = {
      code: 400,
      message: '姓名、身份证号不能为空'
    };
    return;
  }
  
  try {
    // 1. 获取当前用户信息
    const currentUser = await User.findByPk(user_id);
    if (!currentUser) {
      ctx.status = 200;
      ctx.body = {
        code: 404,
        message: '用户不存在'
      };
      return;
    }
    
    // 2. 验证提交的手机号与当前用户手机号是否相同
    // if (currentUser.phone !== phone) {
    //   ctx.status = 200;
    //   ctx.body = {
    //     code: 400,
    //     message: '请使用与微信相同的手机号购票'
    //   };
    //   return;
    // }
    
    // 3. 用身份证号搜索其他用户
    const usersWithSameId = await User.findAll({
      where: {
        id_card: id_card,
        id: { [Op.ne]: user_id } // 排除当前用户
      }
    });
    
    // 4. 检查这些用户的手机号是否与当前用户相同
    for (const user of usersWithSameId) {
      if (user.id !== user_id) {
        ctx.status = 200;
        ctx.body = {
          code: 400,
          message: '一个身份证只能对应一个微信号'
        };
        return;
      }
    }
    
    // 腾讯云API配置
    const clientConfig = {
      credential: {
        secretId: process.env.TENCENT_CLOUD_SECRET_ID,
        secretKey: process.env.TENCENT_CLOUD_SECRET_KEY,
      },
      region: "",
      profile: {
        httpProfile: {
          endpoint: "faceid.tencentcloudapi.com",
        },
      },
    };
    console.log('腾讯云API配置:', clientConfig);
    // 检查配置
    if (!clientConfig.credential.secretId || !clientConfig.credential.secretKey) {
      ctx.status = 200;
      ctx.body = {
        code: 500,
        message: '腾讯云API配置缺失'
      };
      return;
    }
    
    // 实例化客户端
    const client = new FaceidClient(clientConfig);
    
    // 构建请求参数
    const params = {
      "IdCard": id_card,
      "Name": real_name
      // "Phone": phone
    };
    
    console.log('调用腾讯云API参数:', params);
    
    // 调用API
    const data = await client.IdCardVerification(params);
    console.log('腾讯云API响应:', data);
    
    // 处理响应
    if (data.Result === '0') {
      // 验证成功
      // 检查当前用户是否有身份证号，如果没有则更新
      if (!currentUser.id_card) {
        currentUser.update({
          id_card: id_card,
          real_name: real_name
        });
      }
      
      ctx.status = 200;
      ctx.body = {
        code: 200,
        message: '实名验证成功'
      };
    } else {
      // 验证失败
      ctx.status = 200;
      ctx.body = {
        code: 400,
        message: data.Description || '实名验证失败'
      };
    }
  } catch (error) {
    console.error('手机三要素验证失败:', error);
    ctx.status = 200;
    ctx.body = {
      code: 500,
      message: error.message || '验证失败'
    };
  }
});

module.exports = router.routes();