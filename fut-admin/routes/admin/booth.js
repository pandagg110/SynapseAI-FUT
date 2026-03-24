const Router = require('@koa/router');
const { Op } = require('sequelize');
const { Booth, BoothTask, BoothLocation, FutCoinLog, BoothTag, BoothTagRelation, Guide } = require('../../models');

const router = new Router();

// 展台管理
router.get('/list', async (ctx) => {
  const { page = 1, pageSize = 10, type } = ctx.query;
  
  try {
    const offset = (parseInt(page) - 1) * parseInt(pageSize);
    
    // 构建查询条件
    let whereCondition = {};
    
    // 如果是任务类型，只返回集章点
    if (type === 'task') {
      whereCondition.is_checkpoint = true;
    }
    
    // 先查询总数，避免include关联查询导致的计数错误
    const count = await Booth.count({
      where: whereCondition
    });
    
    // 再查询数据详情
    const rows = await Booth.findAll({
      where: whereCondition,
      include: [
        { model: BoothTask, where: { status: 'active' }, required: false },
        { model: BoothTag, as: 'tags', where: { status: 'active' }, required: false }
      ],
      limit: parseInt(pageSize),
      offset: offset,
      order: [['created_at', 'DESC']]
    });
    
    // 计算每个展台今日消耗币数和剩余币数
    const boothsWithCoinInfo = await Promise.all(rows.map(async (booth) => {
      // 获取今日开始时间
      const todayStart = new Date();
      todayStart.setHours(0, 0, 0, 0);
      
      // 获取今日结束时间
      const todayEnd = new Date();
      todayEnd.setHours(23, 59, 59, 999);
      
      // 查询今日消耗币数（grant类型，source为booth）
      const todayConsumed = await FutCoinLog.sum('amount', {
        where: {
          booth_id: booth.id,
          type: 'grant',
          source: 'booth',
          created_at: {
            [Op.gte]: todayStart,
            [Op.lte]: todayEnd
          }
        }
      });
      
      return {
        ...booth.toJSON(),
        today_consumed: todayConsumed || 0
      };
    }));
    
    ctx.body = {
      code: 200,
      message: '获取展台列表成功',
      data: {
        booths: boothsWithCoinInfo,
        total: count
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

// 创建展台
router.post('/create', async (ctx) => {
  const { name, code, location, description, is_checkpoint, size, tags, is_hot } = ctx.request.body;
  
  if (!name || !code) {
    ctx.status = 200;
    ctx.body = {
      code: 400,
      message: '参数不能为空'
    };
    return;
  }
  
  const booth = await Booth.create({
    name,
    code,
    location,
    description,
    is_checkpoint,
    size,
    is_hot: is_hot || false,
    status: 'active'
  });
  
  // 处理标签关联
  if (tags && Array.isArray(tags) && tags.length > 0) {
    const tagRelations = [];
    for (const tagName of tags) {
      // 查找或创建标签
      let tag = await BoothTag.findOne({ where: { name: tagName.trim(), status: 'active' } });
      if (!tag) {
        tag = await BoothTag.create({ name: tagName.trim(), status: 'active' });
      }
      tagRelations.push({
        booth_id: booth.id,
        tag_id: tag.id
      });
    }
    if (tagRelations.length > 0) {
      await BoothTagRelation.bulkCreate(tagRelations);
    }
  }
  
  // 重新查询展台信息，包含标签
  const boothWithTags = await Booth.findByPk(booth.id, {
    include: [{ model: BoothTag, as: 'tags', where: { status: 'active' }, required: false }]
  });
  
  ctx.body = {
    code: 200,
    message: '创建展台成功',
    data: {
      booth: boothWithTags
    }
  };
});

// 更新展台
router.put('/:id', async (ctx) => {
  const { id } = ctx.params;
  const { name, code, location, description, is_checkpoint, image, size, tags, status, is_hot } = ctx.request.body;
  
  if (!name || !code) {
    ctx.status = 200;
    ctx.body = {
      code: 400,
      message: '参数不能为空'
    };
    return;
  }
  
  try {
    const booth = await Booth.findByPk(id);
    if (!booth) {
      ctx.status = 200;
      ctx.body = {
        code: 404,
        message: '展台不存在'
      };
      return;
    }
    
    await booth.update({
      name,
      code,
      location,
      description,
      is_checkpoint,
      image,
      size,
      status,
      is_hot
    });
    
    // 处理标签关联
    if (tags !== undefined) {
      // 删除现有标签关联
      await BoothTagRelation.destroy({ where: { booth_id: id } });
      
      // 添加新标签关联
      if (Array.isArray(tags) && tags.length > 0) {
        const tagRelations = [];
        for (const tagName of tags) {
          // 查找或创建标签
          let tag = await BoothTag.findOne({ where: { name: tagName.trim(), status: 'active' } });
          if (!tag) {
            tag = await BoothTag.create({ name: tagName.trim(), status: 'active' });
          }
          tagRelations.push({
            booth_id: id,
            tag_id: tag.id
          });
        }
        if (tagRelations.length > 0) {
          await BoothTagRelation.bulkCreate(tagRelations);
        }
      }
    }
    
    // 重新查询展台信息，包含标签
    const boothWithTags = await Booth.findByPk(id, {
      include: [{ model: BoothTag, as: 'tags', where: { status: 'active' }, required: false }]
    });
    
    ctx.body = {
      code: 200,
      message: '更新展台成功',
      data: {
        booth: boothWithTags
      }
    };
  } catch (error) {
    console.error('更新展台失败:', error);
    ctx.status = 200;
    ctx.body = {
      code: 500,
      message: '更新展台失败'
    };
  }
});

// 展位位置配置
// 获取展位位置配置
router.get('/location', async (ctx) => {
  try {
    const location = await BoothLocation.findOne({ where: { status: 'active' } });
    
    ctx.body = {
      code: 200,
      message: '获取展位位置成功',
      data: {
        location: location || null
      }
    };
  } catch (error) {
    console.error('获取展位位置失败:', error);
    ctx.status = 200;
    ctx.body = {
      code: 500,
      message: '获取展位位置失败'
    };
  }
});

// 保存展位位置配置
router.post('/location/save', async (ctx) => {
  const { location_image } = ctx.request.body;
  
  try {
    // 查找或创建展位位置记录
    let location = await BoothLocation.findOne({ where: { status: 'active' } });
    
    if (location) {
      // 更新现有记录
      await location.update({
        location_image
      });
    } else {
      // 创建新记录
      location = await BoothLocation.create({
        title: '展位位置',
        location_image,
        status: 'active'
      });
    }
    
    ctx.body = {
      code: 200,
      message: '保存展位位置成功',
      data: {
        location
      }
    };
  } catch (error) {
    console.error('保存展位位置失败:', error);
    ctx.status = 200;
    ctx.body = {
      code: 500,
      message: '保存展位位置失败'
    };
  }
});

// 切换集章点状态
router.put('/checkpoint/:id', async (ctx) => {
  const { id } = ctx.params;
  const { is_checkpoint } = ctx.request.body;
  
  try {
    const booth = await Booth.findByPk(id);
    if (!booth) {
      ctx.status = 200;
      ctx.body = {
        code: 404,
        message: '展台不存在'
      };
      return;
    }
    
    await booth.update({ is_checkpoint });
    
    ctx.body = {
      code: 200,
      message: '操作成功',
      data: {
        booth
      }
    };
  } catch (error) {
    console.error('操作失败:', error);
    ctx.status = 200;
    ctx.body = {
      code: 500,
      message: '操作失败'
    };
  }
});

// 切换热门状态
router.put('/hot/:id', async (ctx) => {
  const { id } = ctx.params;
  const { is_hot } = ctx.request.body;
  
  try {
    const booth = await Booth.findByPk(id);
    if (!booth) {
      ctx.status = 200;
      ctx.body = {
        code: 404,
        message: '展台不存在'
      };
      return;
    }
    
    await booth.update({ is_hot });
    
    ctx.body = {
      code: 200,
      message: '操作成功',
      data: {
        booth
      }
    };
  } catch (error) {
    console.error('操作失败:', error);
    ctx.status = 200;
    ctx.body = {
      code: 500,
      message: '操作失败'
    };
  }
});

// 展台任务管理
// 创建展台任务
router.post('/task/create', async (ctx) => {
  const { booth_id, name, coin_amount, coin_type = 'reward', description, sort_order } = ctx.request.body;
  
  if (!booth_id || !name || !coin_amount) {
    ctx.status = 200;
    ctx.body = {
      code: 400,
      message: '任务名称和金额不能为空'
    };
    return;
  }
  
  try {
    // 检查展台是否存在且为集章点
    const booth = await Booth.findByPk(booth_id);
    if (!booth) {
      ctx.status = 200;
      ctx.body = {
        code: 404,
        message: '展台不存在'
      };
      return;
    }
    
    // if (!booth.is_checkpoint) {
    //   ctx.status = 200;
    //   ctx.body = {
    //     code: 400,
    //     message: '只有集章点才能添加任务'
    //   };
    //   return;
    // }
    
    // 只有"奖励"类型的任务才受展台尺寸限制
    // "消费"类型的任务不受数量和币数限制
    if (coin_type === 'reward') {
      // 根据展台尺寸限制任务个数和发币上限
      const boothSize = booth.size;
      const existingTasks = await BoothTask.count({
        where: { booth_id, status: 'active', coin_type: 'reward' }
      });
      
      let maxTasks = 0;
      let maxCoinPerTask = 0;
      let maxTotalCoins = 0;
      
      switch (boothSize) {
        case '3x3':
          maxTasks = 2;
          maxCoinPerTask = 5;
          maxTotalCoins = 10;
          break;
        case '6x3':
          maxTasks = 3;
          maxCoinPerTask = 5;
          maxTotalCoins = 15;
          break;
        case '10x10':
          maxTasks = 3;
          // 对于10x10展台，检查是否已有超过5币的任务（仅奖励任务）
          const overFiveCoinTasks = await BoothTask.count({
            where: { booth_id, status: 'active', coin_type: 'reward', coin_amount: { [Op.gt]: 5 } }
          });
          
          if (overFiveCoinTasks >= 1) {
            // 如果已有超过5币的任务，所有任务都不能超过5币
            maxCoinPerTask = 5;
          } else {
            // 如果没有超过5币的任务，检查5币任务的数量（仅奖励任务）
            const fiveCoinTasks = await BoothTask.count({
              where: { booth_id, status: 'active', coin_type: 'reward', coin_amount: 5 }
            });
            
            if (fiveCoinTasks >= 2) {
              // 如果已有2个5币任务，第三个任务可以是10币
              maxCoinPerTask = 10;
            } else {
              // 否则，任务可以是5币或10币
              maxCoinPerTask = 10;
            }
          }
          maxTotalCoins = 20;
          break;
        default:
          ctx.status = 200;
          ctx.body = {
            code: 400,
            message: '展台尺寸未设置'
          };
          return;
      }
      
      // 检查任务个数是否超过限制
      if (existingTasks >= maxTasks) {
        ctx.status = 200;
        ctx.body = {
          code: 400,
          message: `该展台最多只能创建${maxTasks}个奖励任务`
        };
        return;
      }
      
      // 检查单个任务发币是否超过限制
      if (coin_amount > maxCoinPerTask) {
        ctx.status = 200;
        ctx.body = {
          code: 400,
          message: `该展台单个奖励任务最多只能发${maxCoinPerTask}个币`
        };
        return;
      }
      
      // 检查总发币是否超过限制
      const totalCoins = await BoothTask.sum('coin_amount', {
        where: { booth_id, status: 'active', coin_type: 'reward' }
      });
      if ((totalCoins || 0) + coin_amount > maxTotalCoins) {
        ctx.status = 200;
        ctx.body = {
          code: 400,
          message: `该展台总发币不能超过${maxTotalCoins}个币`
        };
        return;
      }
    }
    
    const task = await BoothTask.create({
      booth_id,
      name,
      coin_amount,
      coin_type,
      description,
      sort_order,
      status: 'active'
    });
    
    ctx.body = {
      code: 200,
      message: '创建任务成功',
      data: {
        task
      }
    };
  } catch (error) {
    console.error('创建任务失败:', error);
    ctx.status = 200;
    ctx.body = {
      code: 500,
      message: '创建任务失败'
    };
  }
});

// 更新展台任务
router.put('/task/update/:id', async (ctx) => {
  const { id } = ctx.params;
  const { name, coin_amount, coin_type = 'reward', description, sort_order, status } = ctx.request.body;
  
  if (!name || !coin_amount) {
    ctx.status = 200;
    ctx.body = {
      code: 400,
      message: '任务名称和金额不能为空'
    };
    return;
  }
  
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
    
    // 检查展台是否为集章点
    const booth = await Booth.findByPk(task.booth_id);
    // if (!booth.is_checkpoint) {
    //   ctx.status = 200;
    //   ctx.body = {
    //     code: 400,
    //     message: '只有集章点才能添加任务'
    //   };
    //   return;
    // }
    
    // 只有"奖励"类型的任务才受展台尺寸限制
    // "消费"类型的任务不受数量和币数限制
    if (coin_type === 'reward') {
      // 根据展台尺寸限制任务个数和发币上限
      const boothSize = booth.size;
      // 排除当前正在修改的任务，只统计奖励任务
      const existingTasks = await BoothTask.count({
        where: { booth_id: task.booth_id, status: 'active', coin_type: 'reward', id: { [Op.ne]: task.id } }
      });
      
      let maxTasks = 0;
      let maxCoinPerTask = 0;
      let maxTotalCoins = 0;
      
      switch (boothSize) {
        case '3x3':
          maxTasks = 2;
          maxCoinPerTask = 5;
          maxTotalCoins = 10;
          break;
        case '6x3':
          maxTasks = 3;
          maxCoinPerTask = 5;
          maxTotalCoins = 15;
          break;
        case '10x10':
          maxTasks = 3;
          // 对于10x10展台，检查是否已有超过5币的任务（排除当前任务，仅奖励任务）
          const overFiveCoinTasks = await BoothTask.count({
            where: { booth_id: task.booth_id, status: 'active', coin_type: 'reward', coin_amount: { [Op.gt]: 5 }, id: { [Op.ne]: task.id } }
          });
          
          if (overFiveCoinTasks >= 1) {
            // 如果已有超过5币的任务，所有任务都不能超过5币
            maxCoinPerTask = 5;
          } else {
            // 如果没有超过5币的任务，检查5币任务的数量（排除当前任务，仅奖励任务）
            const fiveCoinTasks = await BoothTask.count({
              where: { booth_id: task.booth_id, status: 'active', coin_type: 'reward', coin_amount: 5, id: { [Op.ne]: task.id } }
            });
            
            if (fiveCoinTasks >= 2) {
              // 如果已有2个5币任务，第三个任务可以是10币
              maxCoinPerTask = 10;
            } else {
              // 否则，任务可以是5币或10币
              maxCoinPerTask = 10;
            }
          }
          maxTotalCoins = 20;
          break;
        default:
          ctx.status = 200;
          ctx.body = {
            code: 400,
            message: '展台尺寸未设置'
          };
          return;
      }
      
      // 检查任务个数是否超过限制
      if (existingTasks >= maxTasks) {
        ctx.status = 200;
        ctx.body = {
          code: 400,
          message: `该展台最多只能创建${maxTasks}个奖励任务`
        };
        return;
      }
      
      // 检查单个任务发币是否超过限制
      if (coin_amount > maxCoinPerTask) {
        ctx.status = 200;
        ctx.body = {
          code: 400,
          message: `该展台单个奖励任务最多只能发${maxCoinPerTask}个币`
        };
        return;
      }
      
      // 检查总发币是否超过限制（排除当前任务，仅奖励任务）
      const otherTasksCoins = await BoothTask.sum('coin_amount', {
        where: { booth_id: task.booth_id, status: 'active', coin_type: 'reward', id: { [Op.ne]: task.id } }
      });
      const totalCoins = (otherTasksCoins || 0) + coin_amount;
      if (totalCoins > maxTotalCoins) {
        ctx.status = 200;
        ctx.body = {
          code: 400,
          message: `该展台总发币不能超过${maxTotalCoins}个币`
        };
        return;
      }
    }
    
    await task.update({
      name,
      coin_amount,
      coin_type,
      description,
      sort_order,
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

// 切换展台任务状态
router.put('/task/status/:id', async (ctx) => {
  const { id } = ctx.params;
  const { status } = ctx.request.body;
  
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
    
    // 检查展台是否为集章点
    // const booth = await Booth.findByPk(task.booth_id);
    // if (!booth.is_checkpoint) {
    //   ctx.status = 200;
    //   ctx.body = {
    //     code: 400,
    //     message: '只有集章点才能添加任务'
    //   };
    //   return;
    // }
    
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

// 删除展台任务
router.delete('/task/:id', async (ctx) => {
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

// 更新任务排序
router.put('/task/sort/:id', async (ctx) => {
  const { id } = ctx.params;
  const { sort_order } = ctx.request.body;
  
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
    
    await task.update({ sort_order });
    
    ctx.body = {
      code: 200,
      message: '更新任务排序成功',
      data: {
        task
      }
    };
  } catch (error) {
    console.error('更新任务排序失败:', error);
    ctx.status = 200;
    ctx.body = {
      code: 500,
      message: '更新任务排序失败'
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

// 获取展台详情
router.get('/detail/:id', async (ctx) => {
  const { id } = ctx.params;
  
  try {
    const booth = await Booth.findByPk(id, {
      include: [{ model: BoothTag, as: 'tags', where: { status: 'active' }, required: false }]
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
        booth
      }
    };
  } catch (error) {
    console.error('获取展台详情失败:', error);
    ctx.status = 200;
    ctx.body = {
      code: 500,
      message: '获取展台详情失败'
    };
  }
});

// 获取展台任务列表
router.get('/:boothId/tasks', async (ctx) => {
  const { boothId } = ctx.params;
  
  try {
    // 检查展台是否存在且为集章点
    const booth = await Booth.findByPk(boothId);
    if (!booth) {
      ctx.status = 200;
      ctx.body = {
        code: 404,
        message: '展台不存在'
      };
      return;
    }
    
    // if (!booth.is_checkpoint) {
    //   ctx.status = 200;
    //   ctx.body = {
    //     code: 400,
    //     message: '只有集章点才能添加任务'
    //   };
    //   return;
    // }
    
    const tasks = await BoothTask.findAll({
      where: { booth_id: boothId },
      order: [['sort_order', 'ASC'], ['created_at', 'DESC']]
    });
    
    // 获取每个任务的参与人数
    const tasksWithCount = await Promise.all(tasks.map(async (task) => {
      const taskData = task.toJSON();
      
      // 通过 booth_task_id 统计参与人数
      const count = await FutCoinLog.count({
        where: {
          booth_task_id: task.id,
          source: 'booth'
        }
      });
      
      taskData.participation_count = count;
      return taskData;
    }));
    
    ctx.body = {
      code: 200,
      message: '获取展台任务列表成功',
      data: {
        tasks: tasksWithCount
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

// 批量切换集章点状态
router.put('/checkpoint/batch', async (ctx) => {
  const { ids, is_checkpoint } = ctx.request.body;
  
  if (!ids || !Array.isArray(ids)) {
    ctx.status = 200;
    ctx.body = {
      code: 400,
      message: '请选择要操作的展台'
    };
    return;
  }
  
  try {
    await Booth.update(
      { is_checkpoint },
      { where: { id: { [Op.in]: ids } } }
    );
    
    ctx.body = {
      code: 200,
      message: '批量操作成功'
    };
  } catch (error) {
    console.error('批量操作失败:', error);
    ctx.status = 200;
    ctx.body = {
      code: 500,
      message: '批量操作失败'
    };
  }
});

// 获取集章点展台列表
router.get('/booths/checkpoints', async (ctx) => {
  try {
    const booths = await Booth.findAll({
      where: { is_checkpoint: true, status: 'active' },
      attributes: ['id', 'name', 'code']
    });
    
    ctx.body = {
      code: 200,
      message: '获取集章点展台列表成功',
      data: {
        booths
      }
    };
  } catch (error) {
    console.error('获取集章点展台列表失败:', error);
    ctx.status = 200;
    ctx.body = {
      code: 500,
      message: '获取集章点展台列表失败'
    };
  }
});

// 参会指南配置
// 获取参会指南配置
router.get('/guide', async (ctx) => {
  try {
    const guide = await Guide.findOne({ where: { status: 'active' } });
    
    ctx.body = {
      code: 200,
      message: '获取参会指南成功',
      data: {
        guide: guide || null
      }
    };
  } catch (error) {
    console.error('获取参会指南失败:', error);
    ctx.status = 200;
    ctx.body = {
      code: 500,
      message: '获取参会指南失败'
    };
  }
});

// 保存参会指南配置
router.post('/guide/save', async (ctx) => {
  const { guide_image } = ctx.request.body;
  
  try {
    // 查找或创建参会指南记录
    let guide = await Guide.findOne({ where: { status: 'active' } });
    
    if (guide) {
      // 更新现有记录
      await guide.update({
        guide_image
      });
    } else {
      // 创建新记录
      guide = await Guide.create({
        title: '参会指南',
        guide_image,
        status: 'active'
      });
    }
    
    ctx.body = {
      code: 200,
      message: '保存参会指南成功',
      data: {
        guide
      }
    };
  } catch (error) {
    console.error('保存参会指南失败:', error);
    ctx.status = 200;
    ctx.body = {
      code: 500,
      message: '保存参会指南失败'
    };
  }
});

module.exports = router.routes();