const { DataTypes } = require('sequelize');
const sequelize = require('../config/db');

const Seat = sequelize.define('Seat', {
  id: {
    type: DataTypes.INTEGER,
    primaryKey: true,
    autoIncrement: true
  },
  seat_number: {
    type: DataTypes.STRING(20),
    allowNull: false,
    comment: '座位号'
  },
  event_date: {
    type: DataTypes.DATEONLY,
    allowNull: false,
    comment: '活动日期'
  },
  ticket_type: {
    type: DataTypes.ENUM('single_day', 'two_day', 'gift'),
    allowNull: false,
    comment: '票种类型：single_day单日票，two_day两日票，gift赠票'
  },
  seat_type: {
    type: DataTypes.ENUM('media', 'gift', 'mobile', 'normal'),
    allowNull: false,
    defaultValue: 'normal',
    comment: '座位类型：media媒体票，gift赠票，mobile机动票，normal普通票'
  },
  status: {
    type: DataTypes.ENUM('available', 'sold', 'reserved', 'gift', 'checked'),
    defaultValue: 'available',
    allowNull: false,
    comment: '座位状态：available可用，sold已售，reserved预留，gift已赠票(CDK已生成)，checked已核销'
  },
  order_id: {
    type: DataTypes.INTEGER,
    allowNull: true,
    comment: '关联订单ID'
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
  tableName: 'seats',
  timestamps: true,
  createdAt: 'created_at',
  updatedAt: 'updated_at'
});

module.exports = Seat;
