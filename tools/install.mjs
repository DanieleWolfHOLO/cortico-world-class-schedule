#!/usr/bin/env node
/**
 * 一键安装到 Coopanion。
 *
 *   node tools/install.mjs --extensions "D:\coopa\Coopanion\data\extensions"
 *
 * 会做四件事，每改一个文件之前都先备份成 .bak-install-<时间戳>：
 *   1. 把自己拷进 <extensions>/vendor/
 *   2. <extensions>/package.json 里加 link: 依赖
 *   3. <extensions>/world-owners.json 里加 world id → 包名
 *   4. <extensions>/../home/companion/config.json 的 worlds 里加一条默认配置
 *
 * 只增不改：已有条目一律保留；重复执行是安全的。
 */
import {
  copyFileSync, cpSync, existsSync, mkdirSync, readFileSync, rmSync, statSync, writeFileSync,
} from 'node:fs';
import { basename, dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const PKG = 'cortico-world-class-schedule';
const WORLD_ID = 'class-schedule';

const args = process.argv.slice(2);
const argOf = (name) => {
  const i = args.indexOf(`--${name}`);
  return i >= 0 ? args[i + 1] : '';
};

const root = dirname(dirname(fileURLToPath(import.meta.url)));
const pkgJson = JSON.parse(readFileSync(join(root, 'package.json'), 'utf8').replace(/^uFEFF/, ''));
const extensions = argOf('extensions');

if (!extensions) {
  console.error('用法: node tools/install.mjs --extensions "<Coopanion>\data\extensions"');
  process.exit(1);
}
const ext = resolve(extensions);
if (!existsSync(join(ext, 'package.json'))) {
  console.error(`这不像 extensions 目录（没有 package.json）：${ext}`);
  process.exit(1);
}

const stamp = new Date().toISOString().replace(/[:.]/g, '-').slice(0, 19);
const backup = (file) => {
  if (!existsSync(file)) return;
  const dst = `${file}.bak-install-${stamp}`;
  copyFileSync(file, dst);
  console.log(`   备份 ${basename(file)} → ${basename(dst)}`);
};

// 有的编辑器/脚本会给 JSON 加 BOM，JSON.parse 会直接炸 —— 先剥掉
const readJson = (file) => JSON.parse(readFileSync(file, 'utf8').replace(/^\uFEFF/, ''));
const writeJson = (file, data) => writeFileSync(file, `${JSON.stringify(data, null, 2)}\n`, 'utf8');

// 1) 拷包
const vendorDir = join(ext, 'vendor', PKG);
console.log(`1. 拷贝到 ${vendorDir}`);
if (existsSync(vendorDir)) rmSync(vendorDir, { recursive: true, force: true });
mkdirSync(dirname(vendorDir), { recursive: true });
cpSync(root, vendorDir, {
  recursive: true,
  filter: (src) => !/node_modules|\.git$|preview/.test(src),
});

// 2) extensions/package.json
console.log('2. 登记依赖');
const pkgFile = join(ext, 'package.json');
backup(pkgFile);
const host = readJson(pkgFile);
host.dependencies = host.dependencies ?? {};
host.dependencies[PKG] = `link:vendor/${PKG}`;
writeJson(pkgFile, host);

// 3) world-owners.json
console.log('3. 登记 world → 包');
const ownersFile = join(ext, 'world-owners.json');
backup(ownersFile);
const owners = existsSync(ownersFile) ? readJson(ownersFile) : {};
owners[WORLD_ID] = PKG;
writeJson(ownersFile, owners);

// 4) companion config.json
const cfgFile = join(dirname(ext), 'home', 'companion', 'config.json');
console.log(`4. 写默认配置 ${cfgFile}`);
if (existsSync(cfgFile)) {
  backup(cfgFile);
  const cfg = readJson(cfgFile);
  cfg.worlds = cfg.worlds ?? {};
  cfg.worlds[WORLD_ID] = {
    enabled: true,
    schedulePath: '',
    leadMinutes: 15,
    dayPlan: true,
    loginUrl: '',
    browserPath: '',
    ...(cfg.worlds[WORLD_ID] ?? {}),
  };
  writeJson(cfgFile, cfg);
} else {
  console.log('   （没找到 companion/config.json，跳过；首次启动 Coo 会自己建）');
}

// 5) node_modules 链接（等价于 pnpm 的 link:）
const link = join(ext, 'node_modules', PKG);
console.log(`5. 建立模块链接 ${link}`);
mkdirSync(join(ext, 'node_modules'), { recursive: true });
try {
  if (existsSync(link)) rmSync(link, { recursive: true, force: true });
  const { symlinkSync } = await import('node:fs');
  symlinkSync(vendorDir, link, 'junction');
} catch (err) {
  console.log(`   链接失败（${err.message}）—— 先在 extensions 里跑一次 pnpm install 也行`);
}

console.log(`\n装好了：${PKG} v${pkgJson.version}`);
console.log('重启 Coopanion 生效。');
