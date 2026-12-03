#!/usr/bin/env node
/**
 * 构建面板 bundle。client 是纯 ESM、无依赖，所以这里只做一件事：
 * 把 src/webui/client.js 和它 import 的本地模块（author.js）拼成**一个**自包含文件，
 * 因为宿主是按 URL 直接把 dist/webui.js 当模块加载的，相对 import 不一定能解析。
 * 不引 bundler —— 引了就得跟宿主的构建链绑死，得不偿失。
 */
import { readFileSync, writeFileSync, mkdirSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = dirname(dirname(fileURLToPath(import.meta.url)));
const webui = join(root, 'src/webui');
const outDir = join(root, 'dist');
const out = join(outDir, 'webui.js');

let code = readFileSync(join(webui, 'client.js'), 'utf8');

// 把本地 import 折叠进来（只处理 ./xxx.js 这种同目录模块）
const localImport = /^import\s*\{([^}]+)\}\s*from\s*'\.\/([\w.-]+\.js)';\s*$/gm;
const parts = [];
code = code.replace(localImport, (_m, names, file) => {
  const mod = readFileSync(join(webui, file), 'utf8').replace(/^export\s+/gm, '');
  parts.push(`// ---- inlined from ${file} ----\n${mod}`);
  return '';
});
if (parts.length) code = `${parts.join('\n')}\n${code}`;

mkdirSync(outDir, { recursive: true });
writeFileSync(out, `// built from src/webui/client.js — do not edit\n${code}`, 'utf8');

const kb = (n) => `${(n / 1024).toFixed(1)} KB`;
console.log(`dist/webui.js  ${kb(Buffer.byteLength(code))}`);
