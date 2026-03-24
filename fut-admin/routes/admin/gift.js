const Router = require('@koa/router');
const { Gift, GiftExchangeRecord, User } = require('../../models');
const { Op } = require('sequelize');

const router = new Router();

// 获取礼品兑换记录列表（必须放在 /:id 前面）
router.get('/exchange-records', async (ctx) => {
  const { phone, startDate, endDate, page = 1, pageSize = 10 } = ctx.query;

  try {
    // 构建查询条件
    const where = {};
    const userWhere = {};

    // 按手机号查询
    if (phone) {
      userWhere.phone = { [Op.like]: `%${phone}%` };
    }

    // 按时间范围查询
    if (startDate || endDate) {
      where.created_at = {};
      if (startDate) {
        where.created_at[Op.gte] = startDate;
      }
      if (endDate) {
        where.created_at[Op.lte] = endDate + ' 23:59:59';
      }
    }

    // 分页查询
    const offset = (parseInt(page) - 1) * parseInt(pageSize);

    const { count, rows } = await GiftExchangeRecord.findAndCountAll({
      where,
      include: [{
        model: User,
        where: Object.keys(userWhere).length > 0 ? userWhere : undefined,
        attributes: ['id', 'wx_nickname', 'phone'],
        required: Object.keys(userWhere).length > 0
      }],
      order: [['created_at', 'DESC']],
      limit: parseInt(pageSize),
      offset
    });

    // 格式化返回数据
    const records = rows.map(record => ({
      id: record.id,
      user_id: record.user_id,
      user_nickname: record.User ? record.User.wx_nickname : '未知',
      user_phone: record.User ? record.User.phone : '',
      gift_id: record.gift_id,
      gift_name: record.gift_name,
      gift_image: record.gift_image,
      price: record.price,
      status: record.status,
      created_at: record.created_at
    }));

    ctx.body = {
      code: 200,
      message: '获取兑换记录成功',
      data: {
        list: records,
        total: count,
        page: parseInt(page),
        pageSize: parseInt(pageSize)
      }
    };
  } catch (error) {
    console.error('获取兑换记录失败:', error);
    ctx.status = 200;
    ctx.body = {
      code: 500,
      message: '获取兑换记录失败'
    };
  }
});

// 获取礼物列表
router.get('/list', async (ctx) => {
  const { page = 1, pageSize = 10 } = ctx.query;
  
  try {
    const offset = (parseInt(page) - 1) * parseInt(pageSize);
    
    const { count, rows } = await Gift.findAndCountAll({
      limit: parseInt(pageSize),
      offset: offset,
      order: [['created_at', 'DESC']]
    });
    
    ctx.body = {
      code: 200,
      message: '获取礼物列表成功',
      data: {
        list: rows,
        total: count
      }
    };
  } catch (error) {
    console.error('获取礼物列表失败:', error);
    ctx.status = 200;
    ctx.body = {
      code: 500,
      message: '获取礼物列表失败'
    };
  }
});

// 获取礼物详情
router.get('/:id', async (ctx) => {
  const { id } = ctx.params;
  
  try {
    const gift = await Gift.findByPk(id);
    if (!gift) {
      ctx.status = 200;
      ctx.body = {
        code: 404,
        message: '礼物不存在'
      };
      return;
    }
    
    ctx.body = {
      code: 200,
      message: '获取礼物详情成功',
      data: gift
    };
  } catch (error) {
    console.error('获取礼物详情失败:', error);
    ctx.status = 200;
    ctx.body = {
      code: 500,
      message: '获取礼物详情失败'
    };
  }
});

// 新增礼物
router.post('/create', async (ctx) => {
  const { name, price, stock, image, status } = ctx.request.body;
  
  if (!name || !price || stock === undefined) {
    ctx.status = 200;
    ctx.body = {
      code: 400,
      message: '礼物名称、价格和库存不能为空'
    };
    return;
  }
  
  try {
    const gift = await Gift.create({
      name,
      price,
      stock,
      image,
      status: status || 'active',
      exchange_count: 0
    });
    
    ctx.body = {
      code: 200,
      message: '新增礼物成功',
      data: gift
    };
  } catch (error) {
    console.error('新增礼物失败:', error);
    ctx.status = 200;
    ctx.body = {
      code: 500,
      message: '新增礼物失败'
    };
  }
});

// 更新礼物
router.put('/:id', async (ctx) => {
  const { id } = ctx.params;
  const { name, price, stock, image, status } = ctx.request.body;
  
  if (!name || !price || stock === undefined) {
    ctx.status = 200;
    ctx.body = {
      code: 400,
      message: '礼物名称、价格和库存不能为空'
    };
    return;
  }
  
  try {
    const gift = await Gift.findByPk(id);
    if (!gift) {
      ctx.status = 200;
      ctx.body = {
        code: 404,
        message: '礼物不存在'
      };
      return;
    }
    
    await gift.update({
      name,
      price,
      stock,
      image,
      status
    });
    
    ctx.body = {
      code: 200,
      message: '更新礼物成功',
      data: gift
    };
  } catch (error) {
    console.error('更新礼物失败:', error);
    ctx.status = 200;
    ctx.body = {
      code: 500,
      message: '更新礼物失败'
    };
  }
});

// 删除礼物
router.delete('/:id', async (ctx) => {
  const { id } = ctx.params;
  
  try {
    const gift = await Gift.findByPk(id);
    if (!gift) {
      ctx.status = 200;
      ctx.body = {
        code: 404,
        message: '礼物不存在'
      };
      return;
    }
    
    await gift.destroy();
    
    ctx.body = {
      code: 200,
      message: '删除礼物成功'
    };
  } catch (error) {
    console.error('删除礼物失败:', error);
    ctx.status = 200;
    ctx.body = {
      code: 500,
      message: '删除礼物失败'
    };
  }
});

// 更新礼物状态（上下架）
router.put('/:id/status', async (ctx) => {
  const { id } = ctx.params;
  const { status } = ctx.request.body;
  
  if (!status || !['active', 'inactive'].includes(status)) {
    ctx.status = 200;
    ctx.body = {
      code: 400,
      message: '无效的状态值'
    };
    return;
  }
  
  try {
    const gift = await Gift.findByPk(id);
    if (!gift) {
      ctx.status = 200;
      ctx.body = {
        code: 404,
        message: '礼物不存在'
      };
      return;
    }
    
    await gift.update({ status });

    ctx.status = 200;
    ctx.body = {
      code: 200,
      message: '更新礼物状态成功',
      data: gift
    };
  } catch (error) {
    console.error('更新礼物状态失败:', error);
    ctx.status = 200;
    ctx.body = {
      code: 500,
      message: '更新礼物状态失败'
    };
  }
});

module.exports = router.routes();