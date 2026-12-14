#!/usr/bin/env python3
"""由 Claude 版後台 (index.html) 產生獨立版 maker/index.html。
用法：python3 make_maker.py <Claude版 index.html> <輸出 maker/index.html>"""
import sys

src, out = sys.argv[1], sys.argv[2]

TIP = """<div class="dlg" id="tipDlg" hidden><div role="dialog" aria-modal="true" aria-labelledby="tipT" class="guide">
<h3 id="tipT">今日提示：建議製作流程</h3>
<ol>
<li>相片與影片先在 Google 相簿做好相簿，並做好共享設定（知道連結的任何人都可以查看）。</li>
<li>在這個系統中設定，並在各活動按鈕分別貼上分享連結。</li>
<li><b>最後只要一個小小的網頁檔案就能分享：</b>完成製作後按「製作完成後，下載單一檔案（推薦）」，得到一個 index.html（輪播相片都包在裡面，通常不超過 7 MB），用 LINE、Email 傳給任何人，對方點兩下就能看到你的整個影音網頁。</li>
<li>想要有固定網址讓大家點，可以把這個檔案放到免費網站（按「申請免費網站」看教學）。</li>
<li>此系統可以當成個人的教學網站用（同樣只是將你在雲端硬碟或相片簿中的檔案做好連結即可），更厲害的人就會用此系統做好多個首頁，就可以變成複雜的網站了~。例如：先把「一年級」的首頁放上免費網站，再把它的網址貼到總首頁「一年級」按鈕的連結裡，就能一層一層串起來。科任老師走到哪都可以上網打開自己的教學網站上課。</li>
</ol>
<p class="small" style="margin-top:14px">這個提示每天第一次打開時會出現一次。</p>
<div class="bb"><button type="button" class="pri" id="tipClose">知道了，關閉</button></div>
</div></div>
"""

GUIDE = """<div class="dlg" id="guideDlg" hidden><div role="dialog" aria-modal="true" aria-labelledby="gT" class="guide">
<h3 id="gT">申請免費網站，放上你的影音網頁</h3>
<p>先在右邊按「製作完成後，下載單一檔案（推薦）」，或按「完成製作後下載網頁檔（zip）」並解壓縮。各活動的相片和影片放在 Google，不用上傳。</p>
<h4>方法一　Netlify Drop（最簡單，拖進去就好）</h4>
<ol>
<li>打開 <a href="https://app.netlify.com/drop" target="_blank" rel="noopener">app.netlify.com/drop</a>。</li>
<li>把<b>解壓縮後的整個資料夾</b>拖進畫面中間的框框。（用單一檔案的話：新建一個資料夾，把 index.html 放進去，再拖這個資料夾。）</li>
<li>幾秒後會出現一個結尾是 <b>.netlify.app</b> 的網址，點開就能看到你的網頁。</li>
<li><b>一定要認領：</b>沒有註冊認領的網站，很快就會被自動刪除。按畫面上的認領（Claim）或註冊，可以用 Google 帳號或 Email 免費註冊，網址就會一直保留。</li>
<li>以後要更新：登入 Netlify，點你的網站 → Deploys，把新的資料夾拖到下方的拖放區即可，網址不變。</li>
<li>網址名稱是亂數，可以在網站設定（Site configuration）裡改成好記的名字。</li>
</ol>
<h4>方法二　GitHub Pages（步驟較多，適合每年都放同一個地方）</h4>
<ol>
<li>到 <a href="https://github.com/signup" target="_blank" rel="noopener">github.com</a> 免費註冊帳號。</li>
<li>右上角「＋」→ New repository，取個英文名字（例如 sports-day），選 <b>Public</b>，按 Create repository。</li>
<li>在 repository 裡按「uploading an existing file」或「Add file → Upload files」，把解壓縮後資料夾<b>裡面的</b> index.html 和 images 資料夾一起拖進去，按 Commit changes。</li>
<li>到 Settings → 左側 Pages → Source 選「Deploy from a branch」→ Branch 選 main → Save。</li>
<li>等 1～2 分鐘，網址會是 <b>https://你的帳號.github.io/repository名稱/</b>。</li>
<li>以後要更新：再上傳一次，同名檔案會被取代。</li>
</ol>
<h4>學校網站（IIS）</h4>
<p>請學校網管把整個資料夾複製到網站目錄即可。</p>
<p class="warn">提醒：這些免費網站都是公開的，知道網址的人都看得到。有學生正面相片時，請依學校規定確認。</p>
<div class="bb"><button type="button" class="pri" id="guideClose">知道了</button></div>
</div></div>
"""

s = open(src, encoding='utf-8').read()

def rep(old, new, count=1):
    global s
    if old not in s:
        raise SystemExit('找不到要替換的文字：' + old[:60])
    s = s.replace(old, new, count)

rep('<title>興南國小影音網頁產生器</title>', '<title>興南國小影音網頁產生器（獨立版）</title>\n<link rel="manifest" href="manifest.webmanifest"><meta name="theme-color" content="#1e5fd0"><link rel="icon" href="icon-192.png"><link rel="apple-touch-icon" href="icon-192.png">')
rep('</svg></b>興南國小影音網頁產生器<span style="font-size:8pt;color:#b0b0b0;margin-left:6px;font-weight:400">juj製作</span></div>', '</svg></b>興南國小影音網頁產生器<small style="font-size:13px;font-weight:500;color:var(--mute);margin-left:6px">獨立版<span style="font-size:8pt;color:#b0b0b0;margin-left:6px;font-weight:400">juj製作</span></small></div>')
rep('  <button id="delBtn" type="button">刪除</button>',
    '  <button id="delBtn" type="button">刪除</button>\n'
    '  <button id="expBtn" type="button" title="把目前這份設定（含輪播相片）存成一個檔案，可以備份、換電腦或傳給別人">匯出設定檔</button>\n'
    '  <button id="impBtn" type="button" title="打開別人給你或之前匯出的設定檔">匯入設定檔</button>\n'
    '  <input type="file" id="impFile" accept=".json,application/json" hidden>')
rep('<p class="hint" style="font-size:16px">建立時可以選範本（運動會、校慶、畢業典禮或空白），會先放好常見的活動項目和工作人員職稱，你再改成實際內容。設定會自動存在雲端，換電腦也看得到。</p>',
    '<div class="hint" style="font-size:16px;text-align:left;max-width:640px;margin:0 auto 18px;line-height:1.8"><ol style="padding-left:22px;margin:0">'
    '<li>建立時可以選範本（運動會、校慶、畢業典禮或空白），你再改成實際按鈕內容。設定會自動存在這台電腦的瀏覽器裡。要換電腦或給別人時，用上方的「匯出設定檔」。也可以先按「匯入設定檔」打開別人給你的檔案。</li>'
    '<li>此產生器的作用是：將相片簿與影片放在例如 Google 相簿，並設定好可分享瀏覽及取得網址權限後，到此系統上各按鈕去貼上連結網址，如此就快速做好一個影音網頁，且首頁自動輪播相片。</li>'
    '<li>完成製作後，輸出時選擇「下載單一檔案」，就能只以一個檔案（index.html，通常不超過 7 MB）的方式傳給別人，方便又小。</li>'
    '</ol></div>')
rep('還是不滿意？在對話中把想要的感覺告訴 Claude（例如「今年主題是海洋」），設計定稿後會加進這裡。',
    '還是不滿意？可以把這套程式交給任何 AI（Claude、ChatGPT、Gemini…）請它在 sitegen.js 的 STYLES 裡加入新風格。')
rep('<p class="gh">放到 GitHub：在對話中跟 Claude 說「把〈這份網頁名稱〉推上 GitHub」，Claude 會讀取這裡的設定直接推送；或把 zip 解壓縮後到 repo 按「Add file → Upload files」上傳。放學校 IIS：解壓縮後把整個資料夾複製到網站目錄。</p>',
    '<p class="gh"><b>給其他製作者：</b>下載的 zip 解壓縮後就是一個完整的網站資料，把它整個上傳到網站空間或傳給別人就完成了。</p>'
    '<button type="button" id="guideBtn" style="width:100%;margin:4px 0 10px">還沒有網站？申請免費網站（教學）</button>'
    '<p class="gh">下載此影音製作程式在電腦上使用：<a href="https://juj58612.github.io/Video-and-audio-web-page-creation/maker/video-page-maker.zip" download>下載整套程式（zip）</a>，解壓縮後點兩下 index.html 就能用。</p>'
    '<div class="gh"><b>建議製作流程：</b><ol style="margin:4px 0 0;padding-left:20px">'
    '<li>相片與影片先在 Google 相簿做好相簿，並做好共享設定（知道連結的任何人都可以查看）。</li>'
    '<li>在這個系統中設定，並在各活動按鈕分別貼上分享連結。</li>'
    '<li><b>最後只要一個小小的網頁檔案就能分享：</b>完成製作後按「製作完成後，下載單一檔案（推薦）」，得到一個 index.html（輪播相片都包在裡面，通常不超過 7 MB），用 LINE、Email 傳給任何人，對方點兩下就能看到你的整個影音網頁。</li>'
    '<li>想要有固定網址讓大家點，可以把這個檔案放到免費網站（按「申請免費網站」看教學）。</li>'
    '<li>此系統可以當成個人的教學網站用（同樣只是將你在雲端硬碟或相片簿中的檔案做好連結即可），更厲害的人就會用此系統做好多個首頁，就可以變成複雜的網站了~。例如：先把「一年級」的首頁放上免費網站，再把它的網址貼到總首頁「一年級」按鈕的連結裡，就能一層一層串起來。科任老師走到哪都可以上網打開自己的教學網站上課。</li>'
    '</ol></div>')
rep('<div class="dlg" id="dlg" hidden>', GUIDE + TIP + '<div class="dlg" id="dlg" hidden>')
rep('<script src="https://cdnjs.cloudflare.com/ajax/libs/jszip/3.10.1/jszip.min.js"></script>', '<script src="./lib/jszip.min.js"></script>')
rep('<script src="https://cdnjs.cloudflare.com/ajax/libs/Sortable/1.15.2/Sortable.min.js"></script>', '<script src="./lib/Sortable.min.js"></script>')
rep('<script src="./sitegen.js"></script>', '<script src="./sitegen.js"></script>\n<script src="./local-store.js"></script>')
for a, b in [
    ("'未連上雲端，資料不會保存'", "'這個瀏覽器無法保存資料'"),
    ("setStatus('未連上雲端')", "setStatus('這個瀏覽器無法保存資料')"),
    ("'雲端回應較慢…'", "'讀取較慢…'"),
    ("'讀取雲端失敗，請重新整理'", "'讀取資料失敗，請重新整理'"),
    ("setStatus('連線雲端中…')", "setStatus('讀取中…')"),
    ('這份設定會從雲端刪除，無法復原。', '這份設定會從這台電腦刪除，無法復原（建議先匯出設定檔備份）。'),
    ('目前無法上傳相片（需要以編輯者身分在 Claude 中開啟）。', '這個瀏覽器無法保存相片，請改用 Chrome、Edge 或 Safari。'),
    ('這個畫面無法下載檔案（請在 Claude 中以擁有者身分開啟）。', '這個瀏覽器無法下載檔案。'),
]:
    s = s.replace(a, b)

handlers = r'''
/* ---------- 安裝成桌面程式（瀏覽器安裝） ---------- */
{ let bip = null;
  window.addEventListener('beforeinstallprompt', e => { e.preventDefault(); bip = e; });
  window.addEventListener('appinstalled', () => { $('#instBtn').textContent = '已安裝成桌面程式'; });
  $('#instBtn').onclick = async () => {
    if (bip) { bip.prompt(); try { await bip.userChoice; } catch (e) {} bip = null; return; }
    if (!location.protocol.startsWith('http')) { info('安裝成桌面程式', '這是從資料夾點兩下打開的版本，無法安裝。請改用網址版 https://juj58612.github.io/Video-and-audio-web-page-creation/maker/ 打開，再按這個按鈕。'); return; }
    if (window.matchMedia && matchMedia('(display-mode: standalone)').matches) { info('安裝成桌面程式', '你現在已經是在桌面程式裡使用了。'); return; }
    info('安裝成桌面程式', 'Chrome 或 Edge：按網址列右側的「安裝」小圖示，或從右上角「⋮／…」選單找「安裝」或「將網頁安裝為應用程式」。Mac 的 Safari：選單列「檔案 → 加入 Dock」。手機或平板：用分享選單的「加入主畫面」。');
  };
  if (location.protocol.startsWith('http') && 'serviceWorker' in navigator) navigator.serviceWorker.register('sw.js').catch(() => {});
}
/* ---------- 建議製作流程：每天第一次打開時提示（有舊作品時放進開始畫面） ---------- */
{ const d = new Date(), today = d.getFullYear() + '-' + (d.getMonth() + 1) + '-' + d.getDate();
  let seen = ''; try { seen = localStorage.getItem('vgen-tip-day') || ''; } catch (e) {}
  const mark = () => { try { localStorage.setItem('vgen-tip-day', today); } catch (e) {} };
  window.vgTip = {
    empty() { if (seen !== today) { $('#tipDlg').hidden = false; setTimeout(() => $('#tipClose').focus(), 50); } },
    start() { $('#stTip').open = seen !== today; mark(); }
  };
  $('#tipClose').addEventListener('click', () => { $('#tipDlg').hidden = true; mark(); });
}
$('#guideBtn').addEventListener('click', () => { $('#guideDlg').hidden = false; $('#guideClose').focus(); });
$('#guideClose').addEventListener('click', () => { $('#guideDlg').hidden = true; });

/* ---------- 匯出／匯入設定檔（獨立版） ---------- */
$('#expBtn').addEventListener('click', async () => {
  if (!cur) return;
  setStatus('匯出中…');
  try {
    const blob = await LocalVG.exportEvent(cur);
    const fn = (label(cur).replace(/[^\p{L}\p{N} ._-]/gu, '').trim() || '影音網頁') + ' 設定檔.json';
    await LocalVG.downloads.save({ filename: fn, data: blob });
    setStatus('已匯出「' + fn + '」');
  } catch (e) { setStatus('匯出失敗'); }
});
$('#impBtn').addEventListener('click', () => $('#impFile').click());
$('#impFile').addEventListener('change', async e => {
  const f = e.target.files[0]; e.target.value = ''; if (!f) return;
  setStatus('匯入中…');
  try {
    const ev = normalize(await LocalVG.importFile(f, newId()));
    useEv(ev); setStatus('已匯入「' + label(ev) + '」');
  } catch (er) { setStatus(er && er.message ? er.message : '匯入失敗'); }
});
'''
rep('/* ---------- 啟動 ---------- */', handlers + '\n/* ---------- 啟動 ---------- */')
rep("['#evSel', '#copyBtn', '#delBtn'].forEach(s => $(s).disabled = !cur);",
    "['#evSel', '#copyBtn', '#delBtn', '#expBtn'].forEach(s => $(s).disabled = !cur);")
rep('.dlg h3{margin:0 0 8px;font-size:18px}', '.dlg>div.guide{max-width:640px;max-height:88vh;overflow:auto}.guide h4{margin:18px 0 6px;font-size:16px}.guide ol{margin:0;padding-left:22px;line-height:1.75;font-size:14px}.guide p{font-size:14px}.guide .warn{color:#b45309;margin-top:14px}\n.dlg h3{margin:0 0 8px;font-size:18px}')
rep('<!--START_EXTRA-->', '<details class="stTip" id="stTip" style="margin-top:16px;border-top:1px solid var(--line);padding-top:10px"><summary style="cursor:pointer;font-weight:600">建議製作流程</summary><ol style="margin:8px 0 0;padding-left:22px;line-height:1.75;font-size:14px">'
  '<li>相片與影片先在 Google 相簿做好相簿，並做好共享設定（知道連結的任何人都可以查看）。</li>'
  '<li>在這個系統中設定，並在各活動按鈕分別貼上分享連結。</li>'
  '<li><b>最後只要一個小小的網頁檔案就能分享：</b>完成製作後按「製作完成後，下載單一檔案（推薦）」，得到一個 index.html（輪播相片都包在裡面，通常不超過 7 MB），用 LINE、Email 傳給任何人，對方點兩下就能看到你的整個影音網頁。</li>'
  '<li>想要有固定網址讓大家點，可以把這個檔案放到免費網站（按「申請免費網站」看教學）。</li><li>此系統可以當成個人的教學網站用（同樣只是將你在雲端硬碟或相片簿中的檔案做好連結即可），更厲害的人就會用此系統做好多個首頁，就可以變成複雜的網站了~。例如：先把「一年級」的首頁放上免費網站，再把它的網址貼到總首頁「一年級」按鈕的連結裡，就能一層一層串起來。科任老師走到哪都可以上網打開自己的教學網站上課。</li></ol></details>')
open(out, 'w', encoding='utf-8').write(s)
print('ok', out)
