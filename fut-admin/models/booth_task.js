const { DataTypes } = require('sequelize');
const sequelize = require('../config/db');

const BoothTask = sequelize.define('BoothTask', {
  id: {
    type: DataTypes.INTEGER,
    primaryKey: true,
    autoIncrement: true
  },
  booth_id: {
    type: DataTypes.INTEGER,
    allowNull: true,
    comment: '展台ID'
  },
  name: {
    type: DataTypes.STRING(100),
    allowNull: false,
    comment: '任务名称'
  },
  task_type: {
    type: DataTypes.STRING(50),
    allowNull: true,
    comment: '任务类型'
  },
  coin_amount: {
    type: DataTypes.INTEGER,
    allowNull: false,
    comment: '币数金额'
  },
  coin_type: {
    type: DataTypes.ENUM('reward', 'consume'),
    defaultValue: 'reward',
    allowNull: false,
    comment: '币类型：reward-奖励，consume-消费'
  },
  participation_limit: {
    type: DataTypes.STRING(50),
    allowNull: false,
    defaultValue: '每人每日1次',
    comment: '参与限制'
  },
  description: {
    type: DataTypes.TEXT,
    allowNull: true,
    comment: '描述'
  },
  status: {
    type: DataTypes.ENUM('active', 'inactive'),
    defaultValue: 'active',
    comment: '状态'
  },
  sort_order: {
    type: DataTypes.INTEGER,
    defaultValue: 0,
    comment: '排序'
  },
  created_at: {
    type: DataTypes.DATE,
    defaultValue: DataTypes.NOW,
    comment: '创建时间'
  },
  updated_at: {
    type: DataTypes.DATE,
    defaultValue: DataTypes.NOW,
    onUpdate: DataTypes.NOW,
    comment: '更新时间'
  }
}, {
  tableName: 'booth_tasks',
  timestamps: true,
  createdAt: 'created_at',
  updatedAt: 'updated_at'
});

module.exports = BoothTask;