/* trades.html 시안 동작 — 순위 탭 · 관심단지 모달 · 단지 검색 접힘 (2026-12-08 대시보드형) */
(function () {
  'use strict';

  /* ---------------- 순위 탭 ---------------- */
  var rTabs = document.querySelectorAll('.drank__tab');
  var rLists = document.querySelectorAll('.drank__list');
  Array.prototype.forEach.call(rTabs, function (tab) {
    tab.addEventListener('click', function () {
      Array.prototype.forEach.call(rTabs, function (t) {
        t.classList.remove('is-active');
        t.setAttribute('aria-selected', 'false');
      });
      Array.prototype.forEach.call(rLists, function (l) { l.classList.remove('is-active'); });
      tab.classList.add('is-active');
      tab.setAttribute('aria-selected', 'true');
      var target = document.getElementById('drank-' + tab.getAttribute('data-rtab'));
      if (target) { target.classList.add('is-active'); }
    });
  });

  /* ---------------- 관심단지 모달 ---------------- */
  var lastFocus = null;

  function openModal(id) {
    var modal = document.getElementById(id);
    if (!modal) { return; }
    lastFocus = document.activeElement;
    modal.hidden = false;
    document.body.classList.add('aptmodal-open');
    var closeBtn = modal.querySelector('.aptmodal__close');
    if (closeBtn) { closeBtn.focus(); }
  }

  function closeModal(modal) {
    if (!modal) { return; }
    modal.hidden = true;
    if (!document.querySelector('.aptmodal:not([hidden])')) {
      document.body.classList.remove('aptmodal-open');
    }
    if (lastFocus && lastFocus.focus) { lastFocus.focus(); }
  }

  Array.prototype.forEach.call(document.querySelectorAll('[data-modal]'), function (card) {
    card.addEventListener('click', function () {
      openModal(card.getAttribute('data-modal'));
    });
  });

  Array.prototype.forEach.call(document.querySelectorAll('.aptmodal'), function (modal) {
    Array.prototype.forEach.call(modal.querySelectorAll('[data-modal-close]'), function (btn) {
      btn.addEventListener('click', function () { closeModal(modal); });
    });
  });

  document.addEventListener('keydown', function (e) {
    if (e.key !== 'Escape') { return; }
    var open = document.querySelector('.aptmodal:not([hidden])');
    if (open) { closeModal(open); }
  });

  /* ---------------- 목차 버튼: 부드러운 스크롤 + 활성 표시 ---------------- */
  var tocLinks = Array.prototype.slice.call(document.querySelectorAll('.toc-dash [data-toc]'));
  var tocTargets = tocLinks.map(function (a) {
    return document.getElementById((a.getAttribute('href') || '').replace(/^#/, ''));
  }).filter(Boolean);
  var siteHeader = document.querySelector('.site-header');
  var tabBar = document.querySelector('.apt-tabs');
  var reduceMotion = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var spyHoldUntil = 0;
  var settleTimer = null;

  function headerOffset() {
    var h = siteHeader ? siteHeader.getBoundingClientRect().height : 0;
    /* apartments.html 처럼 페이지 안 목차 바가 고정되어 있으면 그 높이까지 더합니다 (trades.html 은 0) */
    if (tabBar) {
      var cs = window.getComputedStyle(tabBar);
      if (cs.position === 'sticky' || cs.position === 'fixed') {
        h += tabBar.getBoundingClientRect().height;
      }
    }
    return h + 14;
  }

  function setActiveToc(id) {
    Array.prototype.forEach.call(tocLinks, function (a) {
      var on = a.getAttribute('href') === '#' + id;
      a.classList.toggle('is-active', on);
      if (on) { a.setAttribute('aria-current', 'true'); } else { a.removeAttribute('aria-current'); }
    });
  }

  function spyToc() {
    if (Date.now() < spyHoldUntil) { return; }
    var line = window.pageYOffset + headerOffset() + 10;
    var current = tocTargets.length ? tocTargets[0].id : null;
    tocTargets.forEach(function (t) {
      if (t.getBoundingClientRect().top + window.pageYOffset <= line) { current = t.id; }
    });
    if (current) { setActiveToc(current); }
  }

  Array.prototype.forEach.call(tocLinks, function (a) {
    a.addEventListener('click', function (e) {
      var id = (a.getAttribute('href') || '').replace(/^#/, '');
      var target = document.getElementById(id);
      if (!target) { return; }
      e.preventDefault();
      var y = target.getBoundingClientRect().top + window.pageYOffset - headerOffset();
      setActiveToc(id);
      /* 부드러운 이동이 끝날 때까지는 스크롤 연동이 잠깐 활성을 바꾸지 않게 (도중 깜빡임 방지) */
      spyHoldUntil = Date.now() + 2500;
      window.scrollTo({ top: Math.max(0, y), behavior: reduceMotion ? 'auto' : 'smooth' });
      if (window.history && history.replaceState) { history.replaceState(null, '', '#' + id); }
      if (reduceMotion) { spyHoldUntil = 0; }
    });
  });

  var spyQueued = false;
  function onScrollSpy() {
    if (spyQueued) { return; }
    spyQueued = true;
    window.requestAnimationFrame(function () {
      spyQueued = false;
      if (Date.now() < spyHoldUntil) {
        /* 이동 중: 스크롤이 멈추고 160ms 조용해지면 그 위치로 다시 계산 */
        window.clearTimeout(settleTimer);
        settleTimer = window.setTimeout(function () { spyHoldUntil = 0; spyToc(); }, 160);
        return;
      }
      spyToc();
    });
  }
  window.addEventListener('scroll', onScrollSpy, { passive: true });
  window.addEventListener('resize', spyToc);
  /* 사용자가 직접 스크롤를 건드리면 보류를 품 */
  ['wheel', 'touchstart', 'keydown'].forEach(function (ev) {
    window.addEventListener(ev, function () { spyHoldUntil = 0; }, { passive: true });
  });
  spyToc();

  /* ---------------- 단지 검색 (평소 숨김 · 입력·칩 선택 때만 결과) ---------------- */
  var card = document.querySelector('.apt-search-card');
  var input = document.getElementById('aptSearch');
  var countEl = document.getElementById('aptCount');
  var resultBox = document.getElementById('aptSearchResult');
  var clearBtn = document.getElementById('aptSearchClear');
  var dataEl = document.getElementById('aptData');
  var rows = [];
  try { rows = JSON.parse(dataEl ? dataEl.textContent : '[]') || []; } catch (e) { rows = []; }
  var LIMIT = 12;

  function norm(s) { return String(s == null ? '' : s).replace(/\s+/g, '').toLowerCase(); }
  function escHtml(s) {
    return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) {
      return ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c];
    });
  }
  function wonShort(m) {
    m = Math.round(m);
    if (m >= 10000) {
      var e = Math.floor(m / 10000), rest = m % 10000;
      return rest ? e + '억 ' + rest.toLocaleString('ko-KR') + '만원' : e + '억원';
    }
    return m.toLocaleString('ko-KR') + '만원';
  }

  var chipQuery = null;   /* 칩을 누르면 짧은 라벨을 입력창에 보여주고, 검색은 원자료 단지명으로 */

  /* ---------------- 고른 단지 카드 (평소 숨김 → 칩·검색 때만) ---------------- */
  var pool = document.getElementById('aptPool');
  var pickBox = document.getElementById('aptPick');
  var pickCards = pickBox ? pickBox.querySelector('.apt-pick__cards') : null;
  var poolCards = pool ? Array.prototype.slice.call(pool.querySelectorAll('.apt-card')) : [];
  var currentPick = null;

  function cardRank(card, q) {
    var names = [norm(card.getAttribute('data-name')), norm(card.getAttribute('data-alt'))].filter(Boolean), best = 9;
    names.forEach(function (n) {
      var v = n === q ? 0 : (n.indexOf(q) === 0 ? 1 : (n.indexOf(q) !== -1 ? 2 : 9));
      if (v < best) { best = v; }
    });
    return best;
  }

  function renderPick(q) {
    if (!pickBox || !pool) { return; }
    var best = null, bestRank = 9;
    if (q) {
      poolCards.forEach(function (c) {
        var r = cardRank(c, q);
        if (r < bestRank) { bestRank = r; best = c; }
      });
    }
    if (best) {
      if (currentPick !== best) {
        if (currentPick && currentPick.parentNode === pickCards) { pool.appendChild(currentPick); }
        pickCards.innerHTML = '';
        pickCards.appendChild(best);
        currentPick = best;
      }
      pickBox.hidden = false;
    } else {
      if (currentPick) { pool.appendChild(currentPick); currentPick = null; }
      pickBox.hidden = true;
    }
  }

  function renderSearch() {
    if (!input || !resultBox) { return; }
    var q = norm(chipQuery || input.value);
    if (clearBtn) { clearBtn.hidden = !input.value; }
    renderPick(q);
    if (!q) { resultBox.hidden = true; return; }
    function hitRank(r) {        // 정확히 같은 이름/별칭 → 앞부분 일치 → 부분 일치 순
      var names = [norm(r.n), norm(r.al)].filter(Boolean), best = 9;
      names.forEach(function (n) {
        var v = n === q ? 0 : (n.indexOf(q) === 0 ? 1 : (n.indexOf(q) !== -1 ? 2 : 9));
        if (v < best) { best = v; }
      });
      return best;
    }
    var hits = rows.filter(function (r) { return hitRank(r) < 9; })
      .sort(function (a, b) { return hitRank(a) - hitRank(b) || (b.n12 + b.n3) - (a.n12 + a.n3); });
    var tbody = resultBox.querySelector('tbody');
    resultBox.hidden = false;
    if (!hits.length) {
      tbody.innerHTML = '<tr><td colspan="6" class="apt-search__empty">해당 이름의 단지가 자료에 없습니다. 이름 일부만 입력해 보세요.</td></tr>';
    } else {
      tbody.innerHTML = hits.slice(0, LIMIT).map(function (r) {
        var sub = '12개월 ' + r.n12 + '건 · 3개월 ' + r.n3 + '건 · 3.3㎡당 ' + r.p.toLocaleString('ko-KR') + '만원';
        return '<tr><th>' + escHtml(r.n) + '<span class="apt-row__sub">' + escHtml(sub) + '</span></th>' +
          '<td class="num hide-sm">' + r.n3 + '건</td>' +
          '<td class="num">' + wonShort(r.m) + '</td>' +
          '<td class="num hide-sm">' + r.n12 + '건</td>' +
          '<td class="num hide-sm">' + r.p.toLocaleString('ko-KR') + '만</td>' +
          '<td class="num hide-sm">' + escHtml(r.l) + '</td></tr>';
      }).join('');
    }
    if (countEl) {
      countEl.textContent = hits.length
        ? (hits.length + '곳 찾음' + (hits.length > LIMIT ? ' · ' + LIMIT + '곳 표시' : '') + ' · 전체 ' + rows.length + '곳 · ' + hits[0].n3 + '건(3개월) 기준 정렬')
        : ('찾은 단지 없음 · 전체 ' + rows.length + '곳');
    }
  }

  if (input) {
    input.addEventListener('input', function () { chipQuery = null; renderSearch(); });
    input.addEventListener('search', function () { chipQuery = null; renderSearch(); });
  }
  if (clearBtn) {
    clearBtn.addEventListener('click', function () {
      input.value = '';
      chipQuery = null;
      Array.prototype.forEach.call(document.querySelectorAll('.apt-chip'), function (c) { c.classList.remove('is-active'); });
      renderSearch();
      input.focus();
    });
  }
  /* 칩은 상단 네이비 박스 안, 결과·카드는 아래 섹션에 있어 문서 전체에서 찾습니다(#58234) */
  Array.prototype.forEach.call(document.querySelectorAll('.apt-chip'), function (chip) {
    chip.addEventListener('click', function () {
      chipQuery = chip.getAttribute('data-q') || chip.textContent.trim();
      if (input) { input.value = chip.textContent.trim(); }
      Array.prototype.forEach.call(document.querySelectorAll('.apt-chip'), function (c) {
        c.classList.toggle('is-active', c === chip);
      });
      renderSearch();
      /* 결과가 화면 밖이면 바로 보이도록 이동 */
      var target = (pickBox && !pickBox.hidden) ? pickBox : resultBox;
      if (target && target.scrollIntoView) {
        target.scrollIntoView({ behavior: reduceMotion ? 'auto' : 'smooth', block: 'start' });
      }
    });
  });
  /* ---------------- 동탄 부동산 소식: 3건 + 더보기 (2026-12-08 v7 · #58318) ---------------- */
  var newsList = document.getElementById('newsList');
  var newsMore = document.getElementById('newsMore');
  if (newsList && newsMore) {
    var newsItems = Array.prototype.filter.call(newsList.children, function (el) {
      return el.tagName === 'LI';
    });
    if (newsItems.length > 3) {
      var moreLabel = newsMore.querySelector('.news-more__label');
      var newsHead = document.querySelector('#news .sec-head') || newsList;
      newsList.classList.add('is-collapsed');
      newsMore.hidden = false;
      newsMore.addEventListener('click', function () {
        var collapsed = newsList.classList.toggle('is-collapsed');
        var expanded = !collapsed;
        newsMore.setAttribute('aria-expanded', expanded ? 'true' : 'false');
        if (moreLabel) { moreLabel.textContent = expanded ? '소식 접기' : '소식 더보기'; }
        if (collapsed && newsHead && newsHead.scrollIntoView) {
          var top = newsHead.getBoundingClientRect().top + window.pageYOffset - headerOffset();
          window.scrollTo({ top: Math.max(0, top), behavior: reduceMotion ? 'auto' : 'smooth' });
        }
      });
    }
  }

  /* ---------------- 동탄 청약 소식: 날짜가 지나면 라벨 자동 마감 (2026-12-08 v7 · #58318) ----------------
     서버(생성기)가 만든 라벨을 그대로 두지 않고, 페이지를 연 날짜로 다시 계산합니다.
     날짜가 바뀌어도 화면에 틀린 '오늘 서류 접수'가 남지 않게 하기 위함입니다. */
  var supplyHit = document.querySelector('[data-supply-hit]');
  if (supplyHit) {
    var supplyTag = supplyHit.querySelector('[data-supply-tag]');
    var contractEl = supplyHit.querySelector('[data-supply-contract]');
    function parseDay(s) {
      var p = String(s || '').split('-');
      return p.length === 3 ? new Date(+p[0], +p[1] - 1, +p[2]) : null;
    }
    var docsDay = parseDay(supplyHit.getAttribute('data-docs'));
    var contractDay = parseDay(supplyHit.getAttribute('data-contract'));
    if (docsDay && contractDay && supplyTag) {
      var nowD = new Date();
      var todayD = new Date(nowD.getFullYear(), nowD.getMonth(), nowD.getDate());
      var label, isClosed = false, isToday = false;
      if (todayD < docsDay) {
        label = '서류 접수 D-' + Math.round((docsDay - todayD) / 86400000);
      } else if (todayD.getTime() === docsDay.getTime()) {
        label = '오늘 서류 접수';
        isToday = true;
      } else if (todayD <= contractDay) {
        var leftD = Math.round((contractDay - todayD) / 86400000);
        label = leftD > 0 ? '서류 접수 마감 · 계약 D-' + leftD : '오늘 계약';
      } else {
        label = '모집 마감';
        isClosed = true;
      }
      supplyTag.textContent = label;
      supplyTag.classList.toggle('is-today', isToday);
      supplyTag.classList.toggle('is-closed', isClosed);
      supplyHit.classList.toggle('is-closed', isClosed);
      if (contractEl && isClosed) { contractEl.textContent = '계약 마감'; }
    }
  }
})();
