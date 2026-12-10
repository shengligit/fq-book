import { cp, mkdir, readFile, rm, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const dist = path.join(root, 'dist');
const siteUrl = 'https://shengligit.github.io/fq-book/';
const data = JSON.parse(await readFile(path.join(root, 'data/resources.json'), 'utf8'));
const categoryById = new Map(data.categories.map((category) => [category.id, category]));

const guides = [
  { slug: 'network-principles', title: '网络封锁与代理原理', description: '从 DNS、IP、SNI、RST 到代理与 VPN，建立可排障的判断框架。', file: 'content/guides/network-principles.md' },
  { slug: 'dns-privacy', title: 'DNS 与隐私边界', description: '加密 DNS 能解决什么、不能解决什么，以及如何避免误判。', file: 'content/guides/dns-privacy.md' },
  { slug: 'maintenance', title: '资源维护规则', description: '状态分级、巡检证据、上游吸收与删除原则。', file: 'content/guides/maintenance.md' },
];

const escapeHtml = (value = '') => String(value)
  .replaceAll('&', '&amp;')
  .replaceAll('<', '&lt;')
  .replaceAll('>', '&gt;')
  .replaceAll('"', '&quot;')
  .replaceAll("'", '&#39;');

const statusLabels = {
  active: '正常维护',
  low_frequency: '低频维护',
  unmaintained_usable: '停止维护但可用',
  confirmed_broken: '确认失效',
  unverified: '待验证',
};
const typeLabels = {
  'open-source': '开源',
  'source-available': '源码可见',
  mixed: '混合',
  service: '在线服务',
  commercial: '商业软件',
};
const pricingLabels = {
  free: '免费',
  'free-tier': '有免费层',
  freemium: '免费增值',
  paid: '付费',
};

function layout({ title, description, body, depth = 0, pageClass = '' }) {
  const prefix = '../'.repeat(depth);
  return `<!doctype html>
<html lang="zh-CN">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <title>${escapeHtml(title)} · fq-book 精选资源库</title>
  <meta name="description" content="${escapeHtml(description)}">
  <meta name="color-scheme" content="light dark">
  <link rel="icon" href="${prefix}assets/favicon.svg" type="image/svg+xml">
  <link rel="stylesheet" href="${prefix}assets/styles.css">
</head>
<body class="${pageClass}">
  <header class="site-header">
    <a class="brand" href="${prefix}index.html" aria-label="fq-book 首页"><span class="brand-mark">fq</span><span>fq-book</span></a>
    <nav aria-label="主导航">
      <a href="${prefix}index.html#resources">资源</a>
      <a href="${prefix}guides/network-principles/index.html">原理</a>
      <a href="${prefix}guides/maintenance/index.html">维护</a>
      <a href="https://github.com/shengligit/fq-book" rel="noreferrer">GitHub</a>
    </nav>
  </header>
  <main>${body}</main>
  <footer>
    <p>原项目：<a href="https://github.com/hoochanlon/fq-book" rel="noreferrer">hoochanlon/fq-book</a>。本仓库为去粗取精后的结构化重构，原始版本保存在备份分支。</p>
    <p>资源状态最后核验：${escapeHtml(data.updatedAt)}。免费额度与服务条款可能变化，请以官方页面为准。</p>
  </footer>
  <script src="${prefix}assets/app.js" defer></script>
</body>
</html>`;
}

function resourceCard(resource) {
  const category = categoryById.get(resource.category);
  const searchText = [resource.name, resource.summary, resource.subcategory, category.name, ...resource.tags].join(' ').toLowerCase();
  const repoLink = resource.repository
    ? `<a class="repo-link" href="https://github.com/${escapeHtml(resource.repository)}" rel="noreferrer">仓库</a>`
    : '';
  return `<article class="card" data-resource data-category="${escapeHtml(resource.category)}" data-type="${escapeHtml(resource.type)}" data-pricing="${escapeHtml(resource.pricing)}" data-status="${escapeHtml(resource.status)}" data-search="${escapeHtml(searchText)}">
    <div class="card-top"><span class="subcategory">${escapeHtml(resource.subcategory)}</span><span class="status status-${escapeHtml(resource.status)}">${escapeHtml(statusLabels[resource.status])}</span></div>
    <h3><a href="${escapeHtml(resource.url)}" rel="noreferrer">${escapeHtml(resource.name)}</a></h3>
    <p>${escapeHtml(resource.summary)}</p>
    <div class="tags">${resource.tags.map((tag) => `<span>${escapeHtml(tag)}</span>`).join('')}</div>
    <div class="card-meta"><span>${escapeHtml(typeLabels[resource.type])}</span><span>${escapeHtml(pricingLabels[resource.pricing])}</span><span>核验 ${escapeHtml(resource.lastVerified)}</span>${resource.reviewRequired ? '<span class="review">需定期复核</span>' : ''}${repoLink}</div>
  </article>`;
}

function categorySection(category) {
  const resources = data.resources.filter((resource) => resource.category === category.id);
  return `<section class="category-section" id="category-${category.id}" data-category-section="${category.id}">
    <div class="section-heading"><div><p class="eyebrow">${escapeHtml(category.icon)} ${resources.length} 个资源</p><h2>${escapeHtml(category.name)}</h2><p>${escapeHtml(category.description)}</p></div><a href="category/${category.id}/index.html">查看分类</a></div>
    <div class="grid">${resources.map(resourceCard).join('')}</div>
  </section>`;
}

function homePage() {
  const reviewCount = data.resources.filter((resource) => resource.reviewRequired).length;
  const body = `
  <section class="hero">
    <p class="eyebrow">去粗取精 · 结构化维护 · 每周巡检</p>
    <h1>连接互联网，也连接可靠工具。</h1>
    <p class="hero-copy">从旧版《这本书能让你连接互联网》中保留耐久原理，清理过期教程与推广链接，补充仍在维护的现代资源。</p>
    <div class="stats" aria-label="资源库统计">
      <div><strong>${data.resources.length}</strong><span>精选资源</span></div>
      <div><strong>${data.categories.length}</strong><span>一级分类</span></div>
      <div><strong>${reviewCount}</strong><span>需定期复核</span></div>
      <div><strong>${escapeHtml(data.updatedAt)}</strong><span>最近核验</span></div>
    </div>
  </section>
  <section class="toolbar" id="resources" aria-label="搜索与筛选">
    <label class="search-box"><span>搜索资源</span><input id="search" type="search" placeholder="例如 Mihomo、DNS、本地模型" autocomplete="off"></label>
    <label><span>分类</span><select id="category-filter"><option value="">全部分类</option>${data.categories.map((c) => `<option value="${c.id}">${escapeHtml(c.name)}</option>`).join('')}</select></label>
    <label><span>类型</span><select id="type-filter"><option value="">全部类型</option>${Object.entries(typeLabels).map(([value, label]) => `<option value="${value}">${label}</option>`).join('')}</select></label>
    <label><span>价格</span><select id="pricing-filter"><option value="">全部价格</option>${Object.entries(pricingLabels).map(([value, label]) => `<option value="${value}">${label}</option>`).join('')}</select></label>
    <button id="clear-filters" type="button">清除</button>
    <p id="result-count" role="status">显示全部 ${data.resources.length} 个资源</p>
  </section>
  <nav class="category-nav" aria-label="分类导航">${data.categories.map((c) => `<a href="#category-${c.id}">${escapeHtml(c.icon)} ${escapeHtml(c.name)}</a>`).join('')}</nav>
  ${data.categories.map(categorySection).join('')}
  <section class="guide-panel">
    <p class="eyebrow">先理解，再选择</p><h2>原理与维护</h2>
    <div class="guide-grid">${guides.map((guide) => `<a class="guide-card" href="guides/${guide.slug}/index.html"><strong>${escapeHtml(guide.title)}</strong><span>${escapeHtml(guide.description)}</span></a>`).join('')}</div>
  </section>`;
  return layout({ title: '精选资源库', description: '网络代理、DNS、OpenWrt、云服务、开源软件、AI、隐私安全与影音工具精选资源库。', body, pageClass: 'home' });
}

function categoryPage(category) {
  const resources = data.resources.filter((resource) => resource.category === category.id);
  const body = `<section class="page-hero"><p class="eyebrow">${escapeHtml(category.icon)} ${resources.length} 个资源</p><h1>${escapeHtml(category.name)}</h1><p>${escapeHtml(category.description)}</p><p><a href="../../index.html#category-${category.id}">返回全部资源</a></p></section><section class="grid">${resources.map(resourceCard).join('')}</section>`;
  return layout({ title: category.name, description: category.description, body, depth: 2 });
}

function inlineMarkdown(text) {
  return escapeHtml(text)
    .replace(/\[([^\]]+)\]\((https?:\/\/[^)]+)\)/g, '<a href="$2" rel="noreferrer">$1</a>')
    .replace(/\*\*([^*]+)\*\*/g, '<strong>$1</strong>')
    .replace(/`([^`]+)`/g, '<code>$1</code>');
}

function markdownToHtml(markdown) {
  const lines = markdown.split(/\r?\n/);
  const html = [];
  let inList = false;
  let inCode = false;
  const closeList = () => { if (inList) { html.push('</ul>'); inList = false; } };
  for (const line of lines) {
    if (line.startsWith('```')) {
      closeList();
      html.push(inCode ? '</code></pre>' : '<pre><code>');
      inCode = !inCode;
      continue;
    }
    if (inCode) { html.push(escapeHtml(line)); continue; }
    if (!line.trim()) { closeList(); continue; }
    const heading = line.match(/^(#{1,3})\s+(.+)$/);
    if (heading) {
      closeList();
      const level = heading[1].length;
      html.push(`<h${level}>${inlineMarkdown(heading[2])}</h${level}>`);
      continue;
    }
    if (line.startsWith('- ')) {
      if (!inList) { html.push('<ul>'); inList = true; }
      html.push(`<li>${inlineMarkdown(line.slice(2))}</li>`);
      continue;
    }
    closeList();
    html.push(`<p>${inlineMarkdown(line)}</p>`);
  }
  closeList();
  if (inCode) html.push('</code></pre>');
  return html.join('\n');
}

async function guidePage(guide) {
  const markdown = await readFile(path.join(root, guide.file), 'utf8');
  const body = `<article class="prose">${markdownToHtml(markdown)}<hr><p><a href="../../index.html">返回资源库</a></p></article>`;
  return layout({ title: guide.title, description: guide.description, body, depth: 2 });
}

await rm(dist, { recursive: true, force: true });
await mkdir(dist, { recursive: true });
await cp(path.join(root, 'site/assets'), path.join(dist, 'assets'), { recursive: true });
await writeFile(path.join(dist, 'index.html'), homePage());

for (const category of data.categories) {
  const dir = path.join(dist, 'category', category.id);
  await mkdir(dir, { recursive: true });
  await writeFile(path.join(dir, 'index.html'), categoryPage(category));
}
for (const guide of guides) {
  const dir = path.join(dist, 'guides', guide.slug);
  await mkdir(dir, { recursive: true });
  await writeFile(path.join(dir, 'index.html'), await guidePage(guide));
}

const urls = ['', ...data.categories.map((c) => `category/${c.id}/`), ...guides.map((g) => `guides/${g.slug}/`)];
await writeFile(path.join(dist, 'sitemap.xml'), `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">${urls.map((url) => `<url><loc>${siteUrl}${url}</loc></url>`).join('')}</urlset>\n`);
await writeFile(path.join(dist, 'robots.txt'), `User-agent: *\nAllow: /\nSitemap: ${siteUrl}sitemap.xml\n`);
await writeFile(path.join(dist, 'search-index.json'), JSON.stringify(data.resources, null, 2));
await writeFile(path.join(dist, '404.html'), layout({
  title: '页面不存在',
  description: '请求的页面不存在。',
  body: '<section class="page-hero"><p class="eyebrow">404</p><h1>页面不存在</h1><p>链接可能已经迁移到新的资源库结构。</p><p><a href="index.html">返回首页</a></p></section>',
}));

console.log(`构建完成：${data.resources.length} 个资源，${data.categories.length} 个分类，${guides.length} 篇指南。`);
