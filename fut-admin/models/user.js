const { DataTypes } = require('sequelize');
const sequelize = require('../config/db');

const User = sequelize.define('User', {
  id: {
    type: DataTypes.INTEGER,
    primaryKey: true,
    autoIncrement: true
  },
  wx_openid: {
    type: DataTypes.STRING(50),
    allowNull: false,
    comment: '微信openid'
  },
  wx_nickname: {
    type: DataTypes.STRING(100),
    allowNull: true,
    comment: '微信昵称'
  },
  wx_avatar: {
    type: DataTypes.STRING(255),
    allowNull: true,
    comment: '微信头像'
  },
  phone: {
    type: DataTypes.STRING(20),
    allowNull: true,
    comment: '手机号'
  },
  id_card: {
    type: DataTypes.STRING(30),
    allowNull: true,
    comment: '身份证号'
  },
  real_name: {
    type: DataTypes.STRING(50),
    allowNull: true,
    comment: '真实姓名'
  },
  user_type: {
    type: DataTypes.ENUM('normal', 'single_day', 'two_day', 'vip', 'staff', 'guest'),
    defaultValue: 'normal',
    comment: '用户类型'
  },
  fut_coin: {
    type: DataTypes.INTEGER,
    defaultValue: 0,
    comment: 'FUT币余额'
  },
  booth_id: {
    type: DataTypes.INTEGER,
    allowNull: true,
    comment: '所属展台ID'
  },
  staff_type: {
    type: DataTypes.ENUM('booth', 'gift_exchange'),
    allowNull: true,
    comment: '工作人员类型：booth=展台工作人员，gift_exchange=礼品兑换工作人员'
  },
  is_active: {
    type: DataTypes.BOOLEAN,
    defaultValue: true,
    comment: '是否活跃'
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
  tableName: 'users',
  timestamps: true,
  createdAt: 'created_at',
  updatedAt: 'updated_at'
});

module.exports = User;