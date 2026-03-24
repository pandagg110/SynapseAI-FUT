const Router = require('@koa/router');
const { QuestionBank } = require('../../models');

const router = new Router();

// 题库管理
router.get('/list', async (ctx) => {
  const questions = await QuestionBank.findAll({
    order: [['created_at', 'DESC']]
  });
  
  ctx.body = {
    code: 200,
    message: '获取题库列表成功',
    data: {
      questions
    }
  };
});

// 题目创建
router.post('/create', async (ctx) => {
  const { question, question_type, options, correct_answer, difficulty } = ctx.request.body;
  
  if (!question || !question_type || !options || !correct_answer) {
    ctx.status = 200;
    ctx.body = {
      code: 400,
      message: '参数不能为空'
    };
    return;
  }
  
  const questionObj = await QuestionBank.create({
    question,
    question_type,
    options,
    correct_answer,
    difficulty,
    status: 'active'
  });
  
  ctx.body = {
    code: 200,
    message: '创建题目成功',
    data: {
      question: questionObj
    }
  };
});

// 获取题目详情
router.get('/detail/:id', async (ctx) => {
  const { id } = ctx.params;
  
  try {
    const question = await QuestionBank.findByPk(id);
    
    if (!question) {
      ctx.status = 200;
      ctx.body = {
        code: 404,
        message: '题目不存在'
      };
      return;
    }
    
    ctx.body = {
      code: 200,
      message: '获取题目详情成功',
      data: {
        question
      }
    };
  } catch (error) {
    console.error('获取题目详情失败:', error);
    ctx.status = 200;
    ctx.body = {
      code: 500,
      message: '获取题目详情失败'
    };
  }
});

// 更新题目
router.put('/update/:id', async (ctx) => {
  const { id } = ctx.params;
  const { question, question_type, options, correct_answer, difficulty, status } = ctx.request.body;
  
  try {
    const questionObj = await QuestionBank.findByPk(id);
    
    if (!questionObj) {
      ctx.status = 200;
      ctx.body = {
        code: 404,
        message: '题目不存在'
      };
      return;
    }
    
    await questionObj.update({
      question,
      question_type,
      options,
      correct_answer,
      difficulty,
      status
    });
    
    ctx.body = {
      code: 200,
      message: '更新题目成功',
      data: {
        question: questionObj
      }
    };
  } catch (error) {
    console.error('更新题目失败:', error);
    ctx.status = 200;
    ctx.body = {
      code: 500,
      message: '更新题目失败'
    };
  }
});

module.exports = router.routes();