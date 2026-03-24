const Router = require('@koa/router');
const { Ticket, Order, User, UserTicket, Seat, Refund, FutCoinLog } = require('../models');
const { Op } = require('sequelize');
const crypto = require('crypto');
const axios = require('axios');
const QRCode = require('qrcode');
const dayjs = require('../utils/shanghaiDayjs');

/** 退款分界：字符串为东八区墙钟 YYYY-MM-DD HH:mm:ss（见 utils/shanghaiDayjs.js） */
// 4月1日24:00前，全额退款
const REFUND_FULL_END = dayjs('2026-04-02 00:00:00');
// 4月2日00:00到4月7日12:00前，退50%
const REFUND_HALF_END = dayjs('2026-04-07 12:00:00');
// 4月7日12:00后，不允许退款

const router = new Router();

// 初始化票务数据
const initializeTickets = async () => {
  const existingTickets = await Ticket.count();
  if (existingTickets === 0) {
    const tickets = [
      {
        name: '单日票· 第一日',
        dateRange: '2026年4月8日',
        price: 48900,
        totalQuantity: 1000,
        remainingQuantity: 1000,
        giftCoins: 80,
        benefits: ['80FUT币']
      },
      {
        name: '单日票· 第二日',
        dateRange: '2026年4月9日',
        price: 48900,
        totalQuantity: 1000,
        remainingQuantity: 1000,
        giftCoins: 80,
        benefits: ['80FUT币']
      },
      {
        name: '两日通票',
        dateRange: '2026年4月8日-4月9日',
        price: 89900,
        totalQuantity: 1000,
        remainingQuantity: 1000,
        giftCoins: 130,
        benefits: ['130FUT币', 'VIP通道权益', '限定周边礼包']
      }
    ];
    await Ticket.bulkCreate(tickets);
  }
};

// 调用初始化函数
initializeTickets();

// 生成订单号（缩短到13位）
const generateOrderNo = () => {
  // 使用base62编码（0-9a-zA-Z）更高效地压缩数据
  const base62 = '0123456789ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz';
  
  // 获取时间戳（取最近的30位，减少位数）
  const timestamp = Date.now() % 10000000000; // 10位数字
  const random = Math.floor(Math.random() * 10000); // 4位数字
  
  // 转换为base62编码
  const toBase62 = (num) => {
    if (typeof num !== 'number' || isNaN(num)) {
      return '0';
    }
    let result = '';
    while (num > 0) {
      const index = num % 62;
      if (index < 0 || index >= base62.length) {
        return result || '0';
      }
      result = base62[index] + result;
      num = Math.floor(num / 62);
    }
    return result || '0';
  };
  
  const base62Timestamp = String(toBase62(timestamp)).padStart(6, '0');
  const base62Random = String(toBase62(random)).padStart(5, '0');
  
  // 前缀使用F（1位），时间戳6位，随机数5位，共12位，再加一位校验码
  const baseOrderNo = `F${base62Timestamp}${base62Random}`;
  
  // 计算简单校验码（取字符和的模62）
  const checksum = baseOrderNo.split('').reduce((sum, char) => {
    const idx = base62.indexOf(char);
    return sum + (idx >= 0 ? idx : 0);
  }, 0) % 62;
  const checksumChar = base62[checksum] || '0';
  
  return baseOrderNo + checksumChar;
};

// 生成票号
const generateTicketCode = () => {
  const base62 = '0123456789ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghjklmnopqrstuvwxyz';
  const timestamp = Date.now() % 10000000000;
  const random = Math.floor(Math.random() * 10000000000);
  
  // 转换为base62
  const toBase62 = (num) => {
    if (typeof num !== 'number' || isNaN(num)) {
      return '0';
    }
    let result = '';
    while (num > 0) {
      const index = num % 62;
      if (index < 0 || index >= base62.length) {
        return result || '0';
      }
      result = base62[index] + result;
      num = Math.floor(num / 62);
    }
    return result || '0';
  };
  
  const base62Timestamp = String(toBase62(timestamp)).padStart(6, '0');
  const base62Random = String(toBase62(random)).padStart(5, '0');
  
  // 前缀使用T（票Ticket），时间戳6位，随机数5位，共12位
  const baseTicketCode = `T${base62Timestamp}${base62Random}`;
  
  // 计算校验码
  const checksum = baseTicketCode.split('').reduce((sum, char) => {
    const idx = base62.indexOf(char);
    return sum + (idx >= 0 ? idx : 0);
  }, 0) % 62;
  const checksumChar = base62[checksum] || '0';
  
  return baseTicketCode + checksumChar;
};

// 生成二维码数据
const generateQRCode = async (orderNo) => {
  // 只放订单号字符串
  const qrCodeExpire = dayjs().add(60, 'second').valueOf(); // 60秒过期
  return await QRCode.toDataURL(orderNo + '-' + qrCodeExpire);
};

// 获取票务列表（小程序用）
router.get('/list', async (ctx) => {
  try {
    const tickets = await Ticket.findAll({
      order: [['sort', 'ASC']]
    });

    // 统计普通座位（seat_type='normal'），不区分ticket_type
    // 4月8日普通座位总数
    const normalSeats8 = await Seat.count({
      where: {
        event_date: '2026-04-08',
        seat_type: 'normal'
      }
    });
    // 4月9日普通座位总数
    const normalSeats9 = await Seat.count({
      where: {
        event_date: '2026-04-09',
        seat_type: 'normal'
      }
    });
    // 4月8日普通座位可用库存
    const normalAvailable8 = await Seat.count({
      where: {
        event_date: '2026-04-08',
        seat_type: 'normal',
        status: 'available'
      }
    });
    // 4月9日普通座位可用库存
    const normalAvailable9 = await Seat.count({
      where: {
        event_date: '2026-04-09',
        seat_type: 'normal',
        status: 'available'
      }
    });

    // 统计两日票：4月8日和4月9日都有相同座位号的普通座位
    const twoDaySeats8 = await Seat.findAll({
      where: {
        event_date: '2026-04-08',
        seat_type: 'normal'
      },
      attributes: ['seat_number'],
      raw: true
    });
    const twoDaySeats9 = await Seat.findAll({
      where: {
        event_date: '2026-04-09',
        seat_type: 'normal'
      },
      attributes: ['seat_number'],
      raw: true
    });
    // 两日票可用库存（两天都有可用座位）
    const twoDayAvailable8 = await Seat.findAll({
      where: {
        event_date: '2026-04-08',
        seat_type: 'normal',
        status: 'available'
      },
      attributes: ['seat_number'],
      raw: true
    });
    const twoDayAvailable9 = await Seat.findAll({
      where: {
        event_date: '2026-04-09',
        seat_type: 'normal',
        status: 'available'
      },
      attributes: ['seat_number'],
      raw: true
    });

    // 取两天的交集计算两日票总数
    const twoDaySeatNumbers8 = new Set(twoDaySeats8.map(s => s.seat_number));
    const twoDayTotal = twoDaySeats9.filter(s => twoDaySeatNumbers8.has(s.seat_number)).length;

    // 取两天的交集计算两日票可用库存
    const twoDayAvailNumbers8 = new Set(twoDayAvailable8.map(s => s.seat_number));
    const twoDayAvailable = twoDayAvailable9.filter(s => twoDayAvailNumbers8.has(s.seat_number)).length;

    // 将库存信息和票种类型附加到票种数据中
    const ticketsWithStock = tickets.map(ticket => {
      const ticketData = ticket.toJSON();
      const dateRange = ticket.dateRange || '';

      if (dateRange === '2026年4月8日') {
        // 4月8日单日票
        ticketData.normalTotal = normalSeats8;
        ticketData.normalStock = normalAvailable8;
        ticketData.ticket_type = 'single_day';
      } else if (dateRange === '2026年4月9日') {
        // 4月9日单日票
        ticketData.normalTotal = normalSeats9;
        ticketData.normalStock = normalAvailable9;
        ticketData.ticket_type = 'single_day';
      } else if (dateRange.includes('4月8日') && dateRange.includes('4月9日')) {
        // 两日通票
        ticketData.normalTotal = twoDayTotal;
        ticketData.normalStock = twoDayAvailable;
        ticketData.ticket_type = 'two_day';
      } else {
        ticketData.normalTotal = 0;
        ticketData.normalStock = 0;
        ticketData.ticket_type = 'single_day'; // 默认单日票
      }
      return ticketData;
    });

    ctx.body = {
      code: 200,
      message: '获取票务列表成功',
      data: ticketsWithStock
    };
  } catch (error) {
    console.error('获取票务列表失败:', error);
    ctx.status = 200;
    ctx.body = {
      code: 500,
      message: '获取票务列表失败'
    };
  }
});

// 创建订单
router.post('/create-order', async (ctx) => {
  const { user_id } = ctx.state.user;
  const { ticket_id, ticket_info } = ctx.request.body;

  try {
    // 检查是否到了开始售票时间
    // const now = dayjs();
    // const saleStartTime = dayjs('2026-03-23 18:00:00'); // 开始售票时间
    // console.log('检查是否到了开始售票时间', now, saleStartTime, now < saleStartTime, now < saleStartTime2)
    // if (now < saleStartTime) {
    //   ctx.status = 200;
    //   ctx.body = {
    //     code: 400,
    //     data: {
    //       now,
    //       saleStartTime
    //     },
    //     message: '售票尚未开始，请在规定时间内购票'
    //   };
    //   return;
    // }

    // 开始事务
    const transaction = await Ticket.sequelize.transaction();

    try {
      // 查找票务信息（加锁）
      const ticket = await Ticket.findByPk(ticket_id, {
        transaction,
        lock: transaction.LOCK.UPDATE
      });
      
      if (!ticket) {
        await transaction.rollback();
        ctx.status = 200;
        ctx.body = {
          code: 404,
          message: '票务不存在'
        };
        return;
      }
      
      // // 检查用户是否已经购买了其他类型的票
      // const existingUserTickets = await UserTicket.findAll({
      //   where: { user_id },
      //   include: [{ model: Order, where: { status: 'paid' } }],
      //   transaction
      // });
      
      // // 确定当前票的类型
      // let currentTicketType = 'single_day';
      // if (ticket.name === '两日通票') {
      //   currentTicketType = 'two_day';
      // }
      
      // // 检查是否已经购买了其他类型的票
      // for (const existingTicket of existingUserTickets) {
      //   let existingTicketType = 'single_day';
      //   if (existingTicket.Ticket && existingTicket.Ticket.name === '两日通票') {
      //     existingTicketType = 'two_day';
      //   }
        
      //   if (existingTicketType !== currentTicketType) {
      //     await transaction.rollback();
      //     ctx.status = 200;
      //     ctx.body = {
      //       code: 400,
      //       message: currentTicketType === 'single_day' ? '抱歉，系统监测到您已购买双日票，如需购买单日票，请退票后再次购买' : '抱歉，系统监测到您已购买单日票，如需购买双日票，请退票后再次购买'
      //     };
      //     return;
      //   }
      // }
      
      // 检查库存（从座位表计算）
      const dateRange = ticket.dateRange || '';
      let availableSeatsCount = 0;
      
      // 解析日期范围 2026年4月8日-4月9日
      if (dateRange.includes('至') || dateRange.includes('-')) {
        // 两日票
        const dates = dateRange.split(/至|-|,/).map(d => d.trim());
        if (dates.length >= 2) {
          // 解析日期格式："2026年4月8日" -> "2026-04-08"
          const parsedDates = [];
          let match = dates[0].match(/(\d{4})年(\d{1,2})月(\d{1,2})日/);
          if (match) {
            const [, year, month, day] = match;
            parsedDates[0] = `${year}-${String(month).padStart(2, '0')}-${String(day).padStart(2, '0')}`;
            match = dates[1].match(/(\d{1,2})月(\d{1,2})日/);
            if (match) {
              const [, month, day] = match;
              parsedDates[1] = `${year}-${String(month).padStart(2, '0')}-${String(day).padStart(2, '0')}`;
            }
          }
          
          console.log('解析后的日期:', parsedDates);
          // 查找两天都有相同座位号的可用座位
          const seats1 = await Seat.findAll({
            where: {
              event_date: parsedDates[0],
              status: 'available',
              seat_type: 'normal'
            },
            attributes: ['seat_number'],
            order: [['id', 'ASC']],
            transaction
          });
          
          const seats2 = await Seat.findAll({
            where: {
              event_date: parsedDates[1],
              status: 'available',
              seat_type: 'normal'
            },
            attributes: ['seat_number'],
            order: [['id', 'ASC']],
            transaction
          });
          
          const seatNumbers1 = new Set(seats1.map(s => s.seat_number));
          availableSeatsCount = seats2.filter(s => seatNumbers1.has(s.seat_number)).length;
          console.log('可用座位数量:', availableSeatsCount);
        }
      } else {
        // 单日票
        const match = dateRange.match(/(\d{4})年(\d{1,2})月(\d{1,2})日/);
        if (match) {
          const [, year, month, day] = match;
          const eventDate = `${year}-${String(month).padStart(2, '0')}-${String(day).padStart(2, '0')}`;
          
          availableSeatsCount = await Seat.count({
            where: {
              event_date: eventDate,
              status: 'available',
              seat_type: 'normal'
            },
            transaction
          });
        }
      }
      
      if (availableSeatsCount <= 0) {
        await transaction.rollback();
        ctx.status = 200;
        ctx.body = {
          code: 400,
          message: '票务已售罄'
        };
        return;
      }
      
      console.log('可用座位数量:', availableSeatsCount);
      
      // 解析日期范围，确定票种类型和活动日期
      let ticketType = 'single_day'; // 默认单日票
      let eventDates = [];
      
      // 解析日期范围（格式如："2026年4月8日" 或 "2026年4月8日-4月9日"）
      if (dateRange.includes('至') || dateRange.includes('-')) {
        const dates = dateRange.split(/至|-|,/).map(d => d.trim());
        if (dates.length >= 2) {
          ticketType = 'two_day';
          // 解析日期格式："2026年4月8日" -> "2026-04-08"
          let match = dates[0].match(/(\d{4})年(\d{1,2})月(\d{1,2})日/);
          if (match) {
            const [, year, month, day] = match;
            eventDates[0] = `${year}-${String(month).padStart(2, '0')}-${String(day).padStart(2, '0')}`;
            match = dates[1].match(/(\d{1,2})月(\d{1,2})日/);
            if (match) {
              const [, month, day] = match;
              eventDates[1] = `${year}-${String(month).padStart(2, '0')}-${String(day).padStart(2, '0')}`;
            }
          }
        } else {
          // 解析单个日期
          const match = dates[0].match(/(\d{4})年(\d{1,2})月(\d{1,2})日/);
          if (match) {
            const [, year, month, day] = match;
            eventDates = [`${year}-${String(month).padStart(2, '0')}-${String(day).padStart(2, '0')}`];
          } else {
            eventDates = [dates[0]];
          }
        }
      } else {
        // 解析单个日期
        const match = dateRange.match(/(\d{4})年(\d{1,2})月(\d{1,2})日/);
        if (match) {
          const [, year, month, day] = match;
          eventDates = [`${year}-${String(month).padStart(2, '0')}-${String(day).padStart(2, '0')}`];
        } else {
          eventDates = [dateRange.trim()];
        }
      }
      
      console.log('票种类型:', ticketType, '活动日期:', eventDates);
      
      // 锁定座位
      let seatNumber = null;
      let lockedSeats = [];
      
      if (eventDates.length > 0) {
        if (ticketType === 'two_day' && eventDates.length >= 2) {
          // 两日票：查找两日同时空余的座位（只分配普通座位）
          const [date1, date2] = eventDates;
          
          // 查找两天都是available的座位号（只查询普通座位）
          const availableSeats1 = await Seat.findAll({
            where: {
              event_date: date1,
              status: 'available',
              seat_type: 'normal'
            },
            attributes: ['seat_number'],
            transaction
          });
          
          const availableSeats2 = await Seat.findAll({
            where: {
              event_date: date2,
              status: 'available',
              seat_type: 'normal'
            },
            attributes: ['seat_number'],
            transaction
          });
          
          const seatNumbers1 = availableSeats1.map(s => s.seat_number);
          const seatNumbers2 = availableSeats2.map(s => s.seat_number);
          
          // 找出两天都空余的座位号
          const commonSeats = seatNumbers1.filter(s => seatNumbers2.includes(s));
          
          // 按座位号排序（从前往后）
          commonSeats.sort();
          
          if (commonSeats.length > 0) {
            seatNumber = commonSeats[0];
            console.log('锁定两日票座位:', seatNumber, '日期:', date1, date2);
            
            // 锁定两天的座位（只锁定普通座位）
            await Seat.update(
              { status: 'reserved', order_id: null },
              {
                where: {
                  seat_number: seatNumber,
                  event_date: date1,
                  status: 'available',
                  seat_type: 'normal'
                },
                transaction
              }
            );
            
            await Seat.update(
              { status: 'reserved', order_id: null },
              {
                where: {
                  seat_number: seatNumber,
                  event_date: date2,
                  status: 'available',
                  seat_type: 'normal'
                },
                transaction
              }
            );
            
            lockedSeats = [
              { seat_number: seatNumber, event_date: date1 },
              { seat_number: seatNumber, event_date: date2 }
            ];
          }
        } else {
          // 单日票：从编号前面开始往后查找，找最近的空位（只分配普通座位）
          const eventDate = eventDates[0];
          
          // 查找当天可用座位，按ID号排序（只查询普通座位）
          const availableSeats = await Seat.findAll({
            where: {
              event_date: eventDate,
              status: 'available',
              seat_type: 'normal'
            },
            order: [['id', 'ASC']],
            transaction
          });
          
          if (availableSeats.length > 0) {
            seatNumber = availableSeats[0].seat_number;
            console.log('锁定单日票座位:', seatNumber, '日期:', eventDate);
            
            // 锁定座位
            await Seat.update(
              { status: 'reserved', order_id: null },
              {
                where: {
                  id: availableSeats[0].id,
                  status: 'available'
                },
                transaction
              }
            );
            
            lockedSeats = [{ seat_number: seatNumber, event_date: eventDate }];
          }
        }
      }
      
      // 生成订单号
      const orderNo = generateOrderNo();
      
      // 生成票号
      const ticketCode = generateTicketCode();
      
      // 计算过期时间（1分钟后）
      const expireTime = dayjs().add(1, 'minute').valueOf();
      ticket_info.seat_number = seatNumber;
      console.log('创建订单过期时间', dayjs(), expireTime)
      
      // 创建订单
      const order = await Order.create({
        user_id,
        ticket_id,
        order_no: orderNo,
        amount: ticket.price,
        status: 'pending',
        ticket_info,
        seat_number: seatNumber,
        ticket_code: ticketCode,
        expire_time: expireTime
      }, { transaction });
      
      // 更新已锁定座位的order_id和状态为reserved（预留）
      if (lockedSeats.length > 0) {
        await Seat.update(
          { order_id: order.id, status: 'reserved' },
          {
            where: {
              seat_number: seatNumber,
              event_date: { [Op.in]: lockedSeats.map(s => s.event_date) }
            },
            transaction
          }
        );
      }
      
      // 提交事务
      await transaction.commit();
      
      ctx.body = {
        code: 200,
        message: '创建订单成功',
        data: {
          order_id: order.id,
          order_no: order.order_no,
          amount: order.amount,
          ticket_name: ticket.name,
          seat_number: seatNumber,
          ticket_code: ticketCode,
          expire_time: expireTime
        }
      };
    } catch (error) {
      // 回滚事务
      await transaction.rollback();
      throw error;
    }
  } catch (error) {
    console.error('创建订单失败:', error);
    ctx.status = 200;
    ctx.body = {
      code: 500,
      message: '创建订单失败'
    };
  }
});

// 微信支付（统一下单）
router.post('/wechat-pay', async (ctx) => {
  const { order_id, openid } = ctx.request.body;
  
  try {
    // 查找订单
    const order = await Order.findByPk(order_id);
    if (!order) {
      ctx.status = 200;
      ctx.body = {
        code: 404,
        message: '订单不存在'
      };
      return;
    }
    
    // 检查订单状态
    if (order.status !== 'pending') {
      ctx.status = 200;
      ctx.body = {
        code: 400,
        message: '订单状态不正确'
      };
      return;
    }
    
    // 检查订单是否过期
    try {
      const now = dayjs();
      // 只有当order对象有expire_time属性时才进行过期检查
      if (order.expire_time && now > order.expire_time) {
        // 开始事务
        const transaction = await Order.sequelize.transaction();
        
        try {
          // 异步调用微信支付关闭订单接口，不等待返回结果
          const closeOrderUrl = 'https://api.weixin.qq.com/_/pay/closeorder';
          const params = {
            sub_mch_id: process.env.WECHAT_PAY_MCH_ID,
            out_trade_no: order.order_no
          };
          
          // 异步执行，不等待结果
          axios.post(closeOrderUrl, params, {
            headers: {
              'Content-Type': 'application/json'
            }
          }).catch(error => {
            console.error('关闭微信订单失败:', error);
          });
          
          // 查找票务信息（加锁）
          const ticket = await Ticket.findByPk(order.ticket_id, {
            transaction,
            lock: transaction.LOCK.UPDATE
          });
          
          if (ticket) {
            // 释放库存
            await ticket.update({
              remainingQuantity: ticket.remainingQuantity + 1
            }, { transaction });
          }
          
          // 释放座位
          if (order.seat_number) {
            await Seat.update(
              { status: 'available', order_id: null },
              {
                where: {
                  order_id: order.id,
                  seat_number: order.seat_number
                },
                transaction
              }
            );
          }
          
          // 更新订单状态为timeout
          await order.update({ status: 'timeout' }, { transaction });
          
          // 提交事务
          await transaction.commit();
          
          ctx.status = 200;
          ctx.body = {
            code: 400,
            message: '订单已过期'
          };
          return;
        } catch (error) {
          // 回滚事务
          await transaction.rollback();
          console.error('处理过期订单失败:', error);
          ctx.status = 200;
          ctx.body = {
            code: 500,
            message: '处理订单失败'
          };
          return;
        }
      }
    } catch (error) {
      // 如果expire_time字段不存在或其他错误，跳过过期检查
      console.warn('跳过过期检查:', error.message);
    }
    
    // 查找票务信息
    const ticket = await Ticket.findByPk(order.ticket_id);
    
    // 调用微信支付统一下单接口
    const unifiedOrderUrl = 'https://api.weixin.qq.com/_/pay/unifiedorder';
    // 确保IP地址格式正确
    let clientIp = ctx.ip;
    if (clientIp.startsWith('::ffff:')) {
      clientIp = clientIp.substring(7);
    }
    const params = {
      body: ticket.name,
      openid: openid,
      out_trade_no: order.order_no,
      spbill_create_ip: clientIp,
      env_id: process.env.WECHAT_CLOUD_ENV_ID, // 云托管环境ID
      sub_mch_id: process.env.WECHAT_PAY_MCH_ID, // 子商户号
      total_fee: order.amount, // 金额（元）
      callback_type: 2, // 2 云托管
      container: {
        service: process.env.WECHAT_PAY_SERVICE_NAME, // 服务名称
        path: '/api/ticket/pay-callback' // 回调路径
      }
    };
    
    const response = await axios.post(unifiedOrderUrl, params, {
      headers: {
        'Content-Type': 'application/json'
      }
    });
    console.log('统一下单参数:', params);
    const data = response.data;
    const respdata = data.respdata;
    console.log('统一下单响应:', data);
    if (data.errcode === 0 && respdata.return_code === 'SUCCESS' && respdata.result_code === 'SUCCESS') {
      // 保存支付参数到订单
      await order.update({
        payment_params: respdata.payment
      });
      
      ctx.body = {
        code: 200,
        message: '获取支付参数成功',
        data: respdata.payment
      };
    } else {
      ctx.status = 200;
      ctx.body = {
        code: 400,
        message: response.data.return_msg || '统一下单失败'
      };
    }
  } catch (error) {
    console.error('获取支付参数失败:', error);
    ctx.status = 200;
    ctx.body = {
      code: 500,
      message: '获取支付参数失败'
    };
  }
});

// 支付回调
router.post('/pay-callback', async (ctx) => {
  try {
    // 解析微信支付回调数据
    const { out_trade_no } = ctx.request.body;
    console.log('支付回调数据:', out_trade_no);
    
    // 查找订单
    const order = await Order.findOne({ where: { order_no: out_trade_no } });
    console.log('支付回调数据 订单:', order);
    if (!order) {
      console.error('订单不存在:', out_trade_no);
      // 即使订单不存在也返回成功，避免微信重复回调
      ctx.body = {
        code: 200,
        message: '订单不存在',
        data: {}
      };
      return;
    }
    
    // 检查订单状态
    if (order.status === 'paid') {
      console.log('订单已支付:', out_trade_no);
      ctx.body = {
        code: 200,
        message: '订单已支付',
        data: {}
      };
      return;
    }

    // 调用微信支付查询订单接口
    const queryOrderUrl = 'https://api.weixin.qq.com/_/pay/queryorder';
    const params = {
      sub_mch_id: process.env.WECHAT_PAY_MCH_ID,
      out_trade_no: out_trade_no
    };
    const response = await axios.post(queryOrderUrl, params, {
      headers: {
        'Content-Type': 'application/json'
      }
    });

    const data = response.data;
    const respdata = data.respdata;
    console.log('微信支付查询:', respdata);
    if (data.errcode === 0 && respdata.return_code === 'SUCCESS' && respdata.result_code === 'SUCCESS') {
      const transaction_id = respdata.transaction_id;
      console.log('开始处理支付回调，订单号:', order.order_no);
      console.log('订单信息:', order);
      // 开始事务
      const transaction = await Order.sequelize.transaction();
      
      try {
        // 更新订单状态
        await order.update({
          status: 'paid',
          pay_type: 'wechat',
          transaction_id
        }, { transaction });
        console.log('更新订单状态: paid');

        // 查找票务信息
        const ticket = await Ticket.findByPk(order.ticket_id, {
          transaction,
          lock: transaction.LOCK.UPDATE
        });  
        
        console.log('找到票种信息:', ticket);
        // 库存从座位表计算，不需要更新tickets表

        // 更新座位状态为sold（已售）
        if (order.seat_number) {
          // 查找该订单关联的座位并更新状态
          const seats = await Seat.findAll({
            where: { order_id: order.id },
            transaction
          });
          if (seats.length > 0) {
            await Seat.update(
              { status: 'sold' },
              {
                where: {
                  order_id: order.id
                },
                transaction
              }
            );
            console.log('更新座位状态为sold成功');
          }
        }

        // 给用户添加FUT币
        const user = await User.findByPk(order.user_id, { transaction });
        const userParam = {
          fut_coin: user.fut_coin + ticket.giftCoins
        };
        // 根据购买的票的种类修改用户的类型
        let userType;
        if (ticket.name === '两日通票') {
          userType = 'two_day';
        } else if (ticket.name.includes('单日票')) {
          userType = 'single_day';
        }
        if (userType) {
          userParam.user_type = userType;
        } 
        await user.update(userParam, { transaction });
        console.log('添加FUT币成功');  
          
        // 记录FUT币日志
        await FutCoinLog.create({
          user_id: user.id,
          type: 'grant',
          amount: ticket.giftCoins,
          source: 'ticket',
          description: `购买${ticket.name}赠送`,
          order_no: order.order_no
        }, { transaction });
        console.log('记录FUT币日志成功');  
        
        // 生成二维码
        // 只放订单号字符串
        const qrCode = await QRCode.toDataURL(order.order_no + '-' + new Date().getTime());
        const qrCodeExpire = dayjs().add(60, 'second').valueOf(); // 60秒过期
        
        // 创建用户票务记录
        await UserTicket.create({
          user_id: order.user_id,
          order_id: order.id,
          ticket_id: order.ticket_id,
          ticket_info: order.ticket_info,
          qr_code: qrCode,
          qr_code_expire: qrCodeExpire,
          status: 'valid'
        }, { transaction });

        // 更新座位状态为已售出
        if (order.seat_number) {
          // 查找订单对应的票种信息，确定ticket_type
          let ticketType = 'single_day';
          if (ticket.name === '两日通票') {
            ticketType = 'two_day';
          }

          // 获取订单中的座位信息
          const ticketInfo = order.ticket_info || {};

          // 如果是两日票，更新两个日期的座位（只更新普通座位）
          if (ticketType === 'two_day') {
            await Seat.update(
              { status: 'sold', ticket_type: ticketType },
              {
                where: {
                  seat_number: order.seat_number,
                  event_date: { [Op.in]: ['2026-04-08', '2026-04-09'] },
                  seat_type: 'normal'
                },
                transaction
              }
            );
          } else {
            // 单日票，根据订单信息确定日期（只更新普通座位）
            const eventDate = ticketInfo.event_date || '2026-04-08';
            await Seat.update(
              { status: 'sold', ticket_type: ticketType },
              {
                where: {
                  seat_number: order.seat_number,
                  event_date: eventDate,
                  seat_type: 'normal'
                },
                transaction
              }
            );
          }
        }
        
        // 提交事务
        await transaction.commit();
      } catch (error) {
        // 回滚事务
        await transaction.rollback();
        throw error;
      }
      
      // 返回成功
      ctx.body = {
        code: 200,
        message: '支付成功'
      };
    } else {
      ctx.status = 200;
      ctx.body = {
        code: 400,
        message: respdata.return_msg || '查询订单失败'
      };
    }
  } catch (error) {
    console.error('支付回调处理失败:', error);
    // 即使失败也返回成功，避免微信重复回调
    ctx.body = {
      code: 200,
      message: '支付回调处理失败'
    };
  }
});

// 查询订单
router.post('/query-order', async (ctx) => {
  const { order_id } = ctx.request.body;
  
  try {
    // 查找订单
    const order = await Order.findByPk(order_id);
    if (!order) {
      ctx.status = 200;
      ctx.body = {
        code: 404,
        message: '订单不存在'
      };
      return;
    }
    
    // 调用微信支付查询订单接口
    const queryOrderUrl = 'https://api.weixin.qq.com/_/pay/queryorder';
    const params = {
      sub_mch_id: process.env.WECHAT_PAY_MCH_ID,
      out_trade_no: order.order_no
    };
    
    const response = await axios.post(queryOrderUrl, params, {
      headers: {
        'Content-Type': 'application/json'
      }
    });
    
    if (response.data.return_code === 'SUCCESS' && response.data.result_code === 'SUCCESS') {
      ctx.body = {
        code: 200,
        message: '查询订单成功',
        data: response.data
      };
    } else {
      ctx.status = 200;
      ctx.body = {
        code: 400,
        message: response.data.return_msg || '查询订单失败'
      };
    }
  } catch (error) {
    console.error('查询订单失败:', error);
    ctx.status = 200;
    ctx.body = {
      code: 500,
      message: '查询订单失败'
    };
  }
});

// 关闭订单
router.post('/close-order', async (ctx) => {
  const { order_id } = ctx.request.body;
  
  try {
    // 查找订单
    const order = await Order.findByPk(order_id);
    if (!order) {
      ctx.status = 200;
      ctx.body = {
        code: 404,
        message: '订单不存在'
      };
      return;
    }
    
    // 检查订单状态
    if (order.status !== 'pending') {
      ctx.status = 200;
      ctx.body = {
        code: 400,
        message: '订单状态不正确'
      };
      return;
    }
    
    // 调用微信支付关闭订单接口
    const closeOrderUrl = 'https://api.weixin.qq.com/_/pay/closeorder';
    const params = {
      sub_mch_id: process.env.WECHAT_PAY_MCH_ID,
      out_trade_no: order.order_no,
    };
    console.log('调用微信支付关闭订单接口', params);
    
    const response = await axios.post(closeOrderUrl, params, {
      headers: {
        'Content-Type': 'application/json'
      }
    }).catch(error => {
      console.error('关闭微信订单失败:', error);
      throw error;
    });
    
    console.log('调用微信支付关闭订单接口返回', response.data);
    const { respdata, errcode } = response.data;
    console.log('调用微信支付关闭订单接口返回2', errcode, respdata.result_code);
    if (errcode === 0 && respdata.result_code === 'SUCCESS') {
      console.log('调用微信支付关闭订单成功， 开始释放座位', order.seat_number);
      // 释放座位
      if (order.seat_number) {
        await Seat.update(
          { status: 'available', order_id: null },
          {
            where: {
              order_id: order.id,
              seat_number: order.seat_number
            }
          }
        );
        console.log('释放座位成功');
      }
      
      // 更新订单状态
      await order.update({
        status: 'cancelled'
      });
      
      ctx.body = {
        code: 200,
        message: '关闭订单成功'
      };
    } else {
      ctx.status = 200;
      ctx.body = {
        code: 400,
        message: response.data.return_msg || '关闭订单失败'
      };
    }
  } catch (error) {
    console.error('关闭订单失败:', error);
    ctx.status = 200;
    ctx.body = {
      code: 500,
      message: '关闭订单失败'
    };
  }
});

// 计算退款金额和比例
function calculateRefundAmount(amount) {
  const now = dayjs();
  if (!now.isAfter(REFUND_FULL_END)) {
    // 北京时间 4 月 2 日 0:00 整及之前全额（含「4 月 1 日 24:00 前」语义）
    return { amount, percentage: 100 };
  }
  if (!now.isAfter(REFUND_HALF_END)) {
    // 北京时间 4 月 2 日 0:00 之后至 4 月 7 日 12:00 整及之前，退 50%
    const halfAmount = Math.floor(amount * 0.5);
    return { amount: halfAmount, percentage: 50 };
  }
  // 北京时间 4 月 7 日 12:00 之后，不允许退款
  return { amount: 0, percentage: 0 };
}

// 申请退款
router.post('/refund', async (ctx) => {
  const { user_id } = ctx.state.user;
  const { order_id, refund_fee, refund_desc, ticket_name } = ctx.request.body;
  
  try {
    // 检查是否在允许退款的时间范围内（截止为东八区 REFUND_HALF_END）
    if (dayjs().isAfter(REFUND_HALF_END)) {
      ctx.status = 200;
      ctx.body = {
        code: 400,
        message: '退款时间已过，无法申请退款'
      };
      return;
    }
    
    // 查找订单
    const order = await Order.findByPk(order_id);
    if (!order) {
      ctx.status = 200;
      ctx.body = {
        code: 404,
        message: '订单不存在'
      };
      return;
    }
    
    // 计算实际退款金额
    const { amount: actualRefundAmount } = calculateRefundAmount(order.amount);
    if (actualRefundAmount === 0) {
      ctx.status = 200;
      ctx.body = {
        code: 400,
        message: '退款时间已过，无法申请退款'
      };
      return;
    }
    
    // 验证前端传递的退款金额是否与后端计算的一致
    if (refund_fee !== actualRefundAmount) {
      ctx.status = 200;
      ctx.body = {
        code: 400,
        message: '退款金额错误，请重新申请'
      };
      return;
    }
    
    // 检查订单状态
    if (order.status !== 'paid') {
      ctx.status = 200;
      ctx.body = {
        code: 400,
        message: '订单状态不正确'
      };
      return;
    }
    
    // 检查环境变量
    if (!process.env.WECHAT_CLOUD_ENV_ID || !process.env.WECHAT_PAY_MCH_ID || !process.env.WECHAT_PAY_SERVICE_NAME) {
      console.error('缺少微信支付环境变量');
      ctx.status = 200;
      ctx.body = {
        code: 500,
        message: '服务器配置错误'
      };
      return;
    }
    
    // 生成退款单号
    const refundNo = `REFUND${Date.now()}${Math.floor(Math.random() * 10000)}`;
    
    // 调用微信支付申请退款接口
    const refundUrl = 'https://api.weixin.qq.com/_/pay/refund';
    const params = {
      body: ticket_name,
      out_trade_no: order.order_no,
      out_refund_no: refundNo,
      env_id: process.env.WECHAT_CLOUD_ENV_ID,
      sub_mch_id: process.env.WECHAT_PAY_MCH_ID,
      total_fee: order.amount,
      refund_fee: actualRefundAmount,
      refund_desc: refund_desc || '用户申请退款',
      callback_type: 2,
      container: {
        service: process.env.WECHAT_PAY_SERVICE_NAME,
        path: '/api/ticket/refund-callback'
      }
    };
    
    console.log('退款参数:', params);
    
    const response = await axios.post(refundUrl, params, {
      headers: {
        'Content-Type': 'application/json'
      },
      timeout: 30000 // 30秒超时
    });
    
    console.log('退款接口响应:', response.data);
    
    const data = response.data;
    const respdata = data.respdata;
    if (data.errcode === 0 && respdata.return_code === 'SUCCESS' && respdata.result_code === 'SUCCESS') {
      // 释放座位（退款后座位可重新销售）
      console.log('释放座位:', order.seat_number);
      if (order.seat_number) {
        // 检查座位是否属于当前订单且未被释放
        const seats = await Seat.findAll({
          where: {
            order_id: order.id,
            seat_number: order.seat_number,
            status: { [Op.ne]: 'available' }
          }
        });
        
        console.log('释放座位 检查座位是否属于当前订单且未被释放:', seats);
        if (seats.length > 0) {
          await Seat.update(
            { status: 'available', order_id: null },
            {
              where: {
                order_id: order.id,
                seat_number: order.seat_number
              }
            }
          );
        }
      }
      
      // 更新订单状态
      await order.update({
        status: 'refunded'
      });
      
      // 更新用户票务状态
      await UserTicket.update(
        { status: 'expired' },
        {
          where: {
            order_id: order.id
          }
        }
      );
      
      // 创建退款记录
      await Refund.create({
        user_id: user_id,
        ticket_id: order.ticket_id,
        refund_no: refundNo,
        order_no: order.order_no,
        amount: order.amount,
        refund_amount: actualRefundAmount,
        status: 'success',
        transaction_id: respdata.transaction_id,
        ticket_info: order.ticket_info,
        seat_number: order.seat_number,
        ticket_code: order.ticket_code
      });
      
      // 退还FUT币
      const ticket = await Ticket.findByPk(order.ticket_id);
      if (ticket && ticket.giftCoins > 0) {
        // 检查是否已经退还过FUT币
        const existingRefundLog = await FutCoinLog.findOne({
          where: {
            user_id: user_id,
            source: 'ticket',
            type: 'consume',
            description: `退款${ticket.name}退还`,
            refund_no: refundNo
          }
        });
        
        if (!existingRefundLog) {
          // 获取用户信息
          const user = await User.findByPk(user_id);
          if (user) {
            // 更新用户FUT余额
            await user.update({
              fut_coin: Math.max(0, user.fut_coin - ticket.giftCoins)
            });
            
            // 记录FUT币扣除日志
            await FutCoinLog.create({
              user_id: user_id,
              type: 'consume',
              amount: ticket.giftCoins,
              source: 'ticket',
              description: `退款${ticket.name}退还`,
              refund_no: refundNo
            });
          }
        }
      }
      
      ctx.body = {
        code: 200,
        message: '申请退款成功',
        data: {
          refund_id: respdata.refund_id,
          out_refund_no: refundNo
        }
      };
    } else {
      // 处理特殊情况：订单已全额退款
      if (respdata.err_code_des === '订单已全额退款') {
        console.log('订单已全额退款，进行补救处理');
        
        // 释放座位（退款后座位可重新销售）
        if (order.seat_number) {
          // 检查座位是否属于当前订单且未被释放
          const seats = await Seat.findAll({
            where: {
              order_id: order.id,
              seat_number: order.seat_number,
              status: { [Op.ne]: 'available' }
            }
          });
          
          if (seats.length > 0) {
            await Seat.update(
              { status: 'available', order_id: null },
              {
                where: {
                  order_id: order.id,
                  seat_number: order.seat_number
                }
              }
            );
          }
        }
        
        // 更新订单状态
        await order.update({
          status: 'refunded'
        });
        
        // 更新用户票务状态
        await UserTicket.update(
          { status: 'expired' },
          {
            where: {
              order_id: order.id
            }
          }
        );
        
        // 创建退款记录
        await Refund.create({
          user_id: user_id,
          ticket_id: order.ticket_id,
          refund_no: refundNo,
          order_no: order.order_no,
          amount: order.amount,
          refund_amount: actualRefundAmount,
          status: 'success',
          transaction_id: null,
          ticket_info: order.ticket_info,
          seat_number: order.seat_number,
          ticket_code: order.ticket_code
        });
        
        // 退还FUT币
        const ticket = await Ticket.findByPk(order.ticket_id);
        if (ticket && ticket.giftCoins > 0) {
          // 检查是否已经退还过FUT币
          const existingRefundLog = await FutCoinLog.findOne({
            where: {
              user_id: user_id,
              source: 'ticket',
              type: 'consume',
              description: `退款${ticket.name}退还`,
              refund_no: refundNo
            }
          });
          
          if (!existingRefundLog) {
            // 获取用户信息
            const user = await User.findByPk(user_id);
            if (user) {
              // 更新用户FUT余额
              await user.update({
                fut_coin: Math.max(0, user.fut_coin - ticket.giftCoins)
              });
              
              // 记录FUT币扣除日志
              await FutCoinLog.create({
                user_id: user_id,
                type: 'consume',
                amount: ticket.giftCoins,
                source: 'ticket',
                description: `退款${ticket.name}退还`,
                refund_no: refundNo
              });
            }
          }
        }
        
        ctx.body = {
          code: 200,
          message: '申请退款成功',
          data: {
            refund_id: null,
            out_refund_no: refundNo
          }
        };
      } else {
        // 创建失败的退款记录
        await Refund.create({
          user_id: user_id,
          ticket_id: order.ticket_id,
          refund_no: refundNo,
          order_no: order.order_no,
          amount: order.amount,
          refund_amount: actualRefundAmount,
          status: 'failed',
          transaction_id: null,
          ticket_info: order.ticket_info,
          seat_number: order.seat_number,
          ticket_code: order.ticket_code,
          fail_message: respdata // 保存退款失败信息
        });
        console.log('退款失败:return_msg:', respdata.return_msg, 'errmsg:', data.errmsg);
        ctx.status = 200;
        ctx.body = {
          code: 400,
          message: respdata.err_code_des || respdata.return_msg || data.errmsg || '申请退款失败'
        };
      }
    }
  } catch (error) {
    console.error('申请退款失败:', error);
    ctx.status = 200;
    ctx.body = {
      code: 500,
      message: '申请退款失败'
    };
  }
});

// 查询退款
router.post('/query-refund', async (ctx) => {
  const { order_id, refund_id, out_refund_no } = ctx.request.body;
  
  try {
    // 查找订单
    const order = await Order.findByPk(order_id);
    if (!order) {
      ctx.status = 200;
      ctx.body = {
        code: 404,
        message: '订单不存在'
      };
      return;
    }
    
    // 调用微信支付查询退款接口
    const queryRefundUrl = 'https://api.weixin.qq.com/_/pay/refundquery';
    const params = {
      sub_mch_id: process.env.WECHAT_PAY_MCH_ID,
      nonce_str: crypto.randomBytes(16).toString('hex')
    };
    
    // 四选一：refund_id > out_refund_no > transaction_id > out_trade_no
    if (refund_id) {
      params.refund_id = refund_id;
    } else if (out_refund_no) {
      params.out_refund_no = out_refund_no;
    } else if (order.transaction_id) {
      params.transaction_id = order.transaction_id;
    } else {
      params.out_trade_no = order.order_no;
    }
    
    const response = await axios.post(queryRefundUrl, params, {
      headers: {
        'Content-Type': 'application/json'
      }
    });
    
    if (response.data.return_code === 'SUCCESS' && response.data.result_code === 'SUCCESS') {
      ctx.body = {
        code: 200,
        message: '查询退款成功',
        data: response.data
      };
    } else {
      ctx.status = 200;
      ctx.body = {
        code: 400,
        message: response.data.return_msg || '查询退款失败'
      };
    }
  } catch (error) {
    console.error('查询退款失败:', error);
    ctx.status = 200;
    ctx.body = {
      code: 500,
      message: '查询退款失败'
    };
  }
});

// 退款回调
router.post('/refund-callback', async (ctx) => {
  try {
    // 解析微信支付退款回调数据
    const callbackData = ctx.request.body;
    console.log('退款回调数据:', callbackData);
    
    // 处理退款回调逻辑
    // ...
    
    // 返回成功
    ctx.body = {
      errcode: 0
    };
  } catch (error) {
    console.error('退款回调处理失败:', error);
    ctx.body = {
      errcode: 0 // 即使失败也返回成功，避免微信重复回调
    };
  }
});

// 获取用户票务列表
router.get('/user-tickets', async (ctx) => {
  const { user_id } = ctx.state.user;
  
  try {
    // 先从 UserTicket 表中查询，排除已退票的记录
    let userTickets = await UserTicket.findAll({
      where: { user_id },
      include: [
        { model: Ticket },
        { 
          model: Order, 
          attributes: ['order_no', 'seat_number', 'ticket_code', 'status', 'created_at', 'payment_params']
        }
      ]
    });
    
    // 从 Order 表中查询已支付的订单，为每个订单创建 UserTicket 记录
    const paidOrders = await Order.findAll({
      where: { user_id, status: 'paid' },
      include: [{ model: Ticket }]
    });
    
    // 为每个订单创建 UserTicket 记录
    await Promise.all(paidOrders.map(async (order) => {
      // 检查是否已经存在 UserTicket 记录
      const existingTicket = await UserTicket.findOne({
        where: { order_id: order.id }
      });
      
      if (!existingTicket) {
        // 生成二维码
        // 只放订单号字符串
        const qrCodeExpire = dayjs().add(60, 'second').valueOf(); // 60秒过期
        const qrCode = await QRCode.toDataURL(order.order_no + '-' + qrCodeExpire);
        
        // 创建 UserTicket 记录
        await UserTicket.create({
          user_id: order.user_id,
          order_id: order.id,
          ticket_id: order.ticket_id,
          ticket_info: order.ticket_info,
          qr_code: qrCode,
          qr_code_expire: qrCodeExpire,
          status: 'valid'
        });
      }
    }));
    
    // 重新从 UserTicket 表中查询，排除已退票的记录
    userTickets = await UserTicket.findAll({
      where: { user_id },
      include: [
        { model: Ticket },
        { 
          model: Order, 
          attributes: ['order_no', 'seat_number', 'ticket_code', 'status', 'created_at', 'payment_params']
        }
      ]
    });
    
    // 生成新的二维码（如果二维码已过期）
    const updatedTickets = await Promise.all(userTickets.map(async (ticket) => {
      if (dayjs() > ticket.qr_code_expire) {
        // 只放订单号字符串
        const orderNo = ticket.Order ? ticket.Order.order_no : '';
        const newQrCodeExpire = dayjs().add(60, 'second').valueOf(); // 60秒过期
        const newQrCode = await QRCode.toDataURL(orderNo + '-' + newQrCodeExpire);
        await ticket.update({
          qr_code: newQrCode,
          qr_code_expire: newQrCodeExpire
        });
        console.log('生成新的二维码', dayjs(), newQrCodeExpire)
        // 确定票种类型
        let ticketType = 'single_day';
        if (ticket.Ticket && ticket.Ticket.name === '两日通票') {
          ticketType = 'two_day';
        }
        return {
          ...ticket.toJSON(),
          qr_code: newQrCode,
          qr_code_expire: newQrCodeExpire,
          ticket_name: ticket.Ticket ? ticket.Ticket.name : '',
          ticket_date: ticket.Ticket ? ticket.Ticket.dateRange : '',
          ticket_type: ticketType,
          attendee_name: ticket.ticket_info ? (ticket.ticket_info.name || '') : '',
          attendee_id_card: ticket.ticket_info ? (ticket.ticket_info.id_card || '') : '',
          contact_phone: ticket.ticket_info ? (ticket.ticket_info.phone || '') : '',
          order_no: orderNo,
          seat_number: ticket.Order ? ticket.Order.seat_number : '',
          ticket_code: ticket.Order ? ticket.Order.ticket_code : '',
          create_time: dayjs(ticket.Order ? ticket.Order.created_at : ticket.created_at).format('YYYY-MM-DD HH:mm:ss'),
          order_status: ticket.Order ? ticket.Order.status : '',
          payment_params: ticket.Order ? ticket.Order.payment_params : null
        };
      }
      // 确定票种类型
      let ticketType = 'single_day';
      if (ticket.Ticket && ticket.Ticket.name === '两日通票') {
        ticketType = 'two_day';
      }
      return {
        ...ticket.toJSON(),
        ticket_name: ticket.Ticket ? ticket.Ticket.name : '',
        ticket_date: ticket.Ticket ? ticket.Ticket.dateRange : '',
        ticket_type: ticketType,
        attendee_name: ticket.ticket_info ? (ticket.ticket_info.name || '') : '',
        attendee_id_card: ticket.ticket_info ? (ticket.ticket_info.id_card || '') : '',
        contact_phone: ticket.ticket_info ? (ticket.ticket_info.phone || '') : '',
        order_no: ticket.Order ? ticket.Order.order_no : '',
        seat_number: ticket.Order ? ticket.Order.seat_number : '',
        ticket_code: ticket.Order ? ticket.Order.ticket_code : '',
        create_time: dayjs(ticket.Order ? ticket.Order.created_at : ticket.created_at).format('YYYY-MM-DD HH:mm:ss'),
        order_status: ticket.Order ? ticket.Order.status : '',
        payment_params: ticket.Order ? ticket.Order.payment_params : null
      };
    }));
    
    // 过滤掉已退票的记录
    const filteredTickets = updatedTickets.filter(ticket => ticket.order_status !== 'refunded');
    
    ctx.body = {
      code: 200,
      message: '获取用户票务列表成功',
      data: filteredTickets
    };
  } catch (error) {
    console.error('获取用户票务列表失败:', error);
    ctx.status = 200;
    ctx.body = {
      code: 500,
      message: '获取用户票务列表失败'
    };
  }
});

// 刷新票务二维码
router.post('/refresh-qr-code', async (ctx) => {
  const { user_id } = ctx.state.user;
  const { id } = ctx.request.body;
  
  try {
    // 查找用户票务
    const userTicket = await UserTicket.findOne({
      where: { id, user_id }
    });
    
    if (!userTicket) {
      ctx.status = 200;
      ctx.body = {
        code: 404,
        message: '票务不存在'
      };
      return;
    }

    // 查找订单信息
    const order = await Order.findByPk(userTicket.order_id);
    if (!order) {
      ctx.status = 200;
      ctx.body = {
        code: 404,
        message: '订单不存在'
      };
      return;
    }
    
    // 生成新的二维码
    const newQrCodeExpire = new Date(Date.now() + 60000); // 60秒过期
    const newQrCode = await generateQRCode(order.order_no + '-' + newQrCodeExpire);
    
    // 更新二维码
    await userTicket.update({
      qr_code: newQrCode,
      qr_code_expire: newQrCodeExpire
    });
    
    ctx.body = {
      code: 200,
      message: '刷新二维码成功',
      data: {
        qr_code: newQrCode,
        qr_code_expire: newQrCodeExpire
      }
    };
  } catch (error) {
    console.error('刷新二维码失败:', error);
    ctx.status = 200;
    ctx.body = {
      code: 500,
      message: '刷新二维码失败'
    };
  }
});

// 处理过期订单的定时任务
const handleExpiredOrders = async () => {
  try {
    const now = dayjs().toDate();
    
    // 查找所有状态为pending的订单
    let pendingOrders;
    try {
      // 尝试使用expire_time字段进行查询
      pendingOrders = await Order.findAll({
        where: {
          status: 'pending',
          expire_time: {
            [Op.lt]: now
          }
        }
      });
    } catch (error) {
      // 如果expire_time字段不存在，只查询status为pending的订单
      console.warn('跳过过期订单查询:', error.message);
      pendingOrders = [];
    }
    
    for (const order of pendingOrders) {
      // 开始事务
      const transaction = await Order.sequelize.transaction();
      
      try {
        // 异步调用微信支付关闭订单接口，不等待返回结果
        const closeOrderUrl = 'https://api.weixin.qq.com/_/pay/closeorder';
        const params = {
          sub_mch_id: process.env.WECHAT_PAY_MCH_ID,
          out_trade_no: order.order_no,
          nonce_str: crypto.randomBytes(16).toString('hex')
        };
        
        // 异步执行，不等待结果
        axios.post(closeOrderUrl, params, {
          headers: {
            'Content-Type': 'application/json'
          }
        }).catch(error => {
          console.error(`关闭微信订单 ${order.order_no} 失败:`, error);
        });
        
        // 查找票务信息（加锁）
        const ticket = await Ticket.findByPk(order.ticket_id, {
          transaction,
          lock: transaction.LOCK.UPDATE
        });
        
        // 库存从座位表计算，不需要更新tickets表
        
        // 释放座位
        if (order.seat_number) {
          await Seat.update(
            { status: 'available', order_id: null },
            {
              where: {
                order_id: order.id,
                seat_number: order.seat_number
              },
              transaction
            }
          );
        }
        
        // 更新订单状态为timeout
        await order.update({ status: 'timeout' }, { transaction });
        
        // 提交事务
        await transaction.commit();
        console.log(`订单 ${order.order_no} 已超时未支付，库存已释放`);
      } catch (error) {
        // 回滚事务
        await transaction.rollback();
        console.error(`处理过期订单 ${order.order_no} 失败:`, error);
      }
    }
  } catch (error) {
    console.error('处理过期订单失败:', error);
  }
};

// 每5分钟执行一次过期订单处理
setInterval(handleExpiredOrders, 5 * 60 * 1000);

// 启动时立即执行一次
handleExpiredOrders();

module.exports = router.routes();
