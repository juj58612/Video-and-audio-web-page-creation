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
    /* ===== 整頁版型風格（每款有自己的整頁結構） ===== */
    track: { name: '賽道時間軸', group: 'base', layout: 'over', page: 'track', font: 'Anton&family=Noto+Sans+TC:wght@500;700;900', empty: '#7a3b2e',
      v: { on: '#fff', ovc: 'transparent', pt: '#fff', vt: '#fff', bb: '#fff' },
      pal: [
        { name: '紅土跑道', sw: ['#EAF3E6', '#B5432F', '#F2C14E', '#1F2A44'], v: { bg: '#EAF3E6', ink: '#1C2B1E', a1: '#B5432F', a2: '#F2C14E', pc: '#B5432F', vc: '#1F2A44', hd: '#fff', sg: '#7f8f80' } },
        { name: '藍色跑道', sw: ['#EEF3FA', '#2B5DAA', '#F2C14E', '#B23A2B'], v: { bg: '#EEF3FA', ink: '#16233A', a1: '#2B5DAA', a2: '#F2C14E', pc: '#2B5DAA', vc: '#B23A2B', hd: '#fff', sg: '#7d8aa0' } },
        { name: '綠色跑道', sw: ['#F3F7F1', '#2E7D4F', '#E85D3F', '#1C2B1E'], v: { bg: '#F3F7F1', ink: '#1C2B1E', a1: '#2E7D4F', a2: '#E85D3F', pc: '#2E7D4F', vc: '#C24A2F', hd: '#fff', sg: '#86957f' } }
      ],
      css: 'body{background:var(--bg);color:var(--ink);font-family:"Noto Sans TC",sans-serif}.hero{background:var(--a1)}' +
        '.ov{background:linear-gradient(0deg,rgba(0,0,0,.62),transparent 62%)}.lanes{position:absolute;left:0;right:0;bottom:0;height:64px;background:repeating-linear-gradient(0deg,var(--a1) 0 14px,#fff 14px 16px);z-index:1}' +
        '.startl{position:absolute;left:8%;bottom:0;width:22px;height:64px;background:conic-gradient(#fff 25%,#111 0 50%,#fff 0 75%,#111 0) 0 0/11px 11px;z-index:2}' +
        '.L-over .tx{padding-bottom:104px;z-index:2}h1{font-weight:900;line-height:1.1}.badge{background:var(--a2);color:#111;font-weight:900;padding:5px 14px;border-radius:4px}.sub{font-size:20px;font-weight:700}' +
        'main h2{font-family:Anton,"Noto Sans TC",sans-serif;font-weight:400;font-size:46px;letter-spacing:1px;margin-bottom:28px!important}main h2 small{font-family:"Noto Sans TC",sans-serif;font-size:16px;opacity:.65;margin-left:10px;letter-spacing:0}' +
        '.tl{list-style:none;margin:0;padding:0;position:relative}.tl::before{content:"";position:absolute;left:0;top:0;bottom:0;width:56px;background:repeating-linear-gradient(90deg,var(--a1) 0 12px,#fff 12px 14px);border-radius:28px}' +
        '.tl li{position:relative;padding:0 0 26px 84px;min-height:72px}.ck{position:absolute;left:0;top:6px;width:56px;height:56px;border-radius:50%;background:#fff;border:4px solid var(--a2);display:flex;align-items:center;justify-content:center;font-family:Anton,sans-serif;font-size:22px;color:var(--ink);z-index:1}' +
        '.tc{background:#fff;border-radius:16px;padding:16px 20px;box-shadow:0 4px 14px rgba(0,0,0,.08);max-width:720px;display:flex;flex-wrap:wrap;align-items:center;gap:12px 20px}.tc .nm{font-weight:900;font-size:21px;flex:1 1 220px}.tc .bts{flex:0 1 320px}' +
        '.fin .ck{background:conic-gradient(#fff 25%,#111 0 50%,#fff 0 75%,#111 0) 0 0/14px 14px;border-color:#111}.fin .tc{background:transparent;box-shadow:none;font-family:Anton,sans-serif;font-size:30px;letter-spacing:6px;padding-top:12px}' +
        '.bt{border-radius:8px}footer{background:var(--a1);color:#fff}' },

    zen: { name: '日式極簡', group: 'base', layout: 'split', page: 'zen', font: 'Noto+Serif+TC:wght@400;500;700&family=Noto+Sans+TC:wght@400;500', empty: '#e4e0d6',
      v: { on: '#fff', ovc: 'transparent' },
      pal: [
        { name: '朱色', sw: ['#F7F5F0', '#B7472A', '#2B2B2B', '#D9D4C7'], v: { bg: '#F7F5F0', ink: '#2B2B2B', a1: '#B7472A', pc: '#B7472A', vc: '#2B2B2B', hd: '#2B2B2B', sg: '#a39e93', ln: '#D9D4C7' } },
        { name: '藍染', sw: ['#F4F6F8', '#2E4A7D', '#6B4E2E', '#D3D9E0'], v: { bg: '#F4F6F8', ink: '#1F2733', a1: '#2E4A7D', pc: '#2E4A7D', vc: '#6B4E2E', hd: '#1F2733', sg: '#9aa3ae', ln: '#D3D9E0' } },
        { name: '抹茶', sw: ['#F5F6F0', '#5B7444', '#8A5A3B', '#D8DBCB'], v: { bg: '#F5F6F0', ink: '#2A2E25', a1: '#5B7444', pc: '#4E6539', vc: '#8A5A3B', hd: '#2A2E25', sg: '#9fa395', ln: '#D8DBCB' } }
      ],
      css: 'body{background:var(--bg);color:var(--ink);font-family:"Noto Serif TC",serif}' +
        '.zh{max-width:1120px;margin:0 auto;padding:72px 24px 64px;display:flex;gap:56px;align-items:stretch}.zt{flex:0 0 auto;display:flex;flex-direction:row-reverse;gap:20px;align-items:flex-start}' +
        '.vt{writing-mode:vertical-rl;font-weight:700;letter-spacing:.28em;font-size:clamp(34px,4vw,54px);line-height:1.35;margin:0;color:var(--ink)}.vd{writing-mode:vertical-rl;font-size:15px;letter-spacing:.3em;color:#888;font-family:"Noto Sans TC",sans-serif}' +
        '.seal{writing-mode:vertical-rl;background:var(--a1);color:#fff;padding:12px 7px;font-size:14px;letter-spacing:.2em;border-radius:3px}.vs{writing-mode:vertical-rl;font-size:17px;letter-spacing:.2em;color:#666}' +
        '.zh .hero{flex:1;border-radius:2px;background:#e4e0d6}@media(max-width:760px){.zh{flex-direction:column;gap:28px;padding-top:40px}.zt{flex-direction:column}.vt,.vd,.seal,.vs{writing-mode:horizontal-tb}.seal{align-self:flex-start;padding:4px 10px}}' +
        'main{padding-top:24px}.narrow{max-width:820px}main h2{font-size:17px;letter-spacing:.45em;font-weight:500;border-bottom:1px solid var(--ink);padding-bottom:14px}' +
        '.zl{list-style:none;margin:0;padding:0}.zl li{display:grid;grid-template-columns:56px minmax(0,1fr) auto;gap:18px;align-items:center;padding:24px 0;border-bottom:1px solid var(--ln)}' +
        '.zn{font-size:14px;color:var(--a1);letter-spacing:.12em;font-family:"Noto Sans TC",sans-serif}.znm{font-size:20px;font-weight:500}' +
        '.zl .bts{flex-wrap:nowrap;gap:22px}.zl .bt{flex:0 0 auto;background:none!important;border:0!important;border-bottom:1px solid currentColor!important;border-radius:0;min-height:36px;padding:0 2px;font-weight:500;font-family:"Noto Sans TC",sans-serif}' +
        '.zl .bp{color:var(--pc)}.zl .bv{color:var(--vc)}.zl .bt svg{display:none}.zl .bp::after,.zl .bv::after{content:"→";margin-left:6px}.zl .bx{opacity:.45;border-bottom-style:dashed!important}' +
        '@media(max-width:600px){.zl li{grid-template-columns:40px minmax(0,1fr)}.zl .bts{grid-column:2}}' +
        '.staff{padding:56px 0}footer{background:transparent;color:#999;border-top:1px solid var(--ln);font-family:"Noto Sans TC",sans-serif;letter-spacing:.15em}' },

    scrap: { name: '拼貼手帳', group: 'base', layout: 'split', page: 'scrap', font: 'Huninn&family=Iansui&family=Noto+Serif+TC:wght@900&family=Noto+Sans+TC:wght@400;700;900', empty: '#cbb38d',
      v: { on: '#fff', ovc: 'transparent', pt: '#fff', vt: '#fff' },
      pal: [
        { name: '牛皮紙', sw: ['#D9C3A0', '#E4572E', '#F7C948', '#2E86AB'], v: { bg: '#D9C3A0', ink: '#3B2A1A', a1: '#E4572E', a2: '#F7C948', a3: '#2E86AB', pc: '#C84B26', vc: '#1F6F95', hd: '#3B2A1A', sg: '#7d6a52', dot: 'rgba(0,0,0,.05)' } },
        { name: '點點筆記本', sw: ['#FAFAF7', '#FF6B6B', '#FFD93D', '#4D96FF'], v: { bg: '#FAFAF7', ink: '#2A2A2A', a1: '#FF6B6B', a2: '#FFD93D', a3: '#4D96FF', pc: '#D64545', vc: '#2F6FD6', hd: '#2A2A2A', sg: '#999', dot: 'rgba(0,0,0,.14)' } },
        { name: '粉嫩', sw: ['#FFF0F3', '#FF8FAB', '#FFE066', '#9B5DE5'], v: { bg: '#FFF0F3', ink: '#3D2A35', a1: '#FF8FAB', a2: '#FFE066', a3: '#9B5DE5', pc: '#C9416F', vc: '#7B3FC4', hd: '#3D2A35', sg: '#a8919c', dot: 'rgba(155,93,229,.12)' } }
      ],
      css: 'body{background:radial-gradient(circle,var(--dot) 1.4px,transparent 1.8px) 0 0/22px 22px,var(--bg);color:var(--ink);font-family:Huninn,"Noto Sans TC",sans-serif}' +
        '.sh{position:relative;overflow:hidden;padding:56px 0 48px}.shw{display:flex;flex-wrap:wrap;gap:44px;align-items:center}.stx{flex:1 1 380px;position:relative}' +
        '.lbl{display:inline-block;background:#fff;border:2px dashed var(--a1);padding:4px 12px;transform:rotate(-2deg);font-weight:700}' +
        '.ransom{display:flex;flex-wrap:wrap;gap:6px;margin:18px 0;line-height:1}.ransom span{display:inline-block;padding:6px 8px;font-weight:900;font-size:clamp(28px,4.4vw,54px);box-shadow:2px 3px 0 rgba(0,0,0,.18)}' +
        '.r0{background:#fff;color:#111;transform:rotate(-4deg);font-family:"Noto Serif TC",serif}.r1{background:var(--a1);color:#fff;transform:rotate(3deg)}.r2{background:#111;color:var(--a2);transform:rotate(-2deg)}' +
        '.r3{background:var(--a2);color:#111;transform:rotate(5deg);font-family:"Noto Serif TC",serif}.r4{background:var(--a3);color:#fff;transform:rotate(-6deg)}.r5{background:#fff;color:var(--a3);transform:rotate(2deg);border:2px solid #111}' +
        '.ssub{font-family:Iansui,sans-serif;font-size:22px;margin:0}.sdate{font-family:Iansui,sans-serif;font-size:18px;margin-top:6px}' +
        '.pola{flex:1 1 420px;background:#fff;padding:14px 14px 60px;box-shadow:0 12px 30px rgba(0,0,0,.22);transform:rotate(2.5deg);position:relative}' +
        '.pola::before{content:"";position:absolute;top:-14px;left:50%;width:130px;height:32px;margin-left:-65px;background:color-mix(in srgb,var(--a2) 75%,transparent);transform:rotate(-4deg);z-index:3}' +
        '.pola .cap{position:absolute;left:0;right:0;bottom:16px;text-align:center;font-family:Iansui,sans-serif;font-size:21px}.st{position:absolute;font-style:normal;color:var(--a1);font-size:44px}.s1{left:3%;top:18px;transform:rotate(-15deg)}.s2{right:3%;bottom:18px;color:var(--a3)}.s3{left:46%;bottom:6px;color:var(--a2);font-size:32px}' +
        'main h2{font-family:Iansui,sans-serif;font-weight:400;font-size:40px;display:inline-block;background:linear-gradient(transparent 60%,color-mix(in srgb,var(--a2) 80%,transparent) 60%)}.lead{margin-top:8px}' +
        '.notes{columns:4 220px;column-gap:24px}.note{break-inside:avoid;margin:0 0 28px;padding:30px 18px 18px;position:relative;box-shadow:0 6px 14px rgba(0,0,0,.12)}' +
        '.n0{background:#FFF3A8;transform:rotate(-1.5deg)}.n1{background:#FFD6E0;transform:rotate(1.2deg)}.n2{background:#D6F0FF;transform:rotate(-.8deg)}.n3{background:#fff repeating-linear-gradient(transparent 0 27px,#cfe0f3 27px 28px);transform:rotate(1.8deg)}' +
        '.wt{position:absolute;top:-10px;left:28%;width:84px;height:22px;background:color-mix(in srgb,var(--a1) 55%,transparent);transform:rotate(-6deg)}.n1 .wt{background:color-mix(in srgb,var(--a3) 50%,transparent);left:auto;right:18%;transform:rotate(5deg)}' +
        '.nn{font-family:Iansui,sans-serif;font-size:15px;opacity:.7}.note .nm{font-weight:700;font-size:20px;margin:4px 0 12px;line-height:1.35}.bt{border-radius:999px}footer{background:var(--ink);color:#fff}' },

    story: { name: '滾動敘事', group: 'base', layout: 'over', page: 'story', font: 'Bebas+Neue&family=Noto+Sans+TC:wght@400;700;900', empty: '#222',
      v: { on: '#fff', ovc: 'rgba(0,0,0,.45)', hd: '#fff' },
      pal: [
        { name: '夜幕', sw: ['#000000', '#FFD23F', '#FFFFFF', '#222222'], v: { bg: '#000', ink: '#fff', a1: '#FFD23F', a3: '#1d1d1d', pc: '#FFD23F', pt: '#111', vc: '#fff', vt: '#111', sg: '#9a9a9a' } },
        { name: '暖陽', sw: ['#1a100a', '#FF8A3D', '#FFE3C2', '#3a2418'], v: { bg: '#1a100a', ink: '#fff', a1: '#FF8A3D', a3: '#3a2418', pc: '#FF8A3D', pt: '#111', vc: '#FFE3C2', vt: '#111', sg: '#a08a7a' } },
        { name: '海藍', sw: ['#06141d', '#5CE1E6', '#FFFFFF', '#0b2a3a'], v: { bg: '#06141d', ink: '#fff', a1: '#5CE1E6', a3: '#0b2a3a', pc: '#5CE1E6', pt: '#06141d', vc: '#fff', vt: '#06141d', sg: '#8aa3b0' } }
      ],
      css: 'body{background:var(--bg);color:#fff;font-family:"Noto Sans TC",sans-serif}.hero.sti{height:100vh;height:100svh;min-height:520px}' +
        '.sc{align-items:center;text-align:center;justify-content:center!important;padding-bottom:40px!important}.sc .badge{align-self:center}h1{font-weight:900;letter-spacing:4px;line-height:1.1}' +
        '.badge{border:1px solid var(--a1);color:var(--a1);padding:4px 16px;letter-spacing:4px;font-size:14px}.sub{font-size:19px;letter-spacing:2px}' +
        'main{padding:0}.sec{position:relative;min-height:88vh;display:flex;align-items:flex-end;background-size:cover;background-position:center;background-color:var(--a3)}' +
        '.sec::before{content:"";position:absolute;inset:0;background:linear-gradient(0deg,rgba(0,0,0,.78),rgba(0,0,0,.12) 62%)}.sin{position:relative;max-width:1120px;width:100%;margin:0 auto;padding:0 24px 84px}' +
        '.sno{font-family:"Bebas Neue",sans-serif;font-size:28px;letter-spacing:6px;color:var(--a1)}.snm{font-size:clamp(34px,6vw,72px);font-weight:900;margin:6px 0 26px!important;line-height:1.1}' +
        '.sin .bts{max-width:440px}.sec:nth-child(even) .sin{text-align:right}.sec:nth-child(even) .bts{margin-left:auto}.bt{min-height:52px;font-size:17px;border-radius:999px}.bx{color:rgba(255,255,255,.75)!important;border-color:rgba(255,255,255,.6)!important}' +
        '.staff{background:#000;color:#bbb;font-size:15px;padding:96px 0}.staff span{display:block;margin:6px 0}.staff .units{color:#fff;font-size:17px;margin-bottom:18px!important}footer{background:#000;color:#777}' },
    /* ===== 全新風格（各自有版型；色系另選） ===== */
    comic: { name: '漫畫', group: 'base', layout: 'band', card: 'cx', en: true, font: 'Bangers&family=Noto+Sans+TC:wght@500;700;900', empty: '#9ec5ff',
      v: { on: '#fff', ovc: 'transparent', bb: '#fff', pt: '#fff', vt: '#fff' },
      pal: [
        { name: '經典紅黃', sw: ['#FFF6D6', '#E63946', '#FFD60A', '#1D7AF2'], v: { bg: '#FFF6D6', ink: '#111', a1: '#E63946', a2: '#FFD60A', a3: '#1D7AF2', pc: '#D62839', vc: '#1565D8', hd: '#111', sg: '#8a7f60' } },
        { name: '粉紫', sw: ['#FFF0F6', '#D6336C', '#FFC9DE', '#7048E8'], v: { bg: '#FFF0F6', ink: '#1b1020', a1: '#D6336C', a2: '#FFC9DE', a3: '#7048E8', pc: '#C2255C', vc: '#6741D9', hd: '#1b1020', sg: '#9a8090' } },
        { name: '綠橘', sw: ['#F1FFE8', '#F76707', '#B2F2BB', '#2B8A3E'], v: { bg: '#F1FFE8', ink: '#13240f', a1: '#F76707', a2: '#B2F2BB', a3: '#2B8A3E', pc: '#D9480F', vc: '#2B8A3E', hd: '#13240f', sg: '#7d8f73' } },
        { name: '黑白網點', sw: ['#F5F5F5', '#111111', '#DDDDDD', '#555555'], v: { bg: '#F5F5F5', ink: '#111', a1: '#111', a2: '#DDDDDD', a3: '#555', pc: '#111', vc: '#555', hd: '#111', sg: '#999' } }
      ],
      decor: '<div class="dots" aria-hidden="true"></div><div class="pow" aria-hidden="true">POW!</div>',
      tpl: function (a, num, btns, nm) { return '<div class="cap">第 ' + num + ' 格</div><div class="burst">' + num + '</div><div class="nm">' + nm + '</div><div class="bts">' + btns + '</div>'; },
      css: 'body{background:radial-gradient(circle,rgba(0,0,0,.07) 1.2px,transparent 1.6px) 0 0/12px 12px,var(--bg);color:var(--ink);font-family:"Noto Sans TC",sans-serif}' +
        '.hero{background:var(--a3);border-bottom:5px solid #111}.dots{position:absolute;inset:0;background:radial-gradient(circle,rgba(0,0,0,.3) 1.5px,transparent 2px) 0 0/10px 10px;mix-blend-mode:multiply}' +
        '.pow{position:absolute;right:7%;top:44px;width:170px;height:170px;background:var(--a2);clip-path:polygon(50% 0,61% 33%,98% 22%,72% 50%,100% 78%,62% 68%,50% 100%,38% 68%,0 78%,28% 50%,2% 22%,39% 33%);display:flex;align-items:center;justify-content:center;font-family:Bangers,sans-serif;font-size:34px;color:#111;transform:rotate(-10deg);z-index:1}' +
        '.band{background:#fff;border:5px solid #111;border-radius:40px;position:relative;box-shadow:8px 8px 0 #111}.band::before{content:"";position:absolute;left:60px;bottom:-42px;border:22px solid transparent;border-top:42px solid #111;border-bottom:0}.band::after{content:"";position:absolute;left:67px;bottom:-28px;border:15px solid transparent;border-top:30px solid #fff;border-bottom:0}' +
        '.badge{background:var(--a2);color:#111;border:3px solid #111;font-weight:900;padding:4px 14px;transform:rotate(-2deg)}h1{font-weight:900;line-height:1.1}.sub{font-weight:700;font-size:20px}.en{font-family:Bangers,sans-serif;font-size:38px;letter-spacing:2px;color:var(--a1)}' +
        'main h2{font-family:Bangers,"Noto Sans TC",sans-serif;font-size:44px;letter-spacing:1px}.lead{color:#555}.grid{gap:34px 28px}' +
        '.card{background:#fff;border:4px solid #111;padding:46px 18px 18px;position:relative;box-shadow:6px 6px 0 #111;overflow:visible}.card:nth-child(odd){transform:rotate(-1deg)}.card:nth-child(even){transform:rotate(1deg)}' +
        '.cap{position:absolute;left:-4px;top:-4px;background:var(--a2);border:4px solid #111;padding:2px 10px;font-weight:900;font-size:14px}' +
        '.burst{position:absolute;right:-16px;top:-20px;width:60px;height:60px;background:var(--a1);clip-path:polygon(50% 0,61% 33%,98% 22%,72% 50%,100% 78%,62% 68%,50% 100%,38% 68%,0 78%,28% 50%,2% 22%,39% 33%);display:flex;align-items:center;justify-content:center;color:#fff;font-family:Bangers,sans-serif;font-size:22px}' +
        '.nm{font-weight:900;margin-bottom:14px}.bt{border:3px solid #111!important;border-radius:6px;font-weight:900;box-shadow:3px 3px 0 #111}.bx{box-shadow:none}footer{background:#111;color:var(--a2)}' },

    pixel: { name: '電玩像素', group: 'base', layout: 'over', card: 'cx', en: true, font: 'Press+Start+2P&family=Noto+Sans+TC:wght@500;700;900', empty: '#3b3f6b',
      v: { on: '#fff', ovc: 'rgba(0,0,0,.45)' },
      pal: [
        { name: '紅白機', sw: ['#1A1C2C', '#FF004D', '#29ADFF', '#FFEC27'], v: { bg: '#1A1C2C', ink: '#F4F4F4', a1: '#FF004D', a2: '#29ADFF', a3: '#FFEC27', pc: '#FF004D', pt: '#1A1C2C', vc: '#29ADFF', vt: '#1A1C2C', hd: '#fff', sg: '#6b7090', bb: '#1A1C2C' } },
        { name: 'Game Boy 綠', sw: ['#0F380F', '#306230', '#8BAC0F', '#9BBC0F'], v: { bg: '#0F380F', ink: '#9BBC0F', a1: '#8BAC0F', a2: '#9BBC0F', a3: '#9BBC0F', pc: '#9BBC0F', pt: '#0F380F', vc: '#8BAC0F', vt: '#0F380F', hd: '#9BBC0F', on: '#9BBC0F', sg: '#5c7f2a', bb: '#0F380F' } },
        { name: '夢幻紫', sw: ['#2B1B4D', '#FF77A8', '#7CF5FF', '#FFD166'], v: { bg: '#2B1B4D', ink: '#F5E9FF', a1: '#FF77A8', a2: '#7CF5FF', a3: '#FFD166', pc: '#FF77A8', pt: '#2B1B4D', vc: '#7CF5FF', vt: '#2B1B4D', hd: '#fff', sg: '#8a7bb0', bb: '#2B1B4D' } }
      ],
      decor: '<div class="scan" aria-hidden="true"></div><div class="hp" aria-hidden="true"><span>HP</span><i></i></div>',
      tpl: function (a, num, btns, nm) { return '<div class="lv">LV.' + num + '</div><div class="nm">▶ ' + nm + '</div><div class="bts">' + btns + '</div>'; },
      css: 'body{background:var(--bg);color:var(--ink);font-family:"Noto Sans TC",sans-serif}.hero{background:#2a2d55}' +
        '.scan{position:absolute;inset:0;background:repeating-linear-gradient(0deg,rgba(0,0,0,.28) 0 2px,transparent 2px 4px);pointer-events:none;z-index:1}' +
        '.hp{position:absolute;left:24px;top:24px;display:flex;align-items:center;gap:10px;font-family:"Press Start 2P",monospace;font-size:14px;color:var(--a3);z-index:2}.hp i{width:180px;height:16px;background:linear-gradient(90deg,var(--a1) 80%,#333 80%);box-shadow:0 0 0 3px #fff}' +
        '.tx{z-index:2}.en{font-family:"Press Start 2P",monospace;font-size:20px;color:var(--a3);letter-spacing:2px}' +
        'h1{font-weight:900;line-height:1.25;background:rgba(0,0,0,.65);color:#fff!important;padding:14px 22px;align-self:flex-start;box-shadow:0 0 0 4px #fff,0 0 0 8px #000;text-shadow:none!important}' +
        '.badge{background:var(--a2);color:#111;padding:6px 12px;box-shadow:0 0 0 3px #fff;font-weight:700}.sub{font-size:18px}.band{box-shadow:0 0 0 4px #fff,0 0 0 8px #000}' +
        'main h2{font-family:"Press Start 2P","Noto Sans TC",monospace;font-size:24px;color:var(--a3);line-height:1.6}.lead{opacity:.8}.grid{gap:30px}' +
        '.card{background:rgba(0,0,0,.35);padding:18px;box-shadow:0 0 0 4px var(--ink),0 0 0 8px #000;margin:8px;overflow:visible}' +
        '.lv{font-family:"Press Start 2P",monospace;font-size:14px;color:var(--a3);margin-bottom:12px}.nm{font-weight:700;margin-bottom:14px}' +
        '.bt{border-radius:0;clip-path:polygon(0 6px,6px 6px,6px 0,calc(100% - 6px) 0,calc(100% - 6px) 6px,100% 6px,100% calc(100% - 6px),calc(100% - 6px) calc(100% - 6px),calc(100% - 6px) 100%,6px 100%,6px calc(100% - 6px),0 calc(100% - 6px))}' +
        'footer{background:#000;color:var(--a3);font-family:"Press Start 2P","Noto Sans TC",monospace;font-size:11px;line-height:1.8}' },

    sketch: { name: '鉛筆素描', group: 'more', layout: 'split', card: 'g', font: 'Iansui&family=LXGW+WenKai+TC:wght@400;700&family=Noto+Sans+TC:wght@400;700', empty: '#e3e0d8',
      v: { on: '#fff', ovc: 'rgba(0,0,0,.35)', bb: '#fff', pt: '#fff', vt: '#fff' },
      pal: [
        { name: '石墨灰', sw: ['#FBFAF6', '#2E2E2E', '#888888', '#E8E4DA'], v: { bg: '#FBFAF6', ink: '#2E2E2E', a1: '#888', a2: '#E8E4DA', pc: '#2E2E2E', vc: '#5E5E5E', hd: '#2E2E2E', sub: '#555', sg: '#9a9a9a', flt: 'grayscale(1) contrast(1.05)' } },
        { name: '炭筆咖啡', sw: ['#F7F1E6', '#3B2A1E', '#7A5230', '#EADBC4'], v: { bg: '#F7F1E6', ink: '#3B2A1E', a1: '#9c7a58', a2: '#EADBC4', pc: '#3B2A1E', vc: '#7A5230', hd: '#3B2A1E', sub: '#6b5440', sg: '#a8957e', flt: 'grayscale(.4) sepia(.55)' } },
        { name: '藍筆', sw: ['#F6F8FC', '#1F2F5C', '#3355AA', '#DCE4F5'], v: { bg: '#F6F8FC', ink: '#1F2F5C', a1: '#6f86c4', a2: '#DCE4F5', pc: '#1F2F5C', vc: '#3355AA', hd: '#1F2F5C', sub: '#44568a', sg: '#8b97b8', flt: 'grayscale(1) sepia(.35) hue-rotate(190deg)' } }
      ],
      decor: '<div class="tape t1" aria-hidden="true"></div><div class="tape t2" aria-hidden="true"></div>',
      css: 'body{background:repeating-linear-gradient(-8deg,transparent 0 6px,rgba(0,0,0,.02) 6px 7px),var(--bg);color:var(--ink);font-family:"LXGW WenKai TC","Noto Sans TC",sans-serif}' +
        '.hero{background:var(--a2)}.top .hero{border:2px solid var(--ink);border-radius:3px 7px 4px 9px;box-shadow:5px 6px 0 -1px var(--bg),6px 7px 0 0 var(--a1);transform:rotate(1.2deg)}' +
        '.tape{position:absolute;top:-6px;width:110px;height:30px;background:rgba(255,252,220,.75);z-index:2}.t1{left:20px;transform:rotate(-8deg)}.t2{right:20px;transform:rotate(7deg)}' +
        'h1{font-family:Iansui,"LXGW WenKai TC",sans-serif;font-weight:400;line-height:1.25}.out h1{padding-bottom:12px;background:url("data:image/svg+xml,%3Csvg xmlns=%27http://www.w3.org/2000/svg%27 viewBox=%270 0 300 12%27%3E%3Cpath d=%27M2 8 C60 2 120 11 180 5 S270 9 298 4%27 fill=%27none%27 stroke=%27%23777%27 stroke-width=%272.5%27 stroke-linecap=%27round%27/%3E%3C/svg%3E") left bottom/100% 12px no-repeat}' +
        '.badge{font-size:16px;border:1.5px solid var(--ink);border-radius:20px 8px 18px 10px;padding:4px 12px}.sub{font-size:20px}.date{font-size:17px}' +
        'main h2{font-family:Iansui,"LXGW WenKai TC",sans-serif;font-weight:400;font-size:40px}.grid{gap:30px 24px}' +
        '.card{background:#fff;border:1.6px solid var(--ink);border-radius:6px 14px 8px 12px;box-shadow:4px 5px 0 -1px #fff,5px 6px 0 0 var(--a1);position:relative;overflow:visible}' +
        '.card::before{content:"";position:absolute;top:-10px;left:50%;width:70px;height:20px;margin-left:-35px;background:rgba(240,235,200,.85);transform:rotate(-3deg)}' +
        '.num{background:none;border:1.6px solid var(--ink);color:var(--ink);font-family:Iansui,sans-serif}.nm{font-weight:700}' +
        '.bt{border-radius:10px 4px 12px 6px;border:1.6px solid var(--ink)!important}footer{background:transparent;color:var(--ink);border-top:1.6px dashed var(--ink)}' },

    retro: { name: '懷舊復古', group: 'more', layout: 'over', card: 'band', en: true, font: 'Shrikhand&family=Noto+Serif+TC:wght@700;900&family=Noto+Sans+TC:wght@400;700', empty: '#d9a066',
      v: { tsh: '3px 3px 0 var(--a1),6px 6px 0 var(--a3)', pt: '#fff', vt: '#fff' },
      pal: [
        { name: '七〇年代', sw: ['#FFF1DC', '#E76F2A', '#F2B134', '#8C4A2F'], v: { bg: '#FFF1DC', ink: '#3E2415', a1: '#E76F2A', a2: '#F2B134', a3: '#8C4A2F', pc: '#C4501B', vc: '#6B3A23', hd: '#3E2415', on: '#FFF1DC', ovc: 'rgba(140,74,47,.38)', sg: '#a08670', bb: '#FFF1DC' } },
        { name: '薄荷粉', sw: ['#FDF0F0', '#F28C8C', '#9ED8C4', '#E9B872'], v: { bg: '#FDF0F0', ink: '#3A2E39', a1: '#F28C8C', a2: '#9ED8C4', a3: '#E9B872', pc: '#C2414B', vc: '#2F7D6B', hd: '#3A2E39', on: '#fff', ovc: 'rgba(58,46,57,.35)', sg: '#a8939a', bb: '#FDF0F0' } },
        { name: '復古藍', sw: ['#EEF4F7', '#E08E45', '#F4D35E', '#2E6F95'], v: { bg: '#EEF4F7', ink: '#1F3440', a1: '#E08E45', a2: '#F4D35E', a3: '#2E6F95', pc: '#B85C1E', vc: '#2E6F95', hd: '#1F3440', on: '#fff', ovc: 'rgba(31,52,64,.38)', sg: '#8a9aa3', bb: '#EEF4F7' } }
      ],
      decor: '<div class="groove" aria-hidden="true"></div>',
      css: 'body{background:var(--bg);color:var(--ink);font-family:"Noto Sans TC",sans-serif}.hero{background:var(--a3)}.sl{filter:sepia(.35) saturate(1.1)}.ov{mix-blend-mode:multiply}' +
        '.groove{position:absolute;right:-60px;bottom:-60px;width:380px;height:380px;border-radius:50%;background:radial-gradient(circle,var(--bg) 0 70px,var(--a3) 70px 120px,var(--a1) 120px 170px,var(--a2) 170px 220px,transparent 220px);z-index:1}' +
        '.tx{z-index:2}.en{font-family:Shrikhand,cursive;font-size:42px;color:var(--a2)}h1{font-family:"Noto Serif TC",serif;font-weight:900;line-height:1.12}' +
        '.badge{background:var(--a2);color:var(--ink);border-radius:999px;padding:6px 18px;font-weight:700}.sub{font-size:20px;font-weight:700}.band{border-radius:30px;border:3px solid var(--ink)}' +
        'main h2{font-family:Shrikhand,"Noto Serif TC",serif;font-size:42px;color:var(--a3);font-weight:400}.lead{opacity:.8}' +
        '.card{background:#fff;border-radius:24px;border:3px solid var(--ink)}.card.band .num{background:linear-gradient(var(--a1) 0 33%,var(--a2) 33% 66%,var(--a3) 66%);color:#fff;font-family:Shrikhand,cursive;font-weight:400;text-shadow:2px 2px 0 var(--ink)}' +
        '.nm{font-weight:700}.bt{border-radius:999px}footer{background:var(--a3);color:#fff}' },

    sports: { name: '運動賽事', group: 'base', layout: 'over', card: 'cx', en: true, font: 'Anton&family=Noto+Sans+TC:wght@500;700;900', empty: '#3a4a6b',
      v: { on: '#fff', ovc: 'rgba(5,10,25,.45)', pt: '#fff', vt: '#fff', bb: '#fff' },
      pal: [
        { name: '紅藍', sw: ['#F2F4F8', '#E10600', '#0B3D91', '#FFC400'], v: { bg: '#F2F4F8', ink: '#0B1730', a1: '#E10600', a2: '#0B3D91', a3: '#FFC400', pc: '#E10600', vc: '#0B3D91', hd: '#0B1730', sg: '#8890a3' } },
        { name: '綠金', sw: ['#F3F6F2', '#0B7A3E', '#111111', '#D4A017'], v: { bg: '#F3F6F2', ink: '#0E2A1B', a1: '#0B7A3E', a2: '#111', a3: '#D4A017', pc: '#0B7A3E', vc: '#111', hd: '#0E2A1B', sg: '#87958c' } },
        { name: '橘黑', sw: ['#F6F3F0', '#FF5A00', '#141414', '#FFD000'], v: { bg: '#F6F3F0', ink: '#141414', a1: '#D94C00', a2: '#141414', a3: '#FFD000', pc: '#D94C00', vc: '#141414', hd: '#141414', sg: '#9a928a' } }
      ],
      decor: '<div class="speed" aria-hidden="true"></div><div class="live">LIVE</div>',
      tpl: function (a, num, btns, nm) { return '<div class="jn">' + num + '</div><div class="strip">' + nm + '</div><div class="bts">' + btns + '</div>'; },
      css: 'body{background:var(--bg);color:var(--ink);font-family:"Noto Sans TC",sans-serif}.hero{background:var(--a2)}' +
        '.speed{position:absolute;inset:0;background:repeating-linear-gradient(115deg,transparent 0 60px,rgba(255,255,255,.08) 60px 64px)}' +
        '.live{position:absolute;right:28px;top:28px;background:var(--a1);color:#fff;font-family:Anton,sans-serif;letter-spacing:3px;padding:4px 14px 4px 30px;font-size:20px;z-index:2}.live::before{content:"";position:absolute;left:12px;top:50%;width:10px;height:10px;margin-top:-5px;border-radius:50%;background:#fff}' +
        '.tx{z-index:2}.en{font-family:Anton,sans-serif;font-size:46px;letter-spacing:4px;color:var(--a3)}' +
        'h1{font-weight:900;line-height:1.15;background:var(--a2);color:#fff!important;padding:8px 26px;transform:skewX(-10deg);align-self:flex-start;box-shadow:12px 0 0 var(--a1);text-shadow:none!important}' +
        '.badge{background:var(--a3);color:#111;font-weight:900;padding:4px 14px;transform:skewX(-10deg)}.sub{background:rgba(0,0,0,.65);color:#fff!important;padding:6px 16px;align-self:flex-start;font-weight:700;text-shadow:none!important}' +
        '.band{border-left:10px solid var(--a1)}main h2{font-family:Anton,"Noto Sans TC",sans-serif;font-size:46px;letter-spacing:1px;font-weight:400}' +
        '.card{background:var(--ink);color:#fff;border-radius:6px;position:relative}.jn{font-family:Anton,sans-serif;font-size:84px;line-height:1;color:transparent;-webkit-text-stroke:2px var(--a3);padding:14px 18px 0}' +
        '.strip{background:var(--a1);margin:8px 24px 14px -6px;padding:8px 22px;font-weight:900;font-size:19px;transform:skewX(-10deg);color:#fff}.bts{padding:0 18px 18px}' +
        '.bt{clip-path:polygon(8% 0,100% 0,92% 100%,0 100%);border-radius:0}.bpx,.bvx{color:#cfd4dd;border-color:#cfd4dd}footer{background:var(--a2);color:#fff}' },

    passport: { name: '旅遊護照', group: 'more', layout: 'split', card: 'cx', font: 'Special+Elite&family=Noto+Serif+TC:wght@700;900&family=Noto+Sans+TC:wght@400;700', empty: '#cdbf9f',
      v: { on: '#fff', ovc: 'rgba(0,0,0,.35)', bb: '#fff', pt: '#fff', vt: '#fff' },
      pal: [
        { name: '護照藍', sw: ['#F4EFE4', '#1D2B4F', '#C8102E', '#B8A27A'], v: { bg: '#F4EFE4', ink: '#1D2B4F', a1: '#1D2B4F', a2: '#C8102E', a3: '#9c875e', pc: '#1D2B4F', vc: '#C8102E', hd: '#1D2B4F', sub: '#4a5878', sg: '#9c927c' } },
        { name: '牛皮紙', sw: ['#EADCC2', '#6B4423', '#2E6B5E', '#A8875A'], v: { bg: '#EADCC2', ink: '#3D2B1F', a1: '#6B4423', a2: '#2E6B5E', a3: '#8a6b40', pc: '#6B4423', vc: '#2E6B5E', hd: '#3D2B1F', sub: '#5c4636', sg: '#9a8466' } },
        { name: '熱帶綠', sw: ['#EAF4EC', '#12372A', '#E76F51', '#2A9D8F'], v: { bg: '#EAF4EC', ink: '#12372A', a1: '#12372A', a2: '#C4502F', a3: '#2A7F74', pc: '#12372A', vc: '#C4502F', hd: '#12372A', sub: '#3c5a4d', sg: '#86a093' } }
      ],
      decor: '<div class="stamp" aria-hidden="true">✈ ARRIVED</div><div class="pmk" aria-hidden="true"></div>',
      tpl: function (a, num, btns, nm) { return '<div class="stub"><span>GATE</span><b>' + num + '</b></div><div class="tk"><div class="lb">ACTIVITY 活動</div><div class="nm">' + nm + '</div><div class="bts">' + btns + '</div></div>'; },
      css: 'body{background:repeating-linear-gradient(0deg,transparent 0 39px,rgba(0,0,0,.04) 39px 40px),repeating-linear-gradient(90deg,transparent 0 39px,rgba(0,0,0,.04) 39px 40px),var(--bg);color:var(--ink);font-family:"Noto Sans TC",sans-serif}' +
        '.hero{background:#ddd}.top .hero{border:12px solid #fff;box-shadow:0 10px 30px rgba(0,0,0,.18);transform:rotate(-1.5deg);border-radius:6px}' +
        '.stamp{position:absolute;left:20px;bottom:24px;z-index:2;font-family:"Special Elite",monospace;font-size:20px;color:var(--a2);border:3px solid var(--a2);border-radius:10px;padding:6px 14px;transform:rotate(-12deg);background:rgba(255,255,255,.75)}' +
        '.pmk{position:absolute;right:22px;top:22px;width:96px;height:96px;border:3px dashed rgba(255,255,255,.9);border-radius:50%;z-index:2}' +
        '.badge{font-family:"Special Elite",monospace;letter-spacing:3px;font-size:15px;color:var(--a2);border:2px dashed var(--a2);padding:4px 12px}h1{font-family:"Noto Serif TC",serif;font-weight:900;line-height:1.15}.sub{font-size:19px}.date{font-family:"Special Elite",monospace;font-size:16px}' +
        '.band{border-radius:14px;border-top:8px solid var(--a1)}main h2{font-family:"Noto Serif TC",serif;font-size:34px;font-weight:900}.grid{grid-template-columns:repeat(auto-fill,minmax(250px,1fr))}' +
        '.card{display:grid;grid-template-columns:78px minmax(0,1fr);background:#fff;border-radius:14px;box-shadow:0 4px 14px rgba(0,0,0,.08)}' +
        '.stub{background:var(--a1);color:#fff;display:flex;flex-direction:column;align-items:center;justify-content:center;font-family:"Special Elite",monospace;border-right:3px dashed var(--bg)}.stub span{font-size:12px;letter-spacing:2px}.stub b{font-size:30px;font-weight:400}' +
        '.tk{padding:16px}.lb{font-family:"Special Elite",monospace;font-size:11px;letter-spacing:2px;color:var(--a3);margin-bottom:4px}.nm{margin-bottom:12px;font-weight:700}.bt{border-radius:6px}' +
        'footer{background:var(--a1);color:#fff;font-family:"Special Elite","Noto Sans TC",monospace}' },

    news: { name: '新聞報紙', group: 'base', layout: 'stack', card: 'cx', font: 'Noto+Serif+TC:wght@500;700;900&family=Noto+Sans+TC:wght@400;700', empty: '#cfc8b8',
      v: { on: '#fff', ovc: 'rgba(0,0,0,.35)', pt: '#fff', vt: '#fff' },
      pal: [
        { name: '黑白報', sw: ['#F4F1EA', '#111111', '#555555', '#C8C2B4'], v: { bg: '#F4F1EA', ink: '#111', a1: '#111', a2: '#C8C2B4', pc: '#111', vc: '#555', hd: '#111', sub: '#333', sg: '#8f8a7e', bb: '#F4F1EA', flt: 'grayscale(1)' } },
        { name: '號外紅', sw: ['#F6F1E7', '#B3001B', '#1A1A1A', '#D8CFBF'], v: { bg: '#F6F1E7', ink: '#1a1a1a', a1: '#B3001B', a2: '#d8cfbf', pc: '#B3001B', vc: '#1a1a1a', hd: '#1a1a1a', sub: '#333', sg: '#958c7c', bb: '#F6F1E7', flt: 'grayscale(.5)' } },
        { name: '晚報藍', sw: ['#EFF2F5', '#1F4E79', '#0F1E2E', '#C9D3DE'], v: { bg: '#EFF2F5', ink: '#0F1E2E', a1: '#1F4E79', a2: '#c9d3de', pc: '#1F4E79', vc: '#0F1E2E', hd: '#0F1E2E', sub: '#2c3e52', sg: '#8794a3', bb: '#EFF2F5', flt: 'grayscale(.4)' } }
      ],
      pre: function (c) { return '<div class="mast"><div class="wrap"><div class="mt">' + c.esc((c.ev.school || '') + ' 運動會特刊') + '</div><div class="ml">' + (c.date ? '<span>' + c.esc(c.date) + '</span>' : '') + (c.ev.year ? '<span>' + c.esc(c.ev.year) + ' 學年度</span>' : '') + '<span>號外</span></div></div></div>'; },
      tpl: function (a, num, btns, nm) { return '<div class="sec">第 ' + num + ' 版</div><div class="nm">' + nm + '</div><div class="bts">' + btns + '</div>'; },
      css: 'body{background:var(--bg);color:var(--ink);font-family:"Noto Serif TC",serif}.sl{filter:var(--flt)}.hero{background:var(--a2)}' +
        '.mast{border-bottom:5px double var(--ink);padding:22px 0 10px;text-align:center}.mt{font-weight:900;font-size:clamp(30px,6vw,64px);letter-spacing:6px;color:var(--a1);line-height:1.2}' +
        '.ml{display:flex;justify-content:center;gap:28px;flex-wrap:wrap;border-top:1px solid var(--ink);margin-top:10px;padding-top:6px;font-size:14px;font-family:"Noto Sans TC",sans-serif}' +
        'h1{font-weight:900;line-height:1.1}.badge{font-family:"Noto Sans TC",sans-serif;font-size:13px;letter-spacing:2px;background:var(--a1);color:#fff;padding:2px 10px}.sub{font-size:20px;font-style:italic}.date{font-size:14px;font-family:"Noto Sans TC",sans-serif}' +
        '.band{border-top:4px solid var(--ink)}main h2{font-weight:900;font-size:30px;border-top:3px solid var(--ink);border-bottom:1px solid var(--ink);padding:6px 0}.lead{font-family:"Noto Sans TC",sans-serif;opacity:.75}' +
        '.grid{gap:0;border-left:1px solid var(--ink);border-top:1px solid var(--ink)}.card{border-right:1px solid var(--ink);border-bottom:1px solid var(--ink);padding:16px 18px}' +
        '.sec{font-family:"Noto Sans TC",sans-serif;font-size:12px;letter-spacing:2px;color:var(--a1);border-bottom:1px solid var(--ink);padding-bottom:4px;margin-bottom:8px}.nm{font-weight:900;font-size:22px;margin-bottom:12px}' +
        '.bt{border-radius:0;font-family:"Noto Sans TC",sans-serif}footer{border-top:5px double var(--ink);background:transparent;color:var(--ink)}' },

    cinema: { name: '電影海報', group: 'base', layout: 'over', card: 'cx', en: true, font: 'Bebas+Neue&family=Noto+Sans+TC:wght@400;700;900', empty: '#2b2b2b',
      v: { on: '#fff', ovc: 'rgba(0,0,0,.35)' },
      pal: [
        { name: '黑金', sw: ['#0A0A0A', '#D4AF37', '#EDE6D6', '#1A1A1A'], v: { bg: '#0A0A0A', ink: '#EDE6D6', a1: '#D4AF37', pc: '#D4AF37', pt: '#0A0A0A', vc: '#EDE6D6', vt: '#0A0A0A', hd: '#EDE6D6', sg: '#6b6458', bb: '#141414' } },
        { name: '黑紅', sw: ['#0A0A0A', '#E50914', '#F2F2F2', '#1A1A1A'], v: { bg: '#0A0A0A', ink: '#F2F2F2', a1: '#E50914', pc: '#E50914', pt: '#fff', vc: '#F2F2F2', vt: '#0A0A0A', hd: '#F2F2F2', sg: '#6b6b6b', bb: '#141414' } },
        { name: '藍橘', sw: ['#0B1624', '#FF8A3D', '#8EC5E8', '#13243A'], v: { bg: '#0B1624', ink: '#E6EEF5', a1: '#FF8A3D', pc: '#FF8A3D', pt: '#0B1624', vc: '#8EC5E8', vt: '#0B1624', hd: '#E6EEF5', sg: '#5f7186', bb: '#13243A' } }
      ],
      decor: '<div class="vig" aria-hidden="true"></div><div class="lbx t" aria-hidden="true"></div><div class="lbx b" aria-hidden="true"></div>',
      tpl: function (a, num, btns, nm) { return '<div class="sc">SCENE ' + num + '</div><div class="nm">' + nm + '</div><div class="bts">' + btns + '</div>'; },
      css: 'body{background:var(--bg);color:var(--ink);font-family:"Noto Sans TC",sans-serif}.hero{background:#111}' +
        '.vig{position:absolute;inset:0;background:radial-gradient(ellipse at center,transparent 40%,rgba(0,0,0,.7))}.lbx{position:absolute;left:0;right:0;height:9%;background:#000;z-index:1}.lbx.t{top:0}.lbx.b{bottom:0}' +
        '.L-over .tx{align-items:center;text-align:center;justify-content:center;padding-bottom:0;z-index:2}.L-over .badge{align-self:center}' +
        '.en{font-family:"Bebas Neue",sans-serif;font-size:26px;letter-spacing:12px;color:var(--a1)}h1{font-weight:900;letter-spacing:6px;line-height:1.1}' +
        '.badge{border:1px solid var(--a1);color:var(--a1);letter-spacing:4px;padding:4px 16px;font-size:14px}.sub{letter-spacing:3px;font-size:18px}.band{border-top:2px solid var(--a1)}' +
        'main h2{font-family:"Bebas Neue","Noto Sans TC",sans-serif;font-size:46px;letter-spacing:4px;color:var(--a1);font-weight:400}.lead{opacity:.7}' +
        '.card{background:var(--bb);padding:18px 36px;position:relative;border-radius:4px}' +
        '.card::before,.card::after{content:"";position:absolute;top:0;bottom:0;width:18px;background:radial-gradient(circle,var(--bg) 3.5px,transparent 4px) 50% 0/18px 18px repeat-y,#000}.card::before{left:0}.card::after{right:0}' +
        '.sc{font-family:"Bebas Neue",sans-serif;letter-spacing:4px;color:var(--a1);font-size:20px;margin-bottom:6px}.nm{font-weight:700;margin-bottom:14px}.bt{border-radius:2px}' +
        'footer{background:#000;color:var(--a1);letter-spacing:3px}' },

    nature: { name: '大自然', group: 'more', layout: 'split', card: 'g', font: 'LXGW+WenKai+TC:wght@400;700&family=Noto+Serif+TC:wght@700;900&family=Noto+Sans+TC:wght@400;700', empty: '#cfe0c3',
      v: { on: '#fff', ovc: 'rgba(0,0,0,.3)', bb: '#fff', pt: '#fff', vt: '#fff' },
      pal: [
        { name: '森林', sw: ['#F1F5EC', '#4F7942', '#A7C957', '#8A5A2B'], v: { bg: '#F1F5EC', ink: '#23361F', a1: '#4F7942', a2: '#A7C957', pc: '#3F6834', vc: '#8A5A2B', hd: '#23361F', sub: '#4b5e45', sg: '#8d9a86' } },
        { name: '海洋', sw: ['#EEF6F7', '#2A7F8F', '#8FD3D9', '#B55A30'], v: { bg: '#EEF6F7', ink: '#123A44', a1: '#2A7F8F', a2: '#8FD3D9', pc: '#1F6F7D', vc: '#B55A30', hd: '#123A44', sub: '#3e626b', sg: '#83a0a6' } },
        { name: '秋楓', sw: ['#FBF2E7', '#C2581F', '#F2A65A', '#4F6F3A'], v: { bg: '#FBF2E7', ink: '#4A2A12', a1: '#C2581F', a2: '#F2A65A', pc: '#A9471A', vc: '#4F6F3A', hd: '#4A2A12', sub: '#6e4c33', sg: '#a88f78' } }
      ],
      decor: '<i class="lf l1" aria-hidden="true"></i><i class="lf l2" aria-hidden="true"></i><i class="lf l3" aria-hidden="true"></i>',
      css: 'body{background:var(--bg);color:var(--ink);font-family:"Noto Sans TC",sans-serif}.hero{background:var(--a2)}.top .hero{border-radius:62% 38% 46% 54%/45% 55% 45% 55%}' +
        '.lf{position:absolute;width:90px;height:90px;border-radius:0 85% 0 85%;background:var(--a2);opacity:.92;z-index:1;box-shadow:inset -6px 6px 0 rgba(255,255,255,.25)}.l1{right:8%;top:10%;transform:rotate(18deg)}.l2{right:16%;top:22%;width:56px;height:56px;background:var(--a1);transform:rotate(-30deg)}.l3{left:6%;bottom:10%;width:70px;height:70px;transform:rotate(110deg)}' +
        'h1{font-family:"Noto Serif TC",serif;font-weight:900;line-height:1.15}.badge{background:var(--a2);color:var(--ink);border-radius:999px 999px 999px 0;padding:6px 16px;font-weight:700}.sub{font-family:"LXGW WenKai TC",sans-serif;font-size:21px}.date{font-size:17px}' +
        '.band{border-radius:40px 8px 40px 8px}main{background:#fff;border-radius:60px 60px 0 0}main h2{font-family:"Noto Serif TC",serif;font-size:34px;font-weight:900}' +
        '.card{background:var(--bg);border-radius:28px 6px 28px 6px}.card.g .num{border-radius:0 50% 0 50%;background:var(--a1);color:#fff}.nm{font-family:"LXGW WenKai TC",sans-serif;font-weight:700}' +
        '.bt{border-radius:999px}.staff{background:#fff}footer{background:var(--ink);color:#fff}' },

    papercut: { name: '剪紙', group: 'more', layout: 'over', card: 'g', font: 'Noto+Serif+TC:wght@700;900&family=Noto+Sans+TC:wght@400;700', empty: '#f0b48a',
      v: { on: '#fff', ovc: 'rgba(0,0,0,.25)', bb: '#fff', pt: '#fff', vt: '#fff' },
      pal: [
        { name: '喜慶紅', sw: ['#FFF4E6', '#C8102E', '#E85D3F', '#F4A261'], v: { bg: '#FFF4E6', ink: '#5A1010', a1: '#C8102E', a2: '#E85D3F', a3: '#F4A261', pc: '#B00D27', vc: '#5A1010', hd: '#5A1010', sg: '#a88c7a' } },
        { name: '彩虹紙', sw: ['#FFFDF7', '#FF6B6B', '#FFD93D', '#6BCB77'], v: { bg: '#FFFDF7', ink: '#2D2A32', a1: '#FF6B6B', a2: '#FFD93D', a3: '#6BCB77', pc: '#D64545', vc: '#2D6CDF', hd: '#2D2A32', sg: '#9c98a0' } },
        { name: '藍調紙', sw: ['#EEF5FF', '#2D6CDF', '#7FB3FF', '#BFD8FF'], v: { bg: '#EEF5FF', ink: '#13294B', a1: '#2D6CDF', a2: '#7FB3FF', a3: '#BFD8FF', pc: '#1F57C3', vc: '#13294B', hd: '#13294B', sg: '#8495b0' } }
      ],
      decor: '<div class="pw p1" aria-hidden="true"></div><div class="pw p2" aria-hidden="true"></div><div class="pw p3" aria-hidden="true"></div>',
      css: 'body{background:var(--bg);color:var(--ink);font-family:"Noto Sans TC",sans-serif}.hero{background:var(--a2)}' +
        '.pw{position:absolute;left:-30px;right:-30px;height:80px;z-index:1}.p1{bottom:46px;background:radial-gradient(circle at 32px 0,transparent 32px,var(--a3) 33px) 0 0/64px 80px repeat-x;filter:drop-shadow(0 -4px 4px rgba(0,0,0,.2))}' +
        '.p2{bottom:22px;background:radial-gradient(circle at 32px 0,transparent 32px,var(--a1) 33px) 32px 0/64px 80px repeat-x;filter:drop-shadow(0 -4px 4px rgba(0,0,0,.25))}.p3{bottom:-30px;background:radial-gradient(circle at 32px 0,transparent 32px,var(--bg) 33px) 0 0/64px 80px repeat-x;filter:drop-shadow(0 -4px 5px rgba(0,0,0,.2))}' +
        '.L-over .tx{padding-bottom:150px;z-index:2}h1{font-family:"Noto Serif TC",serif;font-weight:900;line-height:1.12}.badge{background:var(--a1);color:#fff;padding:6px 16px;border-radius:4px;box-shadow:0 4px 0 rgba(0,0,0,.2)}.sub{font-size:20px;font-weight:700}' +
        '.band{border-radius:18px;box-shadow:0 4px 0 var(--a3),0 8px 0 var(--a2),0 12px 0 var(--a1),0 18px 24px rgba(0,0,0,.15)}main h2{font-family:"Noto Serif TC",serif;font-size:36px;font-weight:900}.grid{gap:34px 24px}' +
        '.card{background:#fff;border-radius:18px;box-shadow:0 4px 0 var(--a3),0 8px 0 var(--a2),0 12px 0 var(--a1),0 18px 22px rgba(0,0,0,.14);overflow:visible}.num{background:var(--a1);color:#fff}.nm{font-weight:700}.bt{border-radius:10px}' +
        'footer{background:var(--a1);color:#fff}' },

    origami: { name: '摺紙', group: 'more', layout: 'over', card: 'cx', font: 'Noto+Sans+TC:wght@400;700;900', empty: '#e8c9a0',
      v: { on: '#fff', ovc: 'rgba(0,0,0,.35)', bb: '#fff', pt: '#fff', vt: '#fff' },
      pal: [
        { name: '和紙', sw: ['#F7F3EE', '#E4572E', '#F3A712', '#29335C'], v: { bg: '#F7F3EE', ink: '#2B2B2B', a1: '#E4572E', a2: '#F3A712', a3: '#29335C', pc: '#C94420', vc: '#29335C', hd: '#2B2B2B', sg: '#a09a92' } },
        { name: '薄荷', sw: ['#F1F8F6', '#2EC4B6', '#FF9F1C', '#1F3B36'], v: { bg: '#F1F8F6', ink: '#1F3B36', a1: '#2EC4B6', a2: '#FF9F1C', a3: '#1F3B36', pc: '#138A7E', vc: '#1F3B36', hd: '#1F3B36', sg: '#88a39d' } },
        { name: '紫羅蘭', sw: ['#F6F2FA', '#7B2CBF', '#F15BB5', '#2E1F47'], v: { bg: '#F6F2FA', ink: '#2E1F47', a1: '#7B2CBF', a2: '#F15BB5', a3: '#2E1F47', pc: '#7B2CBF', vc: '#C2187F', hd: '#2E1F47', sg: '#9a8db0' } }
      ],
      decor: '<div class="fold" aria-hidden="true"></div>',
      tpl: function (a, num, btns, nm) { return '<div class="dia"><span>' + num + '</span></div><div class="nm">' + nm + '</div><div class="bts">' + btns + '</div>'; },
      css: 'body{background:var(--bg);color:var(--ink);font-family:"Noto Sans TC",sans-serif}.hero{background:var(--a3)}' +
        '.fold{position:absolute;inset:0;z-index:1;background:linear-gradient(135deg,var(--a1) 0 16%,transparent 16%),linear-gradient(160deg,color-mix(in srgb,var(--a2) 80%,transparent) 0 10%,transparent 10%),linear-gradient(315deg,var(--a3) 0 14%,transparent 14%),linear-gradient(290deg,color-mix(in srgb,var(--a1) 75%,transparent) 0 9%,transparent 9%)}' +
        '.tx{z-index:2}h1{font-weight:900;line-height:1.12}.badge{background:var(--a2);color:#111;padding:6px 26px 6px 14px;clip-path:polygon(0 0,100% 0,88% 50%,100% 100%,0 100%);font-weight:700}.sub{font-size:20px;font-weight:700}' +
        '.band{clip-path:polygon(0 0,calc(100% - 40px) 0,100% 40px,100% 100%,0 100%)}main h2{font-size:36px;font-weight:900}' +
        '.card{background:#fff;position:relative;padding:22px;clip-path:polygon(0 0,calc(100% - 34px) 0,100% 34px,100% 100%,0 100%);box-shadow:inset 0 -6px 0 color-mix(in srgb,var(--a1) 25%,transparent)}' +
        '.card::after{content:"";position:absolute;right:0;top:0;width:34px;height:34px;background:linear-gradient(225deg,transparent 50%,var(--a2) 50%)}' +
        '.dia{width:40px;height:40px;background:var(--a1);transform:rotate(45deg);display:flex;align-items:center;justify-content:center;margin:6px 0 16px 6px;border-radius:4px}.dia span{transform:rotate(-45deg);color:#fff;font-weight:900}' +
        '.nm{font-weight:700;margin-bottom:14px}.bt{border-radius:0;clip-path:polygon(0 0,calc(100% - 10px) 0,100% 10px,100% 100%,0 100%)}footer{background:var(--a3);color:#fff}' },

    watercolor: { name: '水彩', group: 'more', layout: 'split', card: 'g', font: 'LXGW+WenKai+TC:wght@400;700&family=Noto+Sans+TC:wght@400;700', empty: '#d7e7f3',
      v: { on: '#fff', ovc: 'rgba(0,0,0,.3)', bb: '#fff', pt: '#fff', vt: '#fff' },
      pal: [
        { name: '粉藍', sw: ['#FDFBF7', '#8EC5E8', '#F6B8C8', '#FCE29A'], v: { bg: '#FDFBF7', ink: '#2F3E55', a1: '#8EC5E8', a2: '#F6B8C8', a3: '#FCE29A', pc: '#2F6E9E', vc: '#B4436C', hd: '#2F3E55', sub: '#55657d', sg: '#9aa3b2' } },
        { name: '青綠', sw: ['#FBFDFB', '#9ED9C3', '#B8D8F5', '#F9D9A6'], v: { bg: '#FBFDFB', ink: '#24433A', a1: '#9ED9C3', a2: '#B8D8F5', a3: '#F9D9A6', pc: '#2C7A62', vc: '#3A6EA5', hd: '#24433A', sub: '#4d6b62', sg: '#90a69e' } },
        { name: '暖橘', sw: ['#FFFBF6', '#F7B78C', '#F4D58D', '#E8A5A5'], v: { bg: '#FFFBF6', ink: '#4A2F24', a1: '#F7B78C', a2: '#F4D58D', a3: '#E8A5A5', pc: '#B5541F', vc: '#8A4F7D', hd: '#4A2F24', sub: '#6e5045', sg: '#ad9a90' } }
      ],
      css: 'body{background:radial-gradient(40% 30% at 12% 8%,color-mix(in srgb,var(--a1) 55%,transparent),transparent 70%),radial-gradient(35% 28% at 92% 26%,color-mix(in srgb,var(--a2) 55%,transparent),transparent 70%),radial-gradient(40% 30% at 30% 70%,color-mix(in srgb,var(--a3) 50%,transparent),transparent 70%),var(--bg);color:var(--ink);font-family:"LXGW WenKai TC","Noto Sans TC",sans-serif}' +
        '.hero{background:var(--a1)}.top .hero{-webkit-mask:radial-gradient(ellipse 70% 68% at 50% 50%,#000 58%,transparent 100%);mask:radial-gradient(ellipse 70% 68% at 50% 50%,#000 58%,transparent 100%)}' +
        'h1{font-weight:700;line-height:1.2}.badge{background:color-mix(in srgb,var(--a2) 70%,#fff);border-radius:30px 18px 26px 14px;padding:6px 16px;font-weight:700}.sub{font-size:21px}.date{font-size:17px}' +
        '.band{border-radius:40px 26px 44px 22px;background:color-mix(in srgb,var(--a1) 25%,#fff)}main h2{font-size:38px;font-weight:700}.grid{gap:26px}' +
        '.card{background:radial-gradient(120% 90% at 20% 0%,color-mix(in srgb,var(--w,var(--a1)) 50%,#fff),#fff 72%);border-radius:30px 22px 34px 18px}.card:nth-child(3n+2){--w:var(--a2)}.card:nth-child(3n){--w:var(--a3)}' +
        '.num{background:var(--pc);color:#fff}.nm{font-weight:700}.bt{border-radius:22px 14px 20px 12px}footer{background:var(--ink);color:#fff}' },

    crayon: { name: '彩色鉛筆', group: 'more', layout: 'band', card: 'g', font: 'Iansui&family=Noto+Sans+TC:wght@400;700', empty: '#f3d9b8',
      v: { on: '#fff', ovc: 'rgba(0,0,0,.2)', bb: '#fff', pt: '#fff', vt: '#fff' },
      pal: [
        { name: '繽紛', sw: ['#FFFDF8', '#E63946', '#2A9D8F', '#F4A261'], v: { bg: '#FFFDF8', ink: '#33302E', a1: '#E63946', a2: '#2A9D8F', a3: '#F4A261', pc: '#C42F3B', vc: '#22796E', hd: '#33302E', sg: '#a19c96' } },
        { name: '柔和', sw: ['#FFFCF9', '#E5989B', '#6D9DC5', '#F2CC8F'], v: { bg: '#FFFCF9', ink: '#3A3335', a1: '#E5989B', a2: '#6D9DC5', a3: '#F2CC8F', pc: '#B5555A', vc: '#3E6E99', hd: '#3A3335', sg: '#a59c9e' } },
        { name: '森林', sw: ['#FBFBF4', '#6A994E', '#BC4749', '#F2E8CF'], v: { bg: '#FBFBF4', ink: '#2F3A28', a1: '#6A994E', a2: '#BC4749', a3: '#E9C46A', pc: '#4F7A37', vc: '#A33A3C', hd: '#2F3A28', sg: '#979d8f' } }
      ],
      decor: '<div class="hatch" aria-hidden="true"></div>',
      css: 'body{background:var(--bg);color:var(--ink);font-family:Iansui,"Noto Sans TC",sans-serif}.hero{background:var(--a3)}' +
        '.hatch{position:absolute;left:0;right:0;bottom:0;height:30px;z-index:1;background:repeating-linear-gradient(-45deg,var(--a1) 0 3px,transparent 3px 9px,var(--a2) 9px 12px,transparent 12px 18px,var(--a3) 18px 21px,transparent 21px 27px),var(--bg)}' +
        'h1{font-weight:400;line-height:1.25;text-decoration:underline wavy var(--a1) 3px;text-underline-offset:10px}.badge{background:#fff;border:2.5px solid var(--a2);border-radius:14px 6px 16px 8px;padding:4px 14px}.sub{font-size:21px}.date{font-size:17px}' +
        '.band{border:3px solid transparent;border-image:repeating-linear-gradient(45deg,var(--a1) 0 10px,var(--a2) 10px 20px,var(--a3) 20px 30px) 3;margin-top:20px}main h2{font-size:40px;font-weight:400;text-decoration:underline wavy var(--a2) 2px;text-underline-offset:8px}' +
        '.card{background:#fff;border:3px solid transparent;border-image:repeating-linear-gradient(-45deg,var(--a1) 0 8px,var(--a3) 8px 16px,var(--a2) 16px 24px) 3}.num{background:var(--a1);color:#fff}.nm{font-weight:400;font-size:22px}' +
        '.bt{border-radius:16px 6px 18px 8px}footer{background:var(--ink);color:#fff}' },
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

  Object.keys(STYLES).forEach(function (k) { var S = STYLES[k]; if (!S.group) S.group = 'classic'; if (!S.sw && S.pal) S.sw = S.pal[0].sw; });

  var MOTION = {
    none: null,
    left: ['scale(1.16) translate(5%,0)', 'scale(1.16) translate(-5%,0)'],
    right: ['scale(1.16) translate(-5%,0)', 'scale(1.16) translate(5%,0)'],
    up: ['scale(1.16) translate(0,5%)', 'scale(1.16) translate(0,-5%)'],
    down: ['scale(1.16) translate(0,-5%)', 'scale(1.16) translate(0,5%)'],
    upleft: ['scale(1.18) translate(4%,4%)', 'scale(1.18) translate(-4%,-4%)'],
    upright: ['scale(1.18) translate(-4%,4%)', 'scale(1.18) translate(4%,-4%)'],
    downleft: ['scale(1.18) translate(4%,-4%)', 'scale(1.18) translate(-4%,4%)'],
    downright: ['scale(1.18) translate(-4%,-4%)', 'scale(1.18) translate(4%,4%)'],
    zoomin: ['scale(1)', 'scale(1.2)'],
    zoomout: ['scale(1.2)', 'scale(1)']
  };
  var MOTION_NAMES = { auto: '跟隨整體效果', none: '不移動', left: '向左', right: '向右', up: '向上', down: '向下', upleft: '往左上', upright: '往右上', downleft: '往左下', downright: '往右下', zoomin: '推近（放大）', zoomout: '拉遠（縮小）', edgeup: '移到最上', edgedown: '移到最下', edgeleft: '移到最左', edgeright: '移到最右' };
  var EDGE = { edgeup: ['y', 100, 0], edgedown: ['y', 0, 100], edgeleft: ['x', 100, 0], edgeright: ['x', 0, 100] };
  function motionKF(sl, fx) {
    if (fx === 'collage') return null;
    var m = sl && sl.motion && sl.motion !== 'auto' ? sl.motion : FX_MOTION[fx];
    if (EDGE[m]) {
      if (sl && sl.fit) return null;
      var e = EDGE[m], X = sl.fx == null ? 50 : +sl.fx, Y = sl.fy == null ? 50 : +sl.fy;
      var bp = function (v) { return 'transform:none;background-position:' + (e[0] === 'x' ? v + '% ' + Y + '%' : X + '% ' + v + '%'); };
      return { a: bp(e[1]), b: bp(e[2]), edge: true };
    }
    var t = MOTION[m];
    return t ? { a: 'transform:' + t[0], b: 'transform:' + t[1] } : null;
  }
  var FX_MOTION = { fade: 'none', zoom: 'zoomout', slide: 'left', drift: 'zoomin', collage: 'none' };
  function motionOf(sl, fx) {
    if (fx === 'collage') return null;
    var m = sl && sl.motion && sl.motion !== 'auto' ? sl.motion : FX_MOTION[fx];
    return MOTION[m] || null;
  }
  function pct(x) { return (Math.round(x * 1000) / 1000) + '%'; }
  function carouselCSS(n, fx, set) {
    var per = 5, fadeT = 0.9, T = n * per, i, m;
    var rm = '@media (prefers-reduced-motion:reduce){.sl{animation:none!important;opacity:0}.sl0{opacity:1}}' +
      '.sl.fit{overflow:hidden;background:none!important}.sl.fit>i,.sl.fit>b{position:absolute;inset:0;background-repeat:no-repeat;background-position:center}.sl.fit>i{background-size:cover;filter:blur(22px) brightness(.8);transform:scale(1.15)}.sl.fit>b{background-size:contain}';
    if (n <= 1) {
      m = motionKF(set[0], fx);
      return '.sl{opacity:1}' + (m ? '.sl0{animation:k0 ' + (m.edge ? '7s' : '9s') + ' ease-in-out infinite alternate}@keyframes k0{from{' + m.a + '}to{' + m.b + '}}' : '') + rm;
    }
    var a = pct(fadeT / T * 100), b = pct(per / T * 100), c = pct((per + fadeT) / T * 100), e = pct(per * 0.72 / T * 100);
    var css = '.sl{opacity:0;animation-duration:' + T + 's;animation-timing-function:linear;animation-iteration-count:infinite}';
    for (i = 0; i < n; i++) {
      m = motionKF(set[i], fx) || { a: 'transform:none', b: 'transform:none' };
      css += '.sl' + i + '{animation-name:k' + i + ';animation-delay:' + (i * per) + 's}@keyframes k' + i + '{0%{opacity:0;' + m.a + '}' + a + '{opacity:1}' +
        (m.edge ? e + '{' + m.b + ';animation-timing-function:linear}' : '') +
        b + '{opacity:1}' + c + '{opacity:0;' + m.b + '}100%{opacity:0;' + m.b + '}}';
      if (m.edge) css += '.sl' + i + '{animation-timing-function:ease-in-out}';
    }
    if (fx === 'collage') css += '.tile:nth-child(2) .sl{animation-delay:calc(var(--d) - 1.6s)}.tile:nth-child(3) .sl{animation-delay:calc(var(--d) - 3.2s)}';
    return css + rm;
  }
  function slidesHTML(srcs, fx, emptyColor, set) {
    if (!srcs.length) return '<div class="sl sl0" style="background:' + emptyColor + '"></div>';
    function pos(k) { var s = set[k] || {}, x = s.fx == null ? 50 : +s.fx, y = s.fy == null ? 50 : +s.fy; return 'background-position:' + x + '% ' + y + '%;transform-origin:' + x + '% ' + y + '%;'; }
    function one(i, img) {
      var u = 'background-image:url(&quot;' + esc(srcs[img]) + '&quot;)';
      if (set[img] && set[img].fit) return '<div class="sl sl' + i + ' fit" style="--d:' + (i * 5) + 's"><i style="' + u + '"></i><b style="' + u + '"></b></div>';
      return '<div class="sl sl' + i + '" style="--d:' + (i * 5) + 's;' + pos(img) + u + '"></div>';
    }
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
      if (S.tpl) return '<div class="card ' + S.card + '"' + col + '>' + S.tpl(a, num, btns, esc(a.name)) + '</div>';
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
    '.hero{position:relative;overflow:hidden}.sl,.tiles,.ov{position:absolute;inset:0}.sl{background-size:cover;background-position:center;filter:var(--flt,none)}.ov{background:var(--ovc)}' +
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

  var FONTS_ZH = { '': '跟隨風格', 'Noto Sans TC': '思源黑體', 'Noto Serif TC': '思源宋體（明體）', 'LXGW WenKai TC': '霞鶩文楷', 'Iansui': '芫荽（手寫）', 'Huninn': '粉圓（圓體）', 'Chiron GoRound TC': '昭源甜圓', 'Chiron Sung HK': '昭源宋體', 'Cactus Classical Serif': '仙人掌明體' };
  var FONTS_EN = { '': '跟隨風格', 'Bebas Neue': 'Bebas Neue（窄黑體）', 'Anton': 'Anton（粗窄）', 'Oswald': 'Oswald（窄）', 'Montserrat': 'Montserrat（現代）', 'Unbounded': 'Unbounded（寬圓）', 'Playfair Display': 'Playfair（優雅襯線）', 'Pacifico': 'Pacifico（手寫）', 'Lobster': 'Lobster（復古手寫）', 'Bangers': 'Bangers（漫畫）', 'Righteous': 'Righteous（復古圓）', 'Shrikhand': 'Shrikhand（七〇年代）', 'Press Start 2P': 'Press Start 2P（像素）', 'Special Elite': 'Special Elite（打字機）' };
  function fontQ(n) { return n.replace(/ /g, '+') + (/^Noto|^Montserrat|^Oswald|^Playfair|^Unbounded/.test(n) ? ':wght@700;900' : ''); }
  function fontCSS(ev) {
    var zh = FONTS_ZH[ev.fontZh] && ev.fontZh ? ev.fontZh : '', en = FONTS_EN[ev.fontEn] && ev.fontEn ? ev.fontEn : '';
    if (!zh && !en) return { q: '', css: '' };
    var fam = [en, zh].filter(Boolean).map(function (f) { return '"' + f + '"'; }).join(',') + ',"Noto Sans TC",sans-serif';
    return { q: [en, zh].filter(Boolean).map(function (f) { return '&family=' + fontQ(f); }).join(''),
      css: 'h1,h1.vt{font-family:' + fam + '!important}.ransom span{font-family:inherit!important}' + (en ? '.en{font-family:"' + en + '",sans-serif!important}' : '') };
  }
  function actList(ev) {
    return (ev.activities || []).filter(function (a) { return a.name && (a.hasPhoto !== false || a.hasVideo !== false); }).map(function (a, i) {
      return { num: (i + 1 < 10 ? '0' : '') + (i + 1), nm: esc(a.name), btns: (a.hasPhoto !== false ? btn('p', a.photo) : '') + (a.hasVideo !== false ? btn('v', a.video) : '') };
    });
  }
  var PAGES = {
    track: function (c) {
      return '<header class="hero">' + c.slides + '<div class="ov"></div><div class="lanes" aria-hidden="true"></div><div class="startl" aria-hidden="true"></div><div class="wrap tx">' + c.B + c.h1 + (c.sub ? '<p class="sub">' + esc(c.sub) + '</p>' : '') + '</div>' + c.down + '</header>' +
        '<main id="acts"><div class="wrap"><h2>賽程表<small>活動影音</small></h2><ol class="tl">' +
        c.acts.map(function (a) { return '<li><span class="ck">' + a.num + '</span><div class="tc"><div class="nm">' + a.nm + '</div><div class="bts">' + a.btns + '</div></div></li>'; }).join('') +
        '<li class="fin"><span class="ck" aria-hidden="true"></span><div class="tc">FINISH</div></li></ol></div></main>';
    },
    zen: function (c) {
      return '<header class="zh"><div class="zt">' + (c.badgeText ? '<div class="seal">' + esc(c.badgeText) + '</div>' : '') + '<h1 class="vt">' + esc(c.name) + '</h1>' +
        (c.ev.subtitle ? '<div class="vs">' + esc(c.ev.subtitle) + '</div>' : '') + (c.date ? '<div class="vd">' + esc(c.date) + '</div>' : '') + '</div><div class="hero">' + c.slides + c.down + '</div></header>' +
        '<main id="acts"><div class="wrap narrow"><h2>活動影音</h2><ul class="zl">' +
        c.acts.map(function (a) { return '<li><span class="zn">' + a.num + '</span><span class="znm">' + a.nm + '</span><div class="bts">' + a.btns + '</div></li>'; }).join('') + '</ul></div></main>';
    },
    scrap: function (c) {
      var r = Array.from(c.name).map(function (ch, i) { return ch === ' ' ? '<i style="width:10px"></i>' : '<span class="r' + (i % 6) + '">' + esc(ch) + '</span>'; }).join('');
      return '<header class="sh"><div class="wrap shw"><div class="stx">' + (c.badgeText ? '<div class="lbl">' + esc(c.badgeText) + '</div>' : '') + '<h1 class="ransom">' + r + '</h1>' +
        (c.ev.subtitle ? '<p class="ssub">' + esc(c.ev.subtitle) + '</p>' : '') + (c.date ? '<div class="sdate">' + esc(c.date) + '</div>' : '') + '</div>' +
        '<div class="pola"><div class="hero">' + c.slides + c.down + '</div><div class="cap">' + esc(c.date || c.name) + '</div></div></div><i class="st s1" aria-hidden="true">★</i><i class="st s2" aria-hidden="true">✿</i><i class="st s3" aria-hidden="true">✦</i></header>' +
        '<main id="acts"><div class="wrap"><h2>活動影音</h2><p class="lead">點選各項活動，觀看相片與影片</p><div class="notes">' +
        c.acts.map(function (a, i) { return '<div class="note n' + (i % 4) + '"><i class="wt" aria-hidden="true"></i><div class="nn">No.' + a.num + '</div><div class="nm">' + a.nm + '</div><div class="bts">' + a.btns + '</div></div>'; }).join('') + '</div></div></main>';
    },
    story: function (c) {
      var n = c.srcs.length;
      return '<header class="hero sti">' + c.slides + '<div class="ov"></div><div class="wrap tx sc">' + c.B + c.h1 + (c.sub ? '<p class="sub">' + esc(c.sub) + '</p>' : '') + '</div>' + c.downAlways + '</header>' +
        '<main id="acts">' + c.acts.map(function (a, i) {
          var bg = n ? ' style="background-image:url(&quot;' + esc(c.srcs[i % n]) + '&quot;)"' : '';
          return '<section class="sec"' + bg + '><div class="sin"><div class="sno">' + a.num + ' / ' + (c.acts.length < 10 ? '0' : '') + c.acts.length + '</div><h2 class="snm">' + a.nm + '</h2><div class="bts">' + a.btns + '</div></div></section>';
        }).join('') + '</main>';
    }
  };

  function build(ev, srcs) {
    var st = STYLES[ev.style] ? ev.style : 'A', S = STYLES[st];
    var L = !S.page && LAYOUTS[ev.layout] && ev.layout !== 'auto' ? ev.layout : S.layout;
    var fam = L === 'splitR' ? 'split' : L === 'stackR' ? 'stack' : L;
    var hk = HEIGHTS[ev.height] ? ev.height : 'normal';
    var sset = (ev.slides || []).slice(0, srcs.length);
    var fx = FX[ev.fx] ? ev.fx : 'fade';
    var name = ev.name || '影音紀錄';
    var title = (ev.school ? ev.school + ' ' : '') + (ev.year ? ev.year + ' 學年度 ' : '') + name;
    var badge = [ev.school, ev.year ? ev.year + ' 學年度' : ''].filter(Boolean).join('・');
    var date = fmtDate(ev.date);
    var nmLen = Math.max(4, Array.from(name).length);
    var cap = { over: [84, 1000], band: [64, 700], split: [64, 500], stack: [80, 1000] }[fam];
    var h1 = '<h1 style="font-size:clamp(28px,calc(86vw / ' + nmLen + '),' + Math.min(cap[0], Math.floor(cap[1] / nmLen)) + 'px)">' + esc(name) + '</h1>';
    var pal = S.pal ? (S.pal[+ev.palette] || S.pal[0]) : null;
    var V = Object.assign({}, S.v || {}, pal ? pal.v : {});
    var FC = fontCSS(ev);
    var vars = Object.keys(V).map(function (k) { return '--' + k + ':' + V[k]; }).join(';');
    var hv = HMAP[fam][hk];
    var head = '<!doctype html>\n<html lang="zh-Hant">\n<head>\n<meta charset="utf-8">\n<meta name="viewport" content="width=device-width, initial-scale=1">\n<title>' + esc(title) + '</title>\n' +
      '<link rel="preconnect" href="https://fonts.googleapis.com">\n<link href="https://fonts.googleapis.com/css2?family=' + S.font + FC.q + '&display=swap" rel="stylesheet">\n' +
      '<style>' + BASE + S.css + FC.css + 'body{' + vars + '}.hero{height:' + hv + (hv === '100svh' ? ';min-height:520px' : '') + '}' + carouselCSS(srcs.length, fx, sset) + '</style>\n</head>\n<body class="L-' + fam + (S.pb ? ' pb' : '') + (hk === 'full' ? ' full' : '') + '">\n';
    var slides = slidesHTML(srcs, fx, S.empty, sset);
    var en = S.en && ev.tagEn ? '<div class="en">' + esc(ev.tagEn) + '</div>' : '';
    var B = badge ? '<div class="badge">' + esc(badge) + '</div>' : '';
    var down = hk === 'full' ? '<a class="down" href="#acts"><svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" aria-hidden="true"><path d="M6 9l6 6 6-6"/></svg>看活動影音</a>' : '';
    var heroBox = function (withOv) { return '<header class="hero">' + slides + (withOv ? '<div class="ov"></div>' : '') + (S.decor || '') + down; };
    var hero;
    if (S.page) {
      var downA = '<a class="down" href="#acts"><svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" aria-hidden="true"><path d="M6 9l6 6 6-6"/></svg>看活動影音</a>';
      var body = PAGES[S.page]({ ev: ev, name: name, h1: h1, B: B, badgeText: badge, date: date, sub: [date, ev.subtitle].filter(Boolean).join('　｜　'), slides: slides, srcs: srcs, acts: actList(ev), down: down, downAlways: downA });
      var pre0 = S.pre ? S.pre({ ev: ev, date: date, esc: esc }) : '';
      return head + pre0 + body + staffHTML(ev) + '<footer>' + esc(title) + '</footer>\n</body>\n</html>\n';
    }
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
    var pre = S.pre ? S.pre({ ev: ev, date: date, esc: esc }) : '';
    return head + pre + hero + main + staffHTML(ev) + '<footer>' + esc(title) + '</footer>\n</body>\n</html>\n';
  }

  return { build: build, linkKind: linkKind, okUrl: okUrl, esc: esc, STYLES: STYLES, FX: FX, FONTS_ZH: FONTS_ZH, FONTS_EN: FONTS_EN, MOTION: MOTION, MOTION_NAMES: MOTION_NAMES, motionKF: motionKF, LAYOUTS: LAYOUTS, HEIGHTS: HEIGHTS, fmtDate: fmtDate };
})();
if (typeof module !== 'undefined') module.exports = SiteGen;
