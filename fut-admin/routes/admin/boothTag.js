const Router = require('@koa/router');
const { BoothTag } = require('../../models');

const router = new Router();

// 获取标签列表
router.get('/list', async (ctx) => {
  try {
    const tags = await BoothTag.findAll({
      where: { status: 'active' },
      order: [['created_at', 'DESC']]
    });
    
    ctx.body = {
      code: 200,
      message: '获取标签列表成功',
      data: {
        tags
      }
    };
  } catch (error) {
    console.error('获取标签列表失败:', error);
    ctx.status = 200;
    ctx.body = {
      code: 500,
      message: '获取标签列表失败'
    };
  }
});

// 新增标签
router.post('/create', async (ctx) => {
  const { name } = ctx.request.body;
  
  try {
    const tag = await BoothTag.create({
      name
    });
    
    ctx.body = {
      code: 200,
      message: '标签创建成功',
      data: {
        tag
      }
    };
  } catch (error) {
    console.error('创建标签失败:', error);
    ctx.status = 200;
    ctx.body = {
      code: 500,
      message: '创建标签失败'
    };
  }
});

// 更新标签
router.put('/:id', async (ctx) => {
  const { id } = ctx.params;
  const { name } = ctx.request.body;
  
  try {
    const tag = await BoothTag.findByPk(id);
    if (!tag) {
      ctx.status = 200;
      ctx.body = {
        code: 404,
        message: '标签不存在'
      };
      return;
    }
    
    tag.name = name;
    await tag.save();
    
    ctx.body = {
      code: 200,
      message: '标签更新成功',
      data: {
        tag
      }
    };
  } catch (error) {
    console.error('更新标签失败:', error);
    ctx.status = 200;
    ctx.body = {
      code: 500,
      message: '更新标签失败'
    };
  }
});

// 删除标签
router.delete('/:id', async (ctx) => {
  const { id } = ctx.params;
  
  try {
    const tag = await BoothTag.findByPk(id);
    if (!tag) {
      ctx.status = 200;
      ctx.body = {
        code: 404,
        message: '标签不存在'
      };
      return;
    }
    
    tag.status = 'inactive';
    await tag.save();
    
    ctx.body = {
      code: 200,
      message: '标签删除成功'
    };
  } catch (error) {
    console.error('删除标签失败:', error);
    ctx.status = 200;
    ctx.body = {
      code: 500,
      message: '删除标签失败'
    };
  }
});

module.exports = router.routes();