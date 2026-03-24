const { DataTypes } = require('sequelize');
const sequelize = require('../config/db');

const SmsLog = sequelize.define('SmsLog', {
  id: {
    type: DataTypes.INTEGER,
    primaryKey: true,
    autoIncrement: true
  },
  user_id: {
    type: DataTypes.INTEGER,
    allowNull: true,
    comment: '用户ID'
  },
  phone: {
    type: DataTypes.STRING(20),
    allowNull: false,
    comment: '手机号'
  },
  content: {
    type: DataTypes.TEXT,
    allowNull: false,
    comment: '短信内容'
  },
  status: {
    type: DataTypes.ENUM('success', 'failed'),
    allowNull: false,
    default: 'success',
    comment: '发送状态'
  },
  error_message: {
    type: DataTypes.TEXT,
    allowNull: true,
    comment: '错误信息'
  },
  created_at: {
    type: DataTypes.DATE,
    allowNull: false,
    defaultValue: DataTypes.NOW,
    comment: '发送时间'
  }
}, {
  tableName: 'sms_logs',
  timestamps: true,
  createdAt: 'created_at',
  updatedAt: false
});

module.exports = SmsLog;