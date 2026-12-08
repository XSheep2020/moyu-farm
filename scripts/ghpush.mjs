/* 临时脚本：github.com:443 被阻断时，用 Git Data API（api.github.com）逐提交重建历史 */
import { execFileSync } from 'node:child_process'

const GH = 'C:/Program Files/GitHub CLI/gh.exe'
const REPO = 'XSheep2020/moyu-farm'

function gh(args, input) {
  const out = execFileSync(GH, args, {
    input,
    encoding: 'utf8',
    maxBuffer: 1024 * 1024 * 64,
  })
  return out ? JSON.parse(out) : null
}

// 空仓库调不了 Git Data API：先用 contents API 种一个种子提交
try {
  gh(
    ['api', `repos/${REPO}/git/blobs`, '-X', 'POST', '--input', '-'],
    JSON.stringify({ content: Buffer.from('seed').toString('base64'), encoding: 'base64' }),
  )
} catch {
  gh(
    ['api', `repos/${REPO}/contents/README.md`, '-X', 'PUT', '--input', '-'],
    JSON.stringify({ message: 'seed', content: Buffer.from('# moyu-farm\n').toString('base64') }),
  )
  console.log('seeded')
}

let remoteParent = null
try {
  remoteParent = execFileSync('git', ['rev-parse', 'refs/remotes/origin/main'], {
    encoding: 'utf8',
  }).trim()
} catch {
  /* 首推 */
}

let commits
try {
  commits = execFileSync('git', ['rev-list', '--reverse', 'origin/main..HEAD'], { encoding: 'utf8' })
    .split('\n')
    .filter(Boolean)
} catch {
  commits = execFileSync('git', ['rev-list', '--reverse', 'HEAD'], { encoding: 'utf8' })
    .split('\n')
    .filter(Boolean)
}
if (commits.length === 0) {
  console.log('nothing to push')
  process.exit(0)
}
const have = new Set()

let lastSha = remoteParent
for (const c of commits) {
  // 上传该提交树里远端还没有的 blob
  const ls = execFileSync('git', ['ls-tree', '-r', c], { encoding: 'utf8' })
    .split('\n')
    .filter(Boolean)
  const entries = []
  for (const line of ls) {
    const [meta, path] = line.split('\t')
    const [mode, , sha] = meta.split(' ')
    if (!have.has(sha)) {
      const raw = execFileSync('git', ['cat-file', 'blob', sha])
      gh(
        ['api', `repos/${REPO}/git/blobs`, '-X', 'POST', '--input', '-'],
        JSON.stringify({ content: raw.toString('base64'), encoding: 'base64' }),
      )
      have.add(sha)
      process.stdout.write(`blob ${path}\n`)
    }
    entries.push({ path, mode, type: 'blob', sha })
  }
  const tree = gh(
    ['api', `repos/${REPO}/git/trees`, '-X', 'POST', '--input', '-'],
    JSON.stringify({ tree: entries }),
  )
  const fmt = '%an%n%ae%n%aI%n%cn%n%ce%n%cI%n%B'
  const [an, ae, ai, cn, ce, ci, ...msgParts] = execFileSync('git', ['log', '-1', `--format=${fmt}`, c], {
    encoding: 'utf8',
  }).split('\n')
  const commit = gh(
    ['api', `repos/${REPO}/git/commits`, '-X', 'POST', '--input', '-'],
    JSON.stringify({
      message: msgParts.join('\n'),
      tree: tree.sha,
      parents: lastSha ? [lastSha] : [],
      author: { name: an, email: ae, date: ai },
      committer: { name: cn, email: ce, date: ci },
    }),
  )
  if (commit.sha !== c) console.log(`WARN sha mismatch at ${c}: api=${commit.sha}`)
  else console.log(`commit ${c.slice(0, 7)} ok`)
  lastSha = commit.sha
}

try {
  gh(
    ['api', `repos/${REPO}/git/refs`, '-X', 'POST', '--input', '-'],
    JSON.stringify({ ref: 'refs/heads/main', sha: lastSha }),
  )
  console.log('ref created')
} catch {
  gh(
    ['api', `repos/${REPO}/git/refs/heads/main`, '-X', 'PATCH', '--input', '-'],
    JSON.stringify({ sha: lastSha, force: true }),
  )
  console.log('ref updated (force)')
}

try {
  execFileSync('git', ['update-ref', 'refs/remotes/origin/main', lastSha])
  execFileSync('git', ['branch', '--set-upstream-to=origin/main', 'main'])
} catch {
  console.log('local tracking ref skipped (sha differs, remote is authoritative)')
}
console.log('done, remote main =', lastSha)
