import { mkdir, readFile, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const outputDir = path.resolve(root, process.argv[2] ?? 'audit-output');
const upstream = JSON.parse(await readFile(path.join(root, 'data/upstream.json'), 'utf8'));
const token = process.env.GITHUB_TOKEN;
const headers = {
  accept: 'application/vnd.github+json',
  'user-agent': 'fq-book-upstream-watch/1.0',
  ...(token ? { authorization: `Bearer ${token}` } : {}),
};

async function github(pathname) {
  const response = await fetch(`https://api.github.com${pathname}`, { headers });
  if (!response.ok) throw new Error(`GitHub API ${response.status}: ${pathname}`);
  return response.json();
}

const latest = await github(`/repos/${upstream.repository}/commits/${upstream.branch}`);
const latestSha = latest.sha;
let compare = null;
if (latestSha !== upstream.baselineSha) {
  compare = await github(`/repos/${upstream.repository}/compare/${upstream.baselineSha}...${latestSha}`);
}

const result = {
  checkedAt: new Date().toISOString(),
  repository: upstream.repository,
  branch: upstream.branch,
  baselineSha: upstream.baselineSha,
  latestSha,
  hasChanges: latestSha !== upstream.baselineSha,
  aheadBy: compare?.ahead_by ?? 0,
  commits: (compare?.commits ?? []).map((commit) => ({
    sha: commit.sha,
    message: commit.commit.message.split('\n')[0],
    date: commit.commit.author?.date,
    url: commit.html_url,
  })),
  files: (compare?.files ?? []).map((file) => ({
    filename: file.filename,
    status: file.status,
    additions: file.additions,
    deletions: file.deletions,
  })),
};

const lines = [
  '# fq-book 上游差异检查',
  '',
  `- 上游：${result.repository}（${result.branch}）`,
  `- 基准提交：\`${result.baselineSha}\``,
  `- 最新提交：\`${result.latestSha}\``,
  `- 是否有新提交：${result.hasChanges ? '是' : '否'}`,
  `- 新增提交数：${result.aheadBy}`,
  '',
  '> 只生成差异报告，不自动合并上游，也不覆盖本仓库。吸收内容前需人工审查价值、许可证与安全性。',
  '',
  '## 新提交',
  '',
  ...(result.commits.length ? result.commits.map((commit) => `- [\`${commit.sha.slice(0, 7)}\`](${commit.url}) ${commit.message}`) : ['- 无']),
  '',
  '## 变更文件',
  '',
  ...(result.files.length ? result.files.map((file) => `- ${file.status}：\`${file.filename}\`（+${file.additions} / -${file.deletions}）`) : ['- 无']),
  '',
];

await mkdir(outputDir, { recursive: true });
await writeFile(path.join(outputDir, 'upstream-diff.json'), JSON.stringify(result, null, 2));
await writeFile(path.join(outputDir, 'upstream-diff.md'), `${lines.join('\n')}\n`);
console.log(JSON.stringify(result, null, 2));
