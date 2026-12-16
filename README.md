# Lukas.story

個人網站（內容敬請期待），連投稿入口。
GitHub + Vercel 免費托管，Decap CMS 後台自己出文，唔使用 Supabase。

## 部署到 Vercel（一次性，Lukas 本人做）

1. 去 https://vercel.com 登入 → Add New Project → Import `lukas-hk/lukas-portfolio`
2. Framework Preset 揀 Other，Build Command 同 Output Directory 用 repo 入面 `vercel.json` 預設（`npm run build` / `dist`），唔使改
3. Deploy。完成後網站地址預計係 `https://lukas-story.vercel.app`（如果俾人用咗，Vercel 會俾另一個名，記得同步改 `admin/config.yml` 嘅 `base_url`）
4. 唔好開啟 Vercel 數據訓練相關選項（跟之前球神設定一樣）

## 開通後台登入（一次性，Lukas 本人做）

後台用 GitHub 登入，需要一個 GitHub OAuth App：

1. GitHub → Settings → Developer settings → OAuth Apps → New OAuth App
2. Application name：`Lukas Portfolio CMS`
3. Homepage URL：`https://lukas-story.vercel.app`
4. Authorization callback URL：`https://lukas-story.vercel.app/api/callback`
5. 建立後抄低 Client ID，撳 Generate a new client secret 抄低 Client Secret
6. Vercel → Project → Settings → Environment Variables，加兩個：
   - `GITHUB_OAUTH_CLIENT_ID`
   - `GITHUB_OAUTH_CLIENT_SECRET`
7. Redeploy 一次，之後去 `https://lukas-story.vercel.app/admin/` 用 GitHub 登入就入到後台

## 自己出文

入 `/admin/` → 文章 → New 文章 → 填標題、作者（預設 Lukas）、日期、分類、簡介、封面圖片（可留空）、文章音樂（Spotify，可留空）、內容 → Publish。
Decap 會將文章存入 GitHub repo，Vercel 自動重新部署，約一分鐘後網站更新。作者名會以「文／作者名」顯示喺首頁文章卡片同文章頁標題下面；投稿文章可以喺後台將作者改做投稿者個名。
「網站設定」入面可以改關於我同音樂；專欄、作品、影像喺後台左邊有獨立項目。

## 專欄、作品、影像

後台左邊有獨立項目，唔使入「網站設定」搵：

- **專欄**：左邊「專欄」→ New 專欄文章 → 填標題、日期、連結，簡介同圖片可留空 → Save → 狀態改 Ready → Publish now。網站「專欄」欄目會顯示卡片，撳標題去你填嘅連結。
- **作品**：左邊「作品」→ New 作品 → 填標題、上載圖片，說明、連結、日期可留空 → Save → Ready → Publish now。網站「作品」欄目會顯示。
- **影像**：左邊「影像」→ New 影像 → 填標題、上載相片，說明同日期可留空 → Save → Ready → Publish now。網站「影像」欄目會顯示，訪客撳相可以放大。

每加一項都係獨立一條，之後可以喺後台左邊揀返嗰項修改或者刪除。約一分鐘後網站更新。

## 文章分類／主題

分類喺後台自己管理，唔使改 code：

1. 入 `/admin/` → 左邊「分類」→ New 分類 → 填分類名稱（例如：音樂、旅行）→ Save → 狀態改 Ready → Publish now
2. 之後寫文章嗰陣，「分類」欄就會有下拉清單，揀返啱嘅分類
3. 網站文章區頂部會出現分類掣，訪客撳分類就可以篩選嗰個主題嘅文章；文章入面嘅分類名都可以撳

注意：分類改名之後，舊文章唔會自動跟住改，要逐篇重新揀過新分類名。分類清單一開始係空嘅，自己喺後台加。

## 背景音樂播放器

歌喺後台自己加，唔使改 code：

1. 入 `/admin/` →「網站設定」→「基本資料」→ 拉到最底「背景音樂」→ Add 背景音樂
2. 填歌名、歌手（可留空），再上載 mp3 檔案，或者貼 mp3 直連網址（二揀一，唔好兩個都填）
3. 可以 Add 多幾首，變成歌單；Save → 狀態改 Ready → Publish now，約一分鐘後網站更新

網站左下角會出現播放器：訪客撳播放先會播（瀏覽器唔俾自動播放），多過一首歌會有上一首／下一首，播完自動去下一首。未加歌嗰陣播放器唔會出現。

## Spotify 音樂

入 `/admin/` →「網站設定」→「基本資料」→「Spotify 音樂」，貼 Spotify 歌／專輯／歌單連結 → Save → 狀態改 Ready → Publish now，約一分鐘後首頁「關於我」下面會出現 Spotify 播放器。留空就唔顯示。同 mp3 背景音樂播放器可以並存，互不影響。

每篇文章亦可以有自己嘅音樂：入 `/admin/` →「文章」→ 揀文章 →「文章音樂（Spotify）」貼 Spotify 歌／專輯／歌單連結 → Save → 狀態改 Ready → Publish now，約一分鐘後嗰篇文章頁會出現播放器。留空就唔顯示，唔影響其他文章或者首頁音樂。

### 由副歌播

如果 Spotify 連結係單曲，可以喺「Spotify 音樂」下面嘅「Spotify 副歌開始（秒）」填副歌開始嘅秒數（例如副歌喺 1 分 05 秒就填 `65`），首頁播放器下面就會出現「▶ 由副歌播」掣，訪客撳落去會跳去副歌先播。留空或者填 `0` 就唔顯示個掣，照常由頭播；專輯／歌單連結唔適用，個掣唔會出現。想微調就改秒數再 Publish，唔使改 code。

而家首歌《你叫我譯一首德國歌詞》填咗 `63` 秒：同步歌詞顯示副歌「祈求風和雨」喺 1:03.9 開始，填 63 係預早少少入，唔會切走第一粒字。覺得早咗／遲咗，喺後台加減幾秒就得。

## 投稿批核

訪客喺網站「投稿」頁填表，送出後會去 GitHub 開一個標籤「投稿」嘅 Issue。
Lukas 喺 GitHub repo 嘅 Issues 度睇投稿：啱用就將內容貼入後台出文，唔啱就 close 個 issue。
投稿唔會自動刊登，全部經站主批核。

## 本地預覽

```bash
npm run build
npx serve dist
```

## 加入主畫面（PWA）

網站已支援 PWA，訪客可以將網站加入手機主畫面，之後撳圖示全螢幕開啟，好似 app 咁，唔使經 App Store，免費。

- iPhone（Safari）：開網站 → 撳下面「分享」掣 → 拉落去揀「加入主畫面」→「加入」。主畫面會出現「世」字圖示，名叫「我的世界」。
- Android（Chrome）：開網站 → 撳右上角「⋮」→「加入主畫面」或者「安裝應用程式」→ 確認。

圖示檔案喺 `public/icons/`，設定喺 `public/manifest.webmanifest`，離線快取喺 `public/sw.js`。
