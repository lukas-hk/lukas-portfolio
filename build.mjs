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
function readCollection(dirName) {
  const dir = path.join(root, 'content', dirName);
  if (!fs.existsSync(dir)) return [];
  return fs.readdirSync(dir).filter(f => f.endsWith('.md'))
    .map(f => parseFrontmatter(fs.readFileSync(path.join(dir, f), 'utf8')).meta)
    .filter(x => x.title || x.image || x.url)
    .sort((a, b) => String(b.date || '').localeCompare(String(a.date || '')));
}
const columnItems = [...readCollection('column'), ...(Array.isArray(site.fanpiece) ? site.fanpiece : [])];
const workItems = [...readCollection('works'), ...(Array.isArray(site.posters) ? site.posters : [])];
const galleryItems = [...readCollection('gallery'), ...(Array.isArray(site.travel) ? site.travel : [])];
const categoriesDir = path.join(root, 'content/categories');
const managedCategories = fs.existsSync(categoriesDir)
  ? fs.readdirSync(categoriesDir).filter(f => f.endsWith('.md'))
      .map(f => parseFrontmatter(fs.readFileSync(path.join(categoriesDir, f), 'utf8')).meta.title)
      .filter(Boolean)
  : [];
const esc = s => String(s ?? '').replace(/[&<>"]/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
const SITE_URL = 'https://lukas-story.vercel.app';
const absoluteUrl = value => new URL(String(value || '/'), SITE_URL + '/').href;
const postUrl = post => absoluteUrl('/posts/' + encodeURIComponent(post.slug) + '.html');
const plainText = value => String(value || '')
  .replace(/!\[[^\]]*\]\([^)]+\)/g, ' ')
  .replace(/\[([^\]]+)\]\([^)]+\)/g, '$1')
  .replace(/[#>*_`~-]/g, ' ')
  .replace(/\s+/g, ' ')
  .trim();
const excerpt = (value, max = 150) => {
  const text = plainText(value);
  return text.length > max ? text.slice(0, max - 1).trimEnd() + '…' : text;
};
const isoDate = value => {
  const text = String(value || '').trim();
  const match = text.match(/^(\d{4}-\d{2}-\d{2})(?:[ T](\d{2}:\d{2}))?/);
  return match ? `${match[1]}T${match[2] || '00:00'}:00+08:00` : undefined;
};
const displayDate = s => String(s || '').slice(0, 10);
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
:root{color-scheme:light dark;--ink:#1a1714;--paper:#faf8f3;--accent:#b23a2e;--muted:#8b8175;--line:#ddd3c2;--card:#fffefa;--header:rgba(250,248,243,.94);--shadow:rgba(26,23,20,.14)}
@media(prefers-color-scheme:dark){:root:not([data-theme="light"]){--ink:#ece5d8;--paper:#14110e;--accent:#e0685a;--muted:#a79a89;--line:#3a332a;--card:#1e1a15;--header:rgba(20,17,14,.94);--shadow:rgba(0,0,0,.45)}}
*{box-sizing:border-box}
html{scroll-behavior:smooth}
body{margin:0;font-family:"Noto Serif TC","Songti TC",serif;background:var(--paper);color:var(--ink);line-height:1.9;-webkit-font-smoothing:antialiased}
a{color:inherit;text-decoration:none}
::selection{background:var(--accent);color:#fff}
.sans{font-family:"Noto Sans TC",sans-serif}
/* 報頭 */
.masthead{text-align:center;padding:56px 20px 0;max-width:1100px;margin:auto}
.masthead .kicker{font-family:"Noto Sans TC",sans-serif;font-size:12px;letter-spacing:.55em;text-indent:.55em;color:var(--accent);font-weight:700;margin:0 0 18px}
.masthead h1{font-size:clamp(34px,7.5vw,72px);font-weight:900;line-height:1.25;letter-spacing:.06em;margin:0}
.masthead .tagline{font-style:italic;font-size:clamp(15px,2.6vw,19px);letter-spacing:.35em;text-indent:.35em;color:#5c5347;margin:16px 0 26px}
.masthead .dateline{display:flex;justify-content:space-between;gap:12px;font-family:"Noto Sans TC",sans-serif;font-size:12px;letter-spacing:.18em;color:var(--muted);border-top:1px solid var(--ink);padding:8px 2px 0;text-align:left}
.masthead .dateline span:last-child{text-align:right}
.rule-double{border-top:4px solid var(--ink);border-bottom:1px solid var(--ink);height:5px;max-width:1100px;margin:8px auto 0}
/* 導覽 */
header{position:sticky;top:0;background:var(--header);backdrop-filter:blur(8px);border-bottom:1px solid var(--line);z-index:10}
nav{max-width:1100px;margin:auto;display:flex;gap:6px;align-items:center;padding:0 14px;overflow-x:auto;scrollbar-width:none}
nav::-webkit-scrollbar{display:none}
nav a{font-family:"Noto Sans TC",sans-serif;font-size:14px;letter-spacing:.22em;padding:13px 12px;white-space:nowrap;position:relative}
nav a:hover{color:var(--accent)}
nav a::after{content:"";position:absolute;left:12px;right:12px;bottom:8px;height:2px;background:var(--accent);transform:scaleX(0);transition:transform .25s}
nav a:hover::after{transform:scaleX(1)}
nav .brand{font-family:"Noto Serif TC",serif;font-weight:900;font-size:16px;letter-spacing:.1em;margin-right:auto;padding-left:2px}
nav .brand::after{display:none}
nav .submit-link{color:var(--accent);font-weight:700}
#theme-toggle{margin-left:6px;background:transparent;color:var(--ink);border:1px solid var(--line);border-radius:999px;padding:5px 12px;font-family:"Noto Sans TC",sans-serif;font-size:13px;cursor:pointer;white-space:nowrap}
:root[data-theme="dark"]{color-scheme:dark;--ink:#ece5d8;--paper:#14110e;--accent:#e0685a;--muted:#a79a89;--line:#3a332a;--card:#1e1a15;--header:rgba(20,17,14,.94);--shadow:rgba(0,0,0,.45)}
:root[data-theme="light"]{color-scheme:light}
main{max-width:1100px;margin:auto;padding:10px 20px 80px}
/* 欄目標題 */
.section-head{display:flex;align-items:baseline;gap:16px;margin:64px 0 26px;border-bottom:2px solid var(--ink);padding-bottom:10px}
.section-head .no{font-family:"Noto Sans TC",sans-serif;font-size:13px;font-weight:700;color:var(--accent);letter-spacing:.2em}
.section-head h2{font-size:clamp(24px,4.5vw,34px);font-weight:900;letter-spacing:.14em;margin:0;line-height:1.3}
.section-head .en{margin-left:auto;font-family:"Noto Sans TC",sans-serif;font-size:11px;letter-spacing:.4em;color:var(--muted)}
/* 關於我 */
.about{max-width:760px;font-size:18px;line-height:2.15}
.about p{margin:0 0 1em;white-space:pre-line}
.about p:first-of-type::first-letter{font-size:52px;font-weight:900;line-height:1;float:left;padding:6px 12px 0 0;color:var(--accent)}
/* 分類篩選 */
.pagination{display:flex;justify-content:center;align-items:center;gap:14px;margin:28px 0 8px;font-family:"Noto Sans TC",sans-serif}.pagination button{background:transparent;color:var(--ink);border:1px solid var(--ink);border-radius:999px;padding:7px 20px;cursor:pointer}.pagination button:disabled{opacity:.35;cursor:default}.pagination span{color:var(--muted);font-size:14px}
.filters{display:flex;gap:8px;flex-wrap:wrap;margin:0 0 30px}
.chip{font-family:"Noto Sans TC",sans-serif;font-size:13px;letter-spacing:.18em;cursor:pointer;background:transparent;color:var(--ink);border:1px solid var(--ink);border-radius:999px;padding:5px 20px 5px 22px;transition:all .2s}
.chip:hover{border-color:var(--accent);color:var(--accent)}
.chip.active{background:var(--ink);color:var(--paper)}
.chip.active:hover{color:var(--paper)}
#post-empty{color:var(--muted);font-style:italic}
/* 文章卡片 */
.grid{display:grid;grid-template-columns:repeat(auto-fill,minmax(300px,1fr));gap:0;border-top:1px solid var(--line);border-left:1px solid var(--line)}
.card{background:transparent;border-right:1px solid var(--line);border-bottom:1px solid var(--line);padding:30px 28px 34px;transition:background .25s}
.card:hover{background:var(--card)}
.card[hidden]{display:none}
.card.has-cover{padding:0;overflow:hidden}
.card.has-cover .card-body{padding:30px 28px 34px}
.card .cover{display:block;overflow:hidden;border-bottom:1px solid var(--line)}
.card .cover img{width:100%;aspect-ratio:16/9;object-fit:cover;display:block;filter:saturate(.94);transition:transform .5s,filter .5s}
.card:hover .cover img{transform:scale(1.03);filter:saturate(1.05)}
.card .meta{font-family:"Noto Sans TC",sans-serif;font-size:12px;letter-spacing:.22em;color:var(--muted);margin-bottom:14px}
.card .meta a{color:var(--accent);font-weight:700}
.card .meta .author{color:var(--ink);font-weight:700}
.card .meta a:hover{text-decoration:underline}
.card h3{font-size:24px;font-weight:900;line-height:1.45;letter-spacing:.03em;margin:0 0 12px}
.card h3 a{background-image:linear-gradient(var(--accent),var(--accent));background-size:0 2px;background-repeat:no-repeat;background-position:0 100%;transition:background-size .3s}
.card:hover h3 a{background-size:100% 2px}
.card p{margin:0;color:#5c5347;font-size:15px;line-height:1.95;display:-webkit-box;-webkit-line-clamp:3;-webkit-box-orient:vertical;overflow:hidden}
.card .readmore{display:inline-block;margin-top:18px;font-family:"Noto Sans TC",sans-serif;font-size:12px;letter-spacing:.3em;color:var(--accent);font-weight:700}
@media(min-width:760px){.grid .card:first-child{grid-column:span 2}.grid .card:first-child h3{font-size:36px}}
.empty{border:1px dashed var(--line);padding:44px 20px;text-align:center;color:var(--muted);letter-spacing:.3em;text-indent:.3em;font-size:15px}
.empty::before{content:"❦";display:block;font-size:22px;color:var(--accent);margin-bottom:10px;letter-spacing:0;text-indent:0}
/* 影像 */
.gallery{display:grid;grid-template-columns:repeat(auto-fill,minmax(220px,1fr));gap:22px}
.gallery figure{margin:0;cursor:zoom-in}
.gallery .ph{overflow:hidden}
.gallery img{width:100%;aspect-ratio:4/5;object-fit:cover;display:block;filter:saturate(.92);transition:transform .5s,filter .5s}
.gallery figure:hover img{transform:scale(1.04);filter:saturate(1.05)}
.gallery figcaption{font-size:13px;color:var(--muted);padding-top:9px;letter-spacing:.08em;border-top:1px solid var(--line);margin-top:9px}
/* 投稿 */
.submit-cta{text-align:center;padding:20px 0 6px}
.submit-cta p{font-size:17px;color:#5c5347}
.btn{display:inline-block;background:var(--ink);color:var(--paper);font-family:"Noto Sans TC",sans-serif;font-size:14px;letter-spacing:.35em;text-indent:.35em;padding:14px 44px;border:1px solid var(--ink);transition:all .25s;cursor:pointer}
.btn:hover{background:var(--accent);border-color:var(--accent);color:#fff}
/* 文章頁 */
article{max-width:720px;margin:auto;padding-top:36px}
article .kicker{font-family:"Noto Sans TC",sans-serif;font-size:12px;letter-spacing:.35em;color:var(--accent);font-weight:700;text-align:center;margin:0 0 18px}
article .kicker a:hover{text-decoration:underline}
article h1{font-size:clamp(30px,6vw,46px);font-weight:900;line-height:1.4;letter-spacing:.04em;text-align:center;margin:0 0 22px}
article .meta{font-family:"Noto Sans TC",sans-serif;font-size:13px;letter-spacing:.25em;color:var(--muted);text-align:center;border-top:1px solid var(--line);border-bottom:1px solid var(--line);padding:10px 0;margin:0 0 40px}
article .meta .author{color:var(--accent);font-weight:700}
article .cover{margin:0 0 40px}
article .cover img{width:100%;aspect-ratio:16/9;object-fit:cover;display:block}
article .cover figcaption{margin-top:8px;text-align:right;font-family:"Noto Sans TC",sans-serif;font-size:11px;letter-spacing:.06em;color:var(--muted);line-height:1.6}
article .cover figcaption a{color:inherit}
article .cover figcaption a:hover{text-decoration:underline}
article .body{font-size:17.5px;line-height:2.1}
article .body p{margin:0 0 1.4em}
article .body>p:first-of-type::first-letter{font-size:54px;font-weight:900;line-height:1;float:left;padding:7px 12px 0 0;color:var(--accent)}
article .body h2{font-size:24px;font-weight:900;letter-spacing:.08em;margin:1.8em 0 .8em}
article img{max-width:100%;display:block;margin:0 auto}
article figure{margin:2em 0}
blockquote{border-left:3px solid var(--accent);margin:2em 0;padding:2px 0 2px 22px;color:#5c5347;font-style:italic;font-size:18px}
.backlink{display:inline-block;margin-top:56px;font-family:"Noto Sans TC",sans-serif;font-size:13px;letter-spacing:.3em;color:var(--accent);font-weight:700}
.backlink:hover{text-decoration:underline}
input,textarea{width:100%;padding:13px 14px;border:1px solid var(--line);border-radius:0;font:inherit;font-size:16px;margin:6px 0 20px;background:var(--card);color:var(--ink)}
input:focus,textarea:focus{outline:none;border-color:var(--accent)}
label{font-family:"Noto Sans TC",sans-serif;font-size:13px;letter-spacing:.25em;color:#5c5347;font-weight:700}
footer{text-align:center;color:var(--muted);padding:44px 20px 50px;border-top:4px double var(--ink);max-width:1100px;margin:auto;font-size:14px;letter-spacing:.12em}
footer .fname{font-size:20px;font-weight:900;color:var(--ink);letter-spacing:.14em;margin-bottom:8px}
#lightbox{position:fixed;inset:0;background:rgba(16,13,10,.94);display:none;align-items:center;justify-content:center;z-index:50;cursor:zoom-out}
#lightbox img{max-width:92vw;max-height:92vh}
/* Spotify 播放器 */
.spotify-box{max-width:760px;margin:34px 0 0;border:1px solid var(--ink);box-shadow:4px 4px 0 var(--shadow);background:var(--card);padding:14px}
article .spotify-box{max-width:none;margin:0 0 40px}
.spotify-box .spotify-label{font-family:"Noto Sans TC",sans-serif;font-size:11px;letter-spacing:.4em;color:var(--accent);font-weight:700;margin:0 0 10px}
.spotify-box iframe{display:block;width:100%;border:0;border-radius:12px}
.spotify-box .chorus-btn{margin-top:12px;background:var(--paper);color:var(--ink);border:1px solid var(--ink);box-shadow:3px 3px 0 var(--shadow);font-family:"Noto Sans TC",sans-serif;font-size:13px;font-weight:700;letter-spacing:.28em;text-indent:.28em;padding:9px 22px;cursor:pointer;transition:all .2s}
.spotify-box .chorus-btn:hover{background:var(--accent);border-color:var(--accent);color:#fff}
.spotify-box .chorus-btn:disabled{opacity:.55;cursor:wait}
.spotify-box .chorus-hint{font-family:"Noto Sans TC",sans-serif;font-size:12px;letter-spacing:.12em;color:var(--muted);margin:8px 0 0}
/* 背景音樂播放器 */
#player{position:fixed;left:18px;bottom:18px;z-index:40;display:flex;align-items:center;gap:12px;background:var(--header);backdrop-filter:blur(8px);border:1px solid var(--ink);box-shadow:4px 4px 0 var(--shadow);padding:10px 16px 10px 10px;max-width:min(360px,calc(100vw - 36px))}
#player .disc{width:38px;height:38px;flex:none;border-radius:50%;background:radial-gradient(circle at center,var(--paper) 0 5px,var(--accent) 5px 8px,var(--ink) 8px 100%);position:relative}
#player.playing .disc{animation:spin 3.2s linear infinite}
@keyframes spin{to{transform:rotate(360deg)}}
#player .info{min-width:0;line-height:1.35}
#player .info .ptitle{font-weight:900;font-size:14.5px;letter-spacing:.04em;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
#player .info .partist{font-family:"Noto Sans TC",sans-serif;font-size:11px;letter-spacing:.22em;color:var(--muted);white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
#player button{flex:none;background:none;border:none;cursor:pointer;color:var(--ink);padding:4px;display:flex;align-items:center}
#player button:hover{color:var(--accent)}
#player .toggle{width:34px;height:34px;border:1px solid var(--ink);border-radius:50%;justify-content:center}
#player .toggle:hover{background:var(--accent);border-color:var(--accent);color:#fff}
#player svg{width:15px;height:15px;fill:currentColor}
body.has-player{padding-bottom:96px}
@media(max-width:640px){#player{left:12px;bottom:12px;padding:8px 12px 8px 8px}#player .disc{width:32px;height:32px}}
@media(max-width:640px){
  .masthead{padding-top:38px}
  .masthead .dateline{font-size:11px}
  nav .brand{display:none}
  nav{justify-content:flex-start}
  main{padding:6px 16px 64px}
  .section-head{margin-top:48px}
  .grid{grid-template-columns:1fr}
  .card{padding:24px 20px 28px}
  .card.has-cover{padding:0}
  .card.has-cover .card-body{padding:24px 20px 28px}
  .about{font-size:16.5px}
  article .body{font-size:16.5px}
}
`;

const today = new Date();
// 首頁報頭日期：build 時先填香港日期作後備，訪客開頁後再由瀏覽器即時更新，唔使重新部署。
const hkDateParts = new Intl.DateTimeFormat('zh-Hant-HK', {
  timeZone: 'Asia/Hong_Kong', year: 'numeric', month: 'numeric', day: 'numeric', weekday: 'long'
}).formatToParts(today);
const hkPart = type => hkDateParts.find(part => part.type === type)?.value || '';
const dateLine = `${hkPart('year')} 年 ${hkPart('month')} 月 ${hkPart('day')} 日 · ${hkPart('weekday')}`;
const liveDateScript = `<script>
(function(){
  var el=document.getElementById('hk-date');
  if(!el)return;
  var formatter=new Intl.DateTimeFormat('zh-Hant-HK',{
    timeZone:'Asia/Hong_Kong',year:'numeric',month:'numeric',day:'numeric',weekday:'long'
  });
  function update(){
    var parts=formatter.formatToParts(new Date());
    function part(type){
      for(var i=0;i<parts.length;i++)if(parts[i].type===type)return parts[i].value;
      return '';
    }
    el.textContent=part('year')+' 年 '+part('month')+' 月 '+part('day')+' 日 · '+part('weekday');
  }
  update();
  // 每分鐘檢查一次；頁面開住跨過香港午夜，日期都會自動轉新一日。
  setInterval(update,60000);
})();
</script>`;
const playlist = (Array.isArray(site.music) ? site.music : [])
  .filter(m => m && (m.file || m.url))
  .map(m => ({ title: m.title || '未命名', artist: m.artist || '', src: m.file || m.url }));
const playerHtml = playlist.length ? `
<div id="player" aria-label="背景音樂播放器">
<div class="disc" aria-hidden="true"></div>
<div class="info"><div class="ptitle"></div><div class="partist"></div></div>
${playlist.length > 1 ? '<button class="prev" aria-label="上一首"><svg viewBox="0 0 24 24"><path d="M6 5h2v14H6zM20 5v14L9.5 12z"/></svg></button>' : ''}
<button class="toggle" aria-label="播放／暫停"><svg class="icon-play" viewBox="0 0 24 24"><path d="M7 4l13 8-13 8z"/></svg><svg class="icon-pause" viewBox="0 0 24 24" style="display:none"><path d="M6 4h4v16H6zM14 4h4v16h-4z"/></svg></button>
${playlist.length > 1 ? '<button class="next" aria-label="下一首"><svg viewBox="0 0 24 24"><path d="M16 5h2v14h-2zM4 5v14l10.5-7z"/></svg></button>' : ''}
</div>
<script>
(function(){
  var tracks=${JSON.stringify(playlist).replace(/</g, '\\u003c')};
  var box=document.getElementById('player');
  var audio=new Audio(); audio.preload='none';
  var idx=0;
  var titleEl=box.querySelector('.ptitle'), artistEl=box.querySelector('.partist');
  var playIcon=box.querySelector('.icon-play'), pauseIcon=box.querySelector('.icon-pause');
  function show(){
    titleEl.textContent=tracks[idx].title;
    artistEl.textContent=tracks[idx].artist||'背景音樂';
  }
  function load(i, autoplay){
    idx=(i+tracks.length)%tracks.length;
    audio.src=tracks[idx].src;
    show();
    if(autoplay)audio.play().catch(function(){});
  }
  function save(){
    try{sessionStorage.setItem('lukas-player',JSON.stringify({idx:idx,time:audio.currentTime,playing:!audio.paused}));}catch(e){}
  }
  box.querySelector('.toggle').onclick=function(){
    if(audio.paused){if(!audio.src)load(idx,false);audio.play().catch(function(){});}
    else audio.pause();
  };
  var prev=box.querySelector('.prev'), next=box.querySelector('.next');
  if(prev)prev.onclick=function(){load(idx-1,!audio.paused);};
  if(next)next.onclick=function(){load(idx+1,!audio.paused);};
  audio.onplay=function(){box.classList.add('playing');playIcon.style.display='none';pauseIcon.style.display='';save();};
  audio.onpause=function(){box.classList.remove('playing');playIcon.style.display='';pauseIcon.style.display='none';save();};
  audio.onended=function(){if(tracks.length>1)load(idx+1,true);else{audio.currentTime=0;audio.play().catch(function(){});}};
  audio.ontimeupdate=save;
  var saved=null;
  try{saved=JSON.parse(sessionStorage.getItem('lukas-player')||'null');}catch(e){}
  if(saved&&tracks[saved.idx]){
    load(saved.idx,false);
    if(saved.time)audio.addEventListener('loadedmetadata',function(){audio.currentTime=saved.time;},{once:true});
    if(saved.playing)audio.play().catch(function(){});
  }else show();
})();
</script>` : '';
function spotifyEmbed(raw, startRaw) {
  const m = String(raw || '').trim().match(/(?:open\.spotify\.com\/(?:intl-[a-z-]+\/)?|spotify:)(track|album|playlist|artist|episode|show)[/:]([A-Za-z0-9]+)/);
  if (!m) return '';
  const height = (m[1] === 'track' || m[1] === 'episode') ? 152 : 352;
  const iframe = `<iframe id="spotify-embed" src="https://open.spotify.com/embed/${m[1]}/${m[2]}?utm_source=generator" height="${height}" allow="autoplay; clipboard-write; encrypted-media; fullscreen; picture-in-picture" loading="lazy" title="Spotify 播放器"></iframe>`;
  // 「由副歌播」只適用於單曲 + 後台填咗正數秒數；其餘情況維持原本 plain iframe，唔受影響。
  const start = Math.floor(Number(startRaw));
  if (m[1] !== 'track' || !Number.isFinite(start) || start <= 0) {
    return `<div class="spotify-box"><p class="spotify-label">音樂 · MUSIC</p>${iframe}</div>`;
  }
  const mmss = `${Math.floor(start / 60)}:${String(start % 60).padStart(2, '0')}`;
  // 策略（Spotify iFrame API，https://developer.spotify.com/documentation/embeds/references/iframe-api）：
  // - 平時保留 plain iframe，API script 載入失敗都唔影響正常播放；
  // - 第一次撳掣先 createController（options.startAt 會令 embed URL 帶 ?t=秒數），ready 後 seek()+play()；
  // - 之後再撳就 seek()+play()，並用 playback_update 核對位置，跳唔到就 loadEntity(uri,false,startAt) 重載做後備；
  // - API 未 ready 就撳：記住 pending，ready 後自動播；API 載入失敗／逾時：改 plain iframe src 加 &t=秒數，訪客撳播放器嘅 ▶ 就由嗰度播。
  const script = `<script>
(function(){
  var START=${start}, URI='spotify:track:${m[2]}';
  var btn=document.getElementById('spotify-chorus-btn');
  var hint=document.getElementById('spotify-chorus-hint');
  var frame=document.getElementById('spotify-embed');
  if(!btn||!frame)return;
  var api=null, controller=null, pending=false, apiFailed=false, fellBack=false;
  var lastPos=null, verifyTimer=null, clickAt=0;
  function setHint(t){ if(hint)hint.textContent=t; }
  function plainFallback(){
    // API 用唔到：將 plain iframe 指去帶 t=秒數嘅 embed，播放器本身照常運作。
    if(frame&&frame.isConnected){
      frame.src='https://open.spotify.com/embed/track/${m[2]}?utm_source=generator&t='+START;
    }
    btn.disabled=false;
    setHint('已跳去副歌位置，撳播放器嘅 ▶ 就播。');
  }
  function verifySeek(){
    // seek 喺官方文件主要寫 podcast episode；用 playback_update 位置核對，唔啱就重載後備一次。
    clearTimeout(verifyTimer);
    verifyTimer=setTimeout(function(){
      if(fellBack||!controller)return;
      var expected=START+(Date.now()-clickAt)/1000;
      if(lastPos===null||Math.abs(lastPos/1000-expected)>10){
        fellBack=true;
        try{controller.loadEntity(URI,false,START);}catch(e){}
        // loadEntity 重載後 ready 事件會再 seek+play（見下面 ready listener）。
        pending=true;
      }
    },3500);
  }
  function chorusPlay(){
    if(!controller)return;
    clickAt=Date.now(); lastPos=null;
    try{controller.seek(START);}catch(e){}
    try{controller.play();}catch(e){}
    btn.disabled=false;
    setHint('');
    verifySeek();
  }
  function initController(){
    if(controller||!api)return;
    var target=document.getElementById('spotify-embed');
    if(!target){plainFallback();return;}
    api.createController(target,{uri:URI,height:152,startAt:START},function(c){
      controller=c;
      c.addListener('ready',function(){ if(pending){pending=false;chorusPlay();} });
      c.addListener('playback_update',function(e){
        if(e&&e.data&&typeof e.data.position==='number')lastPos=e.data.position;
      });
      if(pending){ /* 等 ready 先播，確保 seek/play 唔會俾未載入完嘅 player 食咗 */ }
    });
  }
  var prevReady=window.onSpotifyIframeApiReady;
  window.onSpotifyIframeApiReady=function(IFrameAPI){
    api=IFrameAPI;
    if(prevReady)try{prevReady(IFrameAPI);}catch(e){}
    if(pending)initController();
  };
  var s=document.createElement('script');
  s.src='https://open.spotify.com/embed/iframe-api/v1';
  s.async=true;
  s.onerror=function(){ apiFailed=true; if(pending){pending=false;plainFallback();} };
  document.head.appendChild(s);
  btn.onclick=function(){
    fellBack=false;
    if(controller){chorusPlay();return;}
    if(apiFailed){plainFallback();return;}
    pending=true;
    btn.disabled=true;
    setHint('載入緊播放器…');
    if(api)initController();
    setTimeout(function(){
      if(pending&&!controller){pending=false;apiFailed=true;plainFallback();}
    },10000);
  };
})();
</script>`;
  return `<div class="spotify-box"><p class="spotify-label">音樂 · MUSIC</p>${iframe}<button type="button" class="chorus-btn" id="spotify-chorus-btn">▶ 由副歌播（${mmss}）</button><p class="chorus-hint" id="spotify-chorus-hint" aria-live="polite"></p></div>${script}`;
}
const spotifyHtml = spotifyEmbed(site.spotify, site.spotify_start);
const layout = (title, body, isHome = false, seo = {}) => {
  const pageTitle = seo.pageTitle || (isHome ? `${site.name}｜${site.tagline}` : `${title}｜${site.name}`);
  const description = excerpt(seo.description || site.about || site.tagline);
  const canonical = absoluteUrl(seo.path || '/');
  const image = seo.image ? absoluteUrl(seo.image) : '';
  const type = seo.type || 'website';
  const jsonLd = seo.jsonLd ? `<script type="application/ld+json">${JSON.stringify(seo.jsonLd).replace(/</g, '\\u003c')}</script>` : '';
  return `<!DOCTYPE html>
<html lang="zh-Hant-HK"><head><meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover">
<title>${esc(pageTitle)}</title>
<meta name="description" content="${esc(description)}">
<meta name="google-site-verification" content="uwWI4GmAx9ZgJqECxg3uZyJwsnka0LMG0T_W-TcPGUM">
<meta name="robots" content="${seo.noindex ? 'noindex,follow' : 'index,follow,max-image-preview:large'}">
<link rel="canonical" href="${esc(canonical)}">
<meta property="og:locale" content="zh_HK">
<meta property="og:type" content="${esc(type)}">
<meta property="og:site_name" content="${esc(site.name)}">
<meta property="og:title" content="${esc(pageTitle)}">
<meta property="og:description" content="${esc(description)}">
<meta property="og:url" content="${esc(canonical)}">
${image ? `<meta property="og:image" content="${esc(image)}">` : ''}
${seo.publishedTime ? `<meta property="article:published_time" content="${esc(seo.publishedTime)}">` : ''}
${seo.author ? `<meta property="article:author" content="${esc(seo.author)}">` : ''}
${seo.section ? `<meta property="article:section" content="${esc(seo.section)}">` : ''}
<meta name="twitter:card" content="${image ? 'summary_large_image' : 'summary'}">
<meta name="twitter:title" content="${esc(pageTitle)}">
<meta name="twitter:description" content="${esc(description)}">
${image ? `<meta name="twitter:image" content="${esc(image)}">` : ''}
${jsonLd}
<link rel="manifest" href="/manifest.webmanifest">
<meta name="theme-color" media="(prefers-color-scheme: light)" content="#faf8f3"><meta name="theme-color" media="(prefers-color-scheme: dark)" content="#14110e"><script>try{var t=localStorage.getItem("theme");if(t)document.documentElement.dataset.theme=t;}catch(e){}</script>
<meta name="mobile-web-app-capable" content="yes">
<meta name="apple-mobile-web-app-capable" content="yes">
<meta name="apple-mobile-web-app-status-bar-style" content="default">
<meta name="apple-mobile-web-app-title" content="我的世界">
<link rel="apple-touch-icon" href="/icons/apple-touch-icon.png?v=2">
<link rel="icon" type="image/png" sizes="32x32" href="/icons/favicon-32.png?v=2">
<link rel="icon" type="image/png" sizes="192x192" href="/icons/icon-192.png?v=2">
<link rel="preconnect" href="https://fonts.googleapis.com">
<link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
<link href="https://fonts.googleapis.com/css2?family=Noto+Serif+TC:wght@400;600;900&family=Noto+Sans+TC:wght@400;700&display=swap" rel="stylesheet">
<style>${css}</style></head><body${playlist.length ? ' class="has-player"' : ''}>
${isHome ? `<div class="masthead">
<p class="kicker">LUKAS · STORY</p>
<h1>${esc(site.name)}</h1>
<p class="tagline">${esc(site.tagline)}</p>
<div class="dateline"><span>香港 · HONG KONG</span><span id="hk-date">${dateLine}</span></div>
</div><div class="rule-double"></div>` : ''}
<header><nav><a class="brand" href="/">${esc(site.name)}</a>
<a href="/#about">關於我</a><a href="/#posts">文章</a><a href="/#column">專欄</a>
<a href="/#posters">作品</a><a href="/#travel">影像</a><a class="submit-link" href="/submit.html">投稿</a><button id="theme-toggle" type="button" aria-label="切換深色或淺色模式">🌙 深色</button></nav></header>
${body}
<footer><div class="fname">${esc(site.name)}</div>
<div>${esc(site.tagline)} · © ${today.getFullYear()}</div></footer>
<div id="lightbox" onclick="this.style.display='none'"><img alt=""></div>${playerHtml}
<script>document.querySelectorAll('.gallery img').forEach(i=>i.onclick=()=>{const l=document.getElementById('lightbox');l.querySelector('img').src=i.src;l.style.display='flex'});</script>
<script>(function(){var b=document.getElementById('theme-toggle');function cur(){return document.documentElement.dataset.theme||(matchMedia('(prefers-color-scheme: dark)').matches?'dark':'light');}function label(){b.textContent=cur()==='dark'?'☀️ 淺色':'🌙 深色';}label();b.onclick=function(){var n=cur()==='dark'?'light':'dark';document.documentElement.dataset.theme=n;try{localStorage.setItem('theme',n);}catch(e){}label();};})();</script>
<script>if('serviceWorker' in navigator){window.addEventListener('load',function(){navigator.serviceWorker.register('/sw.js').catch(function(){});});}</script>
${isHome ? liveDateScript : ''}
</body></html>`;
};

const sectionHead = (no, id, zh, en) => `<div class="section-head" id="${id}"><span class="no">${no}</span><h2>${zh}</h2><span class="en">${en}</span></div>`;

const allCategories = [...new Set([...managedCategories, ...posts.map(p => p.category).filter(Boolean)])];
const catLink = c => `/?category=${encodeURIComponent(c)}#posts`;
const postCards = posts.map(p => `<div class="card${p.cover ? ' has-cover' : ''}" data-category="${esc(p.category || '')}">${p.cover ? `<a class="cover" href="/posts/${p.slug}.html"><img src="${esc(p.cover)}" alt="${esc(p.title)}" loading="lazy"></a>` : ''}<div class="card-body"><div class="meta">${p.category ? `<a href="${catLink(p.category)}">${esc(p.category)}</a> · ` : ''}<span class="author">文／${esc(p.author || 'Lukas')}</span> · ${esc(displayDate(p.date))}</div>
<h3><a href="/posts/${p.slug}.html">${esc(p.title)}</a></h3>${p.description ? `<p>${esc(p.description)}</p>` : ''}
<a class="readmore" href="/posts/${p.slug}.html">閱讀全文 →</a></div></div>`).join('');
const filterBar = allCategories.length ? `<div class="filters" id="post-filters">
<button class="chip active" data-filter="">全部</button>${allCategories.map(c =>
  `<button class="chip" data-filter="${esc(c)}">${esc(c)}</button>`).join('')}
</div>
<p id="post-empty" hidden>呢個分類暫時未有文章。</p>
<script>
document.addEventListener('DOMContentLoaded',function(){
  var chips=document.querySelectorAll('#post-filters .chip');
  var empty=document.getElementById('post-empty');
  var page=1,perPage=6,currentCat='';
  var pager=document.getElementById('post-pagination');
  function apply(cat){
    cat=String(cat==null?'':cat);currentCat=cat;
    var cards=[].slice.call(document.querySelectorAll('#post-grid .card')).filter(function(card){return !cat||String(card.dataset.category||'')===cat;});
    var pages=Math.max(1,Math.ceil(cards.length/perPage));if(page>pages)page=pages;
    document.querySelectorAll('#post-grid .card').forEach(function(card){card.hidden=true;});
    cards.slice((page-1)*perPage,page*perPage).forEach(function(card){card.hidden=false;});
    chips.forEach(function(chip){chip.classList.toggle('active',String(chip.dataset.filter||'')===cat);});
    if(empty)empty.hidden=cards.length>0;
    if(pager){pager.hidden=pages<=1;pager.querySelector('.page-info').textContent=page+' / '+pages;pager.querySelector('.prev').disabled=page<=1;pager.querySelector('.next').disabled=page>=pages;}
  }
  if(pager){pager.querySelector('.prev').onclick=function(){if(page>1){page--;apply(currentCat);document.getElementById('posts').scrollIntoView();}};pager.querySelector('.next').onclick=function(){page++;apply(currentCat);document.getElementById('posts').scrollIntoView();};}
  chips.forEach(function(chip){chip.onclick=function(){page=1;apply(chip.dataset.filter);};});
  var wanted=new URLSearchParams(location.search).get('category');
  apply(wanted||'');
});
</script>` : '';
const fanCards = columnItems.map(a => `<div class="card${a.image ? ' has-cover' : ''}">${a.image ? `<a class="cover" href="${esc(a.url)}" target="_blank" rel="noopener"><img src="${esc(a.image)}" alt="${esc(a.title)}" loading="lazy"></a>` : ''}<div class="card-body"><div class="meta">專欄${a.date ? ` · ${esc(a.date)}` : ''}</div>
<h3><a href="${esc(a.url)}" target="_blank" rel="noopener">${esc(a.title)}</a></h3>${a.description ? `<p>${esc(a.description)}</p>` : ''}
<a class="readmore" href="${esc(a.url)}" target="_blank" rel="noopener">閱讀全文 →</a></div></div>`).join('');
const gallery = items => `<div class="gallery">${items.filter(i => i.image).map(i => {
  const label = [i.title, i.caption].filter(Boolean).join(' — ');
  const img = `<div class="ph"><img src="${esc(i.image)}" alt="${esc(label)}" loading="lazy"></div>`;
  return `<figure>${i.url ? `<a href="${esc(i.url)}" target="_blank" rel="noopener">${img}</a>` : img}${label ? `<figcaption>${esc(label)}</figcaption>` : ''}</figure>`;
}).join('')}</div>`;
const emptyBox = '<div class="empty">敬請期待</div>';

const index = layout('首頁', `
<main>
${sectionHead('01', 'about', '關於我', 'ABOUT')}
<div class="about"><p>${esc(site.about)}</p></div>
${spotifyHtml}
${sectionHead('02', 'posts', '文章', 'STORIES')}
${filterBar}
${posts.length ? `<div class="grid" id="post-grid">${postCards}</div><div class="pagination" id="post-pagination" hidden><button class="prev" type="button">← 上一頁</button><span class="page-info"></span><button class="next" type="button">下一頁 →</button></div>` : emptyBox}
${sectionHead('03', 'column', '專欄', 'COLUMN')}
${columnItems.length ? `<div class="grid">${fanCards}</div>` : emptyBox}
${sectionHead('04', 'posters', '作品', 'WORKS')}
${workItems.length ? gallery(workItems) : emptyBox}
${sectionHead('05', 'travel', '影像', 'GALLERY')}
${galleryItems.length ? gallery(galleryItems) : emptyBox}
${sectionHead('06', 'submit', '投稿', 'SUBMIT')}
<div class="submit-cta">
<p>如果你也有故事想說，歡迎投稿，經站主批核後刊登。</p>
<p><a class="btn" href="/submit.html">我要投稿</a></p>
</div>
</main>`, true, {
  path: '/',
  description: site.about,
  jsonLd: {
    '@context': 'https://schema.org',
    '@type': 'WebSite',
    name: site.name,
    alternateName: site.tagline,
    url: SITE_URL + '/',
    inLanguage: 'zh-Hant-HK',
    description: excerpt(site.about),
    author: { '@type': 'Person', name: 'Lukas' }
  }
});
fs.writeFileSync(path.join(dist, 'index.html'), index);

for (const p of posts) {
  fs.writeFileSync(path.join(dist, 'posts', p.slug + '.html'), layout(p.title, `
<main><article>
${p.category ? `<p class="kicker"><a href="${catLink(p.category)}">${esc(p.category)}</a></p>` : ''}
<h1>${esc(p.title)}</h1>
<p class="meta"><span class="author">文／${esc(p.author || 'Lukas')}</span> · ${esc(displayDate(p.date))}</p>
${p.cover ? `<figure class="cover"><img src="${esc(p.cover)}" alt="${esc(p.title)}">${p.cover_credit ? `<figcaption>${p.cover_credit_url ? `<a href="${esc(p.cover_credit_url)}" target="_blank" rel="noopener">${esc(p.cover_credit)}</a>` : esc(p.cover_credit)}</figcaption>` : ''}</figure>` : ''}
${spotifyEmbed(p.spotify)}
<div class="body">${mdToHtml(p.body)}</div>
<a class="backlink" href="/#posts">← 返回文章列表</a></article></main>`, false, {
    path: '/posts/' + encodeURIComponent(p.slug) + '.html',
    description: p.description || excerpt(p.body),
    image: p.cover,
    type: 'article',
    publishedTime: isoDate(p.date),
    author: p.author || 'Lukas',
    section: p.category,
    jsonLd: {
      '@context': 'https://schema.org',
      '@type': 'BlogPosting',
      headline: p.title,
      description: excerpt(p.description || p.body),
      url: postUrl(p),
      mainEntityOfPage: postUrl(p),
      datePublished: isoDate(p.date),
      inLanguage: 'zh-Hant-HK',
      author: { '@type': 'Person', name: p.author || 'Lukas' },
      publisher: { '@type': 'Person', name: 'Lukas' },
      ...(p.cover ? { image: [absoluteUrl(p.cover)] } : {}),
      ...(p.category ? { articleSection: p.category } : {})
    }
  }));
}

fs.writeFileSync(path.join(dist, 'submit.html'), layout('投稿', `
<main><article>
<p class="kicker">SUBMIT</p>
<h1>投稿</h1>
<p class="meta">經站主批核後刊登</p>
<div class="body">
<p>歡迎投稿俾 ${esc(site.name)}。填好下面表格，撳「送出投稿」會開啟 GitHub 投稿頁，確認內容後送出；所有投稿經站主批核，先會刊登。</p>
</div>
<label>你嘅名字／筆名</label><input id="author" placeholder="例如：阿明">
<label>文章標題</label><input id="title" placeholder="文章標題">
<label>文章內容</label><textarea id="body" rows="14" placeholder="喺度寫你嘅文章……"></textarea>
<p style="text-align:center"><button class="btn" onclick="submitPost()">送出投稿</button></p>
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
</script></article></main>`, false, {
  path: '/submit.html',
  description: `投稿俾${site.name}，經站主批核後刊登。`,
  noindex: true
}));

const sitemapEntries = [
  { loc: SITE_URL + '/', lastmod: posts[0] ? displayDate(posts[0].date) : undefined },
  ...posts.map(p => ({ loc: postUrl(p), lastmod: displayDate(p.date) }))
];
const sitemap = `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${sitemapEntries.map(entry => `  <url><loc>${esc(entry.loc)}</loc>${entry.lastmod ? `<lastmod>${esc(entry.lastmod)}</lastmod>` : ''}</url>`).join('\n')}
</urlset>
`;
fs.writeFileSync(path.join(dist, 'sitemap.xml'), sitemap);
fs.writeFileSync(path.join(dist, 'robots.txt'), `User-agent: *
Allow: /
Disallow: /admin/
Disallow: /api/

Sitemap: ${SITE_URL}/sitemap.xml
`);

console.log('Built', posts.length, 'posts');
