/**
 * 课程自定义：头像（emoji 或一两个字符）、颜色、标签、备注。
 *
 * 单独存 `customize.json`，不塞进 schedule.json —— 重新导入课表时不该把这些冲掉。
 * 键是课程名（同一门课在多天出现时共用一个）。
 */
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';

export const META_NAME = 'customize.json';

const MAX_TAGS = 6;
const TAG_LEN = 12;

export function emptyMeta() {
  return {};
}

/** 只保留认识的字段，长度和数量都夹一下，免得被灌进一堆脏东西。 */
export function cleanCourseMeta(raw) {
  const out = {};
  if (!raw || typeof raw !== 'object') return out;
  if (typeof raw.emoji === 'string') {
    const e = raw.emoji.trim().slice(0, 2);
    if (e) out.emoji = e;
  }
  if (typeof raw.color === 'string' && /^#[0-9a-f]{6}$/i.test(raw.color.trim())) {
    out.color = raw.color.trim().toLowerCase();
  }
  if (Array.isArray(raw.tags)) {
    const tags = [...new Set(raw.tags
      .map((t) => String(t ?? '').trim().slice(0, TAG_LEN))
      .filter(Boolean))]
      .slice(0, MAX_TAGS);
    if (tags.length) out.tags = tags;
  }
  if (typeof raw.note === 'string') {
    const note = raw.note.trim().slice(0, 200);
    if (note) out.note = note;
  }
  return out;
}

export function cleanMetaMap(raw) {
  const out = {};
  if (!raw || typeof raw !== 'object') return out;
  for (const [name, meta] of Object.entries(raw)) {
    const key = String(name).trim().slice(0, 60);
    if (!key) continue;
    const clean = cleanCourseMeta(meta);
    if (Object.keys(clean).length) out[key] = clean;
  }
  return out;
}

export function loadMeta(dataDir) {
  const file = join(dataDir, META_NAME);
  if (!existsSync(file)) return { file, meta: emptyMeta() };
  try {
    return { file, meta: cleanMetaMap(JSON.parse(readFileSync(file, 'utf8'))) };
  } catch {
    return { file, meta: emptyMeta() }; // 坏了就当没有，不阻塞
  }
}

export function saveMeta(file, meta) {
  mkdirSync(dirname(file), { recursive: true });
  writeFileSync(file, JSON.stringify(cleanMetaMap(meta), null, 2), 'utf8');
}

/* ---------------------------------------------------------------- 面板偏好 */

export const PREFS_NAME = 'ui-prefs.json';

export function loadPrefs(dataDir) {
  const file = join(dataDir, PREFS_NAME);
  if (!existsSync(file)) return { file, prefs: {} };
  try {
    const raw = JSON.parse(readFileSync(file, 'utf8'));
    return { file, prefs: raw && typeof raw === 'object' ? raw : {} };
  } catch {
    return { file, prefs: {} };
  }
}

export function savePrefs(file, prefs) {
  mkdirSync(dirname(file), { recursive: true });
  writeFileSync(file, JSON.stringify(prefs ?? {}, null, 2), 'utf8');
}
