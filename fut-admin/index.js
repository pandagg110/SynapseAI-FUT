const Koa = require('koa');
const Router = require('@koa/router');
const bodyParser = require('koa-bodyparser');
const static = require('koa-static');
const jwt = require('jsonwebtoken');
const koaJwt = require('koa-jwt');
const cors = require('@koa/cors');
require('dotenv').config();
const httpCacheMiddleware = require('./middlewares/httpCache');

const app = new Koa();
const router = new Router();

// 导入models以触发数据库同步
require('./models');

// 配置中间件
app.use(cors());
app.use(static(__dirname + '/public'));

// 其他中间件
app.use(bodyParser({
  jsonLimit: '10mb',
  formLimit: '10mb',
  textLimit: '10mb'
}));

// 导入上传路由
const uploadRoutes = require('./routes/upload');
app.use(uploadRoutes);

// JWT认证中间件
const jwtSecret = process.env.JWT_SECRET || 'your-secret-key';
app.use(koaJwt({
  secret: jwtSecret,
  algorithms: ['HS256']
}).unless({
  path: [
    '/health',
    '/api/upload/image',
    '/api/upload/image/download',
    '/api/upload/image/delete',
    '/api/user/login',
    '/api/user/checkLoginCode',
    '/api/user/gifts',
    '/api/ticket/list',
    '/api/admin/login',
    '/api/booth/popular',
    '/api/booth/list',
    '/api/booth/checkpoints',
    /^\/api\/booth\/detail\/\d+$/, // 匹配 /api/booth/detail/123
    /^\/api\/booth\/\d+\/tasks$/, // 匹配 /api/booth/123/tasks
    '/api/task/list',
    '/api/booth/location'
  ]
}));

// 错误处理中间件
app.use(async (ctx, next) => {
  try {
    await next();
  } catch (error) {
    if (error.name === 'UnauthorizedError') {
      ctx.status = 401;
      ctx.body = {
        code: 401,
        message: '未授权'
      };
    } else {
      ctx.status = error.status || 500;
      ctx.body = {
        code: error.status || 500,
        message: error.message || '服务器内部错误'
      };
    }
  }
});

app.use(httpCacheMiddleware);

// 健康检查接口
router.get('/health', async (ctx) => {
  ctx.body = {
    code: 200,
    message: '服务正常'
  };
});

// 图片上传接口已移至routes/upload.js

// 导入路由
const userRoutes = require('./routes/user');
const ticketRoutes = require('./routes/ticket');
const futCoinRoutes = require('./routes/fut_coin');
const boothRoutes = require('./routes/booth');
const taskRoutes = require('./routes/task');
const agendaRoutes = require('./routes/agenda');
const giftRoutes = require('./routes/gifts');
const staffRoutes = require('./routes/staff');
const cdkRoutes = require('./routes/cdk');
const adminRoutes = require('./routes/admin');
const smsRoutes = require('./routes/sms');
const adminGiftRoutes = require('./routes/admin/gift');
const adminBoothRoutes = require('./routes/admin/booth');
const adminAgendaRoutes = require('./routes/admin/agenda');
const adminTaskRoutes = require('./routes/admin/task');
const adminCdkRoutes = require('./routes/admin/cdk');
const adminSeatRoutes = require('./routes/admin/seat');
const adminQuestionRoutes = require('./routes/admin/question');
const adminBoothTagRoutes = require('./routes/admin/boothTag');

// 注册路由
router.use('/api/user', userRoutes);
router.use('/api/ticket', ticketRoutes);
router.use('/api/fut-coin', futCoinRoutes);
router.use('/api/booth', boothRoutes);
router.use('/api/task', taskRoutes);
router.use('/api/agenda', agendaRoutes);  
router.use('/api/gifts', giftRoutes);
router.use('/api/staff', staffRoutes);
router.use('/api/cdk', cdkRoutes);
router.use('/api/admin', adminRoutes);
router.use('/api/sms', smsRoutes);
router.use('/api/admin/gift', adminGiftRoutes);
router.use('/api/admin/booth', adminBoothRoutes);  
router.use('/api/admin/agenda', adminAgendaRoutes);
router.use('/api/admin/task', adminTaskRoutes);
router.use('/api/admin/cdk', adminCdkRoutes);
router.use('/api/admin/seat', adminSeatRoutes);
router.use('/api/admin/question', adminQuestionRoutes);
router.use('/api/admin/boothTag', adminBoothTagRoutes);

app.use(router.routes());
app.use(router.allowedMethods());

// 启动服务器
const port = process.env.PORT || 3000;
app.listen(port, () => {
  console.log(`服务器启动成功，监听端口 ${port}`);
});

module.exports = app;
