const { DataTypes } = require('sequelize');
const sequelize = require('../config/db');

const StampRule = sequelize.define('StampRule', {
  id: {
    type: DataTypes.INTEGER,
    autoIncrement: true,
    primaryKey: true
  },
  stamp_target: {
    type: DataTypes.INTEGER,
    allowNull: false,
    defaultValue: 5
  },
  stamp_reward: {
    type: DataTypes.INTEGER,
    allowNull: false,
    defaultValue: 30
  },
  reward_type: {
    type: DataTypes.STRING(50),
    allowNull: false,
    defaultValue: 'only_coin'
  },
  start_time: {
    type: DataTypes.DATE,
    allowNull: false
  },
  end_time: {
    type: DataTypes.DATE,
    allowNull: false
  },
  status: {
    type: DataTypes.STRING(20),
    allowNull: false,
    defaultValue: 'active'
  },
  created_at: {
    type: DataTypes.DATE,
    defaultValue: DataTypes.NOW
  },
  updated_at: {
    type: DataTypes.DATE,
    defaultValue: DataTypes.NOW,
    onUpdate: DataTypes.NOW
  }
}, {
  tableName: 'stamp_rules',
  timestamps: true
});

module.exports = StampRule;