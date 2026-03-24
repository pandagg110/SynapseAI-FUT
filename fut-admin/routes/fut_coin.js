const Router = require('@koa/router');
const { User, FutCoinLog, Booth } = require('../models');
const { Op } = require('sequelize');
const QRCode = require('qrcode');

const router = new Router();

// 获取FUT币余额
router.get('/balance', async (ctx) => {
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
  
  ctx.body = {
    code: 200,
    message: '获取余额成功',
    data: {
      balance: user.fut_coin
    }
  };
});

// 获取FUT币交易记录
router.get('/logs', async (ctx) => {
  const { user_id } = ctx.state.user;
  const { page = 1, page_size = 10, booth_id, booth_task_id } = ctx.query;
  
  // 构建查询条件
  const where = { user_id };
  
  // 添加展台id和任务id条件
  if (booth_id) {
    where.booth_id = booth_id;
  }
  if (booth_task_id) {
    where.booth_task_id = booth_task_id;
  }
  
  const offset = (page - 1) * page_size;
  const logs = await FutCoinLog.findAndCountAll({
    where,
    order: [['created_at', 'DESC']],
    limit: parseInt(page_size),
    offset: offset
  });
  
  // 处理每条记录，添加展台code
  const logsWithBoothCode = await Promise.all(logs.rows.map(async (log) => {
    const logData = log.toJSON();
    if (logData.booth_id) {
      const booth = await Booth.findByPk(logData.booth_id, {
        attributes: ['code']
      });
      if (booth) {
        logData.booth_code = booth.code;
      }
    }
    return logData;
  }));
  
  ctx.body = {
    code: 200,
    message: '获取交易记录成功',
    data: {
      logs: logsWithBoothCode,
      total: logs.count,
      page: parseInt(page),
      page_size: parseInt(page_size)
    }
  };
});

// 展台工作人员扣币
router.post('/consume', async (ctx) => {
  const { booth_id, user_id, amount, description } = ctx.request.body;
  
  if (!booth_id || !user_id || !amount) {
    ctx.status = 200;
    ctx.body = {
      code: 400,
      message: '参数不能为空'
    };
    return;
  }
  
  if (amount <= 0) {
    ctx.status = 200;
    ctx.body = {
      code: 400,
      message: '扣币金额必须大于0'
    };
    return;
  }
  
  // 检查用户余额
  const user = await User.findByPk(user_id);
  if (!user) {
    ctx.status = 200;
    ctx.body = {
      code: 404,
      message: '用户不存在'
    };
    return;
  }
  
  if (user.fut_coin < amount) {
    ctx.status = 200;
    ctx.body = {
      code: 400,
      message: '余额不足'
    };
    return;
  }
  
  // 扣币
  await user.update({ fut_coin: user.fut_coin - amount });
  
  // 记录交易日志
  await FutCoinLog.create({
    user_id,
    amount,
    type: 'consume',
    source: 'booth',
    booth_id,
    description: description || `在展台消费${amount} FUT币`
  });
  
  ctx.body = {
    code: 200,
    message: '扣币成功',
    data: {
      balance: user.fut_coin - amount
    }
  };
});

// 展台工作人员发币
router.post('/grant', async (ctx) => {
  const { booth_id, user_id, amount, description } = ctx.request.body;
  
  if (!booth_id || !user_id || !amount) {
    ctx.status = 200;
    ctx.body = {
      code: 400,
      message: '参数不能为空'
    };
    return;
  }
  
  if (amount <= 0) {
    ctx.status = 200;
    ctx.body = {
      code: 400,
      message: '发币金额必须大于0'
    };
    return;
  }
  
  // 检查单次发币限额
  if (amount > 30) {
    ctx.status = 200;
    ctx.body = {
      code: 400,
      message: '单次发币不能超过30 FUT币'
    };
    return;
  }
  
  // 检查展台今日发币总额
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  const tomorrow = new Date(today);
  tomorrow.setDate(tomorrow.getDate() + 1);
  
  const todayGrantLogs = await FutCoinLog.findAll({
    where: {
      booth_id,
      type: 'grant',
      source: 'booth',
      created_at: {
        [Op.gte]: today,
        [Op.lt]: tomorrow
      }
    }
  });
  
  const todayGrantAmount = todayGrantLogs.reduce((sum, log) => sum + log.amount, 0);
  if (todayGrantAmount + amount > 1000) {
    ctx.status = 200;
    ctx.body = {
      code: 400,
      message: '展台今日发币已达上限'
    };
    return;
  }
  
  // 发币
  const user = await User.findByPk(user_id);
  if (!user) {
    ctx.status = 200;
    ctx.body = {
      code: 404,
      message: '用户不存在'
    };
    return;
  }
  
  await user.update({ fut_coin: user.fut_coin + amount });
  
  // 记录交易日志
  await FutCoinLog.create({
    user_id,
    amount,
    type: 'grant',
    source: 'booth',
    booth_id,
    description: description || `在展台获得${amount} FUT币`
  });
  
  ctx.body = {
    code: 200,
    message: '发币成功',
    data: {
      balance: user.fut_coin + amount
    }
  };
});

// 生成FUT币交易二维码
router.get('/qr-code', async (ctx) => {
  const { user_id } = ctx.state.user;
  const { task_id, task_name, task_amount, booth_id, coin_type } = ctx.query;
  
  try {
    // 优先使用传入的coin_type，否则查询数据库获取
    let taskCoinType = coin_type;
    if (!taskCoinType && task_id) {
      const task = await BoothTask.findByPk(task_id);
      if (task) {
        taskCoinType = task.coin_type;
      }
    }
    
    // 生成唯一的二维码数据，包含用户ID和时间戳
    const timestamp = Date.now();
    const qrData = JSON.stringify({
      user_id,
      timestamp,
      type: 'fut_coin_transaction',
      task_id: task_id,
      task_name: task_name,
      task_amount: task_amount ? parseInt(task_amount) : null,
      booth_id: booth_id,
      coin_type: taskCoinType
    });
    
    // 生成二维码
    const qrCodeUrl = await QRCode.toDataURL(qrData);
    
    ctx.body = {
      code: 200,
      message: '生成二维码成功',
      data: {
        qr_code_url: qrCodeUrl,
        expires_at: timestamp + 60000 // 60秒后过期
      }
    };
  } catch (error) {
    console.error('生成二维码失败:', error);
    ctx.status = 200;
    ctx.body = {
      code: 500,
      message: '生成二维码失败'
    };
  }
});

module.exports = router.routes();