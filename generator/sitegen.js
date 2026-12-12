/* 影音網頁產生器：把設定轉成首頁 HTML（瀏覽器與 Node 共用） */
var SiteGen = (function () {
  function esc(s) {
    return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
    });
  }
  function okUrl(u) { return /^https:\/\/\S+$/i.test(String(u || '').trim()); }
  function linkKind(u) {
    u = String(u || '').trim();
    if (!u) return { label: '未填，按鈕不顯示', ok: false, empty: true };
    if (!okUrl(u)) return { label: '網址需以 https:// 開頭', ok: false, empty: false };
    if (/photos\.app\.goo\.gl|photos\.google\.com/i.test(u)) return { label: '✓ Google 相簿', ok: true };
    if (/drive\.google\.com/i.test(u)) return { label: '✓ Google 雲端硬碟', ok: true };
    if (/youtu\.?be/i.test(u)) return { label: '✓ YouTube', ok: true };
    return { label: '✓ 網址', ok: true };
  }
  function fmtDate(d) {
    if (!/^\d{4}-\d{2}-\d{2}$/.test(d || '')) return '';
    var p = d.split('-').map(Number);
    var w = '日一二三四五六'.charAt(new Date(p[0], p[1] - 1, p[2]).getDay());
    return p[0] + '.' + p[1] + '.' + p[2] + '（' + w + '）';
  }

  var STYLES = {
    A: { name: 'A 活力彩虹', font: 'Noto+Sans+TC:wght@400;700;900', empty: '#F6C9A8' },
    B: { name: 'B 熱血競技', font: 'Bebas+Neue&family=Noto+Sans+TC:wght@400;700;900', empty: '#2A3442' },
    C: { name: 'C 清新校園', font: 'Noto+Sans+TC:wght@400;500;700&family=Noto+Serif+TC:wght@700;900', empty: '#CFE5D7' }
  };
  var FX = { fade: '淡入淡出', zoom: '放大切換', slide: '左右滑動', collage: '拼貼輪播', drift: '慢速推移' };
  var A_COLORS = ['#C2410C', '#A16207', '#15803D', '#1D5FC2', '#7C3AED'];

  function pct(x) { return (Math.round(x * 1000) / 1000) + '%'; }

  function carouselCSS(n, fx) {
    var per = 5, fadeT = 0.9, T = n * per;
    if (n <= 1) return '.sl{opacity:1}';
    var a = pct(fadeT / T * 100), b = pct(per / T * 100), c = pct((per + fadeT) / T * 100);
    var from = 'none', mid = 'none', to = 'none';
    if (fx === 'zoom') { from = 'scale(1.12)'; mid = 'scale(1)'; to = 'scale(1)'; }
    if (fx === 'slide') { from = 'translateX(8%)'; mid = 'translateX(0)'; to = 'translateX(-8%)'; }
    if (fx === 'drift') { from = 'scale(1.06) translate(0,0)'; mid = 'scale(1.16) translate(-2%,-2%)'; to = 'scale(1.17) translate(-2%,-2%)'; }
    var kf = '@keyframes sl{0%{opacity:0;transform:' + from + '}' + a + '{opacity:1}' + b + '{opacity:1;transform:' + mid + '}' + c + '{opacity:0;transform:' + to + '}100%{opacity:0;transform:' + to + '}}';
    var css = '.sl{opacity:0;animation:sl ' + T + 's linear infinite}' + kf;
    for (var i = 0; i < n; i++) css += '.sl' + i + '{animation-delay:' + (i * per) + 's}';
    if (fx === 'collage') {
      css += '.tile:nth-child(2) .sl{animation-delay:calc(var(--d) - 1.6s)}.tile:nth-child(3) .sl{animation-delay:calc(var(--d) - 3.2s)}';
    }
    css += '@media (prefers-reduced-motion:reduce){.sl{animation:none;opacity:0}.sl0{opacity:1}}';
    return css;
  }

  function slidesHTML(srcs, fx, emptyColor) {
    if (!srcs.length) return '<div class="sl sl0" style="background:' + emptyColor + '"></div>';
    function one(i, img) { return '<div class="sl sl' + i + '" style="--d:' + (i * 5) + 's;background-image:url(&quot;' + esc(srcs[img]) + '&quot;)"></div>'; }
    if (fx === 'collage') {
      var t = '';
      for (var k = 0; k < 3; k++) {
        var s = '';
        for (var i = 0; i < srcs.length; i++) s += one(i, (i + k) % srcs.length);
        t += '<div class="tile">' + s + '</div>';
      }
      return '<div class="tiles">' + t + '</div>';
    }
    var h = '';
    for (var j = 0; j < srcs.length; j++) h += one(j, j);
    return h;
  }

  var ICON_CAM = '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><path d="M4 8h3l2-3h6l2 3h3v11H4z"/><circle cx="12" cy="13" r="3.5"/></svg>';
  var ICON_PLAY = '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><circle cx="12" cy="12" r="9"/><path d="M10 8.5v7l6-3.5z"/></svg>';

  function cardsHTML(ev) {
    var list = (ev.activities || []).filter(function (a) {
      return a.name && (okUrl(a.photo) || okUrl(a.video));
    });
    if (!list.length) return '<p class="none">影音整理中，敬請期待。</p>';
    return list.map(function (a, i) {
      var num = (i + 1 < 10 ? '0' : '') + (i + 1);
      var btns = '';
      if (okUrl(a.photo)) btns += '<a class="bt bp" href="' + esc(a.photo.trim()) + '" target="_blank" rel="noopener">' + ICON_CAM + '相片</a>';
      if (okUrl(a.video)) btns += '<a class="bt bv" href="' + esc(a.video.trim()) + '" target="_blank" rel="noopener">' + ICON_PLAY + '影片</a>';
      return '<div class="card" style="--c:' + A_COLORS[i % A_COLORS.length] + '"><div class="num">' + num + '</div><div class="cb"><div class="nm">' + esc(a.name) + '</div><div class="bts">' + btns + '</div></div></div>';
    }).join('');
  }

  function staffHTML(ev) {
    var list = (ev.staff || []).filter(function (s) { return s.role && s.names; });
    if (!list.length) return '';
    return '<section class="staff"><div class="sw"><h2>工作人員</h2><div class="sl-list">' +
      list.map(function (s) { return '<div class="st"><span class="r">' + esc(s.role) + '</span><span class="n">' + esc(s.names) + '</span></div>'; }).join('') +
      '</div></div></section>';
  }

  var BASE = '*{box-sizing:border-box}body{margin:0}img{max-width:100%}' +
    '.hero{position:relative;overflow:hidden}.sl,.tiles{position:absolute;inset:0}.sl{background-size:cover;background-position:center}' +
    '.tiles{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:6px}.tile{position:relative;overflow:hidden}' +
    '.wrap{max-width:1120px;margin:0 auto;padding:0 24px}.grid{display:grid;grid-template-columns:repeat(auto-fill,minmax(200px,1fr));gap:22px}.card{overflow:hidden}' +
    '.bts{display:flex;gap:10px}.bt{flex:1;min-height:44px;display:flex;align-items:center;justify-content:center;gap:6px;font-weight:700;font-size:16px;text-decoration:none}' +
    '.sl-list{display:flex;flex-wrap:wrap;gap:12px 40px}.none{font-size:18px}' +
    '@media(max-width:600px){.hero{min-height:480px}}';

  var CSS = {
    A: 'body{background:#FFF8EC;color:#1D2A44;font-family:"Noto Sans TC",sans-serif}' +
      '.hero{background:#1D2A44}.ov{position:absolute;inset:0;background:rgba(29,42,68,.42)}' +
      '.rb{position:absolute;left:0;right:0;bottom:0;height:18px;display:flex}.rb i{flex:1}' +
      '.hc{position:relative;height:100%;display:flex;flex-direction:column;justify-content:flex-end;gap:16px;padding-bottom:72px}' +
      '.badge{align-self:flex-start;background:#FFC531;color:#1D2A44;font-weight:700;font-size:18px;padding:8px 18px;border-radius:999px}' +
      'h1{margin:0;font-size:84px;line-height:1.1;font-weight:900;color:#fff;letter-spacing:2px}.sub{margin:0;font-size:22px;color:#fff;font-weight:700}' +
      'main{padding:72px 0 40px}main h2{margin:0 0 8px;font-size:36px;font-weight:900}.lead{margin:0 0 32px;font-size:17px;color:#4a5570}' +
      '.card{background:#fff;border:3px solid #1D2A44;border-radius:20px;box-shadow:6px 6px 0 #1D2A44}' +
      '.num{height:64px;background:var(--c);display:flex;align-items:center;padding:0 20px;font-size:28px;font-weight:900;color:#fff}' +
      '.cb{padding:20px;display:flex;flex-direction:column;gap:16px}.nm{font-size:22px;font-weight:900;line-height:1.35}' +
      '.bt{border-radius:12px}.bp{background:#C2410C;color:#fff}.bv{background:#fff;color:#1D5FC2;border:2px solid #1D5FC2}.bt:hover{transform:translate(-2px,-2px)}' +
      '.staff{padding:32px 0 72px}.sw{max-width:1072px;margin:0 auto;background:#fff;border:3px dashed #C2410C;border-radius:20px;padding:32px}.staff h2{margin:0 0 20px;font-size:26px;font-weight:900}.st .r{font-weight:700;margin-right:12px}' +
      'footer{background:#1D2A44;color:#fff;text-align:center;padding:24px;font-size:15px}',
    B: 'body{background:#0E1116;color:#fff;font-family:"Noto Sans TC",sans-serif}' +
      '.ov{position:absolute;inset:0;background:rgba(14,17,22,.62)}' +
      '.stripe{position:absolute;right:-120px;top:-60px;width:340px;height:140%;background:#FF4D2E;transform:rotate(18deg);opacity:.9}.stripe2{right:250px;width:36px;background:#fff;opacity:.85}' +
      '.hc{position:relative;height:100%;display:flex;flex-direction:column;justify-content:flex-end;gap:12px;padding-bottom:80px}' +
      '.en{font-family:"Bebas Neue",sans-serif;font-size:40px;letter-spacing:6px;color:#FF4D2E}' +
      'h1{margin:0;font-size:92px;line-height:1.05;font-weight:900;font-style:italic}' +
      '.meta{display:flex;flex-wrap:wrap;gap:12px;align-items:center;margin-top:12px}.badge{background:#fff;color:#0E1116;font-weight:900;font-size:18px;padding:8px 16px;transform:skewX(-12deg)}.sub{font-size:20px;font-weight:700}' +
      '.bar{position:absolute;left:0;right:0;bottom:0;height:6px;background:#FF4D2E}' +
      'main{padding:72px 0 40px}main h2{margin:0 0 32px;font-size:40px;font-weight:900;font-style:italic}.lead{display:none}' +
      '.card{background:#171C24;border:2px solid #2A313C;border-radius:6px;padding:24px 20px}.card:hover{border-color:#FF4D2E}' +
      '.num{font-family:"Bebas Neue",sans-serif;font-size:64px;line-height:.9;color:#FF4D2E}.cb{display:flex;flex-direction:column;gap:14px;margin-top:14px}.nm{font-size:22px;font-weight:900;font-style:italic;line-height:1.35}' +
      '.bt{border-radius:4px;font-weight:900}.bp{background:#FF4D2E;color:#0E1116}.bv{border:2px solid #fff;color:#fff}' +
      '.staff{padding:32px 0 72px}.sw{max-width:1072px;margin:0 auto;border-top:2px solid #2A313C;padding-top:32px}.staff h2{margin:0 0 20px;font-size:22px;font-style:italic}.st{display:flex;flex-direction:column}.st .r{font-size:14px;color:#9AA4B2}.st .n{font-size:18px;font-weight:700}' +
      'footer{background:#FF4D2E;color:#0E1116;text-align:center;padding:20px;font-size:15px;font-weight:700}',
    C: 'body{background:#F3F8F4;color:#1F3A2E;font-family:"Noto Sans TC",sans-serif}' +
      '.top{max-width:1180px;margin:0 auto;padding:56px 24px 64px;display:flex;flex-wrap:wrap;align-items:center;gap:48px}' +
      '.tx{flex:1 1 440px;display:flex;flex-direction:column;gap:20px}.badge{font-size:16px;font-weight:700;color:#22694C;letter-spacing:2px}' +
      'h1{margin:0;font-family:"Noto Serif TC",serif;font-size:64px;line-height:1.15;font-weight:900}.sub{margin:0;font-size:19px;line-height:1.7;color:#3F5A4D}.date{font-size:17px;font-weight:500}' +
      '.hero{flex:1 1 440px;border-radius:32px;background:#DCEBE1}' +
      'main{background:#fff;border-radius:40px 40px 0 0;padding:64px 0 40px}main h2{margin:0 0 8px;font-family:"Noto Serif TC",serif;font-size:34px;font-weight:900}.lead{margin:0 0 32px;font-size:17px;color:#3F5A4D}' +
      '.card{background:#F3F8F4;border-radius:24px;padding:24px}.num{display:inline-flex;width:44px;height:44px;border-radius:50%;background:#22694C;color:#fff;align-items:center;justify-content:center;font-weight:700}' +
      '.card{display:grid;grid-template-columns:44px minmax(0,1fr);gap:14px 12px;align-content:start}.cb{display:contents}.nm{grid-column:2;align-self:center;font-size:20px;font-weight:700;line-height:1.35}.bts{grid-column:1/-1;flex-direction:column}' +
      '.bt{border-radius:999px}.bp{background:#22694C;color:#fff}.bv{background:#fff;color:#1F5F8B;border:2px solid #1F5F8B}' +
      '.staff{background:#fff;padding:8px 0 72px}.sw{max-width:1120px;margin:0 auto;padding:0 24px}.staff h2{font-family:"Noto Serif TC",serif;font-size:24px;margin:0 0 16px}.sl-list{gap:12px}.st{background:#F3F8F4;border-radius:999px;padding:10px 20px}.st .r{font-weight:700;margin-right:10px}' +
      'footer{background:#1F3A2E;color:#fff;text-align:center;padding:24px;font-size:15px}'
  };

  function build(ev, srcs) {
    var st = STYLES[ev.style] ? ev.style : 'A';
    var fx = FX[ev.fx] ? ev.fx : 'fade';
    var full = ev.height === 'full';
    var title = (ev.school ? ev.school + ' ' : '') + (ev.year ? ev.year + ' 學年度 ' : '') + (ev.name || '影音紀錄');
    var badge = [ev.school, ev.year ? ev.year + ' 學年度' : ''].filter(Boolean).join('・');
    var date = fmtDate(ev.date);
    var sub = [date, ev.subtitle].filter(Boolean).join('　｜　');
    var n = srcs.length;
    var heroH = st === 'C' ? (full ? 'height:min(80vh,720px)' : 'height:460px') : (full ? 'height:100vh;height:100svh;min-height:520px' : 'height:620px');
    var slides = slidesHTML(srcs, fx, STYLES[st].empty);
    var nmLen = Math.max(4, Array.from(ev.name || '影音紀錄').length);
    var cap = { A: [84, 1000], B: [92, 960], C: [64, 500] }[st];
    var fs = Math.min(cap[0], Math.floor(cap[1] / nmLen));
    var h1s = ' style="font-size:clamp(28px,calc(86vw / ' + nmLen + '),' + fs + 'px)"';
    var head = '<!doctype html>\n<html lang="zh-Hant">\n<head>\n<meta charset="utf-8">\n<meta name="viewport" content="width=device-width, initial-scale=1">\n<title>' + esc(title) + '</title>\n' +
      '<link rel="preconnect" href="https://fonts.googleapis.com">\n<link href="https://fonts.googleapis.com/css2?family=' + STYLES[st].font + '&display=swap" rel="stylesheet">\n' +
      '<style>' + BASE + CSS[st] + '.hero{' + heroH + '}' + carouselCSS(n, fx) + '</style>\n</head>\n<body>\n';
    var hero;
    if (st === 'A') {
      hero = '<header class="hero">' + slides + '<div class="ov"></div><div class="rb" aria-hidden="true"><i style="background:#F26B1D"></i><i style="background:#FFC531"></i><i style="background:#2BB673"></i><i style="background:#1E6FD9"></i><i style="background:#8E5BD9"></i></div>' +
        '<div class="wrap hc">' + (badge ? '<div class="badge">' + esc(badge) + '</div>' : '') + '<h1' + h1s + '>' + esc(ev.name || '影音紀錄') + '</h1>' + (sub ? '<p class="sub">' + esc(sub) + '</p>' : '') + '</div></header>';
    } else if (st === 'B') {
      hero = '<header class="hero">' + slides + '<div class="ov"></div><div class="stripe" aria-hidden="true"></div><div class="stripe stripe2" aria-hidden="true"></div>' +
        '<div class="wrap hc">' + (ev.tagEn ? '<div class="en">' + esc(ev.tagEn) + '</div>' : '') + '<h1' + h1s + '>' + esc(ev.name || '影音紀錄') + '</h1><div class="meta">' + (badge ? '<span class="badge">' + esc(badge) + '</span>' : '') + (sub ? '<span class="sub">' + esc(sub) + '</span>' : '') + '</div></div><div class="bar"></div></header>';
    } else {
      hero = '<div class="top"><div class="tx">' + (badge ? '<div class="badge">' + esc(badge) + '</div>' : '') + '<h1' + h1s + '>' + esc(ev.name || '影音紀錄') + '</h1>' + (ev.subtitle ? '<p class="sub">' + esc(ev.subtitle) + '</p>' : '') + (date ? '<div class="date">' + esc(date) + '</div>' : '') + '</div>' +
        '<div class="hero">' + slides + '</div></div>';
    }
    var main = '<main><div class="wrap"><h2>活動影音</h2><p class="lead">點選各項活動，觀看相片與影片</p><div class="grid">' + cardsHTML(ev) + '</div></div></main>';
    var foot = '<footer>' + esc(title) + '</footer>\n</body>\n</html>\n';
    return head + hero + main + staffHTML(ev) + foot;
  }

  return { build: build, linkKind: linkKind, okUrl: okUrl, esc: esc, STYLES: STYLES, FX: FX, fmtDate: fmtDate };
})();
if (typeof module !== 'undefined') module.exports = SiteGen;
