#!/usr/bin/env node
/**
 * 把课表导成 World 能吃的 schedule.json。
 *
 * 三种输入：
 *   1. WakeUp 导出的/抓到的 JSON（{courseList, timeList, startDate}）
 *   2. `.wakeup_schedule` 那种多行 JSON（每行一个对象，取含 courseList 的那行）
 *   3. CSV：课程名,星期,开始节,节数,教室,老师,周数
 *      周数写 `1-16` 或 `1,3,5,7` 或留空（= 全周 1..maxWeek）
 *
 * 用法：
 *   node tools/import.mjs input.csv   --start-date 2026-09-07 --table 2026秋
 *   node tools/import.mjs backup.json --out "D:\coopa\Coopanion\data\...\schedule.json"
 */
import { readFileSync, writeFileSync } from 'node:fs';
import { extname, resolve } from 'node:path';

const args = process.argv.slice(2);
if (!args.length || args[0] === '-h' || args[0] === '--help') {
  console.log(`用法：node tools/import.mjs <input.csv|input.json> [--out path] [--start-date YYYY-MM-DD] [--table 名字] [--times times.json]`);
  process.exit(args.length ? 0 : 1);
}

const opt = (name, dflt = '') => {
  const i = args.indexOf(`--${name}`);
  return i >= 0 && args[i + 1] ? args[i + 1] : dflt;
};

const input = resolve(args[0]);
const out = opt('out', 'schedule.json');
const startDate = opt('start-date', '');
const tableName = opt('table', '我的课表');

/** 12 节的默认作息，可用 --times 覆盖。 */
const DEFAULT_TIMES = [
  ['08:00', '08:45'], ['08:55', '09:40'], ['10:00', '10:45'], ['10:55', '11:40'],
  ['14:00', '14:45'], ['14:55', '15:40'], ['16:00', '16:45'], ['16:55', '17:40'],
  ['19:00', '19:45'], ['19:55', '20:40'], ['20:50', '21:35'], ['21:45', '22:30'],
].map(([startTime, endTime], i) => ({ node: i + 1, startTime, endTime }));

const raw = readFileSync(input, 'utf8');
const ext = extname(input).toLowerCase();

let schedule;

if (ext === '.json' || raw.trimStart().startsWith('{')) {
  // 单对象，或多行 NDJSON：取第一个含 courseList 的对象
  const candidates = raw
    .split(/\r?\n(?=\{)/)
    .map((s) => s.trim())
    .filter(Boolean)
    .map((s) => { try { return JSON.parse(s); } catch { return null; } })
    .filter(Boolean);
  const hit = candidates.find((o) => Array.isArray(o.courseList)) ?? candidates[0];
  if (!hit) throw new Error('解析不出 JSON');
  schedule = {
    tableName: hit.tableName ?? tableName,
    startDate: hit.startDate ?? startDate,
    maxWeek: hit.maxWeek ?? 20,
    timeList: hit.timeList ?? DEFAULT_TIMES,
    courseList: hit.courseList ?? [],
  };
} else {
  schedule = csvToSchedule(raw);
}

function csvToSchedule(text) {
  const lines = text.split(/\r?\n/).map((l) => l.trim()).filter(Boolean);
  const rows = lines[0]?.includes('课程') ? lines.slice(1) : lines;
  const courseList = [];
  for (const row of rows) {
    // 周数里可能带逗号（1,3,5），所以后面几列要重新拼回去
    const parts = row.split(',').map((s) => s.trim());
    const [name, day, node, step, room, teacher] = parts;
    const weeks = parts.slice(6).join(',');
    if (!name || !day || !node) continue;
    const c = {
      courseName: name,
      day: Number(day),
      startNode: Number(node),
      step: Number(step || 1),
      room: room || '',
      teacher: teacher || '',
      type: 0,
    };
    const w = parseWeeks(weeks, schedule?.maxWeek ?? 20);
    if (w) {
      c.stepWeekList = w.list;
      c.startWeek = w.list[0];
      c.endWeek = w.list[w.list.length - 1];
    } else {
      c.startWeek = 1;
      c.endWeek = 20;
    }
    courseList.push(c);
  }
  return {
    tableName,
    startDate,
    maxWeek: 20,
    timeList: DEFAULT_TIMES,
    courseList,
  };
}

function parseWeeks(s) {
  if (!s || s === '*' || s === '全部') return null;
  const set = new Set();
  for (const part of s.split(/[,，、]/)) {
    const m = /^(\d+)\s*-\s*(\d+)$/.exec(part.trim());
    if (m) {
      for (let i = Number(m[1]); i <= Number(m[2]); i++) set.add(i);
    } else if (/^\d+$/.test(part.trim())) {
      set.add(Number(part.trim()));
    }
  }
  const list = [...set].sort((a, b) => a - b);
  return list.length ? { list } : null;
}

if (!schedule.startDate) {
  console.error('缺少 --start-date（第 1 周周一，例如 2026-09-07），否则算不出第几周');
  process.exit(2);
}

writeFileSync(out, JSON.stringify(schedule, null, 2), 'utf8');
console.log(`已写入 ${out}`);
console.log(`  学期：${schedule.tableName}　开学日：${schedule.startDate}`);
console.log(`  课程：${schedule.courseList.length} 条　节次表：${schedule.timeList.length} 节`);
