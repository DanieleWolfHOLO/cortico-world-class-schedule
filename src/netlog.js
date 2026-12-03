/**
 * 网络响应侧信道。
 *
 * 为什么需要它：很多教务的课表不是渲染好的 <table>，而是页面先 XHR 拿一份 JSON 再画出来。
 * 只解析 DOM 会丢掉「没画出来的信息」（周次、单双周、教师全名之类）。
 * 这里通过 CDP 的 Network 域，把页面自己发出的接口响应顺手记下来一份。
 *
 * 边界：只读、不重放、不修改任何请求；只在本地内存里留最近若干条。
 */

/** 像不像课表：URL 或响应体里出现这些词就给分。 */
const LOOKS_LIKE = /(course|curriculum|schedule|timetable|kecheng|kebiao|kcb|xsks|jbxx|课程|课表|节次|星期|班级)/i;

/** 记多少条。够覆盖一次课表请求的连带请求，又不至于吃内存。 */
const MAX_ITEMS = 24;
const MAX_BODY = 60000;

const SKIP_TYPE = new Set(['Image', 'Font', 'Stylesheet', 'Media', 'Manifest']);

export class NetLog {
  constructor(cdp, sessionId, opts = {}) {
    this.cdp = cdp;
    this.sessionId = sessionId;
    this.maxItems = opts.maxItems ?? MAX_ITEMS;
    this.items = [];
    this.meta = new Map(); // requestId -> { url, type, mime }
    this.offs = [];
  }

  async start() {
    await this.cdp.send('Network.enable', { maxTotalBufferSize: 20_000_000, maxResourceBufferSize: 4_000_000 }, this.sessionId);
    this.offs.push(this.cdp.on('Network.responseReceived', (p) => this.onResponse(p)));
    this.offs.push(this.cdp.on('Network.loadingFinished', (p) => { void this.onFinished(p); }));
    return this;
  }

  onResponse(p) {
    const r = p?.response;
    if (!r || !p.requestId) return;
    if (SKIP_TYPE.has(r.type)) return;
    this.meta.set(p.requestId, { url: r.url ?? '', type: r.type ?? '', mime: r.mimeType ?? '' });
  }

  async onFinished(p) {
    const m = this.meta.get(p.requestId);
    if (!m) return;
    this.meta.delete(p.requestId);
    if (!/json|javascript|text\/html/i.test(m.mime) && !/\.(json|do|action)(\?|$)/i.test(m.url)) return;

    let body;
    try {
      const res = await this.cdp.send('Network.getResponseBody', { requestId: p.requestId }, this.sessionId);
      body = res?.body ?? '';
      if (res?.base64Encoded) return; // 图片/压缩体，不是我们要的
    } catch {
      return; // 已经被回收或跨域限制
    }
    if (!body || body.length < 40) return;

    body = body.slice(0, MAX_BODY);
    const score = this.score(m.url, body);
    if (score <= 0) return;

    this.items.push({ url: m.url.slice(0, 300), mime: m.mime, score, body, at: Date.now() });
    if (this.items.length > this.maxItems) this.items = this.items.slice(-this.maxItems);
  }

  score(url, body) {
    let s = 0;
    if (LOOKS_LIKE.test(url)) s += 3;
    if (LOOKS_LIKE.test(body.slice(0, 4000))) s += 2;
    // 结构上也像：顶层是数组，或出现了成组的数字/字符串
    const head = body.trimStart()[0];
    if (head === '[' || head === '{') s += 1;
    if (/"(?:day|week|node|jc|xq|zcd|courseName|kcmc)"/.test(body)) s += 2;
    return s;
  }

  /** 按分数取前几条，URL 去重。 */
  candidates(limit = 2) {
    const seen = new Set();
    return [...this.items]
      .sort((a, b) => b.score - a.score)
      .filter((it) => (seen.has(it.url) ? false : seen.add(it.url)))
      .slice(0, limit);
  }

  stop() {
    for (const off of this.offs) off();
    this.offs = [];
    this.meta.clear();
  }
}

/** 把候选响应压成给模型看的文本。JSON 会先美化，非 JSON 原样截断。 */
export function apiToText(items, { maxChars = 6000, perItem = 3000 } = {}) {
  if (!items?.length) return '';
  const blocks = items.map((it, i) => {
    let body = it.body;
    try {
      body = JSON.stringify(JSON.parse(body), null, 1);
    } catch { /* 不是 JSON 就原样 */ }
    return `— 接口 ${i + 1}（score ${it.score}）${it.url}\n${body.slice(0, perItem)}`;
  });
  const out = blocks.join('\n\n');
  return out.length > maxChars ? `${out.slice(0, maxChars)}\n…（接口内容已截断）` : out;
}
