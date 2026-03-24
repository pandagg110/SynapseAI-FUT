const Router = require('@koa/router');
const { User, Cdk, FutCoinLog, Order, Ticket, Seat, UserTicket } = require('../models');
const { Op } = require('sequelize');

const router = new Router();

// VIP票CDK兑换（需要引入Order模型）
const { Order: OrderModel } = require('../models');

// 兑换CDK（供用户端调用）
router.post('/exchange', async (ctx) => {
  const { user_id } = ctx.state.user;
  const { cdk_code } = ctx.request.body;

  if (!cdk_code) {
    ctx.status = 200;
    ctx.body = {
      code: 400,
      message: 'CDK码不能为空'
    };
    return;
  }
  console.log('兑换CDK', cdk_code)
  try {
    const cdk = await Cdk.findOne({
      where: { cdk_code: cdk_code }
    });

    if (!cdk) {
      ctx.status = 200;
      ctx.body = {
        code: 404,
        message: 'CDK码不存在'
      };
      return;
    }

    if (cdk.status === 'used') {
      ctx.status = 200;
      ctx.body = {
        code: 400,
        message: '该CDK码已被使用'
      };
      return;
    }

    // 检查用户是否为工作人员
    const user = await User.findByPk(user_id);
    if (user.user_type === 'staff') {
      ctx.status = 200;
      ctx.body = {
        code: 400,
        message: '工作人员不能参与FUT币消费'
      };
      return;
    }

    // 对于VIP票CDK，验证用户手机号与赠票信息中的手机号是否一致
    if (cdk.cdk_type === 'vip_ticket' && cdk.phone) {
      if (!user.phone) {
        ctx.status = 200;
        ctx.body = {
          code: 400,
          message: '请先绑定手机号'
        };
        return;
      }
      if (cdk.phone !== user.phone) {
        ctx.status = 200;
        ctx.body = {
          code: 400,
          message: '该兑换码与该手机号不匹配'
        };
        return;
      }
    }

    // 开启事务
    const transaction = await Cdk.sequelize.transaction();

    try {
      // 根据CDK类型处理兑换逻辑
      if (cdk.cdk_type === 'vip_ticket') {
        // VIP票兑换逻辑 - 直接使用CDK中绑定的座位信息
        const seatType = cdk.seat_type;
        const ticketType = cdk.ticket_type;
        const eventDate = cdk.event_date;
        const seatNumber = cdk.seat_number; // CDK已绑定的座位号

        // 生成订单号
        const generateOrderNo = () => {
          const timestamp = Date.now();
          const random = Math.floor(Math.random() * 10000);
          return `VIP${timestamp}${random}`;
        };

        // 解析eventDate，处理不同格式的日期范围
        let validEventDate = eventDate;
        let secondEventDate = '2026-04-09'; // 默认第二日
        
        // 处理两日票的日期解析
        if (ticketType === 'two_day') {
          if (eventDate && eventDate.includes(',')) {
            // 分割日期范围
            const dates = eventDate.split(',').map(date => date.trim());
            if (dates.length >= 2) {
              // 解析第一个日期
              validEventDate = dates[0];
              // 解析第二个日期
              secondEventDate = dates[1];
            }
          } else {
            // 默认日期
            validEventDate = '2026-04-08';
            secondEventDate = '2026-04-09';
          }
        } else {
          // 单日票，确保日期有效
          if (!validEventDate || validEventDate === 'Invalid date') {
            validEventDate = '2026-04-08';
          }
        }
        
        // 更新第一个日期的座位状态
        await Seat.update(
          {
            status: 'sold',
            ticket_type: ticketType
          },
          {
            where: {
              event_date: validEventDate,
              seat_type: seatType,
              seat_number: seatNumber
            },
            transaction
          }
        );

        // 如果是两日票，同时更新第二个日期的座位
        if (ticketType === 'two_day') {
          await Seat.update(
            {
              status: 'sold',
              ticket_type: ticketType
            },
            {
              where: {
                event_date: secondEventDate,
                seat_type: seatType,
                seat_number: seatNumber
              },
              transaction
            }
          );
        }

        // 创建订单
        const order = await Order.create({
          user_id: user_id,
          ticket_id: cdk.ticket_id,
          order_no: generateOrderNo(),
          amount: 0,
          status: 'paid',
          ticket_info: {
            seat_type: seatType,
            ticket_type: ticketType,
            event_date: validEventDate,
            seat_number: seatNumber,
            name: user.wx_nickname,
            phone: user.phone
          },
          pay_type: 'gift',
          created_at: new Date()
        }, { transaction });

        // 创建用户票务记录
        await UserTicket.create({
          user_id: user_id,
          order_id: order.id,
          ticket_id: cdk.ticket_id,
          ticket_info: order.ticket_info,
          qr_code: null,
          qr_code_expire: null,
          status: 'valid'
        }, { transaction });

        // 更新用户为VIP身份
        await user.update({ user_type: 'vip' }, { transaction });

        // 赠送FUT币（从CDK中获取）
        const giftCoins = cdk.fut_amount || 0;
        let remainingCoin = user.fut_coin || 0;
        if (giftCoins > 0) {
          remainingCoin = remainingCoin + giftCoins;
          await user.update({
            fut_coin: remainingCoin
          }, { transaction });

          // 记录FUT币获得日志
          await FutCoinLog.create({
            user_id: user_id,
            type: 'grant',
            amount: giftCoins,
            source: 'vip_ticket_exchange',
            description: 'VIP票兑换赠送FUT币'
          }, { transaction });
        }

        // 更新CDK状态
        await cdk.update({
          status: 'used',
          user_id: user_id,
          exchanged_at: new Date()
        }, { transaction });

        await transaction.commit();

        const seatTypeText = { media: '媒体票', gift: '友情票', mobile: '机动票' };
        const ticketTypeText = { single_day: '单日票', two_day: '两日票' };

        ctx.body = {
          code: 200,
          message: 'VIP票兑换成功',
          data: {
            seat_type: seatTypeText[seatType],
            ticket_type: ticketTypeText[ticketType],
            event_date: validEventDate || '两日票',
            seat_number: seatNumber,
            gift_coins: giftCoins,
            remaining_coin: remainingCoin
          }
        };
      } else {
        // 原有FUT币兑换逻辑
        // 更新CDK状态
        await cdk.update({
          status: 'used',
          user_id: user_id,
          exchanged_at: new Date()
        }, { transaction });

        // 增加用户FUT币
        const newFutCoin = (user.fut_coin || 0) + cdk.fut_amount;
        await user.update({
          fut_coin: newFutCoin
        }, { transaction });

        // 记录FUT币获得日志
        await FutCoinLog.create({
          user_id: user_id,
          type: 'grant',
          amount: cdk.fut_amount,
          source: 'cdk_exchange',
          description: 'CDK兑换'
        }, { transaction });

        await transaction.commit();

        ctx.body = {
          code: 200,
          message: '兑换成功',
          data: {
            fut_amount: cdk.fut_amount,
            remaining_coin: newFutCoin
          }
        };
      }
    } catch (error) {
      await transaction.rollback();
      throw error;
    }
  } catch (error) {
    console.error('兑换CDK失败:', error);
    ctx.status = 200;
    ctx.body = {
      code: 500,
      message: '兑换CDK失败'
    };
  }
});

module.exports = router.routes();
