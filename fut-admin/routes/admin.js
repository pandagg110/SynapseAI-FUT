const Router = require('@koa/router');
const { Admin, Task, Booth, Ticket, User, FutCoinLog, StampRule, Order, Seat, Cdk, Blacklist, TicketTimeSetting } = require('../models');
const jwt = require('jsonwebtoken');
const { Op, Sequelize } = require('sequelize');
const dayjs = require('dayjs');

const router = new Router();

// 管理员登录
router.post('/login', async (ctx) => {
  const { username, password } = ctx.request.body;
  
  if (!username || !password) {
    ctx.status = 200;
    ctx.body = {
      code: 400,
      message: '用户名和密码不能为空'
    };
    return;
  }
  
  const admin = await Admin.findOne({ where: { username } });
  // 直接使用前端发送的密码与数据库中存储的密码进行比较
  if (!admin || admin.password !== password) {
    ctx.status = 401;
    ctx.body = {
      code: 401,
      message: '用户名或密码错误'
    };
    return;
  }
  
  if (admin.status !== 'active') {
    ctx.status = 401;
    ctx.body = {
      code: 401,
      message: '账号已被禁用'
    };
    return;
  }
  
  // 生成token
  const token = jwt.sign(
    { admin_id: admin.id, username: admin.username },
    process.env.JWT_SECRET,
    { expiresIn: process.env.JWT_EXPIRES_IN }
  );
  
  ctx.body = {
    code: 200,
    message: '登录成功',
    data: {
      admin: {
        id: admin.id,
        username: admin.username,
        name: admin.name,
        role: admin.role
      },
      token
    }
  };
});

// 数据看板
router.get('/dashboard', async (ctx) => {
  // 票务数据
  const ticketStats = await Ticket.findAll({
    attributes: ['ticket_type', 'status', [Sequelize.fn('COUNT', Sequelize.col('id')), 'count']],
    group: ['ticket_type', 'status']
  });
  
  // FUT币数据
  const futCoinStats = await FutCoinLog.findAll({
    attributes: ['type', 'source', [Sequelize.fn('SUM', Sequelize.col('amount')), 'total']],
    group: ['type', 'source']
  });
  
  // 用户数据
  const userCount = await User.count();
  
  ctx.body = {
    code: 200,
    message: '获取数据看板成功',
    data: {
      ticket_stats: ticketStats,
      fut_coin_stats: futCoinStats,
      user_count: userCount
    }
  };
});

// 集章规则管理
// 获取集章规则配置
router.get('/stamp/rule', async (ctx) => {
  try {
    // 查找活跃的集章规则
    const rule = await StampRule.findOne({ where: { status: 'active' } });
    
    ctx.body = {
      code: 200,
      message: '获取集章规则成功',
      data: {
        rule: rule || null
      }
    };
  } catch (error) {
    console.error('获取集章规则失败:', error);
    ctx.status = 200;
    ctx.body = {
      code: 500,
      message: '获取集章规则失败'
    };
  }
});

// 保存集章规则配置
router.post('/stamp/rule/save', async (ctx) => {
  const { stampTarget, stampReward, rewardType, start_time, end_time } = ctx.request.body;
  
  try {
    // 查找活跃的集章规则
    let rule = await StampRule.findOne({ where: { status: 'active' } });
    
    if (rule) {
      // 更新现有规则
      await rule.update({
        stamp_target: stampTarget,
        stamp_reward: stampReward,
        reward_type: rewardType,
        start_time,
        end_time
      });
    } else {
      // 创建新规则
      rule = await StampRule.create({
        stamp_target: stampTarget,
        stamp_reward: stampReward,
        reward_type: rewardType,
        start_time,
        end_time,
        status: 'active'
      });
    }
    
    ctx.body = {
      code: 200,
      message: '保存集章规则成功',
      data: {
        rule
      }
    };
  } catch (error) {
    console.error('保存集章规则失败:', error);
    ctx.status = 200;
    ctx.body = {
      code: 500,
      message: '保存集章规则失败'
    };
  }
});

// 票务管理
// 获取票务列表
router.get('/ticket/list', async (ctx) => {
  try {
    const tickets = await Ticket.findAll({
      order: [['sort', 'ASC']]
    });

    // 统计普通座位（seat_type='normal'），不区分ticket_type
    // 4月8日普通座位总数
    const normalSeats8 = await Seat.count({
      where: {
        event_date: '2026-04-08',
        seat_type: 'normal'
      }
    });
    // 4月9日普通座位总数
    const normalSeats9 = await Seat.count({
      where: {
        event_date: '2026-04-09',
        seat_type: 'normal'
      }
    });
    // 4月8日普通座位可用库存
    const normalAvailable8 = await Seat.count({
      where: {
        event_date: '2026-04-08',
        seat_type: 'normal',
        status: 'available'
      }
    });
    // 4月9日普通座位可用库存
    const normalAvailable9 = await Seat.count({
      where: {
        event_date: '2026-04-09',
        seat_type: 'normal',
        status: 'available'
      }
    });

    // 统计两日票：4月8日和4月9日都有相同座位号的普通座位
    const twoDaySeats8 = await Seat.findAll({
      where: {
        event_date: '2026-04-08',
        seat_type: 'normal'
      },
      attributes: ['seat_number'],
      raw: true
    });
    const twoDaySeats9 = await Seat.findAll({
      where: {
        event_date: '2026-04-09',
        seat_type: 'normal'
      },
      attributes: ['seat_number'],
      raw: true
    });
    // 两日票可用库存（两天都有可用座位）
    const twoDayAvailable8 = await Seat.findAll({
      where: {
        event_date: '2026-04-08',
        seat_type: 'normal',
        status: 'available'
      },
      attributes: ['seat_number'],
      raw: true
    });
    const twoDayAvailable9 = await Seat.findAll({
      where: {
        event_date: '2026-04-09',
        seat_type: 'normal',
        status: 'available'
      },
      attributes: ['seat_number'],
      raw: true
    });

    // 取两天的交集计算两日票总数
    const twoDaySeatNumbers8 = new Set(twoDaySeats8.map(s => s.seat_number));
    const twoDayTotal = twoDaySeats9.filter(s => twoDaySeatNumbers8.has(s.seat_number)).length;

    // 取两天的交集计算两日票可用库存
    const twoDayAvailNumbers8 = new Set(twoDayAvailable8.map(s => s.seat_number));
    const twoDayAvailable = twoDayAvailable9.filter(s => twoDayAvailNumbers8.has(s.seat_number)).length;

    // 将库存信息附加到票种数据中
    const ticketsWithStock = tickets.map(ticket => {
      const ticketData = ticket.toJSON();
      const dateRange = ticket.dateRange || '';

      if (dateRange === '2026年4月8日') {
        // 4月8日单日票
        ticketData.normalTotal = normalSeats8;
        ticketData.normalStock = normalAvailable8;
      } else if (dateRange === '2026年4月9日') {
        // 4月9日单日票
        ticketData.normalTotal = normalSeats9;
        ticketData.normalStock = normalAvailable9;
      } else if (dateRange.includes('4月8日') && dateRange.includes('4月9日')) {
        // 两日通票
        ticketData.normalTotal = twoDayTotal;
        ticketData.normalStock = twoDayAvailable;
      } else {
        ticketData.normalTotal = 0;
        ticketData.normalStock = 0;
      }
      
      // 库存从座位表计算，忽略tickets表中的库存字段
      ticketData.totalQuantity = ticketData.normalTotal;
      ticketData.remainingQuantity = ticketData.normalStock;
      
      return ticketData;
    });

    ctx.body = {
      code: 200,
      message: '获取票务列表成功',
      data: ticketsWithStock
    };
  } catch (error) {
    console.error('获取票务列表失败:', error);
    ctx.status = 200;
    ctx.body = {
      code: 500,
      message: '获取票务列表失败'
    };
  }
});

// 更新票务信息
router.put('/ticket/update/:id', async (ctx) => {
  try {
    const { id } = ctx.params;
    const { name, price, remainingQuantity, giftCoins, benefits, sort } = ctx.request.body;
    
    const ticket = await Ticket.findByPk(id);
    if (!ticket) {
      ctx.status = 200;
      ctx.body = {
        code: 404,
        message: '票务不存在'
      };
      return;
    }
    
    await ticket.update({
      name: name || ticket.name,
      price: price || ticket.price,
      remainingQuantity: remainingQuantity || ticket.remainingQuantity,
      giftCoins: giftCoins || ticket.giftCoins,
      benefits: benefits || ticket.benefits,
      sort: sort !== undefined ? sort : ticket.sort
    });
    
    ctx.body = {
      code: 200,
      message: '更新票务信息成功',
      data: ticket
    };
  } catch (error) {
    console.error('更新票务信息失败:', error);
    ctx.status = 200;
    ctx.body = {
      code: 500,
      message: '更新票务信息失败'
    };
  }
});

// 票务时间设置
// 获取票务时间设置
router.get('/ticket/time-setting', async (ctx) => {
  try {
    // 查找票务时间设置，只取最新的一条
    const setting = await TicketTimeSetting.findOne({
      order: [['created_at', 'DESC']]
    });
    
    ctx.body = {
      code: 200,
      message: '获取票务时间设置成功',
      data: setting || null
    };
  } catch (error) {
    console.error('获取票务时间设置失败:', error);
    ctx.status = 200;
    ctx.body = {
      code: 500,
      message: '获取票务时间设置失败'
    };
  }
});

// 保存售票时间设置
router.post('/ticket/sale-time/save', async (ctx) => {
  const { sale_start_time, sale_end_time } = ctx.request.body;
  
  try {
    // 查找最新的时间设置记录
    const latestSetting = await TicketTimeSetting.findOne({
      order: [['created_at', 'DESC']]
    });
    
    // 创建新的时间设置记录
    const setting = await TicketTimeSetting.create({
      sale_start_time,
      sale_end_time,
      refund_start_time: latestSetting ? latestSetting.refund_start_time : new Date(),
      refund_end_time: latestSetting ? latestSetting.refund_end_time : new Date(),
      refund_discount_start_time: latestSetting ? latestSetting.refund_discount_start_time : null,
      refund_discount_percentage: latestSetting ? latestSetting.refund_discount_percentage : null
    });
    
    ctx.body = {
      code: 200,
      message: '保存售票时间设置成功',
      data: setting
    };
  } catch (error) {
    console.error('保存售票时间设置失败:', error);
    ctx.status = 200;
    ctx.body = {
      code: 500,
      message: '保存售票时间设置失败'
    };
  }
});

// 保存退票时间设置
router.post('/ticket/refund-time/save', async (ctx) => {
  const { refund_start_time, refund_end_time, refund_discount_start_time, refund_discount_percentage } = ctx.request.body;
  
  try {
    // 查找最新的时间设置记录
    const latestSetting = await TicketTimeSetting.findOne({
      order: [['created_at', 'DESC']]
    });
    
    // 创建新的时间设置记录
    const setting = await TicketTimeSetting.create({
      sale_start_time: latestSetting ? latestSetting.sale_start_time : new Date(),
      sale_end_time: latestSetting ? latestSetting.sale_end_time : new Date(),
      refund_start_time,
      refund_end_time,
      refund_discount_start_time,
      refund_discount_percentage
    });
    
    ctx.body = {
      code: 200,
      message: '保存退票时间设置成功',
      data: setting
    };
  } catch (error) {
    console.error('保存退票时间设置失败:', error);
    ctx.status = 200;
    ctx.body = {
      code: 500,
      message: '保存退票时间设置失败'
    };
  }
});

// 订单日志管理
// 获取订单日志列表
router.get('/order/logs', async (ctx) => {
  const { page = 1, pageSize = 10, order_no, user_id, phone, status, start_date, end_date } = ctx.query;
  
  try {
    const offset = (parseInt(page) - 1) * parseInt(pageSize);
    
    // 构建查询条件
    const where = {};
    
    if (order_no) {
      where.order_no = { [Op.like]: `%${order_no}%` };
    }
    
    if (user_id) {
      where.user_id = user_id;
    }
    
    if (status) {
      where.status = status;
    }
    
    if (start_date) {
      const startDate = dayjs(start_date).startOf('day').toDate();
      where.created_at = {
        ...where.created_at,
        [Op.gte]: startDate
      };
    }
    
    if (end_date) {
      const endDate = dayjs(end_date).endOf('day').toDate();
      where.created_at = {
        ...where.created_at,
        [Op.lte]: endDate
      };
    }

    console.log('获取订单日志列表', dayjs(start_date).startOf('day').toDate(), dayjs(end_date).endOf('day').toDate());
    
    // 查询订单记录
    const { count, rows } = await Order.findAndCountAll({
      where,
      include: [
        {
          model: User,
          attributes: ['id', 'wx_nickname', 'phone', 'real_name'],
          where: phone ? { phone: { [Op.like]: `%${phone}%` } } : {}
        },
        {
          model: Ticket,
          attributes: ['id', 'name', 'price']
        }
      ],
      order: [['created_at', 'DESC']],
      limit: parseInt(pageSize),
      offset: offset
    });
    
    // 转换为订单日志格式
    const logs = rows.map((order) => {
      // 从ticket_info中提取真实姓名
      let real_name = '';
      if (order.ticket_info && typeof order.ticket_info === 'object' && order.ticket_info.name) {
        real_name = order.ticket_info.name;
      } else if (typeof order.ticket_info === 'string') {
        try {
          const ticketInfo = JSON.parse(order.ticket_info);
          if (ticketInfo.name) {
            real_name = ticketInfo.name;
          }
        } catch (error) {
          // 解析失败，保持为空
        }
      }
      
      return {
        id: order.id,
        order_no: order.order_no,
        user_id: order.user_id,
        user_name: order.User?.wx_nickname || `用户${order.user_id}`,
        real_name: real_name,
        user_phone: order.User?.phone || '',
        ticket_id: order.ticket_id,
        ticket_name: order.Ticket?.name || '',
        amount: order.amount,
        status: order.status,
        pay_type: order.pay_type,
        transaction_id: order.transaction_id,
        ticket_info: order.ticket_info,
        seat_number: order.seat_number || '',
        ticket_code: order.ticket_code || '',
        created_at: order.created_at,
        updated_at: order.updated_at
      };
    });
    
    ctx.body = {
      code: 200,
      message: '获取订单日志成功',
      data: {
        logs,
        total: count
      }
    };
  } catch (error) {
    console.error('获取订单日志失败:', error);
    ctx.status = 200;
    ctx.body = {
      code: 500,
      message: '获取订单日志失败'
    };
  }
});

// 人员权限管理
// 获取工作人员列表
router.get('/staff/list', async (ctx) => {
  const { page = 1, pageSize = 10 } = ctx.query;
  
  try {
    const offset = (parseInt(page) - 1) * parseInt(pageSize);
    
    // 从数据库中查询用户类型为 staff 的用户，包含booth_id和staff_type字段
    const { count, rows } = await User.findAndCountAll({
      attributes: ['id', 'wx_nickname', 'phone', 'booth_id', 'staff_type', 'created_at'],
      where: { user_type: 'staff' },
      order: [['created_at', 'DESC']],
      limit: parseInt(pageSize),
      offset: offset
    });
    
    // 获取所有相关展台信息
    const boothIds = rows.map(user => user.booth_id).filter(Boolean);
    let boothMap = {};
    if (boothIds.length > 0) {
      const booths = await Booth.findAll({
        attributes: ['id', 'name'],
        where: { id: { [Op.in]: boothIds } }
      });
      boothMap = Object.fromEntries(booths.map(booth => [booth.id, booth.name]));
    }
    
    // 转换为工作人员列表格式
    const staff = rows.map((user) => {
      return {
        id: user.id,
        name: user.wx_nickname || `工作人员${user.id}`,
        phone: user.phone || '',
        staff_type: user.staff_type || 'booth',
        staff_type_name: user.staff_type === 'gift_exchange' ? '礼品兑换' : '展台工作人员',
        booth_id: user.booth_id || null,
        booth_name: user.booth_id ? boothMap[user.booth_id] || '未找到展台' : (user.staff_type === 'gift_exchange' ? '礼品兑换' : '未绑定'),
        bind_time: dayjs(user.created_at).format('YYYY-MM-DD HH:mm:ss')
      };
    });
    
    ctx.body = {
      code: 200,
      message: '获取工作人员列表成功',
      data: {
        staff,
        total: count
      }
    };
  } catch (error) {
    console.error('获取工作人员列表失败:', error);
    ctx.status = 200;
    ctx.body = {
      code: 500,
      message: '获取工作人员列表失败'
    };
  }
});

// 强制解绑
router.put('/staff/unbind/:id', async (ctx) => {
  const { id } = ctx.params;
  
  try {
    // 查找用户
    const user = await User.findByPk(id);
    if (!user) {
      ctx.status = 200;
      ctx.body = {
        code: 404,
        message: '用户不存在'
      };
      return;
    }
    
    // 取消工作人员身份，将用户类型改为 normal
    await user.update({ user_type: 'normal' });
    
    ctx.body = {
      code: 200,
      message: '解绑成功'
    };
  } catch (error) {
    console.error('解绑失败:', error);
    ctx.status = 200;
    ctx.body = {
      code: 500,
      message: '解绑失败'
    };
  }
});

// 黑名单管理
// 获取黑名单列表
router.get('/blacklist/list', async (ctx) => {
  const { page = 1, pageSize = 10 } = ctx.query;
  
  try {
    const offset = (parseInt(page) - 1) * parseInt(pageSize);
    
    const { count, rows } = await Blacklist.findAndCountAll({
      order: [['created_at', 'DESC']],
      limit: parseInt(pageSize),
      offset: offset
    });
    
    ctx.body = {
      code: 200,
      message: '获取黑名单列表成功',
      data: {
        list: rows,
        total: count
      }
    };
  } catch (error) {
    console.error('获取黑名单列表失败:', error);
    ctx.status = 200;
    ctx.body = {
      code: 500,
      message: '获取黑名单列表失败'
    };
  }
});

// 添加黑名单
router.post('/blacklist/add', async (ctx) => {
  const { phone, id_card } = ctx.request.body;
  
  if (!phone) {
    ctx.status = 200;
    ctx.body = {
      code: 400,
      message: '手机号不能为空'
    };
    return;
  }
  
  try {
    // 检查手机号是否已在黑名单中
    const existing = await Blacklist.findOne({ where: { phone } });
    if (existing) {
      ctx.status = 200;
      ctx.body = {
        code: 400,
        message: '该手机号已在黑名单中'
      };
      return;
    }
    
    const blacklist = await Blacklist.create({
      phone,
      id_card: id_card || null
    });
    
    ctx.body = {
      code: 200,
      message: '添加黑名单成功',
      data: blacklist
    };
  } catch (error) {
    console.error('添加黑名单失败:', error);
    ctx.status = 200;
    ctx.body = {
      code: 500,
      message: '添加黑名单失败'
    };
  }
});

// 更新黑名单
router.put('/blacklist/update/:id', async (ctx) => {
  const { id } = ctx.params;
  const { phone, id_card } = ctx.request.body;
  
  if (!phone) {
    ctx.status = 200;
    ctx.body = {
      code: 400,
      message: '手机号不能为空'
    };
    return;
  }
  
  try {
    const blacklist = await Blacklist.findByPk(id);
    if (!blacklist) {
      ctx.status = 200;
      ctx.body = {
        code: 404,
        message: '黑名单记录不存在'
      };
      return;
    }
    
    // 检查手机号是否与其他记录重复
    if (phone !== blacklist.phone) {
      const existing = await Blacklist.findOne({ where: { phone } });
      if (existing) {
        ctx.status = 200;
        ctx.body = {
          code: 400,
          message: '该手机号已在黑名单中'
        };
        return;
      }
    }
    
    await blacklist.update({
      phone,
      id_card: id_card || null
    });
    
    ctx.body = {
      code: 200,
      message: '更新黑名单成功',
      data: blacklist
    };
  } catch (error) {
    console.error('更新黑名单失败:', error);
    ctx.status = 200;
    ctx.body = {
      code: 500,
      message: '更新黑名单失败'
    };
  }
});

// 删除黑名单
router.delete('/blacklist/delete/:id', async (ctx) => {
  const { id } = ctx.params;
  
  try {
    const blacklist = await Blacklist.findByPk(id);
    if (!blacklist) {
      ctx.status = 200;
      ctx.body = {
        code: 404,
        message: '黑名单记录不存在'
      };
      return;
    }
    
    await blacklist.destroy();
    
    ctx.body = {
      code: 200,
      message: '删除黑名单成功'
    };
  } catch (error) {
    console.error('删除黑名单失败:', error);
    ctx.status = 200;
    ctx.body = {
      code: 500,
      message: '删除黑名单失败'
    };
  }
});

// 查看操作日志
router.get('/staff/operation-log/:staffId', async (ctx) => {
  const { staffId } = ctx.params;
  
  // 模拟操作日志数据
  const logs = [
    {
      id: 1,
      staff_id: staffId,
      operation_type: 'bind',
      operation_time: '2026-04-01 10:00:00',
      ip: '127.0.0.1'
    }
  ];
  
  ctx.body = {
    code: 200,
    message: '获取操作日志成功',
    data: {
      logs
    }
  };
});

// 用户管理
// 获取用户列表
router.get('/user/list', async (ctx) => {
  const { page = 1, pageSize = 10, keyword = '' } = ctx.query;
  
  try {
    const offset = (parseInt(page) - 1) * parseInt(pageSize);
    
    // 构建查询条件
    const where = {};
    if (keyword) {
      where[Op.or] = [
        { wx_nickname: { [Op.like]: `%${keyword}%` } },
        { phone: { [Op.like]: `%${keyword}%` } }
      ];
    }
    
    // 从数据库中查询用户数据
    const { count, rows } = await User.findAndCountAll({
      attributes: ['id', 'wx_nickname', 'phone', 'user_type', 'created_at'],
      where,
      order: [['created_at', 'DESC']],
      limit: parseInt(pageSize),
      offset: offset
    });
    
    // 转换为用户列表格式
    const users = rows.map((user) => {
      return {
        id: user.id,
        name: user.wx_nickname || `用户${user.id}`,
        phone: user.phone || '',
        user_type: user.user_type,
        created_at: user.created_at.toISOString().slice(0, 19).replace('T', ' ')
      };
    });
    
    ctx.body = {
      code: 200,
      message: '获取用户列表成功',
      data: {
        users,
        total: count
      }
    };
  } catch (error) {
    console.error('获取用户列表失败:', error);
    ctx.status = 200;
    ctx.body = {
      code: 500,
      message: '获取用户列表失败'
    };
  }
});

// 设置用户为工作人员
router.put('/user/set-staff/:id', async (ctx) => {
  const { id } = ctx.params;
  const { booth_id, staff_type } = ctx.request.body;
  
  // 验证身份类型
  if (!staff_type || !['booth', 'gift_exchange'].includes(staff_type)) {
    ctx.status = 200;
    ctx.body = {
      code: 400,
      message: '请选择工作人员类型'
    };
    return;
  }
  
  // 展台工作人员必须选择展台
  if (staff_type === 'booth' && !booth_id) {
    ctx.status = 200;
    ctx.body = {
      code: 400,
      message: '请选择展台'
    };
    return;
  }
  
  try {
    // 查找用户
    const user = await User.findByPk(id);
    if (!user) {
      ctx.status = 200;
      ctx.body = {
        code: 404,
        message: '用户不存在'
      };
      return;
    }
    
    // 如果是展台工作人员，验证展台
    if (staff_type === 'booth') {
      const booth = await Booth.findByPk(booth_id);
      if (!booth) {
        ctx.status = 200;
        ctx.body = {
          code: 404,
          message: '展台不存在'
        };
        return;
      }
      
      if (!booth.is_checkpoint) {
        ctx.status = 200;
        ctx.body = {
          code: 400,
          message: '只有集章点才能设置工作人员'
        };
        return;
      }
    }
    
    // 根据身份类型设置用户信息
    const updateData = { 
      user_type: 'staff',
      staff_type: staff_type
    };
    
    if (staff_type === 'booth') {
      updateData.booth_id = booth_id;
    } else {
      // 礼品兑换工作人员不需要展台
      updateData.booth_id = null;
    }
    
    await user.update(updateData);
    
    ctx.body = {
      code: 200,
      message: '设置成功'
    };
  } catch (error) {
    console.error('设置失败:', error);
    ctx.status = 200;
    ctx.body = {
      code: 500,
      message: '设置失败'
    };
  }
});

// 签到记录管理
// 获取签到记录
router.get('/sign-in/logs', async (ctx) => {
  const { page = 1, pageSize = 10, task_id, user_id } = ctx.query;
  
  try {
    const offset = (parseInt(page) - 1) * parseInt(pageSize);
    
    // 构建查询条件
    const where = {
      source: 'task',
      type: 'grant'
    };
    
    if (task_id) {
      where.task_id = task_id;
    }
    
    if (user_id) {
      where.user_id = user_id;
    }
    
    // 查询签到记录
    const { count, rows } = await FutCoinLog.findAndCountAll({
      where,
      include: [
        {
          model: User,
          attributes: ['id', 'wx_nickname', 'phone']
        },
        {
          model: Task,
          attributes: ['id', 'name', 'task_type']
        }
      ],
      order: [['created_at', 'DESC']],
      limit: parseInt(pageSize),
      offset: offset
    });
    
    // 转换为签到记录格式
    const logs = rows.map((log) => {
      return {
        id: log.id,
        user_id: log.user_id,
        user_name: log.User?.wx_nickname || `用户${log.user_id}`,
        user_phone: log.User?.phone || '',
        task_id: log.task_id,
        task_name: log.Task?.name || '',
        task_type: log.Task?.task_type || '',
        amount: log.amount,
        created_at: log.created_at
      };
    });
    
    ctx.body = {
      code: 200,
      message: '获取签到记录成功',
      data: {
        logs,
        total: count
      }
    };
  } catch (error) {
    console.error('获取签到记录失败:', error);
    ctx.status = 200;
    ctx.body = {
      code: 500,
      message: '获取签到记录失败'
    };
  }
});

// VIP赠票管理
// 获取VIP用户列表
router.get('/vip/users', async (ctx) => {
  const { event_date } = ctx.query;
  
  try {
    const where = { user_type: 'vip' };
    
    const vipUsers = await User.findAll({
      where,
      attributes: ['id', 'wx_nickname', 'phone', 'id_card', 'created_at']
    });
    
    ctx.body = {
      code: 200,
      message: '获取VIP用户列表成功',
      data: { users: vipUsers }
    };
  } catch (error) {
    console.error('获取VIP用户列表失败:', error);
    ctx.status = 200;
    ctx.body = {
      code: 500,
      message: '获取VIP用户列表失败'
    };
  }
});

// 保存预留票设置
router.post('/vip/ticket/save', async (ctx) => {
  const { reservedCount, seatType, ticketType } = ctx.request.body;

  if (!reservedCount || !seatType || !ticketType) {
    ctx.status = 200;
    ctx.body = {
      code: 400,
      message: '参数不完整'
    };
    return;
  }

  try {
    let availableSeats = [];

    // 根据seatType确定筛选的座位类型
    // normal: 普通座 | media: 媒体座 | gift: 友情座 | mobile: 机动座
    // 友情座和机动座都从普通座中筛选
    const seatTypeFilter = (seatType === 'gift' || seatType === 'mobile') ? 'normal' : seatType;

    // ticket_type在未售出/预留/发CDK之前没有实际意义，只根据status判断可用座位
    if (ticketType === 'two_day') {
      // 两日票：查找4月8日和4月9日都有相同座位号的可用座位
      const seats8 = await Seat.findAll({
        where: {
          event_date: '2026-04-08',
          seat_type: seatTypeFilter,
          status: 'available'
        },
        attributes: ['seat_number', 'seat_type'],
        raw: true
      });

      const seats9 = await Seat.findAll({
        where: {
          event_date: '2026-04-09',
          seat_type: seatTypeFilter,
          status: 'available'
        },
        attributes: ['seat_number', 'seat_type'],
        raw: true
      });

      // 找出两天都有相同座位号的座位
      const seatMap = new Map();
      seats8.forEach(s => seatMap.set(s.seat_number, s.seat_type));
      const twoDaySeats = seats9.filter(s => seatMap.has(s.seat_number));

      // 获取完整的座位记录
      if (twoDaySeats.length > 0) {
        const seatNumbers = twoDaySeats.map(s => s.seat_number);
        availableSeats = await Seat.findAll({
          where: {
            event_date: '2026-04-08',
            seat_type: seatTypeFilter,
            seat_number: { [Op.in]: seatNumbers },
            status: 'available'
          }
        });
      }
    } else {
      // 单日票：根据seatType筛选可用座位
      availableSeats = await Seat.findAll({
        where: {
          seat_type: seatTypeFilter,
          status: 'available'
        }
      });
    }

    if (availableSeats.length < reservedCount) {
      ctx.status = 200;
      ctx.body = {
        code: 400,
        message: `可用座位不足，当前可用座位${availableSeats.length}个，需要${reservedCount}个`
      };
      return;
    }

    // 随机抽取指定数量的座位
    const shuffled = availableSeats.sort(() => 0.5 - Math.random());
    const selectedSeats = shuffled.slice(0, reservedCount);
    const selectedIds = selectedSeats.map(s => s.id);

    // 开启事务
    const transaction = await Seat.sequelize.transaction();

    try {
      // 将选中的座位设置为预留状态，同时更新ticket_type和seat_type
      await Seat.update(
        {
          status: 'reserved',
          ticket_type: ticketType,
          seat_type: seatType
        },
        {
          where: { id: selectedIds },
          transaction
        }
      );

      // 如果是两日票，同时更新4月9日对应座位的ticket_type和seat_type
      if (ticketType === 'two_day') {
        const seatNumbers = selectedSeats.map(s => s.seat_number);
        await Seat.update(
          {
            status: 'reserved',
            ticket_type: ticketType,
            seat_type: seatType
          },
          {
            where: {
              event_date: '2026-04-09',
              seat_number: { [Op.in]: seatNumbers }
            },
            transaction
          }
        );
      }

      await transaction.commit();

      ctx.body = {
        code: 200,
        message: `预留票设置成功，已预留${reservedCount}张票`,
        data: {
          reservedCount,
          seatType,
          ticketType,
          reservedSeats: selectedSeats.map(s => s.seat_number)
        }
      };
    } catch (error) {
      await transaction.rollback();
      throw error;
    }
  } catch (error) {
    console.error('保存预留票设置失败:', error);
    ctx.status = 200;
    ctx.body = {
      code: 500,
      message: '保存预留票设置失败'
    };
  }
});

// 引入腾讯云SDK
// const tencentcloud = require("tencentcloud-sdk-nodejs-faceid");
// const FaceidClient = tencentcloud.faceid.v20180301.Client;

// VIP赠票 - 生成CDK码
router.post('/vip/gift', async (ctx) => {
  const { ticketType, seatType } = ctx.request.body;

  // 验证参数
  // if (!name || !phone || !id_card) {
  //   ctx.status = 200;
  //   ctx.body = {
  //     code: 400,
  //     message: '姓名、手机号、身份证号不能为空'
  //   };
  //   return;
  // }

  // 手机号三要素验证
  // try {
  //   // 腾讯云API配置
  //   const clientConfig = {
  //     credential: {
  //       secretId: process.env.TENCENT_CLOUD_SECRET_ID,
  //       secretKey: process.env.TENCENT_CLOUD_SECRET_KEY,
  //     },
  //     region: "",
  //     profile: {
  //       httpProfile: {
  //         endpoint: "faceid.tencentcloudapi.com",
  //       },
  //     },
  //   };

  //   // 检查配置
  //   if (!clientConfig.credential.secretId || !clientConfig.credential.secretKey) {
  //     ctx.status = 200;
  //     ctx.body = {
  //       code: 500,
  //       message: '腾讯云API配置缺失'
  //     };
  //     return;
  //   }

  //   // 实例化客户端
  //   const client = new FaceidClient(clientConfig);

  //   // 构建请求参数
  //   const params = {
  //     "IdCard": id_card,
  //     "Name": name,
  //     "Phone": phone
  //   };

  //   // 调用API
  //   const data = await client.PhoneVerification(params);

  //   // 处理响应
  //   if (data.Result !== '0') {
  //     // 验证失败
  //     ctx.status = 200;
  //     ctx.body = {
  //       code: 400,
  //       message: data.Description || '手机号三要素验证失败'
  //     };
  //     return;
  //   }
  // } catch (error) {
  //   console.error('手机号三要素验证失败:', error);
  //   ctx.status = 200;
  //   ctx.body = {
  //     code: 500,
  //     message: '验证失败'
  //   };
  //   return;
  // }

  // 解析票种类型
  let ticketTypeVal = 'single_day';
  let eventDate = '2026-04-08';
  if (ticketType === 'single_day_04-08') {
    ticketTypeVal = 'single_day';
    eventDate = '2026-04-08';
  } else if (ticketType === 'single_day_04-09') {
    ticketTypeVal = 'single_day';
    eventDate = '2026-04-09';
  } else if (ticketType === 'two_day') {
    ticketTypeVal = 'two_day';
    eventDate = '2026-04-08,2026-04-09'; // 两日票默认使用第一天的日期
  }

  // 生成CDK码
  const generateCdkCode = (length = 12) => {
    const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZabcdefghjkmnpqrstuvwxyz23456789';
    let code = 'VIP';
    for (let i = 0; i < length; i++) {
      code += chars.charAt(Math.floor(Math.random() * chars.length));
    }
    return code;
  };

  try {
    // 开启事务
    const transaction = await Ticket.sequelize.transaction();

    try {
      // 查找可用座位并绑定（支持available和reserved状态，预留给友情票/机动票）
      const availableStatuses = ['available', 'reserved'];
      let seat;
      if (ticketTypeVal === 'two_day') {
        // 两日票：4月8日和4月9日都需要有可用座位
        const seats8 = await Seat.findAll({
          where: {
            event_date: '2026-04-08',
            seat_type: seatType,
            status: availableStatuses
          },
          attributes: ['seat_number'],
          raw: true
        });

        const seats9 = await Seat.findAll({
          where: {
            event_date: '2026-04-09',
            seat_type: seatType,
            status: availableStatuses
          },
          attributes: ['seat_number'],
          raw: true
        });

        // 找两日都有相同座位号的座位，按座位号排序
        const seatNumbers8 = seats8.map(s => s.seat_number).sort();
        const seatNumbers9 = seats9.map(s => s.seat_number).sort();
        const commonSeats = seatNumbers8.filter(n => seatNumbers9.includes(n));

        if (commonSeats.length === 0) {
          await transaction.rollback();
          ctx.status = 200;
          ctx.body = {
            code: 400,
            message: '抱歉，当前无可用座位'
          };
          return;
        }

        // 按顺序选择第一个座位
        const firstSeat = commonSeats[0];
        seat = await Seat.findOne({
          where: {
            event_date: '2026-04-08',
            seat_type: seatType,
            seat_number: firstSeat,
            status: availableStatuses
          }
        });
      } else {
        // 单日票，按座位号升序获取第一个（支持available和reserved状态）
        seat = await Seat.findOne({
          where: {
            event_date: eventDate,
            seat_type: seatType,
            status: availableStatuses
          },
          order: [['seat_number', 'ASC']]
        });
      }

      if (!seat) {
        await transaction.rollback();
        ctx.status = 200;
        ctx.body = {
          code: 400,
          message: '抱歉，当前无可用座位'
        };
        return;
      }

      // 更新座位状态为已赠票(CDK已生成)
      await seat.update({
        status: 'gift',
        ticket_type: ticketTypeVal
      }, { transaction });

      // 如果是两日票，同时更新4月9日的座位
      if (ticketTypeVal === 'two_day') {
        await Seat.update(
          {
            status: 'gift',
            ticket_type: ticketTypeVal
          },
          {
            where: {
              event_date: '2026-04-09',
              seat_type: seatType,
              seat_number: seat.seat_number
            },
            transaction
          }
        );
      }

      // 生成唯一的CDK码
      let cdkCode;
      let existingCdk;
      do {
        cdkCode = generateCdkCode(12);
        existingCdk = await Cdk.findOne({ where: { cdk_code: cdkCode }, transaction });
      } while (existingCdk);

      // 查找对应的票种ID
      let ticketId = null;
      if (ticketTypeVal === 'single_day') {
        const dateStr = eventDate === '2026-04-08' ? '2026年4月8日' : '2026年4月9日';
        const ticket = await Ticket.findOne({
          where: { dateRange: dateStr },
          transaction
        });
        ticketId = ticket ? ticket.id : null;
      } else if (ticketTypeVal === 'two_day') {
        const ticket = await Ticket.findOne({
          where: { dateRange: '2026年4月8日-4月9日' },
          transaction
        });
        ticketId = ticket ? ticket.id : null;
      }

      // 创建VIP票CDK，绑定座位信息
      await Cdk.create({
        cdk_code: cdkCode,
        cdk_type: 'vip_ticket',
        fut_amount: 180, // 赠送180个FUT币
        ticket_id: ticketId,
        seat_type: seatType,
        ticket_type: ticketTypeVal,
        event_date: eventDate,
        seat_number: seat.seat_number, // 绑定座位号
        // name: name, // 存储赠票人姓名
        // phone: phone, // 存储赠票人手机号
        // id_card: id_card, // 存储赠票人身份证号
        status: 'unused'
      }, { transaction });

    const seatTypeText = { media: '媒体票', gift: '友情票', mobile: '机动票' };
    const ticketTypeText = { single_day: '单日票', two_day: '两日票' };

    // 提交事务
    await transaction.commit();

      ctx.body = {
        code: 200,
        message: 'VIP赠票CDK生成成功',
        data: {
          // name,
          // phone,
          // id_card,
          cdk_code: cdkCode,
          seat_number: seat.seat_number,
          seat_type: seatTypeText[seatType],
          ticket_type: ticketTypeText[ticketTypeVal],
          event_date: ticketTypeVal === 'two_day' ? '2026-04-08, 2026-04-09' : eventDate
        }
      };
    } catch (error) {
      // 回滚事务
      await transaction.rollback();
      throw error;
    }
  } catch (error) {
    console.error('VIP赠票失败:', error);
    ctx.status = 200;
    ctx.body = {
      code: 500,
      message: 'VIP赠票失败'
    };
  }
});

// 获取VIP赠票列表（已生成CDK的座位信息）
router.get('/vip/tickets', async (ctx) => {
  const { event_date } = ctx.query;

  try {
    // 首先查询所有vip_ticket类型的CDK
    const cdkWhere = {
      cdk_type: 'vip_ticket'
    };
    
    // 如果指定了日期，对于两日票，只需要查询ticket_type: 'two_day'，不需要限制日期
    if (event_date) {
      cdkWhere[Op.or] = [
        { event_date: event_date },
        { ticket_type: 'two_day' }
      ];
    }

    const cdks = await Cdk.findAll({
      where: cdkWhere,
      raw: true
    });

    if (cdks.length === 0) {
      ctx.body = {
        code: 200,
        message: '获取VIP赠票列表成功',
        data: { tickets: [] }
      };
      return;
    }

    // 构建CDK映射，使用座位号+座位类型作为key
    const cdkMap = {};
    cdks.forEach(cdk => {
      const key = `${cdk.seat_number}_${cdk.seat_type}`;
      cdkMap[key] = cdk;
    });

    // 从Seat表获取对应座位，并确保每个座位号+座位类型组合只返回一条记录
    const seats = await Seat.findAll({
      where: {
        status: ['gift', 'sold', 'checked']
      },
      order: [[ 'id', 'ASC' ]]
    });

    // 构建座位映射，确保每个座位号+座位类型组合只保留一条记录
    const seatMap = {};
    seats.forEach(seat => {
      const key = `${seat.seat_number}_${seat.seat_type}`;
      if (!seatMap[key]) {
        seatMap[key] = seat;
      }
    });

    // 只保留有CDK的座位
    const validSeats = Object.values(seatMap).filter(seat => {
      const key = `${seat.seat_number}_${seat.seat_type}`;
      return cdkMap[key] !== undefined;
    });

    // 整理数据
    const tickets = validSeats.map(seat => {
      const key = `${seat.seat_number}_${seat.seat_type}`;
      const cdk = cdkMap[key]; // 这里一定有值

      // 日期显示：两日票显示"两日票"，单日票显示具体日期
      let displayDate = '-';
      if (seat.ticket_type === 'two_day') {
        displayDate = '两日票';
      } else if (seat.event_date) {
        const date = new Date(seat.event_date);
        const month = date.getMonth() + 1;
        const day = date.getDate();
        displayDate = `${month}月${day}日`;
      }

      return {
        id: seat.id,
        cdk_code: cdk.cdk_code,
        seat_number: seat.seat_number,
        seat_type: seat.seat_type,
        ticket_type: seat.ticket_type,
        event_date: displayDate,
        name: cdk.name || '',
        phone: cdk.phone || '',
        status: cdk.status === 'unused' ? 'unredeemed' : 'redeemed',
        exchanged_at: cdk.exchanged_at,
        fut_amount: cdk.fut_amount || 0,
        created_at: cdk.created_at || seat.created_at
      };
    });

    ctx.body = {
      code: 200,
      message: '获取VIP赠票列表成功',
      data: { tickets }
    };
  } catch (error) {
    console.error('获取VIP赠票列表失败:', error);
    ctx.status = 200;
    ctx.body = {
      code: 500,
      message: '获取VIP赠票列表失败'
    };
  }
});

// 获取座位库存统计
router.get('/vip/seat/stats', async (ctx) => {
  const { event_date } = ctx.query;
  
  const seatWhere = {};
  if (event_date) {
    seatWhere[Op.or] = [
      { event_date: event_date },
      { 
        ticket_type: 'two_day',
        [Op.or]: [
          { event_date: '2026-04-08' },
          { event_date: '2026-04-09' }
        ]
      }
    ];
  }
  
  // Order表没有event_date字段，日期信息存储在ticket_info JSON中
  // 创建日期查询条件
  const getDateCondition = () => {
    if (!event_date) return {};
    return {
      [Op.or]: [
        Sequelize.literal(
          `json_unquote(json_extract(\`ticket_info\`, '$.event_date')) = '${event_date}'`
        ),
        Sequelize.literal(
          `json_unquote(json_extract(\`ticket_info\`, '$.ticket_type')) = 'two_day'`
        )
      ]
    };
  };
  
  try {
    // 统计单日票
    const singleDayStats = await Seat.findAll({
      where: { ...seatWhere, ticket_type: 'single_day' },
      attributes: [
        'seat_type',
        'status',
        [Sequelize.fn('COUNT', Sequelize.col('id')), 'count']
      ],
      group: ['seat_type', 'status'],
      raw: true
    });
    
    // 统计两日票（两日票在两个日期都有效）
    const twoDayStats = await Seat.findAll({
      where: { ...seatWhere, ticket_type: 'two_day' },
      attributes: [
        'seat_type',
        'status',
        [Sequelize.fn('COUNT', Sequelize.col('id')), 'count']
      ],
      group: ['seat_type', 'status'],
      raw: true
    });

    // 整理统计数据（单日票+两日票）
    const result = {
      normal: { available: 0, reserved: 0, sold: 0, gift: 0, checked: 0 },
      media: { available: 0, reserved: 0, sold: 0, gift: 0, checked: 0 },
      mobile: { available: 0, reserved: 0, sold: 0, gift: 0, checked: 0 },
      gift: { available: 0, reserved: 0, sold: 0, gift: 0, checked: 0 }
    };
    
    // 合并单日票统计
    singleDayStats.forEach(item => {
      const seatType = item.seat_type;
      const status = item.status;
      const count = parseInt(item.count);
      if (result[seatType]) {
        result[seatType][status] = (result[seatType][status] || 0) + count;
      }
    });
    
    // 合并两日票统计
    twoDayStats.forEach(item => {
      const seatType = item.seat_type;
      const status = item.status;
      const count = parseInt(item.count);
      if (result[seatType]) {
        result[seatType][status] = (result[seatType][status] || 0) + count;
      }
    });

    // 获取赠票已兑换数量（单日票+两日票）
    // 已兑换：状态为used或paid（已使用）的订单
    // 赠票（gift座位类型）
    const giftRedeemedSingleDay = await Order.count({
      where: {
        ...getDateCondition(),
        ticket_info: { seat_type: 'gift', ticket_type: 'single_day' },
        status: { [Op.in]: ['used', 'paid'] }
      }
    });
    
    const giftRedeemedTwoDay = await Order.count({
      where: {
        ...getDateCondition(),
        ticket_info: { seat_type: 'gift', ticket_type: 'two_day' },
        status: { [Op.in]: ['used', 'paid'] }
      }
    });

    // 获取机动票已兑换数量
    const mobileRedeemedSingleDay = await Order.count({
      where: {
        ...getDateCondition(),
        ticket_info: { seat_type: 'mobile', ticket_type: 'single_day' },
        status: { [Op.in]: ['used', 'paid'] }
      }
    });
    
    const mobileRedeemedTwoDay = await Order.count({
      where: {
        ...getDateCondition(),
        ticket_info: { seat_type: 'mobile', ticket_type: 'two_day' },
        status: { [Op.in]: ['used', 'paid'] }
      }
    });

    // 获取媒体票已兑换数量
    const mediaRedeemedSingleDay = await Order.count({
      where: {
        ...getDateCondition(),
        ticket_info: { seat_type: 'media', ticket_type: 'single_day' },
        status: { [Op.in]: ['used', 'paid'] }
      }
    });
    
    const mediaRedeemedTwoDay = await Order.count({
      where: {
        ...getDateCondition(),
        ticket_info: { seat_type: 'media', ticket_type: 'two_day' },
        status: { [Op.in]: ['used', 'paid'] }
      }
    });

    // 添加已兑换数量
    result.gift.redeemed = giftRedeemedSingleDay + giftRedeemedTwoDay;
    result.mobile.redeemed = (mobileRedeemedSingleDay || 0) + (mobileRedeemedTwoDay || 0);
    result.media.redeemed = mediaRedeemedSingleDay + mediaRedeemedTwoDay;

    // 友情票库存 = 可用 + 预留（预留的票也属于库存）
    result.gift.available = (result.gift.available || 0) + (result.gift.reserved || 0);
    result.gift.reserved = 0;

    // 机动票库存 = 可用 + 预留（预留的票也属于库存）
    result.mobile.available = (result.mobile.available || 0) + (result.mobile.reserved || 0);
    result.mobile.reserved = 0;

    // 已生成CDK数量 = 座位状态为gift+sold+checked的数量
    // 已兑换数量 = 座位状态为sold+checked的数量
    // 从Seat表统计各座位类型的gift/sold/checked状态数量
    const statusStats = await Seat.findAll({
      where: seatWhere,
      attributes: [
        'seat_type',
        'status',
        [Sequelize.fn('COUNT', Sequelize.col('id')), 'count']
      ],
      group: ['seat_type', 'status'],
      raw: true
    });

    // 统计各座位类型的已生成CDK和已兑换数量
    statusStats.forEach(item => {
      const seatType = item.seat_type;
      const status = item.status;
      const count = parseInt(item.count);

      if (result[seatType]) {
        // 已生成CDK = gift + sold + checked
        if (['gift', 'sold', 'checked'].includes(status)) {
          result[seatType].generated = (result[seatType].generated || 0) + count;
        }
        // 已兑换 = sold + checked
        if (['sold', 'checked'].includes(status)) {
          result[seatType].redeemed = (result[seatType].redeemed || 0) + count;
        }
      }
    });

    ctx.body = {
      code: 200,
      message: '获取座位库存统计成功',
      data: {
        stats: result
      }
    };
  } catch (error) {
    console.error('获取座位库存统计失败:', error);
    ctx.status = 200;
    ctx.body = {
      code: 500,
      message: '获取座位库存统计失败'
    };
  }
});

// 发FUT币功能
// 发送FUT币
router.post('/send-fut-coin', async (ctx) => {
  const { phone, amount, reason } = ctx.request.body;
  
  if (!phone || !amount || !reason) {
    ctx.status = 200;
    ctx.body = {
      code: 400,
      message: '手机号、FUT币数量和补发原因不能为空'
    };
    return;
  }
  
  try {
    // 查找用户
    const user = await User.findOne({ where: { phone } });
    if (!user) {
      ctx.status = 200;
      ctx.body = {
        code: 404,
        message: '用户不存在'
      };
      return;
    }
    
    // 开启事务
    const transaction = await User.sequelize.transaction();
    
    try {
      // 更新用户FUT币
      await user.update({
        fut_coin: user.fut_coin + amount
      }, { transaction });
      
      // 记录FUT币日志
      await FutCoinLog.create({
        user_id: user.id,
        type: 'grant',
        amount: amount,
        source: 'system',
        description: `手动补发：${reason}`
      }, { transaction });
      
      // 提交事务
      await transaction.commit();
      
      ctx.body = {
        code: 200,
        message: '发送FUT币成功',
        data: {
          user_id: user.id,
          phone: user.phone,
          amount: amount,
          reason: reason
        }
      };
    } catch (error) {
      // 回滚事务
      await transaction.rollback();
      throw error;
    }
  } catch (error) {
    console.error('发送FUT币失败:', error);
    ctx.status = 200;
    ctx.body = {
      code: 500,
      message: '发送FUT币失败'
    };
  }
});

// 获取FUT币补发记录
router.get('/fut-coin-records', async (ctx) => {
  const { page = 1, pageSize = 10 } = ctx.query;
  
  try {
    const offset = (parseInt(page) - 1) * parseInt(pageSize);
    
    // 查询FUT币日志，只获取管理员手动补发的记录
    const { count, rows } = await FutCoinLog.findAndCountAll({
      where: {
        type: 'grant',
        source: 'system',
        description: {
          [Op.like]: '%手动补发：%'
        }
      },
      include: [
        {
          model: User,
          attributes: ['id', 'wx_nickname', 'phone']
        }
      ],
      order: [['created_at', 'DESC']],
      limit: parseInt(pageSize),
      offset: offset
    });
    
    // 转换为记录格式
    const records = rows.map((log) => {
      return {
        id: log.id,
        phone: log.User?.phone || '',
        amount: log.amount,
        reason: log.description.replace('系统补发：', ''),
        operator: 'admin',
        createdAt: log.created_at.toISOString().slice(0, 19).replace('T', ' ')
      };
    });
    
    ctx.body = {
      code: 200,
      message: '获取补发记录成功',
      data: {
        records,
        total: count
      }
    };
  } catch (error) {
    console.error('获取补发记录失败:', error);
    ctx.status = 200;
    ctx.body = {
      code: 500,
      message: '获取补发记录失败'
    };
  }
});

// 短信记录管理
// 获取短信记录列表
router.get('/sms/logs', async (ctx) => {
  const { page = 1, pageSize = 10, phone, start_date, end_date } = ctx.query;
  
  try {
    const offset = (parseInt(page) - 1) * parseInt(pageSize);
    
    // 构建查询条件
    const where = {};
    
    if (phone) {
      where.phone = { [Op.like]: `%${phone}%` };
    }
    
    if (start_date) {
      const startDate = dayjs(start_date).startOf('day').toDate();
      where.created_at = {
        ...where.created_at,
        [Op.gte]: startDate
      };
    }
    
    if (end_date) {
      const endDate = dayjs(end_date).endOf('day').toDate();
      where.created_at = {
        ...where.created_at,
        [Op.lte]: endDate
      };
    }
    
    // 查询短信记录
    const { count, rows } = await SmsLog.findAndCountAll({
      where,
      include: [
        {
          model: User,
          attributes: ['id', 'wx_nickname', 'phone', 'real_name']
        }
      ],
      order: [['created_at', 'DESC']],
      limit: parseInt(pageSize),
      offset: offset
    });
    
    // 转换为记录格式
    const logs = rows.map((log) => {
      return {
        id: log.id,
        user_id: log.user_id,
        user_name: log.User?.wx_nickname || `用户${log.user_id}` || '',
        real_name: log.User?.real_name || '',
        phone: log.phone,
        content: log.content,
        status: log.status,
        error_message: log.error_message || '',
        created_at: log.created_at.toISOString().slice(0, 19).replace('T', ' ')
      };
    });
    
    ctx.body = {
      code: 200,
      message: '获取短信记录成功',
      data: {
        logs,
        total: count
      }
    };
  } catch (error) {
    console.error('获取短信记录失败:', error);
    ctx.status = 200;
    ctx.body = {
      code: 500,
      message: '获取短信记录失败'
    };
  }
});

module.exports = router.routes();