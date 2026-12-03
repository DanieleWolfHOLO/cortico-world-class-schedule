/**
 * 课程表 World。
 *
 * 硬约束（照抄 mood / extra-actions 的规矩）：
 * 1. **不联网、不调 WakeUp 的云接口。** 数据只来自本地 schedule.json（你自己填、或跑 tools/import.mjs 从
 *    教务系统/CSV 转过来）。这样它永远不会因为 App 更新或签名变化而烂掉。
 * 2. **只读。** 三个工具全是 read，没有写入口 —— 课表被模型改了就没意义了。
 * 3. **事件只说事、不催。** 上课前推的是「什么课、几点、在哪」，不替她安排话术。
 */
import {
  copyFileSync, existsSync, mkdirSync, readFileSync, statSync, writeFileSync,
} from 'node:fs';
import { dirname, join } from 'node:path';
import { evalInPage, launchBrowser, listFrames, listPages, worldOf } from './cdp.js';
import { cleanCourseMeta, loadMeta, loadPrefs, saveMeta, savePrefs } from './customize.js';
import { COLLECT_JS, compactGrab, grabToText } from './grab.js';
import { buildSchedule, summarize } from './import.js';
import { apiToText, NetLog } from './netlog.js';
import {
  coursesOn, isoDayOf, line, nextCourse, weekOf, ymd,
} from './schedule.js';

export const ID = 'class-schedule';
export const SAVE_NAME = 'schedule.json';

/** 代码版本标记。启动时打进日志，用来确认「跑的是不是新代码」。 */
export const BUILD = '0.12.0+guide';

/** 自动识别用的页面指纹：URL + 表格数 + 非空单元格规模。便宜、够用。 */
/**
 * 自动识别用的页面指纹：表格规模 + 正文长度 + 有没有星期词。
 * 有表格的学校看 cells；div/canvas 布局的学校（没表格）看正文里的星期词，否则永远触发不了。
 */
const SIGNATURE_JS = `(() => {
  let cells = 0;
  const t = document.querySelectorAll('table');
  for (const x of t) for (const r of (x.rows || [])) cells += (r.cells ? r.cells.length : 0);
  const body = document.body ? (document.body.innerText || '') : '';
  const wd = /星期[一二三四五六日天]|周[一二三四五六日]|Monday|Tuesday/i.test(body);
  const len = body.length;
  return {
    url: location.href.slice(0, 200), tables: t.length, cells, len, wd,
    raw: location.href + '|' + t.length + '|' + cells + '|' + len + '|' + (wd ? 1 : 0),
  };
})()`;

/** 至少这么大才可能是课表，避免把导航栏的小表当课表。 */
const MIN_CELLS = 12;

/** 周次的人类读法：1-16周 / 1-8,10-16周 / 1-15周(单)。 */

/** 'H:MM' → 'HH:MM' */
function pad(hhmm) {
  const [h, m] = String(hhmm).split(':');
  return `${String(Number(h)).padStart(2, '0')}:${m}`;
}

/** 'HH:MM' 平移若干分钟，跨天按 24h 回绕。 */
function shiftClock(hhmm, minutes) {
  const [h, m] = String(hhmm).split(':').map(Number);
  if (!Number.isFinite(h) || !Number.isFinite(m)) return hhmm;
  let total = ((h * 60 + m + minutes) % 1440 + 1440) % 1440;
  return `${String(Math.floor(total / 60)).padStart(2, '0')}:${String(total % 60).padStart(2, '0')}`;
}
function weeksLabel(c) {
  const type = Number(c.type ?? 0);
  const suffix = type === 1 ? '(单)' : type === 2 ? '(双)' : '';
  const list = Array.isArray(c.stepWeekList) ? c.stepWeekList : null;
  if (list && list.length) {
    if (list.length === 1) return `${list[0]}周${suffix}`;
    const gaps = [];
    let start = list[0];
    let prev = list[0];
    for (let i = 1; i < list.length; i++) {
      const w = list[i];
      if (w === prev + 1) { prev = w; continue; }
      gaps.push(start === prev ? `${start}` : `${start}-${prev}`);
      start = w; prev = w;
    }
    gaps.push(start === prev ? `${start}` : `${start}-${prev}`);
    return `${gaps.join(',')}周${suffix}`;
  }
  const s = Number(c.startWeek ?? 1);
  const e = Number(c.endWeek ?? 0);
  if (!e) return '';
  return s === e ? `${s}周${suffix}` : `${s}-${e}周${suffix}`;
}

/** 没有表格时的兜底门槛：正文够长且出现了星期词。 */
const MIN_TEXT = 900;

/** 工具声明。实例的 tools() 从这里取描述，只补 handler。 */
export const TOOLS = [
  {
    name: 'schedule_today',
    description: '读今天的课表：第几周、今天几节课、每节的时间和教室。被问「今天有课吗」时用。',
    parameters: { type: 'object', properties: {}, additionalProperties: false },
    tags: ['read', 'snapshot'],
  },
  {
    name: 'schedule_next',
    description: '读下一节课：是什么课、几点开始、还有多少分钟、在哪。',
    parameters: { type: 'object', properties: {}, additionalProperties: false },
    tags: ['read', 'snapshot'],
  },
  {
    name: 'schedule_week',
    description: '读现在是第几周、学期名、开学日。判断「这周是不是单周」时用。',
    parameters: { type: 'object', properties: {}, additionalProperties: false },
    tags: ['read'],
  },
  {
    name: 'schedule_login',
    description:
      '打开一个独立浏览器窗口，让用户在里面自己登录教务系统。凭据不经过你、也不落盘。'
      + '只在用户说「帮我导课表 / 登录教务」时调用一次；已经开着就别重复开。',
    parameters: {
      type: 'object',
      properties: {
        url: { type: 'string', description: '要打开的教务网址；不知道就留空，用户自己输' },
      },
      additionalProperties: false,
    },
    tags: ['write'],
  },
  {
    name: 'schedule_grab',
    description:
      '读那个浏览器现在打开的页面，把最大的几张表压成格子文本给你。'
      + '用户说「登录好了 / 到课表页了」之后调用，然后把格子里的课整理进 schedule_import。',
    parameters: { type: 'object', properties: {}, additionalProperties: false },
    tags: ['read'],
  },
  {
    name: 'schedule_close',
    description: '关掉那个登录用的浏览器窗口。导完或者用户说不用了时调用。',
    parameters: { type: 'object', properties: {}, additionalProperties: false },
    tags: ['write'],
  },
  {
    name: 'schedule_tag',
    description:
      '给一门课贴标签 / 设头像 / 改颜色 / 加备注。用户说「这门课难」「标成实验课」时用；'
      + '贴过的标签会出现在你之后读到的课表里，也会写进课表面板。',
    parameters: {
      type: 'object',
      properties: {
        courseName: { type: 'string', description: '课程名，要和课表里的一字不差' },
        tags: {
          type: 'array',
          items: { type: 'string' },
          description: '标签，最多 6 个，每个不超过 12 字；传空数组 = 清空',
        },
        emoji: { type: 'string', description: '头像：一个 emoji 或一两个字符，例如 🧪 / 高' },
        color: { type: 'string', description: '颜色 #rrggbb' },
        note: { type: 'string', description: '一句话备注，40 字以内' },
      },
      required: ['courseName'],
      additionalProperties: false,
    },
    tags: ['write'],
  },
  {
    name: 'schedule_times',
    description:
      '改作息时间。学校不是 8:00 上课（比如 8:20）时用它：要么给 shiftMinutes 整体平移，'
      + '要么给完整 times 数组覆盖。改完「第几节几点」会立刻全表生效。',
    parameters: {
      type: 'object',
      properties: {
        shiftMinutes: {
          type: 'integer',
          minimum: -180,
          maximum: 180,
          description: '整体平移多少分钟，正数推后。用于「我们早八是 8:20」这种',
        },
        times: {
          type: 'array',
          description: '完整作息表（可选，覆盖式）。给了就忽略 shiftMinutes。',
          items: {
            type: 'object',
            properties: {
              node: { type: 'integer', minimum: 1 },
              startTime: { type: 'string', description: 'HH:MM' },
              endTime: { type: 'string', description: 'HH:MM' },
            },
            required: ['node', 'startTime', 'endTime'],
            additionalProperties: false,
          },
        },
      },
      additionalProperties: false,
    },
    tags: ['write'],
  },
  {
    name: 'schedule_import',
    description:
      '把识别好的课程写进课表文件。用户发了课表截图/网页/一段文字，你先自己认成下面的结构再调这个工具；'
      + '不要自己猜开学日，问用户「第 1 周的周一」再填。会覆盖旧表并自动留 .bak 备份。',
    parameters: {
      type: 'object',
      properties: {
        startDate: {
          type: 'string',
          description: '第 1 周的周一，YYYY-MM-DD。填错整张表周次全错，不确定就问用户。',
        },
        tableName: { type: 'string', description: '学期名，例如「2026秋」' },
        courses: {
          type: 'array',
          description: '课程列表。同一门课不同星期/不同周次要拆成多条。',
          items: {
            type: 'object',
            properties: {
              courseName: { type: 'string' },
              day: { type: 'integer', minimum: 1, maximum: 7, description: '1=周一 … 7=周日' },
              startNode: { type: 'integer', minimum: 1, description: '从第几节开始' },
              step: { type: 'integer', minimum: 1, description: '连上几节，默认 1' },
              room: { type: 'string' },
              teacher: { type: 'string' },
              weeks: {
                type: 'string',
                description: '周次："1-16" 或 "1,3,5" 或 "单周"/"双周"；留空 = 全周',
              },
            },
            required: ['courseName', 'day', 'startNode'],
            additionalProperties: false,
          },
        },
        times: {
          type: 'array',
          description: '作息表（可选）。不给就用默认 12 节。学校节次时间不同时再传。',
          items: {
            type: 'object',
            properties: {
              node: { type: 'integer' },
              startTime: { type: 'string', description: 'HH:MM' },
              endTime: { type: 'string', description: 'HH:MM' },
            },
            required: ['node', 'startTime', 'endTime'],
            additionalProperties: false,
          },
        },
      },
      required: ['startDate', 'courses'],
      additionalProperties: false,
    },
    tags: ['write'],
  },
];

export class ClassScheduleWorld {
  /** 宿主会拿它跟定义里的 id 对比，不一致直接拒绝加载 —— 别删。 */
  id = ID;

  constructor({ dataDir, cfg }) {
    if (!dataDir) throw new Error('缺少 WorldContext.dataDir');
    this.cfg = cfg ?? {};
    this.dataDir = dataDir;
    this.host = null;
    this.schedule = null;
    this.filePath = '';
    this.timer = null;
    this.announced = new Set();
    this.dayPlanDone = '';
    this.lastMtime = 0;
    this.browser = null;
    this.nets = new Map();
    this.pageSessions = new Map();
    this.watchTimer = null;
    this.watchSig = '';
    this.watchHits = 0;
    this.autoGrabbed = false;
    this.metaFile = '';
    this.meta = {};
    this.prefsFile = '';
    this.prefs = {};
  }

  async start(host) {
    this.host = host;
    const cfgPath = typeof this.cfg.schedulePath === 'string' ? this.cfg.schedulePath.trim() : '';
    this.filePath = cfgPath || join(this.dataDir, SAVE_NAME);
    const m = loadMeta(this.dataDir);
    this.metaFile = m.file;
    this.meta = m.meta;
    const pf = loadPrefs(this.dataDir);
    this.prefsFile = pf.file;
    this.prefs = pf.prefs;
    this.reload(true);
    if (!this.schedule) {
      host.log?.info?.('课表世界：还没数据', { build: BUILD, path: this.filePath });
      return;
    }
    host.log?.info?.('课表世界已加载', {
      build: BUILD,
      table: this.schedule.tableName ?? '',
      courses: (this.schedule.courseList ?? []).length,
      week: this.week(),
    });
    this.tick();
    this.timer = setInterval(() => this.tick(), 60_000);
    // 分钟级够了；不追求秒级，避免无谓唤醒。
    this.timer.unref?.();
  }

  async stop() {
    if (this.timer) clearInterval(this.timer);
    this.timer = null;
    this.stopWatch();
    this.stopNets();
    if (this.browser) {
      try { this.browser.close(); } catch { /* ignore */ }
      this.browser = null;
    }
    this.host = null;
  }

  /** 给 persona 的轻量上下文：两句话，不塞整张表。 */
  envPromptVars() {
    if (!this.schedule) return {};
    const today = coursesOn(this.schedule, new Date());
    const next = nextCourse(this.schedule, new Date());
    return {
      schedule_week: `第 ${this.week()} 周`,
      schedule_today: today.length ? `今天 ${today.length} 节课` : '今天没课',
      schedule_next: next
        ? `下一节 ${next.course.courseName} ${next.course.startTime}（${next.minutesUntil} 分钟后）`
        : '近期没有课',
    };
  }

  tools() {
    // 没有数据时把登录/抓取也挂出来：这正是它最该被用到的时刻。
    const list = [
      { ...this.spec('schedule_login'), handler: async (args) => this.openLogin(args) },
      { ...this.spec('schedule_grab'), handler: async () => this.grabNow() },
      { ...this.spec('schedule_close'), handler: async () => this.closeBrowser() },
      { ...this.spec('schedule_import'), handler: async (args) => this.importSchedule(args) },
    ];
    if (!this.schedule) return list;
    list.push(
      { ...this.spec('schedule_today'), handler: async () => this.readToday() },
      { ...this.spec('schedule_week'), handler: async () => this.readWeek() },
      { ...this.spec('schedule_next'), handler: async () => this.readNext() },
      { ...this.spec('schedule_tag'), handler: async (args) => this.setCourseMeta(args) },
      { ...this.spec('schedule_times'), handler: async (args) => this.setTimes(args) },
    );
    return list;
  }

  /**
   * 改作息。两种用法：
   *   shiftMinutes  —— 整体平移（「我们早八是 8:20」这种最常见）
   *   times         —— 直接覆盖整张作息表
   */
  setTimes(args = {}) {
    if (!this.schedule) throw new Error('还没有课表：先导入');
    const current = this.schedule.timeList ?? [];
    let next;

    if (Array.isArray(args.times) && args.times.length) {
      next = args.times.map((t) => {
        const node = Number(t.node);
        const startTime = String(t.startTime ?? '').trim();
        const endTime = String(t.endTime ?? '').trim();
        if (!(node >= 1)) throw new Error(`times 里有不合法的 node：${t.node}`);
        if (!/^\d{1,2}:\d{2}$/.test(startTime)) throw new Error(`第 ${node} 节 startTime 不是 HH:MM`);
        if (!/^\d{1,2}:\d{2}$/.test(endTime)) throw new Error(`第 ${node} 节 endTime 不是 HH:MM`);
        return { node, startTime: pad(startTime), endTime: pad(endTime) };
      }).sort((a, b) => a.node - b.node);
    } else {
      const shift = Math.max(-180, Math.min(180, Math.round(Number(args.shiftMinutes ?? 0))));
      if (!shift) throw new Error('要给 shiftMinutes（分钟）或者完整 times');
      next = current.map((t) => ({
        node: t.node,
        startTime: shiftClock(t.startTime, shift),
        endTime: shiftClock(t.endTime, shift),
      }));
    }

    this.schedule.timeList = next;
    try {
      writeFileSync(this.filePath, JSON.stringify(this.schedule, null, 2), 'utf8');
    } catch (err) {
      throw new Error(`写不进去：${err.message}`);
    }
    this.announced = new Set();
    this.dayPlanDone = '';
    const first = next[0];
    const last = next[next.length - 1];
    return {
      text: `作息已更新：第 ${first.node} 节 ${first.startTime}-${first.endTime}，`
        + `第 ${last.node} 节 ${last.startTime}-${last.endTime}（共 ${next.length} 节）。`,
    };
  }

  /** 把用户/模型设的头像、颜色、标签贴到课程对象上。 */
  decorate(c) {
    const m = this.meta[c.courseName] ?? {};
    return {
      ...c,
      emoji: m.emoji ?? '',
      color: m.color ?? '',
      tags: m.tags ?? [],
      note: m.note ?? '',
      weeks: weeksLabel(c),
    };
  }

  /** 给一门课写 meta（标签/头像/颜色/备注），立刻落盘。 */
  setCourseMeta(args = {}) {
    const name = String(args.courseName ?? '').trim();
    if (!name) throw new Error('缺 courseName');
    const merged = cleanCourseMeta({
      ...(this.meta[name] ?? {}),
      ...(args.tags !== undefined ? { tags: args.tags } : {}),
      ...(args.emoji !== undefined ? { emoji: args.emoji } : {}),
      ...(args.color !== undefined ? { color: args.color } : {}),
      ...(args.note !== undefined ? { note: args.note } : {}),
    });
    if (Object.keys(merged).length) this.meta[name] = merged;
    else delete this.meta[name];
    try { saveMeta(this.metaFile, this.meta); } catch { /* 存不下就先留在内存 */ }
    const m = this.meta[name] ?? {};
    const bits = [
      m.emoji ? `头像 ${m.emoji}` : '',
      m.color ? `颜色 ${m.color}` : '',
      m.tags?.length ? `标签 ${m.tags.join('、')}` : '',
      m.note ? `备注 ${m.note}` : '',
    ].filter(Boolean);
    return { text: bits.length ? `${name}：${bits.join('　')}` : `${name}：已清空自定义` };
  }

  // ------------------------------------------------------------------ 内部

  private_spec(name) {
    return TOOLS.find((t) => t.name === name);
  }

  spec(name) {
    const found = this.private_spec(name);
    if (!found) throw new Error(`missing tool spec: ${name}`);
    return found;
  }

  reload(force = false) {
    if (!this.filePath) return;
    try {
      if (!existsSync(this.filePath)) {
        this.schedule = null;
        return;
      }
      const mt = statSync(this.filePath).mtimeMs;
      if (!force && mt === this.lastMtime) return;
      this.lastMtime = mt;
      const raw = JSON.parse(readFileSync(this.filePath, 'utf8'));
      this.schedule = normalize(raw);
      this.announced.clear();
    } catch (err) {
      this.host?.log?.warn?.('课表读取失败', { error: String(err) });
    }
  }

  week() {
    return this.schedule ? weekOf(new Date(), this.schedule.startDate) : 0;
  }

  /**
   * 模型识别完课表交给这里：校验 → 备份 → 落盘 → 重新加载。
   * 校验失败会抛错并指名第几条，模型能据此自己修，不用回头问用户。
   */
  importSchedule(args = {}) {
    const schedule = buildSchedule({
      startDate: args.startDate ?? this.cfg.startDate,
      tableName: args.tableName ?? this.cfg.tableName ?? '我的课表',
      maxWeek: Number(this.cfg.maxWeek ?? 20),
      times: args.times,
      courses: args.courses,
    });

    if (!this.filePath) {
      const cfgPath = typeof this.cfg.schedulePath === 'string' ? this.cfg.schedulePath.trim() : '';
      this.filePath = cfgPath || join(this.dataDir, SAVE_NAME);
    }
    mkdirSync(dirname(this.filePath), { recursive: true });
    if (existsSync(this.filePath)) {
      const stamp = new Date().toISOString().replace(/[:.]/g, '-');
      copyFileSync(this.filePath, `${this.filePath}.bak-${stamp}`);
    }
    writeFileSync(this.filePath, JSON.stringify(schedule, null, 2), 'utf8');

    this.schedule = normalize(schedule);
    this.announced = new Set();
    this.dayPlanDone = '';
    this.lastMtime = statSync(this.filePath).mtimeMs;
    this.host?.log?.info?.('课表已更新', { courses: this.schedule.courseList.length });

    return { text: `${summarize(schedule)}\n文件：${this.filePath}` };
  }

  readToday() {
    const now = new Date();
    const list = coursesOn(this.schedule, now).map((c) => this.decorate(c));
    const head = `${this.schedule.tableName || '课表'} · 第 ${this.week()} 周 · ${ymd(now)} 周${'一二三四五六日'[isoDayOf(now) - 1]}`;
    if (!list.length) return { text: `${head}\n今天没有课。` };
    const rows = list.map((c) => {
      const tag = c.tags?.length ? ` [${c.tags.join('/')}]` : '';
      const note = c.note ? `（${c.note}）` : '';
      return `　${line(c)}${tag}${note}`;
    });
    return { text: `${head}\n${rows.join('\n')}` };
  }

  readNext() {
    const next = nextCourse(this.schedule, new Date());
    if (!next) return { text: '往后一周都没有排课。' };
    const when = next.minutesUntil >= 1440
      ? `${next.date}（${Math.floor(next.minutesUntil / 1440)} 天后）`
      : `${next.minutesUntil} 分钟后`;
    return { text: `下一节：${line(next.course)}\n开始于 ${next.course.startTime}，${when}。` };
  }

  readWeek() {
    return {
      text: `现在是第 ${this.week()} 周（开学日 ${this.schedule.startDate}，学期名 ${this.schedule.tableName || '未命名'}）。`,
    };
  }

  // ------------------------------------------------------------------ 登录导入

  /**
   * 开一个独立浏览器窗口给用户自己登录。
   * 凭据只活在那个浏览器的 profile 里，插件看不到、也不落盘。
   */
  async openLogin(args = {}) {
    if (this.browser) return { text: '浏览器已经开着了，直接在窗口里登录就可以。' };
    const url = String(args.url || this.cfg.loginUrl || 'about:blank');
    const b = await launchBrowser({
      executable: this.cfg.browserPath || '',
      profileDir: join(this.dataDir, 'browser'),
      url,
    });
    this.browser = b;
    // 顺手记一份接口响应：课表是 JSON 接口渲染的学校，靠这个才拿得全
    try {
      this.nets.set(b.targetId, await new NetLog(b.cdp, b.sessionId).start());
    } catch {
      /* 抓不到接口也不影响 DOM 那条路 */
    }
    b.proc.on('exit', () => {
      if (this.browser === b) this.browser = null;
      this.stopNets();
      this.stopWatch();
    });
    this.host?.log?.info?.('登录窗口已打开', { url, browser: b.executable });
    this.autoGrabbed = false;
    this.pageSessions = new Map(); // 新浏览器 = 新 targetId

    // 新标签一出现就挂住（waitForDebuggerOnStart），先开好 Network 再放它跑。
    // 不这么做的话，等我们挂上去时，课表那条 XHR 早就发完了。
    try {
      b.cdp.on('Target.attachedToTarget', ({ sessionId, targetInfo }) => {
        void (async () => {
          if (targetInfo?.type === 'page') {
            this.pageSessions.set(targetInfo.targetId, sessionId);
            try { this.nets.set(targetInfo.targetId, await new NetLog(b.cdp, sessionId).start()); } catch { /* 记不了就只靠 DOM */ }
          }
          try { await b.cdp.send('Runtime.runIfWaitingForDebugger', {}, sessionId); } catch { /* ignore */ }
        })();
      });
      await b.cdp.send('Target.setAutoAttach', { autoAttach: true, waitForDebuggerOnStart: true, flatten: true });
    } catch { /* 老浏览器不支持就退回轮询 */ }

    this.startWatch();
    return {
      text: `已打开浏览器：${b.executable}\n`
        + '请在里面登录教务，进到能看见整张课表的页面 —— 不用回来点任何按钮，'
        + '它自己认出课表后会把内容推给你。',
    };
  }

  /**
   * 盯着页面：URL 和表格规模连续两次不变、且表格够大，就认为课表页到了，自动抓一次。
   * 这是「登录完回首页就好了」那套体验的来源 —— 由页面状态驱动，不由用户点按钮驱动。
   */
  startWatch() {
    this.stopWatch();
    this.watchSig = '';
    this.watchHits = 0;
    this.watchTimer = setInterval(() => { void this.tickWatch(); }, 2000);
    this.watchTimer.unref?.();
  }

  stopWatch() {
    if (this.watchTimer) clearInterval(this.watchTimer);
    this.watchTimer = null;
    this.watchHits = 0;
    this.watchSig = '';
  }

  /**
   * 挂上一个页面标签，并立刻开始记它的接口响应。
   * 必须「一出现就挂」：等轮询发现这个标签时，它的课表 XHR 往往已经发完了。
   */
  async attachPage(targetId) {
    if (!this.browser || this.pageSessions.has(targetId)) return this.pageSessions.get(targetId);
    const { cdp } = this.browser;
    let sessionId;
    try {
      sessionId = (await cdp.send('Target.attachToTarget', { targetId, flatten: true })).sessionId;
    } catch {
      return null;
    }
    this.pageSessions.set(targetId, sessionId);
    try {
      this.nets.set(targetId, await new NetLog(cdp, sessionId).start());
    } catch { /* 这个标签记不了接口，但 DOM 那条路还在 */ }
    return sessionId;
  }

  /**
   * 在**所有**页面标签里找最像课表的那个。
   * 必须这样：很多教务（例如南财的 jwglxt）登录后会用新标签打开课表，
   * 只盯着启动时那个 about:blank 标签，永远等不到课表。
   */
  async bestPage() {
    const b = this.browser;
    if (!b) return null;
    const pages = await listPages(b.cdp);
    let best = null;
    for (const p of pages) {
      const sid = await this.attachPage(p.targetId);
      if (!sid) continue;
      try {
        const sig = await evalInPage(b.cdp, sid, SIGNATURE_JS);
        if (sig && sig.cells > (best?.sig.cells ?? 0)) best = { sig, sessionId: sid, targetId: p.targetId };
      } catch { /* 标签正在跳转，跳过 */ }
    }
    return best;
  }

  async tickWatch() {
    const b = this.browser;
    if (!b || this.autoGrabbed) return;
    try {
      const best = await this.bestPage();
      const sig = best?.sig;
      const enough = sig && (sig.cells >= MIN_CELLS || (sig.wd && sig.len >= MIN_TEXT));
      if (!enough) {
        this.watchSig = '';
        this.watchHits = 0;
        return;
      }
      if (sig.raw === this.watchSig) this.watchHits += 1;
      else { this.watchSig = sig.raw; this.watchHits = 1; }
      if (this.watchHits < 2) return; // 连续两次一致才算稳定，避开加载中的半张表

      this.autoGrabbed = true;
      const r = await this.grabNow({ sessionId: best.sessionId });
      const shown = String(sig.url).startsWith('data:') ? '(当前页)' : sig.url;
      this.host?.log?.info?.('自动识别到课表页', { url: shown, tables: sig.tables, cells: sig.cells });
      void this.host
        ?.pushEvent({
          type: 'schedule.grabbed',
          ts: new Date().toISOString(),
          source: ID,
          text: `已经从浏览器里读到课表页（${shown}），格子如下，请整理后调用 schedule_import：\n\n${r.text}`,
          tags: ['snapshot'],
        })
        .catch(() => {});
    } catch {
      /* 页面正在跳转/执行脚本时可能报错，下一跳再看 */
    }
  }

  /** 读当前页面（含 iframe）的表格，压成格子文本交给模型。 */
  /** 每个标签一份接口记录；合并后按分数取前 2 条。 */
  pickApi(limit = 2) {
    return [...this.nets.values()]
      .flatMap((n) => n.candidates(limit))
      .sort((a, b) => b.score - a.score)
      .filter((it, i, arr) => arr.findIndex((x) => x.url === it.url) === i)
      .slice(0, limit);
  }

  stopNets() {
    for (const n of this.nets.values()) n.stop();
    this.nets = new Map();
  }

  async grabNow(args = {}) {
    if (!this.browser) throw new Error('浏览器没开：先调 schedule_login');
    const { cdp } = this.browser;
    // 手动点「我登录好了」时不知道哪个标签是课表 → 自己挑最像的那个
    let sessionId = args.sessionId;
    if (!sessionId) {
      const best = await this.bestPage();
      sessionId = best?.sessionId ?? this.browser.sessionId;
    }
    const frames = await listFrames(cdp, sessionId);
    const payloads = [];
    for (const f of frames) {
      try {
        const ctx = await worldOf(cdp, sessionId, f.id);
        const p = await evalInPage(cdp, sessionId, COLLECT_JS, ctx);
        if (p && (p.tables?.length || p.text)) payloads.push(p);
      } catch {
        /* 已销毁或不允许访问的 frame 跳过 */
      }
    }
    if (!payloads.length) throw new Error('页面里什么都没读到，确认已经打开到课表页面了');

    const first = payloads[0];
    const compact = compactGrab({
      title: first.title,
      url: first.url,
      tables: payloads.flatMap((p) => p.tables ?? []),
      text: payloads.map((p) => p.text ?? '').join('\n\n'),
    });

    // 原始 HTML 留一份在本地，方便用户自己核对，也方便出问题时回看
    try {
      const dir = join(this.dataDir, 'grab');
      mkdirSync(dir, { recursive: true });
      const stamp = new Date().toISOString().replace(/[:.]/g, '-');
      writeFileSync(join(dir, `grab-${stamp}.html`), compact.grids.map((g) => g.text).join('\n\n---\n\n'), 'utf8');
    } catch { /* 存不下也不影响返回 */ }

    this.host?.log?.info?.('已抓取课表页面', { tables: compact.totalTables, grids: compact.grids.length });
    const api = apiToText(this.pickApi());
    const text = api
      ? `${grabToText(compact)}\n\n=== 页面自己调过的接口（比 DOM 更全，优先看这个）===\n${api}`
      : grabToText(compact);
    return { text };
  }

  async closeBrowser() {
    this.stopWatch();
    this.stopNets();
    if (!this.browser) return { text: '浏览器没开着。' };
    try { this.browser.close(); } catch { /* ignore */ }
    this.browser = null;
    return { text: '已关闭登录窗口。' };
  }

  // ------------------------------------------------------------------ 面板

  /** webUi() 的声明。契约同 mood：panels + invoke(panel, method, args)。 */
  webUi(language = 'zh') {
    const en = language === 'en';
    return {
      label: en ? 'Shiren University Timetable Pro' : '适人大学课程表Pro',
      panels: [
        {
          id: 'today',
          title: en ? 'Today' : '今天',
          description: en
            ? 'Week number, today’s timeline, and the countdown to the next class.'
            : '第几周、今天的时间轴、下一节的倒计时。',
        },
        {
          id: 'week',
          title: en ? 'Week' : '一周',
          description: en
            ? 'The whole week at a glance, plus per-course avatar, colour and tags.'
            : '整周一眼看完，外加每门课的头像、颜色、标签。',
        },
        {
          id: 'setup',
          title: en ? 'Import' : '导入',
          description: en
            ? 'Three ways to get your classes in: let the bot read a screenshot, import an exported file, or paste CSV.'
            : '三种导入姿势：让 bot 认截图、导文件、贴 CSV。',
        },
        {
          id: 'guide',
          title: en ? 'Guide' : '教程',
          description: en
            ? 'Five short steps: import, fix the times, write notes, what to ask, what to do when it breaks.'
            : '五步：导入、改时间、写字条、怎么问、坏了怎么办。',
        },
        {
          id: 'about',
          title: en ? 'About' : '说明',
          description: en
            ? 'What this world refuses to do, where your data lives, and how recognition actually happens.'
            : '它不做什么、数据在哪、识别是怎么发生的。',
        },
      ],
      invoke: (panel, method, args) => this.invokeUi(panel, method, args),
    };
  }

  /**
   * 面板数据面。宿主的签名是 invoke(panel, method, args: unknown[])，
   * args 是**数组**，不是对象 —— 传对象会被展开成 undefined，静默失败。
   */
  async invokeUi(_panel, method, rawArgs) {
    const args = Array.isArray(rawArgs) ? (rawArgs[0] ?? {}) : (rawArgs ?? {});
    if (method === 'state') return this.uiState();
    if (method === 'reload') {
      this.reload(true);
      return this.uiState();
    }
    if (method === 'login') {
      const r = await this.openLogin({});
      return { text: r.text, browserOpen: !!this.browser };
    }
    if (method === 'grab') {
      const r = await this.grabNow();
      return { text: r.text, browserOpen: !!this.browser };
    }
    if (method === 'closeBrowser') {
      const r = await this.closeBrowser();
      return { text: r.text, browserOpen: !!this.browser };
    }
    if (method === 'setCourseMeta') {
      return this.setCourseMeta(args);
    }
    if (method === 'setTimes') {
      return this.setTimes(args);
    }
    if (method === 'setUiPref') {
      Object.assign(this.prefs, args ?? {});
      try { savePrefs(this.prefsFile, this.prefs); } catch { /* 存不下就留在内存 */ }
      return { text: 'ok', ...this.uiState() };
    }
    throw new Error(`unknown method: ${method}`);
  }

  /** 面板要的全部数据，一次给齐。 */
  uiState() {
    const now = new Date();
    const dayIndex = isoDayOf(now);
    const nowMin = now.getHours() * 60 + now.getMinutes();
    const dateLabel = ymd(now);

    if (!this.schedule) {
      return {
        empty: true, tableName: '', startDate: '', week: 0, dateLabel, dayIndex,
        today: [], next: null, courses: 0, filePath: this.filePath || '',
      };
    }

    const today = coursesOn(this.schedule, now).map((c) => ({
      courseName: c.courseName,
      room: c.room,
      teacher: c.teacher,
      startTime: c.startTime,
      endTime: c.endTime,
      node: c.node,
      step: c.step,
      state: nowMin >= (c.endMin ?? 0) ? 'past' : nowMin >= (c.startMin ?? 0) ? 'now' : 'future',
      ...this.decorate(c),
    }));

    // 本周七天（周一起算），给「一周」页用
    const monday = new Date(now.getFullYear(), now.getMonth(), now.getDate() - (dayIndex - 1));
    const week = [];
    for (let i = 0; i < 7; i++) {
      const d = new Date(monday.getFullYear(), monday.getMonth(), monday.getDate() + i);
      week.push({
        date: ymd(d),
        dayIndex: i + 1,
        label: `周${'一二三四五六日'[i]}`,
        isToday: ymd(d) === dateLabel,
        courses: coursesOn(this.schedule, d).map((c) => this.decorate({
          courseName: c.courseName,
          room: c.room,
          teacher: c.teacher,
          startTime: c.startTime,
          endTime: c.endTime,
          node: c.node,
          step: c.step,
          startWeek: c.startWeek,
          endWeek: c.endWeek,
          type: c.type,
          stepWeekList: c.stepWeekList,
        })),
      });
    }

    const n = nextCourse(this.schedule, now);
    let next = null;
    if (n) {
      const at = Date.now() + n.minutesUntil * 60000;
      next = {
        courseName: n.course.courseName,
        startTime: n.course.startTime,
        endTime: n.course.endTime,
        node: n.course.node,
        step: n.course.step,
        room: n.course.room,
        teacher: n.course.teacher,
        minutesUntil: n.minutesUntil,
        at,
        isToday: n.date === dateLabel,
        dateLabel: n.date,
        dayIndex: isoDayOf(new Date(at)),
      };
    }

    return {
      empty: false,
      tableName: this.schedule.tableName ?? '',
      startDate: this.schedule.startDate,
      week: weekOf(now, this.schedule.startDate),
      dateLabel,
      dayIndex,
      today,
      weekDays: week,
      next,
      courses: this.schedule.courseList.length,
      courseNames: [...new Set(this.schedule.courseList.map((c) => c.courseName))],
      times: (() => {
        const list = this.schedule.timeList ?? [];
        if (!list.length) return null;
        const f = list[0];
        const l = list[list.length - 1];
        return {
          count: list.length,
          first: { node: f.node, startTime: f.startTime, endTime: f.endTime },
          last: { node: l.node, startTime: l.startTime, endTime: l.endTime },
        };
      })(),
      meta: this.meta,
      filePath: this.filePath,
      leadMinutes: Number(this.cfg.leadMinutes ?? 15),
      browserOpen: !!this.browser,
      authorHidden: this.prefs.authorHidden === true,
    };
  }

  /** 每分钟跑一次：到点推「快上课」；每天第一跳推「今天有什么课」。 */
  tick() {
    const host = this.host;
    if (!host || !this.schedule) return;
    this.reload();

    const now = new Date();
    const today = ymd(now);
    const lead = Number(this.cfg.leadMinutes ?? 15);

    // 每日概览：当天第一次 tick 时发一条
    if (this.dayPlanDone !== today) {
      this.dayPlanDone = today;
      const list = coursesOn(this.schedule, now);
      if (this.cfg.dayPlan !== false) {
        const text = list.length
          ? `今天第 ${this.week()} 周，${list.length} 节课：${list.map((c) => `${c.startTime} ${c.courseName}`).join('；')}。`
          : `今天第 ${this.week()} 周，没有课。`;
        this.emit('schedule.day_plan', text, { tags: ['snapshot'], meta: { count: list.length } });
      }
    }

    // 课前提醒：窗口 [lead, lead+1) 分钟，只推一次
    const next = nextCourse(this.schedule, now);
    if (!next || next.minutesUntil > lead || next.minutesUntil < 0) return;
    const key = `${next.date}|${next.course.node}|${next.course.courseName}|${next.course.startTime}`;
    if (this.announced.has(key)) return;
    this.announced.add(key);
    if (this.announced.size > 64) this.announced = new Set([...this.announced].slice(-32));
    this.emit(
      'schedule.before_class',
      `${next.minutesUntil} 分钟后上课：${next.course.courseName}，${next.course.startTime}-${next.course.endTime}${next.course.room ? `，${next.course.room}` : ''}。`,
      { tags: ['snapshot'], meta: { minutesUntil: next.minutesUntil, course: next.course.courseName } },
    );
  }

  emit(type, text, extra) {
    void this.host
      .pushEvent({ type, ts: new Date().toISOString(), source: ID, text, ...extra })
      .catch(() => {});
  }
}

/** 容错：补齐 startDate / timeList，过滤掉没名字的脏数据。 */
export function normalize(raw) {
  if (!raw || typeof raw !== 'object') throw new Error('课表格式不对');
  const timeList = Array.isArray(raw.timeList)
    ? raw.timeList
      .map((t) => ({
        node: Number(t.node),
        startTime: String(t.startTime ?? ''),
        endTime: String(t.endTime ?? ''),
      }))
      .filter((t) => Number.isFinite(t.node) && t.startTime)
    : [];
  const courseList = (Array.isArray(raw.courseList) ? raw.courseList : [])
    .map((c) => ({
      courseName: String(c.courseName ?? c.name ?? '').trim(),
      day: Number(c.day),
      room: String(c.room ?? ''),
      teacher: String(c.teacher ?? ''),
      startNode: Number(c.startNode ?? c.node ?? 1),
      step: Number(c.step ?? 1),
      startWeek: Number(c.startWeek ?? 1),
      endWeek: Number(c.endWeek ?? raw.maxWeek ?? 20),
      type: Number(c.type ?? 0),
      stepWeekList: Array.isArray(c.stepWeekList) ? c.stepWeekList.map(Number) : undefined,
      ownTime: c.ownTime ? 1 : 0,
      startTime: String(c.startTime ?? ''),
      endTime: String(c.endTime ?? ''),
    }))
    .filter((c) => c.courseName && c.day >= 1 && c.day <= 7);

  if (!courseList.length) throw new Error('课表里没有课程');
  if (!timeList.length) throw new Error('缺少 timeList（节次时刻表）');

  return {
    tableName: String(raw.tableName ?? raw.name ?? '课表'),
    startDate: String(raw.startDate ?? ''),
    maxWeek: Number(raw.maxWeek ?? 20),
    timeList,
    courseList,
  };
}
