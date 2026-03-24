const Router = require('@koa/router');
const { Agenda } = require('../models');

const router = new Router();

// 获取议程列表
router.get('/list', async (ctx) => {
  const { day } = ctx.query;
  
  const where = { status: 'active' };
  if (day) {
    where.day = day;
  }
  
  const agendas = await Agenda.findAll({
    where,
    order: [['start_time', 'ASC']]
  });
  
  ctx.body = {
    code: 200,
    message: '获取议程列表成功',
    data: {
      agendas
    }
  };
});

// 获取议程详情
router.get('/detail/:id', async (ctx) => {
  const { id } = ctx.params;
  
  const agenda = await Agenda.findByPk(id);
  
  if (!agenda) {
    ctx.status = 200;
    ctx.body = {
      code: 404,
      message: '议程不存在'
    };
    return;
  }
  
  ctx.body = {
    code: 200,
    message: '获取议程详情成功',
    data: {
      agenda
    }
  };
});

module.exports = router.routes();