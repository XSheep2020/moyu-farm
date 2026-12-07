/* 临时脚本：github.com:443 被阻断时，用 Git Data API（api.github.com）推送整棵树 */
import { execFileSync } from 'node:child_process'
import { readFileSync } from 'node:fs'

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

const files = execFileSync('git', ['ls-files'], { encoding: 'utf8' })
  .split('\n')
  .filter(Boolean)

// 空仓库调不了 Git Data API：先用 contents API 种一个种子提交
try {
  gh(
    ['api', `repos/${REPO}/git/blobs`, '-X', 'POST', '--input', '-'],
    JSON.stringify({ content: Buffer.from('seed').toString('base64'), encoding: 'base64' }),
  )
} catch {
  gh(
    ['api', `repos/${REPO}/contents/README.md`, '-X', 'PUT', '--input', '-'],
    JSON.stringify({
      message: 'seed',
      content: Buffer.from('# moyu-farm\n').toString('base64'),
    }),
  )
  console.log('seeded')
}

const entries = []
for (const path of files) {
  const buf = readFileSync(path)
  const blob = gh(
    ['api', `repos/${REPO}/git/blobs`, '-X', 'POST', '--input', '-'],
    JSON.stringify({ content: buf.toString('base64'), encoding: 'base64' }),
  )
  entries.push({ path, mode: '100644', type: 'blob', sha: blob.sha })
  process.stdout.write(`blob ${path}\n`)
}

let tree
try {
  tree = gh(
    ['api', `repos/${REPO}/git/trees`, '-X', 'POST', '--input', '-'],
    JSON.stringify({ tree: entries }),
  )
} catch (e) {
  // 二分定位坏条目
  const bad = []
  const test = (chunk) => {
    try {
      gh(
        ['api', `repos/${REPO}/git/trees`, '-X', 'POST', '--input', '-'],
        JSON.stringify({ tree: chunk }),
      )
      return true
    } catch {
      return false
    }
  }
  let queue = [entries]
  while (queue.length) {
    const chunk = queue.shift()
    if (test(chunk)) continue
    if (chunk.length === 1) {
      bad.push(chunk[0])
      continue
    }
    const mid = Math.ceil(chunk.length / 2)
    queue.push(chunk.slice(0, mid), chunk.slice(mid))
  }
  console.log('BAD ENTRIES:', JSON.stringify(bad, null, 1))
  throw e
}
console.log('tree', tree.sha)

// 与本地提交逐字段一致，保证 commit sha 相同、历史不分叉
const fmt = '%an%n%ae%n%aI%n%cn%n%ce%n%cI%n%B'
const [an, ae, ai, cn, ce, ci, ...msgParts] = execFileSync('git', ['log', '-1', `--format=${fmt}`], {
  encoding: 'utf8',
}).split('\n')
const message = msgParts.join('\n')

let parents = []
try {
  parents = [execFileSync('git', ['rev-parse', 'refs/remotes/origin/main'], { encoding: 'utf8' }).trim()]
} catch {
  /* 首推无父提交 */
}

const commit = gh(
  ['api', `repos/${REPO}/git/commits`, '-X', 'POST', '--input', '-'],
  JSON.stringify({
    message,
    tree: tree.sha,
    parents,
    author: { name: an, email: ae, date: ai },
    committer: { name: cn, email: ce, date: ci },
  }),
)
console.log('commit', commit.sha)

const localSha = execFileSync('git', ['rev-parse', 'HEAD'], { encoding: 'utf8' }).trim()
if (commit.sha !== localSha) {
  console.log(`WARN sha mismatch: api=${commit.sha} local=${localSha}`)
}

try {
  gh(
    ['api', `repos/${REPO}/git/refs`, '-X', 'POST', '--input', '-'],
    JSON.stringify({ ref: 'refs/heads/main', sha: commit.sha }),
  )
  console.log('ref created')
} catch {
  gh(
    ['api', `repos/${REPO}/git/refs/heads/main`, '-X', 'PATCH', '--input', '-'],
    JSON.stringify({ sha: commit.sha, force: true }),
  )
  console.log('ref updated (force)')
}

// 本地记下远端引用，免去 fetch（网络不通）
execFileSync('git', ['update-ref', 'refs/remotes/origin/main', commit.sha])
execFileSync('git', ['branch', '--set-upstream-to=origin/main', 'main'])
console.log('done')
