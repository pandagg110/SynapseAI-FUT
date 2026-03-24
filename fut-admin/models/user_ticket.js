const { DataTypes } = require('sequelize');
const sequelize = require('../config/db');

const UserTicket = sequelize.define('UserTicket', {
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
  order_id: {
    type: DataTypes.INTEGER,
    allowNull: false,
    comment: '订单ID'
  },
  ticket_id: {
    type: DataTypes.INTEGER,
    allowNull: false,
    comment: '票种ID'
  },
  ticket_info: {
    type: DataTypes.JSON,
    allowNull: false,
    comment: '购票人信息'
  },
  qr_code: {
    type: DataTypes.TEXT,
    allowNull: true,
    comment: '购票二维码'
  },
  qr_code_expire: {
    type: DataTypes.DATE,
    allowNull: true,
    comment: '二维码过期时间'
  },
  status: {
    type: DataTypes.ENUM('valid', 'used', 'expired'),
    defaultValue: 'valid',
    allowNull: false,
    comment: '票状态'
  },
  created_at: {
    type: DataTypes.DATE,
    allowNull: false,
    defaultValue: DataTypes.NOW,
    comment: '创建时间'
  },
  updated_at: {
    type: DataTypes.DATE,
    allowNull: false,
    defaultValue: DataTypes.NOW,
    onUpdate: DataTypes.NOW,
    comment: '更新时间'
  }
}, {
  tableName: 'user_tickets',
  timestamps: true,
  createdAt: 'created_at',
  updatedAt: 'updated_at'
});

module.exports = UserTicket;