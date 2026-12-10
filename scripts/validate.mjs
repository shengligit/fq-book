import { readFile } from 'node:fs/promises';

const data = JSON.parse(await readFile(new URL('../data/resources.json', import.meta.url), 'utf8'));
const errors = [];
const categoryIds = new Set();
const resourceIds = new Set();
const urls = new Set();
const statuses = new Set(['active', 'low_frequency', 'unmaintained_usable', 'confirmed_broken', 'unverified']);
const types = new Set(['open-source', 'source-available', 'mixed', 'service', 'commercial']);
const pricing = new Set(['free', 'free-tier', 'freemium', 'paid']);
const trackingKeys = new Set(['utm_source', 'utm_medium', 'utm_campaign', 'utm_term', 'utm_content', 'fbclid', 'gclid', 'aff', 'affiliate', 'cid', 'ref']);

for (const category of data.categories ?? []) {
  if (!category.id || !category.name || !category.description) errors.push(`分类字段不完整：${JSON.stringify(category)}`);
  if (categoryIds.has(category.id)) errors.push(`分类 ID 重复：${category.id}`);
  categoryIds.add(category.id);
}

for (const resource of data.resources ?? []) {
  const label = resource.id || resource.name || '(unknown)';
  for (const field of ['id', 'name', 'url', 'category', 'subcategory', 'summary', 'tags', 'type', 'pricing', 'status', 'lastVerified', 'source']) {
    if (resource[field] === undefined || resource[field] === '' || (Array.isArray(resource[field]) && resource[field].length === 0)) {
      errors.push(`${label} 缺少字段：${field}`);
    }
  }
  if (resourceIds.has(resource.id)) errors.push(`资源 ID 重复：${resource.id}`);
  resourceIds.add(resource.id);
  if (urls.has(resource.url)) errors.push(`资源 URL 重复：${resource.url}`);
  urls.add(resource.url);
  if (!categoryIds.has(resource.category)) errors.push(`${label} 分类不存在：${resource.category}`);
  if (!statuses.has(resource.status)) errors.push(`${label} 状态非法：${resource.status}`);
  if (!types.has(resource.type)) errors.push(`${label} 类型非法：${resource.type}`);
  if (!pricing.has(resource.pricing)) errors.push(`${label} 价格类型非法：${resource.pricing}`);
  if (!/^\d{4}-\d{2}-\d{2}$/.test(resource.lastVerified ?? '')) errors.push(`${label} 核验日期格式错误`);
  if ((resource.summary ?? '').length > 90) errors.push(`${label} 简介过长`);
  if (resource.repository && !/^[^/\s]+\/[^/\s]+$/.test(resource.repository)) errors.push(`${label} GitHub 仓库格式错误`);
  try {
    const url = new URL(resource.url);
    if (url.protocol !== 'https:') errors.push(`${label} 必须使用 HTTPS：${resource.url}`);
    for (const key of url.searchParams.keys()) {
      if (trackingKeys.has(key.toLowerCase())) errors.push(`${label} 含跟踪或渠道参数：${key}`);
    }
  } catch {
    errors.push(`${label} URL 无效：${resource.url}`);
  }
}

if (errors.length) {
  console.error(errors.join('\n'));
  process.exit(1);
}

console.log(`数据校验通过：${data.categories.length} 个分类，${data.resources.length} 个资源。`);
