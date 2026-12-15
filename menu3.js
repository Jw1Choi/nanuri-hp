/* =========================================================================
   TP 통합 스크립트 (메뉴 + 플로팅 퀵메뉴)
   - #menu_navi 요소에 상단 네비게이션을 자동 마운트
   - body 끝에 플로팅 퀵메뉴(전화문의·회사소개서·TOP)를 자동 마운트
   - 이 파일 하나만 <script src="..."></script> 로 넣으면 동작합니다.
   ========================================================================= */
(function () {
  /* 방문 통계(Google 태그 관리자): head에 태그가 없는 페이지(관리자가 새로 만든 공지 등)에만 넣음 */
  (function () {
    var ID = 'GTM-PCT5HXNZ';
    if (document.querySelector('script[src*="googletagmanager.com/gtm.js"]')) return;
    window.dataLayer = window.dataLayer || [];
    window.gtag = window.gtag || function () { window.dataLayer.push(arguments); };
    window.gtag('js', new Date());
    var s = document.createElement('script');
    s.async = true;
    s.src = 'https://www.googletagmanager.com/gtm.js?id=' + ID;
    (document.head || document.documentElement).appendChild(s);
  })();


  /* =======================================================================
     0. 메뉴 데이터 (관리자 > 메뉴 구성 → ./data/site-menu.json)
        - 파일이 없거나 읽지 못하면 아래 기본 메뉴를 씁니다.
        - 마지막으로 받은 메뉴는 브라우저에 저장해 두었다가 다음 방문 때 바로 그립니다.
        - footer.js 와 같은 데이터를 함께 씁니다 (window.__nnrSiteMenu)
     ======================================================================= */
  var TP_DEFAULT_MENU = {"version":1,"updatedAt":"","groups":[{"id": "g-about", "label": "나누리 소개", "href": "./about.html", "header": true, "footer": true, "items": [{"id": "m-about", "label": "나누리는", "href": "./about.html", "newTab": false, "header": true, "footer": true}, {"id": "m-ceo", "label": "이사장 인사말", "href": "./ceo.html", "newTab": false, "header": true, "footer": true}, {"id": "m-vision", "label": "비전 & 미션", "href": "./vision.html", "newTab": false, "header": true, "footer": true}, {"id": "m-history", "label": "사업연혁", "href": "./history.html", "newTab": false, "header": true, "footer": true}]}, {"id": "g-biz", "label": "주요 사업", "href": "./seoul-gasa.html", "header": true, "footer": true, "items": [{"id": "m-seoul-gasa", "label": "가사서비스", "href": "./seoul-gasa.html", "newTab": false, "header": true, "footer": true}, {"id": "m-gasa", "label": "특화서비스", "href": "./gasa.html", "newTab": false, "header": true, "footer": true}, {"id": "m-seoul-housecare", "label": "서울시 집수리", "href": "./seoul-housecare.html", "newTab": false, "header": true, "footer": true}, {"id": "m-mapo-care", "label": "마포형통합돌봄", "href": "./mapo-care.html", "newTab": false, "header": true, "footer": true}]}, {"id": "g-apply", "label": "신청·상담 방법", "href": "./online-program.html", "header": true, "footer": true, "items": [{"id": "m-apply-gasa", "label": "서울형가사서비스", "href": "./35.html", "newTab": false, "header": true, "footer": true}, {"id": "m-apply-housecare", "label": "서울시안심집수리", "href": "./36.html", "newTab": false, "header": true, "footer": true}]}, {"id": "g-comm", "label": "소통공간", "href": "./notice.html", "header": true, "footer": true, "items": [{"id": "m-notice", "label": "공지사항", "href": "./notice.html", "newTab": false, "header": true, "footer": true}, {"id": "m-gallery", "label": "갤러리", "href": "./gallary.html", "newTab": false, "header": true, "footer": true}]}]};

  function nnrSiteMenu() {
    if (window.__nnrSiteMenu) return window.__nnrSiteMenu;
    var KEY = 'nnr.siteMenu.v1';
    function valid(d) { return !!(d && Array.isArray(d.groups) && d.groups.length); }
    var cached = null;
    try { cached = JSON.parse(localStorage.getItem(KEY) || 'null'); } catch (e) {}
    if (!valid(cached)) cached = null;
    var fresh = (window.fetch
      ? fetch('./data/site-menu.json?v=' + Math.floor(Date.now() / 60000), { cache: 'no-store' })
          .then(function (r) { return r.ok ? r.json() : null; })
          .then(function (d) {
            if (!valid(d)) return null;
            try { localStorage.setItem(KEY, JSON.stringify(d)); } catch (e) {}
            return d;
          })
          .catch(function () { return null; })
      : Promise.resolve(null));
    window.__nnrSiteMenu = { cached: cached, fresh: fresh, fallback: TP_DEFAULT_MENU };
    return window.__nnrSiteMenu;
  }

  function tpEsc(v) {
    return String(v == null ? '' : v).replace(/[&<>"']/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
    });
  }
  function tpHref(v) {
    var h = String(v || '').trim();
    return /^(\.\/|\/(?!\/)|https?:\/\/|tel:|mailto:|#)[^\s"'<>`\\]*$/i.test(h) ? h : '#';
  }
  function tpTarget(m) { return m && m.newTab ? ' target="_blank" rel="noopener noreferrer"' : ''; }

  var TP_ARROW = '<svg class="tp-mobile-nav__arrow" viewBox="0 0 24 24" xmlns="http://www.w3.org/2000/svg"><path d="M6 9L12 15L18 9" fill="none" stroke="rgba(255,255,255,0.6)" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"/></svg>';

  /** 메뉴 데이터 → 상단 · 드롭다운 · 모바일 마크업 */
  function buildMenuParts(menu) {
    var groups = (menu && menu.groups ? menu.groups : TP_DEFAULT_MENU.groups).filter(function (g) { return g && g.header !== false; });
    var nav = '', drop = '', mobile = '';
    groups.forEach(function (g, i) {
      var items = (g.items || []).filter(function (m) { return m && m.header !== false; });
      nav += '  <div class="tp-nav__item" data-menu="' + i + '" data-gid="' + tpEsc(g.id || '') + '"><a href="' + tpEsc(tpHref(g.href)) + '" class="tp-nav__link">' + tpEsc(g.label) + '</a></div>\n';
      drop += '      <div class="tp-dropdown__col" data-col="' + i + '">\n' + items.map(function (m) {
        return '        <a href="' + tpEsc(tpHref(m.href)) + '" class="tp-dropdown__link"' + tpTarget(m) + '>' + tpEsc(m.label) + '</a>\n';
      }).join('') + '      </div>\n';
      var subs = items.length ? items.slice() : [{ label: g.label, href: g.href }];
      /* 상위 메뉴 페이지가 하위 첫 항목과 다르면 모바일에서도 갈 수 있도록 '전체 보기'를 맨 위에 둡니다 */
      var gHref = tpHref(g.href);
      if (items.length && gHref !== '#' && !items.some(function (m) { return tpHref(m.href) === gHref; })) {
        subs.unshift({ label: g.label + ' 전체 보기', href: g.href, isAll: true });
      }
      mobile += '<div class="tp-mobile-nav__item">\n'
        + '  <button class="tp-mobile-nav__link" data-mobile="' + i + '" type="button"><span>' + tpEsc(g.label) + '</span>' + TP_ARROW + '</button>\n'
        + '  <div class="tp-mobile-sub" data-mobile-sub="' + i + '">\n' + subs.map(function (m) {
          return '    <a href="' + tpEsc(tpHref(m.href)) + '" class="tp-mobile-sub__link' + (m.isAll ? ' tp-mobile-sub__link--all' : '') + '"' + tpTarget(m) + '>' + tpEsc(m.label) + '</a>\n';
        }).join('') + '  </div>\n</div>\n';
    });
    /* 드롭다운 왼쪽 빈 곳: 마우스를 올린 메뉴의 짧은 소개 */
    drop += '      <div class="tp-dropdown__intro" id="tpDropdownIntro" aria-hidden="true">\n'
      + '        <span class="tp-dropdown__intro-eyebrow"></span>\n'
      + '        <strong class="tp-dropdown__intro-title"></strong>\n'
      + '        <p class="tp-dropdown__intro-desc"></p>\n'
      + '      </div>\n';
    return { nav: nav, drop: drop, mobile: mobile };
  }

  /* 메뉴 소개 문구 — 페이지 파일 이름 기준. 목록에 없는 메뉴는 이름만 보여 줍니다 */
  var TP_MENU_INTRO = {
    'about.html': '마포구를 중심으로 가사서비스, 청소·소독, 정리수납, 집수리를 함께 제공하는 사회적협동조합입니다.',
    'ceo.html': '나누리사회적협동조합 이사장의 인사말을 전합니다.',
    'vision.html': '나누리가 지향하는 비전과 미션, 함께 지켜 가는 가치를 소개합니다.',
    'history.html': '2018년 창립 이후 나누리가 걸어온 사업 연혁입니다.',
    'seoul-gasa.html': '3시간 기본 가사서비스와 서울형 바우처 이용, 요금, 나누리 관리사 팀을 소개합니다.',
    'gasa.html': '정리수납, 장난감 정리, 반찬 서비스 등 특화서비스의 내용과 요금을 안내합니다.',
    'seoul-housecare.html': '노후 저층주택 수리비를 서울시가 공사비의 50~80%, 최대 1,200만원까지 보조하는 사업과 일반 집수리를 안내합니다.',
    'mapo-care.html': '마포형 돌봄의 가사지원, 이동지원, 튼튼주거지원 대상과 비용, 이용 절차를 안내합니다.',
    '35.html': '서울형 가사서비스 바우처로 신청하는 방법과 요금표, 결제 방법을 안내합니다.',
    '36.html': '서울시 안심집수리 보조사업 상담을 신청합니다. 지원 대상 확인부터 서류, 시공까지 함께합니다.',
    'notice.html': '사업 안내, 모집 공고, 나누리 소식을 전해 드립니다.',
    'gallary.html': '안심집수리, 가사서비스, 교육, 나눔 현장의 사진을 모았습니다.',
    'online-program.html': '가사서비스는 예약 사이트로, 안심집수리는 전화 상담으로 신청하는 방법을 안내합니다.'
  };
  var TP_GROUP_INTRO = {
    'g-about': '나누리사회적협동조합이 어떤 곳인지, 걸어온 길과 함께하는 사람들을 소개합니다.',
    'g-biz': '가사서비스, 특화서비스, 서울시 집수리, 마포형통합돌봄까지 나누리가 하는 일을 소개합니다.',
    'g-apply': '가사서비스는 예약 사이트로, 안심집수리는 전화 상담으로 신청하는 방법을 안내합니다.',
    'g-comm': '나누리의 공지사항과 현장 사진을 확인할 수 있습니다.',
    '나누리 소개': 'g-about', '주요 사업': 'g-biz', '온라인 신청': 'g-apply', '신청·상담 방법': 'g-apply', '신청 상담 방법': 'g-apply', '소통공간': 'g-comm'
  };
  function tpPageKey(href) {
    var h = String(href || '').split('#')[0].split('?')[0];
    return h.substring(h.lastIndexOf('/') + 1).toLowerCase();
  }
  function tpGroupIntro(gid, label) {
    var key = (gid && /^g-/.test(gid) && TP_GROUP_INTRO[gid]) ? gid : TP_GROUP_INTRO[String(label || '').trim()];
    return (key && TP_GROUP_INTRO[key]) || '';
  }

  function buildMenuTemplate(menu) {
    var p = buildMenuParts(menu);
    return MENU_TEMPLATE.replace('__TP_NAV__', function () { return p.nav; })
      .replace('__TP_DROP__', function () { return p.drop; })
      .replace('__TP_MOBILE__', function () { return p.mobile; });
  }

  /* =======================================================================
     1. 상단 메뉴 템플릿
     ======================================================================= */
  const MENU_TEMPLATE = `

<section id="nav-section">


<header class="tp-header" id="tpHeader">
  <div class="tp-header__inner">
    <a href="./index.html" class="tp-logo" aria-label="나누리사회적협동조합 홈">
      <img src="./img/logo-w.png" alt="나누리사회적협동조합">
    </a>

<nav class="tp-nav" id="tpNav">
__TP_NAV__
</nav>

<button class="tp-hamburger" id="tpHamburger" type="button" aria-label="메뉴 열기">
  <span class="tp-hamburger__line"></span>
  <span class="tp-hamburger__line"></span>
  <span class="tp-hamburger__line"></span>
</button>

  </div>

  <div class="tp-dropdown" id="tpDropdown">
    <div class="tp-dropdown__inner" id="tpDropdownInner">
__TP_DROP__
    </div>
  </div>
</header>

<div class="tp-overlay" id="tpOverlay"></div>

<div class="tp-mobile-menu" id="tpMobileMenu">
  <div class="tp-mobile-header">
    <a href="./index.html" class="tp-mobile-header__logo" aria-label="나누리사회적협동조합 홈">
      <img src="./img/logo-w.png" alt="나누리사회적협동조합">
    </a>

<button class="tp-mobile-close" id="tpMobileClose" type="button" aria-label="메뉴 닫기">
  <svg viewBox="0 0 24 24" xmlns="http://www.w3.org/2000/svg">
    <path d="M18 6L6 18" fill="none" stroke="#ffffff" stroke-width="1.8" stroke-linecap="round"/>
    <path d="M6 6L18 18" fill="none" stroke="#ffffff" stroke-width="1.8" stroke-linecap="round"/>
  </svg>
</button>

  </div>

  <div class="tp-mobile-nav">
__TP_MOBILE__
  </div>
</div>
</section>
`;

  /* =======================================================================
     2. 플로팅 퀵메뉴 템플릿 (전화문의 · 회사소개서 · TOP)
        - 마크업 / 스타일은 원본 그대로
        - 원본의 <script> 두 블록은 아래 JS 로직으로 이관
     ======================================================================= */
  const FLOATING_TEMPLATE = `

<section id="chanelFloatingSection">
  <!-- 우측 하단 플로팅 -->
  <div class="cf-floating" id="cfFloating">
    <!-- 퀵 패널 : 위아래(세로)로 펼쳐짐 -->
    <div class="cf-quick-panel" id="cfQuickPanel">
      <a href="tel:02-6348-0851" class="cf-quick-link">
        <span class="cf-quick-icon">
          <svg viewBox="0 0 24 24" fill="none">
            <path d="M22 16.92v3a2 2 0 0 1-2.18 2 19.79 19.79 0 0 1-8.63-3.07 19.5 19.5 0 0 1-6-6 19.79 19.79 0 0 1-3.07-8.67A2 2 0 0 1 4.11 2h3a2 2 0 0 1 2 1.72 12.84 12.84 0 0 0 .7 2.81 2 2 0 0 1-.45 2.11L8.09 9.91a16 16 0 0 0 6 6l1.27-1.27a2 2 0 0 1 2.11-.45 12.84 12.84 0 0 0 2.81.7A2 2 0 0 1 22 16.92z" stroke="currentColor" stroke-width="1.5" stroke-linejoin="round"/>
          </svg>
        </span>
        <span class="cf-quick-text">전화문의</span>
      </a>
      <a href="./faq.html" class="cf-quick-link">
        <span class="cf-quick-icon">
          <svg viewBox="0 0 24 24" fill="none">
            <circle cx="12" cy="12" r="8.25" stroke="currentColor" stroke-width="1.5"/>
            <path d="M9.6 9.6a2.4 2.4 0 1 1 3.4 2.2c-.6.3-1 .8-1 1.5v.4" stroke="currentColor" stroke-width="1.5" stroke-linecap="round"/>
            <circle cx="12" cy="16.4" r=".9" fill="currentColor"/>
          </svg>
        </span>
        <span class="cf-quick-text">자주하는<br>질문</span>
      </a>
      <a href="https://drive.google.com/file/d/1N6bvCyIvZSIHTwDyIcachBlc2wIsOlyy/view?usp=sharing" target="_blank" rel="noopener noreferrer" class="cf-quick-link" aria-label="회사소개서 보기 (새 창)">
        <span class="cf-quick-icon">
          <svg viewBox="0 0 24 24" fill="none">
            <path d="M7 4.75h7.5L19.25 9.5V18A2.25 2.25 0 0 1 17 20.25H7A2.25 2.25 0 0 1 4.75 18V7A2.25 2.25 0 0 1 7 4.75Z" stroke="currentColor" stroke-width="1.5" stroke-linejoin="round"/>
            <path d="M14.5 4.75V9.5h4.75M8.5 12.25h7M8.5 15.25h7" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"/>
          </svg>
        </span>
        <span class="cf-quick-text">회사소개서</span>
      </a>
    </div>

<!-- 퀵메뉴 버튼 -->
<button type="button" class="cf-btn cf-btn-quick" id="cfQuickBtn" aria-label="도우미 메뉴 열기">
  <span class="cf-btn-icon">
    <svg class="cf-icon-menu" viewBox="0 0 24 24" fill="none">
      <path d="M13.2 3.8 6.9 12h4.35l-.45 8.2L17.1 12h-4.2l.3-8.2Z" fill="currentColor"/>
    </svg>
    <svg class="cf-icon-close" viewBox="0 0 24 24" fill="none">
      <path d="M7 7l10 10M17 7 7 17" stroke="currentColor" stroke-width="1.9" stroke-linecap="round"/>
    </svg>
  </span>
  <span class="cf-btn-label">도우미</span>
  <span class="cf-helper" aria-hidden="true"><img class="cf-helper-img" src="./img/helper-icon-v2.png" alt="" width="88" height="103"><svg class="cf-face" viewBox="0 0 727 853" aria-hidden="true"><g class="f-wink"><ellipse cx="472" cy="352" rx="40" ry="42" fill="#9aba94"/><path d="M448 352q24 22 48 0" fill="none" stroke="#074e30" stroke-width="12" stroke-linecap="round"/></g><g class="f-happy"><ellipse cx="281" cy="352" rx="40" ry="42" fill="#9aba94"/><ellipse cx="472" cy="352" rx="40" ry="42" fill="#9aba94"/><path d="M262 334l34 18-34 18" fill="none" stroke="#074e30" stroke-width="13" stroke-linecap="round" stroke-linejoin="round"/><path d="M491 334l-34 18 34 18" fill="none" stroke="#074e30" stroke-width="13" stroke-linecap="round" stroke-linejoin="round"/></g><g class="f-wow"><ellipse cx="281" cy="352" rx="40" ry="42" fill="#9aba94"/><ellipse cx="472" cy="352" rx="40" ry="42" fill="#9aba94"/><rect x="304" y="384" width="146" height="70" rx="30" fill="#9aba94"/><circle cx="283" cy="340" r="22" fill="#074e30"/><circle cx="474" cy="340" r="22" fill="#074e30"/><circle cx="289" cy="332" r="6" fill="#fff"/><circle cx="480" cy="332" r="6" fill="#fff"/><path d="M346 404q30-6 60 0q4 36-30 40q-34-4-30-40z" fill="#074e30"/></g></svg></span>
</button>

<!-- 회사소개서 버튼은 2026-12-10 도우미 안으로 옮김 -->

<!-- TOP 버튼 -->
<button type="button" class="cf-btn cf-btn-top" id="cfTopBtn" aria-label="맨 위로 이동">
  <span class="cf-btn-icon">
    <svg viewBox="0 0 24 24" fill="none">
      <path d="M12 18V7" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"/>
      <path d="M7.5 11.5 12 7l4.5 4.5" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/>
      <path d="M7 5.5h10" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"/>
    </svg>
  </span>
  <span class="cf-btn-label">TOP</span>
</button>

  </div>

  <!-- 휴대폰 하단 고정 상담 바 (2026-12-09 추가, 768px 이하에서만 보임) -->
  <nav class="cf-mbar" aria-label="빠른 상담">
    <a class="cf-mbar-call" href="tel:02-6348-0851" data-faq-first>
      <svg viewBox="0 0 24 24" fill="none" aria-hidden="true"><path d="M22 16.92v3a2 2 0 0 1-2.18 2 19.79 19.79 0 0 1-8.63-3.07 19.5 19.5 0 0 1-6-6 19.79 19.79 0 0 1-3.07-8.67A2 2 0 0 1 4.11 2h3a2 2 0 0 1 2 1.72 12.84 12.84 0 0 0 .7 2.81 2 2 0 0 1-.45 2.11L8.09 9.91a16 16 0 0 0 6 6l1.27-1.27a2 2 0 0 1 2.11-.45 12.84 12.84 0 0 0 2.81.7A2 2 0 0 1 22 16.92z" stroke="currentColor" stroke-width="1.7" stroke-linejoin="round"/></svg>
      <span>전화 상담 02-6348-0851</span>
    </a>
  </nav>

  <style>
    #chanelFloatingSection{
      position:relative;
      z-index:100;
      font-family:var(--nnr-font);
    }

    #chanelFloatingSection *{
      box-sizing:border-box;
    }

    /* 자동화 스팸 방지용 숨김 입력 */
    #chanelFloatingSection .cf-honeypot{
      position:absolute !important;
      width:1px !important;
      height:1px !important;
      padding:0 !important;
      margin:-1px !important;
      overflow:hidden !important;
      clip:rect(0,0,0,0) !important;
      white-space:nowrap !important;
      border:0 !important;
      opacity:0 !important;
      pointer-events:none !important;
    }

    /* 플로팅 버튼 영역 */
    #chanelFloatingSection .cf-floating{
      position:fixed;
      right:24px;
      bottom:24px;
      z-index:9999;
      display:flex;
      flex-direction:column;
      align-items:flex-end;
      gap:14px;
      transition:transform .35s ease, opacity .3s ease;
    }

    /* 모바일 메뉴가 열려 있는 동안에는 플로팅 버튼을 숨깁니다 */
    html.nnr-menu-open #chanelFloatingSection .cf-floating{
      opacity:0 !important;
      visibility:hidden;
      pointer-events:none !important;
    }

    /* 아래로 스크롤 시 오른쪽으로 숨김 */
    #chanelFloatingSection .cf-floating.hide-right{
      transform:translateX(140px);
      opacity:0;
      pointer-events:none;
    }

    #chanelFloatingSection .cf-btn{
      width:84px;
      height:84px;
      border:none;
      border-radius:18px;
      cursor:pointer;
      display:flex;
      flex-direction:column;
      align-items:center;
      justify-content:center;
      gap:8px;
      position:relative;
      padding:0;
      letter-spacing:.04em;
      box-shadow:
        0 20px 40px rgba(0,0,0,.18),
        inset 0 1px 0 rgba(255,255,255,.06);
      transition:
        transform .28s ease,
        box-shadow .28s ease,
        background .28s ease,
        color .28s ease,
        opacity .25s ease,
        visibility .25s ease;
    }

    #chanelFloatingSection .cf-btn:hover{
      transform:translateY(-2px);
      box-shadow:
        0 26px 46px rgba(0,0,0,.22),
        inset 0 1px 0 rgba(255,255,255,.08);
    }

    #chanelFloatingSection .cf-btn-icon{
      width:24px;
      height:24px;
      position:relative;
      display:flex;
      align-items:center;
      justify-content:center;
    }

    #chanelFloatingSection .cf-btn-icon svg{
      width:24px;
      height:24px;
      display:block;
    }

    #chanelFloatingSection .cf-btn-label{
      font-size:11px;
      font-weight:700;
      line-height:1;
      letter-spacing:.14em;
    }

    /* 샤넬 느낌: 블랙 화이트 중심 */
    #chanelFloatingSection .cf-btn-quick{
      background:#14610e;
      color:#fff;
      border:1px solid rgba(255,255,255,.08);
    }

    #chanelFloatingSection .cf-btn-reserve{
      background:#fff;
      color:#111;
      border:1px solid rgba(17,17,17,.08);
    }

    #chanelFloatingSection .cf-btn-top{
      background:#14610e;
      color:#fff;
      border:1px solid rgba(255,255,255,.08);
      opacity:0;
      visibility:hidden;
      transform:translateY(10px);
    }

    #chanelFloatingSection .cf-floating.show-top .cf-btn-top{
      opacity:1;
      visibility:visible;
      transform:translateY(0);
    }

    /* quick 아이콘 전환 */
    #chanelFloatingSection .cf-icon-menu,
    #chanelFloatingSection .cf-icon-close{
      position:absolute;
      inset:0;
      transition:opacity .24s ease, transform .24s ease;
    }

    #chanelFloatingSection .cf-icon-menu{
      opacity:1;
      transform:scale(1) rotate(0deg);
    }

    #chanelFloatingSection .cf-icon-close{
      opacity:0;
      transform:scale(.72) rotate(-90deg);
    }

    #chanelFloatingSection .cf-floating.open .cf-icon-menu{
      opacity:0;
      transform:scale(.72) rotate(90deg);
    }

    #chanelFloatingSection .cf-floating.open .cf-icon-close{
      opacity:1;
      transform:scale(1) rotate(0deg);
    }

    /* 퀵 패널: 위쪽으로 세로 펼침 */
    #chanelFloatingSection .cf-quick-panel{
      position:absolute;
      right:0;
      bottom:194px;
      top:auto;
      min-width:unset;
      max-width:none;
      width:84px;
      height:auto;
      padding:8px;
      border-radius:18px;
      display:flex;
      flex-direction:column;
      align-items:stretch;
      gap:8px;
      background:rgb(20 97 14);
      border:1px solid rgba(255,255,255,.08);
      box-shadow:
        0 24px 50px rgba(0,0,0,.22),
        inset 0 1px 0 rgba(255,255,255,.05);
      opacity:0;
      visibility:hidden;
      pointer-events:none;
      transform:translateY(12px);
      transition:
        opacity .25s ease,
        visibility .25s ease,
        transform .28s ease;
      overflow:hidden;
    }

    #chanelFloatingSection .cf-floating.open .cf-quick-panel{
      opacity:1;
      visibility:visible;
      pointer-events:auto;
      transform:translateY(0);
    }

    #chanelFloatingSection .cf-quick-link{
      width:100%;
      min-width:0;
      min-height:84px;
      border-radius:12px;
      text-decoration:none;
      color:#fff;
      display:flex;
      flex-direction:column;
      align-items:center;
      justify-content:center;
      gap:10px;
      padding:8px 6px;
      background:transparent;
      transition:
        background .22s ease,
        transform .22s ease;
    }

    /* button·a 로 바뀐 항목의 기본 스타일 보정 */
    #chanelFloatingSection button.cf-quick-link{
      border:0;
      font:inherit;
      cursor:pointer;
      -webkit-appearance:none;
      appearance:none;
    }
    #chanelFloatingSection a.cf-btn{ text-decoration:none; }

    #chanelFloatingSection .cf-quick-link:hover{
      background:rgba(255,255,255,.06);
      transform:translateY(-1px);
    }

    #chanelFloatingSection .cf-quick-icon{
      width:22px;
      height:22px;
      display:flex;
      align-items:center;
      justify-content:center;
    }

    #chanelFloatingSection .cf-quick-icon svg{
      width:22px;
      height:22px;
      display:block;
      color:#fff;
    }

    #chanelFloatingSection .cf-quick-text{
      font-size:12px;
      font-weight:700;
      line-height:1.2;
      letter-spacing:-0.02em;
      color:#fff;
      text-align:center;
      word-break:keep-all;
    }

    /* 예약 모달 */
    #chanelFloatingSection .cf-modal{
      position:fixed;
      inset:0;
      z-index:10000;
      opacity:0;
      visibility:hidden;
      pointer-events:none;
      transition:opacity .25s ease, visibility .25s ease;
    }

    #chanelFloatingSection .cf-modal.is-open{
      opacity:1;
      visibility:visible;
      pointer-events:auto;
    }

    #chanelFloatingSection .cf-modal-dim{
      position:absolute;
      inset:0;
      background:rgba(0,0,0,.52);
      backdrop-filter:blur(6px);
      -webkit-backdrop-filter:blur(6px);
    }

    /* 입력창이 화면 밖으로 안 나가게 */
    #chanelFloatingSection .cf-modal-dialog{
      position:absolute;
      left:50%;
      top:56%;
      transform:translate(-50%,-50%);
      width:min(92vw, 560px);
      max-height:calc(100vh - 40px);
      overflow:auto;
      background:#fff;
      color:#111;
      border-radius:20px;
      border:1px solid rgba(17,17,17,.06);
      box-shadow:
        0 40px 90px rgba(0,0,0,.22),
        inset 0 1px 0 rgba(255,255,255,.95);
      padding:34px 30px 30px;
    }

    #chanelFloatingSection .cf-modal-close{
      position:absolute;
      right:18px;
      top:18px;
      width:42px;
      height:42px;
      border:none;
      border-radius:50%;
      background:#111;
      color:#fff;
      display:flex;
      align-items:center;
      justify-content:center;
      cursor:pointer;
      transition:transform .2s ease, opacity .2s ease;
    }

    #chanelFloatingSection .cf-modal-close:hover{
      transform:rotate(90deg);
      opacity:.92;
    }

    #chanelFloatingSection .cf-modal-close svg{
      width:20px;
      height:20px;
      display:block;
    }

    #chanelFloatingSection .cf-modal-head{
      margin-bottom:24px;
      padding-right:54px;
    }

    #chanelFloatingSection .cf-modal-kicker{
      margin:0 0 10px;
      font-size:11px;
      font-weight:700;
      letter-spacing:.24em;
      color:#8a8a8a;
    }

    #chanelFloatingSection .cf-modal-title{
      margin:0;
      font-size:34px;
      line-height:1.1;
      font-weight:800;
      letter-spacing:-0.05em;
      color:#111;
    }

    #chanelFloatingSection .cf-modal-desc{
      margin:14px 0 0;
      font-size:15px;
      line-height:1.7;
      color:#8b8b8b;
      letter-spacing:-0.02em;
    }

    #chanelFloatingSection .cf-form{
      margin:0;
    }

    #chanelFloatingSection .cf-field{
      margin-bottom:14px;
    }

    #chanelFloatingSection .cf-label{
      display:block;
      margin-bottom:8px;
      font-size:12px;
      font-weight:700;
      letter-spacing:.12em;
      color:#555;
    }

    #chanelFloatingSection .cf-field input,
    #chanelFloatingSection .cf-field select{
      width:100%;
      height:60px;
      border:1px solid #e6e6e6;
      border-radius:14px;
      background:#f7f7f7;
      color:#111;
      font-size:15px;
      font-weight:600;
      outline:none;
      padding:0 18px;
      box-shadow:none;
      appearance:none;
      -webkit-appearance:none;
      transition:
        border-color .22s ease,
        background .22s ease,
        box-shadow .22s ease;
    }

    #chanelFloatingSection .cf-field input:focus,
    #chanelFloatingSection .cf-field select:focus{
      border-color:#111;
      background:#fff;
      box-shadow:0 0 0 4px rgba(17,17,17,.06);
    }

    #chanelFloatingSection .cf-field input::placeholder{
      color:#9a9a9a;
      opacity:1;
    }

    #chanelFloatingSection .cf-select-wrap{
      position:relative;
    }

    #chanelFloatingSection .cf-select-arrow{
      position:absolute;
      right:16px;
      top:50%;
      transform:translateY(-50%);
      width:18px;
      height:18px;
      color:#111;
      pointer-events:none;
    }

    #chanelFloatingSection .cf-select-arrow svg{
      width:18px;
      height:18px;
      display:block;
    }

    #chanelFloatingSection .cf-checks{
      margin-top:6px;
    }

    #chanelFloatingSection .cf-check-line{
      display:flex;
      align-items:center;
      gap:10px;
      flex-wrap:wrap;
      margin-top:4px;
    }

    #chanelFloatingSection .cf-check{
      display:inline-flex;
      align-items:center;
      gap:10px;
      cursor:pointer;
      margin-top:10px;
    }

    #chanelFloatingSection .cf-check input{
      position:absolute;
      opacity:0;
      pointer-events:none;
    }

    #chanelFloatingSection .cf-check-box{
      width:22px;
      height:22px;
      border-radius:50%;
      border:1.5px solid #c9c9c9;
      background:#fff;
      position:relative;
      flex:0 0 22px;
      transition:
        border-color .2s ease,
        background .2s ease;
    }

    #chanelFloatingSection .cf-check-box::after{
      content:"";
      position:absolute;
      left:50%;
      top:50%;
      width:8px;
      height:4px;
      border-left:1.8px solid #fff;
      border-bottom:1.8px solid #fff;
      transform:translate(-50%,-62%) rotate(-45deg);
      opacity:0;
      transition:opacity .2s ease;
    }

    #chanelFloatingSection .cf-check input:checked + .cf-check-box{
      border-color:#111;
      background:#111;
    }

    #chanelFloatingSection .cf-check input:checked + .cf-check-box::after{
      opacity:1;
    }

    #chanelFloatingSection .cf-check-text{
      font-size:14px;
      line-height:1.45;
      color:#6d6d6d;
      letter-spacing:-0.02em;
    }

    #chanelFloatingSection .cf-privacy-link{
      margin-top:10px;
      font-size:13px;
      color:#777;
      text-decoration:none;
      border-bottom:1px solid #bbb;
      line-height:1.2;
    }

    #chanelFloatingSection .cf-submit-btn{
      width:100%;
      height:62px;
      margin-top:28px;
      border:none;
      border-radius:16px;
      background:#14610e;
      color:#fff;
      font-size:17px;
      font-weight:800;
      letter-spacing:-0.02em;
      cursor:pointer;
      transition:
        transform .22s ease,
        opacity .22s ease,
        box-shadow .22s ease;
      box-shadow:0 16px 28px rgba(0,0,0,.12);
    }

    #chanelFloatingSection .cf-submit-btn:hover{
      transform:translateY(-1px);
      opacity:.96;
    }

    #chanelFloatingSection .cf-submit-btn:disabled{
      opacity:.55;
      cursor:default;
      transform:none;
    }


    /* Supabase 오류 진단 박스 */
    #chanelFloatingSection .cf-submit-error{
      margin-top:14px;
      padding:15px 16px;
      border:1px solid #e0b9b9;
      border-radius:14px;
      background:#fff7f7;
      color:#711d1d;
      word-break:break-word;
    }

    #chanelFloatingSection .cf-submit-error[hidden]{
      display:none !important;
    }

    #chanelFloatingSection .cf-submit-error-title{
      display:block;
      margin-bottom:7px;
      font-size:14px;
      line-height:1.4;
      font-weight:800;
      color:#711d1d;
    }

    #chanelFloatingSection .cf-submit-error-message{
      margin:0;
      font-size:13px;
      line-height:1.6;
      color:#7c3131;
    }

    #chanelFloatingSection .cf-submit-error-details{
      display:grid;
      grid-template-columns:repeat(2,minmax(0,1fr));
      gap:8px;
      margin:12px 0 0;
    }

    #chanelFloatingSection .cf-submit-error-details > div{
      min-width:0;
      padding:9px 10px;
      border-radius:10px;
      background:#fff;
      border:1px solid rgba(113,29,29,.12);
    }

    #chanelFloatingSection .cf-submit-error-details dt{
      margin:0 0 4px;
      font-size:10px;
      font-weight:700;
      color:#9b5d5d;
    }

    #chanelFloatingSection .cf-submit-error-details dd{
      margin:0;
      font-size:12px;
      line-height:1.4;
      font-weight:800;
      color:#711d1d;
      overflow-wrap:anywhere;
    }

    #chanelFloatingSection .cf-submit-error-technical{
      margin-top:10px;
      font-size:12px;
      color:#7c3131;
    }

    #chanelFloatingSection .cf-submit-error-technical summary{
      cursor:pointer;
      font-weight:700;
    }

    #chanelFloatingSection .cf-submit-error-technical pre{
      max-height:180px;
      overflow:auto;
      margin:9px 0 0;
      padding:10px;
      border-radius:10px;
      background:#2b1717;
      color:#fff;
      font-size:11px;
      line-height:1.55;
      white-space:pre-wrap;
    }

    /* 개인정보 팝업 */
    #chanelFloatingSection .cf-privacy-modal{
      position:fixed;
      inset:0;
      z-index:10001;
      opacity:0;
      visibility:hidden;
      pointer-events:none;
      transition:opacity .25s ease, visibility .25s ease;
    }

    #chanelFloatingSection .cf-privacy-modal.is-open{
      opacity:1;
      visibility:visible;
      pointer-events:auto;
    }

    #chanelFloatingSection .cf-privacy-dim{
      position:absolute;
      inset:0;
      background:rgba(0,0,0,.52);
      backdrop-filter:blur(6px);
      -webkit-backdrop-filter:blur(6px);
    }

    #chanelFloatingSection .cf-privacy-dialog{
      position:absolute;
      left:50%;
      top:50%;
      transform:translate(-50%,-50%);
      width:min(92vw, 560px);
      max-height:calc(100vh - 40px);
      overflow:auto;
      background:#fff;
      color:#111;
      border-radius:20px;
      border:1px solid rgba(17,17,17,.06);
      box-shadow:
        0 40px 90px rgba(0,0,0,.22),
        inset 0 1px 0 rgba(255,255,255,.95);
      padding:34px 30px 30px;
    }

    #chanelFloatingSection .cf-privacy-close{
      position:absolute;
      right:18px;
      top:18px;
      width:42px;
      height:42px;
      border:none;
      border-radius:50%;
      background:#111;
      color:#fff;
      display:flex;
      align-items:center;
      justify-content:center;
      cursor:pointer;
      transition:transform .2s ease, opacity .2s ease;
    }

    #chanelFloatingSection .cf-privacy-close:hover{
      transform:rotate(90deg);
      opacity:.92;
    }

    #chanelFloatingSection .cf-privacy-close svg{
      width:20px;
      height:20px;
      display:block;
    }

    #chanelFloatingSection .cf-privacy-head{
      margin-bottom:24px;
      padding-right:54px;
    }

    #chanelFloatingSection .cf-privacy-kicker{
      margin:0 0 10px;
      font-size:11px;
      font-weight:700;
      letter-spacing:.24em;
      color:#8a8a8a;
    }

    #chanelFloatingSection .cf-privacy-title{
      margin:0;
      font-size:30px;
      line-height:1.2;
      font-weight:800;
      letter-spacing:-0.04em;
      color:#111;
    }

    #chanelFloatingSection .cf-privacy-content{
      display:flex;
      flex-direction:column;
      gap:14px;
    }

    #chanelFloatingSection .cf-privacy-item{
      padding:16px 18px;
      border:1px solid #ececec;
      border-radius:16px;
      background:#fafafa;
    }

    #chanelFloatingSection .cf-privacy-item h4{
      margin:0 0 8px;
      font-size:15px;
      line-height:1.4;
      font-weight:700;
      color:#111;
    }

    #chanelFloatingSection .cf-privacy-item p{
      margin:0;
      font-size:14px;
      line-height:1.7;
      color:#666;
      letter-spacing:-0.02em;
    }

    @media (max-width: 900px){
      #chanelFloatingSection .cf-quick-panel{
        width:84px;
      }
    }

    /* 모바일 */
    @media (max-width: 768px){
      #chanelFloatingSection .cf-floating{
        right:14px;
        bottom:84px;
        gap:10px;
      }

      /* 모바일 숨김 이동 거리 */
      #chanelFloatingSection .cf-floating.hide-right{
        transform:translateX(100px);
      }

      #chanelFloatingSection .cf-btn{
        width:52px;
        height:52px;
        border-radius:16px;
        gap:7px;
      }

      #chanelFloatingSection .cf-btn-icon,
      #chanelFloatingSection .cf-btn-icon svg{
        width:22px;
        height:22px;
      }

      #chanelFloatingSection .cf-btn-label{
        font-size:7px;
        letter-spacing:.12em;
      }

      #chanelFloatingSection .cf-quick-panel{
        right:0;
        top:auto;
        bottom:192px;
        width:74px;
        max-width:none;
        min-width:unset;
        height:auto;
        padding:8px;
        border-radius:16px;
        display:flex;
        flex-direction:column;
        gap:8px;
        transform:translateY(12px);
      }

      #chanelFloatingSection .cf-floating.open .cf-quick-panel{
        transform:translateY(0);
      }

      #chanelFloatingSection .cf-quick-link{
        min-height:72px;
        gap:8px;
        padding:8px 6px;
      }

      #chanelFloatingSection .cf-quick-icon,
      #chanelFloatingSection .cf-quick-icon svg{
        width:20px;
        height:20px;
      }

      #chanelFloatingSection .cf-quick-text{
        font-size:11px;
      }

      /* ✅ 모바일 팝업 크기 축소 — 화면을 꽉 채우지 않고
         상단 고정 헤더와 겹치지 않도록 상하 여백 확보 */
      #chanelFloatingSection .cf-modal-dialog,
      #chanelFloatingSection .cf-privacy-dialog{
        width:min(88vw, 440px);
        /* 상하로 넉넉한 여백을 두어 헤더/하단바와 겹침 방지 (dvh 우선) */
        max-height:calc(100vh - 180px);
        max-height:calc(100dvh - 180px);
        border-radius:22px;
        padding:22px 18px 20px;
      }

      #chanelFloatingSection .cf-modal-head,
      #chanelFloatingSection .cf-privacy-head{
        padding-right:44px;
        margin-bottom:18px;
      }

      #chanelFloatingSection .cf-modal-close,
      #chanelFloatingSection .cf-privacy-close{
        width:38px;
        height:38px;
        right:14px;
        top:14px;
      }

      #chanelFloatingSection .cf-modal-close svg,
      #chanelFloatingSection .cf-privacy-close svg{
        width:18px;
        height:18px;
      }

      #chanelFloatingSection .cf-modal-title{
        font-size:25px;
      }

      #chanelFloatingSection .cf-privacy-title{
        font-size:22px;
      }

      #chanelFloatingSection .cf-modal-desc{
        font-size:13.5px;
        line-height:1.6;
        margin-top:10px;
      }

      #chanelFloatingSection .cf-field{
        margin-bottom:12px;
      }

      #chanelFloatingSection .cf-field input,
      #chanelFloatingSection .cf-field select{
        height:52px;
        border-radius:12px;
        font-size:14px;
      }

      #chanelFloatingSection .cf-check-text{
        font-size:13.5px;
      }

      #chanelFloatingSection .cf-submit-btn{
        height:54px;
        margin-top:22px;
        border-radius:14px;
        font-size:16px;
      }

      #chanelFloatingSection .cf-privacy-item{
        padding:14px 14px;
        border-radius:14px;
      }

      #chanelFloatingSection .cf-privacy-item h4{
        font-size:14px;
      }

      #chanelFloatingSection .cf-privacy-item p{
        font-size:13px;
      }
    }

    /* 세로로 아주 짧은 화면(가로 모드 등) 대응 */
    @media (max-width: 768px) and (max-height: 720px){
      #chanelFloatingSection .cf-modal-dialog,
      #chanelFloatingSection .cf-privacy-dialog{
        max-height:calc(100vh - 100px);
        max-height:calc(110dvh - 100px);
      }
    }
    /* 2026-12-10: 도우미 메뉴판·TOP 버튼 = 상단 메뉴와 같은 초록 바탕 + 연한 초록 글씨·아이콘, 테두리 없음 */
    #chanelFloatingSection .cf-quick-panel{background:#025a00;border:0;border-radius:22px;box-shadow:0 10px 24px rgba(0,0,0,.22);padding:8px;gap:4px;}
    #chanelFloatingSection .cf-quick-link{color:#d4e8cd;min-height:78px;border-radius:16px;}
    #chanelFloatingSection .cf-quick-link + .cf-quick-link{border-top:1px solid rgba(212,232,205,.18);border-radius:0 0 16px 16px;}
    #chanelFloatingSection .cf-quick-link:hover{background:rgba(255,255,255,.08);transform:none;}
    #chanelFloatingSection .cf-quick-icon{width:34px;height:34px;border-radius:50%;background:rgba(212,232,205,.16);}
    #chanelFloatingSection .cf-quick-icon svg{width:18px;height:18px;color:#d4e8cd;}
    #chanelFloatingSection .cf-quick-text{color:#d4e8cd;font-size:12.5px;font-weight:800;}
    #chanelFloatingSection .cf-btn-top{width:58px;height:58px;gap:3px;background:#025a00;color:#d4e8cd;border:0;border-radius:18px;box-shadow:0 6px 14px rgba(0,0,0,.2);align-self:center;}
    #chanelFloatingSection .cf-btn-top .cf-btn-icon,#chanelFloatingSection .cf-btn-top .cf-btn-icon svg{width:20px;height:20px;}
    #chanelFloatingSection .cf-btn-top .cf-btn-label{font-size:10.5px;font-weight:800;letter-spacing:.06em;color:#d4e8cd;}
    #chanelFloatingSection .cf-btn-top:hover{background:#037000;}
    /* 2026-12-10: 초록 바탕 글씨 깨끗한 흰색 */
    #chanelFloatingSection .cf-mbar a{color:#fff;font-weight:800;text-shadow:none;}
    /* 2026-12-10: 도우미 버튼 = 집 캐릭터 그림 (PC). 그림 안에 '도우미' 글씨가 있어 기존 글자·번개 아이콘은 숨김
       가끔(약 7초마다) 몸을 살짝 흔들며 오른쪽 눈으로 윙크합니다. 움직임 줄이기 설정이면 멈춤 */
    #chanelFloatingSection .cf-helper{display:none;}
    @media (min-width:769px){
      #chanelFloatingSection #cfQuickBtn{width:88px;height:auto;background:transparent !important;border:0 !important;box-shadow:none !important;border-radius:0;outline:none;}
      #chanelFloatingSection #cfQuickBtn:focus-visible .cf-helper{outline:2px solid #fff;outline-offset:4px;border-radius:8px;}
      #chanelFloatingSection .cf-quick-panel{bottom:216px;right:1px;}
      #chanelFloatingSection #cfQuickBtn .cf-btn-icon,
      #chanelFloatingSection #cfQuickBtn .cf-btn-label{display:none;}
      #chanelFloatingSection .cf-helper{display:block;position:relative;width:88px;transform-origin:50% 92%;animation:cfHelperWave 5s ease-in-out 2s infinite;}
      #chanelFloatingSection .cf-helper-img{display:block;width:88px;height:auto;filter:drop-shadow(0 6px 10px rgba(0,0,0,.18));transition:transform .2s ease;}
      #chanelFloatingSection #cfQuickBtn:hover .cf-helper-img,#chanelFloatingSection #cfQuickBtn:hover .cf-face{transform:translateY(-3px);}
      #chanelFloatingSection .cf-floating.open .cf-helper{animation:none;}
      #chanelFloatingSection .cf-floating.open .cf-face .f-wink{animation:none;opacity:0;}
      /* 표정 레이어: 평소엔 가끔 윙크, 마우스 올리면 >< , 누르면 입 벌리고 위를 봄 */
      #chanelFloatingSection .cf-face{position:absolute;left:0;top:0;width:100%;height:auto;pointer-events:none;transition:transform .2s ease;}
      #chanelFloatingSection .cf-face g{opacity:0;}
      #chanelFloatingSection .cf-face .f-wink{animation:cfHelperWink 5s linear 2s infinite;}
      #chanelFloatingSection #cfQuickBtn:hover .cf-face .f-wink,
      #chanelFloatingSection #cfQuickBtn.is-wow .cf-face .f-wink{animation:none;opacity:0;}
      #chanelFloatingSection #cfQuickBtn:hover .cf-face .f-happy{opacity:1;}
      #chanelFloatingSection #cfQuickBtn.is-wow .cf-face .f-happy{opacity:0;}
      #chanelFloatingSection #cfQuickBtn.is-wow .cf-face .f-wow{opacity:1;}
      #chanelFloatingSection #cfQuickBtn.is-wow .cf-helper{animation:cfHelperHop .5s ease-out;}
      @keyframes cfHelperHop{0%{transform:translateY(0)}40%{transform:translateY(-8px)}100%{transform:translateY(0)}}
      @keyframes cfHelperWave{
        0%,80%,100%{transform:rotate(0);}
        83%{transform:rotate(-6deg);}
        86%{transform:rotate(5deg);}
        89%{transform:rotate(-4deg);}
        92%{transform:rotate(2deg);}
        95%{transform:rotate(0);}
      }
      @keyframes cfHelperWink{0%,83%{opacity:0;}84%,92%{opacity:1;}93%,100%{opacity:0;}}
      @media (prefers-reduced-motion: reduce){
        #chanelFloatingSection .cf-helper,#chanelFloatingSection .cf-face .f-wink{animation:none;}
      }
    }
    /* 2026-12-10: QUICK → 한국어 "도우미" (글자 간격 없이) */
    #chanelFloatingSection #cfQuickBtn .cf-btn-label{letter-spacing:0;font-size:12px;}
    /* ===== 휴대폰 하단 고정 상담 바 (2026-12-09) ===== */
    #chanelFloatingSection .cf-mbar{display:none;}
    @media (max-width:768px){
      #chanelFloatingSection .cf-mbar{
        position:fixed;left:0;right:0;bottom:0;z-index:9998;
        display:flex;background:#fff;
        border-top:1px solid var(--nnr-line,#e5e7eb);
        box-shadow:0 -4px 12px rgba(0,0,0,.08);
        padding-bottom:env(safe-area-inset-bottom);
      }
      #chanelFloatingSection .cf-mbar a{
        flex:1;display:flex;align-items:center;justify-content:center;gap:8px;
        height:56px;text-decoration:none;background:var(--nnr-green-700,#025a00);color:#fff;
        font-size:16px;font-weight:700;letter-spacing:-0.01em;
      }
      #chanelFloatingSection .cf-mbar svg{width:20px;height:20px;}
      html.nnr-menu-open #chanelFloatingSection .cf-mbar{display:none;}
      /* 바가 있으니 QUICK·회사소개서는 숨기고 TOP 버튼만 바 위로 올립니다 */
      #chanelFloatingSection .cf-btn-quick,
      #chanelFloatingSection .cf-btn-reserve,
      #chanelFloatingSection .cf-quick-panel{display:none !important;}
      #chanelFloatingSection .cf-floating{bottom:calc(70px + env(safe-area-inset-bottom));right:14px;}
      html.nnr-has-mbar body{padding-bottom:calc(56px + env(safe-area-inset-bottom));}
    }
  </style>

</section>
`;

  /* =======================================================================
     4. 상단 메뉴 초기화 (원본 로직 그대로)
     ======================================================================= */
  function initTpMenu(root) {if (!root) return;

var header = root.querySelector('#tpHeader');var nav = root.querySelector('#tpNav');var dropdown = root.querySelector('#tpDropdown');var dropdownInner = root.querySelector('#tpDropdownInner');var overlay = root.querySelector('#tpOverlay');var hamburger = root.querySelector('#tpHamburger');var mobileMenu = root.querySelector('#tpMobileMenu');var mobileClose = root.querySelector('#tpMobileClose');var navItems = [];var dropdownCols = [];var mobileNav = root.querySelector('.tp-mobile-nav');

var activeMenu = null;var closeTimeout = null;var MOBILE_MAX = 1200;var isDesktop = window.innerWidth > MOBILE_MAX;var mobileOpen = false;var alignRAF = null;var ticking = false;var lastScrollY = window.scrollY || 0;var scrollDelta = 8;var headerRevealPoint = 10;

var solidHeader = !!(document.body && document.body.getAttribute('data-header') === 'solid');
if (solidHeader) header.classList.add('is-solid');

function updateHeaderTopState() {var atTop = !solidHeader && (window.scrollY || window.pageYOffset || 0) <= 10;

if (atTop && !dropdown.classList.contains('visible') && !mobileOpen) {header.classList.add('top-transparent');header.classList.remove('scrolled');} else {header.classList.remove('top-transparent');}

if (!atTop) {header.classList.add('scrolled');}}

function alignDropdownColumns() {if (!isDesktop || !dropdownInner || !navItems.length) return;

var innerRect = dropdownInner.getBoundingClientRect();

navItems.forEach(function(item, i) {var col = dropdownCols[i];if (!col) return;

var linkEl = item.querySelector('.tp-nav__link');
if (!linkEl) return;

var linkRect = linkEl.getBoundingClientRect();
var linkCenterX = linkRect.left + linkRect.width / 2;

var colWidth = col.scrollWidth;
var leftPos = linkCenterX - innerRect.left - colWidth / 2;

var maxLeft = innerRect.width - colWidth - 10;
if (leftPos < 0) leftPos = 0;
if (leftPos > maxLeft) leftPos = maxLeft;

col.style.left = leftPos + 'px';

});

var maxH = 0;dropdownCols.forEach(function(col) {var h = col.scrollHeight;if (h > maxH) maxH = h;});dropdownInner.style.minHeight = Math.max(maxH + 80, 330) + 'px';
layoutIntro();}

/* 왼쪽 소개 칸: 첫 번째 메뉴 열 앞까지만 쓰고, 자리가 좁으면 숨깁니다 */
function layoutIntro() {var intro = dropdownInner && dropdownInner.querySelector('#tpDropdownIntro');if (!intro) return;
var padLeft = parseFloat(getComputedStyle(dropdownInner).paddingLeft) || 0;var firstLeft = Infinity;
dropdownCols.forEach(function(col) {var l = parseFloat(col.style.left);if (!isNaN(l) && l < firstLeft) firstLeft = l;});
var room = (firstLeft === Infinity ? 0 : firstLeft) - padLeft - 36;
if (room < 160) {intro.classList.add('is-hidden');return;}
intro.classList.remove('is-hidden');intro.style.left = padLeft + 'px';intro.style.width = Math.min(room, 500) + 'px';}

function setIntro(eyebrow, title, desc) {var intro = dropdownInner && dropdownInner.querySelector('#tpDropdownIntro');if (!intro) return;
var t = intro.querySelector('.tp-dropdown__intro-title');if (t.textContent === title && intro.getAttribute('data-desc') === desc) return;
intro.querySelector('.tp-dropdown__intro-eyebrow').textContent = eyebrow || '';t.textContent = title || '';
intro.querySelector('.tp-dropdown__intro-desc').textContent = desc || '';intro.setAttribute('data-desc', desc || '');
intro.classList.remove('is-swap');void intro.offsetWidth;intro.classList.add('is-swap');}

function showGroupIntro(index) {var item = navItems[index];if (!item) return;var link = item.querySelector('.tp-nav__link');var label = link ? link.textContent.trim() : '';
setIntro('', label, tpGroupIntro(item.getAttribute('data-gid'), label));}

function showLinkIntro(link) {var col = link.closest('.tp-dropdown__col');var idx = col ? parseInt(col.getAttribute('data-col'), 10) : -1;
var gItem = navItems[idx];var gLink = gItem && gItem.querySelector('.tp-nav__link');
setIntro(gLink ? gLink.textContent.trim() : '', link.textContent.trim(), TP_MENU_INTRO[tpPageKey(link.getAttribute('href'))] || '');}

if (dropdownInner) {
  dropdownInner.addEventListener('mouseover', function(e) {var link = e.target.closest && e.target.closest('.tp-dropdown__link');if (link) showLinkIntro(link);});
  dropdownInner.addEventListener('focusin', function(e) {var link = e.target.closest && e.target.closest('.tp-dropdown__link');if (link) showLinkIntro(link);});
}

function startContinuousAlign() {var startTime = performance.now();var duration = 480;

function tick() {alignDropdownColumns();if (performance.now() - startTime < duration) {alignRAF = requestAnimationFrame(tick);} else {alignRAF = null;}}

if (alignRAF) cancelAnimationFrame(alignRAF);alignRAF = requestAnimationFrame(tick);}

function forceHeaderShow() {header.classList.remove('hide-on-scroll');}

function openDropdown(index) {if (closeTimeout) {clearTimeout(closeTimeout);closeTimeout = null;}

activeMenu = index;nav.classList.add('has-active');

navItems.forEach(function(item, i) {item.classList.toggle('active', i === index);});

showGroupIntro(index);

dropdown.classList.add('visible');overlay.classList.add('visible');header.classList.add('menu-open');header.classList.remove('top-transparent');header.classList.add('scrolled');forceHeaderShow();

startContinuousAlign();}

function closeDropdown() {closeTimeout = setTimeout(function() {activeMenu = null;nav.classList.remove('has-active');navItems.forEach(function(item) { item.classList.remove('active'); });dropdown.classList.remove('visible');overlay.classList.remove('visible');header.classList.remove('menu-open');

if (alignRAF) {
  cancelAnimationFrame(alignRAF);
  alignRAF = null;
}

updateHeaderTopState();

}, 120);}

/* 메뉴 항목(상단 · 드롭다운 · 모바일) 바인딩 — 관리자 메뉴 데이터로 다시 그린 뒤에도 호출합니다 */
function bindMenuItems() {navItems = nav ? nav.querySelectorAll('.tp-nav__item') : [];dropdownCols = dropdownInner ? dropdownInner.querySelectorAll('.tp-dropdown__col') : [];

if (navItems.length) {navItems.forEach(function(item, index) {item.addEventListener('mouseenter', function() {if (isDesktop) openDropdown(index);});

item.addEventListener('mouseleave', function() {
  if (isDesktop) closeDropdown();
});

});}

root.querySelectorAll('#tpNav .tp-nav__link, #tpDropdownInner .tp-dropdown__link').forEach(function(link) {link.addEventListener('click', function(e) {var href = link.getAttribute('href');

if (!href || href.trim() === '' || href === '#') {
  e.preventDefault();
}

});});

mobileNav.querySelectorAll('.tp-mobile-nav__link').forEach(function(link) {link.addEventListener('click', function() {var idx = link.getAttribute('data-mobile');var sub = root.querySelector('[data-mobile-sub="' + idx + '"]');var wasActive = link.classList.contains('active');

root.querySelectorAll('.tp-mobile-nav__link').forEach(function(l) {
  l.classList.remove('active');
});

root.querySelectorAll('.tp-mobile-sub').forEach(function(s) {
  s.classList.remove('open');
});

if (!wasActive && sub) {
  link.classList.add('active');
  sub.classList.add('open');
}

});});

mobileNav.querySelectorAll('.tp-mobile-sub__link').forEach(function(link) {link.addEventListener('click', function(e) {var href = link.getAttribute('href');

if (!href || href.trim() === '' || href === '#') {
  e.preventDefault();
  return;
}

closeMobileMenu();

});});
}

bindMenuItems();

/* 메뉴 데이터가 바뀌면 header 는 그대로 두고 안쪽 항목만 교체합니다 */
root._tpRebuild = function(parts) {if (!parts) return;
  if (dropdown && dropdown.classList.contains('visible')) {activeMenu = null;nav.classList.remove('has-active');dropdown.classList.remove('visible');overlay.classList.remove('visible');header.classList.remove('menu-open');}
  if (nav) nav.innerHTML = parts.nav;
  if (dropdownInner) dropdownInner.innerHTML = parts.drop;
  if (mobileNav) mobileNav.innerHTML = parts.mobile;
  bindMenuItems();
  if (dropdown) {dropdown.style.opacity = '0';dropdown.style.pointerEvents = 'none';dropdown.classList.add('visible');alignDropdownColumns();dropdown.classList.remove('visible');requestAnimationFrame(function() {dropdown.style.opacity = '';dropdown.style.pointerEvents = '';updateHeaderTopState();});}
};

if (dropdown) {dropdown.addEventListener('mouseenter', function() {if (closeTimeout) {clearTimeout(closeTimeout);closeTimeout = null;}});

dropdown.addEventListener('mouseleave', function() {closeDropdown();});}

if (overlay) {overlay.addEventListener('click', function() {if (closeTimeout) clearTimeout(closeTimeout);activeMenu = null;nav.classList.remove('has-active');navItems.forEach(function(item) { item.classList.remove('active'); });dropdown.classList.remove('visible');overlay.classList.remove('visible');header.classList.remove('menu-open');forceHeaderShow();updateHeaderTopState();});}

function handleHeaderScroll() {var currentScrollY = window.scrollY || 0;var diff = currentScrollY - lastScrollY;

updateHeaderTopState();

if (currentScrollY <= headerRevealPoint) {header.classList.remove('hide-on-scroll');lastScrollY = currentScrollY;return;}

if (mobileOpen || dropdown.classList.contains('visible')) {header.classList.remove('hide-on-scroll');lastScrollY = currentScrollY;return;}

if (Math.abs(diff) < scrollDelta) {return;}

if (diff > 0) {header.classList.add('hide-on-scroll');} else {header.classList.remove('hide-on-scroll');}

lastScrollY = currentScrollY;}

window.addEventListener('scroll', function() {if (!ticking) {requestAnimationFrame(function() {handleHeaderScroll();ticking = false;});ticking = true;}}, { passive: true });

function closeMobileMenu() {mobileOpen = false;hamburger.classList.remove('open');hamburger.setAttribute('aria-label', '메뉴 열기');hamburger.setAttribute('aria-expanded', 'false');mobileMenu.classList.remove('open');document.documentElement.classList.remove('nnr-menu-open');document.body.style.overflow = '';lastScrollY = window.scrollY || 0;forceHeaderShow();updateHeaderTopState();}

function openMobileMenu() {mobileOpen = true;hamburger.classList.add('open');hamburger.setAttribute('aria-label', '메뉴 닫기');hamburger.setAttribute('aria-expanded', 'true');mobileMenu.classList.add('open');document.documentElement.classList.add('nnr-menu-open');document.body.style.overflow = 'hidden';header.classList.remove('top-transparent');header.classList.add('scrolled');forceHeaderShow();}

if (hamburger) {hamburger.addEventListener('click', function() {if (mobileOpen) {closeMobileMenu();} else {openMobileMenu();}});}

if (mobileClose) {mobileClose.addEventListener('click', function() {closeMobileMenu();});}


window.addEventListener('resize', function() {isDesktop = window.innerWidth > MOBILE_MAX;

if (isDesktop && mobileOpen) {closeMobileMenu();}

if (isDesktop && dropdown.classList.contains('visible')) {alignDropdownColumns();}

forceHeaderShow();lastScrollY = window.scrollY || 0;updateHeaderTopState();});

if (dropdown) {var origTransition = dropdown.style.transition;dropdown.style.transition = 'none';dropdown.style.opacity = '0';dropdown.style.pointerEvents = 'none';dropdown.classList.add('visible');

requestAnimationFrame(function() {alignDropdownColumns();dropdown.classList.remove('visible');requestAnimationFrame(function() {dropdown.style.transition = origTransition || '';dropdown.style.opacity = '';dropdown.style.pointerEvents = '';updateHeaderTopState();});});} else {updateHeaderTopState();}

}

  /* =======================================================================
     5. 플로팅 퀵메뉴 초기화 (전화문의 · 회사소개서 · TOP)
        홈페이지 안에서 신청서를 쓰는 간편신청 기능은 2026-12-07 삭제했습니다.
     ======================================================================= */
  function initCfFloating(root) {
    if (!root) return;

    const floating = root.querySelector('#cfFloating');
    const quickBtn = root.querySelector('#cfQuickBtn');
    const topBtn = root.querySelector('#cfTopBtn');
    if (!floating || !quickBtn || !topBtn) return;

    /* 신청 랜딩페이지(35·36)처럼 <body data-no-floating> 이 있으면 묶음 전체를 숨깁니다 */
    if (document.body && document.body.hasAttribute('data-no-floating')) {
      root.style.display = 'none';
      return;
    }

    /* 휴대폰 하단 상담 바가 본문 끝을 가리지 않도록 표시 */
    document.documentElement.classList.add('nnr-has-mbar');

    quickBtn.addEventListener('click', function(e){
      e.stopPropagation();
      floating.classList.toggle('open');
      quickBtn.classList.remove('is-wow'); void quickBtn.offsetWidth; quickBtn.classList.add('is-wow');
      clearTimeout(quickBtn._wowT); quickBtn._wowT = setTimeout(function(){ quickBtn.classList.remove('is-wow'); }, 1300);
    });

    document.addEventListener('click', function(e){
      if(!floating.contains(e.target)){
        floating.classList.remove('open');
      }
    });

    document.addEventListener('keydown', function(e){
      if(e.key === 'Escape') floating.classList.remove('open');
    });


    /* 스크롤 방향 감지: 아래로 → 오른쪽 숨김 / 위로 → 표시
       (메뉴 헤더의 스크롤 리스너와 별개 변수로 독립 동작) */
    let cfLastScrollY = window.scrollY;
    let cfShowTimer = null;

    window.addEventListener('scroll', function(){
      const currentY = window.scrollY;

      // TOP 버튼 표시 여부
      if(currentY > 220){
        floating.classList.add('show-top');
      }else{
        floating.classList.remove('show-top');
      }

      // 2026-12-10: 위·아래 상관없이 스크롤 중에는 숨기고, 멈추면(0.45초) 다시 보입니다
      if(Math.abs(currentY - cfLastScrollY) > 8){
        if(currentY > 120){
          floating.classList.add('hide-right');
          floating.classList.remove('open');
        }
        cfLastScrollY = currentY;
      }
      clearTimeout(cfShowTimer);
      cfShowTimer = setTimeout(function(){ floating.classList.remove('hide-right'); }, 450);
    }, { passive:true });

    topBtn.addEventListener('click', function(){
      window.scrollTo({
        top:0,
        behavior:'smooth'
      });
    });

  }

  /* =======================================================================
     6. 마운트
     ======================================================================= */
  function mountTpMenu() {
    var mount = document.getElementById('menu_navi');
    if (!mount) return;
    if (mount._tpMenuMounted) return;

    mount._tpMenuMounted = true;

    /* 저장된 메뉴(없으면 기본 메뉴)로 바로 그리고, 최신 메뉴가 다르면 안쪽 항목만 교체 */
    var src = nnrSiteMenu();
    var first = src.cached || src.fallback;
    mount.innerHTML = buildMenuTemplate(first);

    var root = mount.querySelector('#nav-section');
    initTpMenu(root);

    src.fresh.then(function (d) {
      if (!d || !root || typeof root._tpRebuild !== 'function') return;
      if (JSON.stringify(d.groups) === JSON.stringify(first.groups)) return;
      root._tpRebuild(buildMenuParts(d));
    });
  }

  /* 플로팅 섹션은 별도 div 를 body 끝에 자동 생성해서 마운트
     → 페이지에 추가 마크업 없이 이 파일 하나만 넣으면 동작 */
  function mountCfFloating() {
    if (document.getElementById('chanelFloatingSection')) return; // 중복 마운트 방지

    var mount = document.createElement('div');
    mount.id = 'cfFloatingMount';
    document.body.appendChild(mount);
    mount.innerHTML = FLOATING_TEMPLATE;

    var root = mount.querySelector('#chanelFloatingSection');
    initCfFloating(root);
  }

  function mountAll() {
    mountTpMenu();
    mountCfFloating();
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', mountAll);
  } else {
    mountAll();
  }
})();

/* =========================================================================
   2026-12-09: 휴대폰에서 전화 버튼(data-faq-first)을 누르면 바로 걸지 않고
   "자주 묻는 질문" 창을 먼저 띄웁니다. 창 맨 아래 버튼으로 바로 전화할 수 있습니다.
   PC(769px 이상)에서는 원래대로 동작합니다.
   ========================================================================= */
(function () {
  var TEL = 'tel:02-6348-0851';
  var QS = [
    ['price-basic', '가사서비스는 얼마인가요?'],
    ['use-scope', '가사서비스는 어디까지 해 주시나요?'],
    ['book-today', '원하는 날짜에 바로 방문할 수 있나요?'],
    ['use-tools', '청소 도구나 세제는 가져오시나요?'],
    ['price-pay', '결제는 어떻게 하나요?'],
    ['book-change', '예약 날짜를 바꾸거나 취소하려면요?']
  ];
  var sheet = null, lastFocus = null;
  var mq = window.matchMedia ? window.matchMedia('(max-width:768px)') : { matches: false };

  function build() {
    var onFaq = /\/faq\.html$/.test(location.pathname);
    var base = onFaq ? '' : './faq.html';
    var css = '' +
      '.nnr-fs{position:fixed;inset:0;z-index:10050;display:none;font-family:var(--nnr-font);}' +
      '.nnr-fs.is-open{display:block;}' +
      '.nnr-fs__dim{position:absolute;inset:0;background:rgba(0,0,0,.45);}' +
      '.nnr-fs__panel{position:absolute;left:0;right:0;bottom:0;max-height:86vh;overflow:auto;background:#fff;border-radius:10px 10px 0 0;padding:20px 20px calc(16px + env(safe-area-inset-bottom));box-shadow:0 -8px 24px rgba(0,0,0,.18);animation:nnrFsUp .22s ease;}' +
      '@keyframes nnrFsUp{from{transform:translateY(24px);opacity:.4}to{transform:none;opacity:1}}' +
      '.nnr-fs__head{display:flex;align-items:flex-start;justify-content:space-between;gap:12px;}' +
      '.nnr-fs__head b{display:block;font-size:19px;font-weight:800;color:var(--nnr-ink,#111);}' +
      '.nnr-fs__head p{margin:4px 0 0;font-size:14px;color:var(--nnr-muted,#6b7280);}' +
      '.nnr-fs__x{flex:0 0 auto;width:36px;height:36px;border:0;background:none;font-size:26px;line-height:1;color:var(--nnr-muted,#6b7280);cursor:pointer;}' +
      '.nnr-fs__list{margin:14px 0 0;padding:0;list-style:none;border-top:1px solid var(--nnr-line,#e5e7eb);}' +
      '.nnr-fs__list a{display:flex;align-items:center;justify-content:space-between;gap:10px;padding:14px 2px;border-bottom:1px solid var(--nnr-line,#e5e7eb);font-size:16px;font-weight:600;color:var(--nnr-ink,#111);text-decoration:none;}' +
      '.nnr-fs__list a::after{content:"";flex:0 0 auto;width:8px;height:8px;border-right:2px solid #9ca3af;border-top:2px solid #9ca3af;transform:rotate(45deg);}' +
      '.nnr-fs__all{display:block;margin:12px 0 0;padding:13px;text-align:center;font-size:15px;font-weight:700;color:var(--nnr-green-700,#025a00);border:1px solid var(--nnr-green-700,#025a00);border-radius:10px;text-decoration:none;}' +
      '.nnr-fs__call{display:flex;align-items:center;justify-content:center;gap:8px;margin:16px 0 0;height:54px;border-radius:10px;background:var(--nnr-green-700,#025a00);color:#fff;font-size:16px;font-weight:800;text-decoration:none;}' +
      '.nnr-fs__note{margin:8px 0 0;text-align:center;font-size:13px;color:var(--nnr-muted,#6b7280);}' +
      'html.nnr-fs-open,html.nnr-fs-open body{overflow:hidden;}';
    var st = document.createElement('style'); st.textContent = css; document.head.appendChild(st);
    var list = QS.map(function (q) { return '<li><a href="' + base + '#' + q[0] + '">' + q[1] + '</a></li>'; }).join('');
    sheet = document.createElement('div');
    sheet.className = 'nnr-fs';
    sheet.setAttribute('role', 'dialog');
    sheet.setAttribute('aria-modal', 'true');
    sheet.setAttribute('aria-labelledby', 'nnrFsTitle');
    sheet.innerHTML =
      '<div class="nnr-fs__dim" data-fs-close></div>' +
      '<div class="nnr-fs__panel">' +
        '<div class="nnr-fs__head"><div><b id="nnrFsTitle">전화하시기 전에 확인해 보세요</b><p>많이 물어보시는 질문은 바로 답을 볼 수 있어요.</p></div>' +
        '<button type="button" class="nnr-fs__x" data-fs-close aria-label="닫기">&times;</button></div>' +
        '<ul class="nnr-fs__list">' + list + '</ul>' +
        '<a class="nnr-fs__all" href="' + (base || '#') + '">자주 묻는 질문 전체 보기</a>' +
        '<a class="nnr-fs__call" href="' + TEL + '">그래도 궁금하면 전화하기 02-6348-0851</a>' +
        '<p class="nnr-fs__note">통화 중이거나 받지 못한 전화는 확인 후 다시 연락드립니다.</p>' +
      '</div>';
    document.body.appendChild(sheet);
    sheet.addEventListener('click', function (e) {
      if (e.target.closest('[data-fs-close]')) { close(); return; }
      var a = e.target.closest('.nnr-fs__list a, .nnr-fs__all');
      if (a && onFaq) {
        close();
        if (a.classList.contains('nnr-fs__all')) { e.preventDefault(); window.scrollTo({ top: 0, behavior: 'smooth' }); }
      }
    });
    document.addEventListener('keydown', function (e) { if (e.key === 'Escape' && sheet.classList.contains('is-open')) close(); });
  }
  function open() {
    if (!sheet) build();
    lastFocus = document.activeElement;
    sheet.classList.add('is-open');
    document.documentElement.classList.add('nnr-fs-open');
    var f = sheet.querySelector('.nnr-fs__list a'); if (f) f.focus({ preventScroll: true });
  }
  function close() {
    sheet.classList.remove('is-open');
    document.documentElement.classList.remove('nnr-fs-open');
    if (lastFocus && lastFocus.focus) lastFocus.focus({ preventScroll: true });
  }
  document.addEventListener('click', function (e) {
    var a = e.target.closest && e.target.closest('a[data-faq-first]');
    if (!a || !mq.matches) return;
    e.preventDefault();
    open();
  });
})();

/* 2026-12-10: 다국어(한국어·English·中文·Tiếng Việt·日本語) - 상단 메뉴 언어 버튼과 번역은 js/i18n.js */
(function () {
  if (document.querySelector('script[src*="js/i18n.js"]')) return;
  var s = document.createElement('script');
  s.src = './js/i18n.js?v=20261210';
  s.defer = true;
  (document.head || document.documentElement).appendChild(s);
})();
