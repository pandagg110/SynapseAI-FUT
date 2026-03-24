const sequelize = require('../config/db');
const models = require('../models');

// 同步数据库表
sequelize.sync({ alter: true })
  .then(() => {
    console.log('数据库表同步成功');
    // 初始化管理员账号
    return models.Admin.findOrCreate({
      where: { username: 'admin' },
      defaults: {
        password: 'admin123',
        name: '超级管理员',
        role: 'super_admin'
      }
    });
  })
  .then(() => {
    console.log('初始化管理员账号成功');
    process.exit(0);
  })
  .catch((error) => {
    console.error('数据库表同步失败:', error);
    // 即使同步失败也继续启动服务
    console.log('数据库同步失败，但服务将继续启动');
    process.exit(0);
  });