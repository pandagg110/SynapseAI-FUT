const Router = require('@koa/router');
const { Task, QuestionBank, User, FutCoinLog, Booth } = require('../models');
const { Op } = require('sequelize');
const sequelize = require('../config/db');
const dayjs = require('dayjs');

const router = new Router();

// 获取任务列表
router.get('/list', async (ctx) => {
  // 检查是否有用户信息
  const user_id = ctx.query.user_id || ctx.state.user?.user_id;
  let isGuest = true; // 默认为游客

  if (user_id) {
    // 获取用户信息，判断是否为游客
    const user = await User.findByPk(user_id);
    isGuest = user && user.user_type === 'guest';
  }

  // 使用当天的00:00:00到23:59:59作为时间范围
  const todayStart = new Date();
  todayStart.setHours(0, 0, 0, 0);
  const todayEnd = new Date();
  todayEnd.setHours(23, 59, 59, 999);
  
  const tasks = await Task.findAll({
    where: {
      status: 'active',
      start_time: { [Op.lte]: todayEnd },
      end_time: { [Op.gte]: todayStart }
    }
  });
  console.log('获取任务列表', tasks, todayEnd);
  
  let tasksWithStatus;
  
  if (isGuest || !user_id) {
    // 如果是游客或没有用户信息，直接返回任务列表，不查询完成状态
    console.log('游客用户，不查询任务完成状态', isGuest, user_id);
    tasksWithStatus = tasks.map(task => ({
      ...task.toJSON(),
      completed: false,
      stamp_count: 0
    }));
  } else {
    // 非游客用户，检查任务完成状态
    tasksWithStatus = await Promise.all(tasks.map(async (task) => {
      let completed = false;
      let stampCount = 0;
      console.log('检查任务完成状态', task);
      console.log('检查问答任务完成状态参数', user_id, todayStart, todayEnd);
      if (task.task_type === 'checkpoint') {
        // 计算今天已集章数（相同展台只计算一次，且展台必须是集章点）
        const stampLogs = await FutCoinLog.findAll({
          where: {
            user_id,
            source: 'booth',
            type: 'grant',
            created_at: {
              [Op.gte]: todayStart,
              [Op.lte]: todayEnd
            }
          },
          group: ['booth_id'],
          attributes: ['booth_id']
        });
        console.log('计算今天已集章数', stampLogs);
        
        // 过滤出是集章点的展台
        let validStampCount = 0;
        for (const log of stampLogs) {
          if (log.booth_id) {
            const booth = await Booth.findByPk(log.booth_id);
            if (booth && booth.is_checkpoint) {
              validStampCount++;
            }
          }
        }
        stampCount = validStampCount;
        
        // 假设集章任务需要集满一定数量才算完成
        // 这里可以根据实际需求调整完成条件
        completed = stampCount >= 5; // 例如：集满5个章完成
      } else {
        // 检查今天是否已经完成任务
        const todayLog = await FutCoinLog.findOne({
          where: {
            user_id,
            task_id: task.id,
            source: 'task',
            type: 'grant',
            created_at: {
              [Op.gte]: todayStart,
              [Op.lte]: todayEnd
            }
          }
        });
        completed = !!todayLog;
      }
      
      return {
        ...task.toJSON(),
        completed,
        stamp_count: stampCount
      };
    }));
  }
  
  ctx.body = {
    code: 200,
    message: '获取任务列表成功',
    data: {
      tasks: tasksWithStatus
    }
  };
});

// 获取任务详情
router.get('/detail/:id', async (ctx) => {
  const { id } = ctx.params;
  
  const task = await Task.findByPk(id);
  
  if (!task) {
    ctx.status = 200;
    ctx.body = {
      code: 404,
      message: '任务不存在'
    };
    return;
  }
  
  ctx.body = {
    code: 200,
    message: '获取任务详情成功',
    data: {
      task
    }
  };
});

// 完成签到任务
router.post('/complete/sign-in', async (ctx) => {
  if (!ctx.state.user || !ctx.state.user.user_id) {
    ctx.status = 401;
    ctx.body = {
      code: 401,
      message: '未授权'
    };
    return;
  }
  
  const { user_id } = ctx.state.user;
  const { task_id } = ctx.request.body;
  
  if (!task_id) {
    ctx.status = 200;
    ctx.body = {
      code: 400,
      message: '任务ID不能为空'
    };
    return;
  }
  
  // 检查任务是否存在
  const task = await Task.findByPk(task_id);
  if (!task || task.task_type !== 'sign_in' || task.status !== 'active') {
    ctx.status = 200;
    ctx.body = {
      code: 404,
      message: '签到任务不存在'
    };
    return;
  }
  
  // 检查任务是否在有效期内
  const now = new Date();
  if (now < task.start_time || now > task.end_time) {
    ctx.status = 200;
    ctx.body = {
      code: 400,
      message: '任务已过期'
    };
    return;
  }
  
  // 检查是否已完成
  const existingLog = await FutCoinLog.findOne({
    where: { user_id, task_id, source: 'task', type: 'grant' }
  });
  if (existingLog) {
    ctx.status = 200;
    ctx.body = {
      code: 400,
      message: '任务已完成'
    };
    return;
  }
  
  // 发放奖励
  const user = await User.findByPk(user_id);
  await user.update({ fut_coin: user.fut_coin + task.reward_amount });
  
  // 记录日志
  await FutCoinLog.create({
    user_id,
    task_id,
    amount: task.reward_amount,
    type: 'grant',
    source: 'task',
    description: task.name
  });
  
  ctx.body = {
    code: 200,
    message: '签到成功',
    data: {
      reward_amount: task.reward_amount,
      balance: user.fut_coin + task.reward_amount
    }
  };
});

// 扫码签到
router.post('/sign-in', async (ctx) => {
  try {
    console.log('签到接口被调用:', ctx.request.body);
    
    if (!ctx.state.user || !ctx.state.user.user_id) {
      console.log('未授权访问');
      ctx.status = 401;
      ctx.body = {
        code: 401,
        message: '未授权'
      };
      return;
    }
    
    const { user_id } = ctx.state.user;
    const { task_id, qr_code } = ctx.request.body;
    
    console.log('用户ID:', user_id, '任务ID:', task_id, '二维码:', qr_code);
    
    if (!task_id || !qr_code) {
      console.log('参数不足');
      ctx.status = 200;
      ctx.body = {
        code: 400,
        message: '任务ID和二维码数据不能为空'
      };
      return;
    }
    
    // 检查任务是否存在
    const task = await Task.findByPk(task_id);
    console.log('任务信息:', task);
    
    if (!task || task.task_type !== 'sign_in' || task.status !== 'active') {
      console.log('签到任务不存在');
      ctx.status = 200;
      ctx.body = {
        code: 404,
        message: '签到任务不存在'
      };
      return;
    }
    
    // 检查任务是否在有效期内
    const now = new Date();
    if (now < task.start_time || now > task.end_time) {
      console.log('任务已过期');
      ctx.status = 200;
      ctx.body = {
        code: 400,
        message: '任务已过期'
      };
      return;
    }
    
    // 检查二维码数据是否有效（这里简化处理，实际应该验证二维码的真实性）
    // 支持两种二维码格式：
    // 1. 管理后台生成的格式："task_checkin_${task_id}"
    // 2. 旧格式："task_${task_id}_${timestamp}"
    const qrCodeParts = qr_code.split('_');
    let extractedTaskId = null;
    
    if (qrCodeParts[0] === 'task' && qrCodeParts[1] === 'checkin') {
      // 管理后台生成的格式：task_checkin_{task_id}
      extractedTaskId = qrCodeParts[2];
    } else if (qrCodeParts[0] === 'task') {
      // 旧格式：task_{task_id}_{timestamp}
      extractedTaskId = qrCodeParts[1];
    }
    
    if (!extractedTaskId || extractedTaskId !== task_id.toString()) {
      console.log('无效的二维码:', qrCodeParts);
      ctx.status = 200;
      ctx.body = {
        code: 400,
        message: '无效的二维码'
      };
      return;
    }
    
    console.log('二维码验证成功，提取的任务ID:', extractedTaskId);
    
    // 检查今天是否已经签到
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    const tomorrow = new Date(today);
    tomorrow.setDate(tomorrow.getDate() + 1);
    
    const todayLog = await FutCoinLog.findOne({
      where: {
        user_id,
        task_id,
        source: 'task',
        type: 'grant',
        created_at: {
          [Op.gte]: today,
          [Op.lt]: tomorrow
        }
      }
    });
    
    console.log('今天签到记录:', todayLog);
    
    if (todayLog) {
      console.log('今天已经签到过了');
      ctx.status = 200;
      ctx.body = {
        code: 400,
        message: '今天已经签到过了'
      };
      return;
    }
    
    // 发放奖励
    const user = await User.findByPk(user_id);
    console.log('用户信息:', user);
    
    await user.update({ fut_coin: user.fut_coin + task.reward_amount });
    
    // 记录日志
    const log = await FutCoinLog.create({
      user_id,
      task_id,
      amount: task.reward_amount,
      type: 'grant',
      source: 'task',
      description: task.name
    });
    
    console.log('签到成功，奖励发放:', task.reward_amount, '记录:', log);
    
    ctx.status = 200;
    ctx.body = {
      code: 200,
      message: '签到成功',
      data: {
        reward_amount: task.reward_amount,
        balance: user.fut_coin + task.reward_amount
      }
    };
  } catch (error) {
    console.error('签到接口错误:', error);
    ctx.status = 200;
    ctx.body = {
      code: 500,
      message: '服务器内部错误'
    };
  }
});

// 完成任务（通用接口，用于分享等任务）
router.post('/complete', async (ctx) => {
  if (!ctx.state.user || !ctx.state.user.user_id) {
    ctx.status = 401;
    ctx.body = {
      code: 401,
      message: '未授权'
    };
    return;
  }
  
  // 检查是否在任务时间内（4月8日和4月9日）
  const now = new Date();
  const today = now.toISOString().split('T')[0];
  if (today !== '2026-04-08' && today !== '2026-04-09') {
    ctx.status = 200;
    ctx.body = {
      code: 400,
      message: '不在分享任务时间内，只有4月8日和4月9日可以参与分享任务'
    };
    return;
  }
  
  const { user_id } = ctx.state.user;
  const { task_id } = ctx.request.body;
  
  if (!task_id) {
    ctx.status = 200;
    ctx.body = {
      code: 400,
      message: '任务ID不能为空'
    };
    return;
  }
  
  // 检查任务是否存在
  const task = await Task.findByPk(task_id);
  if (!task || task.status !== 'active') {
    ctx.status = 200;
    ctx.body = {
      code: 404,
      message: '任务不存在'
    };
    return;
  }
  
  // 检查任务是否在有效期内
  if (now < task.start_time || now > task.end_time) {
    ctx.status = 200;
    ctx.body = {
      code: 400,
      message: '任务已过期'
    };
    return;
  }
  
  // 根据任务类型检查是否已完成（当天）
  let existingLog;
  if (task.task_type === 'social_share') {
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    const tomorrow = new Date(today);
    tomorrow.setDate(tomorrow.getDate() + 1);
    
    existingLog = await FutCoinLog.findOne({
      where: {
        user_id,
        task_id,
        source: 'task',
        type: 'grant',
        created_at: {
          [Op.gte]: today,
          [Op.lt]: tomorrow
        }
      }
    });
  }
  
  if (existingLog) {
    ctx.status = 200;
    ctx.body = {
      code: 400,
      message: '任务已完成'
    };
    return;
  }
  
  // 发放奖励
  const user = await User.findByPk(user_id);
  await user.update({ fut_coin: user.fut_coin + task.reward_amount });
  
  // 记录日志
  await FutCoinLog.create({
    user_id,
    task_id,
    amount: task.reward_amount,
    type: 'grant',
    source: 'task',
    description: task.name
  });
  
  ctx.body = {
    code: 200,
    message: '任务完成',
    data: {
      reward_amount: task.reward_amount,
      balance: user.fut_coin + task.reward_amount
    }
  };
});

// 获取AI问答题目
router.get('/quiz/questions', async (ctx) => {
  const questions = await QuestionBank.findAll({
    where: { status: 'active' },
    order: [sequelize.literal('RAND()')],
    limit: 5
  });
  
  ctx.body = {
    code: 200,
    message: '获取题目成功',
    data: {
      questions
    }
  };
});

// 提交AI问答答案
router.post('/quiz/submit', async (ctx) => {
  if (!ctx.state.user || !ctx.state.user.user_id) {
    ctx.status = 401;
    ctx.body = {
      code: 401,
      message: '未授权'
    };
    return;
  }
  
  // 检查是否在答题时间内（4月8日和4月9日）
  const now = new Date();
  const today = now.toISOString().split('T')[0];
  if (today !== '2026-04-08' && today !== '2026-04-09') {
    ctx.status = 200;
    ctx.body = {
      code: 400,
      message: '不在答题时间内，只有4月8日和4月9日可以参与答题并领取奖励'
    };
    return;
  }
  
  const { user_id } = ctx.state.user;
  const { answers } = ctx.request.body;
  
  if (!answers || !Array.isArray(answers)) {
    ctx.status = 200;
    ctx.body = {
      code: 400,
      message: '答案不能为空'
    };
    return;
  }
  
  // 检查今天是否已参与
  const todayStart = new Date();
  todayStart.setHours(0, 0, 0, 0);
  const tomorrow = new Date(todayStart);
  tomorrow.setDate(tomorrow.getDate() + 1);
  
  const existingLog = await FutCoinLog.findOne({
    where: {
      user_id,
      source: 'task',
      type: 'grant',
      created_at: {
        [Op.gte]: todayStart,
        [Op.lt]: tomorrow
      }
    },
    include: [{ model: Task, where: { task_type: 'quiz' } }]
  });
  if (existingLog) {
    ctx.status = 200;
    ctx.body = {
      code: 400,
      message: '今天已参与过问答任务'
    };
    return;
  }
  
  // 计算得分
  let correctCount = 0;
  for (const answer of answers) {
    const question = await QuestionBank.findByPk(answer.question_id);
    if (question && question.correct_answer === answer.answer) {
      correctCount++;
    }
  }
  
  // 检查是否通过
  if (correctCount < 3) {
    ctx.body = {
      code: 200,
      message: '回答错误，未通过',
      data: {
        correct_count: correctCount,
        passed: false
      }
    };
    return;
  }
  
  // 查找问答任务
  const quizTask = await Task.findOne({
    where: { task_type: 'quiz', status: 'active' }
  });
  
  if (!quizTask) {
    ctx.status = 200;
    ctx.body = {
      code: 404,
      message: '问答任务不存在'
    };
    return;
  }
  
  // 发放奖励
  const user = await User.findByPk(user_id);
  await user.update({ fut_coin: user.fut_coin + quizTask.reward_amount });
  
  // 记录日志
  await FutCoinLog.create({
    user_id,
    task_id: quizTask.id,
    amount: quizTask.reward_amount,
    type: 'grant',
    source: 'task',
    description: `完成问答任务获得${quizTask.reward_amount} FUT币`
  });
  
  ctx.body = {
    code: 200,
    message: '回答正确，通过',
    data: {
      correct_count: correctCount,
      passed: true,
      reward_amount: quizTask.reward_amount,
      balance: user.fut_coin + quizTask.reward_amount
    }
  };
});

module.exports = router.routes();