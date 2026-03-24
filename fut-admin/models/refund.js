const { DataTypes } = require('sequelize');
const sequelize = require('../config/db');

const Refund = sequelize.define('Refund', {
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
  ticket_id: {
    type: DataTypes.INTEGER,
    allowNull: false,
    comment: '票种ID'
  },
  refund_no: {
    type: DataTypes.STRING(50),
    allowNull: false,
    unique: true,
    comment: '退款单号'
  },
  order_no: {
    type: DataTypes.STRING(50),
    allowNull: false,
    comment: '订单号'
  },
  amount: {
    type: DataTypes.INTEGER,
    allowNull: false,
    comment: '订单金额（分）'
  },
  refund_amount: {
    type: DataTypes.INTEGER,
    allowNull: false,
    comment: '退款金额（分）'
  },
  status: {
    type: DataTypes.ENUM('success', 'failed'),
    allowNull: false,
    comment: '退款状态'
  },
  transaction_id: {
    type: DataTypes.STRING(100),
    allowNull: true,
    comment: '支付平台交易ID'
  },
  ticket_info: {
    type: DataTypes.JSON,
    allowNull: false,
    comment: '购票人信息'
  },
  seat_number: {
    type: DataTypes.STRING(20),
    allowNull: true,
    comment: '座位号'
  },
  ticket_code: {
    type: DataTypes.STRING(20),
    allowNull: true,
    comment: '票号'
  },
  fail_message: {
    type: DataTypes.JSON,
    allowNull: true,
    comment: '退款失败信息'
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
  tableName: 'refunds',
  timestamps: true,
  createdAt: 'created_at',
  updatedAt: 'updated_at'
});

module.exports = Refund;