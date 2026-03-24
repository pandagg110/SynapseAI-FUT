const Router = require('@koa/router');
const { Booth, BoothTask, FutCoinLog, Agenda, BoothLocation, BoothTag, BoothTagRelation, Guide } = require('../models');
const { Op, Sequelize } = require('sequelize');

const router = new Router();

// 获取展台列表
router.get('/list', async (ctx) => {
  try {
    const { type, page = 1, pageSize = 10 } = ctx.query;
    const user_id = ctx.state.user?.user_id;
    
    let whereCondition = { status: 'active' };
    
    // 如果是任务类型，只返回集章点
    if (type === 'task') {
      whereCondition.is_checkpoint = true;
    }
    
    // 计算偏移量
    const offset = (parseInt(page) - 1) * parseInt(pageSize);
    
    // 获取总数
    const total = await Booth.count({
      where: whereCondition
    });
    
    // 获取分页数据，直接包含标签信息
    const booths = await Booth.findAll({
      where: whereCondition,
      include: [
        { model: BoothTag, as: 'tags', where: { status: 'active' }, required: false, through: { order: [['created_at', 'ASC']] } }
      ],
      order: [['code', 'ASC']],
      limit: parseInt(pageSize),
      offset: offset
    });
    
    // 处理集章状态
    const boothsWithStampStatus = await Promise.all(
      booths.map(async (booth) => {
        let stamped = false;
        // 只有当用户登录时才检查集章状态
        if (user_id) {
          // 检查用户是否在该展台有交易记录（集章）
          const hasTransaction = await FutCoinLog.findOne({
            where: {
              user_id,
              booth_id: booth.id
            }
          });
          stamped = !!hasTransaction;
        }
        
        return {
          ...booth.toJSON(),
          stamped
        };
      })
    );
    
    ctx.body = {
      code: 200,
      message: '获取展台列表成功',
      data: {
        booths: boothsWithStampStatus,
        pagination: {
          total,
          page: parseInt(page),
          pageSize: parseInt(pageSize),
          totalPages: Math.ceil(total / parseInt(pageSize))
        }
      }
    };
  } catch (error) {
    console.error('获取展台列表失败:', error);
    ctx.status = 200;
    ctx.body = {
      code: 500,
      message: '获取展台列表失败'
    };
  }
});

// 获取展台详情
router.get('/detail/:id', async (ctx) => {
  const { id } = ctx.params;
  
  const booth = await Booth.findByPk(id, {
    include: [
      { model: BoothTag, as: 'tags', where: { status: 'active' }, required: false, through: { order: [['created_at', 'ASC']] } }
    ]
  });
  
  if (!booth) {
    ctx.status = 200;
    ctx.body = {
      code: 404,
      message: '展台不存在'
    };
    return;
  }
  
  ctx.body = {
    code: 200,
    message: '获取展台详情成功',
    data: {
      booth: booth.toJSON()
    }
  };
});

// 获取集章点列表
router.get('/checkpoints', async (ctx) => {
  const booths = await Booth.findAll({
    where: { is_checkpoint: true, status: 'active' },
    include: [
      { model: BoothTag, as: 'tags', where: { status: 'active' }, required: false, through: { order: [['created_at', 'ASC']] } }
    ],
    order: [['code', 'ASC']]
  });
  
  // 处理标签数据
  const checkpointsWithTags = booths.map(booth => {
    return {
      ...booth.toJSON()
    };
  });
  
  ctx.body = {
    code: 200,
    message: '获取集章点列表成功',
    data: {
      checkpoints: checkpointsWithTags
    }
  };
});

// 获取展台任务列表
router.get('/:boothId/tasks', async (ctx) => {
  const { boothId } = ctx.params;
  const user_id = ctx.state.user?.user_id;
  
  try {
    const tasks = await BoothTask.findAll({
      where: { booth_id: boothId },
      order: [['sort_order', 'ASC'], ['created_at', 'DESC']]
    });
    
    // 检查任务完成状态
    const tasksWithStatus = await Promise.all(tasks.map(async (task) => {
      let completed = false;
      
      if (user_id) {
        // 检查用户是否已经完成过该任务
        const existingLog = await FutCoinLog.findOne({
          where: {
            user_id,
            booth_id: boothId,
            source: 'booth',
            description: task.name
          }
        });
        console.log('获取展台任务列表 existingLog:', existingLog)
        completed = !!existingLog;
      }
      
      return {
        ...task.toJSON(),
        completed
      };
    }));
    console.log('获取展台任务列表', tasksWithStatus)
    
    ctx.body = {
      code: 200,
      message: '获取展台任务列表成功',
      data: {
        tasks: tasksWithStatus
      }
    };
  } catch (error) {
    console.error('获取展台任务列表失败:', error);
    ctx.status = 200;
    ctx.body = {
      code: 500,
      message: '获取展台任务列表失败'
    };
  }
});

// 获取展台任务详情
router.get('/task/detail/:id', async (ctx) => {
  const { id } = ctx.params;
  
  try {
    const task = await BoothTask.findByPk(id);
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

// 获取大会议程（小程序用）
router.get('/agenda', async (ctx) => {
  try {
    const agenda = await Agenda.findOne({ where: { status: 'active' } });
    
    ctx.body = {
      code: 200,
      message: '获取大会议程成功',
      data: {
        agenda: agenda || null
      }
    };
  } catch (error) {
    console.error('获取大会议程失败:', error);
    ctx.status = 200;
    ctx.body = {
      code: 500,
      message: '获取大会议程失败'
    };
  }
});

// 获取展位位置图片（小程序用）
router.get('/location', async (ctx) => {
  try {
    const location = await BoothLocation.findOne({ where: { status: 'active' } });
    
    ctx.body = {
      code: 200,
      message: '获取展位位置图片成功',
      data: {
        location_image: location ? location.location_image : ''
      }
    };
  } catch (error) {
    console.error('获取展位位置图片失败:', error);
    ctx.status = 200;
    ctx.body = {
      code: 500,
      message: '获取展位位置图片失败'
    };
  }
});

// 获取参会指南图片（小程序用）
router.get('/guide', async (ctx) => {
  try {
    const guide = await Guide.findOne({ where: { status: 'active' } });
    
    ctx.body = {
      code: 200,
      message: '获取参会指南图片成功',
      data: {
        guide_image: guide ? guide.guide_image : ''
      }
    };
  } catch (error) {
    console.error('获取参会指南图片失败:', error);
    ctx.status = 200;
    ctx.body = {
      code: 500,
      message: '获取参会指南图片失败'
    };
  }
});

// 获取热门展台（小程序用）
router.get('/popular', async (ctx) => {
  try {
    // 只获取标记为热门的展台（处理整数类型的 is_hot 字段）
    const hotBooths = await Booth.findAll({
      where: { 
        is_hot: { [Op.in]: [true, 1] },
        status: 'active' 
      },
      include: [
        { model: BoothTag, as: 'tags', where: { status: 'active' }, required: false, through: { order: [['created_at', 'ASC']] } }
      ],
      order: [['code', 'ASC']]
    });
    
    // 转换为JSON格式
    const booths = hotBooths.map(booth => booth.toJSON());
    
    ctx.body = {
      code: 200,
      message: '获取热门展台成功',
      data: {
        booths
      }
    };
  } catch (error) {
    console.error('获取热门展台失败:', error);
    ctx.status = 200;
    ctx.body = {
      code: 500,
      message: '获取热门展台失败'
    };
  }
});

module.exports = router.routes();