const { DataTypes } = require('sequelize');
const sequelize = require('../config/db');

const Agenda = sequelize.define('Agenda', {
  id: {
    type: DataTypes.INTEGER,
    primaryKey: true,
    autoIncrement: true
  },
  title: {
    type: DataTypes.STRING(255),
    allowNull: false,
    comment: '议程标题'
  },
  speaker: {
    type: DataTypes.STRING(100),
    allowNull: true,
    comment: '演讲嘉宾'
  },
  start_time: {
    type: DataTypes.DATE,
    allowNull: false,
    comment: '开始时间'
  },
  end_time: {
    type: DataTypes.DATE,
    allowNull: false,
    comment: '结束时间'
  },
  location: {
    type: DataTypes.STRING(255),
    allowNull: true,
    comment: '地点'
  },
  description: {
    type: DataTypes.TEXT,
    allowNull: true,
    comment: '描述'
  },
  day: {
    type: DataTypes.INTEGER,
    allowNull: false,
    comment: '天数（1或2）'
  },
  first_day_image: {
    type: DataTypes.STRING(255),
    allowNull: true,
    comment: '第一天议程图片'
  },
  second_day_image: {
    type: DataTypes.STRING(255),
    allowNull: true,
    comment: '第二天议程图片'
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
  tableName: 'agendas',
  timestamps: true,
  createdAt: 'created_at',
  updatedAt: 'updated_at'
});

module.exports = Agenda;