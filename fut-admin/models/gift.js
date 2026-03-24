const { DataTypes } = require('sequelize');

module.exports = (sequelize) => {
  const Gift = sequelize.define('Gift', {
    id: {
      type: DataTypes.INTEGER,
      autoIncrement: true,
      primaryKey: true,
      comment: '礼物ID'
    },
    name: {
      type: DataTypes.STRING(100),
      allowNull: false,
      comment: '礼物名称'
    },
    price: {
      type: DataTypes.INTEGER,
      allowNull: false,
      comment: '礼物价格'
    },
    image: {
      type: DataTypes.STRING(255),
      allowNull: true,
      comment: '礼物图片'
    },
    status: {
      type: DataTypes.ENUM('active', 'inactive'),
      defaultValue: 'active',
      comment: '状态：active-上架，inactive-下架'
    },
    exchange_count: {
      type: DataTypes.INTEGER,
      defaultValue: 0,
      comment: '已兑换数量'
    },
    stock: {
      type: DataTypes.INTEGER,
      allowNull: false,
      defaultValue: 0,
      comment: '库存数量'
    },
    created_at: {
      type: DataTypes.DATE,
      allowNull: false,
      comment: '创建时间'
    },
    updated_at: {
      type: DataTypes.DATE,
      allowNull: false,
      comment: '更新时间'
    }
  }, {
    tableName: 'gifts',
    timestamps: true,
    createdAt: 'created_at',
    updatedAt: 'updated_at',
    comment: '礼物表'
  });

  return Gift;
};