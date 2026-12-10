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

  /* ── 데이터 ───────────────────────────────────────────────── */
  function apiUrl(code) {
    if (API_BASE) return API_BASE + '?action=shareGet&code=' + encodeURIComponent(code) + (IS_PREVIEW ? '&p=1' : '');
    return '/api/share/' + encodeURIComponent(code) + (IS_PREVIEW ? '?p=1' : '');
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
    return fetch(apiUrl(code), { credentials: 'omit', referrerPolicy: 'no-referrer' })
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

      if (share.expiresAtLabel) {
        shell.appendChild(el('p', { cls: 'expire-note' }, [
          svg(ICON.clock),
          el('span', { text: '이 링크는 ' + share.expiresAtLabel + '까지 열립니다 · 링크를 받은 분만 볼 수 있습니다' })
        ]));
      }
    }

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
    if (share.dateLabel) meta.appendChild(el('span', { text: share.dateLabel }));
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
