import { test } from 'node:test';
import assert from 'node:assert/strict';
import { mkdtempSync, readdirSync, writeFileSync, readFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import {
  weekOf, coursesOn, nextCourse, activeInWeek, parseDay,
} from '../src/schedule.js';
import { ClassScheduleWorld, normalize } from '../src/world.js';
import CLASS_SCHEDULE from '../src/index.js';

const root = dirname(dirname(fileURLToPath(import.meta.url)));
const sample = JSON.parse(readFileSync(join(root, 'samples/schedule.sample.json'), 'utf8'));
const sched = normalize(sample);
/** 按名字取工具。永远别用索引：工具增删时索引会漂，症状是测试真的去开浏览器。 */
function byName(world, name) {
  const hit = world.tools().find((t) => t.name === name);
  if (!hit) throw new Error(`没有工具 ${name}`);
  return hit;
}

test('weekOf：开学日当天是第 1 周', () => {
  assert.equal(weekOf(new Date(2026, 8, 7), '2026-09-07'), 1);
  assert.equal(weekOf(new Date(2026, 8, 13), '2026-09-07'), 1); // 第 1 周周日
  assert.equal(weekOf(new Date(2026, 8, 14), '2026-09-07'), 2);
  assert.equal(weekOf(new Date(2026, 11, 2), '2026-09-07'), 13);
});

test('parseDay：非法输入返回 null', () => {
  assert.equal(parseDay('2026-13-01'), null);
  assert.equal(parseDay('2026/09/07'), null);
  assert.ok(parseDay('2026-09-07') instanceof Date);
});

test('coursesOn：周三两节课，按时间排序', () => {
  const list = coursesOn(sched, new Date(2026, 11, 2)); // 周三，第 13 周
  assert.equal(list.length, 2);
  assert.equal(list[0].courseName, '大学英语');
  assert.equal(list[0].startTime, '10:00');
  assert.equal(list[0].endTime, '11:40'); // 第 3-4 节连上，结束取第 4 节
  assert.equal(list[1].courseName, '数据结构');
  assert.equal(list[1].startTime, '14:00');
});

test('activeInWeek：单周课在偶数周不上', () => {
  const pe = sched.courseList.find((c) => c.courseName.includes('体育'));
  assert.equal(activeInWeek(pe, 13), true);
  assert.equal(activeInWeek(pe, 14), false);
  // 周五第 14 周（12-11）应该没有单周课，第 13 周（12-04）有
  const fri14 = coursesOn(sched, new Date(2026, 11, 11)); // 第 14 周周五
  assert.equal(fri14.length, 0);
  const fri13 = coursesOn(sched, new Date(2026, 11, 4)); // 第 13 周周五
  assert.equal(fri13.length, 1);
});

test('nextCourse：09:00 时下一节是 10:00 的英语', () => {
  const now = new Date(2026, 11, 2, 9, 0);
  const n = nextCourse(sched, now);
  assert.equal(n.course.courseName, '大学英语');
  assert.equal(n.minutesUntil, 60);
  assert.equal(n.date, '2026-12-02');
});

test('nextCourse：当天课全上完后滚到下一个有课的日子', () => {
  const now = new Date(2026, 11, 2, 20, 0); // 周三晚
  const n = nextCourse(sched, now);
  assert.equal(n.course.courseName, '体育（单周）');
  assert.equal(n.date, '2026-12-04');
});

test('normalize：空课表要报错而不是静默', () => {
  assert.throws(() => normalize({ courseList: [], timeList: [] }), /没有课程/);
  assert.throws(() => normalize({ courseList: [{ courseName: 'x', day: 1 }] }), /timeList/);
});

test('World 契约：实例 id 必须等于定义 id（宿主会校验）', () => {
  const dir = mkdtempSync(join(tmpdir(), 'sched-id-'));
  const w = CLASS_SCHEDULE.create({ dataDir: dir, cfg: CLASS_SCHEDULE.defaults() });
  assert.equal(w.id, CLASS_SCHEDULE.id);
  assert.equal(w.id, 'class-schedule');
});

test('World 契约：id / defaults / tools / 工具输出', async () => {
  assert.equal(CLASS_SCHEDULE.id, 'class-schedule');
  const cfg = { ...CLASS_SCHEDULE.defaults() };

  const dir = mkdtempSync(join(tmpdir(), 'sched-'));
  writeFileSync(join(dir, 'schedule.json'), JSON.stringify(sample));
  const w = CLASS_SCHEDULE.create({ dataDir: dir, cfg });

  const events = [];
  const host = {
    log: { info() {}, warn() {} },
    pushEvent: async (e) => { events.push(e); },
  };
  await w.start(host);

  const tools = w.tools();
  assert.equal(tools.length, 9); // 3 登录/抓取 + 1 导入 + 1 标签 + 1 作息 + 3 只读
  const byName = Object.fromEntries(tools.map((t) => [t.name, t]));

  const today = await byName.schedule_today.handler({});
  assert.match(today.text, /第 \d+ 周/);
  const week = await byName.schedule_week.handler({});
  assert.match(week.text, /第 \d+ 周/);
  const next = await byName.schedule_next.handler({});
  assert.match(next.text, /下一节/);

  const vars = w.envPromptVars();
  assert.ok(vars.schedule_week && vars.schedule_today && vars.schedule_next);

  // 心跳：每日概览必发一条
  assert.ok(events.some((e) => e.type === 'schedule.day_plan'));
  await w.stop();
});

test('World：课前窗口内推 before_class，且只推一次', async () => {  const dir = mkdtempSync(join(tmpdir(), 'sched2-'));
  writeFileSync(join(dir, 'schedule.json'), JSON.stringify(sample));
  const w = CLASS_SCHEDULE.create({
    dataDir: dir,
    cfg: { ...CLASS_SCHEDULE.defaults(), leadMinutes: 15 },
  });
  const events = [];
  const host = { log: { info() {}, warn() {} }, pushEvent: async (e) => { events.push(e); } };
  await w.start(host);

  // 直接喂一个 10 分钟后的课：把 schedule 改成「现在」的课
  const now = new Date();
  const hh = String(now.getHours()).padStart(2, '0');
  const mm = String(now.getMinutes()).padStart(2, '0');
  w.schedule = {
    tableName: 't',
    startDate: '2026-09-07',
    maxWeek: 20,
    timeList: [{ node: 1, startTime: `${hh}:${mm}`, endTime: '23:59' }],
    courseList: [{
      courseName: '临时课', day: now.getDay() === 0 ? 7 : now.getDay(), startNode: 1, step: 1,
      room: 'A1', teacher: '', startWeek: 1, endWeek: 20, type: 0,
    }],
  };
  w.announced.clear();
  w.dayPlanDone = '';
  events.length = 0;
  w.tick();
  const hits = events.filter((e) => e.type === 'schedule.before_class');
  assert.equal(hits.length, 1);
  assert.match(hits[0].text, /临时课/);
  w.tick();
  assert.equal(events.filter((e) => e.type === 'schedule.before_class').length, 1);

  await w.stop();
});

// ------------------------------------------------------------------ 导入

test('AI 导入：没数据时也会挂出 schedule_import', () => {
  const dir = mkdtempSync(join(tmpdir(), 'sched3-'));
  const w = CLASS_SCHEDULE.create({ dataDir: dir, cfg: CLASS_SCHEDULE.defaults() });
  const tools = w.tools();
  // 空表时没有课可贴标签，所以只有这 4 个
  assert.deepEqual(tools.map((t) => t.name), ['schedule_login', 'schedule_grab', 'schedule_close', 'schedule_import']);
  assert.equal(tools[0].tags.includes('write'), true);
});

test('AI 导入：模型给的结构落盘后，工具补全且能读出课', async () => {
  const dir = mkdtempSync(join(tmpdir(), 'sched4-'));
  const w = CLASS_SCHEDULE.create({ dataDir: dir, cfg: CLASS_SCHEDULE.defaults() });
  const host = { log: { info() {}, warn() {} }, pushEvent: async () => {} };
  await w.start(host); // 无数据启动，不应崩

  const importer = byName(w, 'schedule_import');
  const r = await importer.handler({
    startDate: '2026-09-07',
    tableName: '2026秋',
    courses: [
      { courseName: '高等数学', day: 1, startNode: 1, step: 2, room: 'B203', weeks: '1-16' },
      { courseName: '体育', day: 5, startNode: 7, step: 1, weeks: '单周' },
    ],
  });
  assert.match(r.text, /已导入 2 门次/);
  assert.equal(w.tools().length, 9);

  const saved = JSON.parse(readFileSync(join(dir, 'schedule.json'), 'utf8'));
  assert.equal(saved.courseList.length, 2);
  assert.deepEqual(saved.courseList[1].stepWeekList.slice(0, 3), [1, 3, 5]);

  // 再导一次：必须留备份
  await byName(w, 'schedule_import').handler({ startDate: '2026-09-14', courses: [{ courseName: '线代', day: 2, startNode: 1 }] });
  const baks = readdirSync(dir).filter((f) => f.startsWith('schedule.json.bak-'));
  assert.equal(baks.length, 1);
  assert.equal(JSON.parse(readFileSync(join(dir, 'schedule.json'), 'utf8')).startDate, '2026-09-14');
});

test('AI 导入：坏数据要指名第几条，不能静默吞', async () => {
  const dir = mkdtempSync(join(tmpdir(), 'sched5-'));
  const w = CLASS_SCHEDULE.create({ dataDir: dir, cfg: CLASS_SCHEDULE.defaults() });
  const importer = byName(w, 'schedule_import').handler;
  await assert.rejects(
    () => importer({ startDate: '2026-09-07', courses: [{ courseName: 'x', day: 8, startNode: 1 }] }),
    /第 1 条（x）：day 必须是 1-7/,
  );
  await assert.rejects(
    () => importer({ startDate: '9月7日', courses: [{ courseName: 'x', day: 1, startNode: 1 }] }),
    /YYYY-MM-DD/,
  );
  await assert.rejects(
    () => importer({ startDate: '2026-09-07', courses: [{ courseName: 'x', day: 1, startNode: 12, step: 3 }] }),
    /超出作息表/,
  );
});

// ------------------------------------------------------------------ 面板

test('面板：webUi 声明三块，invoke(state) 给出结构', async () => {
  const dir = mkdtempSync(join(tmpdir(), 'sched6-'));
  writeFileSync(join(dir, 'schedule.json'), JSON.stringify(sample));
  const w = CLASS_SCHEDULE.create({ dataDir: dir, cfg: CLASS_SCHEDULE.defaults() });
  await w.start({ log: { info() {}, warn() {} }, pushEvent: async () => {} });

  const decl = w.webUi('zh');
  assert.equal(decl.label, '适人大学课程表Pro');
  assert.deepEqual(decl.panels.map((p) => p.id), ['today', 'week', 'setup', 'guide', 'about']);
  assert.equal(typeof decl.invoke, 'function');

  const s = await decl.invoke('today', 'state');
  assert.equal(s.empty, false);
  assert.equal(s.week >= 1, true);
  assert.equal(s.courses, 4);
  assert.ok(Array.isArray(s.today));
  for (const c of s.today) assert.ok(['past', 'now', 'future'].includes(c.state));
  assert.ok(s.filePath.endsWith('schedule.json'));

  // reload 也要能走通
  const s2 = await decl.invoke('today', 'reload');
  assert.equal(s2.courses, 4);
  await assert.rejects(() => decl.invoke('today', 'nope'), /unknown method/);
  await w.stop();
});

test('面板：没数据时 state.empty 为 true 且不抛', async () => {
  const dir = mkdtempSync(join(tmpdir(), 'sched7-'));
  const w = CLASS_SCHEDULE.create({ dataDir: dir, cfg: CLASS_SCHEDULE.defaults() });
  const s = await w.invokeUi('today', 'state');
  assert.equal(s.empty, true);
  assert.deepEqual(s.today, []);
  assert.equal(s.next, null);
});

test('面板 client：导出的 bundle 三个面板都挂了 mount', async () => {
  const mod = await import('../src/webui/client.js');
  const bundle = mod.default;
  assert.deepEqual(Object.keys(bundle.panels).sort(), ['about', 'guide', 'setup', 'today', 'week']);
  for (const p of Object.values(bundle.panels)) assert.equal(typeof p.mount, 'function');
});
// ------------------------------------------------------------------ 采集

test('采集：表格压成格子，跨行跨列带标记', async () => {
  const { tableToGrid } = await import('../src/grab.js');
  const html = '<table><tr><th>节次</th><th colspan="2">星期</th></tr>'
    + '<tr><td rowspan="2">1-2</td><td>高数<br>B203</td><td> </td></tr>'
    + '<tr><td>英语</td><td>体育</td></tr></table>';
  const { rows, cells } = tableToGrid(html);
  assert.equal(rows.length, 3);
  assert.equal(rows[0][1], '星期 {c2}');
  assert.equal(rows[1][0], '1-2 {r2}');
  assert.equal(rows[1][1], '高数 B203');
  assert.ok(cells >= 6);
});

test('采集：挑最大的表；没有表就用纯文本兜底', async () => {
  const { compactGrab, grabToText } = await import('../src/grab.js');
  const small = '<table><tr><td>a</td></tr></table>';
  const big = `<table>${'<tr><td>x</td><td>y</td><td>z</td></tr>'.repeat(4)}</table>`;
  const c = compactGrab({ title: 'T', url: 'https://jw.example/kb', tables: [small, big] });
  assert.equal(c.grids.length, 1);
  assert.equal(c.grids[0].cells, 12);
  assert.match(grabToText(c), /来源：T — https:\/\/jw\.example\/kb/);

  const f = compactGrab({ title: 'T', url: 'data:text/html,xxx', text: '  高等数学   B203\n\n\n英语  ', tables: [] });
  assert.equal(f.grids.length, 0);
  assert.match(f.fallback, /高等数学/);
  assert.match(grabToText(f), /\(data URL\)/);
});
// ------------------------------------------------------------------ 接口侧信道

test('接口：像课表的响应给高分，不像的给 0', async () => {
  const { NetLog } = await import('../src/netlog.js');
  const log = new NetLog({ send: async () => ({}), on: () => () => {} }, 's1');
  const kb = log.score('https://jw.example/app/kb/list.do', '{"data":{"courses":[{"kcmc":"高数"}]}}');
  const noise = log.score('https://cdn.example/analytics.gif', 'GIF89a...');
  assert.ok(kb >= 5, `kb score=${kb}`);
  assert.equal(noise, 0);
  // 结构分：顶层数组 + 中文关键词
  assert.ok(log.score('https://x/y', '[{"课程":"高数"}]') >= 3);
});

test('接口：候选按分数排序、URL 去重，文本里 JSON 会美化', async () => {
  const { NetLog, apiToText } = await import('../src/netlog.js');
  const log = new NetLog({ send: async () => ({}), on: () => () => {} }, 's1');
  log.items = [
    { url: 'a', score: 1, body: '{"x":1}', mime: 'application/json' },
    { url: 'b', score: 9, body: '{"kcmc":"高等数学","zcd":"1-16"}', mime: 'application/json' },
    { url: 'b', score: 8, body: '{"dup":1}', mime: 'application/json' },
  ];
  const c = log.candidates(2);
  assert.equal(c.length, 2);
  assert.equal(c[0].url, 'b');
  assert.equal(c[0].score, 9);
  const text = apiToText(c);
  assert.match(text, /接口 1（score 9）/);
  assert.match(text, /"kcmc": "高等数学"/);
});
// ------------------------------------------------------------------ 标签 / 自定义

test('面板：setCourseMeta 走数组参数，落盘并能读回来', async () => {
  const dir = mkdtempSync(join(tmpdir(), 'sched-meta-'));
  writeFileSync(join(dir, 'schedule.json'), JSON.stringify(sample));
  const w = CLASS_SCHEDULE.create({ dataDir: dir, cfg: CLASS_SCHEDULE.defaults() });
  await w.start({ log: { info() {}, warn() {} }, pushEvent: async () => {} });

  // 宿主就是这么调的：第二参是数组
  const r = await w.invokeUi('week', 'setCourseMeta', [{
    courseName: '高等数学',
    note: '后天这节课要交实践报告，别忘了带 U 盘',
    emoji: '📐',
    color: '#3f8f6b',
  }]);
  assert.match(r.text, /高等数学/);

  const saved = JSON.parse(readFileSync(join(dir, 'customize.json'), 'utf8'));
  assert.equal(saved['高等数学'].emoji, '📐');
  assert.equal(saved['高等数学'].color, '#3f8f6b');
  assert.match(saved['高等数学'].note, /实践报告/);

  const s = await w.invokeUi('week', 'state');
  const hit = s.weekDays.flatMap((d) => d.courses).find((c) => c.courseName === '高等数学');
  assert.equal(hit.emoji, '📐');
  assert.match(hit.note, /实践报告/);

  // 模型读今天也该看见那句备注
  const today = w.tools().find((t) => t.name === 'schedule_today');
  await w.stop();
});

test('自定义：字段长度和数量都夹住', async () => {
  const { cleanCourseMeta } = await import('../src/customize.js');
  const m = cleanCourseMeta({
    emoji: '📐📐📐', color: '#ABCDEF', note: 'x'.repeat(500),
    tags: ['a', 'a', 'b', 'c', 'd', 'e', 'f', 'g'],
  });
  assert.equal(m.emoji.length, 2);
  assert.equal(m.color, '#abcdef');
  assert.equal(m.note.length, 200);
  assert.equal(m.tags.length, 6);
  assert.deepEqual(m.tags.slice(0, 2), ['a', 'b']);
});
test('面板：隐藏作者写进 ui-prefs.json，state 能读回', async () => {
  const dir = mkdtempSync(join(tmpdir(), 'sched-pref-'));
  writeFileSync(join(dir, 'schedule.json'), JSON.stringify(sample));
  const w = CLASS_SCHEDULE.create({ dataDir: dir, cfg: CLASS_SCHEDULE.defaults() });
  await w.start({ log: { info() {}, warn() {} }, pushEvent: async () => {} });

  assert.equal((await w.invokeUi('today', 'state')).authorHidden, false);
  const r = await w.invokeUi('today', 'setUiPref', [{ authorHidden: true }]);
  assert.equal(r.authorHidden, true);
  assert.equal(JSON.parse(readFileSync(join(dir, 'ui-prefs.json'), 'utf8')).authorHidden, true);

  // 重启后仍然是隐藏的
  const w2 = CLASS_SCHEDULE.create({ dataDir: dir, cfg: CLASS_SCHEDULE.defaults() });
  await w2.start({ log: { info() {}, warn() {} }, pushEvent: async () => {} });
  assert.equal((await w2.invokeUi('today', 'state')).authorHidden, true);
  await w.stop(); await w2.stop();
});
test('一周视图：每张卡都带周次标签（回归：之前是空的）', async () => {
  const dir = mkdtempSync(join(tmpdir(), 'sched-wk-'));
  writeFileSync(join(dir, 'schedule.json'), JSON.stringify(sample));
  const w = CLASS_SCHEDULE.create({ dataDir: dir, cfg: CLASS_SCHEDULE.defaults() });
  await w.start({ log: { info() {}, warn() {} }, pushEvent: async () => {} });

  const s = await w.invokeUi('week', 'state');
  const all = s.weekDays.flatMap((d) => d.courses);
  assert.ok(all.length >= 3, `应至少 3 条，实际 ${all.length}`);
  for (const c of all) assert.match(c.weeks ?? '', /周/, `${c.courseName} 缺周次`);

  const math = all.find((c) => c.courseName === '高等数学');
  assert.equal(math.weeks, '1-16周');
  const pe = all.find((c) => c.courseName.includes('体育'));
  assert.equal(pe.weeks, '1-15周(单)');
  await w.stop();
});
// ------------------------------------------------------------------ 作息

test('作息：整体平移，全表生效', async () => {
  const dir = mkdtempSync(join(tmpdir(), 'sched-times-'));
  writeFileSync(join(dir, 'schedule.json'), JSON.stringify(sample));
  const w = CLASS_SCHEDULE.create({ dataDir: dir, cfg: CLASS_SCHEDULE.defaults() });
  await w.start({ log: { info() {}, warn() {} }, pushEvent: async () => {} });

  const r = await w.invokeUi('week', 'setTimes', [{ shiftMinutes: 20 }]);
  assert.match(r.text, /08:20/);

  const saved = JSON.parse(readFileSync(join(dir, 'schedule.json'), 'utf8'));
  assert.equal(saved.timeList[0].startTime, '08:20');
  assert.equal(saved.timeList[0].endTime, '09:05');
  assert.equal(saved.timeList[3].startTime, '11:15'); // 10:55 + 20

  // 课表里取到的时间也跟着变
  const s = await w.invokeUi('week', 'state');
  const first = s.weekDays[0].courses[0];
  assert.equal(first.startTime, '08:20');
  await w.stop();
});

test('作息：负向平移、覆盖式、坏输入都拦住', async () => {
  const dir = mkdtempSync(join(tmpdir(), 'sched-times2-'));
  writeFileSync(join(dir, 'schedule.json'), JSON.stringify(sample));
  const w = CLASS_SCHEDULE.create({ dataDir: dir, cfg: CLASS_SCHEDULE.defaults() });
  await w.start({ log: { info() {}, warn() {} }, pushEvent: async () => {} });

  await w.invokeUi('week', 'setTimes', [{ shiftMinutes: -60 }]);
  assert.match((await w.invokeUi('week', 'state')).weekDays.find((d) => d.courses.length).courses[0].startTime, /^0?7:/);

  await w.invokeUi('week', 'setTimes', [{ times: [{ node: 1, startTime: '8:30', endTime: '9:15' }] }]);
  const s2 = await w.invokeUi('week', 'state');
  assert.equal(s2.weekDays.flatMap((d) => d.courses)[0].startTime, '08:30');

  await assert.rejects(() => w.invokeUi('week', 'setTimes', [{ shiftMinutes: 0 }]), /要给 shiftMinutes/);
  await assert.rejects(
    () => w.invokeUi('week', 'setTimes', [{ times: [{ node: 1, startTime: '8点半', endTime: '9:15' }] }]),
    /不是 HH:MM/,
  );
  await w.stop();
});

test('采集：从页面文本里挑出时刻', async () => {
  const { pickTimeHints } = await import('../src/grab.js');
  const hints = pickTimeHints('第1节 08:20-09:05 第2节 09:15-10:00 18:30 概率 1:30:00');
  assert.deepEqual(hints.slice(0, 3), ['08:20', '09:05', '09:15']);
  assert.equal(hints.includes('18:30'), true);
});