
const Router = require('@koa/router');
const { Task, FutCoinLog, User } = require('../../models');

const router = new Router();

// 有效任务类型
const validTaskTypes = ['sign_in', 'checkpoint', 'quiz', 'social_share', 'booth_interaction'];

// 任务管理
router.get('/list', async (ctx) => {
  const tasks = await Task.findAll({
    // where: { status: 'active' }, //获取任务列表（用于签到日志筛选）
    order: [['created_at', 'DESC']],
    include: [{
      model: FutCoinLog,
      as: 'FutCoinLogs',
      attributes: ['id']
    }]
  });
  
  // 计算每个任务的参与人数
  const tasksWithCount = tasks.map(task => {
    const taskData = task.toJSON();
    taskData.participation_count = task.FutCoinLogs ? task.FutCoinLogs.length : 0;
    delete taskData.FutCoinLogs;
    return taskData;
  });
  
  ctx.body = {
    code: 200,
    message: '获取任务列表成功',
    data: {
      tasks: tasksWithCount
    }
  };
});

// 创建任务
router.post('/create', async (ctx) => {
  const { name, task_type, reward_amount, start_time, end_time, description } = ctx.request.body;
  
  if (!name || !task_type || !reward_amount || !start_time || !end_time) {
    ctx.status = 200;
    ctx.body = {
      code: 400,
      message: '参数不能为空'
    };
    return;
  }
  
  // 验证task_type是否为有效的枚举值
  if (!validTaskTypes.includes(task_type)) {
    ctx.status = 200;
    ctx.body = {
      code: 400,
      message: '无效的任务类型'
    };
    return;
  }
  
  const task = await Task.create({
    name,
    task_type,
    reward_amount,
    start_time,
    end_time,
    description,
    status: 'active'
  });
  
  ctx.body = {
    code: 200,
    message: '创建任务成功',
    data: {
      task
    }
  };
});

// 更新任务
router.put('/update/:id', async (ctx) => {
  const { id } = ctx.params;
  const { name, task_type, reward_amount, start_time, end_time, description, status } = ctx.request.body;
  
  if (!name || !task_type || !reward_amount || !start_time || !end_time) {
    ctx.status = 200;
    ctx.body = {
      code: 400,
      message: '参数不能为空'
    };
    return;
  }
  
  // 验证task_type是否为有效的枚举值
  if (!validTaskTypes.includes(task_type)) {
    ctx.status = 200;
    ctx.body = {
      code: 400,
      message: '无效的任务类型'
    };
    return;
  }
  
  try {
    const task = await Task.findByPk(id);
    if (!task) {
      ctx.status = 200;
      ctx.body = {
        code: 404,
        message: '任务不存在'
      };
      return;
    }
    
    await task.update({
      name,
      task_type,
      reward_amount,
      start_time,
      end_time,
      description,
      status
    });
    
    ctx.body = {
    code: 200,
    message: '更新任务成功',
    data: {
      task
    }
  };
} catch (error) {
  console.error('更新任务失败:', error);
  ctx.status = 200;
  ctx.body = {
    code: 500,
    message: '更新任务失败'
  };
}
});

// 获取任务详情
router.get('/detail/:id', async (ctx) => {
  const { id } = ctx.params;
  
  try {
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
  } catch (error) {
    console.error('获取任务详情失败:', error);
    ctx.status = 200;
    ctx.body = {
      code: 500,
      message: '获取任务详情失败'
    };
  }
});

// 切换任务状态
router.put('/status/:id', async (ctx) => {
  const { id } = ctx.params;
  const { status } = ctx.request.body;
  
  try {
    const task = await Task.findByPk(id);
    if (!task) {
      ctx.status = 200;
      ctx.body = {
        code: 404,
        message: '任务不存在'
      };
      return;
    }
    
    await task.update({ status });
    
    ctx.body = {
      code: 200,
      message: '切换任务状态成功',
      data: {
        task
      }
    };
  } catch (error) {
    console.error('切换任务状态失败:', error);
    ctx.status = 200;
    ctx.body = {
      code: 500,
      message: '切换任务状态失败'
    };
  }
});

// 删除任务
router.delete('/delete/:id', async (ctx) => {
  const { id } = ctx.params;
  
  try {
    const task = await Task.findByPk(id);
    if (!task) {
      ctx.status = 200;
      ctx.body = {
        code: 404,
        message: '任务不存在'
      };
      return;
    }
    
    await task.destroy();
    
    ctx.body = {
      code: 200,
      message: '删除任务成功'
    };
  } catch (error) {
    console.error('删除任务失败:', error);
    ctx.status = 200;
    ctx.body = {
      code: 500,
      message: '删除任务失败'
    };
  }
});

// 获取任务签到人数
router.get('/sign-in/count', async (ctx) => {
  const { task_id } = ctx.query;
  
  if (!task_id) {
    ctx.status = 200;
    ctx.body = {
      code: 400,
      message: '任务ID不能为空'
    };
    return;
  }
  
  try {
    // 查询任务的签到人数
    const count = await FutCoinLog.count({
      where: {
        task_id,
        source: 'task',
        type: 'grant'
      }
    });
    
    ctx.body = {
      code: 200,
      message: '获取签到人数成功',
      data: {
        count
      }
    };
  } catch (error) {
    console.error('获取签到人数失败:', error);
    ctx.status = 200;
    ctx.body = {
      code: 500,
      message: '获取签到人数失败'
    };
  }
});

// 签到日志管理
// 获取签到日志列表
router.get('/checkin-logs', async (ctx) => {
  const { page = 1, pageSize = 10, task_id, nickname, start_date, end_date } = ctx.query;
  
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
    
    if (start_date) {
      where.created_at = {
        ...where.created_at,
        [Op.gte]: new Date(start_date)
      };
    }
    
    if (end_date) {
      const endDate = new Date(end_date);
      endDate.setHours(23, 59, 59, 999);
      where.created_at = {
        ...where.created_at,
        [Op.lte]: endDate
      };
    }
    
    // 构建用户查询条件
    const userWhere = {};
    if (nickname) {
      userWhere.wx_nickname = { [Op.like]: `%${nickname}%` };
    }
    
    // 查询签到记录
    const { count, rows } = await FutCoinLog.findAndCountAll({
      where,
      include: [
        {
          model: User,
          attributes: ['id', 'wx_nickname', 'phone'],
          where: userWhere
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
        user_nickname: log.User?.wx_nickname || `用户${log.user_id}`,
        user_phone: log.User?.phone || '',
        task_id: log.task_id,
        amount: log.amount,
        description: log.description,
        created_at: log.created_at
      };
    });
    
    ctx.body = {
      code: 200,
      message: '获取签到日志成功',
      data: {
        logs,
        total: count
      }
    };
  } catch (error) {
    console.error('获取签到日志失败:', error);
    ctx.status = 200;
    ctx.body = {
      code: 500,
      message: '获取签到日志失败'
    };
  }
});

module.exports = router.routes();