const Router = require('@koa/router');
const { User, Booth, FutCoinLog, BoothTask, StampRule, GiftExchangeRecord, sequelize } = require('../models');
const { Op, Sequelize } = require('sequelize');
const dayjs = require('dayjs');

const router = new Router();

// 工作人员相关接口
// 获取工作人员信息（包含身份类型）
router.get('/staff-info', async (ctx) => {
  const { user_id } = ctx.state.user;
  
  try {
    const user = await User.findByPk(user_id);
    if (!user) {
      ctx.status = 200;
      ctx.body = {
        code: 404,
        message: '用户不存在'
      };
      return;
    }
    
    const data = {
      id: user.id,
      wx_nickname: user.wx_nickname,
      staff_type: user.staff_type || 'booth'
    };
    
    // 如果是展台工作人员，获取展台信息
    if (user.staff_type !== 'gift_exchange' && user.booth_id) {
      const booth = await Booth.findByPk(user.booth_id);
      if (booth) {
        data.booth = {
          id: booth.id,
          name: booth.name,
          code: booth.code
        };
      }
    }
    
    ctx.body = {
      code: 200,
      message: '获取工作人员信息成功',
      data
    };
  } catch (error) {
    console.error('获取工作人员信息失败:', error);
    ctx.status = 200;
    ctx.body = {
      code: 500,
      message: '获取工作人员信息失败'
    };
  }
});

// 获取工作人员所属展台信息（兼容旧版）
router.get('/booth-info', async (ctx) => {
  const { user_id } = ctx.state.user;
  
  try {
    const user = await User.findByPk(user_id);
    console.log('获取工作人员信息', user)
    if (!user) {
      ctx.status = 200;
      ctx.body = {
        code: 404,
        message: '用户不存在'
      };
      return;
    }
    
    // 礼品兑换工作人员没有展台信息
    if (user.staff_type === 'gift_exchange' || !user.booth_id) {
      ctx.body = {
        code: 400,
        message: '没有查到展台信息',
        data: null
      };
      return;
    }
    
    // 单独获取展台信息
    const booth = await Booth.findByPk(user.booth_id);
    console.log('获取工作人员所属展台信息', booth)
    if (!booth) {
      ctx.body = {
        code: 400,
        message: '没有查到展台信息',
        data: null
      };
      return;
    }
    
    ctx.body = {
      code: 200,
      message: '获取展台信息成功',
      data: {
        id: booth.id,
        name: booth.name,
        code: booth.code
      }
    };
  } catch (error) {
    console.error('获取展台信息失败:', error);
    ctx.status = 200;
    ctx.body = {
      code: 500,
      message: '获取展台信息失败'
    };
  }
});

// 获取展台FUT币交易记录
router.get('/booth-transactions', async (ctx) => {
  const { user_id } = ctx.state.user;
  
  try {
    const user = await User.findByPk(user_id);
    console.log('交易记录获取工作人员信息', user)
    if (!user || !user.booth_id) {
      ctx.body = {
        code: 400,
        message: '没有查到用户信息或者用户没有展台信息'
      };
      return;
    }
    
    const transactions = await FutCoinLog.findAll({
      where: { booth_id: user.booth_id },
      include: [
        { model: User, attributes: ['wx_nickname'] },
        { model: Booth, attributes: ['name'] }
      ],
      order: [['created_at', 'DESC']],
      limit: 20
    });
    console.log('交易记录获取交易记录', transactions)
    
    const formattedTransactions = transactions.map(transaction => ({
      id: transaction.id,
      user_name: transaction.User?.wx_nickname || '未知用户',
      booth_name: transaction.Booth?.name || '未知展台',
      amount: transaction.amount,
      type: transaction.type,
      description: transaction.description,
      created_at: transaction.created_at
    }));
    
    ctx.body = {
      code: 200,
      message: '获取交易记录成功',
      data: {
        transactions: formattedTransactions
      }
    };
  } catch (error) {
    console.error('获取交易记录失败:', error);
    ctx.status = 200;
    ctx.body = {
      code: 500,
      message: '获取交易记录失败'
    };
  }
});

// 获取展台FUT币交易统计
router.get('/booth-stats', async (ctx) => {
  const { user_id } = ctx.state.user;
  
  try {
    const user = await User.findByPk(user_id);
    console.log('交易统计获取工作人员信息', user)
    if (!user || !user.booth_id) {
      ctx.body = {
        code: 400,
        message: '没有查到用户信息或者用户没有展台信息'
      };
      return;
    }
    
    // 获取今天的开始和结束时间
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    const tomorrow = new Date(today);
    tomorrow.setDate(tomorrow.getDate() + 1);
    
    // 计算今日收入（对工作人员来说，用户消费是收入）
    const incomeResult = await FutCoinLog.findOne({
      attributes: [[Sequelize.fn('SUM', Sequelize.col('amount')), 'total']],
      where: {
        booth_id: user.booth_id,
        type: 'consume',
        created_at: {
          [Op.gte]: today,
          [Op.lt]: tomorrow
        }
      }
    });
    
    // 计算今日支出（对工作人员来说，用户获得是支出）
    const expenseResult = await FutCoinLog.findOne({
      attributes: [[Sequelize.fn('SUM', Sequelize.col('amount')), 'total']],
      where: {
        booth_id: user.booth_id,
        type: 'grant',
        created_at: {
          [Op.gte]: today,
          [Op.lt]: tomorrow
        }
      }
    });
    
    // 计算总交易笔数
    const totalTransactions = await FutCoinLog.count({
      where: {
        booth_id: user.booth_id,
        created_at: {
          [Op.gte]: today,
          [Op.lt]: tomorrow
        }
      }
    });
    
    ctx.body = {
      code: 200,
      message: '获取交易统计成功',
      data: {
        today_income: parseInt(incomeResult?.get('total') || 0),
        today_expense: parseInt(expenseResult?.get('total') || 0),
        total_transactions: totalTransactions
      }
    };
  } catch (error) {
    console.error('获取交易统计失败:', error);
    ctx.status = 200;
    ctx.body = {
      code: 500,
      message: '获取交易统计失败'
    };
  }
});

// 收币接口（从用户扣除FUT币）
router.post('/receive-coin', async (ctx) => {
  const { user_id, amount, task_id, task_name } = ctx.request.body;
  const staff_id = ctx.state.user.user_id;
  
  try {
    // 验证参数
    if (!user_id || !amount || amount <= 0) {
      ctx.status = 200;
      ctx.body = {
        code: 400,
        message: '参数错误'
      };
      return;
    }
    
    // 收币不能使用奖励任务码，需要根据task_id查询任务类型
    if (task_id) {
      const task = await BoothTask.findByPk(task_id);
      if (task && task.coin_type !== 'consume') {
        ctx.status = 200;
        ctx.body = {
          code: 400,
          message: '这不是正确的消费码'
        };
        return;
      }
    }
    
    // 获取工作人员信息
    const staff = await User.findByPk(staff_id);
    if (!staff || !staff.booth_id) {
      ctx.status = 200;
      ctx.body = {
        code: 400,
        message: '工作人员未绑定展台'
      };
      return;
    }
    
    // 检查任务所属展台权限
    if (task_id) {
      const task = await BoothTask.findByPk(task_id);
      if (task) {
        if (task.booth_id !== staff.booth_id) {
          ctx.status = 200;
          ctx.body = {
            code: 403,
            message: '无权限操作该任务'
          };
          return;
        }
      }
    }
    
    // 获取目标用户信息
    const user = await User.findByPk(user_id);
    if (!user) {
      ctx.status = 200;
      ctx.body = {
        code: 404,
        message: '用户不存在'
      };
      return;
    }
    
    // 检查被收币用户是否是工作人员
    if (user.user_type === 'staff') {
      ctx.status = 200;
      ctx.body = {
        code: 400,
        message: '工作人员不能参与FUT币消费'
      };
      return;
    }
    
    // 检查用户余额
    if (user.fut_coin < amount) {
      ctx.status = 200;
      ctx.body = {
        code: 400,
        message: '用户FUT币余额不足'
      };
      return;
    }
    
    // 开启事务
    const transaction = await sequelize.transaction();
    
    try {
      // 扣除用户FUT币
      await user.update({ fut_coin: (user.fut_coin || 0) - amount }, { transaction });
      
      // 生成交易描述
      let description = `${staff.wx_nickname || '未知'} 收币`;
      if (task_name) {
        description = task_name;
      }
      
      // 记录交易日志
      const futCoinLog = await FutCoinLog.create({
        user_id: user_id,
        booth_id: staff.booth_id,
        booth_task_id: task_id || null,
        amount: amount,
        type: 'consume',
        source: 'booth',
        description: description,
        created_at: new Date()
      }, { transaction });
      
      // 提交事务
      await transaction.commit();
      console.log('收币成功', futCoinLog)
      
      // 检查用户是否完成5个集章任务并发放奖励
      if (task_id) {
        // 异步检查，不影响主流程
        setTimeout(async () => {
          try {
            // 获取当前任务所属的展台信息
            const task = await BoothTask.findByPk(task_id);
            if (task) {
              // 获取展台信息，判断是否为集章点
              const booth = await Booth.findByPk(task.booth_id);
              if (booth && (booth.is_checkpoint === true || booth.is_checkpoint === 1)) {
                // 只有当展台是集章点时，才统计集章任务数量
                // 获取用户完成的不同集章点的任务数量（包括发币和收币）
                const completedCheckpointTasks = await FutCoinLog.findAll({
                  attributes: ['booth_id'],
                  where: {
                    user_id: user_id,
                    source: 'booth'
                  },
                  include: [
                    {
                      model: BoothTask,
                      as: 'task',
                      include: [
                        {
                          model: Booth,
                          as: 'booth',
                          where: { is_checkpoint: true }
                        }
                      ]
                    }
                  ],
                  group: ['booth_id']
                });
                
                // 如果完成了5个或更多集章点的任务
                if (completedCheckpointTasks.length >= 5) {
                  // 检查是否已经发放过奖励
                  const rewardLog = await FutCoinLog.findOne({
                    where: {
                      user_id: user_id,
                      source: 'system',
                      type: 'grant',
                      description: '集章任务奖励'
                    }
                  });
                  
                  if (!rewardLog) {
                    // 从数据库获取集章任务的奖励金额
                    const stampTask = await Task.findOne({
                      where: {
                        [Op.or]: [
                          { name: '集章任务' },
                          { task_type: 'checkpoint' }
                        ]
                      }
                    });
                    const rewardAmount = stampTask ? stampTask.reward_amount : 10; // 默认10作为备用
                    
                    // 发放奖励
                    await user.update({ fut_coin: (user.fut_coin || 0) + rewardAmount });
                    
                    // 记录奖励日志
                    await FutCoinLog.create({
                      user_id: user_id,
                      amount: rewardAmount,
                      type: 'grant',
                      source: 'system',
                      description: '集章任务奖励',
                      created_at: new Date()
                    });
                    
                    console.log('集章任务奖励发放成功，用户:', user_id, '奖励金额:', rewardAmount);
                  }
                }
              }
            }
          } catch (error) {
            console.error('检查集章任务奖励失败:', error);
          }
        }, 0);
      }
      
      ctx.body = {
        code: 200,
        message: '收币成功',
        data: {
          transaction_id: futCoinLog.id,
          user_id: user.id,
          user_name: user.wx_nickname || '未知用户',
          amount: amount,
          created_at: futCoinLog.created_at
        }
      };
    } catch (error) {
      // 回滚事务
      await transaction.rollback();
      throw error;
    }
  } catch (error) {
    console.error('收币失败:', error);
    ctx.status = 200;
    ctx.body = {
      code: 500,
      message: '收币失败'
    };
  }
});

// 发币接口（向用户发放FUT币）
router.post('/send-coin', async (ctx) => {
  const { user_id, amount, task_id, task_name } = ctx.request.body;
  const staff_id = ctx.state.user.user_id;
  
  try {
    // 验证参数
    if (!user_id || !amount || amount <= 0) {
      ctx.status = 200;
      ctx.body = {
        code: 400,
        message: '参数错误'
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
    
    // 获取工作人员信息
    const staff = await User.findByPk(staff_id);
    if (!staff || !staff.booth_id) {
      ctx.status = 200;
      ctx.body = {
        code: 400,
        message: '工作人员未绑定展台'
      };
      return;
    }
    
    // 检查展台今日发币总额
    // const today = new Date();
    // today.setHours(0, 0, 0, 0);
    // const tomorrow = new Date(today);
    // tomorrow.setDate(tomorrow.getDate() + 1);
    
    // const todayGrantLogs = await FutCoinLog.findAll({
    //   where: {
    //     booth_id: staff.booth_id,
    //     type: 'grant',
    //     source: 'booth',
    //     created_at: {
    //       [Op.gte]: today,
    //       [Op.lt]: tomorrow
    //     }
    //   }
    // });
    
    // const todayGrantAmount = todayGrantLogs.reduce((sum, log) => sum + log.amount, 0);
    // if (todayGrantAmount + amount > 1000) {
    //   ctx.status = 200;
    //   ctx.body = {
    //     code: 400,
    //     message: '展台今日发币已达上限'
    //   };
    //   return;
    // }
    
    // 检查任务是否为奖励任务（发币只能使用奖励任务码）
    if (task_id) {
      const task = await BoothTask.findByPk(task_id);
      if (task) {
        if (task.booth_id !== staff.booth_id) {
          ctx.status = 200;
          ctx.body = {
            code: 403,
            message: '无权限操作该任务'
          };
          return;
        }
        if (task.coin_type !== 'reward') {
          ctx.status = 200;
          ctx.body = {
            code: 400,
            message: '这不是正确的奖励码'
          };
          return;
        }
      }
    }
    
    // 获取目标用户信息
    const user = await User.findByPk(user_id);
    if (!user) {
      ctx.status = 200;
      ctx.body = {
        code: 404,
        message: '用户不存在'
      };
      return;
    }
    
    // 开启事务
    const transaction = await sequelize.transaction();
    
    try {
      // 增加用户FUT币
      await user.update({ fut_coin: (user.fut_coin || 0) + amount }, { transaction });
      
      // 生成交易描述
      let description = `${staff.wx_nickname || '未知'} 发币`;
      if (task_name) {
        description = task_name;
      }
      
      // 记录交易日志
      const futCoinLog = await FutCoinLog.create({
        user_id: user_id,
        booth_id: staff.booth_id,
        booth_task_id: task_id || null,
        amount: amount,
        type: 'grant',
        source: 'booth',
        description: description,
        created_at: new Date()
      }, { transaction });
      
      
      // 提交事务
      await transaction.commit();
      console.log('发币成功', futCoinLog)
      
      // 检查用户是否完成5个集章任务并发放奖励
      if (task_id) {
        // 异步检查，不影响主流程
        setTimeout(async () => {
          try {
            // 获取当前任务所属的展台信息
            const task = await BoothTask.findByPk(task_id);
            if (task) {
              // 获取展台信息，判断是否为集章点
              const booth = await Booth.findByPk(task.booth_id);
              if (booth && booth.is_checkpoint) {
                // 只有当展台是集章点时，才统计集章任务数量
                // 获取用户完成的不同集章点的任务数量（包括发币和收币）
                const completedCheckpointTasks = await FutCoinLog.findAll({
                  attributes: ['booth_id'],
                  where: {
                    user_id: user_id,
                    source: 'booth'
                  },
                  include: [
                    {
                      model: BoothTask,
                      as: 'task',
                      include: [
                        {
                          model: Booth,
                          as: 'booth',
                          where: { is_checkpoint: true }
                        }
                      ]
                    }
                  ],
                  group: ['booth_id']
                });
                
                // 如果完成了5个或更多集章点的任务
                if (completedCheckpointTasks.length >= 5) {
                  // 检查是否已经发放过奖励
                  const rewardLog = await FutCoinLog.findOne({
                    where: {
                      user_id: user_id,
                      source: 'system',
                      type: 'grant',
                      description: '集章任务奖励'
                    }
                  });
                  
                  if (!rewardLog) {
                    // 从数据库获取集章任务的奖励金额
                    const stampTask = await Task.findOne({
                      where: {
                        [Op.or]: [
                          { name: '集章任务' },
                          { task_type: 'checkpoint' }
                        ]
                      }
                    });
                    const rewardAmount = stampTask ? stampTask.reward_amount : 10; // 默认10作为备用
                    
                    // 发放奖励
                    await user.update({ fut_coin: (user.fut_coin || 0) + rewardAmount });
                    
                    // 记录奖励日志
                    await FutCoinLog.create({
                      user_id: user_id,
                      amount: rewardAmount,
                      type: 'grant',
                      source: 'system',
                      description: '集章任务奖励',
                      created_at: new Date()
                    });
                    
                    console.log('集章任务奖励发放成功，用户:', user_id, '奖励金额:', rewardAmount);
                  }
                }
              }
            }
          } catch (error) {
            console.error('检查集章任务奖励失败:', error);
          }
        }, 0);
      }
      
      ctx.body = {
        code: 200,
        message: '发币成功',
        data: {
          transaction_id: futCoinLog.id,
          user_id: user.id,
          user_name: user.wx_nickname || '未知用户',
          amount: amount,
          created_at: futCoinLog.created_at,
          description: futCoinLog.description || '工作人员发币'
        }
      };
    } catch (error) {
      // 回滚事务
      await transaction.rollback();
      throw error;
    }
  } catch (error) {
    console.error('发币失败:', error);
    ctx.status = 200;
    ctx.body = {
      code: 500,
      message: '发币失败'
    };
  }
});

// 礼品兑换工作人员接口
// 获取礼品兑换核销统计
router.get('/gift-stats', async (ctx) => {
  const { user_id } = ctx.state.user;
  
  try {
    const user = await User.findByPk(user_id);
    if (!user || user.staff_type !== 'gift_exchange') {
      ctx.status = 200;
      ctx.body = {
        code: 403,
        message: '无权限访问'
      };
      return;
    }
    
    // 获取今天的开始和结束时间
    const today = dayjs().startOf('day');
    const tomorrow = today.add(1, 'day');
    
    // 今日核销数量
    const todayVerified = await GiftExchangeRecord.count({
      where: {
        status: 'verified',
        verified_by: user_id,
        verified_at: {
          [Op.gte]: today.toDate(),
          [Op.lt]: tomorrow.toDate()
        }
      }
    });
    
    // 今日核销FUT币
    const todayExpenseResult = await GiftExchangeRecord.findAll({
      attributes: [
        [sequelize.fn('SUM', sequelize.col('price')), 'total']
      ],
      where: {
        status: 'verified',
        verified_by: user_id,
        verified_at: {
          [Op.gte]: today.toDate(),
          [Op.lt]: tomorrow.toDate()
        }
      },
      raw: true
    });
    const today_expense = todayExpenseResult[0]?.total || 0;
    
    // 总核销数量
    const totalVerified = await GiftExchangeRecord.count({
      where: {
        status: 'verified',
        verified_by: user_id
      }
    });
    
    ctx.body = {
      code: 200,
      message: '获取统计成功',
      data: {
        today_expense,
        today_verified: todayVerified,
        total_transactions: totalVerified
      }
    };
  } catch (error) {
    console.error('获取统计失败:', error);
    ctx.status = 200;
    ctx.body = {
      code: 500,
      message: '获取统计失败'
    };
  }
});

// 获取礼品兑换核销记录
router.get('/gift-records', async (ctx) => {
  const { user_id } = ctx.state.user;
  const { page = 1, pageSize = 20 } = ctx.query;
  
  try {
    const user = await User.findByPk(user_id);
    if (!user || user.staff_type !== 'gift_exchange') {
      ctx.status = 200;
      ctx.body = {
        code: 403,
        message: '无权限访问'
      };
      return;
    }
    
    const offset = (parseInt(page) - 1) * parseInt(pageSize);
    
    const { count, rows } = await GiftExchangeRecord.findAndCountAll({
      where: {
        status: 'verified',
        verified_by: user_id
      },
      order: [['verified_at', 'DESC']],
      limit: parseInt(pageSize),
      offset: offset
    });
    
    // 获取用户信息
    const userIds = [...new Set(rows.map(r => r.user_id))];
    const users = await User.findAll({
      attributes: ['id', 'wx_nickname'],
      where: { id: { [Op.in]: userIds } }
    });
    const userMap = Object.fromEntries(users.map(u => [u.id, u.wx_nickname || '未知用户']));
    
    const records = rows.map(record => ({
      id: record.id,
      gift_name: record.gift_name,
      gift_image: record.gift_image,
      price: record.price,
      user_name: userMap[record.user_id] || '未知用户',
      verified_at: record.verified_at
    }));
    
    ctx.body = {
      code: 200,
      message: '获取核销记录成功',
      data: {
        records,
        total: count
      }
    };
  } catch (error) {
    console.error('获取核销记录失败:', error);
    ctx.status = 200;
    ctx.body = {
      code: 500,
      message: '获取核销记录失败'
    };
  }
});

// 核销礼品
router.post('/verify-gift', async (ctx) => {
  const { user_id } = ctx.state.user;
  const { exchange_code } = ctx.request.body;
  
  if (!exchange_code) {
    ctx.status = 200;
    ctx.body = {
      code: 400,
      message: '请提供兑换码'
    };
    return;
  }
  
  try {
    const user = await User.findByPk(user_id);
    if (!user || user.staff_type !== 'gift_exchange') {
      ctx.status = 200;
      ctx.body = {
        code: 403,
        message: '无权限访问'
      };
      return;
    }
    
    // 解析二维码数据
    let exchangeData;
    try {
      exchangeData = JSON.parse(exchange_code);
    } catch (e) {
      ctx.status = 200;
      ctx.body = {
        code: 400,
        message: '无效的兑换码'
      };
      return;
    }
    
    if (!exchangeData || exchangeData.type !== 'gift_exchange' || !exchangeData.exchange_id) {
      ctx.status = 200;
      ctx.body = {
        code: 400,
        message: '无效的兑换码'
      };
      return;
    }
    
    // 检查二维码是否过期（60秒）
    const now = Date.now();
    if (now - exchangeData.timestamp > 60000) {
      ctx.status = 200;
      ctx.body = {
        code: 400,
        message: '兑换码已过期'
      };
      return;
    }
    
    // 查找兑换记录
    const record = await GiftExchangeRecord.findByPk(exchangeData.exchange_id);
    
    if (!record) {
      ctx.status = 200;
      ctx.body = {
        code: 404,
        message: '兑换记录不存在'
      };
      return;
    }
    
    if (record.status === 'verified') {
      ctx.status = 200;
      ctx.body = {
        code: 400,
        message: '该礼品已核销'
      };
      return;
    }
    
    if (record.status === 'cancelled') {
      ctx.status = 200;
      ctx.body = {
        code: 400,
        message: '该兑换已取消'
      };
      return;
    }

    // 检查被核销用户是否是工作人员
    const targetUser = await User.findByPk(record.user_id);
    if (targetUser && targetUser.user_type === 'staff') {
      ctx.status = 200;
      ctx.body = {
        code: 400,
        message: '工作人员不能兑换礼品'
      };
      return;
    }

    // 核销礼品
    await record.update({
      status: 'verified',
      verified_by: user_id,
      verified_at: new Date()
    });
    
    ctx.body = {
      code: 200,
      message: '核销成功',
      data: {
        id: record.id,
        gift_name: record.gift_name,
        price: record.price
      }
    };
  } catch (error) {
    console.error('核销失败:', error);
    ctx.status = 200;
    ctx.body = {
      code: 500,
      message: '核销失败'
    };
  }
});

module.exports = router.routes();
