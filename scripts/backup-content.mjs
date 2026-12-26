#!/usr/bin/env node
/**
 * 把网站上的「公开用户内容」备份到仓库 backup/ 目录（同步到 GitHub 长期保存）。
 *
 * 备份内容（全部是访客在网站上已公开可见的内容）：
 *   - 公开挂饰与祝福（public_ornaments 视图；私密挂饰只保留脱敏后的占位信息）
 *   - 拍立得照片、手绘作品的图片文件（public-media 存储桶里的公开文件）
 *   - 树底礼物盒（get_public_gifts；未解锁的礼物只保存脱敏信息）
 *   - 公开网站设置（site_settings 中 is_public = true 的条目）
 *
 * 不备份：私人信件、私信图片、访问明细等仅植树人可见的数据。
 *
 * 用法：npm run backup:content
 * 配置：读取 .env.local（或 .env）里的 VITE_SUPABASE_URL / VITE_SUPABASE_ANON_KEY，
 *       也可以直接用同名环境变量覆盖。
 */

import { existsSync } from 'node:fs';
import { mkdir, readFile, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const BACKUP_DIR = path.join(ROOT, 'backup');
const MEDIA_DIR = path.join(BACKUP_DIR, 'media');
const CONTENT_FILE = path.join(BACKUP_DIR, 'content.json');
const MEDIA_MARKER = '/object/public/public-media/';

function parseEnvFile(text) {
  const env = {};
  for (const line of text.split(/\r?\n/)) {
    const match = /^\s*([A-Za-z_][A-Za-z0-9_]*)\s*=\s*(.*?)\s*$/.exec(line);
    if (!match) continue;
    env[match[1]] = match[2].replace(/^['"]|['"]$/g, '');
  }
  return env;
}

async function loadConfig() {
  let fileEnv = {};
  for (const name of ['.env.local', '.env']) {
    const file = path.join(ROOT, name);
    if (existsSync(file)) {
      fileEnv = parseEnvFile(await readFile(file, 'utf8'));
      break;
    }
  }
  const url = (process.env.VITE_SUPABASE_URL ?? fileEnv.VITE_SUPABASE_URL ?? '')
    .trim()
    .replace(/\/+$/, '');
  const key = (process.env.VITE_SUPABASE_ANON_KEY ?? fileEnv.VITE_SUPABASE_ANON_KEY ?? '').trim();
  if (!url || !key || url.includes('your-project-ref') || key.includes('your-anon-public-key')) {
    throw new Error(
      '缺少 Supabase 配置：请在 .env.local 中填写 VITE_SUPABASE_URL 与 VITE_SUPABASE_ANON_KEY。',
    );
  }
  return { url, key };
}

function createClient({ url, key }) {
  const headers = { apikey: key, Authorization: `Bearer ${key}` };
  const request = async (pathname, init = {}) => {
    const res = await fetch(`${url}${pathname}`, {
      ...init,
      headers: { ...headers, ...(init.headers ?? {}) },
    });
    if (!res.ok) {
      const detail = await res.text().catch(() => '');
      throw new Error(
        `${init.method ?? 'GET'} ${pathname} 失败：HTTP ${res.status} ${detail.slice(0, 200)}`,
      );
    }
    return res.json();
  };
  return {
    get: (pathname) => request(pathname),
    rpc: (name, body = {}) =>
      request(`/rest/v1/rpc/${name}`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(body),
      }),
  };
}

function mediaRelativePath(mediaUrl) {
  if (typeof mediaUrl !== 'string' || !mediaUrl) return null;
  const idx = mediaUrl.indexOf(MEDIA_MARKER);
  if (idx < 0) return null;
  const raw = decodeURIComponent(mediaUrl.slice(idx + MEDIA_MARKER.length).split('?')[0]);
  const parts = raw.split('/').filter(Boolean);
  if (parts.length === 0 || parts.some((part) => part === '.' || part === '..')) return null;
  return parts.join('/');
}

const mediaReport = { written: 0, unchanged: 0 };

async function downloadMedia(mediaUrl, relPath) {
  const dest = path.join(MEDIA_DIR, ...relPath.split('/'));
  const existing = existsSync(dest) ? await readFile(dest) : null;
  const res = await fetch(mediaUrl);
  if (!res.ok) throw new Error(`下载失败 ${mediaUrl}：HTTP ${res.status}`);
  const buf = Buffer.from(await res.arrayBuffer());
  if (existing && existing.length === buf.length && existing.equals(buf)) {
    mediaReport.unchanged += 1;
    return;
  }
  await mkdir(path.dirname(dest), { recursive: true });
  await writeFile(dest, buf);
  mediaReport.written += 1;
}

async function main() {
  const config = await loadConfig();
  const client = createClient(config);

  const [settingsRows, ornaments, gifts, stats] = await Promise.all([
    client.get('/rest/v1/site_settings?select=key,value&is_public=eq.true&order=key.asc'),
    client.get('/rest/v1/public_ornaments?select=*&order=created_at.asc'),
    client.rpc('get_public_gifts'),
    client.rpc('get_public_stats'),
  ]);

  const savedOrnaments = [];
  for (const ornament of ornaments) {
    const next = { ...ornament };
    const photoPath = mediaRelativePath(ornament.photo_url);
    if (photoPath) {
      await downloadMedia(ornament.photo_url, photoPath);
      next.photo_file = `media/${photoPath}`;
    }
    const drawingPath = mediaRelativePath(ornament.drawing_url);
    if (drawingPath) {
      await downloadMedia(ornament.drawing_url, drawingPath);
      next.drawing_file = `media/${drawingPath}`;
    }
    savedOrnaments.push(next);
  }

  const savedGifts = [];
  for (const gift of Array.isArray(gifts) ? gifts : []) {
    const next = { ...gift };
    const imagePath = mediaRelativePath(gift.image_url);
    if (imagePath) {
      await downloadMedia(gift.image_url, imagePath);
      next.image_file = `media/${imagePath}`;
    }
    savedGifts.push(next);
  }

  const settings = {};
  for (const row of settingsRows) {
    settings[row.key] = row.value;
  }

  const publicOrnaments = ornaments.filter((o) => o.visibility === 'public');
  const snapshot = {
    note: '公开用户内容快照：仅包含网站上对所有人公开可见的内容，不含私人信件、私信图片与访问明细。',
    generated_at: new Date().toISOString(),
    source: config.url,
    counts: {
      ornaments: ornaments.length,
      public_ornaments: publicOrnaments.length,
      secret_ornaments: ornaments.length - publicOrnaments.length,
      photos: savedOrnaments.filter((o) => o.photo_file).length,
      drawings: savedOrnaments.filter((o) => o.drawing_file).length,
      gifts: savedGifts.length,
    },
    stats,
    settings,
    gifts: savedGifts,
    ornaments: savedOrnaments,
  };

  await mkdir(BACKUP_DIR, { recursive: true });
  await writeFile(CONTENT_FILE, `${JSON.stringify(snapshot, null, 2)}\n`, 'utf8');

  console.log('公开用户内容备份完成 → backup/');
  console.log(
    `  挂饰 ${snapshot.counts.ornaments} 个（公开 ${snapshot.counts.public_ornaments} / 私密占位 ${snapshot.counts.secret_ornaments}）`,
  );
  console.log(`  拍立得照片 ${snapshot.counts.photos} 张 · 手绘 ${snapshot.counts.drawings} 幅 · 礼物盒 ${snapshot.counts.gifts} 份`);
  console.log(`  图片写入 ${mediaReport.written} 张 · 未变化 ${mediaReport.unchanged} 张`);
  console.log('  文本快照：backup/content.json');
}

main().catch((err) => {
  console.error(err instanceof Error ? err.message : err);
  process.exitCode = 1;
});
