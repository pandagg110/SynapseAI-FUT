/**
 * 东八区（Asia/Shanghai）优先的 dayjs 入口。
 *
 * - 原生 dayjs 无法把 `dayjs('2026-04-07 12:00:00')` 全局固定为上海时区，故用本模块代替 `require('dayjs')`。
 * - 无参数：`dayjs()` → 当前时刻，链式 `.format()` 等默认按东八区展示（与 `.tz('Asia/Shanghai')` 一致）。
 * - 字符串 `YYYY-MM-DD HH:mm:ss`（24 小时，格式 token 为 **HH** 不是 12 小时的 hh）→ 按东八区墙钟解析，与机器 TZ 无关。
 * - 字符串仅 `YYYY-MM-DD` → 按东八区该日 00:00:00。
 * - 其它入参（Date、时间戳、带 Z/偏移的 ISO 等）→ 先按 dayjs 解析再 `.tz('Asia/Shanghai')`，表示同一瞬间在东八区下的对象。
 *
 * 需要自定义解析格式时用：`dayjs.tz(input, format, 'Asia/Shanghai')` 或 `dayjs(input, format)`（第二参为格式时第三参可省略时区，默认东八区）。
 */
const dayjs = require('dayjs');
const utc = require('dayjs/plugin/utc');
const timezone = require('dayjs/plugin/timezone');
const customParseFormat = require('dayjs/plugin/customParseFormat');

dayjs.extend(utc);
dayjs.extend(timezone);
dayjs.extend(customParseFormat);

const TZ = 'Asia/Shanghai';
dayjs.tz.setDefault(TZ);

/** 墙钟时间：YYYY-MM-DD HH:mm:ss（HH = 0–23） */
const FMT_WALL = 'YYYY-MM-DD HH:mm:ss';
const RE_WALL = /^\d{4}-\d{2}-\d{2} \d{2}:\d{2}:\d{2}$/;
const RE_DATE = /^\d{4}-\d{2}-\d{2}$/;

function shanghaiDayjs(input, format, third) {
  if (input === undefined) {
    return dayjs().tz(TZ);
  }
  if (input === null) {
    return dayjs(null);
  }
  if (typeof input === 'string') {
    const s = input.trim();
    if (format === undefined && RE_WALL.test(s)) {
      return dayjs.tz(s, FMT_WALL, TZ);
    }
    if (format === undefined && RE_DATE.test(s)) {
      return dayjs.tz(s, 'YYYY-MM-DD', TZ).startOf('day');
    }
  }
  if (format !== undefined) {
    return dayjs.tz(input, format, third != null ? third : TZ);
  }
  return dayjs(input).tz(TZ);
}

shanghaiDayjs.extend = dayjs.extend;
shanghaiDayjs.locale = dayjs.locale;
shanghaiDayjs.isDayjs = dayjs.isDayjs;
shanghaiDayjs.unix = dayjs.unix;
shanghaiDayjs.tz = dayjs.tz;
shanghaiDayjs.TZ = TZ;
shanghaiDayjs.FMT_WALL = FMT_WALL;

module.exports = shanghaiDayjs;
