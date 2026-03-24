const Router = require('@koa/router');
const { Agenda } = require('../../models');

const router = new Router();

// 大会议程管理
// 获取大会议程配置
router.get('/', async (ctx) => {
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

// 保存大会议程配置
router.post('/save', async (ctx) => {
  const { first_day_image, second_day_image } = ctx.request.body;
  
  try {
    // 查找活跃的大会议程
    let agenda = await Agenda.findOne({ where: { status: 'active' } });
    
    if (agenda) {
      // 更新现有议程
      await agenda.update({
        first_day_image,
        second_day_image
      });
    } else {
      // 创建新议程
      agenda = await Agenda.create({
        title: '大会议程',
        day: 1,
        start_time: new Date('2026-04-08 09:00:00'),
        end_time: new Date('2026-04-09 18:00:00'),
        first_day_image,
        second_day_image,
        status: 'active'
      });
    }
    
    ctx.body = {
      code: 200,
      message: '保存大会议程成功',
      data: {
        agenda
      }
    };
  } catch (error) {
    console.error('保存大会议程失败:', error);
    ctx.status = 200;
    ctx.body = {
      code: 500,
      message: '保存大会议程失败'
    };
  }
});

module.exports = router.routes();