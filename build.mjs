// 讀 works.yaml，產生 dist/index.html。
import { readFile, writeFile, mkdir, cp, rm } from 'node:fs/promises'
import { parse } from 'yaml'

const SITE_URL = 'https://ddio.io/'
const REPO_URL = 'https://github.com/ddio/ddio.io'
// 文章和演講沒有「原始碼」可言，算開源比例時不計入。
const NOT_SOFTWARE = new Set(['文章', '演講'])

const esc = (value = '') =>
  String(value)
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')

const isOpen = (work) =>
  Boolean(work.repo || work.license) || (work.children ?? []).some(isOpen)

function openSourceLine(topics) {
  const works = topics.flatMap((t) => t.works).filter((w) => !NOT_SOFTWARE.has(w.kind))
  const open = works.filter(isOpen).length
  if (open === 0) return ''
  return open === works.length
    ? `這裡的 ${works.length} 件作品都找得到原始碼。`
    : `這裡的 ${works.length} 件作品，有 ${open} 件找得到原始碼。`
}

function renderMeta(work) {
  const parts = []
  if (work.kind) parts.push(`<span class="kind">${esc(work.kind)}</span>`)
  if (work.with) parts.push(`<span class="with">${esc(work.with)}</span>`)
  if (work.repo) parts.push(`<a class="source" href="${esc(work.repo)}">原始碼</a>`)
  if (work.license) parts.push(`<span class="license">${esc(work.license)}</span>`)
  return parts.length ? `<p class="meta">${parts.join('')}</p>` : ''
}

function renderWork(work, depth = 0) {
  const title = work.url
    ? `<a href="${esc(work.url)}">${esc(work.title)}</a>`
    : esc(work.title)
  const heading = depth === 0 ? 'h3' : 'h4'
  // 只有標題的子項目（多半是文章）：類型併到年份旁邊，不另起一行。
  const compact = depth > 0 && !work.summary && !work.repo && !work.license && !work.with
  const aside = [compact && work.kind, work.year].filter(Boolean).map(esc).join('　')
  const year = aside ? `<span class="year">${aside}</span>` : ''
  const summary = work.summary ? `<p class="summary">${esc(work.summary)}</p>` : ''
  const children = work.children?.length
    ? `<ul class="children">${work.children.map((c) => renderWork(c, depth + 1)).join('')}</ul>`
    : ''
  return `<li class="work depth-${depth}">
<div class="headline"><${heading}>${title}</${heading}>${year}</div>
${summary}${compact ? '' : renderMeta(work)}${children}
</li>`
}

function renderTopic(topic) {
  const intro = topic.intro ? `<p class="intro">${esc(topic.intro)}</p>` : ''
  return `<section class="topic" id="${esc(topic.id)}" aria-labelledby="${esc(topic.id)}-title">
<div class="plate-wrap"><h2 class="plate" id="${esc(topic.id)}-title">${esc(topic.title)}</h2></div>
<div class="topic-body">${intro}
<ul class="works">${topic.works.map((w) => renderWork(w)).join('')}</ul>
</div>
</section>`
}

function renderPage({ profile, topics }) {
  const description = profile.bio.replace(/\s+/g, ' ').trim()
  const links = (profile.links ?? [])
    .map((l) => `<li><a href="${esc(l.url)}">${esc(l.title)}</a></li>`)
    .join('')
  const openLine = openSourceLine(topics)
  return `<!doctype html>
<html lang="zh-Hant-TW">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${esc(profile.name)}：${esc(profile.keywords.join('／'))}</title>
<meta name="description" content="${esc(description)}">
<link rel="canonical" href="${SITE_URL}">
<meta property="og:title" content="${esc(profile.name)}">
<meta property="og:description" content="${esc(description)}">
<meta property="og:url" content="${SITE_URL}">
<meta property="og:image" content="${SITE_URL}${esc(profile.avatar)}">
<meta property="og:type" content="profile">
<link rel="icon" href="${esc(profile.avatar)}">
<link rel="preconnect" href="https://fonts.googleapis.com">
<link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
<link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=LXGW+WenKai+TC:wght@400;700&display=swap">
<link rel="stylesheet" href="style.css">
</head>
<body>
<header class="profile">
<img class="avatar" src="${esc(profile.avatar)}" alt="${esc(profile.name)} 的照片" width="256" height="256">
<div class="profile-text">
<h1>${esc(profile.name)}</h1>
<p class="keywords">${profile.keywords.map((k) => `<span>${esc(k)}</span>`).join('')}</p>
<p class="bio">${esc(description)}</p>
${openLine ? `<p class="open-line">${esc(openLine)}</p>` : ''}
<ul class="profile-links">${links}</ul>
</div>
</header>
<main>
${topics.map(renderTopic).join('\n')}
</main>
<footer>
<p>程式碼 MIT，文字 <a href="https://creativecommons.org/licenses/by-sa/4.0/deed.zh-hant">CC BY-SA 4.0</a>。<a href="${REPO_URL}">這一頁的原始碼</a></p>
</footer>
</body>
</html>
`
}

const data = parse(await readFile('works.yaml', 'utf8'))
await rm('dist', { recursive: true, force: true })
await mkdir('dist', { recursive: true })
await cp('src/assets', 'dist/assets', { recursive: true })
await cp('src/style.css', 'dist/style.css')
await writeFile('dist/index.html', renderPage(data))
await writeFile('dist/CNAME', 'ddio.io\n')
await writeFile('dist/.nojekyll', '')
console.log('built dist/index.html')
