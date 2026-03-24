const { DataTypes } = require('sequelize');
const sequelize = require('../config/db');

const QuestionBank = sequelize.define('QuestionBank', {
  id: {
    type: DataTypes.INTEGER,
    primaryKey: true,
    autoIncrement: true
  },
  question: {
    type: DataTypes.TEXT,
    allowNull: false,
    comment: '题目内容'
  },
  question_type: {
    type: DataTypes.ENUM('single_choice', 'true_false'),
    allowNull: false,
    comment: '题目类型'
  },
  options: {
    type: DataTypes.TEXT,
    allowNull: false,
    comment: '选项列表'
  },
  correct_answer: {
    type: DataTypes.STRING(10),
    allowNull: false,
    comment: '正确答案'
  },
  status: {
    type: DataTypes.ENUM('active', 'inactive'),
    defaultValue: 'active',
    comment: '状态'
  },
  difficulty: {
    type: DataTypes.ENUM('easy', 'medium', 'hard'),
    defaultValue: 'medium',
    comment: '难度等级'
  },
  correct_rate: {
    type: DataTypes.DECIMAL(5, 2),
    defaultValue: 0,
    comment: '正确率'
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
  tableName: 'question_banks',
  timestamps: true,
  createdAt: 'created_at',
  updatedAt: 'updated_at'
});

module.exports = QuestionBank;