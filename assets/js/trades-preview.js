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

  /* ---------------- 단지 검색 ---------------- */
  var box = document.getElementById('aptSearchBox');
  var input = document.getElementById('aptSearch');
  var count = document.getElementById('aptCount');
  var toggle = document.getElementById('aptToggle');
  var rows = Array.prototype.slice.call(document.querySelectorAll('#aptTable tbody tr'));
  var VISIBLE = 5;

  rows.forEach(function (tr, i) {
    if (i >= VISIBLE) { tr.classList.add('is-extra'); }
  });

  function render() {
    if (!box) { return; }
    var expanded = box.getAttribute('data-expanded') === 'true';
    var q = input ? input.value.replace(/\s+/g, '').toLowerCase() : '';
    var shown = 0;
    var folded = !expanded && !q;
    rows.forEach(function (tr, i) {
      var name = (tr.getAttribute('data-name') || '').replace(/\s+/g, '').toLowerCase();
      var hit = !q || name.indexOf(q) !== -1;
      tr.classList.toggle('is-hidden', !hit);
      tr.classList.toggle('is-extra', folded && i >= VISIBLE);
      if (hit) { shown += 1; }
    });
    if (count) {
      if (q) {
        count.textContent = shown + '개 단지 찾음 · 전체 ' + rows.length + '개';
      } else {
        count.textContent = expanded ? '전체 ' + rows.length + '개 단지' : '전체 ' + rows.length + '개 · ' + VISIBLE + '개만 표시';
      }
    }
    if (toggle) {
      toggle.textContent = expanded ? '접기' : '전체 보기';
      toggle.setAttribute('aria-expanded', expanded ? 'true' : 'false');
    }
  }

  if (toggle) {
    toggle.addEventListener('click', function () {
      var expanded = box.getAttribute('data-expanded') === 'true';
      box.setAttribute('data-expanded', expanded ? 'false' : 'true');
      render();
    });
  }
  if (input) { input.addEventListener('input', render); }
  render();
})();
