/**
 * 课表纯逻辑层：不碰文件、不碰宿主，方便单测。
 *
 * 数据形状与 WakeUp 课程表 6.x 的导出/分享 JSON 对齐：
 *   { tableName, startDate, maxWeek, courseList: [...], timeList: [{node,startTime,endTime}] }
 * courseList 每条：{ courseName, day, room, teacher, startNode, step,
 *                   stepWeekList?: number[], startWeek?: number, endWeek?: number, type?: 0|1|2 }
 *   type: 0 全周 / 1 单周 / 2 双周
 */

/** 'YYYY-MM-DD' → 当地零点的 Date；非法返回 null。 */
export function parseDay(s) {
  if (typeof s !== 'string') return null;
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(s.trim());
  if (!m) return null;
  const d = new Date(Number(m[1]), Number(m[2]) - 1, Number(m[3]));
  if (Number.isNaN(d.getTime())) return null;
  // 2026-13-01 / 2026-02-30 会被 Date 静默进位，这里挡掉
  if (d.getFullYear() !== Number(m[1]) || d.getMonth() !== Number(m[2]) - 1 || d.getDate() !== Number(m[3])) {
    return null;
  }
  return d;
}

export function ymd(d) {
  const p = (n) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}`;
}

/** 把任意时刻归一到当天 00:00。 */
export function startOfDay(d) {
  return new Date(d.getFullYear(), d.getMonth(), d.getDate());
}

/**
 * 第几周。startDate 视为「第 1 周的周一」。
 * 不足一周按第 1 周算；开学前返回 0 或负数，调用方自己决定怎么显示。
 */
export function weekOf(date, startDate) {
  const base = parseDay(startDate);
  if (!base) return 1;
  const diff = Math.round((startOfDay(date) - startOfDay(base)) / 86400000);
  return Math.floor(diff / 7) + 1;
}

/** 这门课这一周上不上。 */
export function activeInWeek(course, week) {
  if (Array.isArray(course.stepWeekList) && course.stepWeekList.length) {
    return course.stepWeekList.includes(week);
  }
  const s = Number(course.startWeek ?? 1);
  const e = Number(course.endWeek ?? 999);
  if (week < s || week > e) return false;
  const type = Number(course.type ?? 0);
  if (type === 1) return week % 2 === 1; // 单周
  if (type === 2) return week % 2 === 0; // 双周
  return true;
}

/** 节次 → 时刻表 Map。 */
function timeMap(schedule) {
  const m = new Map();
  for (const t of schedule.timeList ?? []) {
    if (t && t.node != null) m.set(Number(t.node), t);
  }
  return m;
}

/** 'HH:MM' → 当天分钟数。 */
export function minutesOf(hhmm) {
  const m = /^(\d{1,2}):(\d{2})$/.exec(String(hhmm ?? '').trim());
  if (!m) return null;
  return Number(m[1]) * 60 + Number(m[2]);
}

/**
 * 某一天的课（已按开始时间排序），带真实起止时刻。
 * @returns {Array<{courseName,room,teacher,node,step,startTime,endTime,startMin,endMin}>}
 */
export function coursesOn(schedule, date) {
  const week = weekOf(date, schedule.startDate);
  const day = isoDayOf(date);
  const tmap = timeMap(schedule);
  const out = [];
  for (const c of schedule.courseList ?? []) {
    if (Number(c.day) !== day) continue;
    if (!activeInWeek(c, week)) continue;
    const node = Number(c.startNode);
    const step = Math.max(1, Number(c.step ?? 1));
    const first = tmap.get(node);
    const last = tmap.get(node + step - 1);
    const startTime = c.ownTime ? c.startTime : first?.startTime;
    const endTime = c.ownTime ? c.endTime : last?.endTime;
    if (!startTime) continue;
    out.push({
      courseName: String(c.courseName ?? '未命名课程'),
      room: c.room ?? '',
      teacher: c.teacher ?? '',
      node,
      step,
      startTime,
      endTime: endTime ?? startTime,
      startMin: minutesOf(startTime),
      endMin: minutesOf(endTime ?? startTime),
      // 原样带出来，上层要用它们算「周次」
      startWeek: c.startWeek,
      endWeek: c.endWeek,
      type: c.type,
      stepWeekList: c.stepWeekList,
    });
  }
  out.sort((a, b) => (a.startMin ?? 0) - (b.startMin ?? 0));
  return out;
}

/** 周一=1 … 周日=7。 */
export function isoDayOf(date) {
  const d = date.getDay();
  return d === 0 ? 7 : d;
}

/**
 * 下一节课：今天还没开始的最近一节；今天没了就看明天，最多往后看 7 天。
 * @returns {null | {date, course, minutesUntil}}
 */
export function nextCourse(schedule, now = new Date()) {
  const nowMin = now.getHours() * 60 + now.getMinutes();
  for (let i = 0; i < 8; i++) {
    const d = new Date(now.getFullYear(), now.getMonth(), now.getDate() + i);
    const list = coursesOn(schedule, d);
    for (const c of list) {
      // 正好开始的那一节仍算「下一节」：0 分钟时触发课前提醒比漏掉更安全。
      if (i === 0 && (c.startMin ?? 0) < nowMin) continue;
      const minutesUntil = i === 0
        ? (c.startMin ?? 0) - nowMin
        : i * 1440 + (c.startMin ?? 0) - nowMin;
      return { date: ymd(d), course: c, minutesUntil };
    }
  }
  return null;
}

/** 一行课的文本，工具输出用。 */
export function line(c) {
  const span = c.node === c.node + c.step - 1 ? `第${c.node}节` : `第${c.node}-${c.node + c.step - 1}节`;
  const where = [c.room, c.teacher].filter(Boolean).join(' ');
  return `${c.startTime}-${c.endTime} ${span} ${c.courseName}${where ? `（${where}）` : ''}`;
}
