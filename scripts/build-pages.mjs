import { createHash } from 'node:crypto';
import fs from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { catalogIndex, catalogNames, publishedSite, readCatalog } from './catalog-source.mjs';

const ROOT_DIR = path.resolve(fileURLToPath(new URL('..', import.meta.url)));
const SRC_DIR = path.join(ROOT_DIR, 'src');
const DIST_DIR = path.join(ROOT_DIR, 'dist');
const CUSTOM_POSES_DIR = process.env.POSEWEAR_CUSTOM_POSES
  ? path.resolve(process.env.POSEWEAR_CUSTOM_POSES)
  : path.join(ROOT_DIR, 'custom-poses');

const CLIENT_FILES = [
  'theme.js',
  'style.css',
  'i18n.js',
  'catalog.js',
  'references.js',
  'palette.js',
  'app.js',
  'sketch.js',
  'command-palette.js',
  'compare.js',
  'zip.js',
  'extras.js',
  'image-providers.js',
  'board-export.js',
  'recipes.js',
  'canvas.js',
  'studio-styles.svg',
  'studio.js',
  'history.js',
];

const STATIC_FILES = [
  'favicon.svg',
  'apple-touch-icon.png',
  'icon-192.png',
  'icon-512.png',
  'icon-maskable-512.png',
  'logo-mono.svg',
  'manifest.webmanifest',
  'og.png',
];

const STAT_NAMES = {
  poses: 'pose',
  depths: 'depth',
  costumes: 'cos',
  anime: 'ani',
  portraits: 'por',
  expressions: 'exp',
  hair: 'hair',
  dynasties: 'dyn',
  scenes: 'scene',
  lights: 'light',
  props: 'prop',
  furniture: 'furn',
};

const FOOTER_INDEX_TABS = [
  ['pose', '姿势'],
  ['depth', '深度姿势'],
  ['costume', '服装'],
  ['anime', '动画服装'],
  ['portrait', '人像'],
  ['expr', '表情'],
  ['hair', '发型'],
  ['dyn', '历代服饰'],
  ['scene', '场景'],
  ['light', '光影'],
  ['prop', '道具'],
  ['furn', '家具'],
];

const IMMUTABLE_PATHS = ['/assets/*', '/p/*', '/c/*', '/a/*', '/r/*', '/e/*', '/y/*', '/s/*', '/l/*', '/t/*', '/f/*', '/o/*'];

const DARK_TOKENS = 'color-scheme:dark;--paper:#111;--ink:#eee;--muted:#aaa;--surface:#1d1d1d;--surface-hover:#292929;--edge:#333';
const BASE_CSS =
  ':root{color-scheme:light;--paper:#fff;--ink:#111;--muted:#606060;--surface:#f5f5f5;--surface-hover:#ececec;--edge:#ededed}' +
  `:root[data-theme="dark"]{${DARK_TOKENS}}` +
  `@media(prefers-color-scheme:dark){:root:not([data-theme]){${DARK_TOKENS}}}` +
  'body{margin:0;font:15px/1.7 -apple-system,BlinkMacSystemFont,"PingFang SC","Microsoft YaHei",sans-serif;color:var(--ink);background:var(--paper)}a{color:inherit}\n' +
  'header{display:flex;align-items:center;gap:10px;padding:14px 20px;border-bottom:1px solid var(--edge)}header a{text-decoration:none;font-weight:700;display:flex;align-items:center;gap:8px}\n' +
  '.mk{width:26px;height:26px;color:var(--ink);display:grid;place-items:center}.mk svg{width:26px;height:26px}\n' +
  'main{max-width:1040px;margin:0 auto;padding:24px 20px;display:grid;grid-template-columns:minmax(0,1fr) minmax(0,1fr);gap:32px}\n' +
  '@media(max-width:760px){main{grid-template-columns:1fr}}\n' +
  '.im img{width:100%;height:auto;border-radius:16px;background:var(--surface);display:block}\n' +
  'h1{font-size:24px;margin:0 0 6px}.mu{color:var(--muted);font-size:13px}.bc{font-size:13px;color:var(--muted);margin-bottom:12px}\n' +
  '.box{background:var(--surface);border-radius:14px;padding:14px 16px;margin:14px 0}.box small{color:var(--muted)}\n' +
  '.go{display:inline-block;background:#d81b3a;color:white;border-radius:999px;padding:10px 22px;text-decoration:none;font-weight:600;margin:6px 8px 6px 0}\n' +
  '.rel{grid-column:1/-1}.rel ul{list-style:none;padding:0;display:grid;grid-template-columns:repeat(auto-fill,minmax(120px,1fr));gap:12px}.rel img{width:100%;height:auto;border-radius:10px;background:var(--surface);display:block}.rel a{text-decoration:none;font-size:13px}\n' +
  'footer{text-align:center;color:var(--muted);font-size:12px;padding:30px 20px;border-top:1px solid var(--edge)}\n' +
  'h1{overflow-wrap:anywhere}\n' +
  '.go.secondary{background:var(--ink);color:var(--paper)}';

const LOGO =
  '<span class="mk" aria-hidden="true"><svg viewBox="0 0 64 64" fill="currentColor">' +
  '<path d="M32 9a7 7 0 1 0 14 0 7 7 0 1 0-14 0Z"/>' +
  '<path d="M6 14Q23 24 56 14L59 20Q45 28 37 29L35 34L52 32L47 42L30 44L22 60H8L23 30Q10 28 3 20Z"/>' +
  '</svg></span>';

function hash10(data) {
  return createHash('sha256').update(data).digest('hex').slice(0, 10);
}

async function withRetry(fn, attempts = 3) {
  let lastErr;
  for (let i = 1; i <= attempts; i++) {
    try {
      return await fn();
    } catch (err) {
      lastErr = err;
      if (i < attempts) await new Promise(r => setTimeout(r, 500 * i));
    }
  }
  throw lastErr;
}

async function hasFile(filePath) {
  try {
    return (await fs.stat(filePath)).isFile();
  } catch {
    return false;
  }
}

async function loadCustomPoses() {
  let raw;
  try {
    raw = await fs.readFile(path.join(CUSTOM_POSES_DIR, 'data.json'), 'utf8');
  } catch (e) {
    if (e.code === 'ENOENT') return { items: [], copies: [] };
    throw e;
  }
  const entries = JSON.parse(raw);
  if (!Array.isArray(entries)) return { items: [], copies: [] };

  const ready = [];
  const copies = [];
  for (const pose of entries) {
    const angles = [];
    for (const ang of pose.angles || []) {
      const tSrc = path.join(CUSTOM_POSES_DIR, 't', path.basename(ang.t));
      const iSrc = path.join(CUSTOM_POSES_DIR, 'i', path.basename(ang.i));
      const oSrc = path.join(CUSTOM_POSES_DIR, 'o', path.basename(ang.o));
      if (await hasFile(tSrc) && await hasFile(iSrc) && await hasFile(oSrc)) {
        copies.push({ src: tSrc, dest: ang.t });
        copies.push({ src: iSrc, dest: ang.i });
        copies.push({ src: oSrc, dest: ang.o });
        angles.push({ ...ang, t: '/' + ang.t, o: '/' + ang.o });
      }
    }
    if (angles.length) ready.push({ ...pose, angles });
  }
  return { items: ready, copies };
}

function collectOrigins(node, out) {
  if (Array.isArray(node)) {
    for (const item of node) collectOrigins(item, out);
    return;
  }
  if (node && typeof node === 'object') {
    for (const [k, v] of Object.entries(node)) {
      if ((k === 't' || k === 'm' || k === 'i' || k === 'o') && typeof v === 'string' && v.includes('://')) {
        try {
          const u = new URL(v);
          out.add(u.origin);
        } catch {
          // ignore invalid URLs
        }
      } else {
        collectOrigins(v, out);
      }
    }
  }
}

function buildCsp(inlineHashes, imgOrigins, waToken) {
  const scriptSrc = ["'self'", ...inlineHashes, ...(waToken ? ['https://static.cloudflareinsights.com'] : [])].join(' ');
  const imgSrc = imgOrigins.join(' ');
  return (
    `default-src 'self'; script-src ${scriptSrc}; style-src 'self' 'unsafe-inline'; ` +
    `img-src ${imgSrc}; font-src 'self' data:; ` +
    "connect-src 'self' data: blob: https: http://localhost:* http://127.0.0.1:*; " +
    "worker-src 'self'; manifest-src 'self'; media-src 'self' blob:; " +
    "object-src 'none'; base-uri 'self'; form-action 'self'; frame-ancestors 'none'; " +
    'upgrade-insecure-requests'
  );
}

async function main() {
  const catalogSourceUrl = process.env.POSEWEAR_CATALOG_URL || publishedSite;
  const site = (process.env.POSEWEAR_SITE || 'https://posefit.pages.dev').replace(/\/+$/, '');
  const waToken = (process.env.POSEWEAR_WA_TOKEN || '').trim();

  console.log(`Discovering catalogs from ${catalogSourceUrl} ...`);
  const index = await withRetry(() => catalogIndex(catalogSourceUrl));
  const rawAssetHost = (process.env.POSEWEAR_ASSET_HOST || index.assetHost || '').replace(/\/+$/, '');
  const assetHostSlash = rawAssetHost ? rawAssetHost + '/' : '';

  const custom = await loadCustomPoses();
  const catalogs = new Map();
  const counts = {};
  const externalOrigins = new Set();

  for (let i = 0; i < catalogNames.length; i += 4) {
    await Promise.all(catalogNames.slice(i, i + 4).map(async name => {
      const { text, items } = await withRetry(() => readCatalog(index, name));
      let finalItems = items;
      let finalText = text;
      if (name === 'poses' && custom.items.length) {
        const customIds = new Set(custom.items.map(p => p.id));
        finalItems = [...custom.items, ...items.filter(item => !customIds.has(item.id))];
        finalText = JSON.stringify(finalItems);
      }
      if (!finalItems.length) throw new Error(`Empty catalog: ${name}`);
      collectOrigins(finalItems, externalOrigins);
      const visible = finalItems.filter(item => !item.a).length;
      const key = STAT_NAMES[name];
      if (key) counts[key] = [visible, finalItems.length];
      catalogs.set(`${name}.json`, finalText);
    }));
  }

  await fs.rm(DIST_DIR, { recursive: true, force: true });
  const assetsDir = path.join(DIST_DIR, 'assets');
  await fs.mkdir(assetsDir, { recursive: true });

  const assets = {};
  async function putAsset(filename, data) {
    const buf = typeof data === 'string' ? Buffer.from(data, 'utf8') : data;
    const dot = filename.lastIndexOf('.');
    const base = filename.slice(0, dot);
    const ext = filename.slice(dot + 1);
    const rel = `assets/${base}.${hash10(buf)}.${ext}`;
    await fs.writeFile(path.join(DIST_DIR, rel), buf);
    assets[filename] = rel;
    return rel;
  }

  // 1. Copy static root assets & ready custom-poses images
  for (const name of STATIC_FILES) {
    const srcPath = path.join(SRC_DIR, name);
    if (await hasFile(srcPath)) {
      await fs.copyFile(srcPath, path.join(DIST_DIR, name));
    }
  }
  for (const copy of custom.copies) {
    const destPath = path.join(DIST_DIR, copy.dest);
    await fs.mkdir(path.dirname(destPath), { recursive: true });
    await fs.copyFile(copy.src, destPath);
  }

  // 2. Write fingerprinted catalog manifests
  for (const name of catalogNames) {
    const filename = `${name}.json`;
    await putAsset(filename, catalogs.get(filename));
  }

  // 3. Write fingerprinted client files (rewrite AH & catalog paths inside app.js)
  for (const filename of CLIENT_FILES) {
    if (filename === 'app.js') continue;
    const buf = await fs.readFile(path.join(SRC_DIR, filename));
    await putAsset(filename, buf);
  }

  let appJs = await fs.readFile(path.join(SRC_DIR, 'app.js'), 'utf8');
  if (assetHostSlash) {
    appJs = appJs.replace("const AH='';", `const AH='${assetHostSlash}';`);
  }
  for (const [filename, rel] of Object.entries(assets)) {
    if (filename.endsWith('.json')) {
      appJs = appJs.replaceAll(`'${filename}'`, `'/${rel}'`);
    }
  }
  await putAsset('app.js', appJs);

  // 4. Assemble index.html
  let idx = await fs.readFile(path.join(SRC_DIR, 'index.html'), 'utf8');
  for (const filename of CLIENT_FILES) {
    idx = idx.replaceAll(`"${filename}"`, `"/${assets[filename]}"`);
  }
  idx = idx.replace('href="poses.json"', `href="/${assets['poses.json']}"`);
  idx = idx.replaceAll('https://posewear.pages.dev/', `${site}/`);
  idx = idx.replaceAll('https://posewear.pages.dev/og.png', `${site}/og.png`);
  idx = idx.replace(/<b data-stat="(\w+)"[^>]*>[^<]*<\/b>/g, (match, key) => {
    if (!counts[key]) return match;
    const [visible, total] = counts[key];
    return `<b data-stat="${key}" data-n="${visible}" data-na="${total}">${visible.toLocaleString('en-US')}</b>`;
  });
  const footerLinks = FOOTER_INDEX_TABS
    .map(([tab, label]) => `<a href="/#${tab}">${label}</a>`)
    .join('');
  idx = idx.replace(
    '<!-- category-index -->',
    `<details class="footer-index"><summary>分类索引</summary><nav class="fidx">${footerLinks}</nav></details>`
  );
  if (waToken) {
    idx = idx.replace(
      '</body>',
      `<script defer src="https://static.cloudflareinsights.com/beacon.min.js" data-cf-beacon='${JSON.stringify({ token: waToken })}'></script></body>`
    );
  }
  await fs.writeFile(path.join(DIST_DIR, 'index.html'), idx, 'utf8');

  // 5. Assemble sw.js
  let sw = await fs.readFile(path.join(SRC_DIR, 'sw.js'), 'utf8');
  const swVersion = 'posewear-' + hash10(sw + idx + Object.values(assets).join(''));
  sw = sw.replace("'posewear-development'", `'${swVersion}'`);
  const precache = ['/', '/favicon.svg', ...CLIENT_FILES.map(f => '/' + assets[f]), '/' + assets['poses.json'], '/' + assets['depths.json']];
  sw = sw.replace(/const PRECACHE = .*?;/, 'const PRECACHE = ' + JSON.stringify(precache) + ';');
  await fs.writeFile(path.join(DIST_DIR, 'sw.js'), sw, 'utf8');

  // 6. Emit 404.html & robots.txt
  const themeHead = `<meta name="theme-color" content="#ffffff"><script src="/${assets['theme.js']}"></script>`;
  const notFoundHtml =
    '<!doctype html><html lang="zh-CN"><head><meta charset="utf-8">' +
    '<meta name="viewport" content="width=device-width,initial-scale=1">' +
    '<title>页面不存在 | posefit</title><meta name="robots" content="noindex">' +
    `<link rel="icon" href="/favicon.svg" type="image/svg+xml">${themeHead}<style>${BASE_CSS}\n` +
    '.nf{max-width:480px;margin:12vh auto;text-align:center;padding:0 20px}' +
    '.nf b{font-size:64px;color:#d81b3a;display:block;line-height:1}</style></head><body>' +
    `<header><a href="/">${LOGO}posefit</a></header>` +
    '<div class="nf"><b>404</b><h1>这个页面不存在</h1>' +
    '<p class="mu">链接可能写错了，或者内容已经调整。</p>' +
    '<a class="go" href="/">回到首页</a><a class="go secondary" href="/#costume">看看服装库</a></div></body></html>';
  await fs.writeFile(path.join(DIST_DIR, '404.html'), notFoundHtml, 'utf8');
  await fs.writeFile(path.join(DIST_DIR, 'robots.txt'), `User-agent: *\nAllow: /\n`, 'utf8');

  // 7. Compute inline script hashes & write _headers
  const inlineHashes = [];
  for (const m of idx.matchAll(/<script>([\s\S]*?)<\/script>/g)) {
    const digest = createHash('sha256').update(m[1], 'utf8').digest('base64');
    inlineHashes.push(`'sha256-${digest}'`);
  }
  if (rawAssetHost) externalOrigins.add(rawAssetHost);
  const imgOrigins = ["'self'", 'data:', 'blob:', ...[...externalOrigins].sort()];
  const csp = buildCsp(inlineHashes, imgOrigins, waToken);
  const immBlock = IMMUTABLE_PATHS
    .map(p => `${p}\n  Cache-Control: public, max-age=31536000, immutable\n`)
    .join('');
  const headers =
    `/*\n` +
    `  Content-Security-Policy: ${csp}\n` +
    `  X-Content-Type-Options: nosniff\n` +
    `  Referrer-Policy: strict-origin-when-cross-origin\n` +
    `  X-Frame-Options: DENY\n` +
    `  Strict-Transport-Security: max-age=31536000; includeSubDomains\n` +
    `  Permissions-Policy: camera=(), microphone=(), geolocation=(), payment=(), usb=(), interest-cohort=()\n` +
    `  Cross-Origin-Opener-Policy: same-origin\n` +
    immBlock +
    '/icon-*\n  Cache-Control: public, max-age=86400\n' +
    '/og.png\n  Cache-Control: public, max-age=86400\n' +
    '/sw.js\n  Cache-Control: no-cache\n' +
    '/\n  Cache-Control: public, max-age=0, must-revalidate\n' +
    '/index.html\n  Cache-Control: public, max-age=0, must-revalidate\n';
  await fs.writeFile(path.join(DIST_DIR, '_headers'), headers, 'utf8');

  console.log(`Built dist/ cleanly (${Object.keys(assets).length} fingerprinted assets, AH=${rawAssetHost || '(none)'}).`);
}

main().catch(err => {
  console.error(err);
  process.exit(1);
});
