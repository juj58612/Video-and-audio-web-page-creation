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
    if (!u) return { label: '未填：網頁上會顯示淡色「整理中」', ok: false, empty: true };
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

  /* 版面配置 */
  var LAYOUTS = {
    auto: '自動（跟著風格）',
    over: '滿版疊字',
    band: '標題卡片',
    split: '左文右圖',
    splitR: '左圖右文',
    stack: '標題在上',
    stackR: '輪播在上'
  };
  var HEIGHTS = { normal: '一般', full: '整個螢幕', short: '矮橫幅' };
  var FX = { fade: '淡入淡出', zoom: '放大切換', slide: '左右滑動', collage: '拼貼輪播', drift: '慢速推移' };

  /* 風格：v = 顏色變數（pc 相片鈕、vc 影片鈕、hd 頁面標題、on 相片上文字、ovc 相片遮罩、sg 工作人員字、bb 標題卡片底、sub 副標）
     layout = 預設版面；card = band / big / g；en = 顯示英文小標；pb = 徽章在相片上要加底色 */
  var STYLES = {
    A: { name: 'A 活力彩虹', layout: 'over', card: 'band', font: 'Noto+Sans+TC:wght@400;700;900', empty: '#F6C9A8', sw: ['#C2410C', '#FFC531', '#15803D', '#1D5FC2'],
      c: ['#C2410C', '#A16207', '#15803D', '#1D5FC2', '#7C3AED'],
      v: { pc: '#C2410C', vc: '#1D5FC2', hd: '#1D2A44', on: '#fff', ovc: 'rgba(29,42,68,.42)', sg: '#8b919c', bb: '#FFF8EC' },
      decor: '<div class="rb" aria-hidden="true"><i style="background:#F26B1D"></i><i style="background:#FFC531"></i><i style="background:#2BB673"></i><i style="background:#1E6FD9"></i><i style="background:#8E5BD9"></i></div>',
      css: 'body{background:#FFF8EC;color:#1D2A44;font-family:"Noto Sans TC",sans-serif}.hero{background:#1D2A44}' +
        '.rb{position:absolute;left:0;right:0;bottom:0;height:18px;display:flex}.rb i{flex:1}' +
        '.badge{background:#FFC531;color:#1D2A44;font-weight:700;font-size:18px;padding:8px 18px;border-radius:999px}' +
        'h1{line-height:1.1;font-weight:900;letter-spacing:2px}.sub{font-size:22px;font-weight:700}.band{border:3px solid #1D2A44;border-radius:20px;box-shadow:6px 6px 0 #1D2A44}' +
        'main h2{font-size:36px;font-weight:900}.lead{color:#4a5570}' +
        '.card{background:#fff;border:3px solid #1D2A44;border-radius:20px;box-shadow:6px 6px 0 #1D2A44}.num{color:#fff}.nm{font-weight:900}' +
        '.bt{border-radius:12px}.bt:not(.bx):hover{transform:translate(-2px,-2px)}footer{background:#1D2A44;color:#fff}' },
    B: { name: 'B 熱血競技', layout: 'over', card: 'big', en: true, font: 'Bebas+Neue&family=Noto+Sans+TC:wght@400;700;900', empty: '#2A3442', sw: ['#0E1116', '#0E1116', '#FF4D2E'],
      v: { pc: '#FF4D2E', vc: '#36C5F0', pt: '#0E1116', vt: '#0E1116', hd: '#fff', on: '#fff', ovc: 'rgba(14,17,22,.62)', sg: '#7d8794', bb: '#171C24' },
      decor: '<div class="stripe" aria-hidden="true"></div><div class="stripe stripe2" aria-hidden="true"></div><div class="bar"></div>',
      css: 'body{background:#0E1116;color:#fff;font-family:"Noto Sans TC",sans-serif}.hero{background:#1a2029}' +
        '.stripe{position:absolute;right:-120px;top:-60px;width:340px;height:140%;background:#FF4D2E;transform:rotate(18deg);opacity:.9}.stripe2{right:250px;width:36px;background:#fff;opacity:.85}' +
        '.en{font-family:"Bebas Neue",sans-serif;font-size:40px;letter-spacing:6px;color:#FF4D2E}h1{line-height:1.05;font-weight:900;font-style:italic}' +
        '.badge{background:#fff;color:#0E1116;font-weight:900;font-size:18px;padding:8px 16px;transform:skewX(-12deg)}.sub{font-size:20px;font-weight:700}.bar{position:absolute;left:0;right:0;bottom:0;height:6px;background:#FF4D2E}' +
        '.band{border-left:8px solid #FF4D2E}main h2{font-size:40px;font-weight:900;font-style:italic}.lead{color:#9AA4B2}' +
        '.card{background:#171C24;border:2px solid #2A313C;border-radius:6px}.card:hover{border-color:#FF4D2E}.num{font-family:"Bebas Neue",sans-serif;color:#FF4D2E}.nm{font-weight:900;font-style:italic}' +
        '.bt{border-radius:4px;font-weight:900}footer{background:#FF4D2E;color:#0E1116;font-weight:700}' },
    C: { name: 'C 清新校園', layout: 'split', card: 'g', pb: true, font: 'Noto+Sans+TC:wght@400;500;700&family=Noto+Serif+TC:wght@700;900', empty: '#CFE5D7', sw: ['#F3F8F4', '#22694C', '#1F5F8B'],
      v: { pc: '#22694C', vc: '#1F5F8B', hd: '#1F3A2E', sub: '#3F5A4D', on: '#fff', ovc: 'rgba(20,40,30,.4)', sg: '#8c9a92', bb: '#fff' },
      css: 'body{background:#F3F8F4;color:#1F3A2E;font-family:"Noto Sans TC",sans-serif}.badge{font-size:16px;font-weight:700;color:#22694C;letter-spacing:2px}' +
        'h1{font-family:"Noto Serif TC",serif;line-height:1.15;font-weight:900}.sub{font-size:19px;line-height:1.7}.date{font-size:17px;font-weight:500}' +
        '.hero{background:#DCEBE1}.top .hero{border-radius:32px}.band{border-radius:28px;box-shadow:0 10px 30px rgba(31,58,46,.12)}' +
        'main{background:#fff;border-radius:40px 40px 0 0}main h2{font-family:"Noto Serif TC",serif;font-size:34px;font-weight:900}.lead{color:#3F5A4D}' +
        '.card{background:#F3F8F4;border-radius:24px}.num{background:#22694C;color:#fff}.nm{font-weight:700}.bt{border-radius:999px}.staff{background:#fff}footer{background:#1F3A2E;color:#fff}' },
    D: { name: 'D 童趣卡通', layout: 'over', card: 'g', font: 'Huninn&family=Noto+Sans+TC:wght@400;700;900', empty: '#BFE3FA', sw: ['#EAF6FF', '#FF6B9A', '#FFB020', '#3FA9F5'],
      c: ['#FF6B9A', '#FFB020', '#33C481', '#3FA9F5', '#9B6CF0'],
      v: { pc: '#D63B70', vc: '#1F6FD1', hd: '#23395B', on: '#fff', tsh: '0 5px 0 #23395B', ovc: 'rgba(35,57,91,.28)', sg: '#8a97a8', bb: '#fff' },
      decor: '<div class="sc" aria-hidden="true"></div>',
      css: 'body{background:#EAF6FF;color:#23395B;font-family:Huninn,"Noto Sans TC",sans-serif}.hero{background:#7cc4f5}' +
        '.sc{position:absolute;left:0;right:0;bottom:-1px;height:40px;background:radial-gradient(circle at 20px 40px,#EAF6FF 20px,transparent 21px) 0 0/40px 40px repeat-x}' +
        '.badge{background:#FF6B9A;color:#fff;font-weight:700;font-size:18px;padding:8px 20px;border-radius:999px;box-shadow:0 4px 0 #23395B}' +
        'h1{line-height:1.15;font-weight:900}.sub{font-size:22px;font-weight:700}.band{border:4px solid #FF6B9A;border-radius:32px}' +
        'main h2{font-size:36px;font-weight:900}.lead{color:#4d6280}' +
        '.card{background:#fff;border:4px solid var(--c);border-radius:28px}.num{background:var(--c);color:#fff}.nm{font-weight:700}' +
        '.bt{border-radius:999px}.bt:not(.bx):hover{transform:scale(1.04)}footer{background:#23395B;color:#fff}' },
    E: { name: 'E 手繪塗鴉', layout: 'split', card: 'g', font: 'Iansui&family=Noto+Sans+TC:wght@400;700', empty: '#F1E9D2', sw: ['#FFFDF6', '#2B2B2B', '#FFE066', '#D13F4A'],
      v: { pc: '#2B2B2B', vc: '#D13F4A', hd: '#2B2B2B', on: '#fff', ovc: 'rgba(0,0,0,.35)', sg: '#9a9a9a', bb: '#fff' },
      css: 'body{background:#FFFDF6 linear-gradient(#eef1f6 1px,transparent 1px) 0 0/28px 28px;color:#2B2B2B;font-family:Iansui,"Noto Sans TC",sans-serif}' +
        '.badge{font-size:18px;font-weight:700;background:#FFE066;color:#2B2B2B;padding:4px 14px;border:2px solid #2B2B2B;border-radius:255px 15px 225px 15px/15px 225px 15px 255px}' +
        'h1{line-height:1.2;font-weight:700}.out h1{align-self:flex-start;background:linear-gradient(transparent 62%,#FFE066 62%)}.sub{font-size:20px;line-height:1.7}.date{font-size:18px}' +
        '.hero{background:#eee}.top .hero{border:10px solid #fff;border-bottom-width:40px;border-radius:4px;box-shadow:0 8px 22px rgba(0,0,0,.16);transform:rotate(-2deg)}' +
        '.band{border:2px solid #2B2B2B;border-radius:255px 15px 225px 15px/15px 225px 15px 255px}' +
        'main{border-top:2px dashed #2B2B2B}main h2{font-size:36px;font-weight:700}.lead{color:#555}' +
        '.card{background:#fff;border:2px solid #2B2B2B;border-radius:255px 15px 225px 15px/15px 225px 15px 255px}.card:nth-child(odd){transform:rotate(-.7deg)}.card:nth-child(even){transform:rotate(.7deg)}' +
        '.num{background:#FFE066;color:#2B2B2B;border:2px solid #2B2B2B}.nm{font-weight:700}.bt{border-radius:255px 15px 225px 15px/15px 225px 15px 255px}footer{background:#2B2B2B;color:#fff}' },
    F: { name: 'F 復古海報', layout: 'over', card: 'big', en: true, font: 'Bebas+Neue&family=Noto+Serif+TC:wght@700;900&family=Noto+Sans+TC:wght@400;700', empty: '#C9A97A', sw: ['#F2E3C6', '#B23A2B', '#1F3A5F', '#E0A526'],
      v: { pc: '#B23A2B', vc: '#1F3A5F', hd: '#2B2118', on: '#F2E3C6', tsh: '5px 5px 0 #1F3A5F', ovc: 'rgba(178,58,43,.55)', sg: '#9b8b74', bb: '#FBF3E1' },
      decor: '<div class="sun" aria-hidden="true"></div><div class="bar"></div>',
      css: 'body{background:#F2E3C6;color:#2B2118;font-family:"Noto Sans TC",sans-serif}.hero{background:#B23A2B}.ov{mix-blend-mode:multiply}' +
        '.sun{position:absolute;inset:-60% -20% 0;background:repeating-conic-gradient(from 0deg at 50% 100%,rgba(242,227,198,.16) 0 5deg,transparent 5deg 10deg)}' +
        '.en{font-family:"Bebas Neue",sans-serif;font-size:42px;letter-spacing:8px;color:#E0A526}.out .en{color:#B23A2B}h1{font-family:"Noto Serif TC",serif;line-height:1.1;font-weight:900}' +
        '.badge{background:#E0A526;color:#2B2118;font-weight:700;font-size:18px;padding:8px 16px}.sub{font-size:20px;font-weight:700}' +
        '.bar{position:absolute;left:0;right:0;bottom:0;height:12px;background:repeating-linear-gradient(90deg,#1F3A5F 0 40px,#E0A526 40px 80px)}.band{border:3px solid #2B2118;box-shadow:6px 6px 0 #B23A2B}' +
        'main h2{font-family:"Noto Serif TC",serif;font-size:38px;font-weight:900}.lead{color:#6b5a45}' +
        '.card{background:#FBF3E1;border:3px solid #2B2118;box-shadow:6px 6px 0 #B23A2B}.num{font-family:"Bebas Neue",sans-serif;color:#B23A2B}.nm{font-family:"Noto Serif TC",serif;font-weight:900}' +
        '.bt{border-radius:0}footer{background:#1F3A5F;color:#F2E3C6}' },
    M: { name: 'M 新粗獷', layout: 'band', card: 'big', en: true, font: 'Unbounded:wght@700;900&family=Noto+Sans+TC:wght@400;700;900', empty: '#FFE27A', sw: ['#FFFBEA', '#FFD23F', '#111111', '#FF5C8A'],
      v: { pc: '#FFD23F', pt: '#111', vc: '#7AE7FF', vt: '#111', hd: '#111', on: '#fff', ovc: 'rgba(0,0,0,.28)', sg: '#8a8a8a', bb: '#FFD23F' },
      decor: '<div class="stk" aria-hidden="true">★</div>',
      css: 'body{background:#FFFBEA;color:#111;font-family:"Noto Sans TC",sans-serif}.hero{background:#222;border-bottom:4px solid #111}' +
        '.stk{position:absolute;right:6%;top:40px;width:120px;height:120px;border-radius:50%;background:#FF5C8A;border:4px solid #111;box-shadow:6px 6px 0 #111;display:flex;align-items:center;justify-content:center;font-size:56px;color:#111;transform:rotate(-12deg)}' +
        '.en{font-family:Unbounded,sans-serif;font-weight:900;font-size:28px;letter-spacing:2px;background:#111;color:#FFD23F;align-self:flex-start;padding:4px 12px}h1{line-height:1.1;font-weight:900}' +
        '.badge{background:#fff;color:#111;border:3px solid #111;font-weight:900;font-size:17px;padding:6px 14px;box-shadow:4px 4px 0 #111}.sub{font-size:20px;font-weight:700}' +
        '.band{border:4px solid #111;box-shadow:10px 10px 0 #111}main h2{font-size:40px;font-weight:900}.lead{color:#444}' +
        '.card{background:#fff;border:3px solid #111;box-shadow:8px 8px 0 #111;border-radius:14px}.card:nth-child(3n+2){background:#FFE3EC}.card:nth-child(3n){background:#E3F9FF}' +
        '.num{font-family:Unbounded,sans-serif;font-weight:900;color:#111}.nm{font-weight:900}' +
        '.bt{border:3px solid #111!important;border-radius:10px;box-shadow:4px 4px 0 #111;font-weight:900}.bt:not(.bx):hover{transform:translate(-2px,-2px);box-shadow:6px 6px 0 #111}.bx{box-shadow:none;border-style:dashed!important}' +
        'footer{background:#111;color:#FFD23F;font-weight:700}' },
    N: { name: 'N 玻璃霧面', layout: 'over', card: 'g', pb: true, font: 'Noto+Sans+TC:wght@400;500;700;900', empty: '#312E81', sw: ['#0F172A', '#7C3AED', '#22D3EE'],
      v: { pc: '#7C3AED', vc: '#0E7490', hd: '#fff', on: '#fff', ovc: 'rgba(15,23,42,.45)', sg: '#8792a8', bb: 'rgba(255,255,255,.1)' },
      css: 'body{background:radial-gradient(40% 50% at 15% 20%,rgba(124,58,237,.35),transparent) fixed,radial-gradient(40% 50% at 85% 60%,rgba(34,211,238,.25),transparent) fixed,#0F172A;color:#E2E8F0;font-family:"Noto Sans TC",sans-serif}' +
        '.hero{background:#1e1b4b}.badge{font-size:16px;font-weight:700;letter-spacing:1px;color:#C4B5FD}h1{line-height:1.12;font-weight:900}.sub{font-size:20px}.date{font-size:17px}' +
        '.top .hero{border-radius:28px;border:1px solid rgba(255,255,255,.18)}' +
        '.band,.card{background:rgba(255,255,255,.08);border:1px solid rgba(255,255,255,.18);-webkit-backdrop-filter:blur(16px);backdrop-filter:blur(16px);border-radius:22px}' +
        'main h2{font-size:36px;font-weight:900}.lead{color:#94A3B8}.num{background:rgba(255,255,255,.14);color:#fff;border:1px solid rgba(255,255,255,.25)}.nm{font-weight:700;color:#fff}' +
        '.bt{border-radius:14px}.bx{color:#A5B4FC!important;border-color:#6366F1!important}footer{background:rgba(255,255,255,.05);color:#CBD5E1;border-top:1px solid rgba(255,255,255,.1)}' },
    O: { name: 'O 便當格', layout: 'split', card: 'g', pb: true, font: 'Noto+Sans+TC:wght@400;500;700;900', empty: '#E7E1D6', sw: ['#F5F3EE', '#FDE68A', '#BFDBFE', '#FBCFE8'],
      c: ['#FDE68A', '#BFDBFE', '#FBCFE8', '#BBF7D0', '#DDD6FE'],
      v: { pc: '#1C1917', vc: '#C2410C', hd: '#1C1917', sub: '#57534E', on: '#fff', ovc: 'rgba(28,25,23,.35)', sg: '#a8a29e', bb: '#fff' },
      css: 'body{background:#F5F3EE;color:#1C1917;font-family:"Noto Sans TC",sans-serif}.badge{font-size:15px;font-weight:700;background:#1C1917;color:#fff;padding:6px 14px;border-radius:999px}' +
        'h1{line-height:1.12;font-weight:900;letter-spacing:-.5px}.sub{font-size:19px;line-height:1.7}.date{font-size:16px;font-weight:500}' +
        '.hero{background:#E7E1D6}.top .hero{border-radius:28px}.band{border-radius:28px}main h2{font-size:34px;font-weight:900}.lead{color:#57534E}' +
        '.card{background:var(--c);border-radius:28px}.num{background:#1C1917;color:#fff}.nm{font-weight:700}' +
        '@media(min-width:760px){.grid .card:nth-child(6n+1){grid-column:span 2}.grid .card:nth-child(6n+1) .nm{font-size:26px}}' +
        '.bt{border-radius:999px}footer{background:#1C1917;color:#fff}' },
    G: { name: 'G 日系運動祭', more: true, layout: 'over', card: 'big', font: 'Noto+Serif+TC:wght@700;900&family=Noto+Sans+TC:wght@400;700', empty: '#E8D9D0', sw: ['#FFFFFF', '#C8102E', '#1A1A1A'],
      v: { pc: '#C8102E', vc: '#1A1A1A', hd: '#1A1A1A', on: '#fff', ovc: 'rgba(0,0,0,.35)', sg: '#9a9a9a', bb: '#fff' },
      decor: '<div class="bunt" aria-hidden="true"></div><div class="bline"></div>',
      css: 'body{background:#fff;color:#1A1A1A;font-family:"Noto Sans TC",sans-serif}.hero{background:#333}' +
        '.bunt{position:absolute;left:0;right:0;top:0;height:34px;background:conic-gradient(from 135deg at 50% 0,#C8102E 90deg,transparent 0) 0 0/48px 34px repeat-x}.bline{position:absolute;left:0;right:0;bottom:0;height:8px;background:#C8102E}' +
        '.badge{background:#fff;color:#C8102E;border:2px solid #C8102E;font-weight:700;font-size:18px;padding:6px 18px}' +
        'h1{font-family:"Noto Serif TC",serif;line-height:1.15;font-weight:900;letter-spacing:4px}.sub{font-size:21px;font-weight:700}.band{border-top:8px solid #C8102E;box-shadow:0 6px 20px rgba(0,0,0,.12)}' +
        'main h2{font-family:"Noto Serif TC",serif;font-size:36px;font-weight:900}.lead{color:#555}' +
        '.card{background:#fff;border-top:6px solid #C8102E;box-shadow:0 2px 12px rgba(0,0,0,.09)}.num{font-family:"Noto Serif TC",serif;color:#C8102E}.nm{font-family:"Noto Serif TC",serif;font-weight:900}' +
        '.bt{border-radius:2px}footer{background:#C8102E;color:#fff}' },
    H: { name: 'H 海洋藍', more: true, layout: 'split', card: 'g', pb: true, font: 'Noto+Sans+TC:wght@400;500;700;900', empty: '#BFE3EE', sw: ['#EAF6FB', '#087E8B', '#0B3954'],
      v: { pc: '#087E8B', vc: '#0B3954', hd: '#0B3954', sub: '#2c5870', on: '#fff', ovc: 'rgba(11,57,84,.38)', sg: '#7f97a6', bb: '#fff' },
      css: 'body{background:#EAF6FB;color:#0B3954;font-family:"Noto Sans TC",sans-serif}.badge{font-size:16px;font-weight:700;color:#087E8B;letter-spacing:2px}' +
        'h1{line-height:1.15;font-weight:900}.sub{font-size:19px;line-height:1.7}.date{font-size:17px;font-weight:500}' +
        '.hero{background:#cfe9f2}.top .hero{border-radius:180px 32px 180px 32px}.band{border-radius:24px;box-shadow:0 10px 30px rgba(11,57,84,.14)}' +
        'main{background:#fff;position:relative}main::before{content:"";position:absolute;left:0;right:0;top:-30px;height:30px;background:radial-gradient(circle at 30px 0,transparent 30px,#fff 31px) 0 0/60px 30px repeat-x}' +
        'main h2{font-size:34px;font-weight:900}.lead{color:#2c5870}.card{background:#EAF6FB;border-radius:20px}.num{background:#087E8B;color:#fff}.nm{font-weight:700}' +
        '.bt{border-radius:999px}.staff{background:#fff}footer{background:#0B3954;color:#fff}' },
    I: { name: 'I 森林綠意', more: true, layout: 'over', card: 'band', font: 'Noto+Sans+TC:wght@400;700;900', empty: '#C9D8B6', sw: ['#F4F1E8', '#2D6A4F', '#E9C46A', '#9C6644'],
      c: ['#2D6A4F', '#40916C', '#52796F', '#606C38', '#386641'],
      v: { pc: '#2D6A4F', vc: '#9C6644', hd: '#233D2B', on: '#fff', ovc: 'rgba(20,40,25,.45)', sg: '#8f9688', bb: '#fff' },
      decor: '<div class="rb" aria-hidden="true"><i style="background:#2D6A4F"></i><i style="background:#52B788"></i><i style="background:#E9C46A"></i><i style="background:#9C6644"></i></div>',
      css: 'body{background:#F4F1E8;color:#233D2B;font-family:"Noto Sans TC",sans-serif}.hero{background:#2d3d30}' +
        '.rb{position:absolute;left:0;right:0;bottom:0;height:14px;display:flex}.rb i{flex:1}' +
        '.badge{background:#E9C46A;color:#233D2B;font-weight:700;font-size:18px;padding:8px 18px;border-radius:8px}' +
        'h1{line-height:1.1;font-weight:900}.sub{font-size:22px;font-weight:700}.band{border:2px solid #CBD5C0;border-radius:18px}main h2{font-size:36px;font-weight:900}.lead{color:#56645a}' +
        '.card{background:#fff;border:2px solid #CBD5C0;border-radius:16px}.num{color:#fff}.nm{font-weight:900}.bt{border-radius:10px}footer{background:#233D2B;color:#fff}' },
    J: { name: 'J 夜光霓虹', more: true, layout: 'over', card: 'big', en: true, font: 'Bebas+Neue&family=Noto+Sans+TC:wght@400;700;900', empty: '#1d1d3a', sw: ['#0A0A1A', '#FF2E97', '#21E6FF'],
      v: { pc: '#FF2E97', vc: '#21E6FF', pt: '#0A0A1A', vt: '#0A0A1A', hd: '#fff', on: '#fff', tsh: '0 0 22px #FF2E97', ovc: 'rgba(10,10,26,.6)', sg: '#6f6d8f', bb: '#14142B' },
      decor: '<div class="stripe" aria-hidden="true"></div><div class="stripe stripe2" aria-hidden="true"></div><div class="bar"></div>',
      css: 'body{background:#0A0A1A;color:#EDEBFF;font-family:"Noto Sans TC",sans-serif}.hero{background:#14142B}' +
        '.stripe{position:absolute;right:-80px;top:-60px;width:18px;height:140%;background:#FF2E97;transform:rotate(18deg);box-shadow:0 0 24px #FF2E97}.stripe2{right:40px;background:#21E6FF;box-shadow:0 0 24px #21E6FF}' +
        '.en{font-family:"Bebas Neue",sans-serif;font-size:40px;letter-spacing:6px;color:#21E6FF;text-shadow:0 0 14px #21E6FF}h1{line-height:1.05;font-weight:900}' +
        '.badge{background:#21E6FF;color:#0A0A1A;font-weight:900;font-size:18px;padding:8px 16px;border-radius:6px}.sub{font-size:20px;font-weight:700}.bar{position:absolute;left:0;right:0;bottom:0;height:4px;background:#FF2E97;box-shadow:0 0 16px #FF2E97}' +
        '.band{border:1px solid #FF2E97;border-radius:14px;box-shadow:0 0 24px rgba(255,46,151,.35)}main h2{font-size:40px;font-weight:900}.lead{color:#9d9bc0}' +
        '.card{background:#14142B;border:1px solid #2E2E5A;border-radius:14px}.card:hover{box-shadow:0 0 20px rgba(255,46,151,.35)}' +
        '.num{font-family:"Bebas Neue",sans-serif;color:#FF2E97}.nm{font-weight:900}.bt{border-radius:8px}footer{background:#14142B;color:#EDEBFF}' },
    K: { name: 'K 極簡黑白', more: true, layout: 'split', card: 'g', pb: true, font: 'Noto+Sans+TC:wght@400;500;700;900', empty: '#DDDDDD', sw: ['#FFFFFF', '#111111', '#D62828'],
      v: { pc: '#111111', vc: '#D62828', hd: '#111', sub: '#444', on: '#fff', ovc: 'rgba(0,0,0,.4)', sg: '#a3a3a3', bb: '#fff' },
      css: 'body{background:#fff;color:#111;font-family:"Noto Sans TC",sans-serif}.badge{font-size:15px;font-weight:500;letter-spacing:3px}' +
        'h1{line-height:1.1;font-weight:900;letter-spacing:-1px}.sub{font-size:18px;line-height:1.7}.date{font-size:16px}.hero{background:#eee}.band{border:1px solid #111}' +
        'main{border-top:1px solid #111}main h2{font-size:32px;font-weight:900}.lead{color:#555}.card{border:1px solid #111}.card.g .num{background:#111;color:#fff;border-radius:0}.nm{font-weight:700}' +
        '.bt{border-radius:0}footer{background:#111;color:#fff}' },
    L: { name: 'L 粉彩夢幻', more: true, layout: 'over', card: 'band', font: 'Huninn&family=Noto+Sans+TC:wght@400;700;900', empty: '#F4D3E2', sw: ['#FFF5F8', '#F7A8C4', '#C3B1E1', '#B04A82'],
      c: ['#F7A8C4', '#C3B1E1', '#A8D8EA', '#FFD6A5', '#B5EAD7'],
      v: { pc: '#B04A82', vc: '#5B4BB7', hd: '#4A3B5C', on: '#fff', tsh: '0 3px 14px rgba(74,59,92,.55)', ovc: 'rgba(74,59,92,.3)', sg: '#a99bb5', bb: '#fff' },
      decor: '<div class="rb" aria-hidden="true"><i style="background:#F7A8C4"></i><i style="background:#C3B1E1"></i><i style="background:#A8D8EA"></i><i style="background:#FFD6A5"></i><i style="background:#B5EAD7"></i></div>',
      css: 'body{background:#FFF5F8;color:#4A3B5C;font-family:Huninn,"Noto Sans TC",sans-serif}.hero{background:#c9a9c8}' +
        '.rb{position:absolute;left:0;right:0;bottom:0;height:14px;display:flex}.rb i{flex:1}' +
        '.badge{background:#fff;color:#B04A82;border:2px solid #F7A8C4;font-weight:700;font-size:18px;padding:6px 20px;border-radius:999px}' +
        'h1{line-height:1.15;font-weight:900}.sub{font-size:22px;font-weight:700}.band{border-radius:28px;box-shadow:0 10px 30px rgba(176,74,130,.16)}main h2{font-size:36px;font-weight:900}.lead{color:#7a6a8a}' +
        '.card{background:#fff;border-radius:24px;box-shadow:0 8px 24px rgba(176,74,130,.12)}.num{color:#4A3B5C}.nm{font-weight:700}.bt{border-radius:999px}footer{background:#4A3B5C;color:#fff}' },
    P: { name: 'P Y2K 復刻', more: true, layout: 'over', card: 'g', en: true, font: 'Righteous&family=Noto+Sans+TC:wght@400;700;900', empty: '#E9D5FF', sw: ['#E0F2FE', '#F5D0FE', '#DB2777', '#4F46E5'],
      v: { pc: '#DB2777', vc: '#4F46E5', hd: '#1E1B4B', on: '#fff', tsh: '0 0 18px rgba(219,39,119,.6),0 3px 0 #1E1B4B', ovc: 'rgba(30,27,75,.35)', sg: '#8b84b5', bb: '#fff' },
      decor: '<div class="spk s1" aria-hidden="true">✦</div><div class="spk s2" aria-hidden="true">✧</div><div class="spk s3" aria-hidden="true">✦</div>',
      css: 'body{background:linear-gradient(135deg,#E0F2FE,#F5D0FE 50%,#FEF9C3) fixed;color:#1E1B4B;font-family:"Noto Sans TC",sans-serif}.hero{background:#7c3aed}' +
        '.spk{position:absolute;color:#fff;text-shadow:0 0 12px #F0ABFC;z-index:1}.s1{right:12%;top:60px;font-size:64px}.s2{right:26%;top:150px;font-size:36px}.s3{right:6%;top:220px;font-size:28px}' +
        '.en{font-family:Righteous,sans-serif;font-size:38px;letter-spacing:4px;background:linear-gradient(90deg,#F472B6,#818CF8,#22D3EE);-webkit-background-clip:text;background-clip:text;color:transparent}' +
        'h1{line-height:1.12;font-weight:900}.badge{background:linear-gradient(90deg,#fff,#E9D5FF,#fff);color:#1E1B4B;font-weight:900;font-size:17px;padding:6px 18px;border-radius:999px;border:2px solid #1E1B4B}.sub{font-size:20px;font-weight:700}' +
        '.band{border-radius:28px;box-shadow:0 0 0 4px #fff,0 0 0 7px #1E1B4B}main h2{font-family:Righteous,"Noto Sans TC",sans-serif;font-size:38px}.lead{color:#4c4785}' +
        '.card{background:#fff;border-radius:26px;box-shadow:0 0 0 4px #fff,0 0 0 6px #1E1B4B}.num{background:linear-gradient(135deg,#F472B6,#818CF8);color:#fff;font-family:Righteous,sans-serif}.nm{font-weight:900}' +
        '.bt{border-radius:999px}footer{background:#1E1B4B;color:#F5D0FE}' },
    Q: { name: 'Q 雜誌編輯', more: true, layout: 'stack', card: 'big', font: 'Noto+Serif+TC:wght@500;700;900&family=Noto+Sans+TC:wght@400;700', empty: '#D6D3CC', sw: ['#FAFAF7', '#111111', '#C1121F'],
      v: { pc: '#111', vc: '#C1121F', hd: '#111', sub: '#444', on: '#fff', ovc: 'rgba(0,0,0,.35)', sg: '#9a9a9a', bb: '#FAFAF7' },
      css: 'body{background:#FAFAF7;color:#111;font-family:"Noto Sans TC",sans-serif}.hero{background:#ccc}' +
        '.badge{font-size:14px;font-weight:700;letter-spacing:4px;color:#C1121F;border-top:2px solid #111;padding-top:10px}h1{font-family:"Noto Serif TC",serif;line-height:1.05;font-weight:900;letter-spacing:-1px}' +
        '.sub{font-family:"Noto Serif TC",serif;font-size:22px;font-weight:500;font-style:italic}.date{font-size:14px;letter-spacing:2px}.band{border-top:6px solid #111}' +
        'main h2{font-family:"Noto Serif TC",serif;font-size:40px;font-weight:900;border-bottom:2px solid #111;padding-bottom:10px}.lead{color:#555}' +
        '.card{border-top:2px solid #111;padding:18px 4px 8px!important}.num{font-family:"Noto Serif TC",serif;font-style:italic;color:#C1121F;font-size:44px!important}.nm{font-family:"Noto Serif TC",serif;font-weight:900}' +
        '.bt{border-radius:0}footer{background:#111;color:#FAFAF7;letter-spacing:2px}' },
    R: { name: 'R 極光', more: true, layout: 'band', card: 'big', font: 'Noto+Sans+TC:wght@400;700;900', empty: '#1E2A4A', sw: ['#0B1020', '#34D399', '#818CF8'],
      v: { pc: '#34D399', pt: '#0B1020', vc: '#818CF8', vt: '#0B1020', hd: '#fff', on: '#fff', ovc: 'rgba(11,16,32,.45)', sg: '#6b7699', bb: '#121933' },
      decor: '<div class="aur" aria-hidden="true"></div>',
      css: 'body{background:#0B1020;color:#E5E9F5;font-family:"Noto Sans TC",sans-serif}.hero{background:#121933}' +
        '.aur{position:absolute;inset:0;background:radial-gradient(60% 80% at 20% 0%,rgba(52,211,153,.5),transparent 70%),radial-gradient(50% 70% at 85% 10%,rgba(129,140,248,.55),transparent 70%);mix-blend-mode:screen}' +
        '.badge{background:rgba(52,211,153,.15);color:#6EE7B7;border:1px solid rgba(52,211,153,.5);font-weight:700;font-size:16px;padding:6px 16px;border-radius:999px}h1{line-height:1.1;font-weight:900}.sub{font-size:20px}' +
        '.band{border:1px solid #24305A;border-radius:22px;box-shadow:0 20px 60px rgba(52,211,153,.15)}main h2{font-size:38px;font-weight:900}.lead{color:#98A2C3}' +
        '.card{background:#121933;border:1px solid #24305A;border-radius:18px}.num{background:linear-gradient(90deg,#34D399,#818CF8);-webkit-background-clip:text;background-clip:text;color:transparent;font-weight:900}.nm{font-weight:900}' +
        '.bt{border-radius:12px}.bx{color:#7c87ad!important;border-color:#3a4775!important}footer{background:#121933;color:#C7CEE6}' }
  };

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
    return '<span class="bt bx b' + kind + 'x" aria-disabled="true">' + ic + word + '整理中</span>';
  }
  function cardsHTML(ev, S) {
    var list = (ev.activities || []).filter(function (a) { return a.name && (a.hasPhoto !== false || a.hasVideo !== false); });
    if (!list.length) return '<p class="none">影音整理中，敬請期待。</p>';
    return list.map(function (a, i) {
      var num = (i + 1 < 10 ? '0' : '') + (i + 1);
      var btns = (a.hasPhoto !== false ? btn('p', a.photo) : '') + (a.hasVideo !== false ? btn('v', a.video) : '');
      var col = S.c ? ' style="--c:' + S.c[i % S.c.length] + '"' : '';
      return '<div class="card ' + S.card + '"' + col + '><div class="num">' + num + '</div><div class="cb"><div class="nm">' + esc(a.name) + '</div><div class="bts">' + btns + '</div></div></div>';
    }).join('');
  }
  function unitsOf(ev) {
    if (ev.units) return ev.units;
    var cr = ev.credits || {}, u = [];
    if (cr.make) u.push({ name: cr.make.text, role: '製作', show: cr.make.show });
    if (cr.plan) u.push({ name: cr.plan.text, role: '策劃', show: cr.plan.show });
    return u;
  }
  function staffHTML(ev) {
    var units = unitsOf(ev).filter(function (u) { return u.show !== false && u.name; })
      .map(function (u) { return '<span>' + esc(u.name) + (u.role ? ' ' + esc(u.role) : '') + '</span>'; });
    var crew = ev.showStaff === false ? [] : (ev.staff || []).filter(function (s) { return s.show !== false && s.role && s.names; })
      .map(function (s) { return '<span>' + esc(s.role) + '：' + esc(s.names) + '</span>'; });
    if (!units.length && !crew.length) return '';
    return '<section class="staff"><div class="wrap">' + (units.length ? '<p class="units">' + units.join('') + '</p>' : '') + (crew.length ? '<p class="crew">' + crew.join('') + '</p>' : '') + '</div></section>';
  }

  var BASE = '*{box-sizing:border-box}body{margin:0}' +
    '.hero{position:relative;overflow:hidden}.sl,.tiles,.ov{position:absolute;inset:0}.sl{background-size:cover;background-position:center}.ov{background:var(--ovc)}' +
    '.tiles{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:6px}.tile{position:relative;overflow:hidden}' +
    '.wrap{max-width:1120px;margin:0 auto;padding:0 24px}' +
    '.tx{display:flex;flex-direction:column;gap:14px}.badge{align-self:flex-start}h1{margin:0;color:var(--hd)}.sub{margin:0;color:var(--sub,var(--hd))}.date{color:var(--sub,var(--hd))}' +
    /* 滿版疊字 */
    '.L-over .tx{position:relative;height:100%;justify-content:flex-end;padding-bottom:72px}.L-over h1,.L-over .sub{color:var(--on);text-shadow:var(--tsh,0 2px 14px rgba(0,0,0,.4))}' +
    '.L-over.pb .badge{background:var(--pc);color:#fff;padding:6px 16px;border-radius:999px}' +
    /* 標題卡片 */
    '.bandw{position:relative;z-index:2;margin-top:-110px}.band{background:var(--bb);padding:28px 32px;max-width:760px}' +
    /* 左右 */
    '.top{max-width:1180px;margin:0 auto;padding:56px 24px 64px;display:flex;flex-wrap:wrap;align-items:center;gap:48px}.top>.tx{flex:1 1 440px}.top>.hero{flex:1 1 440px}.top.rev{flex-direction:row-reverse}' +
    /* 上下 */
    '.st{padding:48px 24px 36px}.stR{padding:40px 24px 8px}' +
    'main{padding:64px 0 40px}main h2{margin:0 0 8px}.lead{margin:0 0 32px;font-size:17px}' +
    '.grid{display:grid;grid-template-columns:repeat(auto-fill,minmax(210px,1fr));gap:22px}.card{overflow:hidden}.nm{font-size:21px;line-height:1.35}' +
    '.card.band .num{height:56px;display:flex;align-items:center;padding:0 20px;font-size:26px;font-weight:900;background:var(--c)}.card.band .cb{padding:20px;display:flex;flex-direction:column;gap:16px}' +
    '.card.big{padding:24px 20px}.card.big .num{font-size:60px;line-height:.9}.card.big .cb{display:flex;flex-direction:column;gap:14px;margin-top:12px}' +
    '.card.g{padding:22px;display:grid;grid-template-columns:44px minmax(0,1fr);gap:14px 12px;align-content:start}.card.g .cb{display:contents}.card.g .nm{grid-column:2;align-self:center}.card.g .bts{grid-column:1/-1}' +
    '.card.g .num{width:44px;height:44px;border-radius:50%;display:flex;align-items:center;justify-content:center;font-weight:700;font-size:16px}' +
    '.bts{display:flex;flex-wrap:wrap;gap:10px}.bt{flex:1 1 96px;min-height:44px;display:flex;align-items:center;justify-content:center;gap:6px;font-weight:700;font-size:16px;text-decoration:none;white-space:nowrap;padding:0 8px;border:2px solid transparent}' +
    '.bp{background:var(--pc);color:var(--pt,#fff)}.bv{background:var(--vc);color:var(--vt,#fff)}' +
    '.bx{background:transparent;border-style:dashed;font-size:14px;cursor:default;opacity:.6}.bpx{color:var(--pc);border-color:var(--pc)}.bvx{color:var(--vc);border-color:var(--vc)}' +
    '.staff{padding:30px 0 40px;text-align:center;font-size:13px;line-height:2;color:var(--sg)}.staff p{margin:0}.staff span{display:inline-block;margin:0 12px}.units{margin-bottom:4px!important}' +
    'footer{text-align:center;padding:22px;font-size:14px}.none{font-size:18px}html{scroll-behavior:smooth}' +
    '.down{position:absolute;left:50%;bottom:28px;transform:translateX(-50%);z-index:3;display:flex;align-items:center;gap:6px;min-height:44px;padding:0 20px;border-radius:999px;background:rgba(0,0,0,.45);color:#fff;font-size:15px;font-weight:700;text-decoration:none;animation:bob 1.8s ease-in-out infinite}' +
    '.down:hover{background:rgba(0,0,0,.65)}@keyframes bob{0%,100%{transform:translate(-50%,0)}50%{transform:translate(-50%,8px)}}' +
    '.L-over.full .tx{padding-bottom:110px}@media (prefers-reduced-motion:reduce){.down{animation:none}html{scroll-behavior:auto}}' +
    '@media(max-width:600px){.L-over .hero,.L-band .hero{min-height:440px}.top>.hero{min-height:280px}.band{padding:22px}}';

  var HMAP = {
    over: { normal: '620px', full: '100svh', short: '420px' },
    band: { normal: '620px', full: '100svh', short: '440px' },
    split: { normal: '460px', full: 'min(80vh,720px)', short: '340px' },
    stack: { normal: '440px', full: '80vh', short: '300px' }
  };

  function build(ev, srcs) {
    var st = STYLES[ev.style] ? ev.style : 'A', S = STYLES[st];
    var L = LAYOUTS[ev.layout] && ev.layout !== 'auto' ? ev.layout : S.layout;
    var fam = L === 'splitR' ? 'split' : L === 'stackR' ? 'stack' : L;
    var hk = HEIGHTS[ev.height] ? ev.height : 'normal';
    var fx = FX[ev.fx] ? ev.fx : 'fade';
    var name = ev.name || '影音紀錄';
    var title = (ev.school ? ev.school + ' ' : '') + (ev.year ? ev.year + ' 學年度 ' : '') + name;
    var badge = [ev.school, ev.year ? ev.year + ' 學年度' : ''].filter(Boolean).join('・');
    var date = fmtDate(ev.date);
    var nmLen = Math.max(4, Array.from(name).length);
    var cap = { over: [84, 1000], band: [64, 700], split: [64, 500], stack: [80, 1000] }[fam];
    var h1 = '<h1 style="font-size:clamp(28px,calc(86vw / ' + nmLen + '),' + Math.min(cap[0], Math.floor(cap[1] / nmLen)) + 'px)">' + esc(name) + '</h1>';
    var vars = Object.keys(S.v).map(function (k) { return '--' + k + ':' + S.v[k]; }).join(';');
    var hv = HMAP[fam][hk];
    var head = '<!doctype html>\n<html lang="zh-Hant">\n<head>\n<meta charset="utf-8">\n<meta name="viewport" content="width=device-width, initial-scale=1">\n<title>' + esc(title) + '</title>\n' +
      '<link rel="preconnect" href="https://fonts.googleapis.com">\n<link href="https://fonts.googleapis.com/css2?family=' + S.font + '&display=swap" rel="stylesheet">\n' +
      '<style>' + BASE + S.css + 'body{' + vars + '}.hero{height:' + hv + (hv === '100svh' ? ';min-height:520px' : '') + '}' + carouselCSS(srcs.length, fx) + '</style>\n</head>\n<body class="L-' + fam + (S.pb ? ' pb' : '') + (hk === 'full' ? ' full' : '') + '">\n';
    var slides = slidesHTML(srcs, fx, S.empty);
    var en = S.en && ev.tagEn ? '<div class="en">' + esc(ev.tagEn) + '</div>' : '';
    var B = badge ? '<div class="badge">' + esc(badge) + '</div>' : '';
    var down = hk === 'full' ? '<a class="down" href="#acts"><svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" aria-hidden="true"><path d="M6 9l6 6 6-6"/></svg>看活動影音</a>' : '';
    var heroBox = function (withOv) { return '<header class="hero">' + slides + (withOv ? '<div class="ov"></div>' : '') + (S.decor || '') + down; };
    var hero;
    if (fam === 'over') {
      var sub = [date, ev.subtitle].filter(Boolean).join('　｜　');
      hero = heroBox(true) + '<div class="wrap tx">' + en + B + h1 + (sub ? '<p class="sub">' + esc(sub) + '</p>' : '') + '</div></header>';
    } else {
      var txt = en + B + h1 + (ev.subtitle ? '<p class="sub">' + esc(ev.subtitle) + '</p>' : '') + (date ? '<div class="date">' + esc(date) + '</div>' : '');
      if (fam === 'band') hero = heroBox(false) + '</header><div class="wrap bandw"><div class="band tx out">' + txt + '</div></div>';
      else if (fam === 'split') hero = '<div class="top' + (L === 'splitR' ? ' rev' : '') + '"><div class="tx out">' + txt + '</div>' + heroBox(false) + '</header></div>';
      else if (L === 'stack') hero = '<div class="wrap tx out st">' + txt + '</div>' + heroBox(false) + '</header>';
      else hero = heroBox(false) + '</header><div class="wrap tx out stR">' + txt + '</div>';
    }
    var main = '<main id="acts"><div class="wrap"><h2>活動影音</h2><p class="lead">點選各項活動，觀看相片與影片</p><div class="grid">' + cardsHTML(ev, S) + '</div></div></main>';
    return head + hero + main + staffHTML(ev) + '<footer>' + esc(title) + '</footer>\n</body>\n</html>\n';
  }

  return { build: build, linkKind: linkKind, okUrl: okUrl, esc: esc, STYLES: STYLES, FX: FX, LAYOUTS: LAYOUTS, HEIGHTS: HEIGHTS, fmtDate: fmtDate };
})();
if (typeof module !== 'undefined') module.exports = SiteGen;
