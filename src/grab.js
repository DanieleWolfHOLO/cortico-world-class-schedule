/**
 * 采集与压缩：把「用户已经登录的那个教务页面」变成模型能吃的一小段表格文本。
 *
 * 关键取舍：**不做任何学校适配**。
 * 页面结构千奇百怪，插件只做「找最大的几张表 → 压成 TSV 一样的格子 → 交给模型」，
 * 认列是星期、认行是节次，那是模型最擅长的事。
 * 这样学校改版也不用改代码。
 */

/** 页面里跑的采集脚本：只拿结构，不执行、不注入任何东西回去。 */
export const COLLECT_JS = `(() => {
  const tables = [];
  for (const t of document.querySelectorAll('table')) {
    if (t.rows && t.rows.length >= 2) tables.push(t.outerHTML.slice(0, 200000));
    if (tables.length >= 40) break;
  }
  // 没表格的学校（div/canvas 布局）：抓"主体区域"的文本，避开导航和页脚
  const main = document.querySelector('main, #content, .content, .main-content, form, #app') || document.body;
  const text = main ? (main.innerText || '') : '';
  return {
    title: document.title || '',
    url: location.href,
    tables,
    text: text.slice(0, 12000),
  };
})()`;

const ENTITIES = { '&nbsp;': ' ', '&amp;': '&', '&lt;': '<', '&gt;': '>', '&quot;': '"', '&#39;': "'", '&middot;': '·' };

function plain(html) {
  return html
    .replace(/<br\s*\/?>/gi, ' ')
    .replace(/<[^>]+>/g, '')
    .replace(/&[a-z#0-9]+;/gi, (m) => ENTITIES[m.toLowerCase()] ?? ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

/**
 * 一张 <table> → 紧凑格子文本。跨行跨列用 {r2} / {c3} 标出来，模型看得懂。
 * @returns {{rows: string[][], cells: number}}
 */
export function tableToGrid(html) {
  const rows = [];
  let cells = 0;
  for (const tr of String(html).match(/<tr[\s\S]*?<\/tr>/gi) ?? []) {
    const row = [];
    const re = /<t([dh])([^>]*)>([\s\S]*?)<\/t\1>/gi;
    let m;
    while ((m = re.exec(tr)) !== null) {
      const attrs = m[2] ?? '';
      const span = (name) => {
        const hit = new RegExp(`${name}\\s*=\\s*["']?(\\d+)`, 'i').exec(attrs);
        return hit ? Number(hit[1]) : 1;
      };
      const rs = span('rowspan');
      const cs = span('colspan');
      let text = plain(m[3] ?? '');
      if (rs > 1) text += ` {r${rs}}`;
      if (cs > 1) text += ` {c${cs}}`;
      row.push(text);
      if (text) cells += 1;
    }
    if (row.length) rows.push(row);
  }
  return { rows, cells };
}

const gridText = (rows) => rows.map((r) => r.join(' | ')).join('\n');

/**
 * 从采集结果里挑最能代表课表的几张表。
 * @param {{tables?: string[], text?: string, title?: string, url?: string}} payload
 * @param {{maxGrids?: number, maxChars?: number}} opts
 */
export function compactGrab(payload, opts = {}) {
  const maxGrids = opts.maxGrids ?? 2;
  const maxChars = opts.maxChars ?? 7000;
  const scored = (payload?.tables ?? [])
    .map((html, i) => {
      const { rows, cells } = tableToGrid(html);
      return { i, cells, rows: rows.length, text: gridText(rows) };
    })
    .filter((t) => t.cells >= 6 && t.rows >= 2)
    .sort((a, b) => b.cells - a.cells)
    .slice(0, maxGrids)
    .map((t) => ({ ...t, text: t.text.slice(0, maxChars) }));

  const fallback = scored.length === 0 && payload?.text
    ? payload.text.replace(/[ \t]+/g, ' ').replace(/\n{3,}/g, '\n\n').slice(0, maxChars)
    : '';

  return {
    title: String(payload?.title ?? '').slice(0, 120),
    url: String(payload?.url ?? '').slice(0, 300),
    grids: scored,
    fallback,
    totalTables: (payload?.tables ?? []).length,
  };
}

/** 页面文本里出现的时刻，去重排序。用来猜「这学校几点上课」。 */
export function pickTimeHints(text, limit = 24) {
  const set = new Set();
  // 末尾的 (?![:\d]) 是为了避开 1:30:00 这种时长写法
  for (const m of String(text ?? '').matchAll(/(?<!\d)([01]?\d|2[0-3])[:：]([0-5]\d)(?![:\d])/g)) {
    const h = String(m[1]).padStart(2, '0');
    set.add(`${h}:${m[2]}`);
  }
  return [...set].sort().slice(0, limit);
}

/** 给模型看的一段文本：带来源、带格子，别带 HTML 噪音。 */
export function grabToText(compact, { maxChars = 9000 } = {}) {
  const rawUrl = compact.url ?? '';
  const url = rawUrl.startsWith('data:') ? '(data URL)' : rawUrl.slice(0, 140);
  const head = [
    `来源：${compact.title || '(无标题)'} ${url ? `— ${url}` : ''}`,
    `抓到 ${compact.totalTables} 张表，挑了 ${compact.grids.length} 张最像课表的：`,
  ].join('\n');

  const body = compact.grids.length
    ? compact.grids
      .map((g, n) => `— 表 ${n + 1}（${g.rows} 行 / ${g.cells} 个非空格子）\n${g.text}`)
      .join('\n\n')
    : `没有表格，下面是页面纯文本：\n${compact.fallback || '(空)'}`;

  const out = `${head}\n\n${body}`;
  const times = pickTimeHints(`${compact.fallback}${compact.grids.map((g) => g.text).join('')}`);
  const withTimes = times.length >= 4
    ? `${out}\n\n页面里出现的时刻（可能是作息，别硬套）：${times.join(' ')}`
    : out;
  return withTimes.length > maxChars ? `${withTimes.slice(0, maxChars)}\n…（已截断，共 ${withTimes.length} 字）` : withTimes;
}
