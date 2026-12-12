/* 影音網頁產生器：把設定轉成首頁 HTML（瀏覽器與 Node 共用） */
var SiteGen = (function () {
  function esc(s) {
    return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
    });
  }
  function okUrl(u) { return /^https:\/\/\S+$/i.test(String(u || '').trim()); }
  function linkKind(u, on) {
    u = String(u || '').trim();
    if (on === false) return { label: '不顯示這個按鈕', ok: false, off: true };
    if (!u) return { label: '未填：網頁上會顯示灰色「整理中」', ok: false, empty: true };
    if (!okUrl(u)) return { label: '網址需以 https:// 開頭', ok: false };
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

  /* 風格：markup = over（文字壓在相片上）/ bold（大標＋斜紋）/ split（左文右圖）；card = band / big / g */
  var STYLES = {
    A: { name: 'A 活力彩虹', markup: 'over', card: 'band', font: 'Noto+Sans+TC:wght@400;700;900', empty: '#F6C9A8', sw: ['#C2410C', '#FFC531', '#15803D', '#1D5FC2'],
      c: ['#C2410C', '#A16207', '#15803D', '#1D5FC2', '#7C3AED'],
      decor: '<div class="rb" aria-hidden="true"><i style="background:#F26B1D"></i><i style="background:#FFC531"></i><i style="background:#2BB673"></i><i style="background:#1E6FD9"></i><i style="background:#8E5BD9"></i></div>',
      css: 'body{background:#FFF8EC;color:#1D2A44;font-family:"Noto Sans TC",sans-serif;--sg:#8b919c}.hero{background:#1D2A44}.ov{background:rgba(29,42,68,.42)}' +
        '.rb{position:absolute;left:0;right:0;bottom:0;height:18px;display:flex}.rb i{flex:1}' +
        '.badge{align-self:flex-start;background:#FFC531;color:#1D2A44;font-weight:700;font-size:18px;padding:8px 18px;border-radius:999px}' +
        'h1{margin:0;line-height:1.1;font-weight:900;color:#fff;letter-spacing:2px}.sub{margin:0;font-size:22px;color:#fff;font-weight:700}' +
        'main h2{font-size:36px;font-weight:900}.lead{color:#4a5570}' +
        '.card{background:#fff;border:3px solid #1D2A44;border-radius:20px;box-shadow:6px 6px 0 #1D2A44}.num{color:#fff}.nm{font-weight:900}' +
        '.bt{border-radius:12px}.bp{background:#C2410C;color:#fff}.bv{background:#1D5FC2;color:#fff}.bt:hover{transform:translate(-2px,-2px)}footer{background:#1D2A44;color:#fff}' },
    B: { name: 'B 熱血競技', markup: 'bold', card: 'big', font: 'Bebas+Neue&family=Noto+Sans+TC:wght@400;700;900', empty: '#2A3442', sw: ['#0E1116', '#0E1116', '#FF4D2E'],
      decor: '<div class="stripe" aria-hidden="true"></div><div class="stripe stripe2" aria-hidden="true"></div><div class="bar"></div>',
      css: 'body{background:#0E1116;color:#fff;font-family:"Noto Sans TC",sans-serif;--sg:#7d8794}.ov{background:rgba(14,17,22,.62)}' +
        '.stripe{position:absolute;right:-120px;top:-60px;width:340px;height:140%;background:#FF4D2E;transform:rotate(18deg);opacity:.9}.stripe2{right:250px;width:36px;background:#fff;opacity:.85}' +
        '.en{font-family:"Bebas Neue",sans-serif;font-size:40px;letter-spacing:6px;color:#FF4D2E}h1{margin:0;line-height:1.05;font-weight:900;font-style:italic}' +
        '.badge{background:#fff;color:#0E1116;font-weight:900;font-size:18px;padding:8px 16px;transform:skewX(-12deg)}.sub{font-size:20px;font-weight:700}.bar{position:absolute;left:0;right:0;bottom:0;height:6px;background:#FF4D2E}' +
        'main h2{font-size:40px;font-weight:900;font-style:italic}.lead{color:#9AA4B2}' +
        '.card{background:#171C24;border:2px solid #2A313C;border-radius:6px}.card:hover{border-color:#FF4D2E}.num{font-family:"Bebas Neue",sans-serif;color:#FF4D2E}.nm{font-weight:900;font-style:italic}' +
        '.bt{border-radius:4px;font-weight:900}.bp{background:#FF4D2E;color:#0E1116}.bv{background:#36C5F0;color:#0E1116}.bx{color:#7b8492!important;border-color:#3a414c!important}footer{background:#FF4D2E;color:#0E1116;font-weight:700}' },
    C: { name: 'C 清新校園', markup: 'split', card: 'g', font: 'Noto+Sans+TC:wght@400;500;700&family=Noto+Serif+TC:wght@700;900', empty: '#CFE5D7', sw: ['#F3F8F4', '#22694C', '#1F5F8B'],
      css: 'body{background:#F3F8F4;color:#1F3A2E;font-family:"Noto Sans TC",sans-serif;--sg:#8c9a92}.badge{font-size:16px;font-weight:700;color:#22694C;letter-spacing:2px}' +
        'h1{margin:0;font-family:"Noto Serif TC",serif;line-height:1.15;font-weight:900}.sub{margin:0;font-size:19px;line-height:1.7;color:#3F5A4D}.date{font-size:17px;font-weight:500}' +
        '.top .hero{border-radius:32px;background:#DCEBE1}main{background:#fff;border-radius:40px 40px 0 0}main h2{font-family:"Noto Serif TC",serif;font-size:34px;font-weight:900}.lead{color:#3F5A4D}' +
        '.card{background:#F3F8F4;border-radius:24px}.num{background:#22694C;color:#fff}.nm{font-weight:700}' +
        '.bt{border-radius:999px}.bp{background:#22694C;color:#fff}.bv{background:#1F5F8B;color:#fff}.staff{background:#fff}footer{background:#1F3A2E;color:#fff}' },
    D: { name: 'D 童趣卡通', markup: 'over', card: 'g', font: 'Huninn&family=Noto+Sans+TC:wght@400;700;900', empty: '#BFE3FA', sw: ['#EAF6FF', '#FF6B9A', '#FFB020', '#3FA9F5'],
      c: ['#FF6B9A', '#FFB020', '#33C481', '#3FA9F5', '#9B6CF0'],
      decor: '<div class="sc" aria-hidden="true"></div>',
      css: 'body{background:#EAF6FF;color:#23395B;font-family:Huninn,"Noto Sans TC",sans-serif;--sg:#8a97a8}.hero{background:#7cc4f5}.ov{background:rgba(35,57,91,.28)}' +
        '.sc{position:absolute;left:0;right:0;bottom:-1px;height:40px;background:radial-gradient(circle at 20px 40px,#EAF6FF 20px,transparent 21px) 0 0/40px 40px repeat-x}' +
        '.badge{align-self:flex-start;background:#FF6B9A;color:#fff;font-weight:700;font-size:18px;padding:8px 20px;border-radius:999px;box-shadow:0 4px 0 #23395B}' +
        'h1{margin:0;line-height:1.15;font-weight:900;color:#fff;text-shadow:0 5px 0 #23395B}.sub{margin:0;font-size:22px;color:#fff;font-weight:700;text-shadow:0 2px 0 #23395B}' +
        'main h2{font-size:36px;font-weight:900}.lead{color:#4d6280}' +
        '.card{background:#fff;border:4px solid var(--c);border-radius:28px}.num{background:var(--c);color:#fff}.nm{font-weight:700}' +
        '.bt{border-radius:999px}.bp{background:#D63B70;color:#fff}.bv{background:#1F6FD1;color:#fff}.bt:hover{transform:scale(1.04)}footer{background:#23395B;color:#fff}' },
    E: { name: 'E 手繪塗鴉', markup: 'split', card: 'g', font: 'Iansui&family=Noto+Sans+TC:wght@400;700', empty: '#F1E9D2', sw: ['#FFFDF6', '#2B2B2B', '#FFE066', '#D13F4A'],
      css: 'body{background:#FFFDF6 linear-gradient(#eef1f6 1px,transparent 1px) 0 0/28px 28px;color:#2B2B2B;font-family:Iansui,"Noto Sans TC",sans-serif;--sg:#9a9a9a}' +
        '.badge{font-size:18px;font-weight:700}h1{margin:0;line-height:1.2;font-weight:700;align-self:flex-start;background:linear-gradient(transparent 62%,#FFE066 62%)}.sub{margin:0;font-size:20px;line-height:1.7}.date{font-size:18px}' +
        '.top .hero{border:10px solid #fff;border-bottom-width:40px;border-radius:4px;box-shadow:0 8px 22px rgba(0,0,0,.16);transform:rotate(-2deg);background:#eee}' +
        'main{border-top:2px dashed #2B2B2B}main h2{font-size:36px;font-weight:700}.lead{color:#555}' +
        '.card{background:#fff;border:2px solid #2B2B2B;border-radius:255px 15px 225px 15px/15px 225px 15px 255px}.card:nth-child(odd){transform:rotate(-.7deg)}.card:nth-child(even){transform:rotate(.7deg)}' +
        '.num{background:#FFE066;color:#2B2B2B;border:2px solid #2B2B2B}.nm{font-weight:700}' +
        '.bt{border-radius:255px 15px 225px 15px/15px 225px 15px 255px}.bp{background:#2B2B2B;color:#fff}.bv{background:#D13F4A;color:#fff}footer{background:#2B2B2B;color:#fff}' },
    F: { name: 'F 復古海報', markup: 'bold', card: 'big', font: 'Bebas+Neue&family=Noto+Serif+TC:wght@700;900&family=Noto+Sans+TC:wght@400;700', empty: '#C9A97A', sw: ['#F2E3C6', '#B23A2B', '#1F3A5F', '#E0A526'],
      decor: '<div class="sun" aria-hidden="true"></div><div class="bar"></div>',
      css: 'body{background:#F2E3C6;color:#2B2118;font-family:"Noto Sans TC",sans-serif;--sg:#9b8b74}.hero{background:#B23A2B}.ov{background:rgba(178,58,43,.55);mix-blend-mode:multiply}' +
        '.sun{position:absolute;inset:-60% -20% 0;background:repeating-conic-gradient(from 0deg at 50% 100%,rgba(242,227,198,.16) 0 5deg,transparent 5deg 10deg)}' +
        '.en{font-family:"Bebas Neue",sans-serif;font-size:42px;letter-spacing:8px;color:#E0A526}h1{margin:0;font-family:"Noto Serif TC",serif;line-height:1.1;font-weight:900;color:#F2E3C6;text-shadow:5px 5px 0 #1F3A5F}' +
        '.badge{background:#E0A526;color:#2B2118;font-weight:700;font-size:18px;padding:8px 16px}.sub{font-size:20px;font-weight:700;color:#F2E3C6}' +
        '.bar{position:absolute;left:0;right:0;bottom:0;height:12px;background:repeating-linear-gradient(90deg,#1F3A5F 0 40px,#E0A526 40px 80px)}' +
        'main h2{font-family:"Noto Serif TC",serif;font-size:38px;font-weight:900}.lead{color:#6b5a45}' +
        '.card{background:#FBF3E1;border:3px solid #2B2118;box-shadow:6px 6px 0 #B23A2B}.num{font-family:"Bebas Neue",sans-serif;color:#B23A2B}.nm{font-family:"Noto Serif TC",serif;font-weight:900}' +
        '.bt{border-radius:0}.bp{background:#B23A2B;color:#fff}.bv{background:#1F3A5F;color:#fff}footer{background:#1F3A5F;color:#F2E3C6}' },
    G: { name: 'G 日系運動祭', more: true, markup: 'over', card: 'big', font: 'Noto+Serif+TC:wght@700;900&family=Noto+Sans+TC:wght@400;700', empty: '#E8D9D0', sw: ['#FFFFFF', '#C8102E', '#1A1A1A'],
      decor: '<div class="bunt" aria-hidden="true"></div><div class="bline"></div>',
      css: 'body{background:#fff;color:#1A1A1A;font-family:"Noto Sans TC",sans-serif;--sg:#9a9a9a}.hero{background:#333}.ov{background:rgba(0,0,0,.35)}' +
        '.bunt{position:absolute;left:0;right:0;top:0;height:34px;background:conic-gradient(from 135deg at 50% 0,#C8102E 90deg,transparent 0) 0 0/48px 34px repeat-x}.bline{position:absolute;left:0;right:0;bottom:0;height:8px;background:#C8102E}' +
        '.badge{align-self:flex-start;background:#fff;color:#C8102E;font-weight:700;font-size:18px;padding:8px 18px}' +
        'h1{margin:0;font-family:"Noto Serif TC",serif;line-height:1.15;font-weight:900;color:#fff;letter-spacing:4px}.sub{margin:0;font-size:21px;color:#fff;font-weight:700}' +
        'main h2{font-family:"Noto Serif TC",serif;font-size:36px;font-weight:900}.lead{color:#555}' +
        '.card{background:#fff;border-top:6px solid #C8102E;box-shadow:0 2px 12px rgba(0,0,0,.09)}.num{font-family:"Noto Serif TC",serif;color:#C8102E}.nm{font-family:"Noto Serif TC",serif;font-weight:900}' +
        '.bt{border-radius:2px}.bp{background:#C8102E;color:#fff}.bv{background:#1A1A1A;color:#fff}footer{background:#C8102E;color:#fff}' },
    H: { name: 'H 海洋藍', more: true, markup: 'split', card: 'g', font: 'Noto+Sans+TC:wght@400;500;700;900', empty: '#BFE3EE', sw: ['#EAF6FB', '#087E8B', '#0B3954'],
      css: 'body{background:#EAF6FB;color:#0B3954;font-family:"Noto Sans TC",sans-serif;--sg:#7f97a6}.badge{font-size:16px;font-weight:700;color:#087E8B;letter-spacing:2px}' +
        'h1{margin:0;line-height:1.15;font-weight:900}.sub{margin:0;font-size:19px;line-height:1.7;color:#2c5870}.date{font-size:17px;font-weight:500}' +
        '.top .hero{border-radius:180px 32px 180px 32px;background:#cfe9f2}' +
        'main{background:#fff;position:relative}main::before{content:"";position:absolute;left:0;right:0;top:-30px;height:30px;background:radial-gradient(circle at 30px 0,transparent 30px,#fff 31px) 0 0/60px 30px repeat-x}' +
        'main h2{font-size:34px;font-weight:900}.lead{color:#2c5870}.card{background:#EAF6FB;border-radius:20px}.num{background:#087E8B;color:#fff}.nm{font-weight:700}' +
        '.bt{border-radius:999px}.bp{background:#087E8B;color:#fff}.bv{background:#0B3954;color:#fff}.staff{background:#fff}footer{background:#0B3954;color:#fff}' },
    I: { name: 'I 森林綠意', more: true, markup: 'over', card: 'band', font: 'Noto+Sans+TC:wght@400;700;900', empty: '#C9D8B6', sw: ['#F4F1E8', '#2D6A4F', '#E9C46A', '#9C6644'],
      c: ['#2D6A4F', '#40916C', '#52796F', '#606C38', '#386641'],
      decor: '<div class="rb" aria-hidden="true"><i style="background:#2D6A4F"></i><i style="background:#52B788"></i><i style="background:#E9C46A"></i><i style="background:#9C6644"></i></div>',
      css: 'body{background:#F4F1E8;color:#233D2B;font-family:"Noto Sans TC",sans-serif;--sg:#8f9688}.hero{background:#2d3d30}.ov{background:rgba(20,40,25,.45)}' +
        '.rb{position:absolute;left:0;right:0;bottom:0;height:14px;display:flex}.rb i{flex:1}' +
        '.badge{align-self:flex-start;background:#E9C46A;color:#233D2B;font-weight:700;font-size:18px;padding:8px 18px;border-radius:8px}' +
        'h1{margin:0;line-height:1.1;font-weight:900;color:#fff}.sub{margin:0;font-size:22px;color:#fff;font-weight:700}main h2{font-size:36px;font-weight:900}.lead{color:#56645a}' +
        '.card{background:#fff;border:2px solid #CBD5C0;border-radius:16px}.num{color:#fff}.nm{font-weight:900}' +
        '.bt{border-radius:10px}.bp{background:#2D6A4F;color:#fff}.bv{background:#9C6644;color:#fff}footer{background:#233D2B;color:#fff}' },
    J: { name: 'J 夜光霓虹', more: true, markup: 'bold', card: 'big', font: 'Bebas+Neue&family=Noto+Sans+TC:wght@400;700;900', empty: '#1d1d3a', sw: ['#0A0A1A', '#FF2E97', '#21E6FF'],
      decor: '<div class="stripe" aria-hidden="true"></div><div class="stripe stripe2" aria-hidden="true"></div><div class="bar"></div>',
      css: 'body{background:#0A0A1A;color:#EDEBFF;font-family:"Noto Sans TC",sans-serif;--sg:#6f6d8f}.ov{background:rgba(10,10,26,.6)}' +
        '.stripe{position:absolute;right:-80px;top:-60px;width:18px;height:140%;background:#FF2E97;transform:rotate(18deg);box-shadow:0 0 24px #FF2E97}.stripe2{right:40px;background:#21E6FF;box-shadow:0 0 24px #21E6FF}' +
        '.en{font-family:"Bebas Neue",sans-serif;font-size:40px;letter-spacing:6px;color:#21E6FF;text-shadow:0 0 14px #21E6FF}h1{margin:0;line-height:1.05;font-weight:900;color:#fff;text-shadow:0 0 22px #FF2E97}' +
        '.badge{background:#21E6FF;color:#0A0A1A;font-weight:900;font-size:18px;padding:8px 16px;border-radius:6px}.sub{font-size:20px;font-weight:700}.bar{position:absolute;left:0;right:0;bottom:0;height:4px;background:#FF2E97;box-shadow:0 0 16px #FF2E97}' +
        'main h2{font-size:40px;font-weight:900}.lead{color:#9d9bc0}.card{background:#14142B;border:1px solid #2E2E5A;border-radius:14px}.card:hover{box-shadow:0 0 20px rgba(255,46,151,.35)}' +
        '.num{font-family:"Bebas Neue",sans-serif;color:#FF2E97}.nm{font-weight:900}.bt{border-radius:8px}.bp{background:#FF2E97;color:#0A0A1A}.bv{background:#21E6FF;color:#0A0A1A}' +
        '.bx{color:#6f6d8f!important;border-color:#3a3a66!important}footer{background:#14142B;color:#EDEBFF}' },
    K: { name: 'K 極簡黑白', more: true, markup: 'split', card: 'g', font: 'Noto+Sans+TC:wght@400;500;700;900', empty: '#DDDDDD', sw: ['#FFFFFF', '#111111', '#D62828'],
      css: 'body{background:#fff;color:#111;font-family:"Noto Sans TC",sans-serif;--sg:#a3a3a3}.badge{font-size:15px;font-weight:500;letter-spacing:3px}' +
        'h1{margin:0;line-height:1.1;font-weight:900;letter-spacing:-1px}.sub{margin:0;font-size:18px;line-height:1.7;color:#444}.date{font-size:16px}.top .hero{background:#eee}' +
        'main{border-top:1px solid #111}main h2{font-size:32px;font-weight:900}.lead{color:#555}.card{border:1px solid #111}.card.g .num{background:#111;color:#fff;border-radius:0}.nm{font-weight:700}' +
        '.bt{border-radius:0}.bp{background:#111;color:#fff}.bv{background:#D62828;color:#fff}footer{background:#111;color:#fff}' },
    L: { name: 'L 粉彩夢幻', more: true, markup: 'over', card: 'band', font: 'Huninn&family=Noto+Sans+TC:wght@400;700;900', empty: '#F4D3E2', sw: ['#FFF5F8', '#F7A8C4', '#C3B1E1', '#B04A82'],
      c: ['#F7A8C4', '#C3B1E1', '#A8D8EA', '#FFD6A5', '#B5EAD7'],
      decor: '<div class="rb" aria-hidden="true"><i style="background:#F7A8C4"></i><i style="background:#C3B1E1"></i><i style="background:#A8D8EA"></i><i style="background:#FFD6A5"></i><i style="background:#B5EAD7"></i></div>',
      css: 'body{background:#FFF5F8;color:#4A3B5C;font-family:Huninn,"Noto Sans TC",sans-serif;--sg:#a99bb5}.hero{background:#c9a9c8}.ov{background:rgba(74,59,92,.3)}' +
        '.rb{position:absolute;left:0;right:0;bottom:0;height:14px;display:flex}.rb i{flex:1}' +
        '.badge{align-self:flex-start;background:#fff;color:#B04A82;font-weight:700;font-size:18px;padding:8px 20px;border-radius:999px}' +
        'h1{margin:0;line-height:1.15;font-weight:900;color:#fff;text-shadow:0 3px 14px rgba(74,59,92,.55)}.sub{margin:0;font-size:22px;color:#fff;font-weight:700}main h2{font-size:36px;font-weight:900}.lead{color:#7a6a8a}' +
        '.card{background:#fff;border-radius:24px;box-shadow:0 8px 24px rgba(176,74,130,.12)}.num{color:#4A3B5C}.nm{font-weight:700}' +
        '.bt{border-radius:999px}.bp{background:#B04A82;color:#fff}.bv{background:#5B4BB7;color:#fff}footer{background:#4A3B5C;color:#fff}' }
  };
  var FX = { fade: '淡入淡出', zoom: '放大切換', slide: '左右滑動', collage: '拼貼輪播', drift: '慢速推移' };

  function pct(x) { return (Math.round(x * 1000) / 1000) + '%'; }
  function carouselCSS(n, fx) {
    var per = 5, fadeT = 0.9, T = n * per;
    if (n <= 1) return '.sl{opacity:1}';
    var a = pct(fadeT / T * 100), b = pct(per / T * 100), c = pct((per + fadeT) / T * 100);
    var from = 'none', mid = 'none', to = 'none';
    if (fx === 'zoom') { from = 'scale(1.12)'; mid = 'scale(1)'; to = 'scale(1)'; }
    if (fx === 'slide') { from = 'translateX(8%)'; mid = 'translateX(0)'; to = 'translateX(-8%)'; }
    if (fx === 'drift') { from = 'scale(1.06) translate(0,0)'; mid = 'scale(1.16) translate(-2%,-2%)'; to = 'scale(1.17) translate(-2%,-2%)'; }
    var css = '.sl{opacity:0;animation:sl ' + T + 's linear infinite}@keyframes sl{0%{opacity:0;transform:' + from + '}' + a + '{opacity:1}' + b + '{opacity:1;transform:' + mid + '}' + c + '{opacity:0;transform:' + to + '}100%{opacity:0;transform:' + to + '}}';
    for (var i = 0; i < n; i++) css += '.sl' + i + '{animation-delay:' + (i * per) + 's}';
    if (fx === 'collage') css += '.tile:nth-child(2) .sl{animation-delay:calc(var(--d) - 1.6s)}.tile:nth-child(3) .sl{animation-delay:calc(var(--d) - 3.2s)}';
    return css + '@media (prefers-reduced-motion:reduce){.sl{animation:none;opacity:0}.sl0{opacity:1}}';
  }
  function slidesHTML(srcs, fx, emptyColor) {
    if (!srcs.length) return '<div class="sl sl0" style="background:' + emptyColor + '"></div>';
    function one(i, img) { return '<div class="sl sl' + i + '" style="--d:' + (i * 5) + 's;background-image:url(&quot;' + esc(srcs[img]) + '&quot;)"></div>'; }
    var h = '', i;
    if (fx === 'collage') {
      for (var k = 0; k < 3; k++) { var s = ''; for (i = 0; i < srcs.length; i++) s += one(i, (i + k) % srcs.length); h += '<div class="tile">' + s + '</div>'; }
      return '<div class="tiles">' + h + '</div>';
    }
    for (i = 0; i < srcs.length; i++) h += one(i, i);
    return h;
  }

  var ICON_CAM = '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><path d="M4 8h3l2-3h6l2 3h3v11H4z"/><circle cx="12" cy="13" r="3.5"/></svg>';
  var ICON_PLAY = '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><circle cx="12" cy="12" r="9"/><path d="M10 8.5v7l6-3.5z"/></svg>';

  function btn(kind, url) {
    var ic = kind === 'p' ? ICON_CAM : ICON_PLAY, word = kind === 'p' ? '相片' : '影片';
    if (okUrl(url)) return '<a class="bt b' + kind + '" href="' + esc(String(url).trim()) + '" target="_blank" rel="noopener">' + ic + word + '</a>';
    return '<span class="bt bx" aria-disabled="true">' + ic + word + '整理中</span>';
  }
  function cardsHTML(ev, st) {
    var S = STYLES[st];
    var list = (ev.activities || []).filter(function (a) { return a.name && (a.hasPhoto !== false || a.hasVideo !== false); });
    if (!list.length) return '<p class="none">影音整理中，敬請期待。</p>';
    return list.map(function (a, i) {
      var num = (i + 1 < 10 ? '0' : '') + (i + 1);
      var btns = (a.hasPhoto !== false ? btn('p', a.photo) : '') + (a.hasVideo !== false ? btn('v', a.video) : '');
      var col = S.c ? ' style="--c:' + S.c[i % S.c.length] + '"' : '';
      return '<div class="card ' + S.card + '"' + col + '><div class="num">' + num + '</div><div class="cb"><div class="nm">' + esc(a.name) + '</div><div class="bts">' + btns + '</div></div></div>';
    }).join('');
  }
  function staffHTML(ev) {
    if (ev.showStaff === false) return '';
    var items = (ev.staff || []).filter(function (s) { return s.show !== false && s.role && s.names; })
      .map(function (s) { return esc(s.role) + '：' + esc(s.names); });
    var cr = ev.credits || {};
    if (cr.make && cr.make.show !== false && cr.make.text) items.push(esc(cr.make.text) + ' 製作');
    if (cr.plan && cr.plan.show !== false && cr.plan.text) items.push(esc(cr.plan.text) + ' 策劃');
    if (!items.length) return '';
    return '<section class="staff"><div class="wrap">' + items.map(function (t) { return '<span>' + t + '</span>'; }).join('') + '</div></section>';
  }

  var BASE = '*{box-sizing:border-box}body{margin:0}' +
    '.hero{position:relative;overflow:hidden}.sl,.tiles,.ov{position:absolute;inset:0}.sl{background-size:cover;background-position:center}' +
    '.tiles{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:6px}.tile{position:relative;overflow:hidden}' +
    '.wrap{max-width:1120px;margin:0 auto;padding:0 24px}.hc{position:relative;height:100%;display:flex;flex-direction:column;justify-content:flex-end;gap:14px;padding-bottom:72px}' +
    '.meta{display:flex;flex-wrap:wrap;gap:12px;align-items:center;margin-top:10px}' +
    '.top{max-width:1180px;margin:0 auto;padding:56px 24px 64px;display:flex;flex-wrap:wrap;align-items:center;gap:48px}.tx{flex:1 1 440px;display:flex;flex-direction:column;gap:18px}.top .hero{flex:1 1 440px}' +
    'main{padding:64px 0 40px}main h2{margin:0 0 8px}.lead{margin:0 0 32px;font-size:17px}' +
    '.grid{display:grid;grid-template-columns:repeat(auto-fill,minmax(210px,1fr));gap:22px}.card{overflow:hidden}.nm{font-size:21px;line-height:1.35}' +
    '.card.band .num{height:56px;display:flex;align-items:center;padding:0 20px;font-size:26px;font-weight:900;background:var(--c)}.card.band .cb{padding:20px;display:flex;flex-direction:column;gap:16px}' +
    '.card.big{padding:24px 20px}.card.big .num{font-size:60px;line-height:.9}.card.big .cb{display:flex;flex-direction:column;gap:14px;margin-top:12px}' +
    '.card.g{padding:22px;display:grid;grid-template-columns:44px minmax(0,1fr);gap:14px 12px;align-content:start}.card.g .cb{display:contents}.card.g .nm{grid-column:2;align-self:center}.card.g .bts{grid-column:1/-1}' +
    '.card.g .num{width:44px;height:44px;border-radius:50%;display:flex;align-items:center;justify-content:center;font-weight:700;font-size:16px}' +
    '.bts{display:flex;flex-wrap:wrap;gap:10px}.bt{flex:1 1 96px;min-height:44px;display:flex;align-items:center;justify-content:center;gap:6px;font-weight:700;font-size:16px;text-decoration:none;white-space:nowrap;padding:0 8px}' +
    '.bx{background:transparent!important;color:#8f959e!important;border:2px dashed #c6cbd2!important;font-size:14px;cursor:default}.bx:hover{transform:none!important}' +
    '.staff{padding:30px 0 40px;text-align:center;font-size:13px;line-height:2;color:var(--sg)}.staff span{display:inline-block;margin:0 12px}' +
    'footer{text-align:center;padding:22px;font-size:14px}.none{font-size:18px}' +
    '@media(max-width:600px){.hero{min-height:480px}.top .hero{min-height:300px}}';

  function build(ev, srcs) {
    var st = STYLES[ev.style] ? ev.style : 'A', S = STYLES[st];
    var fx = FX[ev.fx] ? ev.fx : 'fade', full = ev.height === 'full';
    var name = ev.name || '影音紀錄';
    var title = (ev.school ? ev.school + ' ' : '') + (ev.year ? ev.year + ' 學年度 ' : '') + name;
    var badge = [ev.school, ev.year ? ev.year + ' 學年度' : ''].filter(Boolean).join('・');
    var date = fmtDate(ev.date);
    var sub = [date, ev.subtitle].filter(Boolean).join('　｜　');
    var split = S.markup === 'split';
    var heroH = split ? (full ? 'height:min(80vh,720px)' : 'height:460px') : (full ? 'height:100vh;height:100svh;min-height:520px' : 'height:620px');
    var slides = slidesHTML(srcs, fx, S.empty);
    var nmLen = Math.max(4, Array.from(name).length);
    var cap = { over: [84, 1000], bold: [92, 960], split: [64, 500] }[S.markup];
    var h1 = '<h1 style="font-size:clamp(28px,calc(86vw / ' + nmLen + '),' + Math.min(cap[0], Math.floor(cap[1] / nmLen)) + 'px)">' + esc(name) + '</h1>';
    var head = '<!doctype html>\n<html lang="zh-Hant">\n<head>\n<meta charset="utf-8">\n<meta name="viewport" content="width=device-width, initial-scale=1">\n<title>' + esc(title) + '</title>\n' +
      '<link rel="preconnect" href="https://fonts.googleapis.com">\n<link href="https://fonts.googleapis.com/css2?family=' + S.font + '&display=swap" rel="stylesheet">\n' +
      '<style>' + BASE + S.css + '.hero{' + heroH + '}' + carouselCSS(srcs.length, fx) + '</style>\n</head>\n<body>\n';
    var hero, B = badge ? '<div class="badge">' + esc(badge) + '</div>' : '';
    if (S.markup === 'over') {
      hero = '<header class="hero">' + slides + '<div class="ov"></div>' + (S.decor || '') + '<div class="wrap hc">' + B + h1 + (sub ? '<p class="sub">' + esc(sub) + '</p>' : '') + '</div></header>';
    } else if (S.markup === 'bold') {
      hero = '<header class="hero">' + slides + '<div class="ov"></div>' + (S.decor || '') + '<div class="wrap hc">' + (ev.tagEn ? '<div class="en">' + esc(ev.tagEn) + '</div>' : '') + h1 +
        '<div class="meta">' + (badge ? '<span class="badge">' + esc(badge) + '</span>' : '') + (sub ? '<span class="sub">' + esc(sub) + '</span>' : '') + '</div></div></header>';
    } else {
      hero = '<div class="top"><div class="tx">' + B + h1 + (ev.subtitle ? '<p class="sub">' + esc(ev.subtitle) + '</p>' : '') + (date ? '<div class="date">' + esc(date) + '</div>' : '') + '</div><div class="hero">' + slides + '</div></div>';
    }
    var main = '<main><div class="wrap"><h2>活動影音</h2><p class="lead">點選各項活動，觀看相片與影片</p><div class="grid">' + cardsHTML(ev, st) + '</div></div></main>';
    return head + hero + main + staffHTML(ev) + '<footer>' + esc(title) + '</footer>\n</body>\n</html>\n';
  }

  return { build: build, linkKind: linkKind, okUrl: okUrl, esc: esc, STYLES: STYLES, FX: FX, fmtDate: fmtDate };
})();
if (typeof module !== 'undefined') module.exports = SiteGen;
