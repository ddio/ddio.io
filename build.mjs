// 讀 works.yaml，產生 dist/index.html。
import { readFile, writeFile, mkdir, cp, rm } from 'node:fs/promises'
import { parse } from 'yaml'

const SITE_URL = 'https://ddio.io/'
const REPO_URL = 'https://github.com/ddio/ddio.io'
const esc = (value = '') =>
  String(value)
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')

function renderMeta(work) {
  const parts = []
  if (work.kind) parts.push(`<span class="kind">${esc(work.kind)}</span>`)
  if (work.with) parts.push(`<span class="with">${esc(work.with)}</span>`)
  if (work.role) parts.push(`<span class="role">${esc(work.role)}</span>`)
  if (work.repo) parts.push(`<a class="source" href="${esc(work.repo)}">原始碼</a>`)
  return parts.length ? `<p class="meta">${parts.join('')}</p>` : ''
}

function renderWork(work, depth = 0) {
  const title = work.url
    ? `<a href="${esc(work.url)}">${esc(work.title)}</a>`
    : esc(work.title)
  const heading = depth === 0 ? 'h3' : 'h4'
  // 只有標題的子項目（多半是文章）：類型併到年份旁邊，不另起一行。
  const compact = depth > 0 && !work.summary && !work.repo && !work.with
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
<h2 class="topic-title" id="${esc(topic.id)}-title">${esc(topic.title)}</h2>
<div class="topic-body">${intro}
<ul class="works">${topic.works.map((w) => renderWork(w)).join('')}</ul>
</div>
</section>`
}

function renderPage({ profile, topics }) {
  const description = profile.bio.replace(/\s+/g, ' ').trim()
  // 給搜尋引擎的結構化資料；< 轉義避免內容提早結束 script。
  const jsonLd = JSON.stringify({
    '@context': 'https://schema.org',
    '@type': 'Person',
    name: profile.name,
    url: SITE_URL,
    image: SITE_URL + profile.avatar,
    description,
    knowsAbout: profile.keywords,
    sameAs: (profile.links ?? []).map((l) => l.url),
  }).replaceAll('<', '\\u003c')
  const links = (profile.links ?? [])
    .map((l) => `<li><a href="${esc(l.url)}">${esc(l.title)}</a></li>`)
    .join('')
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
<meta property="og:image" content="${SITE_URL}assets/cover.png">
<meta property="og:image:width" content="1200">
<meta property="og:image:height" content="630">
<meta property="og:type" content="profile">
<meta property="og:site_name" content="${esc(profile.name)}">
<meta property="og:locale" content="zh_TW">
<meta name="twitter:card" content="summary_large_image">
<script type="application/ld+json">${jsonLd}</script>
<link rel="icon" href="${esc(profile.avatar)}">
<link rel="stylesheet" href="style.css">
</head>
<body>
<header class="profile">
<img class="avatar" src="${esc(profile.avatar)}" alt="${esc(profile.name)} 的照片" width="256" height="256">
<div class="profile-text">
<h1>${esc(profile.name)}</h1>
<p class="keywords">${profile.keywords.map((k) => `<span>${esc(k)}</span>`).join('')}</p>
<p class="bio">${esc(description)}</p>
<ul class="profile-links">${links}</ul>
</div>
</header>
<main>
${topics.map(renderTopic).join('\n')}
</main>
<footer>
<p>程式碼 MIT，文字 <a href="https://creativecommons.org/licenses/by-sa/4.0/deed.zh-hant">CC BY-SA 4.0</a>。<a href="${REPO_URL}">這一頁的原始碼</a></p>
</footer>
<script data-goatcounter="https://ddio.goatcounter.com/count" async src="https://gc.zgo.at/count.js"></script>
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
await writeFile('dist/robots.txt', `User-agent: *\nAllow: /\n\nSitemap: ${SITE_URL}sitemap.xml\n`)
await writeFile(
  'dist/sitemap.xml',
  `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
<url><loc>${SITE_URL}</loc><lastmod>${new Date().toISOString().slice(0, 10)}</lastmod></url>
</urlset>
`,
)
console.log('built dist/index.html')
