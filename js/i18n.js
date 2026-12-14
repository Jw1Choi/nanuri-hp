/* 2026-12-10 나누리 홈페이지 다국어 (한국어 · English · 中文 · Tiếng Việt · 日本語)
   - 글꼴·디자인은 그대로 두고, 화면의 한국어 글자만 미리 만들어 둔 번역으로 바꿉니다.
   - 번역본: js/i18n/en.js, zh.js, vi.js, ja.js  (한국어 원문 → 번역)
   - 원문 문장을 고치면 번역본에서도 같은 원문 줄을 찾아 고쳐야 합니다. 번역이 없는 문장은 한국어로 보입니다.
   - 공지·갤러리는 번역하지 않습니다(관리자 페이지에서 쓰는 글). */
(function () {
  'use strict';
  if (window.__nnrI18n) return;
  var LANGS = [
    ['ko', '한국어', 'KO'],
    ['en', 'English', 'EN'],
    ['zh', '中文', '中文'],
    ['vi', 'Tiếng Việt', 'VI'],
    ['ja', '日本語', '日本語']
  ];
  var KEY = 'nnrLang';
  var H = /[가-힣]/;
  var INL = /^(B|STRONG|EM|I|U|BR|SPAN|SMALL|MARK|SUP|SUB|A|LABEL|ABBR|S|DEL|INS|Q|CITE|TIME)$/;
  var SKIP = /^(SCRIPT|STYLE|NOSCRIPT|TEMPLATE|SVG|svg|TEXTAREA|CODE|PRE|IFRAME|VIDEO|SELECT|OPTION)$/;
  var ATTRS = ['placeholder', 'aria-label', 'title', 'alt'];
  var base = (function () {
    var s = document.currentScript && document.currentScript.src;
    return s ? s.replace(/i18n\.js(\?.*)?$/, '') : './js/';
  })();
  var page = (location.pathname.split('/').pop() || 'index.html').toLowerCase();
  var noTranslate = /^(notice|gallary|gallery)/.test(page);

  var lang = 'ko';
  try { lang = localStorage.getItem(KEY) || 'ko'; } catch (e) {}
  if (!LANGS.some(function (l) { return l[0] === lang; })) lang = 'ko';
  var dict = null, busy = false, touched = [], mo = null;

  function norm(s) { return s.replace(/\s+/g, ' ').trim(); }
  function opaque(c) { return c.classList && c.classList.contains('nh-big'); }
  function directText(el) { for (var c = el.firstChild; c; c = c.nextSibling) if (c.nodeType === 3 && /\S/.test(c.nodeValue)) return true; return false; }
  function inlineOnly(el) {
    for (var c = el.firstChild; c; c = c.nextSibling) {
      if (c.nodeType === 1) { if (opaque(c) || !INL.test(c.tagName) || c.hasAttribute('id') || !inlineOnly(c)) return false; }
      else if (c.nodeType !== 3 && c.nodeType !== 8) return false;
    }
    return true;
  }
  function keyOf(el) { return norm(el.innerHTML.replace(/<!--[\s\S]*?-->/g, '')); }
  function look(k) {
    if (!dict) return null;
    if (Object.prototype.hasOwnProperty.call(dict, k)) return dict[k];
    if (k.indexOf(' · ') > 0 && k.indexOf('<') < 0) { // 예: "1 / 4 · 천장 · 누수" 처럼 스크립트가 이어 붙인 글
      var parts = k.split(' · '), ok = true;
      parts = parts.map(function (p) { if (!H.test(p)) return p; var v = Object.prototype.hasOwnProperty.call(dict, p) ? dict[p] : null; if (v == null) ok = false; return v; });
      if (ok) return parts.join(' · ');
      var i = k.indexOf(' · '), head = k.slice(0, i), rest = k.slice(i + 3);
      if (!H.test(head) && Object.prototype.hasOwnProperty.call(dict, rest)) return head + ' · ' + dict[rest];
    }
    return rule(k);
  }
  /* 관리사 소개처럼 자료에서 만들어지는 글: 틀(dict의 {..} 항목)에 맞춰 번역 */
  var SUR = { '김': 'Kim', '이': 'Lee', '박': 'Park', '최': 'Choi', '정': 'Jung', '강': 'Kang', '조': 'Cho', '윤': 'Yoon', '장': 'Jang', '임': 'Lim', '한': 'Han', '오': 'Oh', '서': 'Seo', '신': 'Shin', '권': 'Kwon', '황': 'Hwang', '안': 'Ahn', '송': 'Song', '류': 'Ryu', '유': 'Yoo', '홍': 'Hong', '전': 'Jeon', '고': 'Ko', '문': 'Moon', '양': 'Yang', '손': 'Son', '배': 'Bae', '백': 'Baek', '허': 'Heo', '노': 'Noh', '남': 'Nam', '심': 'Shim', '하': 'Ha', '곽': 'Kwak', '성': 'Sung', '차': 'Cha', '주': 'Joo', '우': 'Woo', '구': 'Koo', '민': 'Min', '진': 'Jin', '나': 'Na', '지': 'Ji', '엄': 'Um', '변': 'Byun', '채': 'Chae', '원': 'Won', '천': 'Cheon', '방': 'Bang', '공': 'Kong', '현': 'Hyun', '함': 'Ham', '염': 'Yeom', '여': 'Yeo', '추': 'Choo', '도': 'Do', '소': 'So', '석': 'Seok', '선': 'Sun', '설': 'Seol', '마': 'Ma', '길': 'Gil', '연': 'Yeon', '표': 'Pyo', '명': 'Myung', '기': 'Ki', '반': 'Ban', '왕': 'Wang', '금': 'Keum', '옥': 'Ok', '육': 'Yook', '인': 'In', '맹': 'Maeng', '제': 'Je', '모': 'Mo', '탁': 'Tak', '국': 'Kook', '은': 'Eun', '편': 'Pyeon', '용': 'Yong', '남궁': 'Namgung', '황보': 'Hwangbo', '제갈': 'Jegal', '선우': 'Sunwoo' };
  var RI = ['g', 'kk', 'n', 'd', 'tt', 'r', 'm', 'b', 'pp', 's', 'ss', '', 'j', 'jj', 'ch', 'k', 't', 'p', 'h'];
  var RV = ['a', 'ae', 'ya', 'yae', 'eo', 'e', 'yeo', 'ye', 'o', 'wa', 'wae', 'oe', 'yo', 'u', 'wo', 'we', 'wi', 'yu', 'eu', 'ui', 'i'];
  var RF = ['', 'k', 'k', 'k', 'n', 'n', 'n', 't', 'l', 'k', 'm', 'l', 'l', 'l', 'p', 'l', 'm', 'p', 'p', 't', 't', 'ng', 't', 't', 'k', 't', 'p', 't'];
  function roman(t) {
    return Array.from(t).map(function (c) {
      var n = c.charCodeAt(0) - 0xAC00;
      if (n < 0 || n > 11171) return c;
      var r = RI[Math.floor(n / 588)] + RV[Math.floor(n % 588 / 28)] + RF[n % 28];
      return r.replace(/^l/, 'r');
    }).join('');
  }
  function cap(s) { return s.charAt(0).toUpperCase() + s.slice(1); }
  function nameR(n) { // 김O숙 → Kim O-suk
    var m = n.match(/^([가-힣]{1,2}?)(O+)([가-힣]?)$/);
    if (!m) return null;
    var sur = SUR[m[1]] || cap(roman(m[1]));
    return sur + ' ' + m[2] + (m[3] ? '-' + roman(m[3]) : '');
  }
  function tpl(name, vals) {
    var t = dict && Object.prototype.hasOwnProperty.call(dict, name) ? dict[name] : null;
    if (t == null) return null;
    for (var v in vals) { if (vals[v] == null) return null; t = t.split('{' + v + '}').join(vals[v]); }
    return t;
  }
  function rule(k) {
    var m, v;
    if (!H.test(k)) return null;
    if ((v = nameR(k))) return v;
    if ((m = k.match(/^(\d+)대$/))) return tpl('{n}대', { n: m[1] });
    if ((m = k.match(/^([가-힣]{1,2}O+[가-힣]?) 관리사(?:<small>(\d+)대<\/small>)?$/))) {
      v = m[2] ? tpl('{n}대', { n: m[2] }) : '';
      return tpl(m[2] ? '{name} 관리사<small>{age}</small>' : '{name} 관리사', { name: nameR(m[1]), age: v });
    }
    if ((m = k.match(/^(?:(.+?)에서 )?(.+?) <b>(\d+)명<\/b>$/))) {
      var who = look(m[2]);
      return m[1] ? tpl('{where}에서 {who} <b>{n}명</b>', { where: look(m[1]), who: who, n: m[3] }) : tpl('{who} <b>{n}명</b>', { who: who, n: m[3] });
    }
    if ((m = k.match(/^(.+) 외 (\d+)곳$/))) return tpl('{list} 외 {n}곳', { list: look(m[1]), n: m[2] });
    if (k.indexOf(', ') > 0 && k.indexOf('<') < 0) {
      var parts = k.split(', ').map(function (p) { return H.test(p) ? look(p) : p; });
      if (parts.every(function (p) { return p != null; })) return parts.join(dict['{sep}'] || ', ');
    }
    return null;
  }

  /* 한 덩어리(문단·버튼 글자 등)씩 번역 */
  function doEl(el) {
    if (el.__nnrT !== undefined && el.innerHTML === el.__nnrT) return; // 이미 번역해 둔 그대로
    if (el.__nnrT !== undefined && el.innerHTML !== el.__nnrT) { el.__nnrO = el.innerHTML; } // 스크립트가 글을 바꿨으면 새 원문
    if (el.__nnrO === undefined) el.__nnrO = el.innerHTML;
    var t = look(keyOf(el.__nnrO === el.innerHTML ? el : tmp(el.__nnrO)));
    if (t == null) return;
    el.innerHTML = t; el.__nnrT = el.innerHTML; touched.push(el);
  }
  var tmpEl = document.createElement('div');
  function tmp(html) { tmpEl.innerHTML = html; return tmpEl; }
  function doText(n) {
    if (n.__nnrT !== undefined && n.nodeValue === n.__nnrT) return;
    if (n.__nnrT !== undefined) n.__nnrO = n.nodeValue;
    if (n.__nnrO === undefined) n.__nnrO = n.nodeValue;
    var t = look(norm(n.__nnrO));
    if (t == null) return;
    var m = n.__nnrO.match(/^(\s*)[\s\S]*?(\s*)$/);
    n.nodeValue = m[1] + t + m[2]; n.__nnrT = n.nodeValue; touched.push(n);
  }
  function doAttr(el, a) {
    var store = el.__nnrA || (el.__nnrA = {});
    var cur = el.getAttribute(a);
    if (store[a] && cur === store[a].t) return;
    store[a] = { o: cur };
    var t = look(norm(cur));
    if (t == null) { delete store[a]; return; }
    el.setAttribute(a, t); store[a].t = t; touched.push(el);
  }
  function doBig(el) { // 메인 제목 "나누리에서 한 번에" (한 글자씩 올라오는 효과)
    if (el.__nnrBigO === undefined) el.__nnrBigO = { label: el.getAttribute('aria-label'), html: el.innerHTML };
    var t = look(norm(el.__nnrBigO.label || ''));
    if (t == null || el.__nnrBigT === t) return;
    el.__nnrBigT = t;
    var i = 0, inner = '';
    Array.from(t).forEach(function (ch) {
      inner += ch === ' ' ? ' ' : '<span class="ch" style="--i:' + (i++) + '">' + ch.replace(/[&<>]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;' }[c]; }) + '</span>';
    });
    el.setAttribute('aria-label', t);
    el.innerHTML = '<span aria-hidden="true">' + inner + '</span>';
    touched.push(el);
  }
  function doSplit(el) { // 단어별로 나뉘어 차례로 나타나는 문장 (data-i18n-split에 원문)
    if (el.__nnrSplitO === undefined) el.__nnrSplitO = el.innerHTML;
    var t = look(norm(el.getAttribute('data-i18n-split')));
    if (t == null || el.__nnrSplitT === t) return;
    el.__nnrSplitT = t;
    var i = 0, out = [];
    t.split(/<br\s*\/?>/i).forEach(function (line, li) {
      if (li) out.push('<br>');
      line = line.trim();
      var words = /\s/.test(line) ? line.split(/\s+/) : (line.match(/[^，、。；：,]+[，、。；：,]?/g) || [line]);
      words.forEach(function (w, wi) {
        if (!w) return;
        out.push((wi || li) && /\s/.test(line) ? ' ' : '');
        out.push('<span class="w" style="--i:' + (i++) + '">' + w + '</span>');
      });
    });
    el.innerHTML = out.join('');
    touched.push(el);
  }
  function walk(el) {
    if (el.nodeType !== 1 || SKIP.test(el.tagName)) return;
    if (el.hasAttribute('data-no-i18n')) return;
    if (opaque(el)) { doBig(el); return; }
    if (el.hasAttribute('data-i18n-split')) { doSplit(el); return; }
    if (el.__nnrT !== undefined || el.__nnrO !== undefined) {
      if (H.test(el.textContent) || el.__nnrT !== undefined) { doEl(el); return; }
    }
    if ((el.children.length && H.test(el.textContent) && directText(el) && inlineOnly(el)) || (!el.children.length && H.test(el.textContent))) { doEl(el); return; }
    for (var c = el.firstChild; c; c = c.nextSibling) {
      if (c.nodeType === 3) { if (H.test(c.nodeValue) || c.__nnrT !== undefined) doText(c); }
      else if (c.nodeType === 1) walk(c);
    }
  }
  function attrs(root) {
    if (!root.querySelectorAll) return;
    var list = root.querySelectorAll('[placeholder],[aria-label],[title],[alt]');
    for (var i = 0; i < list.length; i++) for (var j = 0; j < ATTRS.length; j++) {
      var v = list[i].getAttribute(ATTRS[j]);
      if (v && (H.test(v) || (list[i].__nnrA && list[i].__nnrA[ATTRS[j]]))) doAttr(list[i], ATTRS[j]);
    }
  }
  function translateAll() {
    if (!dict || noTranslate) return;
    busy = true;
    [].forEach.call(document.querySelectorAll('h1,h2'), function (h) { if (h.__nnrH0 === undefined && h.offsetParent) h.__nnrH0 = h.offsetHeight; });
    walk(document.body); attrs(document.body);
    if (document.__nnrTitleO === undefined) document.__nnrTitleO = document.title;
    var tt = look(norm(document.__nnrTitleO)); if (tt) document.title = tt;
    syncHelper();
    if (mo) mo.takeRecords();
    busy = false;
    fit();
  }
  function restore() {
    busy = true;
    touched.forEach(function (x) {
      if (x.nodeType === 3) { if (x.__nnrO !== undefined && x.nodeValue === x.__nnrT) x.nodeValue = x.__nnrO; delete x.__nnrT; delete x.__nnrO; return; }
      if (x.__nnrSplitO !== undefined) { x.innerHTML = x.__nnrSplitO; delete x.__nnrSplitO; delete x.__nnrSplitT; return; }
      if (x.__nnrBigO) { x.innerHTML = x.__nnrBigO.html; x.setAttribute('aria-label', x.__nnrBigO.label); delete x.__nnrBigO; delete x.__nnrBigT; return; }
      if (x.__nnrT !== undefined && x.innerHTML === x.__nnrT) x.innerHTML = x.__nnrO;
      delete x.__nnrT; delete x.__nnrO;
      if (x.__nnrA) { for (var a in x.__nnrA) if (x.getAttribute(a) === x.__nnrA[a].t) x.setAttribute(a, x.__nnrA[a].o); delete x.__nnrA; }
      x.style && x.style.removeProperty('--nnr-fit');
    });
    touched = [];
    if (document.__nnrTitleO !== undefined) document.title = document.__nnrTitleO;
    if (mo) mo.takeRecords();
    [].forEach.call(document.querySelectorAll('[data-nnr-fit]'), function (e) { e.style.fontSize = ''; e.removeAttribute('data-nnr-fit'); });
    busy = false;
  }

  /* 글이 길어져 넘치는 한 줄짜리 제목·버튼은 글자 크기를 조금 줄여 맞춥니다 */
  function fit() {
    if (lang === 'ko') return;
    /* 큰 제목은 번역 후 줄 수가 많이 늘면 글자를 조금 줄여 원래 높이에 가깝게 */
    [].forEach.call(document.querySelectorAll('h1,h2'), function (h) {
      if (!h.__nnrH0 || !h.offsetParent) return;
      var start = parseFloat(h.getAttribute('data-nnr-fit') || getComputedStyle(h).fontSize), size = start, n = 0;
      if (h.offsetHeight <= h.__nnrH0 * 1.3) return;
      h.setAttribute('data-nnr-fit', start);
      while (h.offsetHeight > h.__nnrH0 * 1.3 && size > start * 0.8 && n++ < 10) { size -= start * 0.025; h.style.fontSize = size + 'px'; }
    });
    var els = document.querySelectorAll('h1,h2,h3,.nh-big,a,button,.tp-nav__link,.tp-dropdown__link,[class*="btn"],[class*="title"]');
    for (var i = 0; i < els.length; i++) {
      var e = els[i];
      if (!e.offsetParent && e !== document.body) continue;
      var cs = getComputedStyle(e);
      if (cs.whiteSpace.indexOf('nowrap') < 0 && cs.display !== 'inline-flex' && cs.display !== 'flex') continue;
      if (e.scrollWidth <= e.clientWidth + 1 || !e.clientWidth) continue;
      var start = parseFloat(e.getAttribute('data-nnr-fit') || cs.fontSize), size = start, n = 0;
      e.setAttribute('data-nnr-fit', start);
      while (e.scrollWidth > e.clientWidth + 1 && size > start * 0.72 && n++ < 12) { size -= start * 0.03; e.style.fontSize = size + 'px'; }
    }
  }

  function load(l, cb) {
    if (l === 'ko') return cb(null);
    if (window['NNR_I18N_' + l]) return cb(window['NNR_I18N_' + l]);
    var s = document.createElement('script');
    s.src = base + 'i18n/' + l + '.js?v=20261214a';
    s.onload = function () { cb(window['NNR_I18N_' + l] || {}); };
    s.onerror = function () { cb({}); };
    document.head.appendChild(s);
  }
  /* 도우미 그림: 그림 속 "도우미" 글자 대신 글자 없는 그림 + 각 나라 말 글자 */
  var HELPER = { en: 'Helper', zh: '小帮手', vi: 'Trợ giúp', ja: 'ヘルパー' };
  function syncHelper() {
    var img = document.querySelector('#cfQuickBtn .cf-helper-img'); if (!img) return;
    var box = img.parentNode, txt = box.querySelector('.cf-helper-txt');
    if (img.__nnrSrc === undefined) img.__nnrSrc = img.getAttribute('src');
    if (lang === 'ko' || !HELPER[lang]) { if (img.getAttribute('src') !== img.__nnrSrc) img.setAttribute('src', img.__nnrSrc); if (txt) txt.remove(); return; }
    var blank = img.__nnrSrc.replace(/helper-icon[^/]*\.png.*$/, 'helper-icon-blank.png');
    if (img.getAttribute('src') !== blank) img.setAttribute('src', blank);
    if (!txt) { txt = document.createElement('span'); txt.className = 'cf-helper-txt'; txt.setAttribute('data-no-i18n', ''); txt.setAttribute('aria-hidden', 'true'); box.appendChild(txt); }
    if (txt.textContent !== HELPER[lang]) txt.textContent = HELPER[lang];
    txt.setAttribute('data-len', HELPER[lang].length > 6 ? 'long' : '');
  }
  function setLang(l, save) {
    if (save) { try { localStorage.setItem(KEY, l); } catch (e) {} }
    restore();
    lang = l;
    document.documentElement.setAttribute('lang', l === 'zh' ? 'zh-Hans' : l);
    document.documentElement.setAttribute('data-lang', l);
    syncPicker(); syncHelper();
    if (l === 'ko') { dict = null; return; }
    load(l, function (d) { if (lang !== l) return; dict = d; translateAll(); });
  }

  /* 상단 메뉴 언어 고르기 */
  var css = '' +
    ':root[data-lang="zh"]{--nnr-font:Pretendard,"Pretendard Variable","PingFang SC","Microsoft YaHei","Noto Sans SC",sans-serif;}' +
    ':root[data-lang="ja"]{--nnr-font:Pretendard,"Pretendard Variable","Hiragino Sans","Yu Gothic UI","Yu Gothic","Meiryo","Noto Sans JP",sans-serif;}' +
    ':root[data-lang="vi"]{--nnr-font:Pretendard,"Pretendard Variable","Segoe UI",Roboto,"Noto Sans",sans-serif;}' +
    ':root[data-lang="en"] body *,:root[data-lang="vi"] body *{word-break:normal !important;overflow-wrap:break-word;}' +
    ':root[data-lang="zh"] body *,:root[data-lang="ja"] body *{word-break:normal !important;line-break:strict;}' +
    /* 연혁: 기관 이름이 길어지면 줄바꿈, 베트남어 월(Tháng 5)은 칸을 넓힘 */
    ':root[data-lang]:not([data-lang="ko"]) #forestHistory .fh-org{white-space:normal !important;line-height:1.3;}' +
    '@media (min-width:769px){:root[data-lang]:not([data-lang="ko"]) #forestHistory .content-box li{grid-template-columns:3.4em 7em minmax(0,1fr);}' +
    ':root[data-lang="vi"] #forestHistory .content-box li{grid-template-columns:4.6em 7em minmax(0,1fr);}}' +
    ':root[data-lang]:not([data-lang="ko"]) #forestHistory .fh-mo{white-space:nowrap;}' +
    /* 로고 왼쪽 끝, 메뉴 화면 가운데, 언어 버튼 오른쪽 끝 */
    '@media (min-width:1201px){#nav-section .tp-header__inner > .tp-nav{position:absolute;left:50%;top:0;height:100%;transform:translateX(-50%);}#nav-section .nnr-lang{margin-left:auto;}}' +
    ':root[data-lang]:not([data-lang="ko"]) #nav-section .tp-dropdown__link{white-space:normal;max-width:146px;box-sizing:border-box;padding:7px 6px;font-size:14.5px;line-height:1.35;}' +
    '#nav-section .nnr-lang{position:relative;flex-shrink:0;z-index:10002;font-family:var(--nnr-font);}' +
    '#nav-section .nnr-lang__btn{display:inline-flex;align-items:center;gap:6px;height:34px;padding:0 10px;font:inherit;font-size:13.5px;font-weight:600;color:#fff;background:transparent;border:1px solid rgba(255,255,255,.35);border-radius:8px;cursor:pointer;letter-spacing:.02em;}' +
    '#nav-section .nnr-lang__btn:hover,#nav-section .nnr-lang.is-open .nnr-lang__btn{border-color:#fff;}' +
    '#nav-section .nnr-lang__btn svg{width:15px;height:15px;flex:none;}' +
    '#nav-section .nnr-lang__btn .nnr-lang__lbl{font-weight:500;}' +
    '#chanelFloatingSection .cf-helper{position:relative;}' +
    '#chanelFloatingSection .cf-helper-txt{position:absolute;left:50%;top:84.8%;transform:translate(-50%,-50%);white-space:nowrap;font-family:var(--nnr-font,sans-serif);font-size:16px;font-weight:800;line-height:1;color:#fff;letter-spacing:.01em;pointer-events:none;transition:transform .2s ease;}' +
    '#chanelFloatingSection .cf-helper-txt[data-len="long"]{font-size:13.5px;}' +
    '#chanelFloatingSection #cfQuickBtn:hover .cf-helper-txt{transform:translate(-50%,-50%) translateY(-3px);}' +
    '#nav-section .nnr-lang__btn .nnr-lang__cur{position:relative;padding-left:8px;margin-left:2px;}' +
    '#nav-section .nnr-lang__btn .nnr-lang__cur::before{content:"";position:absolute;left:0;top:50%;width:1px;height:11px;margin-top:-5.5px;background:rgba(255,255,255,.45);}' +
    '#nav-section .nnr-lang-m .nnr-lang__lbl{flex-basis:100%;margin-bottom:8px;font-size:13px;font-weight:600;color:rgba(255,255,255,.5);letter-spacing:.02em;}' +
    '#nav-section .nnr-lang__list{position:absolute;right:0;top:calc(100% + 8px);min-width:150px;margin:0;padding:6px;list-style:none;background:#fff;border-radius:10px;box-shadow:0 12px 28px rgba(0,0,0,.18);opacity:0;visibility:hidden;transform:translateY(-4px);transition:opacity .2s ease,transform .2s ease,visibility 0s linear .2s;}' +
    '#nav-section .nnr-lang.is-open .nnr-lang__list{opacity:1;visibility:visible;transform:none;transition:opacity .2s ease,transform .2s ease;}' +
    '#nav-section .nnr-lang__list button{display:block;width:100%;padding:9px 12px;font:inherit;font-size:14.5px;font-weight:600;color:#1a1f1c;text-align:left;background:none;border:0;border-radius:6px;cursor:pointer;}' +
    '#nav-section .nnr-lang__list button:hover{background:#eef5ea;}' +
    '#nav-section .nnr-lang__list button[aria-current="true"]{color:#025a00;font-weight:800;}' +
    '#nav-section .nnr-lang-m{display:flex;flex-wrap:wrap;gap:0;margin:28px 0 0;padding-top:20px;border-top:1px solid rgba(255,255,255,.18);}' +
    '#nav-section .nnr-lang-m button{position:relative;padding:4px 12px;font:inherit;font-size:15px;font-weight:600;color:rgba(255,255,255,.65);background:none;border:0;cursor:pointer;}' +
    '#nav-section .nnr-lang-m .nnr-lang__lbl + button{padding-left:0;}' +
    '#nav-section .nnr-lang-m button + button::before{content:"";position:absolute;left:-1px;top:50%;width:1px;height:12px;margin-top:-6px;background:rgba(255,255,255,.3);}' +
    '#nav-section .nnr-lang-m button[aria-current="true"]{color:#fff;font-weight:800;text-decoration:underline;text-underline-offset:6px;text-decoration-thickness:2px;}' +
    '@media (max-width:1200px){#nav-section .nnr-lang{display:none;}}' +
    '@media (min-width:1201px) and (max-width:1360px){#nav-section .tp-nav__link{padding:0 20px;}}';
  var GLOBE = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="12" cy="12" r="9"/><path d="M3 12h18M12 3a14 14 0 0 1 0 18M12 3a14 14 0 0 0 0 18"/></svg>';

  function buildPicker() {
    var inner = document.querySelector('#tpHeader .tp-header__inner');
    if (!inner || inner.querySelector('.nnr-lang')) return !!inner;
    var box = document.createElement('div');
    box.className = 'nnr-lang'; box.setAttribute('data-no-i18n', '');
    box.innerHTML = '<button type="button" class="nnr-lang__btn" aria-haspopup="true" aria-expanded="false" aria-label="Language / 언어">' + GLOBE + '<span class="nnr-lang__lbl"></span><span class="nnr-lang__cur"></span></button>' +
      '<ul class="nnr-lang__list">' + LANGS.map(function (l) { return '<li><button type="button" data-lang="' + l[0] + '" lang="' + l[0] + '">' + l[1] + '</button></li>'; }).join('') + '</ul>';
    var ham = inner.querySelector('.tp-hamburger');
    inner.insertBefore(box, ham || null);
    var btn = box.querySelector('.nnr-lang__btn');
    btn.addEventListener('click', function (e) { e.stopPropagation(); var o = box.classList.toggle('is-open'); btn.setAttribute('aria-expanded', o ? 'true' : 'false'); });
    document.addEventListener('click', function (e) { if (!box.contains(e.target)) { box.classList.remove('is-open'); btn.setAttribute('aria-expanded', 'false'); } });
    document.addEventListener('keydown', function (e) { if (e.key === 'Escape') { box.classList.remove('is-open'); btn.setAttribute('aria-expanded', 'false'); } });
    box.querySelector('.nnr-lang__list').addEventListener('click', function (e) {
      var b = e.target.closest('button[data-lang]'); if (!b) return;
      box.classList.remove('is-open'); btn.setAttribute('aria-expanded', 'false');
      setLang(b.getAttribute('data-lang'), true);
    });
    var mnav = document.querySelector('#tpMobileMenu .tp-mobile-nav');
    if (mnav && !document.querySelector('.nnr-lang-m')) {
      var m = document.createElement('div');
      m.className = 'nnr-lang-m'; m.setAttribute('data-no-i18n', ''); m.setAttribute('role', 'group'); m.setAttribute('aria-label', 'Language');
      m.innerHTML = '<span class="nnr-lang__lbl"></span>' + LANGS.map(function (l) { return '<button type="button" data-lang="' + l[0] + '" lang="' + l[0] + '" aria-label="' + l[1] + '">' + l[2] + '</button>'; }).join('');
      mnav.parentNode.insertBefore(m, mnav.nextSibling);
      m.addEventListener('click', function (e) { var b = e.target.closest('button[data-lang]'); if (b) setLang(b.getAttribute('data-lang'), true); });
    }
    syncPicker();
    return true;
  }
  var LBL = { ko: '언어 변경', en: 'Language', zh: '语言', vi: 'Ngôn ngữ', ja: '言語' };
  function syncPicker() {
    var cur = LANGS.filter(function (l) { return l[0] === lang; })[0];
    [].forEach.call(document.querySelectorAll('.nnr-lang__cur'), function (s) { s.textContent = cur[2]; });
    [].forEach.call(document.querySelectorAll('.nnr-lang__lbl'), function (s) { s.textContent = LBL[lang] || LBL.ko; });
    [].forEach.call(document.querySelectorAll('.nnr-lang button[data-lang], .nnr-lang-m button[data-lang]'), function (b) {
      b.setAttribute('aria-current', b.getAttribute('data-lang') === lang ? 'true' : 'false');
    });
  }

  function start() {
    var st = document.createElement('style'); st.textContent = css; document.head.appendChild(st);
    (function wait(n) { if (!buildPicker() && n < 100) setTimeout(function () { wait(n + 1); }, 100); })(0);
    if (lang !== 'ko') setLang(lang, false); else { document.documentElement.setAttribute('data-lang', 'ko'); }
    var timer;
    mo = new MutationObserver(function () {
      if (busy || lang === 'ko' || !dict) return;
      if (!document.querySelector('.nnr-lang')) buildPicker();
      clearTimeout(timer); timer = setTimeout(translateAll, 60);
    });
    mo.observe(document.body, { childList: true, subtree: true, characterData: true });
    var rt; window.addEventListener('resize', function () { clearTimeout(rt); rt = setTimeout(fit, 200); });
  }
  window.__nnrI18n = { setLang: setLang, get lang() { return lang; } };
  if (document.body) start(); else document.addEventListener('DOMContentLoaded', start);
})();
