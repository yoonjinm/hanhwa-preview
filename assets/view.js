/* ==========================================================================
   손님 매물공유장 — 공개 브리핑 페이지 동작 (view.html)
   · 서버(공유 API)가 내려준 `공유장_공개` 스냅샷만 그립니다.
     손님 성함·연락처·집주인·내부 메모는 이 파일에 들어오지도 않습니다.
   · 사진 여러 장: 카드 안 슬라이드 + 썸네일 + 클릭 확대(라이트박스)
   ========================================================================== */
(function () {
  'use strict';

  var params = new URLSearchParams(location.search);
  var CODE = String(params.get('c') || params.get('code') || '').trim().toUpperCase();
  var IS_PREVIEW = params.get('p') === '1' || params.get('preview') === '1';
  var PREVIEW_KEY = 'share.preview';

  var API_META = document.querySelector('meta[name="share-api"]');
  var API_BASE = API_META ? String(API_META.content || '').trim().replace(/\/+$/, '') : '';

  var PHONE = '031-378-7171';
  var TEL = 'tel:0313787171';
  var KAKAO = 'https://open.kakao.com/o/sZyjerOf';
  var HOME = 'https://hanhwamyeongseong.com/';
  var DEFAULT_TITLE = '한화명성과 함께 보신 실매물';
  var OFFICE = '동탄역한화명성부동산공인중개사사무소';

  /* ── 작은 도구 ─────────────────────────────────────────────── */
  function el(tag, opt, kids) {
    var node = document.createElement(tag);
    opt = opt || {};
    if (opt.cls) node.className = opt.cls;
    if (opt.text != null) node.textContent = String(opt.text);
    if (opt.attrs) {
      Object.keys(opt.attrs).forEach(function (k) {
        if (opt.attrs[k] != null && opt.attrs[k] !== '') node.setAttribute(k, opt.attrs[k]);
      });
    }
    if (opt.on) Object.keys(opt.on).forEach(function (ev) { node.addEventListener(ev, opt.on[ev]); });
    (kids || []).forEach(function (kid) { if (kid) node.appendChild(kid); });
    return node;
  }

  function svg(path, extra) {
    var s = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
    s.setAttribute('viewBox', '0 0 24 24');
    s.setAttribute('fill', 'none');
    if (extra) Object.keys(extra).forEach(function (k) { s.setAttribute(k, extra[k]); });
    var p = document.createElementNS('http://www.w3.org/2000/svg', 'path');
    p.setAttribute('d', path);
    p.setAttribute('stroke', 'currentColor');
    p.setAttribute('stroke-width', '1.8');
    p.setAttribute('stroke-linecap', 'round');
    p.setAttribute('stroke-linejoin', 'round');
    s.appendChild(p);
    s.setAttribute('aria-hidden', 'true');
    return s;
  }

  var ICON = {
    left: 'M15 5l-7 7 7 7',
    right: 'M9 5l7 7-7 7',
    close: 'M6 6l12 12M18 6L6 18',
    phone: 'M6.5 3.5h3l1.5 4-2 1.5a11 11 0 0 0 6 6l1.5-2 4 1.5v3a2 2 0 0 1-2.2 2A16.5 16.5 0 0 1 4.5 5.7a2 2 0 0 1 2-2.2Z',
    chat: 'M21 12a8 8 0 0 1-8 8H4l2.2-2.6A8 8 0 1 1 21 12Z',
    lock: 'M7 11V8a5 5 0 0 1 10 0v3M5 11h14v9H5v-9Z',
    clock: 'M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18ZM12 7v5l3.5 2'
  };

  /* ── 만료일 표기 ────────────────────────────────────────────
     서버가 내려준 expiresAtLabel 을 그대로 쓰지 않고 한 번 검사합니다.
       · 정상    : '2026. 12. 24. (목)'  → 그대로 사용
       · 비정상  : '2026. M. d. (E)' 같은 포맷 문자열, 'Thu' 같은 영어 요일,
                   빈 값 → expiresAt(ISO)에서 한국 시간 기준으로 다시 만듭니다.
       · 둘 다 못 읽으면 날짜 없이 안내 문구만 보여 줍니다. */
  var KST = 'Asia/Seoul';
  var WEEK_KO = { Sun: '일', Mon: '월', Tue: '화', Wed: '수', Thu: '목', Fri: '금', Sat: '토' };
  var LABEL_OK = /^\d{4}\.\s*\d{1,2}\.\s*\d{1,2}\.\s*\([일월화수목금토]\)$/;

  function kstDateLabel(iso) {
    var d = new Date(iso);
    if (isNaN(d.getTime()) || typeof Intl === 'undefined') return '';
    var p = {};
    new Intl.DateTimeFormat('en-US', {
      timeZone: KST, year: 'numeric', month: 'numeric', day: 'numeric', weekday: 'short'
    }).formatToParts(d).forEach(function (x) { p[x.type] = x.value; });
    var wd = WEEK_KO[p.weekday];
    if (!p.year || !p.month || !p.day || !wd) return '';
    return p.year + '. ' + Number(p.month) + '. ' + Number(p.day) + '. (' + wd + ')';
  }

  function expiresLabel(share) {
    var raw = String((share && share.expiresAtLabel) || '').trim();
    if (LABEL_OK.test(raw)) return raw;
    return kstDateLabel(share && share.expiresAt);
  }

  /* 작성일도 같은 검사를 거칩니다 — 옛 스냅샷의 깨진 라벨을 화면에 그대로 쓰지 않습니다. */
  function createdLabel(share) {
    var raw = String((share && share.dateLabel) || '').trim();
    if (LABEL_OK.test(raw)) return raw;
    return kstDateLabel(share && share.createdAt);
  }

  /* CTA 아래 작은 안내 — 만료일 + 개별 제공 안내(대표님 지정 문구) */
  function expireNoteEl(share) {
    var label = expiresLabel(share);
    var text = (label ? '이 링크는 ' + label + '까지 열립니다 · ' : '') +
      '고객님께 개별 제공하는 링크입니다. 다른 사람에게 전달하지 않도록 부탁드립니다.';
    return el('p', { cls: 'expire-note' }, [svg(ICON.clock), el('span', { text: text })]);
  }

  /* ── 데이터 ───────────────────────────────────────────────── */
  /* 캐시 방지 — 같은 링크를 다시 열어도 브라우저·중간 캐시의 옛 응답을 쓰지 않습니다.
     (수정·폐기가 손님 링크에 바로 반영되도록 매 요청마다 _ts 를 붙입니다) */
  function apiUrl(code) {
    var url = API_BASE
      ? API_BASE + '?action=shareGet&code=' + encodeURIComponent(code) + (IS_PREVIEW ? '&p=1' : '')
      : '/api/share/' + encodeURIComponent(code) + (IS_PREVIEW ? '?p=1' : '');
    return url + (url.indexOf('?') >= 0 ? '&' : '?') + '_ts=' + Date.now();
  }

  function jsonp(url, ms) {
    return new Promise(function (resolve, reject) {
      var cb = '__shareCb' + Math.random().toString(36).slice(2);
      var script = document.createElement('script');
      var timer = setTimeout(function () { cleanup(); reject(new Error('timeout')); }, ms || 12000);
      function cleanup() {
        clearTimeout(timer);
        try { delete window[cb]; } catch (e) { window[cb] = undefined; }
        if (script.parentNode) script.parentNode.removeChild(script);
      }
      window[cb] = function (data) { cleanup(); resolve(data); };
      script.onerror = function () { cleanup(); reject(new Error('network')); };
      script.src = url + (url.indexOf('?') >= 0 ? '&' : '?') + 'callback=' + cb;
      document.head.appendChild(script);
    });
  }

  function loadShare(code) {
    if (API_BASE) {
      return jsonp(apiUrl(code)).then(function (body) {
        if (!body || body.ok === false || !body.share) {
          var kind = body && body.error;
          throw stateError(kind === 'revoked' ? 'revoked' : kind === 'expired' ? 'expired' : kind === 'notfound' ? 'notfound' : 'error');
        }
        return body.share;
      });
    }
    return fetch(apiUrl(code), { credentials: 'omit', referrerPolicy: 'no-referrer', cache: 'no-store' })
      .then(function (res) {
        return res.json().catch(function () { return {}; }).then(function (body) {
          return { ok: res.ok && body.ok !== false, status: res.status, body: body };
        });
      })
      .then(function (r) {
        if (r.status === 404) { throw stateError('notfound'); }
        if (r.status === 410) { throw stateError(r.body && r.body.error === 'revoked' ? 'revoked' : 'expired'); }
        if (!r.ok || !r.body || !r.body.share) { throw stateError('error'); }
        return r.body.share;
      });
  }

  function stateError(kind) {
    var e = new Error(kind);
    e.kind = kind;
    return e;
  }

  /* ── 화면 ─────────────────────────────────────────────────── */
  function boot() {
    // 공개 API 주소(meta share-api)가 아직 비어 있으면, 링크가 살아 있어도 열 수 없습니다.
    // (배포 직후 상태 — 손님께 링크를 보내기 전에 주소를 채워 넣습니다.)
    if (!API_BASE && /^https?:$/.test(location.protocol) && !/^(localhost|127\.0\.0\.1)$/.test(location.hostname)) {
      showState('setup');
      return;
    }
    // 직원 화면의 ‘저장 전 미리보기’ — 서버가 만든 공개 스냅샷을 sessionStorage로만 받습니다.
    if (params.get('preview') === '1') {
      try {
        var raw = sessionStorage.getItem(PREVIEW_KEY);
        if (raw) { render(JSON.parse(raw)); return; }
      } catch (e) { /* 아래 일반 로드로 */ }
    }
    if (!CODE) { showState('link'); return; }
    loadShare(CODE).then(render).catch(function (err) {
      showState((err && err.kind) || 'error');
    });
  }

  function showState(kind) {
    var app = document.getElementById('app');
    app.removeAttribute('aria-busy');
    app.textContent = '';

    var conf = {
      link: {
        mark: '—',
        title: '공유장 주소를 확인해 주세요',
        body: '링크가 일부만 복사되었거나 주소가 빠졌습니다. 상담 때 받으신 링크를 다시 열어 주세요.'
      },
      notfound: {
        mark: '—',
        title: '이 링크는 더 이상 열리지 않습니다',
        body: '주소가 바뀌었거나 새로 정리된 매물공유장이 있습니다. 담당 대표에게 최신 링크를 요청해 주세요.'
      },
      expired: {
        mark: '—',
        title: '공유 기간이 끝났습니다',
        body: '손님께 보내드린 링크는 정해진 기간 동안만 열립니다. 새 매물공유장을 만들어 다시 보내드리겠습니다.'
      },
      revoked: {
        mark: '—',
        title: '정리된 링크입니다',
        body: '이 매물공유장은 담당 대표가 정리(폐기)했습니다. 최신 링크를 요청해 주세요.'
      },
      setup: {
        mark: '—',
        title: '매물공유장 연결 준비 중입니다',
        body: '지금은 링크를 여는 준비가 끝나지 않았습니다. 담당 대표(031-378-7171)에게 문의해 주세요.'
      },
      error: {
        mark: '—',
        title: '잠시 후 다시 열어 주세요',
        body: '매물 정보를 불러오지 못했습니다. 잠시 뒤 같은 링크로 다시 열거나 아래 번호로 연락 주세요.'
      }
    }[kind] || {};

    app.appendChild(el('header', { cls: 'hero' }, [
      el('div', { cls: 'shell' }, [
        el('div', { cls: 'hero-top' }, [
          el('div', { cls: 'office' }, [el('span', { cls: 'dot', attrs: { 'aria-hidden': 'true' } }), el('b', { text: OFFICE })]),
          el('span', { cls: 'private-badge' }, [svg(ICON.lock), document.createTextNode('비공개 · 검색 비노출')])
        ]),
        el('p', { cls: 'eyebrow', text: '고객님 전용 매물공유장' }),
        el('h1', { text: DEFAULT_TITLE })
      ])
    ]));

    var main = el('main', { attrs: { id: 'main' } }, [
      el('div', { cls: 'shell' }, [
        el('div', { cls: 'state' }, [
          el('div', { cls: 'mark', text: conf.mark || '—', attrs: { 'aria-hidden': 'true' } }),
          el('h2', { text: conf.title }),
          el('p', { text: conf.body }),
          el('a', { cls: 'btn btn--gold', text: '전화로 문의하기', attrs: { href: TEL } }),
          el('div', {}, [el('a', { cls: 'tel', text: PHONE, attrs: { href: TEL } })])
        ])
      ])
    ]);
    app.appendChild(main);
  }

  function render(share) {
    if (share && (share.layout === 'guide' || Array.isArray(share.chips) || Array.isArray(share.sections))) {
      renderGuide(share);
      return;
    }
    if (share && (share.layout === 'proposal' || Number(share.v) >= 2 || Array.isArray(share.blocks))) {
      renderProposal(share);
      return;
    }
    var app = document.getElementById('app');
    app.removeAttribute('aria-busy');
    app.textContent = '';

    var title = share.title || DEFAULT_TITLE;
    document.title = title + ' | 동탄역 한화명성부동산';

    app.appendChild(heroEl(share, title));

    var listings = Array.isArray(share.listings) ? share.listings : [];
    var main = el('main', { attrs: { id: 'main' } });
    var shell = el('div', { cls: 'shell' });

    if (!listings.length) {
      shell.appendChild(el('div', { cls: 'state state--inline' }, [
        el('h2', { text: '정리 중입니다' }),
        el('p', { text: '아직 담긴 매물이 없습니다. 잠시 뒤 다시 열어 주세요.' })
      ]));
    } else {
      var list = el('div', { cls: 'list' });
      listings.forEach(function (item) {
        list.appendChild(cardEl(item));
      });
      shell.appendChild(list);

      if (share.notice) {
        shell.appendChild(el('div', { cls: 'notice', attrs: { role: 'note' } }, [
          el('span', { cls: 'mark', text: '※', attrs: { 'aria-hidden': 'true' } }),
          el('span', { text: share.notice })
        ]));
      }

      shell.appendChild(el('div', { cls: 'cta cta--top' }, [
        el('a', { cls: 'btn btn--gold', attrs: { href: KAKAO, target: '_blank', rel: 'noopener noreferrer' } }, [
          svg(ICON.chat), document.createTextNode('1:1 카톡 문의')
        ]),
        el('a', { cls: 'btn btn--line', attrs: { href: TEL } }, [
          svg(ICON.phone), document.createTextNode('전화 예약 ' + PHONE)
        ])
      ]));

      shell.appendChild(expireNoteEl(share));
    }

    shell.appendChild(homeLinkEl());

    main.appendChild(shell);
    app.appendChild(main);

    if (listings.length) {
      app.appendChild(el('div', { cls: 'mobile-cta' }, [
        el('a', { cls: 'btn btn--line', attrs: { href: TEL } }, [svg(ICON.phone), document.createTextNode('전화')]),
        el('a', { cls: 'btn btn--gold', attrs: { href: KAKAO, target: '_blank', rel: 'noopener noreferrer' } }, [svg(ICON.chat), document.createTextNode('1:1 카톡 문의')])
      ]));
    }
  }

  function heroEl(share, title) {
    var head;
    if (title === DEFAULT_TITLE) {
      head = el('h1', {}, [
        document.createTextNode('한화명성과 함께 보신 '),
        el('span', { cls: 'accent', text: '실매물' })
      ]);
    } else {
      head = el('h1', { text: title });
    }

    var meta = el('div', { cls: 'hero-meta' });
    var dl = createdLabel(share);
    if (dl) meta.appendChild(el('span', { text: dl }));
    if (typeof share.count === 'number' && share.count > 0) {
      var c = el('span', { cls: 'count' });
      c.appendChild(document.createTextNode((share.countUnit || '매물') + ' '));
      c.appendChild(el('b', { text: String(share.count) }));
      c.appendChild(document.createTextNode('건'));
      meta.appendChild(c);
    }
    if (share.agentLabel) meta.appendChild(el('span', { text: share.agentLabel }));

    var kids = [
      el('div', { cls: 'hero-top' }, [
        el('div', { cls: 'office' }, [el('span', { cls: 'dot', attrs: { 'aria-hidden': 'true' } }), el('b', { text: OFFICE })]),
        el('span', { cls: 'private-badge' }, [svg(ICON.lock), document.createTextNode('비공개 · 검색 비노출')])
      ]),
      el('p', { cls: 'eyebrow', text: share.eyebrow || '고객님 전용 매물공유장' }),
      head,
      meta
    ];
    if (share.intro) {
      kids.push(el('p', { cls: 'hero-note' }, [el('b', { text: share.intro })]));
    }
    return el('header', { cls: 'hero' }, [el('div', { cls: 'shell' }, kids)]);
  }

  /* ══════════════════════════════════════════════════════════
     매물제안서(v2) — 블로그형 손님 화면
     · share.layout === 'proposal' 일 때만 이 경로로 들어옵니다.
     · v1(매물공유장) JSON 은 위의 기존 render() 가 그대로 그립니다(하위 호환).
     ══════════════════════════════════════════════════════════ */

  function pzLines(text) {
    return String(text || '').split(/\n+/).map(function (s) { return s.trim(); }).filter(Boolean);
  }

  function pzPara(text, cls) {
    var lines = pzLines(text);
    if (!lines.length) return null;
    var box = el('div', { cls: cls || 'pz-para' });
    lines.forEach(function (ln) { box.appendChild(el('p', { text: ln })); });
    return box;
  }

  function pzHero(share, title) {
    var meta = el('div', { cls: 'hero-meta' });
    var dl = createdLabel(share);
    if (dl) meta.appendChild(el('span', { text: dl }));
    if (typeof share.count === 'number') {
      var c = el('span', { cls: 'count' });
      c.appendChild(document.createTextNode((share.countUnit || '집') + ' '));
      c.appendChild(el('b', { text: String(share.count) }));
      c.appendChild(document.createTextNode('곳'));
      meta.appendChild(c);
    }
    if (share.agentLabel) meta.appendChild(el('span', { text: share.agentLabel }));

    var kids = [
      el('div', { cls: 'hero-top' }, [
        el('div', { cls: 'office' }, [el('span', { cls: 'dot', attrs: { 'aria-hidden': 'true' } }), el('b', { text: OFFICE })]),
        el('span', { cls: 'private-badge' }, [svg(ICON.lock), document.createTextNode('비공개 · 검색 비노출')])
      ]),
      el('p', { cls: 'pz-pill', text: share.eyebrow || '고객님 전용 매물제안서' }),
      el('h1', { text: title }),
      meta
    ];
    var greet = pzPara(share.greeting, 'hero-note pz-greet');
    if (greet) kids.push(greet);
    else if (share.intro) kids.push(el('p', { cls: 'hero-note' }, [el('b', { text: share.intro })]));
    return el('header', { cls: 'hero hero--pz' }, [el('div', { cls: 'shell' }, kids)]);
  }

  /* 거래 상태 배지 — 정상(진행중)은 표시하지 않습니다 */
  function stateClass(state) {
    if (state === '가격 변경') return 'price';
    if (state === '계약 완료') return 'done';
    if (state === '거래 불가') return 'off';
    return '';
  }

  /* 요약에 보일 핵심 가격 한 줄 (매매가 / 보증금·월세) */
  function priceAtGlance(item) {
    var p = item.price || {};
    if (!p.value && !p.note) return '';
    if (p.label === '보증금') return '보증금 ' + (p.value || '') + (p.note ? ' · ' + p.note : '');
    return (p.label ? p.label + ' ' : '') + (p.value || '') + (p.unit || '');
  }

  function scrollToId(id) {
    var t = document.getElementById(id);
    if (!t) return;
    try { t.scrollIntoView({ behavior: 'smooth', block: 'start' }); }
    catch (e) { t.scrollIntoView(); }
  }

  /* 상단 요약·목차 — 매물 이름과 핵심 가격을 한눈에, 누르면 그 카드로 이동 */
  function pzToc(share, listings, hasCompare) {
    var box = el('nav', { cls: 'pz-toc', attrs: { 'aria-label': '오늘 함께 본 집' } });
    var head = el('div', { cls: 'pz-toc-head' }, [
      el('span', { cls: 'pz-toc-lab', text: '오늘 함께 본 집' }),
      el('span', { cls: 'pz-toc-count', text: listings.length + '곳' })
    ]);
    if (share.compose) head.appendChild(el('span', { cls: 'pz-toc-mode', text: share.compose }));
    box.appendChild(head);

    var row = el('div', { cls: 'pz-toc-row' });
    listings.forEach(function (l, i) {
      var anchor = 'prop-' + (l.id || i);
      var a = el('a', {
        cls: 'pz-toc-item' + (i === 0 ? ' is-pick' : ''),
        attrs: { href: '#' + anchor },
        on: { click: function (e) { e.preventDefault(); scrollToId(anchor); } }
      });
      var body = el('span', { cls: 'pz-toc-body' });
      var nameRow = el('span', { cls: 'pz-toc-name' });
      nameRow.appendChild(el('span', { cls: 't', text: l.title || '매물' }));
      if (i === 0) nameRow.appendChild(el('span', { cls: 'star', text: '⭐ 대표 추천' }));
      if (l.state) nameRow.appendChild(el('span', { cls: 'st st--' + stateClass(l.state), text: l.state }));
      body.appendChild(nameRow);
      var pt = priceAtGlance(l);
      if (pt) body.appendChild(el('span', { cls: 'p', text: pt }));
      a.appendChild(el('span', { cls: 'n', text: String(i + 1) }));
      a.appendChild(body);
      row.appendChild(a);
    });
    box.appendChild(row);

    if (hasCompare) {
      box.appendChild(el('button', {
        cls: 'pz-toc-cmp',
        text: '📊 매물 비교표 바로가기',
        attrs: { type: 'button' },
        on: { click: function () { scrollToId('pz-compare'); } }
      }));
    }
    return box;
  }

  function pzListing(item, n, total, expanded) {
    var st = stateClass(item.state);
    var card = el('article', {
      cls: 'pz-card' + (st ? ' pz-card--' + st : ''),
      attrs: { id: 'prop-' + (item.id || n) }
    });

    var top = el('div', { cls: 'pz-card-top' }, [
      el('span', { cls: 'pz-num', text: '매물 ' + n })
    ]);
    if (st) top.appendChild(el('span', { cls: 'pz-state pz-state--' + st, text: item.state }));
    if (n === 1) top.appendChild(el('span', { cls: 'pz-pick', text: '⭐ 대표 추천' }));
    if (item.sub) top.appendChild(el('span', { cls: 'pz-top-sub', text: item.sub }));
    if (total > 1) top.appendChild(el('span', { cls: 'pz-top-total', text: total + '곳 중 ' + n }));
    card.appendChild(top);

    if (item.state && item.stateNote) {
      card.appendChild(el('p', { cls: 'pz-state-note pz-state-note--' + st, text: item.stateNote }));
    }

    var head = el('div', { cls: 'pz-card-head' }, [el('h2', { cls: 'pz-title', text: item.title || '매물' })]);
    var pt = priceAtGlance(item);
    if (pt) head.appendChild(el('p', { cls: 'pz-card-price', text: pt }));
    card.appendChild(head);

    card.appendChild(galleryEl(item));

    var open = expanded !== false;
    card.classList.toggle('is-open', open);

    if (total > 1) {
      var label = el('span', { text: open ? '상세 내용 접기' : '상세 내용 펼치기' });
      var chev = el('span', { cls: 'chev', text: open ? '▲' : '▼', attrs: { 'aria-hidden': 'true' } });
      var btn = el('button', {
        cls: 'pz-toggle',
        attrs: { type: 'button', 'aria-expanded': open ? 'true' : 'false' },
        on: {
          click: function () {
            open = !open;
            card.classList.toggle('is-open', open);
            btn.setAttribute('aria-expanded', open ? 'true' : 'false');
            label.textContent = open ? '상세 내용 접기' : '상세 내용 펼치기';
            chev.textContent = open ? '▲' : '▼';
          }
        }
      });
      btn.appendChild(label);
      btn.appendChild(chev);
      card.appendChild(btn);
    }

    var detail = el('div', { cls: 'pz-detail' });

    var tags = el('div', { cls: 'pz-tags' }, []);
    [item.deal, item.typeLine, item.cat].forEach(function (t) {
      if (t) tags.appendChild(el('span', { cls: 'pz-chip', text: t }));
    });
    if (n === 1) tags.appendChild(el('span', { cls: 'pz-chip pz-chip--gold', text: '먼저 추천' }));
    detail.appendChild(tags);

    if (item.unit && item.unit.display) {
      var unit = el('p', { cls: 'pz-unit' }, [
        el('span', { cls: 'ic', text: '⟡', attrs: { 'aria-hidden': 'true' } }),
        el('span', { text: item.unit.display })
      ]);
      if (item.unit.open === false) unit.appendChild(el('span', { cls: 'pz-mask', text: '동·호수 비공개' }));
      detail.appendChild(unit);
    }

    if (item.line) detail.appendChild(el('p', { cls: 'pz-line', text: item.line }));

    if (item.highlight) {
      detail.appendChild(el('div', { cls: 'pz-highlight' }, [
        el('span', { cls: 'ic', text: '💡', attrs: { 'aria-hidden': 'true' } }),
        el('div', { cls: 'tx' }, [el('b', { text: '이 집에서 먼저 보실 점' }), el('p', { text: item.highlight })])
      ]));
    }

    var desc = pzPara(item.desc, 'pz-desc');
    if (desc) detail.appendChild(desc);

    if ((item.pros && item.pros.length) || (item.cautions && item.cautions.length)) {
      var grid = el('div', { cls: 'pz-pros' });
      if (item.pros && item.pros.length) {
        var good = el('div', { cls: 'pz-pros-col' }, [el('h3', { text: '좋았던 점' })]);
        var ul = el('ul', {});
        item.pros.forEach(function (t) { ul.appendChild(el('li', { text: t })); });
        good.appendChild(ul);
        grid.appendChild(good);
      }
      if (item.cautions && item.cautions.length) {
        var warn = el('div', { cls: 'pz-pros-col pz-pros-col--warn' }, [el('h3', { text: '미리 말씀드릴 점' })]);
        var ul2 = el('ul', {});
        item.cautions.forEach(function (t) { ul2.appendChild(el('li', { text: t })); });
        warn.appendChild(ul2);
        grid.appendChild(warn);
      }
      detail.appendChild(grid);
    }

    if (item.specs && item.specs.length) {
      var spec = el('div', { cls: 'pz-spec' }, [el('h3', { text: '집 정보' })]);
      var dl = el('dl', {});
      item.specs.forEach(function (s) {
        dl.appendChild(el('div', {}, [el('dt', { text: s.k }), el('dd', { text: s.v })]));
      });
      spec.appendChild(dl);
      detail.appendChild(spec);
    }

    if (item.agentNote) {
      detail.appendChild(el('blockquote', { cls: 'pz-agent' }, [
        el('b', { text: '중개사 추천 의견' }),
        el('p', { text: item.agentNote }),
        el('cite', { text: '동탄역 한화명성부동산 · 엄윤진 대표' })
      ]));
    }

    if (item.video) {
      detail.appendChild(el('a', {
        cls: 'pz-inline-link', text: '🎬 영상으로 보기',
        attrs: { href: item.video, target: '_blank', rel: 'noopener noreferrer' }
      }));
    }
    if (item.floorplan) {
      detail.appendChild(el('img', { cls: 'pz-floorplan', attrs: { src: item.floorplan, alt: '평면도', loading: 'lazy' } }));
    }

    if (item.map && (item.map.label || item.map.url)) {
      var mapUrl = item.map.url || ('https://map.kakao.com/link/search/' + encodeURIComponent(item.map.label || item.title || ''));
      var mapBox = el('div', { cls: 'pz-map' }, [
        el('div', { cls: 'pz-map-canvas', attrs: { 'aria-hidden': 'true' } }, [
          el('span', { cls: 'pin', text: '📍' }),
          el('span', { cls: 'grid', attrs: { 'aria-hidden': 'true' } })
        ]),
        el('div', { cls: 'pz-map-foot' }, [
          el('span', { cls: 'lab', text: item.map.label || item.title || '위치' }),
          el('a', { cls: 'pz-map-link', text: '카카오맵으로 열기', attrs: { href: mapUrl, target: '_blank', rel: 'noopener noreferrer' } })
        ])
      ]);
      detail.appendChild(mapBox);
    }

    card.appendChild(detail);
    return card;
  }

  /* ── 본문 블록 ─────────────────────────────────────────── */
  function pzBlock(b) {
    var type = String(b.type || '');
    if (type === 'text') {
      var sec = el('section', { cls: 'pz-sec' + (b.bold ? ' is-bold' : '') + (b.size === 'big' ? ' is-big' : '') + (b.size === 'small' ? ' is-small' : '') + (b.color ? ' c-' + b.color : '') + (b.align ? ' a-' + b.align : '') });
      if (b.title) sec.appendChild(el('h2', { cls: 'pz-sec-title', text: b.title }));
      var body = pzPara(b.text);
      if (body) sec.appendChild(body);
      return sec;
    }
    if (type === 'highlight') {
      return el('section', { cls: 'pz-quote' }, [
        (b.title ? el('span', { cls: 'lab', text: b.title }) : null),
        el('p', { text: b.text || '' })
      ]);
    }
    if (type === 'table') {
      var wrap = el('div', { cls: 'pz-table-wrap' });
      var table = el('table', { cls: 'pz-table' });
      if (b.head && b.head.length) {
        var thead = el('thead', {});
        var tr = el('tr', {});
        b.head.forEach(function (c) { tr.appendChild(el('th', { text: c })); });
        thead.appendChild(tr);
        table.appendChild(thead);
      }
      var tbody = el('tbody', {});
      (b.rows || []).forEach(function (r) {
        var row = el('tr', {});
        (r || []).forEach(function (c) { row.appendChild(el('td', { text: c })); });
        tbody.appendChild(row);
      });
      table.appendChild(tbody);
      wrap.appendChild(table);
      if (b.title) return el('section', { cls: 'pz-sec' }, [el('h2', { cls: 'pz-sec-title', text: b.title }), wrap]);
      return wrap;
    }
    if (type === 'checklist') {
      var cl = el('section', { cls: 'pz-check' });
      if (b.title) cl.appendChild(el('h2', { cls: 'pz-sec-title', text: b.title }));
      var ul = el('ul', {});
      (b.items || []).forEach(function (x) {
        ul.appendChild(el('li', {}, [el('span', { cls: 'box', attrs: { 'aria-hidden': 'true' } }), el('span', { text: x.text || '' })]));
      });
      cl.appendChild(ul);
      return cl;
    }
    if (type === 'divider') return el('hr', { cls: 'pz-hr' });
    if (type === 'photos') {
      var sec2 = el('section', { cls: 'pz-sec' });
      if (b.title) sec2.appendChild(el('h2', { cls: 'pz-sec-title', text: b.title }));
      sec2.appendChild(galleryEl({ title: b.title || '사진', photos: b.photos || [] }));
      return sec2;
    }
    if (type === 'video') {
      return el('section', { cls: 'pz-sec' }, [
        (b.title ? el('h2', { cls: 'pz-sec-title', text: b.title }) : null),
        el('a', { cls: 'pz-linkbox', attrs: { href: b.url, target: '_blank', rel: 'noopener noreferrer' } }, [
          el('span', { cls: 'ic', text: '▶', attrs: { 'aria-hidden': 'true' } }),
          el('span', { text: b.label || '영상으로 보기' })
        ])
      ]);
    }
    if (type === 'floorplan') {
      var sec3 = el('section', { cls: 'pz-sec' });
      sec3.appendChild(el('h2', { cls: 'pz-sec-title', text: b.title || '평면도' }));
      if (b.photos && b.photos.length) sec3.appendChild(galleryEl({ title: b.title || '평면도', photos: b.photos }));
      if (b.url) sec3.appendChild(el('a', { cls: 'pz-linkbox', attrs: { href: b.url, target: '_blank', rel: 'noopener noreferrer' } }, [
        el('span', { cls: 'ic', text: '📐', attrs: { 'aria-hidden': 'true' } }),
        el('span', { text: '평면도 크게 보기' })
      ]));
      return sec3;
    }
    if (type === 'map') {
      var mUrl = b.url || ('https://map.kakao.com/link/search/' + encodeURIComponent(b.label || b.title || ''));
      return el('section', { cls: 'pz-sec' }, [
        el('h2', { cls: 'pz-sec-title', text: b.title || '위치' }),
        el('div', { cls: 'pz-map' }, [
          el('div', { cls: 'pz-map-canvas', attrs: { 'aria-hidden': 'true' } }, [el('span', { cls: 'pin', text: '📍' }), el('span', { cls: 'grid' })]),
          el('div', { cls: 'pz-map-foot' }, [
            el('span', { cls: 'lab', text: b.label || '' }),
            el('a', { cls: 'pz-map-link', text: '카카오맵으로 열기', attrs: { href: mUrl, target: '_blank', rel: 'noopener noreferrer' } })
          ])
        ])
      ]);
    }
    return null;
  }

  /* ── 비교표 ─────────────────────────────────────────────── */
  function pzCompare(cmp) {
    var sec = el('section', { cls: 'pz-compare', attrs: { id: 'pz-compare' } });
    sec.appendChild(el('div', { cls: 'pz-sec-head' }, [
      el('h2', { text: cmp.title || '두 집 한눈에 비교' }),
      el('span', { text: '가격 · 조건 비교' })
    ]));
    var wrap = el('div', { cls: 'pz-table-wrap' });
    var table = el('table', { cls: 'pz-table pz-table--compare' });
    var thead = el('thead', {});
    var tr = el('tr', {}, [el('th', { attrs: { scope: 'col' }, text: '' })]);
    (cmp.cols || []).forEach(function (c) { tr.appendChild(el('th', { attrs: { scope: 'col' }, text: c })); });
    thead.appendChild(tr);
    table.appendChild(thead);
    var tbody = el('tbody', {});
    (cmp.rows || []).forEach(function (r) {
      var vals = r.values || [];
      var uniq = {};
      vals.forEach(function (v) { uniq[String(v || '')] = true; });
      var row = el('tr', { cls: Object.keys(uniq).length > 1 ? 'is-diff' : '' });
      row.appendChild(el('th', { attrs: { scope: 'row' }, text: r.label || '' }));
      vals.forEach(function (v) { row.appendChild(el('td', { text: v || '—' })); });
      tbody.appendChild(row);
    });
    table.appendChild(tbody);
    wrap.appendChild(table);
    sec.appendChild(wrap);
    sec.appendChild(el('p', { cls: 'pz-compare-note', text: '두 집에서 달라지는 부분만 바탕을 넣었습니다. 표는 옆으로 넘겨 볼 수 있습니다.' }));
    return sec;
  }

  /* ── 계약 전 안내(아코디언) ─────────────────────────────── */
  function pzNotices(notices, title) {
    var sec = el('section', { cls: 'pz-notice' });
    sec.appendChild(el('div', { cls: 'pz-sec-head' }, [
      el('h2', { text: title || '계약 전에 챙기실 것' }),
      el('span', { text: '보관함에서 고른 안내' })
    ]));
    notices.forEach(function (g, i) {
      var d = el('details', { cls: 'pz-acc', attrs: i === 0 ? { open: 'open' } : {} }, [
        el('summary', {}, [
          el('span', { cls: 'cat', text: g.cat }),
          el('span', { cls: 'n', text: String((g.items || []).length) })
        ])
      ]);
      var ul = el('ul', {});
      (g.items || []).forEach(function (x) {
        var li = el('li', {}, [el('span', { cls: 'dot', attrs: { 'aria-hidden': 'true' } })]);
        li.appendChild(el('span', { text: x.text }));
        if (x.link) {
          li.appendChild(el('a', {
            cls: 'pz-inline-link', text: x.linkLabel || '자세히 보기',
            attrs: { href: x.link, target: '_blank', rel: 'noopener noreferrer' }
          }));
        }
        ul.appendChild(li);
      });
      d.appendChild(ul);
      sec.appendChild(d);
    });
    return sec;
  }

  function pzCta(share) {
    var box = el('section', { cls: 'pz-final' }, [
      el('p', { cls: 'eyebrow', text: '다음 결과 확인' }),
      el('h2', { text: '두 집 중 어디가 더 마음에 드셨는지 알려 주세요' }),
      el('p', { cls: 'pz-final-note', text: '더 맞는 매물이 나오면 같은 방식으로 정리해 보내드립니다.' }),
      el('div', { cls: 'pz-final-btns' }, [
        el('a', { cls: 'btn btn--gold', attrs: { href: share.kakao || KAKAO, target: '_blank', rel: 'noopener noreferrer' } }, [svg(ICON.chat), document.createTextNode('1:1 카카오 상담')]),
        el('a', { cls: 'btn btn--line', attrs: { href: TEL } }, [svg(ICON.phone), document.createTextNode('전화 ' + PHONE)])
      ])
    ]);
    return box;
  }

  /* ── 맨 아래 공식 홈페이지 링크 ───────────────────────────
     · 제안서 코드(?c=)·개인정보가 붙지 않도록 주소는 고정값만 씁니다.
     · target=_blank + rel=noopener noreferrer, view.html meta referrer=no-referrer 로
       Referer·window.opener 로도 식별코드가 넘어가지 않습니다. */
  function homeLinkEl() {
    return el('p', { cls: 'pz-home' }, [
      el('a', {
        text: '한화명성부동산 공식 홈페이지 둘러보기',
        attrs: { href: HOME, target: '_blank', rel: 'noopener noreferrer' }
      })
    ]);
  }

  /* ── 고객 안내문 (v3) ────────────────────────────────────── */
  function renderGuide(share) {
    var app = document.getElementById('app');
    app.removeAttribute('aria-busy');
    app.textContent = '';

    var title = share.title || '상담 및 매물 안내';
    document.title = title + ' | 동탄역 한화명성부동산';

    var meta = el('div', { cls: 'hero-meta' });
    var dl = createdLabel(share);
    if (dl) meta.appendChild(el('span', { text: dl }));
    if (typeof share.count === 'number') {
      meta.appendChild(el('span', { cls: 'count' }, [document.createTextNode('안내 '), el('b', { text: String(share.count) }), document.createTextNode('건')]));
    }
    if (share.agentLabel) meta.appendChild(el('span', { text: share.agentLabel }));

    var kids = [
      el('div', { cls: 'hero-top' }, [
        el('div', { cls: 'office' }, [el('span', { cls: 'dot', attrs: { 'aria-hidden': 'true' } }), el('b', { text: OFFICE })]),
        el('span', { cls: 'private-badge' }, [svg(ICON.lock), document.createTextNode('고객님께만 보내드린 안내문')])
      ]),
      el('p', { cls: 'pz-pill', text: share.eyebrow || '고객님께 드리는 안내문' }),
      el('h1', { text: title }),
      meta
    ];
    if (share.toName) kids.push(el('p', { cls: 'hero-note gd-to', text: share.toName + ' 님께' }));
    if (share.greeting) {
      var greet = pzPara(share.greeting, 'hero-note pz-greet');
      if (greet) kids.push(greet);
    }
    app.appendChild(el('header', { cls: 'hero hero--pz' }, [el('div', { cls: 'shell' }, kids)]));

    var main = el('main', { attrs: { id: 'main' } });
    var shell = el('div', { cls: 'shell' });

    var chips = Array.isArray(share.chips) ? share.chips : [];
    if (chips.length) {
      var cbox = el('section', { cls: 'gd-chips', attrs: { 'aria-label': '상담 문구' } });
      chips.forEach(function (c) {
        cbox.appendChild(el('div', { cls: 'gd-chip' }, [
          el('b', { text: c.label || '' }), el('p', { text: c.text || '' })
        ]));
      });
      shell.appendChild(cbox);
    }

    var sections = Array.isArray(share.sections) ? share.sections : [];
    if (!sections.length && !chips.length && !share.greeting) {
      shell.appendChild(el('div', { cls: 'state state--inline' }, [
        el('h2', { text: '정리 중입니다' }),
        el('p', { text: '아직 담긴 안내가 없습니다. 잠시 뒤 다시 열어 주세요.' })
      ]));
    }
    sections.forEach(function (sec) {
      var box = el('section', { cls: 'gd-sec' });
      var head = el('div', { cls: 'gd-sec-head' }, [el('h2', { text: sec.cat || '안내' })]);
      if (sec.sub) head.appendChild(el('span', { cls: 'gd-sec-sub', text: sec.sub }));
      box.appendChild(head);
      var ul = el('ul', { cls: 'gd-list' });
      (sec.items || []).forEach(function (it) {
        var li = el('li', { cls: 'gd-item' });
        li.appendChild(el('p', { cls: 'gd-text', text: it.text || '' }));
        if (it.link) {
          li.appendChild(el('a', {
            cls: 'gd-link', text: it.linkLabel || '자세히 보기',
            attrs: { href: it.link, target: '_blank', rel: 'noopener noreferrer' }
          }));
        }
        (it.companies || []).forEach(function (co) {
          if (!co || !co.name) return;
          var line = el('div', { cls: 'gd-co' + (co.main ? ' gd-co--main' : '') });
          line.appendChild(el('span', { cls: 'nm', text: co.name + (co.main ? ' · 대표' : '') }));
          if (co.person) line.appendChild(el('span', { cls: 'ps', text: co.person }));
          if (co.phone) {
            line.appendChild(el('a', { cls: 'tel', text: co.phone, attrs: { href: 'tel:' + String(co.phone).replace(/[^0-9]/g, '') } }));
          }
          li.appendChild(line);
        });
        (it.photos || []).forEach(function (ph) {
          var src = ph && (ph.url || ph.thumb);
          if (!src) return;
          li.appendChild(el('img', { cls: 'gd-photo', attrs: { src: src, alt: ph.cap || '', loading: 'lazy' } }));
        });
        ul.appendChild(li);
      });
      box.appendChild(ul);
      shell.appendChild(box);
    });

    if (share.notice) {
      shell.appendChild(el('p', { cls: 'notice pz-fine' }, [
        el('span', { cls: 'mark', text: '※', attrs: { 'aria-hidden': 'true' } }),
        el('span', { text: share.notice })
      ]));
    }
    shell.appendChild(el('div', { cls: 'pz-final' }, [
      el('p', { cls: 'eyebrow', text: '상담 안내' }),
      el('h2', { text: '궁금한 점은 편하게 연락 주세요' }),
      el('p', { cls: 'pz-final-note', text: '전화·카톡으로 바로 답 드리고, 필요하면 같은 방식으로 다시 정리해 보내드립니다.' }),
      el('div', { cls: 'pz-final-btns' }, [
        el('a', { cls: 'btn btn--gold', attrs: { href: share.kakao || KAKAO, target: '_blank', rel: 'noopener noreferrer' } }, [svg(ICON.chat), document.createTextNode('1:1 카톡 상담')]),
        el('a', { cls: 'btn btn--line', attrs: { href: TEL } }, [svg(ICON.phone), document.createTextNode('전화 ' + PHONE)])
      ])
    ]));
    shell.appendChild(expireNoteEl(share));
    shell.appendChild(homeLinkEl());
    main.appendChild(shell);
    app.appendChild(main);

    app.appendChild(el('div', { cls: 'mobile-cta' }, [
      el('a', { cls: 'btn btn--line', attrs: { href: TEL } }, [svg(ICON.phone), document.createTextNode('전화')]),
      el('a', { cls: 'btn btn--gold', attrs: { href: share.kakao || KAKAO, target: '_blank', rel: 'noopener noreferrer' } }, [svg(ICON.chat), document.createTextNode('1:1 카톡 상담')])
    ]));
  }

  function renderProposal(share) {
    var app = document.getElementById('app');
    app.removeAttribute('aria-busy');
    app.textContent = '';

    var title = share.title || DEFAULT_TITLE;
    document.title = title + ' | 동탄역 한화명성부동산';
    app.appendChild(pzHero(share, title));

    var listings = Array.isArray(share.listings) ? share.listings : [];
    var blocks = Array.isArray(share.blocks) ? share.blocks : [];
    var byId = {};
    listings.forEach(function (l) { byId[l.id] = l; });

    var main = el('main', { attrs: { id: 'main' } });
    var shell = el('div', { cls: 'shell' });

    if (!listings.length && !blocks.length) {
      shell.appendChild(el('div', { cls: 'state state--inline' }, [
        el('h2', { text: '정리 중입니다' }),
        el('p', { text: '아직 담긴 내용이 없습니다. 잠시 뒤 다시 열어 주세요.' })
      ]));
    } else {
      var hasCompare = !!(share.comparisons && share.comparisons.on && listings.length >= 2);
      if (listings.length) shell.appendChild(pzToc(share, listings, hasCompare));

      var flow = el('div', { cls: 'pz-flow' });
      var n = 0;
      blocks.forEach(function (b) {
        if (!b) return;
        if (b.type === 'listing') {
          var item = byId[b.id];
          if (!item) return;
          n += 1;
          flow.appendChild(pzListing(item, n, listings.length, listings.length === 1 || n === 1));
          return;
        }
        var node = pzBlock(b);
        if (node) flow.appendChild(node);
      });
      if (!blocks.length && listings.length) {
        listings.forEach(function (it) { n += 1; flow.appendChild(pzListing(it, n, listings.length, listings.length === 1 || n === 1)); });
      }
      shell.appendChild(flow);

      if (share.comparisons && share.comparisons.on && listings.length >= 2) {
        shell.appendChild(pzCompare(share.comparisons));
      }
      if (share.notices && share.notices.length) {
        shell.appendChild(pzNotices(share.notices, share.noticeTitle));
      }
      shell.appendChild(pzCta(share));

      if (share.notice) {
        shell.appendChild(el('p', { cls: 'notice pz-fine' }, [
          el('span', { cls: 'mark', text: '※', attrs: { 'aria-hidden': 'true' } }),
          el('span', { text: share.notice })
        ]));
      }
      shell.appendChild(expireNoteEl(share));
    }

    shell.appendChild(homeLinkEl());

    main.appendChild(shell);
    app.appendChild(main);

    if (listings.length) {
      app.appendChild(el('div', { cls: 'mobile-cta' }, [
        el('a', { cls: 'btn btn--line', attrs: { href: TEL } }, [svg(ICON.phone), document.createTextNode('전화')]),
        el('a', { cls: 'btn btn--gold', attrs: { href: share.kakao || KAKAO, target: '_blank', rel: 'noopener noreferrer' } }, [svg(ICON.chat), document.createTextNode('1:1 카톡 상담')])
      ]));
    }
  }

  /* ── 매물 카드 ────────────────────────────────────────────── */
  function cardEl(item) {
    var card = el('article', { cls: 'card' });

    var tags = el('div', { cls: 'tags' }, [
      el('span', { cls: 'tag', text: [item.cat, item.deal].filter(Boolean).join(' · ') })
    ]);
    if (item.tag) tags.appendChild(el('span', { cls: 'tag tag--gold', text: item.tag }));
    card.appendChild(el('div', { cls: 'card-head' }, [tags]));

    card.appendChild(el('h2', { cls: 'card-title', text: item.title || '매물' }));
    if (item.line) card.appendChild(el('p', { cls: 'card-line', text: item.line }));

    if (item.price && (item.price.value || item.price.note)) {
      var pr = el('div', { cls: 'price' }, [
        el('span', { cls: 'label', text: item.price.label || '가격' }),
        el('span', { cls: 'value', text: item.price.value || '' })
      ]);
      if (item.price.unit) pr.appendChild(el('span', { cls: 'unit', text: item.price.unit }));
      if (item.price.note) {
        pr.appendChild(el('span', { cls: 'divider', text: '/', attrs: { 'aria-hidden': 'true' } }));
        pr.appendChild(el('span', { cls: 'sub', text: item.price.note }));
      }
      card.appendChild(pr);
    }

    if (Array.isArray(item.specs) && item.specs.length) {
      var specs = el('ul', { cls: 'specs' });
      item.specs.forEach(function (s) {
        specs.appendChild(el('li', {}, [
          el('span', { cls: 'k', text: s.k }),
          el('span', { cls: 'v', text: s.v })
        ]));
      });
      card.appendChild(specs);
    }

    if (Array.isArray(item.features) && item.features.length) {
      var feats = el('ul', { cls: 'features' });
      item.features.forEach(function (f) {
        if (String(f || '').trim()) feats.appendChild(el('li', { text: f }));
      });
      if (feats.childNodes.length) card.appendChild(feats);
    }

    card.appendChild(galleryEl(item));
    return card;
  }

  /* ── 카드 갤러리 ──────────────────────────────────────────── */
  function galleryEl(item) {
    var photos = (Array.isArray(item.photos) ? item.photos : []).filter(function (p) { return p && p.url; });
    var wrap = el('div', { cls: 'gallery' });
    var index = 0;

    var stage = el('div', {
      cls: 'g-stage' + (photos.length ? '' : ' is-empty'),
      attrs: { role: 'group', 'aria-label': (item.title || '매물') + ' 사진' }
    });

    if (!photos.length) {
      stage.appendChild(el('span', { cls: 'g-empty', text: '사진 준비 중입니다' }));
      wrap.appendChild(stage);
      return wrap;
    }

    var imgs = photos.map(function (p, i) {
      var img = el('img', {
        attrs: {
          src: p.url,
          alt: p.alt || ((item.title || '매물') + ' 사진 ' + (i + 1)),
          loading: i === 0 ? 'eager' : 'lazy',
          decoding: 'async',
          draggable: 'false'
        }
      });
      if (i === 0) img.classList.add('is-on');
      stage.appendChild(img);
      return img;
    });

    var count = el('span', { cls: 'g-count', text: '1 / ' + photos.length, attrs: { 'aria-live': 'polite' } });
    stage.appendChild(count);

    function setIndex(next, focusStage) {
      index = (next + photos.length) % photos.length;
      imgs.forEach(function (img, i) { img.classList.toggle('is-on', i === index); });
      thumbs.forEach(function (t, i) { t.classList.toggle('is-on', i === index); t.setAttribute('aria-current', i === index ? 'true' : 'false'); });
      count.textContent = (index + 1) + ' / ' + photos.length;
      if (focusStage) stage.focus({ preventScroll: true });
    }

    var prev = el('button', { cls: 'g-arrow', attrs: { type: 'button', 'data-dir': 'prev', 'aria-label': '이전 사진' }, on: { click: function (e) { e.stopPropagation(); setIndex(index - 1); } } }, [svg(ICON.left)]);
    var next = el('button', { cls: 'g-arrow', attrs: { type: 'button', 'data-dir': 'next', 'aria-label': '다음 사진' }, on: { click: function (e) { e.stopPropagation(); setIndex(index + 1); } } }, [svg(ICON.right)]);
    if (photos.length < 2) { prev.disabled = true; next.disabled = true; }
    stage.appendChild(prev);
    stage.appendChild(next);

    stage.setAttribute('tabindex', '0');
    stage.addEventListener('click', function () { openLightbox(item, photos, index); });
    stage.addEventListener('keydown', function (e) {
      if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); openLightbox(item, photos, index); }
      else if (e.key === 'ArrowLeft') { e.preventDefault(); setIndex(index - 1); }
      else if (e.key === 'ArrowRight') { e.preventDefault(); setIndex(index + 1); }
    });
    swipe(stage, function (dir) { setIndex(index + dir); });

    wrap.appendChild(stage);

    var thumbs = [];
    if (photos.length > 1) {
      var strip = el('div', { cls: 'g-thumbs', attrs: { role: 'tablist', 'aria-label': '사진 선택' } });
      photos.forEach(function (p, i) {
        var t = el('button', {
          cls: 'g-thumb' + (i === 0 ? ' is-on' : ''),
          attrs: { type: 'button', role: 'tab', 'aria-label': (item.title || '매물') + ' 사진 ' + (i + 1), 'aria-current': i === 0 ? 'true' : 'false' },
          on: { click: function (e) { e.stopPropagation(); setIndex(i); } }
        }, [el('img', { attrs: { src: p.thumb || p.url, alt: '', loading: 'lazy', decoding: 'async', draggable: 'false' } })]);
        thumbs.push(t);
        strip.appendChild(t);
      });
      wrap.appendChild(strip);
    }

    return wrap;
  }

  /* ── 스와이프 ─────────────────────────────────────────────── */
  function swipe(node, onDir) {
    var sx = 0, sy = 0, active = false, id = null;
    node.addEventListener('pointerdown', function (e) {
      if (e.pointerType === 'mouse') return;
      active = true; id = e.pointerId; sx = e.clientX; sy = e.clientY;
    });
    node.addEventListener('pointerup', function (e) {
      if (!active || e.pointerId !== id) return;
      active = false;
      var dx = e.clientX - sx, dy = e.clientY - sy;
      if (Math.abs(dx) > 42 && Math.abs(dx) > Math.abs(dy) * 1.4) onDir(dx < 0 ? 1 : -1);
    });
    node.addEventListener('pointercancel', function () { active = false; });
  }

  /* ── 라이트박스 ───────────────────────────────────────────── */
  var lb = null, lbState = null, lastFocus = null;

  function buildLightbox() {
    if (lb) return lb;
    var bar = el('div', { cls: 'lb-bar' }, [
      el('span', { cls: 'lb-title', attrs: { id: 'lb-title' } }),
      el('span', { cls: 'lb-count', attrs: { id: 'lb-count', 'aria-live': 'polite' } }),
      el('button', { cls: 'lb-close', attrs: { type: 'button', 'aria-label': '사진 닫기' }, on: { click: closeLightbox } }, [svg(ICON.close)])
    ]);
    var img = el('img', { attrs: { id: 'lb-img', alt: '' } });
    var prev = el('button', { cls: 'lb-nav', attrs: { type: 'button', 'data-dir': 'prev', 'aria-label': '이전 사진' }, on: { click: function () { stepLightbox(-1); } } }, [svg(ICON.left)]);
    var next = el('button', { cls: 'lb-nav', attrs: { type: 'button', 'data-dir': 'next', 'aria-label': '다음 사진' }, on: { click: function () { stepLightbox(1); } } }, [svg(ICON.right)]);
    var body = el('div', { cls: 'lb-body' }, [img, prev, next]);
    var foot = el('div', { cls: 'lb-foot', attrs: { id: 'lb-thumbs' } });
    var cap = el('p', { cls: 'lb-caption', attrs: { id: 'lb-cap' } });

    lb = el('div', {
      cls: 'lb', attrs: {
        role: 'dialog', 'aria-modal': 'true', 'aria-labelledby': 'lb-title',
        id: 'lightbox', hidden: 'hidden'
      }
    }, [bar, body, foot, cap]);

    lb.addEventListener('keydown', function (e) {
      if (e.key === 'Escape') { e.preventDefault(); closeLightbox(); }
      else if (e.key === 'ArrowLeft') { e.preventDefault(); stepLightbox(-1); }
      else if (e.key === 'ArrowRight') { e.preventDefault(); stepLightbox(1); }
      else if (e.key === 'Tab') {
        var f = lb.querySelectorAll('button');
        if (!f.length) return;
        var first = f[0], last = f[f.length - 1];
        if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last.focus(); }
        else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); }
      }
    });
    swipe(body, function (dir) { stepLightbox(dir); });
    document.body.appendChild(lb);
    return lb;
  }

  function openLightbox(item, photos, start) {
    buildLightbox();
    lastFocus = document.activeElement;
    lbState = { item: item, photos: photos, index: start || 0 };
    document.getElementById('lb-title').textContent = item.title || '매물 사진';
    var foot = document.getElementById('lb-thumbs');
    foot.textContent = '';
    photos.forEach(function (p, i) {
      foot.appendChild(el('button', {
        cls: 'lb-thumb' + (i === lbState.index ? ' is-on' : ''),
        attrs: { type: 'button', 'aria-label': '사진 ' + (i + 1) },
        on: { click: function () { lbState.index = i; paintLightbox(); } }
      }, [el('img', { attrs: { src: p.thumb || p.url, alt: '', loading: 'lazy' } })]));
    });
    lb.removeAttribute('hidden');
    document.documentElement.classList.add('lb-open');
    paintLightbox(true);
    lb.focus({ preventScroll: true });
    document.querySelector('.lb-close').focus({ preventScroll: true });
  }

  function paintLightbox(isNewImg) {
    if (!lbState) return;
    var p = lbState.photos[lbState.index];
    var img = document.getElementById('lb-img');
    if (isNewImg) img.classList.remove('is-fade');
    img.src = p.url;
    img.alt = p.alt || ((lbState.item.title || '매물') + ' 사진 ' + (lbState.index + 1));
    img.classList.add('is-fade');
    document.getElementById('lb-count').textContent = (lbState.index + 1) + ' / ' + lbState.photos.length;
    document.getElementById('lb-cap').textContent = p.cap || '';
    document.getElementById('lb-cap').hidden = !p.cap;
    var navs = lb.querySelectorAll('.lb-nav');
    navs[0].disabled = lbState.photos.length < 2;
    navs[1].disabled = lbState.photos.length < 2;
    var thumbs = lb.querySelectorAll('.lb-thumb');
    for (var i = 0; i < thumbs.length; i++) thumbs[i].classList.toggle('is-on', i === lbState.index);
  }

  function stepLightbox(dir) {
    if (!lbState) return;
    lbState.index = (lbState.index + dir + lbState.photos.length) % lbState.photos.length;
    paintLightbox();
  }

  function closeLightbox() {
    if (!lb) return;
    lb.setAttribute('hidden', 'hidden');
    document.documentElement.classList.remove('lb-open');
    lbState = null;
    if (lastFocus && lastFocus.focus) lastFocus.focus({ preventScroll: true });
  }

  /* ── 시작 ─────────────────────────────────────────────────── */
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot);
  else boot();
})();
