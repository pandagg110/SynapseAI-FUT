const Router = require('@koa/router');
const { Seat } = require('../../models');
const { Op } = require('sequelize');
const xlsx = require('xlsx');
const multer = require('@koa/multer');
const path = require('path');
const fs = require('fs');

const router = new Router();

// 配置multer上传
const storage = multer.diskStorage({
  destination: function (req, file, cb) {
    const uploadDir = path.join(__dirname, '../../public/uploads/seats');
    if (!fs.existsSync(uploadDir)) {
      fs.mkdirSync(uploadDir, { recursive: true });
    }
    cb(null, uploadDir);
  },
  filename: function (req, file, cb) {
    const uniqueSuffix = Date.now() + '-' + Math.round(Math.random() * 1E9);
    cb(null, uniqueSuffix + path.extname(file.originalname));
  }
});

const upload = multer({ storage: storage });

// 获取座位列表
router.get('/list', async (ctx) => {
  const { event_date, page = 1, pageSize = 50, seat_number, status } = ctx.query;

  try {
    const where = {};
    if (event_date) {
      where.event_date = event_date;
    }
    if (seat_number) {
      where.seat_number = { [Op.like]: `%${seat_number}%` };
    }
    if (status) {
      where.status = status;
    }

    const { count, rows } = await Seat.findAndCountAll({
      where,
      order: [['seat_number', 'ASC']],
      offset: (page - 1) * pageSize,
      limit: parseInt(pageSize)
    });
    
    ctx.body = {
      code: 200,
      message: '获取座位列表成功',
      data: {
        seats: rows,
        total: count
      }
    };
  } catch (error) {
    console.error('获取座位列表失败:', error);
    ctx.status = 200;
    ctx.body = {
      code: 500,
      message: '获取座位列表失败'
    };
  }
});

// 导入座位（支持JSON和文件上传）
router.post('/import', upload.single('file'), async (ctx) => {
  const { event_date, seat_type } = ctx.request.body;
  let seats = [];
  
  // 如果有文件上传，解析文件
  if (ctx.file) {
    try {
      const filePath = ctx.file.path;
      const ext = path.extname(ctx.file.originalname).toLowerCase();
      
      if (ext === '.csv') {
        // 解析CSV文件（无标题，一列座位号）
        const workbook = xlsx.readFile(filePath);
        const sheetName = workbook.SheetNames[0];
        // header: 1 表示按位置读取，A列为索引0
        const data = xlsx.utils.sheet_to_json(workbook.Sheets[sheetName], { header: 1 });
        seats = data.map(row => ({
          seat_number: String(row[0] || '').trim()
        })).filter(s => s.seat_number);
      } else if (ext === '.xlsx' || ext === '.xls') {
        // 解析Excel文件（无标题，一列座位号）
        const workbook = xlsx.readFile(filePath);
        const sheetName = workbook.SheetNames[0];
        // header: 1 表示按位置读取，A列为索引0
        const data = xlsx.utils.sheet_to_json(workbook.Sheets[sheetName], { header: 1 });
        seats = data.map(row => ({
          seat_number: String(row[0] || '').trim()
        })).filter(s => s.seat_number);
      } else {
        ctx.status = 200;
        ctx.body = {
          code: 400,
          message: '不支持的文件格式，请上传csv或excel文件'
        };
        return;
      }
      
      // 删除上传的临时文件
      fs.unlinkSync(filePath);
    } catch (error) {
      console.error('解析文件失败:', error);
      ctx.status = 200;
      ctx.body = {
        code: 400,
        message: '文件解析失败'
      };
      return;
    }
  } else if (ctx.request.body.seats) {
    // JSON格式导入
    try {
      seats = typeof ctx.request.body.seats === 'string' 
        ? JSON.parse(ctx.request.body.seats) 
        : ctx.request.body.seats;
    } catch (error) {
      ctx.status = 200;
      ctx.body = {
        code: 400,
        message: '座位数据格式错误'
      };
      return;
    }
  }
  
  if (!seats || !Array.isArray(seats) || seats.length === 0) {
    ctx.status = 200;
    ctx.body = {
      code: 400,
      message: '座位数据不能为空'
    };
    return;
  }
  
  try {
    // 使用前端传入的日期
    const effectiveDate = event_date || '2026-04-08';
    const effectiveSeatType = seat_type || 'normal';
    
    // 批量创建座位，使用前端传入的日期和座位类型
    // 跳过已存在的座位（根据 seat_number + event_date 判断）
    const seatData = seats.map(seat => ({
      seat_number: seat.seat_number,
      event_date: effectiveDate,
      ticket_type: 'single_day',
      seat_type: effectiveSeatType,
      status: 'available'
    }));
    
    // 逐个检查并创建，避免重复
    let addedCount = 0;
    for (const seat of seatData) {
      const existing = await Seat.findOne({
        where: {
          seat_number: seat.seat_number,
          event_date: seat.event_date
        }
      });
      if (!existing) {
        await Seat.create(seat);
        addedCount++;
      }
    }
    
    ctx.body = {
      code: 200,
      message: '座位导入成功',
      data: {
        count: addedCount
      }
    };
  } catch (error) {
    console.error('座位导入失败:', error);
    ctx.status = 200;
    ctx.body = {
      code: 500,
      message: '座位导入失败'
    };
  }
});

// 删除座位
router.delete('/:id', async (ctx) => {
  const { id } = ctx.params;
  
  try {
    const seat = await Seat.findByPk(id);
    if (!seat) {
      ctx.status = 200;
      ctx.body = {
        code: 404,
        message: '座位不存在'
      };
      return;
    }
    
    await seat.destroy();
    
    ctx.body = {
      code: 200,
      message: '座位删除成功'
    };
  } catch (error) {
    console.error('座位删除失败:', error);
    ctx.status = 200;
    ctx.body = {
      code: 500,
      message: '座位删除失败'
    };
  }
});

// 更新座位
router.put('/:id', async (ctx) => {
  const { id } = ctx.params;
  const { seat_type } = ctx.request.body;
  
  try {
    const seat = await Seat.findByPk(id);
    if (!seat) {
      ctx.status = 200;
      ctx.body = {
        code: 404,
        message: '座位不存在'
      };
      return;
    }
    
    // 只更新座位类型
    if (seat_type) {
      seat.seat_type = seat_type;
      await seat.save();
    }
    
    ctx.body = {
      code: 200,
      message: '座位更新成功'
    };
  } catch (error) {
    console.error('座位更新失败:', error);
    ctx.status = 200;
    ctx.body = {
      code: 500,
      message: '座位更新失败'
    };
  }
});

// 获取座位统计
router.get('/statistics', async (ctx) => {
  const { event_date } = ctx.query;
  
  try {
    const where = {};
    if (event_date) {
      where.event_date = event_date;
    }
    
    const total = await Seat.count({ where });
    const available = await Seat.count({ where: { ...where, status: 'available' } });
    const sold = await Seat.count({ where: { ...where, status: 'sold' } });
    const reserved = await Seat.count({ where: { ...where, status: 'reserved' } });
    
    // 按票种统计
    const singleDay = await Seat.count({ 
      where: { ...where, ticket_type: 'single_day', status: 'sold' } 
    });
    const twoDay = await Seat.count({ 
      where: { ...where, ticket_type: 'two_day', status: 'sold' } 
    });
    const gift = await Seat.count({ 
      where: { ...where, ticket_type: 'gift', status: { [Op.ne]: 'available' } } 
    });
    
    // 按座位类型统计
    const normalCount = await Seat.count({ 
      where: { ...where, seat_type: 'normal' }
    });
    const mediaCount = await Seat.count({ 
      where: { ...where, seat_type: 'media' }
    });
    const seatGiftCount = await Seat.count({ 
      where: { ...where, seat_type: 'gift' }
    });
    const mobileCount = await Seat.count({ 
      where: { ...where, seat_type: 'mobile' }
    });
    
    ctx.body = {
      code: 200,
      message: '获取座位统计成功',
      data: {
        total,
        available,
        sold,
        reserved,
        sold_by_type: {
          single_day: singleDay,
          two_day: twoDay,
          gift
        },
        count_by_seat_type: {
          normal: normalCount,
          media: mediaCount,
          gift: seatGiftCount,
          mobile: mobileCount
        }
      }
    };
  } catch (error) {
    console.error('获取座位统计失败:', error);
    ctx.status = 200;
    ctx.body = {
      code: 500,
      message: '获取座位统计失败'
    };
  }
});

module.exports = router.routes();
