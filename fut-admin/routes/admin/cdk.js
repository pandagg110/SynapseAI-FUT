const Router = require('@koa/router');
const { User, Cdk } = require('../../models');
const { Op } = require('sequelize');

const router = new Router();

// 生成随机CDK码（12位字母数字组合）
function generateCdkCode(length = 12) {
  const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZabcdefghjkmnpqrstuvwxyz23456789';
  let code = '';
  for (let i = 0; i < length; i++) {
    code += chars.charAt(Math.floor(Math.random() * chars.length));
  }
  return code;
}

// 生成CDK
router.post('/create', async (ctx) => {
  const { count, fut_amount } = ctx.request.body;

  if (!count || count <= 0 || !fut_amount || fut_amount <= 0) {
    ctx.status = 200;
    ctx.body = {
      code: 400,
      message: '参数错误，请输入正确的数量和FUT币数量'
    };
    return;
  }

  if (count > 1000) {
    ctx.status = 200;
    ctx.body = {
      code: 400,
      message: '单次最多生成1000个CDK'
    };
    return;
  }

  try {
    const cdks = [];
    const usedCodes = new Set();

    for (let i = 0; i < count; i++) {
      let code;
      do {
        code = generateCdkCode(12);
      } while (usedCodes.has(code));

      usedCodes.add(code);
      cdks.push({
        cdk_code: code,
        fut_amount: fut_amount,
        status: 'unused'
      });
    }

    await Cdk.bulkCreate(cdks);

    ctx.body = {
      code: 200,
      message: `成功生成${count}个CDK`,
      data: { count }
    };
  } catch (error) {
    console.error('生成CDK失败:', error);
    ctx.status = 200;
    ctx.body = {
      code: 500,
      message: '生成CDK失败'
    };
  }
});

// 获取CDK列表
router.get('/list', async (ctx) => {
  const { page = 1, pageSize = 20, status, keyword } = ctx.query;

  try {
    const where = {};
    
    if (status) {
      where.status = status;
    }
    
    if (keyword) {
      where.cdk_code = { [Op.like]: `%${keyword}%` };
    }

    const { count, rows } = await Cdk.findAndCountAll({
      where,
      include: [{
        model: User,
        as: 'exchangeUser',
        attributes: ['id', 'wx_nickname', 'wx_avatar', 'phone', 'user_type']
      }],
      order: [['created_at', 'DESC']],
      limit: parseInt(pageSize),
      offset: (parseInt(page) - 1) * parseInt(pageSize)
    });

    // 获取统计数据
    const stats = await Cdk.findAll({
      attributes: [
        [Cdk.sequelize.fn('COUNT', Cdk.sequelize.col('id')), 'total'],
        [Cdk.sequelize.fn('SUM', Cdk.sequelize.literal('CASE WHEN status = "used" THEN 1 ELSE 0 END')), 'used'],
        [Cdk.sequelize.fn('SUM', Cdk.sequelize.literal('CASE WHEN status = "used" THEN fut_amount ELSE 0 END')), 'used_fut']
      ],
      where: where.status ? { status: where.status } : {}
    });

    const data = stats[0] ? {
      total: parseInt(stats[0].dataValues.total) || 0,
      used: parseInt(stats[0].dataValues.used) || 0,
      used_fut: parseInt(stats[0].dataValues.used_fut) || 0
    } : { total: 0, used: 0, used_fut: 0 };

    ctx.body = {
      code: 200,
      message: '获取成功',
      data: {
        list: rows,
        total: count,
        page: parseInt(page),
        pageSize: parseInt(pageSize),
        stats: data
      }
    };
  } catch (error) {
    console.error('获取CDK列表失败:', error);
    ctx.status = 200;
    ctx.body = {
      code: 500,
      message: '获取CDK列表失败'
    };
  }
});

// 兑换CDK（供用户端调用）
router.post('/exchange', async (ctx) => {
  const { user_id } = ctx.state.user;
  const { cdk_code } = ctx.request.body;

  if (!cdk_code) {
    ctx.status = 200;
    ctx.body = {
      code: 400,
      message: 'CDK码不能为空'
    };
    return;
  }

  try {
    const cdk = await Cdk.findOne({
      where: { cdk_code: cdk_code }
    });

    if (!cdk) {
      ctx.status = 200;
      ctx.body = {
        code: 404,
        message: 'CDK码不存在'
      };
      return;
    }

    if (cdk.status === 'used') {
      ctx.status = 200;
      ctx.body = {
        code: 400,
        message: '该CDK码已被使用'
      };
      return;
    }

    // 检查用户是否为工作人员
    const user = await User.findByPk(user_id);
    if (user.user_type === 'staff') {
      ctx.status = 200;
      ctx.body = {
        code: 400,
        message: '工作人员不能参与FUT币消费'
      };
      return;
    }

    // 开启事务
    const transaction = await Cdk.sequelize.transaction();

    try {
      // 更新CDK状态
      await cdk.update({
        status: 'used',
        user_id: user_id,
        exchanged_at: new Date()
      }, { transaction });

      // 增加用户FUT币
      await user.update({
        fut_coin: (user.fut_coin || 0) + cdk.fut_amount
      }, { transaction });

      await transaction.commit();

      ctx.body = {
        code: 200,
        message: '兑换成功',
        data: {
          fut_amount: cdk.fut_amount,
          remaining_coin: user.fut_coin + cdk.fut_amount
        }
      };
    } catch (error) {
      await transaction.rollback();
      throw error;
    }
  } catch (error) {
    console.error('兑换CDK失败:', error);
    ctx.status = 200;
    ctx.body = {
      code: 500,
      message: '兑换CDK失败'
    };
  }
});

module.exports = router.routes();
