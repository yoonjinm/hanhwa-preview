/* GA4 맞춤 이벤트 (2026-12-12)
   대상: 공개 홈페이지 13개 페이지 (view.html 매물공유장·404.html은 제외)
   이벤트: click_phone · click_kakao · submit_consult · submit_consult_success
   원칙: 이름·연락처·상담 내용·공유장 인증코드 등 개인정보는 절대 전송하지 않는다.
         파라미터는 page_path · button_location · form_id 같은 비식별 값만 사용한다.
   범위: 상담 신청 폼만 집계한다. 상가 수익률 계산기 같은 다른 폼은 상담으로 세지 않는다. */
(function () {
  'use strict';

  /* gtag가 준비되지 않았으면 아무 것도 하지 않는다 (광고 차단기 등으로 gtag.js가 막힌 경우 포함). */
  function gtagReady() {
    return (typeof window.gtag === 'function');
  }

  function send(name, params) {
    if (!gtagReady()) { return; }
    try { window.gtag('event', name, params); } catch (e) { /* 수집 실패가 페이지 동작을 막지 않게 한다 */ }
  }

  /* 쿼리·해시를 뺀 경로만 보낸다. (인증코드·검색어 등이 주소에 붙어도 전송되지 않는다) */
  function pagePath() {
    var p = (location.pathname || '/').replace(/\/{2,}/g, '/');
    return p.replace(/[?#].*$/, '');
  }

  /* 위치 라벨은 화면 구조(id·landmark)에서만 만든다. 링크 글자·입력값은 쓰지 않는다. */
  function locationLabel(el) {
    var node = el;
    var depth = 0;
    while (node && node.nodeType === 1 && depth < 12) {
      var id = node.id || '';
      if (/^[A-Za-z0-9_-]{1,40}$/.test(id)) { return id; }
      var cls = (node.className && typeof node.className === 'string') ? node.className : '';
      var tag = (node.tagName || '').toLowerCase();
      if (tag === 'footer') { return 'footer'; }
      if (tag === 'header') { return 'header'; }
      if (cls.indexOf('mobile-bar') >= 0) { return 'mobile_bar'; }
      if (tag === 'nav') { return 'nav'; }
      node = node.parentNode;
      depth++;
    }
    return 'body';
  }

  function closestAnchor(el) {
    var node = el;
    while (node && node !== document && node.nodeType === 1) {
      if ((node.tagName || '').toLowerCase() === 'a') { return node; }
      node = node.parentNode;
    }
    return null;
  }

  /* 1) 전화(tel:) · 카카오톡(open.kakao.com / pf.kakao.com) 클릭 */
  document.addEventListener('click', function (e) {
    var a = closestAnchor(e.target);
    if (!a) { return; }
    var href = a.getAttribute('href') || '';
    if (/^tel:/i.test(href)) {
      send('click_phone', { page_path: pagePath(), button_location: locationLabel(a) });
    } else if (/^https?:\/\/([a-z0-9-]+\.)*(open\.kakao\.com|pf\.kakao\.com)(\/|$)/i.test(href)) {
      send('click_kakao', { page_path: pagePath(), button_location: locationLabel(a) });
    }
  }, true);

  /* 2) 상담 신청 — 제출 시점(submit)과 접수 성공 화면을 구분해 기록한다. */
  function formId(form) {
    var id = form.id || '';
    if (/^[A-Za-z0-9_-]{1,40}$/.test(id)) { return id; }
    if (form.hasAttribute && form.hasAttribute('data-inquiry')) { return 'inquiry'; }
    return 'consult_form';
  }

  /* 상담 신청 폼인지 판별한다 — 개인정보 동의 체크가 있는 폼 또는 상담 폼만 해당. */
  function isConsultForm(form) {
    if (!form) { return false; }
    if (form.hasAttribute && form.hasAttribute('data-inquiry')) { return true; }
    if ((form.id || '') === 'consult-form') { return true; }
    try {
      if (form.querySelector && form.querySelector('input[name="agree"]')) { return true; }
    } catch (err) { return false; }
    return false;
  }

  var armed = {};   /* 제출된 폼만 성공 이벤트를 볼 수 있게 한다(페이지 로드 시 오탐 방지). */

  document.addEventListener('submit', function (e) {
    var form = e.target;
    if (!form || form.nodeType !== 1 || (form.tagName || '').toLowerCase() !== 'form') { return; }
    if (!isConsultForm(form)) { return; }
    var id = formId(form);
    armed[id] = true;
    send('submit_consult', {
      page_path: pagePath(),
      form_id: id,
      form_location: locationLabel(form.parentNode || form)
    });
  }, true);

  var fired = {};
  function watchSuccess(el, id, isDone) {
    if (!el) { return; }
    var fire = function () {
      if (fired[id] || !armed[id] || !isDone()) { return; }
      fired[id] = true;
      send('submit_consult_success', { page_path: pagePath(), form_id: id });
    };
    if (typeof MutationObserver === 'function') {
      new MutationObserver(fire).observe(el, {
        attributes: true,
        attributeFilter: ['class', 'hidden', 'style'],
        characterData: true,
        childList: true,
        subtree: true
      });
    }
  }

  /* 메인 간편 신청: 안내 문구(toast)에 '접수되었습니다'가 표시되면 성공 */
  var toast = document.querySelector('[data-inquiry-toast]');
  if (toast) {
    watchSuccess(toast, 'inquiry', function () {
      return /접수되었습니다/.test(toast.textContent || '');
    });
  }

  /* 상담예약 페이지: 완료 박스([data-cons-done])가 보이면 성공 */
  var doneBox = document.querySelector('[data-cons-done]');
  if (doneBox) {
    watchSuccess(doneBox, 'consult-form', function () {
      return !doneBox.hasAttribute('hidden');
    });
  }
})();
