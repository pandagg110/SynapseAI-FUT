const { DataTypes } = require('sequelize');
const sequelize = require('../config/db');

const TicketTimeSetting = sequelize.define('TicketTimeSetting', {
  id: {
    type: DataTypes.INTEGER,
    primaryKey: true,
    autoIncrement: true
  },
  sale_start_time: {
    type: DataTypes.DATE,
    allowNull: false,
    comment: '售票开始时间'
  },
  sale_end_time: {
    type: DataTypes.DATE,
    allowNull: false,
    comment: '售票结束时间'
  },
  refund_start_time: {
    type: DataTypes.DATE,
    allowNull: false,
    comment: '退票开始时间'
  },
  refund_end_time: {
    type: DataTypes.DATE,
    allowNull: false,
    comment: '退票结束时间'
  },
  refund_discount_start_time: {
    type: DataTypes.DATE,
    allowNull: true,
    comment: '退票折扣开始时间'
  },
  refund_discount_percentage: {
    type: DataTypes.INTEGER,
    allowNull: true,
    comment: '退票折扣比例（%）'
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
  tableName: 'ticket_time_settings',
  timestamps: true,
  createdAt: 'created_at',
  updatedAt: 'updated_at'
});

module.exports = TicketTimeSetting;