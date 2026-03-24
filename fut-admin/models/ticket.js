const { DataTypes } = require('sequelize');
const sequelize = require('../config/db');

const Ticket = sequelize.define('Ticket', {
  id: {
    type: DataTypes.INTEGER,
    primaryKey: true,
    autoIncrement: true
  },
  name: {
    type: DataTypes.STRING(100),
    allowNull: false,
    comment: '票种名称'
  },
  dateRange: {
    type: DataTypes.STRING(200),
    allowNull: false,
    comment: '使用日期范围'
  },
  price: {
    type: DataTypes.INTEGER,
    allowNull: false,
    comment: '票价（分）'
  },
  totalQuantity: {
    type: DataTypes.INTEGER,
    allowNull: false,
    comment: '总票数'
  },
  remainingQuantity: {
    type: DataTypes.INTEGER,
    allowNull: false,
    comment: '剩余票数'
  },
  giftCoins: {
    type: DataTypes.INTEGER,
    allowNull: false,
    comment: '赠送FUT币'
  },
  benefits: {
    type: DataTypes.JSON,
    allowNull: false,
    defaultValue: [],
    comment: '权益列表'
  },
  ticket_type: {
    type: DataTypes.ENUM('normal', 'vip'),
    allowNull: false,
    defaultValue: 'normal',
    comment: '票种类型：normal普通票，vip VIP票'
  },
  sort: {
    type: DataTypes.INTEGER,
    allowNull: false,
    defaultValue: 0,
    comment: '排序值，数值越小排序越靠前'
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
  tableName: 'tickets',
  timestamps: true,
  createdAt: 'created_at',
  updatedAt: 'updated_at'
});

module.exports = Ticket;
