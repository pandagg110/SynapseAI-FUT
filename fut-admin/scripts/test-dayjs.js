const dayjs = require('../utils/shanghaiDayjs');

console.log(dayjs().isAfter(dayjs('2026-03-24 14:33:00')));
console.log(dayjs().isBefore(dayjs('2026-03-24 14:35:00')));