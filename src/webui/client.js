/**
 * 课表面板 client。纯 DOM，零依赖，不 import 任何 Node 模块。
 *
 * 三条原则：
 *   1. 空态必须是**可操作**的 —— 没数据时第一屏就一个主按钮，不摆说明书。
 *   2. 同一个动作只在一个地方出现 —— 登录卡只留在「今天」空态，导入页只讲别的路。
 *   3. 不挂外链图片 —— 一挂，这个包就变成联网包了。视觉全靠 CSS 渐变与内联绘制。
 *
 * 配色跟图标一致：墨蓝 + 暖金，深浅色都跟得住。
 */

import { AUTHOR_AVATAR, AUTHOR_NAME } from './author.js';
import { ART_EMPTY } from './art.js';

const PANEL_TODAY = 'today';
const PANEL_WEEK = 'week';
const PANEL_SETUP = 'setup';
const PANEL_GUIDE = 'guide';
const PANEL_ABOUT = 'about';

/** 自定义配色：点一下换一个，够用就好，不做取色器。 */
const PALETTE = ['#2f4b7c', '#3f8f6b', '#b98f4e', '#a8534e', '#6b5ba8', '#3f7f9a'];

const CSS = `
.ws {
  position: relative; padding: 14px 14px 18px; border-radius: 18px;
  background-color: color-mix(in srgb, var(--ink) 2%, transparent);
  --ink: #1a1c22;
  --mut: color-mix(in srgb, var(--ink) 48%, transparent);
  --faint: color-mix(in srgb, var(--ink) 30%, transparent);
  --line: color-mix(in srgb, var(--ink) 11%, transparent);
  --card: color-mix(in srgb, var(--ink) 3.2%, transparent);
  --navy: #2f4b7c;
  --gold: #b98f4e;
  font-size: 14.5px; line-height: 1.75; color: var(--ink);
  -webkit-font-smoothing: antialiased;
}
@media (prefers-color-scheme: dark) {
  .ws { --ink: #e9eaf0; --navy: #8fb0e8; --gold: #d8b171; }
}
.ws::before {
  content: ""; position: absolute; inset: 0; border-radius: inherit; pointer-events: none;
  background: url('__ART__') center 30% / cover no-repeat;
  opacity: .17;
}
@media (prefers-color-scheme: dark) {
  .ws::before { opacity: .12; filter: brightness(.55) saturate(.9); }
}
.ws * { box-sizing: border-box; }

/* ---------- 通用件 ---------- */
.ws-btn {
  font: inherit; font-size: 13.5px; padding: 8px 16px; border-radius: 10px; cursor: pointer;
  border: 1px solid transparent; transition: background .16s, border-color .16s, transform .1s, opacity .16s;
  background: var(--navy); color: #fff; font-weight: 500;
}
.ws-btn:hover { filter: brightness(1.08); }
.ws-btn:active { transform: translateY(1px); }
.ws-btn:disabled { opacity: .45; cursor: default; filter: none; }
.ws-btn.ghost {
  background: transparent; color: var(--ink);
  border-color: var(--line);
}
.ws-btn.ghost:hover { background: color-mix(in srgb, var(--ink) 6%, transparent); }
.ws-btn.link {
  background: none; border: none; color: var(--mut); padding: 4px 2px; text-decoration: underline;
  text-underline-offset: 3px;
}
.ws-btn.link:hover { color: var(--ink); }

.ws-card {
  border: 1px solid var(--line); border-radius: 16px; padding: 16px 18px;
  background: var(--card); margin-bottom: 10px;
}
.ws-card h4 { margin: 0 0 4px; font-size: 13px; font-weight: 600; }
.ws-card p { margin: 5px 0 0; color: var(--mut); font-size: 13.5px; }
.ws-mono {
  font-family: ui-monospace, SFMono-Regular, Menlo, Consolas, monospace;
  font-size: 12px; line-height: 1.75; white-space: pre-wrap; word-break: break-all;
  background: color-mix(in srgb, var(--ink) 4.5%, transparent);
  border-radius: 9px; padding: 9px 11px; margin-top: 9px; color: var(--ink);
}
.ws-sec { margin: 18px 0 8px; font-size: 11px; letter-spacing: .12em; text-transform: uppercase; color: var(--faint); }
.ws-row { display: flex; gap: 8px; align-items: center; flex-wrap: wrap; }

/* ---------- 空态 ---------- */
.ws-empty {
  border: 1px solid var(--line); border-radius: 18px; padding: 26px 22px 22px;
  background:
    radial-gradient(120% 90% at 0% 0%, color-mix(in srgb, var(--navy) 12%, transparent), transparent 62%),
    radial-gradient(110% 80% at 100% 0%, color-mix(in srgb, var(--gold) 12%, transparent), transparent 58%),
    var(--card);
  text-align: center;
}
.ws-art { display: flex; justify-content: center; margin-bottom: 14px; color: var(--ink); }
.ws-art svg { width: 148px; height: auto; overflow: visible; }

/* 空态横幅：出血到卡片边缘，圆角跟着卡片走 */
.ws-banner {
  display: block; width: calc(100% + 44px); height: auto;
  margin: -26px -22px 16px; border-radius: 18px 18px 0 0;
  object-fit: cover;
}
.ws-banner.small {
  width: 100%; height: 116px; margin: 0 0 14px; border-radius: 12px;
  object-position: center 65%;
}
.ws-empty h3 { margin: 0 0 6px; font-size: 16px; font-weight: 600; letter-spacing: -.01em; }
.ws-empty p { margin: 0 0 16px; color: var(--mut); font-size: 12.5px; }
.ws-note { margin-top: 12px; font-size: 12px; color: var(--faint); }

/* ---------- 今日 ---------- */
.ws-hero {
  position: relative; overflow: hidden; border-radius: 16px; padding: 17px 19px;
  border: 1px solid var(--line);
  background:
    radial-gradient(120% 90% at 0% 0%, color-mix(in srgb, var(--navy) 18%, transparent), transparent 62%),
    radial-gradient(100% 80% at 100% 0%, color-mix(in srgb, var(--gold) 15%, transparent), transparent 58%),
    var(--card);
}
.ws-hero::after {
  content: ""; position: absolute; inset: 0; pointer-events: none;
  background-image: url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='120' height='120'%3E%3Cfilter id='n'%3E%3CfeTurbulence type='fractalNoise' baseFrequency='.85' numOctaves='2' stitchTiles='stitch'/%3E%3C/filter%3E%3Crect width='120' height='120' filter='url(%23n)'/%3E%3C/svg%3E");
  opacity: .05; mix-blend-mode: multiply;
}
@media (prefers-color-scheme: dark) { .ws-hero::after { mix-blend-mode: screen; opacity: .07; } }
.ws-hero-top { display: flex; align-items: baseline; gap: 9px; flex-wrap: wrap; }.ws-week { font-size: 34px; font-weight: 650; letter-spacing: -.02em; font-variant-numeric: tabular-nums; line-height: 1.1; }
.ws-week small { font-size: 13px; font-weight: 500; color: var(--mut); margin-left: 3px; }
.ws-chip {
  font-size: 11px; padding: 2px 8px; border-radius: 999px; border: 1px solid var(--line);
  color: var(--mut); background: color-mix(in srgb, var(--ink) 4%, transparent);
}
.ws-date { margin-left: auto; color: var(--mut); font-size: 11.5px; font-variant-numeric: tabular-nums; }

.ws-next { margin-top: 13px; display: flex; align-items: center; gap: 13px; }
.ws-ring {
  --p: 0; width: 54px; height: 54px; flex: 0 0 54px; border-radius: 50%;
  background: conic-gradient(var(--navy) calc(var(--p) * 1%), color-mix(in srgb, var(--ink) 9%, transparent) 0);
  display: grid; place-items: center;
}
.ws-ring > i {
  width: 42px; height: 42px; border-radius: 50%; display: grid; place-items: center;
  background: color-mix(in srgb, var(--ink) 92%, #fff 8%);
  font-style: normal; font-size: 10.5px; font-weight: 600; font-variant-numeric: tabular-nums;
  text-align: center; line-height: 1.15; color: var(--ink);
}
.ws-next-name { font-size: 17px; font-weight: 600; letter-spacing: -.01em; }
.ws-next-meta { color: var(--mut); font-size: 11.5px; font-variant-numeric: tabular-nums; margin-top: 1px; }

.ws-list { display: flex; flex-direction: column; gap: 7px; }
.ws-item {
  display: grid; grid-template-columns: 78px 4px 1fr; gap: 12px; align-items: stretch;
  padding: 11px 14px 11px 0; border-radius: 12px; background: var(--card); border: 1px solid var(--line);
}
.ws-item.past { opacity: .42; }
.ws-item.now { border-color: color-mix(in srgb, var(--navy) 45%, var(--line)); }
.ws-bar { border-radius: 99px; background: currentColor; }
.ws-time { padding-left: 11px; font-variant-numeric: tabular-nums; font-size: 11.5px; color: var(--mut); align-self: center; white-space: nowrap; }
.ws-time b { color: var(--ink); font-weight: 600; font-size: 12.5px; }
.ws-body { min-width: 0; padding-right: 4px; }
.ws-name { font-weight: 600; letter-spacing: -.01em; font-size: 14.5px; }
.ws-meta2 { color: var(--mut); font-size: 12.5px; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
.ws-tag {
  font-size: 10.5px; padding: 1px 7px; border-radius: 6px; margin-left: 6px; vertical-align: 1px;
  background: color-mix(in srgb, var(--navy) 18%, transparent); color: var(--navy);
}

/* ---------- 一周（七列） ---------- */
.ws-foot { margin-top: 15px; display: flex; gap: 10px; align-items: center; color: var(--faint); font-size: 11.5px; }
.ws-wrap { position: relative; }
.ws-grid {
  display: grid; grid-template-columns: repeat(7, minmax(124px, 1fr)); gap: 8px;
  overflow-x: auto; padding-bottom: 6px;
}
.ws-col { min-width: 124px; }
.ws-colhead {
  text-align: center; font-size: 11.5px; color: var(--mut); padding: 4px 0 6px;
  border-bottom: 1px solid var(--line); margin-bottom: 6px; line-height: 1.3;
}
.ws-colhead b { display: block; font-size: 13.5px; color: var(--ink); font-weight: 600; }
.ws-colhead.today b { color: var(--navy); }
.ws-cell {
  border-radius: 10px; padding: 8px 9px; margin-bottom: 7px; font-size: 12.5px;
  background: color-mix(in srgb, var(--ink) 3.5%, transparent);
  border: 1px solid var(--line); border-left: 3px solid currentColor;
  cursor: default;
}
.ws-cell .tm { color: var(--mut); font-size: 11px; font-variant-numeric: tabular-nums; }
.ws-cell .nm { font-weight: 600; line-height: 1.4; margin-top: 1px; word-break: break-word; }
.ws-cell .em { margin-right: 3px; }
.ws-cell .inf {
  color: var(--mut); font-size: 11px; margin-top: 3px; line-height: 1.5;
  overflow: hidden; text-overflow: ellipsis; white-space: nowrap;
}
.ws-cell .wk { color: var(--faint); font-size: 10.5px; line-height: 1.45; }
.ws-cell .nt {
  color: var(--mut); font-size: 10.5px; margin-top: 3px; white-space: nowrap;
  overflow: hidden; text-overflow: ellipsis;
}
.ws-cell .acts { display: flex; gap: 4px; margin-top: 5px; }
.ws-mini {
  font: inherit; font-size: 10px; line-height: 1.5; padding: 1px 6px; border-radius: 5px; cursor: pointer;
  border: 1px solid var(--line); background: transparent; color: var(--mut);
}
.ws-mini:hover { color: var(--ink); background: color-mix(in srgb, var(--ink) 6%, transparent); }

.ws-pop {
  position: absolute; z-index: 40; width: 300px; max-width: 88vw;
  border-radius: 13px; padding: 12px 14px;
  border: 1px solid color-mix(in srgb, #000 10%, transparent);
  /* 半透明白，但压得住字：0.88 的实底 + 背景模糊 */
  background: rgba(255, 255, 255, .88);
  backdrop-filter: blur(12px) saturate(1.08);
  color: #1a1c22;
  box-shadow: 0 14px 40px rgba(0, 0, 0, .18), 0 1px 0 rgba(255, 255, 255, .6) inset;
  font-size: 12.5px;
}
@media (prefers-color-scheme: dark) {
  .ws-pop {
    background: rgba(30, 32, 38, .86);
    border-color: rgba(255, 255, 255, .12);
    color: #e9eaf0;
    box-shadow: 0 14px 40px rgba(0, 0, 0, .5);
  }
}
.ws-pop h5 { margin: 0 0 6px; font-size: 12.5px; font-weight: 600; }
.ws-pop textarea {
  font: inherit; font-size: 12px; width: 100%; min-height: 68px; resize: vertical;
  padding: 7px 8px; border-radius: 8px;
  border: 1px solid color-mix(in srgb, #000 12%, transparent);
  background: rgba(255, 255, 255, .72);
  color: inherit;
}
@media (prefers-color-scheme: dark) {
  .ws-pop textarea { background: rgba(0, 0, 0, .28); border-color: rgba(255, 255, 255, .14); }
}
.ws-pop textarea:focus { outline: none; border-color: color-mix(in srgb, var(--navy) 60%, var(--line)); }
.ws-pop .bar { display: flex; gap: 6px; align-items: center; margin-top: 8px; flex-wrap: wrap; }
.ws-pop .swatches { display: flex; gap: 5px; margin-left: auto; }
.ws-pop .sw {
  width: 16px; height: 16px; border-radius: 50%; border: 1px solid var(--line); cursor: pointer; padding: 0;
}
.ws-pop .full { color: var(--mut); font-size: 12px; white-space: pre-wrap; word-break: break-word; line-height: 1.65; }
/* ---------- 作者条 ---------- */
.ws-author {
  display: flex; align-items: center; gap: 8px; margin-top: 22px; padding-top: 12px;
  border-top: 1px solid var(--line); color: var(--faint); font-size: 11.5px;
}
.ws-author img {
  width: 22px; height: 22px; border-radius: 50%; object-fit: cover;
  border: 1px solid var(--line); flex: 0 0 22px;
}
.ws-author .an { color: var(--mut); }
.ws-author .sp { margin-left: auto; }
.ws-author .hide {
  font: inherit; font-size: 10.5px; padding: 1px 7px; border-radius: 5px; cursor: pointer;
  border: 1px solid var(--line); background: transparent; color: var(--faint);
}
.ws-author .hide:hover { color: var(--ink); background: color-mix(in srgb, var(--ink) 6%, transparent); }
`;

function injectCss(doc) {
  if (doc.getElementById('ws-style')) return;
  const style = doc.createElement('style');
  style.id = 'ws-style';
  style.textContent = CSS.replace('__ART__', ART_EMPTY);
  doc.head.append(style);
}

function el(tag, cls, text) {
  const node = document.createElement(tag);
  if (cls) node.className = cls;
  if (text != null) node.textContent = text;
  return node;
}

const WEEKDAYS = '一二三四五六日';

function hue(name) {
  let h = 0;
  for (let i = 0; i < name.length; i++) h = (h * 31 + name.charCodeAt(i)) % 360;
  return h;
}

function untilText(minutes) {
  if (minutes <= 0) return '现在';
  if (minutes < 60) return `${minutes} 分钟后`;
  return `${Math.floor(minutes / 60)} 小时 ${minutes % 60} 分后`;
}

const SVG_NS = 'http://www.w3.org/2000/svg';
function svgEl(tag, attrs) {
  const node = document.createElementNS(SVG_NS, tag);
  for (const k of Object.keys(attrs ?? {})) node.setAttribute(k, String(attrs[k]));
  return node;
}

/** 空态插画：一张倾斜不出来的课表格子。纯 SVG，无外链、任意缩放都清楚。 */
function art() {
  const wrap = el('div', 'ws-art');
  const svg = svgEl('svg', { viewBox: '0 0 148 96', 'aria-hidden': 'true' });
  svg.setAttribute('fill', 'none');

  // 落影
  svg.append(svgEl('ellipse', { cx: 74, cy: 88, rx: 46, ry: 5, fill: 'currentColor', opacity: 0.07 }));
  // 卡片
  svg.append(svgEl('rect', {
    x: 10, y: 8, width: 128, height: 76, rx: 15, fill: 'currentColor', opacity: 0.05,
  }));
  svg.append(svgEl('rect', {
    x: 10.5, y: 8.5, width: 127, height: 75, rx: 14.5, stroke: 'currentColor', 'stroke-opacity': 0.12,
  }));

  // 4 列 × 3 行 的格子
  const hot = { '0,0': 'var(--navy)', '2,1': 'var(--gold)' };
  for (let r = 0; r < 3; r++) {
    for (let c = 0; c < 4; c++) {
      const fill = hot[`${c},${r}`];
      svg.append(svgEl('rect', {
        x: 19 + c * 28, y: 19 + r * 21, width: 24, height: 14, rx: 4.5,
        fill: fill ?? 'currentColor',
        opacity: fill ? 0.85 : 0.13,
      }));
    }
  }
  // 两点高光
  svg.append(svgEl('circle', { cx: 129, cy: 16, r: 2.6, fill: 'var(--gold)', opacity: 0.9 }));
  svg.append(svgEl('circle', { cx: 20, cy: 80, r: 2, fill: 'var(--navy)', opacity: 0.55 }));

  wrap.append(svg);
  return wrap;
}

/** 登录卡。只出现在「今天」的空态里 —— 别在别处再放一份。 */
const loginBlock = (ctx) => {
  const wrap = el('div');
  const main = el('button', 'ws-btn', '从教务导入');
  const again = el('button', 'ws-btn ghost', '我登录好了');
  again.style.display = 'none';
  const status = el('div', 'ws-mono', '');
  status.style.display = 'none';
  const row = el('div', 'ws-row');
  row.style.justifyContent = 'center';
  row.append(main, again);

  const say = (t) => {
    status.style.display = t ? 'block' : 'none';
    status.textContent = t;
    status.style.textAlign = 'left';
    status.style.maxHeight = '160px';
    status.style.overflow = 'auto';
  };

  main.addEventListener('click', async () => {
    main.disabled = true;
    main.textContent = '正在打开…';
    try {
      const r = await ctx.invoke('login');
      say(r?.text ?? '');
      again.style.display = 'inline-block';
    } catch (e) {
      say(`打不开：${e instanceof Error ? e.message : String(e)}`);
    } finally {
      main.disabled = false;
      main.textContent = '从教务导入';
    }
  });

  again.addEventListener('click', async () => {
    again.disabled = true;
    again.textContent = '正在读…';
    try {
      const r = await ctx.invoke('grab');
      const text = r?.text ?? '';
      say(text.length > 900 ? `${text.slice(0, 900)}\n…` : text);
    } catch (e) {
      say(`读不到：${e instanceof Error ? e.message : String(e)}`);
    } finally {
      again.disabled = false;
      again.textContent = '我登录好了';
    }
  });

  wrap.append(row, status);
  return wrap;
};

/** 底部作者条。默认显示；点「隐藏」就写进 ui-prefs.json，之后不再出现。 */
const authorBar = (ctx, s, refresh) => {
  if (s?.authorHidden) return null;
  const row = el('div', 'ws-author');
  const img = document.createElement('img');
  img.src = AUTHOR_AVATAR;
  img.alt = '';
  img.loading = 'lazy';
  row.append(img);
  row.append(el('span', 'an', AUTHOR_NAME));
  row.append(el('span', 'sp', ''));
  const hide = el('button', 'hide', '隐藏');
  hide.title = '隐藏作者信息';
  hide.addEventListener('click', async (ev) => {
    ev.stopPropagation();
    try { await ctx.invoke('setUiPref', [{ authorHidden: true }]); } catch { /* ignore */ }
    await refresh?.();
  });
  row.append(hide);
  return row;
};

const mountToday = async (ctx) => {
  injectCss(document);
  const root = el('div', 'ws');
  ctx.root.append(root);

  let lastKey = '';
  const render = (s) => {
    const key = JSON.stringify(s);
    if (key === lastKey) return;
    lastKey = key;
    root.textContent = '';

    if (!s || s.empty) {
      const box = el('div', 'ws-empty');
      const banner = document.createElement('img');
      banner.className = 'ws-banner';
      banner.src = ART_EMPTY;
      banner.alt = '';
      box.append(banner);
      box.append(el('h3', null, '还没有课表'));
      box.append(el('p', null, '点下面这个按钮，会弹一个独立浏览器窗口。在里面登录你的教务，' +
        '走到能看见整张课表的页面 —— 剩下的它自己做。'));
      box.append(loginBlock(ctx));
      box.append(el('div', 'ws-note', '账号密码只存在那个窗口里，这里看不到、也不会存。'));
      root.append(box);
      const ab = authorBar(ctx, s, refresh);
      if (ab) root.append(ab);
      return;
    }

    // ---- hero
    const hero = el('div', 'ws-hero');
    const top = el('div', 'ws-hero-top');
    const wk = el('div', 'ws-week');
    wk.append(document.createTextNode(String(s.week)));
    wk.append(Object.assign(document.createElement('small'), { textContent: '周' }));
    top.append(wk);
    top.append(el('span', 'ws-chip', s.tableName || '课表'));
    top.append(el('span', 'ws-date', `${s.dateLabel} 周${WEEKDAYS[s.dayIndex - 1]}`));
    hero.append(top);

    if (s.next) {
      const next = el('div', 'ws-next');
      const ring = el('div', 'ws-ring');
      const pct = Math.max(0, Math.min(100, Math.round((1 - s.next.minutesUntil / 120) * 100)));
      ring.style.setProperty('--p', String(pct));
      ring.append(el('i', null, s.next.minutesUntil <= 0 ? '上课中' : `${s.next.minutesUntil}\n分`));
      next.append(ring);

      const info = el('div');
      info.append(el('div', 'ws-next-name', s.next.courseName));
      const where = s.next.isToday
        ? untilText(s.next.minutesUntil)
        : `${s.next.dateLabel} 周${WEEKDAYS[s.next.dayIndex - 1]}`;
      info.append(el('div', 'ws-next-meta', [
        `${s.next.startTime}-${s.next.endTime}`,
        `第 ${s.next.node}${s.next.step > 1 ? `-${s.next.node + s.next.step - 1}` : ''} 节`,
        s.next.room,
        where,
      ].filter(Boolean).join('　·　')));
      next.append(info);
      hero.append(next);
    } else {
      hero.append(el('div', 'ws-next-meta', '往后一周都没有排课'));
    }
    root.append(hero);

    // ---- today
    root.append(el('div', 'ws-sec', '今天'));
    if (!s.today.length) {
      const rest = el('div', 'ws-card');
      rest.append(el('p', null, '今天没有课。'));
      root.append(rest);
    } else {
      const list = el('div', 'ws-list');
      for (const c of s.today) {
        const item = el('div', `ws-item${c.state === 'past' ? ' past' : c.state === 'now' ? ' now' : ''}`);
        const time = el('div', 'ws-time');
        time.append(Object.assign(document.createElement('b'), { textContent: c.startTime }));
        time.append(document.createElement('br'));
        time.append(document.createTextNode(c.endTime));
        item.append(time);

        const bar = el('div', 'ws-bar');
        bar.style.color = `hsl(${hue(c.courseName)} 58% 56%)`;
        item.append(bar);

        const body = el('div', 'ws-body');
        const nameRow = el('div', 'ws-name');
        nameRow.append(document.createTextNode(c.courseName));
        if (c.state === 'now') nameRow.append(el('span', 'ws-tag', '正在上'));
        body.append(nameRow);
        body.append(el('div', 'ws-meta2', [c.room, c.teacher].filter(Boolean).join('　·　')));
        item.append(body);
        list.append(item);
      }
      root.append(list);
    }

    const foot = el('div', 'ws-foot');
    const btn = el('button', 'ws-btn ghost', '刷新');
    btn.addEventListener('click', async () => {
      lastKey = '';
      btn.textContent = '…';
      await ctx.invoke('reload').catch(() => {});
      await refresh();
      btn.textContent = '刷新';
    });
    foot.append(btn);
    foot.append(el('span', null, `${s.courses} 门次 · 开学日 ${s.startDate}`));
    root.append(foot);
    const ab = authorBar(ctx, s, refresh);
    if (ab) root.append(ab);
  };

  let err = '';
  const refresh = async () => {
    try {
      const s = await ctx.invoke('state');
      err = '';
      render(s);
    } catch (e) {
      const msg = e instanceof Error ? e.message : String(e);
      if (msg !== err) {
        err = msg;
        root.append(el('div', 'ws-empty', `读取失败：${msg}`));
      }
    }
  };

  await refresh();
  ctx.interval(() => void refresh(), 30000);
};

const mountWeek = async (ctx) => {
  injectCss(document);
  const root = el('div', 'ws');
  const wrap = el('div', 'ws-wrap');
  ctx.root.append(root);
  root.append(wrap);

  /** 贴着格子弹的小窗：编辑标签，或展开看全文。点外面就关。 */
  let pop = null;
  const closePop = () => { if (pop) { pop.remove(); pop = null; } };
  document.addEventListener('click', (ev) => {
    if (!pop) return;
    if (pop.contains && pop.contains(ev.target)) return;
    closePop();
  }, true);

  const openPop = (anchor, courseName, { text = '', editing = false, color = '', emoji = '' } = {}) => {
    closePop();
    const p = el('div', 'ws-pop');
    p.append(el('h5', null, courseName));

    if (editing) {
      const ta = document.createElement('textarea');
      ta.value = text;
      ta.maxLength = 200;
      ta.placeholder = '比如：后天这节课要交实践报告，别忘了带 U 盘';
      p.append(ta);

      const bar = el('div', 'bar');
      const em = document.createElement('input');
      em.className = 'ws-inp';
      em.style.width = '42px';
      em.maxLength = 2;
      em.value = emoji;
      em.placeholder = '🙂';
      em.title = '头像：一个 emoji 或一两个字';
      bar.append(em);

      const sws = el('div', 'swatches');
      for (const hex of PALETTE) {
        const b = document.createElement('button');
        b.className = 'sw';
        b.style.background = hex;
        b.title = hex;
        b.addEventListener('click', () => { sws.dataset.pick = hex; });
        sws.append(b);
      }
      bar.append(sws);
      p.append(bar);

      const acts = el('div', 'bar');
      const save = el('button', 'ws-btn', '保存');
      save.style.fontSize = '12px';
      save.style.padding = '4px 12px';
      const cancel = el('button', 'ws-btn ghost', '取消');
      cancel.style.fontSize = '12px';
      cancel.style.padding = '4px 12px';
      save.addEventListener('click', async () => {
        const pick = sws.dataset.pick || color || '';
        try {
          // 宿主的 invoke 签名是 (method, args: unknown[]) —— args 必须是数组
          await ctx.invoke('setCourseMeta', [{
            courseName,
            note: ta.value,
            emoji: em.value,
            ...(pick ? { color: pick } : {}),
          }]);
        } catch (e) {
          p.append(el('div', 'full', `保存失败：${e instanceof Error ? e.message : String(e)}`));
          return;
        }
        lastKey = '';
        closePop();
        await refresh();
      });
      cancel.addEventListener('click', closePop);
      acts.append(save, cancel);
      p.append(acts);

      wrap.append(p);
      position(p, anchor);
      setTimeout(() => ta.focus(), 0);
      pop = p;
      return;
    }

    // 只读：完整内容 + 一个「编辑」
    p.append(el('div', 'full', text || '（还没有标签）'));
    const bar = el('div', 'bar');
    const edit = el('button', 'ws-btn ghost', '编辑');
    edit.style.fontSize = '12px';
    edit.style.padding = '4px 12px';
    edit.addEventListener('click', () => openPop(anchor, courseName, { text, editing: true, color, emoji }));
    bar.append(edit);
    p.append(bar);
    wrap.append(p);
    position(p, anchor);
    pop = p;
  };

  /** 把弹窗摆到格子下面；右边贴边就回收，下面不够就翻到上面。 */
  const position = (p, anchor) => {
    const a = anchor.getBoundingClientRect();
    const w = wrap.getBoundingClientRect();
    const width = 300;
    let left = a.left - w.left;
    if (left + width > w.width) left = Math.max(0, w.width - width - 4);
    p.style.left = `${Math.max(0, left)}px`;
    const below = a.bottom - w.top + 6;
    const estH = 150;
    const spaceBelow = w.height - (a.bottom - w.top);
    p.style.top = `${spaceBelow < estH ? Math.max(0, a.top - w.top - estH) : below}px`;
  };

  let lastKey = '';
  const refresh = async () => {
    try { render(await ctx.invoke('state')); }
    catch (e) { wrap.append(el('div', 'ws-empty', `读取失败：${e instanceof Error ? e.message : String(e)}`)); }
  };

  const render = (s) => {
    const key = JSON.stringify(s);
    if (key === lastKey) return;
    lastKey = key;
    closePop();
    wrap.textContent = '';

    if (!s || s.empty) {
      const box = el('div', 'ws-empty');
      const banner = document.createElement('img');
      banner.className = 'ws-banner';
      banner.src = ART_EMPTY;
      banner.alt = '';
      box.append(banner);
      box.append(el('h3', null, '还没有课表'));
      box.append(el('p', null, '先在「今天」页点「从教务导入」。'));
      wrap.append(box);
      return;
    }

    const head = el('div', 'ws-row');
    head.style.justifyContent = 'space-between';
    head.style.margin = '0 0 10px';
    const wk = el('div', 'ws-week');
    wk.append(document.createTextNode(String(s.week)));
    wk.append(Object.assign(document.createElement('small'), { textContent: `周 · ${s.tableName || '课表'}` }));
    head.append(wk);
    head.append(el('span', 'ws-date', `${s.weekDays[0].date.slice(5)} – ${s.weekDays[6].date.slice(5)}`));
    wrap.append(head);

    const grid = el('div', 'ws-grid');
    for (const day of s.weekDays) {
      const col = el('div', 'ws-col');
      const h = el('div', `ws-colhead${day.isToday ? ' today' : ''}`);
      h.append(Object.assign(document.createElement('b'), { textContent: day.label }));
      h.append(document.createTextNode(day.date.slice(5)));
      col.append(h);

      if (!day.courses.length) col.append(el('div', 'ws-none', '—'));

      for (const c of day.courses) {
        const cell = el('div', 'ws-cell');
        cell.style.color = c.color || `hsl(${hue(c.courseName)} 52% 52%)`;

        const nm = el('div', 'nm');
        if (c.emoji) nm.append(Object.assign(document.createElement('span'), { className: 'em', textContent: c.emoji }));
        nm.append(document.createTextNode(c.courseName));
        cell.append(el('div', 'tm', c.startTime));
        cell.append(nm);

        const where = [c.teacher, c.room].filter(Boolean).join(' · ');
        if (where) {
          const inf = el('div', 'inf', where);
          inf.title = where;
          cell.append(inf);
        }
        if (c.weeks) cell.append(el('div', 'wk', c.weeks));

        if (c.note) {
          const nt = el('div', 'nt', c.note);
          if (c.color) nt.style.color = c.color; // 标签文字也吃这个颜色
          nt.title = c.note;
          cell.append(nt);
        }

        const acts = el('div', 'acts');
        const bTag = el('button', 'ws-mini', '标签');
        bTag.addEventListener('click', (ev) => {
          ev.stopPropagation();
          openPop(cell, c.courseName, { text: c.note ?? '', editing: true, color: c.color ?? '', emoji: c.emoji ?? '' });
        });
        acts.append(bTag);
        if (c.note) {
          const bMore = el('button', 'ws-mini', '展开');
          bMore.addEventListener('click', (ev) => {
            ev.stopPropagation();
            openPop(cell, c.courseName, { text: c.note, color: c.color ?? '', emoji: c.emoji ?? '' });
          });
          acts.append(bMore);
        }
        cell.append(acts);
        col.append(cell);
      }
      grid.append(col);
    }
    wrap.append(grid);

    const foot = el('div', 'ws-foot');
    const btn = el('button', 'ws-btn ghost', '刷新');
    btn.addEventListener('click', async () => {
      lastKey = '';
      btn.textContent = '…';
      await ctx.invoke('reload').catch(() => {});
      await refresh();
      btn.textContent = '刷新';
    });
    foot.append(btn, el('span', null, `${s.courses} 门次 · 标签会同步给模型`));
    wrap.append(foot);
    const ab = authorBar(ctx, s, refresh);
    if (ab) wrap.append(ab);
  };

  await refresh();
  ctx.interval(() => void refresh(), 60000);
};


const CSV_TEMPLATE = `课程名,星期,开始节,节数,教室,老师,周数
高等数学,1,1,2,B203,王老师,1-16
大学英语,3,3,2,外语楼301,李老师,1-16
体育,5,7,1,操场,赵老师,1,3,5,7,9,11,13,15`;

const mountSetup = async (ctx) => {
  injectCss(document);
  const root = el('div', 'ws');
  ctx.root.append(root);

  // 作息卡和作者条都要用它，先取一次
  let st = null;
  try { st = await ctx.invoke('state'); } catch { /* 没数据也能看 */ }

  root.append(el('div', 'ws-sec', '其它导入方式'));

  const csv = el('div', 'ws-card');
  csv.append(el('h4', null, '手抄 CSV（七列）'));
  csv.append(el('p', null, '周数写 1-16、或 1,3,5、或留空。'));
  csv.append(el('div', 'ws-mono', CSV_TEMPLATE));
  const copy = el('button', 'ws-btn ghost', '复制模板');
  copy.style.marginTop = '10px';
  copy.addEventListener('click', async () => {
    try {
      await navigator.clipboard.writeText(CSV_TEMPLATE);
      copy.textContent = '已复制';
      setTimeout(() => { copy.textContent = '复制模板'; }, 1600);
    } catch {
      copy.textContent = '复制失败，手动选吧';
    }
  });
  csv.append(copy);
  root.append(csv);

  const file = el('div', 'ws-card');
  file.append(el('h4', null, '导出文件'));
  file.append(el('p', null, '课表 App 里「导出」出的 JSON，交给命令行：'));
  file.append(el('div', 'ws-mono', 'node tools/import.mjs 课表.json --start-date 2026-09-07 --table 2026秋'));
  root.append(file);

  const times = el('div', 'ws-card');
  times.append(el('h4', null, '作息不是 8:00 开始？'));
  if (st?.times) {
    times.append(el('p', null, `现在：第 1 节 ${st.times.first.startTime}-${st.times.first.endTime}，`
      + `第 ${st.times.last.node} 节 ${st.times.last.startTime}-${st.times.last.endTime}（共 ${st.times.count} 节）`));
    const row = el('div', 'ws-row');
    row.style.marginTop = '10px';
    const status = el('div', 'ws-mono', '');
    status.style.display = 'none';
    for (const d of [-20, -5, 5, 20]) {
      const b = el('button', 'ws-mini', `${d > 0 ? '+' : ''}${d} 分`);
      b.style.fontSize = '12px';
      b.style.padding = '4px 10px';
      b.addEventListener('click', async () => {
        try {
          const r = await ctx.invoke('setTimes', [{ shiftMinutes: d }]);
          status.style.display = 'block';
          status.textContent = r.text;
          st = await ctx.invoke('state');
        } catch (e) {
          status.style.display = 'block';
          status.textContent = `没改成：${e instanceof Error ? e.message : String(e)}`;
        }
      });
      row.append(b);
    }
    times.append(row, status);
    times.append(el('p', null, '整段平移最省事；如果上午下午间隔不一样，跟 bot 说「改成完整的作息」也能逐节填。'));
  } else {
    times.append(el('p', null, '还没导入课表，导入后这里会出现整体平移按钮。'));
  }
  root.append(times);

  const ab = authorBar(ctx, st, async () => {});
  if (ab) root.append(ab);
};

const mountGuide = async (ctx) => {
  injectCss(document);
  const root = el('div', 'ws');
  ctx.root.append(root);

  const step = (n, title, ...lines) => {
    const card = el('div', 'ws-card');
    const h = el('h4');
    h.append(Object.assign(document.createElement('span'), { textContent: `${n} ` }));
    h.append(document.createTextNode(title));
    card.append(h);
    for (const t of lines) {
      if (typeof t === 'string') card.append(el('p', null, t));
      else card.append(t);
    }
    root.append(card);
    return card;
  };

  const say = (text) => {
    const box = el('div', 'ws-mono', text);
    box.style.marginTop = '8px';
    return box;
  };

  step('1', '先把课表弄进来',
    '点「今天」页的「从教务导入」。会弹一个独立浏览器窗口，在里面登录你的教务，停在能看见整张课表的页面。',
    '停 2 秒左右它自己抓完，然后问你第 1 周周一是哪天。填完就入库。');

  const t2 = step('2', '时间对不上，就这么改',
    '早八不是 8:00 而是 8:20 —— 去「导入」页，作息卡上点 +20 分，整张表一起推后。');
  t2.append(el('p', null, '要精确到每节课不一样，直接跟她说这句话：'));
  t2.append(say('我们作息改成这样：第1节 8:20-9:05，第2节 9:15-10:00，第3节 10:20-11:05，下午第5节 14:00-14:45'));
  t2.append(el('p', null, '她会把这些逐节写进去，写完你再问她「今天几点上课」验证一下。'));

  step('3', '让她替你记事',
    '「一周」页每节课下面有个「标签」。点开写一句，比如「后天这节课要交实践报告，别忘了带 U 盘」。',
    '写完她会读到。你问「今天有什么课」，她会连这句一起说出来。');

  step('4', '可以这样问她',
    '「今天有什么课」　「下节几点，还有多久」　「这周一共几节课」　「明天要不要带电脑」');

  const t5 = step('5', '出问题先看这两处',
    '面板空白或者一直没反应 —— 完全退出 Coo 再打开。只关窗口不算，要在任务管理器里结束 Coopanion.exe。');
  t5.append(el('p', null, '还是抓不到课表，在装好的目录里跑：'));
  t5.append(say('node tools/probe.mjs --port 1200'));
  t5.append(el('p', null, '它会列出每个标签有几张表。有表但是没导进去，把输出发回来。'));

  const ab = authorBar(ctx, null, async () => {});
  if (ab) root.append(ab);
};

const mountAbout = async (ctx) => {
  injectCss(document);
  const root = el('div', 'ws');
  ctx.root.append(root);

  let s = null;
  try { s = await ctx.invoke('state'); } catch { /* 没数据也能看 */ }

  const banner = document.createElement('img');
  banner.className = 'ws-banner small';
  banner.src = ART_EMPTY;
  banner.alt = '';
  root.append(banner);

  const facts = el('div', 'ws-card');
  facts.append(el('h4', null, '它不做什么'));
  for (const line of [
    '不联网：整包零网络请求',
    '不代登录：账号密码只在那个浏览器窗口里',
    '不上传：课表只留在本机',
    '无遥测',
  ]) {
    const p = el('p', null, `· ${line}`);
    facts.append(p);
  }
  root.append(facts);

  const data = el('div', 'ws-card');
  data.append(el('h4', null, '数据在哪'));
  data.append(el('div', 'ws-mono', s?.filePath || '(还没生成)'));
  data.append(el('p', null, '删掉这个文件，课表就清空了。每次导入都会留一份 .bak-时间戳。'));
  root.append(data);

  const how = el('div', 'ws-card');
  how.append(el('h4', null, '怎么认出来的'));
  how.append(el('p', null, '页面表格 + 页面自己调过的接口，一起压成交给模型；认列认行由模型做，插件只管校验和落盘。'));
  how.append(el('p', null, '所以它不依赖任何一款课表 App，也不绑某个学校 —— 换学校、换教务系统都不用改代码。'));
  if (s?.authorHidden) {
    const restore = el('button', 'ws-btn ghost', '显示作者信息');
    restore.style.marginTop = '10px';
    restore.addEventListener('click', async () => {
      try { await ctx.invoke('setUiPref', [{ authorHidden: false }]); } catch { /* ignore */ }
      restore.textContent = '已恢复，切到「今天」看看';
    });
    how.append(restore);
  }
  root.append(how);

  const ab = authorBar(ctx, s, async () => {});
  if (ab) root.append(ab);
};

const bundle = {
  panels: {
    [PANEL_TODAY]: { mount: mountToday },
    [PANEL_WEEK]: { mount: mountWeek },
    [PANEL_SETUP]: { mount: mountSetup },
    [PANEL_GUIDE]: { mount: mountGuide },
    [PANEL_ABOUT]: { mount: mountAbout },
  },
};

export default bundle;