const User = require('./user');
const Ticket = require('./ticket');
const FutCoinLog = require('./fut_coin_log');
const Booth = require('./booth');
const BoothTask = require('./booth_task');
const Task = require('./task');
const QuestionBank = require('./question_bank');
const Agenda = require('./agenda');
const Admin = require('./admin');
const StampRule = require('./stamp_rule');
const Order = require('./order');
const UserTicket = require('./user_ticket');
const BoothLocation = require('./boothLocation');
const Gift = require('./gift');
const GiftExchangeRecord = require('./gift_exchange_record');
const Cdk = require('./cdk');
const Seat = require('./seat');
const Refund = require('./refund');
const Blacklist = require('./blacklist');
const TicketTimeSetting = require('./ticket_time_setting');
const BoothTag = require('./BoothTag');
const BoothTagRelation = require('./BoothTagRelation');
const Guide = require('./guide');
// const SmsLog = require('./sms_log');

// 定义模型关系

User.hasMany(FutCoinLog, { foreignKey: 'user_id' });
FutCoinLog.belongsTo(User, { foreignKey: 'user_id' });

Booth.hasMany(FutCoinLog, { foreignKey: 'booth_id' });
FutCoinLog.belongsTo(Booth, { foreignKey: 'booth_id' });

Booth.hasMany(BoothTask, { foreignKey: 'booth_id' });
BoothTask.belongsTo(Booth, { foreignKey: 'booth_id' });

Task.hasMany(FutCoinLog, { foreignKey: 'task_id' });
FutCoinLog.belongsTo(Task, { foreignKey: 'task_id' });

// Order associations
User.hasMany(Order, { foreignKey: 'user_id' });
Order.belongsTo(User, { foreignKey: 'user_id' });

Ticket.hasMany(Order, { foreignKey: 'ticket_id' });
Order.belongsTo(Ticket, { foreignKey: 'ticket_id' });

// UserTicket associations
User.hasMany(UserTicket, { foreignKey: 'user_id' });
UserTicket.belongsTo(User, { foreignKey: 'user_id' });

Ticket.hasMany(UserTicket, { foreignKey: 'ticket_id' });
UserTicket.belongsTo(Ticket, { foreignKey: 'ticket_id' });

Order.hasOne(UserTicket, { foreignKey: 'order_id' });
UserTicket.belongsTo(Order, { foreignKey: 'order_id' });

// 同步模型到数据库
const sequelize = require('../config/db');

// 初始化模型
const GiftModel = Gift(sequelize);
const GiftExchangeRecordModel = GiftExchangeRecord(sequelize);

// GiftExchangeRecord associations (必须在模型初始化之后)
User.hasMany(GiftExchangeRecordModel, { foreignKey: 'user_id' });
GiftExchangeRecordModel.belongsTo(User, { foreignKey: 'user_id' });

// Cdk associations
User.hasMany(Cdk, { foreignKey: 'user_id', as: 'exchangedCdks' });
Cdk.belongsTo(User, { foreignKey: 'user_id', as: 'exchangeUser' });

// Refund associations
User.hasMany(Refund, { foreignKey: 'user_id' });
Refund.belongsTo(User, { foreignKey: 'user_id' });

Ticket.hasMany(Refund, { foreignKey: 'ticket_id' });
Refund.belongsTo(Ticket, { foreignKey: 'ticket_id' });

Order.hasMany(Refund, { foreignKey: 'order_no', sourceKey: 'order_no' });
Refund.belongsTo(Order, { foreignKey: 'order_no', targetKey: 'order_no' });

// SmsLog associations
// User.hasMany(SmsLog, { foreignKey: 'user_id' });
// SmsLog.belongsTo(User, { foreignKey: 'user_id' });

// BoothTag associations
Booth.belongsToMany(BoothTag, {
  through: BoothTagRelation,
  foreignKey: 'booth_id',
  otherKey: 'tag_id',
  as: 'tags'
});

BoothTag.belongsToMany(Booth, {
  through: BoothTagRelation,
  foreignKey: 'tag_id',
  otherKey: 'booth_id',
  as: 'booths'
});

Booth.hasMany(BoothTagRelation, { foreignKey: 'booth_id' });
BoothTagRelation.belongsTo(Booth, { foreignKey: 'booth_id' });

BoothTag.hasMany(BoothTagRelation, { foreignKey: 'tag_id' });
BoothTagRelation.belongsTo(BoothTag, { foreignKey: 'tag_id' });

// 自动创建或更新数据库表结构
sequelize.sync({ alter: true })
  .then(() => {
    console.log('数据库表结构同步成功');
  })
  .catch((error) => {
    console.error('数据库表结构同步失败:', error);
  });

module.exports = {
  User,
  Ticket,
  FutCoinLog,
  Booth,
  BoothTask,
  Task,
  QuestionBank,
  Agenda,
  Admin,
  StampRule,
  Order,
  UserTicket,
  BoothLocation,
  Guide,
  Gift: GiftModel,
  GiftExchangeRecord: GiftExchangeRecordModel,
  Cdk,
  Seat,
  Refund,
  Blacklist,
  TicketTimeSetting,
  BoothTag,
  BoothTagRelation,
  // SmsLog,
  sequelize
};