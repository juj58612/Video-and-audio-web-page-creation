#!/usr/bin/env python3
"""由 Claude 版後台 (index.html) 產生獨立版 maker/index.html。
用法：python3 make_maker.py <Claude版 index.html> <輸出 maker/index.html>"""
import sys

src, out = sys.argv[1], sys.argv[2]
s = open(src, encoding='utf-8').read()

def rep(old, new, count=1):
    global s
    if old not in s:
        raise SystemExit('找不到要替換的文字：' + old[:60])
    s = s.replace(old, new, count)

rep('<title>影音網頁產生器</title>', '<title>影音網頁產生器（獨立版）</title>')
rep('</svg></b>影音網頁產生器</div>', '</svg></b>影音網頁產生器<small style="font-size:13px;font-weight:500;color:var(--mute);margin-left:6px">獨立版</small></div>')
rep('  <button id="delBtn" type="button">刪除</button>',
    '  <button id="delBtn" type="button">刪除</button>\n'
    '  <button id="expBtn" type="button" title="把目前這份設定（含輪播相片）存成一個檔案，可以備份、換電腦或傳給別人">匯出設定檔</button>\n'
    '  <button id="impBtn" type="button" title="打開別人給你或之前匯出的設定檔">匯入設定檔</button>\n'
    '  <input type="file" id="impFile" accept=".json,application/json" hidden>')
rep('設定會自動存在雲端，換電腦也看得到。',
    '設定會自動存在這台電腦的瀏覽器裡。要換電腦或給別人時，用上方的「匯出設定檔」。也可以先按「匯入設定檔」打開別人給你的檔案。')
rep('還是不滿意？在對話中把想要的感覺告訴 Claude（例如「今年主題是海洋」），設計定稿後會加進這裡。',
    '還是不滿意？可以把這套程式交給任何 AI（Claude、ChatGPT、Gemini…）請它在 sitegen.js 的 STYLES 裡加入新風格。')
rep('<p class="gh">放到 GitHub：在對話中跟 Claude 說「把〈這份網頁名稱〉推上 GitHub」，Claude 會讀取這裡的設定直接推送；或把 zip 解壓縮後到 repo 按「Add file → Upload files」上傳。放學校 IIS：解壓縮後把整個資料夾複製到網站目錄。</p>',
    '<p class="gh">放到 GitHub：把 zip 解壓縮後，到 repo 按「Add file → Upload files」上傳。放學校 IIS：解壓縮後把整個資料夾複製到網站目錄。</p>'
    '<p class="gh"><b>記得備份：</b>資料只存在這台電腦的這個瀏覽器裡。清除瀏覽器資料、換電腦或換瀏覽器都會看不到，做完請按上方「匯出設定檔」存一份。</p>'
    '<p class="gh">想把整套程式放到自己的電腦或網站：<a href="video-page-maker.zip" download>下載整套程式（zip）</a>，解壓縮後點兩下 index.html 就能用。</p>')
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
open(out, 'w', encoding='utf-8').write(s)
print('ok', out)
