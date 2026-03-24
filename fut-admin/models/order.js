const { DataTypes } = require('sequelize');
const sequelize = require('../config/db');

const Order = sequelize.define('Order', {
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
  order_no: {
    type: DataTypes.STRING(50),
    allowNull: false,
    unique: true,
    comment: '订单号'
  },
  amount: {
    type: DataTypes.INTEGER,
    allowNull: false,
    comment: '订单金额（分）'
  },
  status: {
    type: DataTypes.ENUM('pending', 'paid', 'refunded', 'cancelled', 'verified', 'timeout'),
    defaultValue: 'pending',
    allowNull: false,
    comment: '订单状态'
  },
  pay_type: {
    type: DataTypes.ENUM('wechat', 'alipay', 'gift'),
    allowNull: true,
    comment: '支付方式'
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
    unique: true,
    comment: '票号'
  },
  expire_time: {
    type: DataTypes.DATE,
    allowNull: true,
    comment: '订单过期时间'
  },
  payment_params: {
    type: DataTypes.JSON,
    allowNull: true,
    comment: '统一下单支付参数'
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
  tableName: 'orders',
  timestamps: true,
  createdAt: 'created_at',
  updatedAt: 'updated_at'
});

module.exports = Order;