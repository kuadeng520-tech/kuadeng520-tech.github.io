#!/usr/bin/env node
// 构建时把公开版游戏壳文件（index.html + 引用的 js/css/chunk）快照进安装包，
// 仅作离线兜底：在线时壳仍加载公开版最新内容（更新只下变化），
// 连不上网时才用快照进游戏（资源由 bundle 本地直供）。
// 尽力而为：抓不全只警告不中止构建（在线路径不受影响）。
import { mkdirSync, rmSync, writeFileSync } from 'node:fs';
import path from 'node:path';

const outDir = process.argv[2];
const base = (process.env.GAME_URL || 'https://kuadeng520-tech.github.io/city/').replace(/\/?$/, '/');
if (!outDir) { console.error('用法: node fetch-game-snapshot.mjs <输出目录>'); process.exit(2); }

rmSync(outDir, { recursive: true, force: true });
mkdirSync(outDir, { recursive: true });

const MAX_FILES = 400;
const seen = new Set();
const queue = ['index.html'];
// 从 html/js/css 文本里找同目录相对引用的静态文件（chunk、worker、wasm、字体等）
const REF_RE = /["'`(]([A-Za-z0-9_\-./]+\.(?:js|mjs|css|wasm|json|png|jpg|jpeg|webp|svg|woff2?|ttf|mp3|ogg|bin|ktx2))["'`)]/g;

let ok = 0;
while (queue.length && seen.size < MAX_FILES) {
  const rel = queue.shift().replace(/^\.?\//, '');
  if (!rel || rel.includes('..') || seen.has(rel)) continue;
  seen.add(rel);
  let res;
  try {
    res = await fetch(new URL(rel, base), { signal: AbortSignal.timeout(30000) });
  } catch (e) {
    console.warn(`snapshot 跳过 ${rel}: ${e.message}`);
    continue;
  }
  if (!res.ok) { console.warn(`snapshot 跳过 ${rel}: HTTP ${res.status}`); continue; }
  const buf = Buffer.from(await res.arrayBuffer());
  const dest = path.join(outDir, rel);
  mkdirSync(path.dirname(dest), { recursive: true });
  writeFileSync(dest, buf);
  ok += 1;
  if (/\.(html|js|mjs|css)$/.test(rel)) {
    const text = buf.toString('utf8');
    for (const m of text.matchAll(REF_RE)) {
      const ref = m[1];
      if (/^(https?:)?\/\//.test(ref) || ref.startsWith('data:')) continue;
      // 相对引用按引用者所在目录解析，归一到 city/ 根下相对路径
      const resolved = path.posix.normalize(path.posix.join(path.posix.dirname(rel), ref));
      if (!resolved.startsWith('..') && !seen.has(resolved)) queue.push(resolved);
    }
  }
}
writeFileSync(path.join(outDir, 'snapshot.json'),
  JSON.stringify({ base, fetchedAt: new Date().toISOString(), files: ok }, null, 1));
console.log(`snapshot: ${ok} 文件 -> ${outDir}`);
if (ok === 0) console.warn('snapshot 为空：离线兜底不可用，在线路径不受影响');
