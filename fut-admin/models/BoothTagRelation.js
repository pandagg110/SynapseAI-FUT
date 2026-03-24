const { DataTypes } = require('sequelize');
const sequelize = require('../config/db');

const BoothTagRelation = sequelize.define('BoothTagRelation', {
  id: {
    type: DataTypes.INTEGER,
    primaryKey: true,
    autoIncrement: true
  },
  booth_id: {
    type: DataTypes.INTEGER,
    allowNull: false,
    comment: '展台ID'
  },
  tag_id: {
    type: DataTypes.INTEGER,
    allowNull: false,
    comment: '标签ID'
  },
  created_at: {
    type: DataTypes.DATE,
    defaultValue: DataTypes.NOW,
    comment: '创建时间'
  }
}, {
  tableName: 'booth_tag_relations',
  timestamps: true,
  createdAt: 'created_at',
  updatedAt: false
});

module.exports = BoothTagRelation;