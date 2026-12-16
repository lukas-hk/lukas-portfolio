import fs from 'node:fs';
import path from 'node:path';

const root = process.cwd();
const dist = path.join(root, 'dist');
fs.rmSync(dist, { recursive: true, force: true });
fs.mkdirSync(path.join(dist, 'posts'), { recursive: true });
fs.cpSync(path.join(root, 'public'), dist, { recursive: true });
fs.cpSync(path.join(root, 'admin'), path.join(dist, 'admin'), { recursive: true });

const site = JSON.parse(fs.readFileSync(path.join(root, 'content/site.json'), 'utf8'));

function parseFrontmatter(raw) {
  const m = raw.match(/^---\r?\n([\s\S]*?)\r?\n---\r?\n?([\s\S]*)$/);
  const meta = {};
  if (m) for (const line of m[1].split('\n')) {
    const i = line.indexOf(':');
    if (i > 0) meta[line.slice(0, i).trim()] = line.slice(i + 1).trim().replace(/^["'](.*)["']$/, '$1');
  }
  return { meta, body: m ? m[2] : raw };
}
function parsePost(file) {
  const raw = fs.readFileSync(path.join(root, 'content/posts', file), 'utf8');
  const { meta, body } = parseFrontmatter(raw);
  return { slug: file.replace(/\.md$/, ''), ...meta, body };
}
const categoriesDir = path.join(root, 'content/categories');
const managedCategories = fs.existsSync(categoriesDir)
  ? fs.readdirSync(categoriesDir).filter(f => f.endsWith('.md'))
      .map(f => parseFrontmatter(fs.readFileSync(path.join(categoriesDir, f), 'utf8')).meta.title)
      .filter(Boolean)
  : [];
const esc = s => String(s ?? '').replace(/[&<>"]/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
function mdToHtml(md) {
  return md.split(/\n\n+/).map(block => {
    block = block.trim();
    if (!block) return '';
    if (block.startsWith('## ')) return `<h2>${esc(block.slice(3))}</h2>`;
    if (block.startsWith('# ')) return `<h2>${esc(block.slice(2))}</h2>`;
    if (block.startsWith('> ')) return `<blockquote>${esc(block.slice(2))}</blockquote>`;
    const img = block.match(/^!\[(.*?)\]\((.*?)\)$/);
    if (img) return `<figure><img src="${esc(img[2])}" alt="${esc(img[1])}"></figure>`;
    let html = esc(block)
      .replace(/\*\*(.+?)\*\*/g, '<strong>$1</strong>')
      .replace(/\[(.+?)\]\((https?:[^)]+)\)/g, '<a href="$2" target="_blank" rel="noopener">$1</a>')
      .replace(/\n/g, '<br>');
    return `<p>${html}</p>`;
  }).join('\n');
}

const posts = fs.readdirSync(path.join(root, 'content/posts'))
  .filter(f => f.endsWith('.md')).map(parsePost)
  .sort((a, b) => String(b.date).localeCompare(String(a.date)));

const css = `
:root{--ink:#2b2620;--paper:#f7f2ea;--accent:#b3543f;--muted:#8a7f70;--card:#fffdf8}
*{box-sizing:border-box}body{margin:0;font-family:"Noto Serif TC",serif;background:var(--paper);color:var(--ink);line-height:1.9}
a{color:var(--accent);text-decoration:none}a:hover{text-decoration:underline}
header{position:sticky;top:0;background:rgba(247,242,234,.92);backdrop-filter:blur(6px);border-bottom:1px solid #e5dac8;z-index:10}
nav{max-width:960px;margin:auto;display:flex;gap:22px;align-items:center;padding:14px 20px;flex-wrap:wrap}
nav .brand{font-weight:700;font-size:20px;color:var(--ink);margin-right:auto;letter-spacing:.08em}
nav a{color:var(--ink);font-size:15px}
.hero{position:relative;color:#fff;text-align:center}
.hero{min-height:62vh;background:linear-gradient(160deg,#3a4a63,#b3543f)}
.hero .overlay{position:absolute;inset:0;display:flex;flex-direction:column;justify-content:center;padding:20px}
.hero h1{font-size:clamp(34px,7vw,58px);margin:0;letter-spacing:.12em;text-shadow:0 2px 18px rgba(0,0,0,.5)}
.hero p{font-style:italic;opacity:.95}
main{max-width:960px;margin:auto;padding:36px 20px 70px}
h2.section{font-size:26px;letter-spacing:.15em;border-bottom:2px solid var(--accent);display:inline-block;padding-bottom:4px;margin:44px 0 18px}
.grid{display:grid;grid-template-columns:repeat(auto-fill,minmax(240px,1fr));gap:18px}
.card{background:var(--card);border:1px solid #e8ddca;border-radius:12px;padding:20px;box-shadow:0 2px 10px rgba(90,70,40,.06)}
.card .meta{color:var(--muted);font-size:13px}
.filters{display:flex;gap:10px;flex-wrap:wrap;margin:0 0 20px}
.chip{font:inherit;font-size:14px;cursor:pointer;background:var(--card);color:var(--ink);border:1px solid #d8cbb2;border-radius:999px;padding:4px 18px}
.chip:hover{border-color:var(--accent);color:var(--accent)}
.chip.active{background:var(--accent);border-color:var(--accent);color:#fff}
.card[hidden]{display:none}
.gallery{display:grid;grid-template-columns:repeat(auto-fill,minmax(200px,1fr));gap:14px}
.gallery figure{margin:0;cursor:zoom-in}
.gallery img{width:100%;aspect-ratio:4/5;object-fit:cover;border-radius:10px;display:block}
.gallery figcaption{font-size:13px;color:var(--muted);text-align:center;padding-top:6px}
article{max-width:720px;margin:auto}
article img{max-width:100%;border-radius:10px}
blockquote{border-left:3px solid var(--accent);margin:20px 0;padding:4px 18px;color:#5c5347;font-style:italic}
footer{text-align:center;color:var(--muted);padding:34px 20px;border-top:1px solid #e5dac8;font-size:14px}
.btn{display:inline-block;background:var(--accent);color:#fff;padding:10px 26px;border-radius:999px}
.btn:hover{text-decoration:none;opacity:.9}
input,textarea{width:100%;padding:11px;border:1px solid #d8cbb2;border-radius:8px;font:inherit;margin:6px 0 16px;background:#fff}
label{font-size:14px;color:#5c5347}
#lightbox{position:fixed;inset:0;background:rgba(20,16,12,.92);display:none;align-items:center;justify-content:center;z-index:50;cursor:zoom-out}
#lightbox img{max-width:92vw;max-height:92vh;border-radius:8px}
`;

const layout = (title, body) => `<!DOCTYPE html>
<html lang="zh-Hant-HK"><head><meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<title>${esc(title)}｜${esc(site.name)}</title>
<link rel="preconnect" href="https://fonts.googleapis.com">
<link href="https://fonts.googleapis.com/css2?family=Noto+Serif+TC:wght@400;600;700&display=swap" rel="stylesheet">
<style>${css}</style></head><body>
<header><nav><a class="brand" href="/">${esc(site.name)}</a>
<a href="/#about">關於我</a><a href="/#posts">文章</a><a href="/#column">專欄</a>
<a href="/#posters">作品</a><a href="/#travel">影像</a><a href="/submit.html">投稿</a></nav></header>
${body}
<footer>${esc(site.name)} © ${new Date().getFullYear()} · ${esc(site.tagline)}</footer>
<div id="lightbox" onclick="this.style.display='none'"><img alt=""></div>
<script>document.querySelectorAll('.gallery img').forEach(i=>i.onclick=()=>{const l=document.getElementById('lightbox');l.querySelector('img').src=i.src;l.style.display='flex'});</script>
</body></html>`;

const allCategories = [...new Set([...managedCategories, ...posts.map(p => p.category).filter(Boolean)])];
const catLink = c => `/?category=${encodeURIComponent(c)}#posts`;
const postCards = posts.map(p => `<div class="card" data-category="${esc(p.category || '')}"><div class="meta">${esc(p.date)}${p.category ? ` · <a href="${catLink(p.category)}">${esc(p.category)}</a>` : ''}</div>
<h3><a href="/posts/${p.slug}.html">${esc(p.title)}</a></h3><p>${esc(p.description || '')}</p></div>`).join('');
const filterBar = allCategories.length ? `<div class="filters" id="post-filters">
<button class="chip active" data-filter="">全部</button>${allCategories.map(c =>
  `<button class="chip" data-filter="${esc(c)}">${esc(c)}</button>`).join('')}
</div>
<p id="post-empty" hidden>呢個分類暫時未有文章。</p>
<script>
(function(){
  var chips=document.querySelectorAll('#post-filters .chip');
  var cards=document.querySelectorAll('#post-grid .card');
  var empty=document.getElementById('post-empty');
  function apply(cat){
    var shown=0;
    cards.forEach(function(card){
      var show=!cat||card.dataset.category===cat;
      card.hidden=!show; if(show)shown++;
    });
    chips.forEach(function(chip){chip.classList.toggle('active',chip.dataset.filter===cat);});
    if(empty)empty.hidden=shown>0;
  }
  chips.forEach(function(chip){chip.onclick=function(){apply(chip.dataset.filter);};});
  var wanted=new URLSearchParams(location.search).get('category');
  if(wanted)apply(wanted);
})();
</script>` : '';
const fanCards = site.fanpiece.map(a => `<div class="card"><div class="meta">${esc(a.date)} · 專欄</div>
<h3><a href="${esc(a.url)}" target="_blank" rel="noopener">${esc(a.title)}</a></h3></div>`).join('');
const gallery = items => `<div class="gallery">${items.map(i =>
  `<figure><img src="${esc(i.image)}" alt="${esc(i.caption)}" loading="lazy"><figcaption>${esc(i.caption)}</figcaption></figure>`).join('')}</div>`;

const index = layout('首頁', `
<section class="hero">
<div class="overlay"><h1>${esc(site.name)}</h1><p>${esc(site.tagline)}</p></div></section>
<main>
<h2 class="section" id="about">關於我</h2>
<p>${esc(site.about)}</p>
<h2 class="section" id="posts">文章</h2>
${filterBar}
<div class="grid" id="post-grid">${postCards || '<p>敬請期待。</p>'}</div>
<h2 class="section" id="column">專欄</h2>
<div class="grid">${fanCards || '<p>敬請期待。</p>'}</div>
<h2 class="section" id="posters">作品</h2>
${site.posters.length ? gallery(site.posters) : '<p>敬請期待。</p>'}
<h2 class="section" id="travel">影像</h2>
${site.travel.length ? gallery(site.travel) : '<p>敬請期待。</p>'}
<h2 class="section">投稿</h2>
<p>歡迎投稿，文章經站主批核後刊登。</p>
<p><a class="btn" href="/submit.html">我要投稿</a></p>
</main>`);
fs.writeFileSync(path.join(dist, 'index.html'), index);

for (const p of posts) {
  fs.writeFileSync(path.join(dist, 'posts', p.slug + '.html'), layout(p.title, `
<main><article><p class="meta" style="color:var(--muted)">${esc(p.date)}${p.category ? ` · <a href="${catLink(p.category)}">${esc(p.category)}</a>` : ''}</p>
<h1>${esc(p.title)}</h1>${mdToHtml(p.body)}
<p style="margin-top:44px"><a href="/#posts">← 返回文章列表</a></p></article></main>`));
}

fs.writeFileSync(path.join(dist, 'submit.html'), layout('投稿', `
<main><article><h1>投稿</h1>
<p>歡迎投稿俾 ${esc(site.name)}。填好下面表格，撳「送出投稿」會開啟 GitHub 投稿頁，確認內容後送出；所有投稿經站主批核，先會刊登。</p>
<label>你嘅名字／筆名</label><input id="author" placeholder="例如：阿明">
<label>文章標題</label><input id="title" placeholder="文章標題">
<label>文章內容</label><textarea id="body" rows="14" placeholder="喺度寫你嘅文章……"></textarea>
<p><button class="btn" style="border:0;cursor:pointer;font:inherit" onclick="submitPost()">送出投稿</button></p>
<script>
function submitPost(){
  const a=document.getElementById('author').value.trim();
  const t=document.getElementById('title').value.trim();
  const b=document.getElementById('body').value.trim();
  if(!t||!b){alert('請填標題同內容');return;}
  const issueTitle='[投稿] '+t;
  const issueBody='作者：'+(a||'匿名')+'\\n\\n'+b;
  const url='https://github.com/lukas-hk/lukas-portfolio/issues/new?title='+encodeURIComponent(issueTitle)+'&body='+encodeURIComponent(issueBody)+'&labels='+encodeURIComponent('投稿');
  window.open(url,'_blank');
}
</script></article></main>`));

console.log('Built', posts.length, 'posts');
