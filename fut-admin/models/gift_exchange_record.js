const { DataTypes } = require('sequelize');

module.exports = (sequelize) => {
  const GiftExchangeRecord = sequelize.define('GiftExchangeRecord', {
    id: {
      type: DataTypes.INTEGER,
      autoIncrement: true,
      primaryKey: true,
      comment: '兑换记录ID'
    },
    user_id: {
      type: DataTypes.INTEGER,
      allowNull: false,
      comment: '用户ID'
    },
    gift_id: {
      type: DataTypes.INTEGER,
      allowNull: false,
      comment: '礼品ID'
    },
    gift_name: {
      type: DataTypes.STRING(100),
      allowNull: false,
      comment: '礼品名称'
    },
    gift_image: {
      type: DataTypes.STRING(255),
      allowNull: true,
      comment: '礼品图片'
    },
    price: {
      type: DataTypes.INTEGER,
      allowNull: false,
      comment: '兑换价格'
    },
    status: {
      type: DataTypes.ENUM('exchanged', 'cancelled', 'verified'),
      defaultValue: 'exchanged',
      comment: '状态：exchanged-已兑换，cancelled-已取消，verified-已核销'
    },
    verified_by: {
      type: DataTypes.INTEGER,
      allowNull: true,
      comment: '核销人ID（工作人员）'
    },
    verified_at: {
      type: DataTypes.DATE,
      allowNull: true,
      comment: '核销时间'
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
    tableName: 'gift_exchange_records',
    timestamps: true,
    createdAt: 'created_at',
    updatedAt: 'updated_at',
    comment: '礼品兑换记录表'
  });

  return GiftExchangeRecord;
};
