#!/usr/bin/env node
/**
 * 生成预览页：把 dist/webui.js 内联进一个独立 HTML，配假数据，
 * 双击就能看面板长什么样，不用装 Coo、不用开服务器。
 */
import { readFileSync, writeFileSync, mkdirSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { coursesOn, isoDayOf, nextCourse, weekOf, ymd } from '../src/schedule.js';
import { normalize } from '../src/world.js';

const root = dirname(dirname(fileURLToPath(import.meta.url)));
const bundleSrc = readFileSync(join(root, 'dist/webui.js'), 'utf8')
  .replace(/export\s+default\s+bundle;?/, 'window.__wsBundle = bundle;');

const sample = JSON.parse(readFileSync(join(root, 'samples/schedule.sample.json'), 'utf8'));
const sched = normalize(sample);

// 造一个「第 13 周、周三上午 09:30」的现场
const now = new Date(2026, 11, 2, 9, 30);
const nowMin = now.getHours() * 60 + now.getMinutes();
const today = coursesOn(sched, now).map((c) => ({
  courseName: c.courseName,
  room: c.room,
  teacher: c.teacher,
  startTime: c.startTime,
  endTime: c.endTime,
  node: c.node,
  step: c.step,
  state: nowMin >= c.endMin ? 'past' : nowMin >= c.startMin ? 'now' : 'future',
}));
const n = nextCourse(sched, now);

const state = {
  empty: false,
  tableName: sched.tableName,
  startDate: sched.startDate,
  week: weekOf(now, sched.startDate),
  dateLabel: ymd(now),
  dayIndex: isoDayOf(now),
  today,
  next: n ? {
    courseName: n.course.courseName,
    startTime: n.course.startTime,
    endTime: n.course.endTime,
    node: n.course.node,
    step: n.course.step,
    room: n.course.room,
    teacher: n.course.teacher,
    minutesUntil: n.minutesUntil,
    at: Date.now() + n.minutesUntil * 60000,
    isToday: true,
    dateLabel: n.date,
    dayIndex: isoDayOf(new Date(Date.now() + n.minutesUntil * 60000)),
  } : null,
  courses: sched.courseList.length,
  filePath: 'C:\\Users\\you\\AppData\\Roaming\\Coopanion\\worlds\\class-schedule\\schedule.json',
  leadMinutes: 15,
};

const html = `<!doctype html>
<html lang="zh"><head><meta charset="utf-8">
<title>课表面板 · 预览</title>
<style>
  :root { color-scheme: light dark; }
  body {
    margin: 0; padding: 32px 20px 64px;
    font-family: "Segoe UI", "PingFang SC", "Microsoft YaHei", system-ui, sans-serif;
    background:
      radial-gradient(90% 60% at 0% 0%, rgba(120,160,255,.16), transparent 60%),
      radial-gradient(80% 50% at 100% 0%, rgba(255,170,120,.14), transparent 55%),
      #f7f7fa;
    color: #1b1b1f;
  }
  @media (prefers-color-scheme: dark) {
    body { background:
      radial-gradient(90% 60% at 0% 0%, rgba(90,120,220,.20), transparent 60%),
      radial-gradient(80% 50% at 100% 0%, rgba(200,120,80,.14), transparent 55%),
      #14141a; color: #ececf1; }
  }
  .wrap { max-width: 520px; margin: 0 auto; }
  .cap { font-size: 12px; opacity: .55; margin: 0 0 10px; letter-spacing: .08em; text-transform: uppercase; }
  .panel { padding: 18px; border-radius: 20px; background: color-mix(in srgb, currentColor 4%, transparent);
           border: 1px solid color-mix(in srgb, currentColor 10%, transparent); margin-bottom: 28px; }
</style></head>
<body><div class="wrap">
  <p class="cap">today · 有课表</p>
  <div class="panel" id="p1"></div>
  <p class="cap">today · 空态（首次进来看到的就是这个）</p>
  <div class="panel" id="p0"></div>
  <p class="cap">setup · 导入指引</p>
  <div class="panel" id="p2"></div>
  <p class="cap">about · 说明</p>
  <div class="panel" id="p3"></div>
</div>
<script>${bundleSrc}</script>
<script>
const STATE = ${JSON.stringify(state)};
const EMPTY = { empty: true, tableName: "", startDate: "", week: 0, dateLabel: "2026-12-03", dayIndex: 4, today: [], next: null, courses: 0, filePath: "" };
const ctx = (root) => ({
  root,
  invoke: async (method) => (method === 'reload' ? STATE : STATE),
  interval: () => 0,
});
window.__wsBundle.panels.today.mount({ root: document.getElementById('p0'), invoke: async () => EMPTY, interval: () => 0 });
window.__wsBundle.panels.today.mount(ctx(document.getElementById('p1')));
window.__wsBundle.panels.setup.mount(ctx(document.getElementById('p2')));
window.__wsBundle.panels.about.mount(ctx(document.getElementById('p3')));
</script>
</body></html>`;

mkdirSync(join(root, 'preview'), { recursive: true });
writeFileSync(join(root, 'preview/preview.html'), html, 'utf8');
console.log(`preview/preview.html  ${(Buffer.byteLength(html) / 1024).toFixed(1)} KB`);
