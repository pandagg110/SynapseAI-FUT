const Router = require('@koa/router');
const { Gift, GiftExchangeRecord } = require('../models');
const QRCode = require('qrcode');

const router = new Router();

// 获取礼品列表（小程序用）
router.get('/list', async (ctx) => {
  try {
    // 获取分页参数
    const page = parseInt(ctx.query.page) || 1;
    const pageSize = parseInt(ctx.query.pageSize) || 10;
    const offset = (page - 1) * pageSize;

    // 获取当前用户ID（如果已登录）
    const user_id = ctx.state.user ? ctx.state.user.user_id : null;

    // 查询礼品列表
    const { count, rows: gifts } = await Gift.findAndCountAll({
      where: { status: 'active' },
      order: [['created_at', 'DESC']],
      limit: pageSize,
      offset: offset
    });

    // 如果用户已登录，查询该用户的兑换记录（包括所有状态）
    let exchangedGiftMap = {};
    if (user_id) {
      const exchangedRecords = await GiftExchangeRecord.findAll({
        where: { user_id },
        attributes: ['gift_id', 'id', 'gift_name', 'price', 'status']
      });
      exchangedRecords.forEach(r => {
        exchangedGiftMap[r.gift_id] = {
          exchangeId: r.id,
          giftName: r.gift_name,
          price: r.price,
          status: r.status
        };
      });
    }

    // 为每个礼品添加兑换状态
    const giftsWithStatus = gifts.map(gift => {
      const giftData = gift.toJSON();
      const exchangeInfo = exchangedGiftMap[gift.id];
      giftData.isExchanged = !!exchangeInfo;
      giftData.exchangeId = exchangeInfo ? exchangeInfo.exchangeId : null;
      giftData.exchangedGiftName = exchangeInfo ? exchangeInfo.giftName : null;
      giftData.exchangedPrice = exchangeInfo ? exchangeInfo.price : null;
      // 已兑换但未核销的可以查看二维码
      giftData.canShowQrcode = exchangeInfo && exchangeInfo.status === 'exchanged';
      // 已核销状态
      giftData.isVerified = exchangeInfo && exchangeInfo.status === 'verified';
      return giftData;
    });

    ctx.body = {
      code: 200,
      message: '获取礼品列表成功',
      data: {
        gifts: giftsWithStatus,
        total: count,
        page,
        pageSize
      }
    };
  } catch (error) {
    console.error('获取礼品列表失败:', error);
    ctx.status = 200;
    ctx.body = {
      code: 500,
      message: '获取礼品列表失败'
    };
  }
});

// 生成礼品核销二维码
router.get('/exchange-qrcode', async (ctx) => {
  const user_id = ctx.state.user ? ctx.state.user.user_id : null;
  const { exchange_id } = ctx.query;
  
  if (!exchange_id) {
    ctx.status = 200;
    ctx.body = {
      code: 400,
      message: '兑换记录ID不能为空'
    };
    return;
  }
  
  try {
    // 查询兑换记录（已兑换或已核销状态都可以生成二维码）
    const exchangeRecord = await GiftExchangeRecord.findOne({
      where: {
        id: exchange_id,
        user_id
      }
    });

    // 检查记录是否存在
    if (!exchangeRecord) {
      ctx.status = 200;
      ctx.body = {
        code: 404,
        message: '兑换记录不存在'
      };
      return;
    }

    // 检查状态是否为已兑换或已核销
    if (!['exchanged', 'verified'].includes(exchangeRecord.status)) {
      ctx.status = 200;
      ctx.body = {
        code: 400,
        message: '兑换记录状态异常，无法生成二维码'
      };
      return;
    }

    // 生成唯一的二维码数据
    const timestamp = Date.now();
    const qrData = JSON.stringify({
      type: 'gift_exchange',
      exchange_id: exchange_id,
      user_id,
      gift_id: exchangeRecord.gift_id,
      gift_name: exchangeRecord.gift_name,
      timestamp
    });
    
    // 生成二维码
    const qrCodeUrl = await QRCode.toDataURL(qrData);
    
    ctx.body = {
      code: 200,
      message: '生成二维码成功',
      data: {
        qr_code_url: qrCodeUrl,
        expires_at: timestamp + 60000, // 60秒后过期
        exchange_id: exchange_id,
        gift_name: exchangeRecord.gift_name,
        gift_image: exchangeRecord.gift_image
      }
    };
  } catch (error) {
    console.error('生成核销二维码失败:', error);
    ctx.status = 200;
    ctx.body = {
      code: 500,
      message: '生成核销二维码失败'
    };
  }
});

// 查询礼品兑换状态（用于轮询核销状态）
router.get('/exchange-status', async (ctx) => {
  const user_id = ctx.state.user ? ctx.state.user.user_id : null;
  const { exchange_id } = ctx.query;
  
  if (!exchange_id) {
    ctx.status = 200;
    ctx.body = {
      code: 400,
      message: '兑换记录ID不能为空'
    };
    return;
  }
  
  try {
    const exchangeRecord = await GiftExchangeRecord.findOne({
      where: {
        id: exchange_id,
        user_id
      }
    });
    
    if (!exchangeRecord) {
      ctx.status = 200;
      ctx.body = {
        code: 404,
        message: '兑换记录不存在'
      };
      return;
    }
    
    ctx.body = {
      code: 200,
      message: '查询成功',
      data: {
        exchange_id: exchange_id,
        status: exchangeRecord.status,
        is_verified: exchangeRecord.status === 'verified' // verified表示已核销
      }
    };
  } catch (error) {
    console.error('查询兑换状态失败:', error);
    ctx.status = 200;
    ctx.body = {
      code: 500,
      message: '查询兑换状态失败'
    };
  }
});

module.exports = router.routes();