const { Sequelize } = require('sequelize');
require('dotenv').config();

// 创建sequelize实例，但不立即连接数据库
const sequelize = new Sequelize(
  process.env.DB_NAME,
  process.env.DB_USER,
  process.env.DB_PASSWORD,
  {
    host: process.env.DB_HOST,
    port: process.env.DB_PORT,
    dialect: 'mysql',
    timezone: 'Asia/Shanghai',
    logging: process.env.DB_LOG_SQL === 'true' ? console.log : false,
    charset: 'utf8mb4',
    collate: 'utf8mb4_unicode_ci',
    pool: {
      max: process.env.DB_POOL_MAX ? parseInt(process.env.DB_POOL_MAX, 10) : 30,
      min: process.env.DB_POOL_MIN ? parseInt(process.env.DB_POOL_MIN, 10) : 5,
      acquire: process.env.DB_POOL_ACQUIRE ? parseInt(process.env.DB_POOL_ACQUIRE, 10) : 60000,
      idle: process.env.DB_POOL_IDLE ? parseInt(process.env.DB_POOL_IDLE, 10) : 30000
    },
    dialectOptions: {
      connectTimeout: 60000,
      charset: 'utf8mb4'
    }
  }
);

// 测试数据库连接
const testConnection = async () => {
  try {
    await sequelize.authenticate();
    console.log('数据库连接成功');
  } catch (error) {
    console.error('数据库连接失败:', error);
    // 尝试重新连接
    setTimeout(testConnection, 5000);
  }
};

// 导出sequelize实例
module.exports = sequelize;
