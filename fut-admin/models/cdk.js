const { DataTypes } = require('sequelize');
const sequelize = require('../config/db');

const Cdk = sequelize.define('Cdk', {
  id: {
    type: DataTypes.INTEGER,
    primaryKey: true,
    autoIncrement: true
  },
  cdk_code: {
    type: DataTypes.STRING(20),
    allowNull: false,
    unique: true,
    comment: 'CDK码'
  },
  cdk_type: {
    type: DataTypes.ENUM('fut_coin', 'vip_ticket'),
    defaultValue: 'fut_coin',
    comment: 'CDK类型：fut_coin-FUT币，vip_ticket-VIP票'
  },
  fut_amount: {
    type: DataTypes.INTEGER,
    allowNull: true,
    comment: '包含的FUT币数量'
  },
  ticket_id: {
    type: DataTypes.INTEGER,
    allowNull: true,
    comment: '票种ID'
  },
  seat_type: {
    type: DataTypes.ENUM('media', 'gift', 'mobile'),
    allowNull: true,
    comment: '座位类型：media-媒体票，gift-友情票，mobile-机动票'
  },
  ticket_type: {
    type: DataTypes.ENUM('single_day', 'two_day'),
    allowNull: true,
    comment: '票类型：single_day-单日票，two_day-两日票'
  },
  event_date: {
    type: DataTypes.STRING(50),
    allowNull: true,
    comment: '活动日期（单日票用）'
  },
  seat_number: {
    type: DataTypes.STRING(20),
    allowNull: true,
    comment: '座位号（VIP票绑定座位）'
  },
  name: {
    type: DataTypes.STRING(50),
    allowNull: true,
    comment: '赠票人姓名'
  },
  phone: {
    type: DataTypes.STRING(20),
    allowNull: true,
    comment: '赠票人手机号'
  },
  id_card: {
    type: DataTypes.STRING(20),
    allowNull: true,
    comment: '赠票人身份证号'
  },
  status: {
    type: DataTypes.ENUM('unused', 'used'),
    defaultValue: 'unused',
    comment: '状态：unused-未使用，used-已使用'
  },
  user_id: {
    type: DataTypes.INTEGER,
    allowNull: true,
    comment: '兑换用户ID'
  },
  exchanged_at: {
    type: DataTypes.DATE,
    allowNull: true,
    comment: '兑换时间'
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
  tableName: 'cdks',
  timestamps: true,
  createdAt: 'created_at',
  updatedAt: 'updated_at'
});

module.exports = Cdk;
