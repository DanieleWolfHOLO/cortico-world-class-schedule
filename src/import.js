/**
 * 导入层：把「人/模型给的松散课程列表」变成合法的 schedule.json。
 *
 * 分工是刻意的：
 *   - 认字、看图、读网页 → 模型/人的活（插件不联网）
 *   - 校验星期/节次/周次、落盘、备份 → 这里的活
 * 这样插件永远不需要请求任何第三方服务，也不会因为对方改接口而失效。
 */

/** "1-16" / "1,3,5,7" / "单周" / "" → 周次数组（空 = 全周）。 */
export function parseWeeks(spec, maxWeek = 20) {
  if (spec == null) return null;
  const s = String(spec).trim();
  if (!s || s === '*' || s === '全部' || s === '全周' || s === 'all') return null;
  if (s === '单周') return range(1, maxWeek).filter((w) => w % 2 === 1);
  if (s === '双周') return range(1, maxWeek).filter((w) => w % 2 === 0);

  const set = new Set();
  for (const part of s.split(/[,，、/\s]+/)) {
    if (!part) continue;
    const m = /^(\d+)\s*-\s*(\d+)$/.exec(part);
    if (m) {
      const [, a, b] = m;
      for (let i = Number(a); i <= Math.min(Number(b), maxWeek); i++) set.add(i);
    } else if (/^\d+$/.test(part)) {
      set.add(Number(part));
    }
  }
  const list = [...set].filter((w) => w >= 1 && w <= maxWeek).sort((a, b) => a - b);
  return list.length ? list : null;
}

const range = (a, b) => Array.from({ length: Math.max(0, b - a + 1) }, (_, i) => a + i);

/** 12 节默认作息，别处也复用。 */
export const DEFAULT_TIMES = [
  ['08:00', '08:45'], ['08:55', '09:40'], ['10:00', '10:45'], ['10:55', '11:40'],
  ['14:00', '14:45'], ['14:55', '15:40'], ['16:00', '16:45'], ['16:55', '17:40'],
  ['19:00', '19:45'], ['19:55', '20:40'], ['20:50', '21:35'], ['21:45', '22:30'],
].map(([startTime, endTime], i) => ({ node: i + 1, startTime, endTime }));

/**
 * 组装 + 校验。任何一条不合格就抛错并指名是哪一条——模型拿到错误能自己修。
 * @param {object} input { startDate, tableName, maxWeek, times, courses }
 */
export function buildSchedule(input) {
  const {
    startDate, tableName = '我的课表', maxWeek = 20, courses,
  } = input ?? {};

  if (!/^\d{4}-\d{2}-\d{2}$/.test(String(startDate ?? ''))) {
    throw new Error('startDate 必须是 YYYY-MM-DD，且是第 1 周的周一');
  }
  if (!Array.isArray(courses) || courses.length === 0) {
    throw new Error('courses 是空数组，没什么可导入');
  }

  const times = Array.isArray(input.times) && input.times.length
    ? input.times.map((t, i) => ({
      node: Number(t.node ?? i + 1),
      startTime: String(t.startTime ?? ''),
      endTime: String(t.endTime ?? ''),
    }))
    : DEFAULT_TIMES;
  const maxNode = Math.max(...times.map((t) => t.node));

  const out = [];
  courses.forEach((c, idx) => {
    const at = `第 ${idx + 1} 条（${c?.courseName ?? '无名'}）`;
    const name = String(c?.courseName ?? '').trim();
    if (!name) throw new Error(`${at}：缺 courseName`);
    const day = Number(c.day);
    if (!(day >= 1 && day <= 7)) throw new Error(`${at}：day 必须是 1-7，收到 ${c.day}`);
    const startNode = Number(c.startNode);
    if (!(startNode >= 1)) throw new Error(`${at}：startNode 必须是正整数`);
    const step = Math.max(1, Number(c.step ?? 1));
    if (startNode + step - 1 > maxNode) {
      throw new Error(`${at}：第 ${startNode}+${step - 1} 节超出作息表（只有 ${maxNode} 节）`);
    }

    const weekList = parseWeeks(c.weeks, maxWeek);
    out.push({
      courseName: name,
      day,
      startNode,
      step,
      room: String(c.room ?? '').trim(),
      teacher: String(c.teacher ?? '').trim(),
      startWeek: weekList ? weekList[0] : 1,
      endWeek: weekList ? weekList[weekList.length - 1] : maxWeek,
      type: 0,
      ...(weekList ? { stepWeekList: weekList } : {}),
    });
  });

  return {
    tableName: String(tableName),
    startDate: String(startDate),
    maxWeek: Number(maxWeek),
    timeList: times,
    courseList: out,
  };
}

/** 给人看的一行摘要，工具返回用。 */
export function summarize(schedule) {
  const byDay = new Map();
  for (const c of schedule.courseList) {
    byDay.set(c.day, (byDay.get(c.day) ?? 0) + 1);
  }
  const days = [...byDay.entries()]
    .sort((a, b) => a[0] - b[0])
    .map(([d, n]) => `周${'一二三四五六日'[d - 1]}×${n}`)
    .join('　');
  return [
    `已导入 ${schedule.courseList.length} 门次课程到「${schedule.tableName}」`,
    `开学日 ${schedule.startDate}，作息表 ${schedule.timeList.length} 节`,
    `分布：${days}`,
  ].join('\n');
}
