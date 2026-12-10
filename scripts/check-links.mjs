import { mkdir, readFile, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const outputDir = path.resolve(root, process.argv[2] ?? 'audit-output');
const data = JSON.parse(await readFile(path.join(root, 'data/resources.json'), 'utf8'));
const token = process.env.GITHUB_TOKEN;

async function fetchWithTimeout(url, options = {}, timeoutMs = 15000) {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  try {
    return await fetch(url, {
      ...options,
      signal: controller.signal,
      headers: {
        'user-agent': 'fq-book-weekly-audit/1.0',
        accept: '*/*',
        ...(options.headers ?? {}),
      },
    });
  } finally {
    clearTimeout(timer);
  }
}

async function checkUrl(resource) {
  let lastError = '';
  for (let attempt = 1; attempt <= 2; attempt += 1) {
    try {
      const response = await fetchWithTimeout(resource.url, {
        method: 'GET',
        redirect: 'follow',
        headers: { range: 'bytes=0-2047' },
      });
      await response.body?.cancel();
      const finalUrl = response.url || resource.url;
      const normalizeHost = (host) => host.replace(/^www\./, '');
      const originalHost = normalizeHost(new URL(resource.url).hostname);
      const finalHost = normalizeHost(new URL(finalUrl).hostname);
      let result = 'reachable';
      if ([401, 403, 405, 406, 409, 429].includes(response.status)) result = 'unverified';
      else if ([404, 410].includes(response.status)) result = 'not_found_candidate';
      else if (response.status >= 500) result = 'server_error';
      else if (response.status < 200 || response.status >= 300) result = 'unverified';
      return {
        id: resource.id,
        name: resource.name,
        url: resource.url,
        result,
        httpStatus: response.status,
        finalUrl,
        hostChanged: originalHost !== finalHost,
        attempt,
      };
    } catch (error) {
      lastError = `${error.name}: ${error.message}`;
    }
  }
  return {
    id: resource.id,
    name: resource.name,
    url: resource.url,
    result: 'unverified',
    httpStatus: null,
    finalUrl: resource.url,
    hostChanged: false,
    error: lastError,
  };
}

async function checkRepository(resource) {
  if (!resource.repository) return null;
  try {
    const response = await fetchWithTimeout(`https://api.github.com/repos/${resource.repository}`, {
      headers: {
        accept: 'application/vnd.github+json',
        ...(token ? { authorization: `Bearer ${token}` } : {}),
      },
    });
    if (!response.ok) {
      return { id: resource.id, repository: resource.repository, result: response.status === 404 ? 'not_found_candidate' : 'unverified', httpStatus: response.status };
    }
    const repo = await response.json();
    return {
      id: resource.id,
      repository: resource.repository,
      result: repo.archived ? 'archived' : 'ok',
      archived: repo.archived,
      pushedAt: repo.pushed_at,
      stars: repo.stargazers_count,
      license: repo.license?.spdx_id ?? null,
      htmlUrl: repo.html_url,
    };
  } catch (error) {
    return { id: resource.id, repository: resource.repository, result: 'unverified', error: `${error.name}: ${error.message}` };
  }
}

async function mapLimit(items, limit, fn) {
  const results = new Array(items.length);
  let index = 0;
  async function worker() {
    while (index < items.length) {
      const current = index;
      index += 1;
      results[current] = await fn(items[current]);
    }
  }
  await Promise.all(Array.from({ length: Math.min(limit, items.length) }, worker));
  return results;
}

const urlChecks = await mapLimit(data.resources, 8, checkUrl);
const repoChecks = (await mapLimit(data.resources, 8, checkRepository)).filter(Boolean);
const problems = urlChecks.filter((item) => item.result !== 'reachable' || item.hostChanged);
const repoProblems = repoChecks.filter((item) => item.result !== 'ok');
const checkedAt = new Date().toISOString();
const summary = {
  checkedAt,
  resources: data.resources.length,
  reachable: urlChecks.filter((item) => item.result === 'reachable').length,
  unverified: urlChecks.filter((item) => item.result === 'unverified').length,
  notFoundCandidates: urlChecks.filter((item) => item.result === 'not_found_candidate').length,
  serverErrors: urlChecks.filter((item) => item.result === 'server_error').length,
  hostChanged: urlChecks.filter((item) => item.hostChanged).length,
  repositories: repoChecks.length,
  archivedRepositories: repoChecks.filter((item) => item.archived).length,
};

const lines = [
  '# fq-book 每周资源巡检',
  '',
  `- 检查时间：${checkedAt}`,
  `- 资源总数：${summary.resources}`,
  `- 可达：${summary.reachable}`,
  `- 待验证：${summary.unverified}`,
  `- 疑似失效：${summary.notFoundCandidates}`,
  `- 服务端错误：${summary.serverErrors}`,
  `- 跳转域名变化：${summary.hostChanged}`,
  `- GitHub 仓库检查：${summary.repositories}，已归档：${summary.archivedRepositories}`,
  '',
  '> 自动巡检只提供证据，不自动删除资源。403、429、超时和地区限制统一先记为待验证；404/410 也需要跨周期复核。',
  '',
  '## 需要人工复核的链接',
  '',
  ...(problems.length ? problems.map((item) => `- **${item.name}**：${item.result}，HTTP ${item.httpStatus ?? '无响应'}，${item.url}${item.hostChanged ? ` → ${item.finalUrl}` : ''}${item.error ? `（${item.error}）` : ''}`) : ['- 无']),
  '',
  '## 需要人工复核的仓库',
  '',
  ...(repoProblems.length ? repoProblems.map((item) => `- **${item.id}**：${item.repository}，${item.result}${item.httpStatus ? `，HTTP ${item.httpStatus}` : ''}`) : ['- 无']),
  '',
];

await mkdir(outputDir, { recursive: true });
await writeFile(path.join(outputDir, 'link-audit.json'), JSON.stringify({ summary, urlChecks, repoChecks }, null, 2));
await writeFile(path.join(outputDir, 'link-audit.md'), `${lines.join('\n')}\n`);
console.log(JSON.stringify(summary, null, 2));
