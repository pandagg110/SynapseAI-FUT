const { DataTypes } = require('sequelize');
const sequelize = require('../config/db');

const FutCoinLog = sequelize.define('FutCoinLog', {
  id: {
    type: DataTypes.INTEGER,
    primaryKey: true,
    autoIncrement: true
  },
  user_id: {
    type: DataTypes.INTEGER,
    allowNull: false,
    comment: '用户ID'
  },
  amount: {
    type: DataTypes.INTEGER,
    allowNull: false,
    comment: '金额'
  },
  type: {
    type: DataTypes.ENUM('grant', 'consume'),
    allowNull: false,
    comment: '类型'
  },
  source: {
    type: DataTypes.ENUM('ticket', 'task', 'booth', 'system', 'gift_exchange', 'cdk_exchange', 'vip_ticket_exchange'),
    allowNull: false,
    comment: '来源'
  },
  booth_id: {
    type: DataTypes.INTEGER,
    allowNull: true,
    comment: '展台ID'
  },
  booth_task_id: {
    type: DataTypes.INTEGER,
    allowNull: true,
    comment: '展台任务ID'
  },
  task_id: {
    type: DataTypes.INTEGER,
    allowNull: true,
    comment: '任务ID'
  },
  description: {
    type: DataTypes.STRING(255),
    allowNull: true,
    comment: '描述'
  },
  order_no: {
    type: DataTypes.STRING(50),
    allowNull: true,
    comment: '订单号'
  },
  refund_no: {
    type: DataTypes.STRING(50),
    allowNull: true,
    comment: '退单号'
  },
  created_at: {
    type: DataTypes.DATE,
    defaultValue: DataTypes.NOW,
    comment: '创建时间'
  }
}, {
  tableName: 'fut_coin_logs',
  timestamps: true,
  createdAt: 'created_at',
  updatedAt: false
});

module.exports = FutCoinLog;