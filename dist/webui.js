// built from src/webui/client.js — do not edit
// ---- inlined from author.js ----
// 作者头像。内联成 data URI，避免额外请求，也不受扩展资源 URL 的版本缓存影响。
// 源图 assets/author.jpg（96x96 JPEG q82，2739 字节）。
const AUTHOR_AVATAR = 'data:image/jpeg;base64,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';
const AUTHOR_NAME = 'Daniele贤狼赫萝';
// ---- inlined from art.js ----
// 空态横幅插画。内联成 data URI：不额外请求、不受扩展资源 URL 缓存影响，离线也在。
// 源图 assets/art-empty.jpg（760x380 JPEG q76，19666 字节）。
const ART_EMPTY = 'data:image/jpeg;base64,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';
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