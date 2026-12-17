#!/usr/bin/env node
// 把资产仓 assets/ 打成壳内 bundle：
//   <out>/assets/<相对路径>          资源本体（原样复制，不压缩不改名）
//   <out>/bundle-manifest.json       basename -> 相对路径 映射 + pin + 总量
// 游戏资源文件名带内容哈希（如 xxx-<hash>.glb），basename 即内容身份：
// 壳按 basename 拦截请求、本地直供；新版换了内容的文件名也变，
// 不在清单里就走网络下载（只下变化），下完进游戏自己的增量缓存。
// 同 basename 不同内容的文件（非哈希命名）列入 ambiguous，不拦截、走网络，避免供错。
import { createHash } from 'node:crypto';
import { cpSync, existsSync, mkdirSync, readdirSync, readFileSync, rmSync, statSync, writeFileSync } from 'node:fs';
import path from 'node:path';

const [srcDir, outDir] = process.argv.slice(2);
if (!srcDir || !outDir) {
  console.error('用法: node prepare-bundle.mjs <资产仓assets目录> <输出bundle目录>');
  process.exit(2);
}
if (!existsSync(srcDir)) {
  console.error(`资产目录不存在: ${srcDir}`);
  process.exit(2);
}

const pin = process.env.ASSET_PIN || '';
const assetsOut = path.join(outDir, 'assets');
rmSync(outDir, { recursive: true, force: true });
mkdirSync(assetsOut, { recursive: true });

const byBasename = new Map(); // basename -> { rel, sha256, size }
const ambiguous = new Set();
let fileCount = 0;
let totalBytes = 0;

function walk(dir, relBase) {
  for (const entry of readdirSync(dir, { withFileTypes: true })) {
    const abs = path.join(dir, entry.name);
    const rel = relBase ? `${relBase}/${entry.name}` : entry.name;
    if (entry.isDirectory()) { walk(abs, rel); continue; }
    if (!entry.isFile()) continue;
    const data = readFileSync(abs);
    const sha256 = createHash('sha256').update(data).digest('hex');
    fileCount += 1;
    totalBytes += data.length;
    const prev = byBasename.get(entry.name);
    if (prev && prev.sha256 !== sha256) ambiguous.add(entry.name);
    else if (!prev) byBasename.set(entry.name, { rel, sha256, size: data.length });
    const dest = path.join(assetsOut, rel);
    mkdirSync(path.dirname(dest), { recursive: true });
    cpSync(abs, dest);
  }
}
walk(srcDir, '');

const files = {};
for (const [base, info] of [...byBasename.entries()].sort()) {
  if (!ambiguous.has(base)) files[base] = info.rel;
}
const manifest = {
  pin,
  generatedAt: new Date().toISOString(),
  fileCount,
  totalBytes,
  ambiguous: [...ambiguous].sort(),
  files,
};
writeFileSync(path.join(outDir, 'bundle-manifest.json'), JSON.stringify(manifest, null, 1));
console.log(`bundle: ${fileCount} 文件, ${(totalBytes / 1048576).toFixed(1)} MiB, 可拦截 ${Object.keys(files).length}, ambiguous ${ambiguous.size}, pin=${pin || '(未设)'}`);
if (totalBytes < 100 * 1048576) {
  console.error('bundle 小于 100MiB，资产没拉全，构建中止');
  process.exit(1);
}
