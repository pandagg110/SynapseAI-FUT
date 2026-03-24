const { DataTypes } = require('sequelize');
const sequelize = require('../config/db');

const Booth = sequelize.define('Booth', {
  id: {
    type: DataTypes.INTEGER,
    primaryKey: true,
    autoIncrement: true
  },
  name: {
    type: DataTypes.STRING(100),
    allowNull: false,
    comment: '展台名称'
  },
  code: {
    type: DataTypes.STRING(20),
    allowNull: false,
    comment: '展台编号'
  },
  location: {
    type: DataTypes.STRING(255),
    allowNull: true,
    comment: '位置'
  },
  description: {
    type: DataTypes.TEXT,
    allowNull: true,
    comment: '描述'
  },
  is_checkpoint: {
    type: DataTypes.BOOLEAN,
    defaultValue: false,
    comment: '是否集章点'
  },
  daily_coin_limit: {
    type: DataTypes.INTEGER,
    defaultValue: 1000,
    comment: '每日发币上限'
  },
  image: {
    type: DataTypes.STRING(255),
    allowNull: true,
    comment: '展台图片'
  },
  size: {
    type: DataTypes.ENUM('3x3', '6x3', '10x10'),
    allowNull: true,
    comment: '展台尺寸'
  },

  is_hot: {
    type: DataTypes.BOOLEAN,
    defaultValue: false,
    comment: '是否热门展台'
  },

  status: {
    type: DataTypes.ENUM('active', 'inactive'),
    defaultValue: 'active',
    comment: '状态'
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
  tableName: 'booths',
  timestamps: true,
  createdAt: 'created_at',
  updatedAt: 'updated_at'
});

module.exports = Booth;