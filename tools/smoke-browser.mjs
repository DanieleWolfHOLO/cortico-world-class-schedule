#!/usr/bin/env node
/**
 * 冒烟测试：真的开一个浏览器，装一张假课表进去，验证「开窗 → 取表格 → 压成格子」这条链。
 * 用 data: URL，不联网、不碰任何真实站点。
 *
 * 用法：node tools/smoke-browser.mjs
 */
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { mkdtempSync } from 'node:fs';
import { evalInPage, launchBrowser } from '../src/cdp.js';
import { COLLECT_JS, compactGrab, grabToText } from '../src/grab.js';

const PAGE = `<!doctype html><meta charset="utf-8"><title>假教务 · 学期课表</title>
<style>td{border:1px solid #ccc;padding:4px}</style>
<h2>2026-2027 学年第一学期 个人课表</h2>
<table>
  <tr><th>节次</th><th>星期一</th><th>星期二</th><th>星期三</th><th>星期四</th><th>星期五</th></tr>
  <tr><td>1-2</td><td>高等数学<br>B203 王老师<br>1-16周</td><td></td><td>大学英语<br>外语楼301 李老师<br>1-16周</td><td></td><td>体育<br>操场 赵老师<br>单周</td></tr>
  <tr><td>3-4</td><td></td><td>线性代数<br>A105 孙老师<br>1-8周</td><td>数据结构<br>机房A 陈老师<br>1-16周</td><td></td><td></td></tr>
  <tr><td>5-6</td><td>程序设计实验<br>机房B 周老师<br>2-16双周</td><td></td><td></td><td>近代史<br>C201 吴老师<br>1-12周</td><td></td></tr>
</table>`;

const dataUrl = `data:text/html;charset=utf-8,${encodeURIComponent(PAGE)}`;
const dir = mkdtempSync(join(tmpdir(), 'ws-smoke-'));
let session = null;

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

try {
  console.log('1. 启动浏览器…');
  session = await launchBrowser({ profileDir: join(dir, 'browser') });
  console.log(`   起来了：${session.executable}  port=${session.port}`);

  console.log('2. 导航到假课表页…');
  await session.cdp.send('Page.navigate', { url: dataUrl }, session.sessionId);
  for (let i = 0; i < 40; i++) {
    const ready = await evalInPage(session.cdp, session.sessionId, 'document.readyState');
    if (ready === 'complete') break;
    await sleep(100);
  }

  console.log('3. 采集…');
  const payload = await evalInPage(session.cdp, session.sessionId, COLLECT_JS);
  const compact = compactGrab(payload);
  const text = grabToText(compact);

  console.log(`   标题：${compact.title}`);
  console.log(`   表数：${compact.totalTables}，选中：${compact.grids.length}，非空格子：${compact.grids[0]?.cells ?? 0}`);
  console.log('4. 压出来的格子：');
  console.log(text.split('\n').map((l) => `   ${l}`).join('\n'));

  const ok = compact.grids.length === 1
    && compact.grids[0].cells >= 12
    && /高等数学/.test(compact.grids[0].text)
    && /单周/.test(compact.grids[0].text);
  console.log(ok ? '\n结果：PASS —— 开窗、取表、压格子这条链是通的' : '\n结果：FAIL —— 压出来的东西不对');
  process.exitCode = ok ? 0 : 1;
} finally {
  session?.close();
  await sleep(300);
}
