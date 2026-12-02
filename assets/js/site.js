/* 동탄역한화명성부동산 — site.js
   하는 일은 세 가지뿐입니다. 1) 모바일 메뉴 열고 닫기 2) 연도 표시 3) 앵커 이동 시 메뉴 닫기 */
(function () {
  var toggle = document.querySelector('.nav-toggle');
  var nav = document.querySelector('.nav');

  if (toggle && nav) {
    toggle.addEventListener('click', function () {
      var open = nav.classList.toggle('is-open');
      toggle.setAttribute('aria-expanded', open ? 'true' : 'false');
    });
    nav.addEventListener('click', function (e) {
      if (e.target.tagName === 'A') {
        nav.classList.remove('is-open');
        toggle.setAttribute('aria-expanded', 'false');
      }
    });
  }

  var years = document.querySelectorAll('[data-year]');
  for (var i = 0; i < years.length; i++) {
    years[i].textContent = new Date().getFullYear();
  }

  // 모바일 하단 상담 바: 첫 화면에서는 숨기고 스크롤하면 올라옵니다.
  var bar = document.querySelector('.mobile-bar');
  if (bar) {
    var onScroll = function () {
      if (window.scrollY > 260) { bar.classList.add('is-visible'); }
      else { bar.classList.remove('is-visible'); }
    };
    window.addEventListener('scroll', onScroll, { passive: true });
    onScroll();
  }

  /* ---------- 길찾기 ----------------------------------------------------
     사무소 좌표는 카카오·구글 지도에서 확인한 값입니다.
     네이버 지도 웹 길찾기 주소는 경도,위도 순이고 카카오맵 링크는 위도,경도 순입니다.
     출발지를 비우면 도착지(사무소)만 넘겨 지도가 현재 위치에서 출발하게 하고,
     '현재 위치'로 받은 좌표가 있으면 출발지까지 함께 넘깁니다. */
  var OFFICE = { lat: '37.1969651', lng: '127.1005802', name: '동탄역한화명성부동산' };

  function routeUrl(kind, from) {
    var destName = encodeURIComponent(OFFICE.name);
    var destNaver = OFFICE.lng + ',' + OFFICE.lat + ',' + destName + ',,';
    if (kind === 'kakao') {
      var to = destName + ',' + OFFICE.lat + ',' + OFFICE.lng;
      if (!from) { return 'https://map.kakao.com/link/to/' + to; }
      return 'https://map.kakao.com/link/from/' + encodeURIComponent(from.name) + ',' + from.lat + ',' + from.lng + '/to/' + to;
    }
    var start = from
      ? from.lng + ',' + from.lat + ',' + encodeURIComponent(from.name) + ',,'
      : '-';
    return 'https://map.naver.com/p/directions/' + start + '/' + destNaver + '/-/car';
  }

  function copyText(text) {
    try {
      if (navigator.clipboard && navigator.clipboard.writeText) {
        navigator.clipboard.writeText(text);
        return true;
      }
    } catch (e) { /* 복사가 막힌 브라우저는 안내 문구만 보여줍니다 */ }
    return false;
  }

  var routeBoxes = document.querySelectorAll('[data-route]');
  for (var r = 0; r < routeBoxes.length; r++) {
    (function (box) {
      var input = box.querySelector('[data-route-input]');
      var hint = box.querySelector('[data-route-hint]');
      var geoBtn = box.querySelector('[data-route-geo]');
      var here = null;

      if (geoBtn) {
        geoBtn.addEventListener('click', function () {
          if (!navigator.geolocation) {
            if (hint) { hint.textContent = '이 브라우저에서는 위치를 받을 수 없습니다. 출발지를 비우고 지도 버튼을 누르면 지도가 현재 위치에서 출발합니다.'; }
            return;
          }
          geoBtn.disabled = true;
          if (hint) { hint.textContent = '현재 위치를 확인하고 있습니다…'; }
          navigator.geolocation.getCurrentPosition(function (pos) {
            here = {
              lat: pos.coords.latitude.toFixed(7),
              lng: pos.coords.longitude.toFixed(7),
              name: '현재 위치'
            };
            geoBtn.disabled = false;
            if (input) { input.value = ''; }
            if (hint) { hint.textContent = '현재 위치에서 출발하는 길찾기가 준비됐습니다. 카카오맵이나 네이버 지도 버튼을 누르세요.'; }
          }, function () {
            geoBtn.disabled = false;
            if (hint) { hint.textContent = '위치를 확인하지 못했습니다. 출발지를 비우고 누르면 지도가 현재 위치에서 출발합니다.'; }
          }, { timeout: 8000, maximumAge: 60000 });
        });
      }

      var mapBtns = box.querySelectorAll('[data-route-map]');
      for (var b = 0; b < mapBtns.length; b++) {
        mapBtns[b].addEventListener('click', function () {
          var kind = this.getAttribute('data-route-map');
          var typed = input ? input.value.replace(/\s+/g, ' ').trim() : '';
          var from = null;

          if (typed) {
            // 좌표(예: 37.19, 127.10)를 넣으면 그 자리에서 계산합니다.
            var m = typed.match(/^([0-9]{2}\.[0-9]{3,})\s*,\s*([0-9]{2,3}\.[0-9]{3,})$/);
            if (m) {
              from = { lat: m[1], lng: m[2], name: '입력한 위치' };
            } else {
              // 글자 주소는 지도가 좌표로 바꿔야 해서, 복사해 두고 지도 출발지 칸에 붙여넣도록 안내합니다.
              var copied = copyText(typed);
              if (hint) {
                hint.textContent = copied
                  ? '출발지 주소를 복사했습니다. 지도가 열리면 출발지 칸을 눌러 붙여넣으세요.'
                  : '지도가 열리면 출발지 칸에 ‘' + typed + '’을 넣으세요.';
              }
            }
          } else if (here) {
            from = here;
          }

          window.open(routeUrl(kind, from), '_blank', 'noopener');
        });
      }
    })(routeBoxes[r]);
  }
})();

/* ==========================================================================
   v3 보강 (2026-12-02) — 영업 상태 배지 · 중개보수 계산기 · 전세 위험 점검
   · 간편 상담 문의(복사 후 카카오톡 채널 열기)
   서버 없이 브라우저에서만 계산합니다. 입력값은 어디에도 저장·전송하지 않습니다.
   ========================================================================== */
(function () {
  /* ---------- 1) 영업 상태 배지 ----------------------------------------
     월~토 09:00~20:00 (한국시간). 일요일과 매월 둘째 주 월요일 휴무.
     대표님이 2026-11-30에 휴무일을 '일요일 · 매월 둘째 주 월요일'로 확정해 주셨습니다. */
  var CLOSED_MONDAY_NTH = 2;

  function seoulParts(now) {
    var fmt = new Intl.DateTimeFormat('en-US', {
      timeZone: 'Asia/Seoul', weekday: 'short', hour: '2-digit', minute: '2-digit',
      day: 'numeric', hour12: false
    });
    var out = {};
    var parts = fmt.formatToParts(now);
    for (var i = 0; i < parts.length; i++) { out[parts[i].type] = parts[i].value; }
    out.hour = parseInt(out.hour, 10) % 24;
    out.minute = parseInt(out.minute, 10);
    out.dayNum = parseInt(out.day, 10);
    return out;
  }

  function isOpenNow(now) {
    var p = seoulParts(now || new Date());
    var nth = Math.ceil(p.dayNum / 7);
    if (p.weekday === 'Sun') { return false; }
    if (p.weekday === 'Mon' && nth === CLOSED_MONDAY_NTH) { return false; }
    var mins = p.hour * 60 + p.minute;
    return mins >= 9 * 60 && mins < 20 * 60;
  }

  function paintStatus() {
    var nodes = document.querySelectorAll('[data-status]');
    if (!nodes.length) { return; }
    var open = isOpenNow();
    for (var i = 0; i < nodes.length; i++) {
      var el = nodes[i];
      el.classList.toggle('is-open', open);
      el.classList.toggle('is-closed', !open);
      var txt = el.querySelector('[data-status-text]');
      if (txt) { txt.textContent = open ? '지금 상담 가능' : '24시간 예약 접수 중'; }
      el.setAttribute('title', open
        ? '월~토 09:00~20:00 상담 중입니다. 예약은 24시간 접수합니다.'
        : '지금은 상담 시간이 아닙니다. 예약은 24시간 접수하고, 확인하는 대로 연락드립니다.');
    }
  }
  paintStatus();
  setInterval(paintStatus, 60000);

  /* ---------- 2) 중개보수 계산기 ----------------------------------------
     경기도 주택 중개보수 조례 별표1(2022-03-04 시행) 상한요율.
     주택 외(상가·건물)는 공인중개사법 시행규칙상 0.9% 이내에서 협의. */
  var RATE = {
    sale: [[0, 5000, 0.006, 25], [5000, 20000, 0.005, 80], [20000, 90000, 0.004, null],
           [90000, 120000, 0.005, null], [120000, 150000, 0.006, null], [150000, Infinity, 0.007, null]],
    rent: [[0, 5000, 0.005, 20], [5000, 10000, 0.004, 30], [10000, 60000, 0.003, null],
           [60000, 120000, 0.004, null], [120000, 150000, 0.005, null], [150000, Infinity, 0.006, null]]
  };

  function pickRate(table, amountMan) {
    for (var i = 0; i < table.length; i++) {
      if (amountMan >= table[i][0] && amountMan < table[i][1]) { return table[i]; }
    }
    return table[table.length - 1];
  }

  function num(el) {
    if (!el) { return NaN; }
    var v = String(el.value).replace(/[^0-9.]/g, '');
    if (!v) { return NaN; }
    return parseFloat(v);
  }

  function won(n) { return Math.round(n).toLocaleString('ko-KR') + '원'; }

  function humanMan(m) {
    m = Math.round(m);
    if (m >= 10000) {
      var eok = Math.floor(m / 10000);
      var rest = m % 10000;
      return eok + '억' + (rest ? ' ' + rest.toLocaleString('ko-KR') + '만' : '') + ' 원';
    }
    return m.toLocaleString('ko-KR') + '만 원';
  }

  var calc = document.querySelector('[data-calc]');
  if (calc) {
    var kind = 'sale';
    var segBtns = calc.querySelectorAll('[data-calc-type]');
    var fieldAmount = calc.querySelector('[data-calc-field="amount"]');
    var fieldMonthly = calc.querySelector('[data-calc-field="monthly"]');
    var outAmount = calc.querySelector('[data-out="amount"]');
    var outRateArea = calc.querySelector('[data-out="rate-area"]');
    var outRate = calc.querySelector('[data-out="rate"]');
    var outFee = calc.querySelector('[data-out="fee"]');
    var outVat = calc.querySelector('[data-out="vat"]');
    var outTag = calc.querySelector('[data-out="tag"]');
    var empty = calc.querySelector('[data-out="empty"]');

    function setKind(next) {
      kind = next;
      for (var i = 0; i < segBtns.length; i++) {
        segBtns[i].setAttribute('aria-pressed', segBtns[i].getAttribute('data-calc-type') === kind ? 'true' : 'false');
      }
      var monthly = kind === 'wolse';
      if (fieldAmount) { fieldAmount.hidden = monthly; }
      if (fieldMonthly) { fieldMonthly.hidden = !monthly; }
      if (outRateArea) { outRateArea.hidden = kind === 'sangga'; }
      runCalc();
    }

    function runCalc() {
      var amountMan = NaN;
      var note = '';
      if (kind === 'wolse') {
        var dep = num(calc.querySelector('[data-in="deposit"]'));
        var mon = num(calc.querySelector('[data-in="monthly"]'));
        if (isNaN(dep) && isNaN(mon)) { showEmpty(); return; }
        dep = isNaN(dep) ? 0 : dep;
        mon = isNaN(mon) ? 0 : mon;
        amountMan = dep + mon * 100;
        if (amountMan < 5000) { amountMan = dep + mon * 70; note = '5천만 원 미만이라 월세 × 70으로 환산'; }
      } else {
        amountMan = num(calc.querySelector('[data-in="amount"]'));
        if (isNaN(amountMan) || amountMan <= 0) { showEmpty(); return; }
      }

      var rate, cap = null;
      if (kind === 'sangga') {
        rate = 0.009;
      } else {
        var row = pickRate(kind === 'sale' ? RATE.sale : RATE.rent, amountMan);
        rate = row[2];
        cap = row[3];
      }

      var fee = amountMan * rate;
      var capped = false;
      if (cap !== null && fee > cap) { fee = cap; capped = true; }

      if (empty) { empty.hidden = true; }
      if (outAmount) {
        outAmount.textContent = humanMan(amountMan) + (note ? ' (' + note + ')' : '');
      }
      if (outRate) { outRate.textContent = (rate * 100).toFixed(1).replace(/\.0$/, '') + '%'; }
      if (outFee) { outFee.textContent = won(fee * 10000); }
      if (outVat) { outVat.textContent = won(fee * 10000 * 1.1); }
      if (outTag) {
        outTag.textContent = kind === 'sangga' ? '0.9% 이내 협의' : (capped ? '한도액 적용' : '상한요율 기준');
      }
      var res = calc.querySelector('[data-calc-result]');
      if (res) { res.hidden = false; }
    }

    function showEmpty() {
      var res = calc.querySelector('[data-calc-result]');
      if (res) { res.hidden = true; }
      if (empty) { empty.hidden = false; }
    }

    for (var i = 0; i < segBtns.length; i++) {
      segBtns[i].addEventListener('click', function () {
        setKind(this.getAttribute('data-calc-type'));
      });
    }
    calc.addEventListener('input', runCalc);
    setKind('sale');
  }

  /* ---------- 3) 전세 위험 신호 점검 ------------------------------------ */
  var risk = document.querySelector('[data-risk]');
  if (risk) {
    var rPrice = risk.querySelector('[data-in="price"]');
    var rLoan = risk.querySelector('[data-in="loan"]');
    var rDep = risk.querySelector('[data-in="deposit"]');
    var rVerdict = risk.querySelector('[data-out="verdict"]');
    var rRatio = risk.querySelector('[data-out="ratio"]');
    var rRoom = risk.querySelector('[data-out="room"]');
    var rFill = risk.querySelector('[data-out="fill"]');
    var rRes = risk.querySelector('[data-risk-result]');

    function runRisk() {
      var price = num(rPrice), loan = num(rLoan), dep = num(rDep);
      loan = isNaN(loan) ? 0 : loan;
      if (isNaN(price) || price <= 0 || isNaN(dep)) {
        if (rRes) { rRes.hidden = true; }
        return;
      }
      var ratio = (dep + loan) / price * 100;
      var room = price - dep - loan;
      var grade = 0;
      var text = '';
      if (ratio <= 70) { grade = 0; text = '여유 있는 구간입니다'; }
      else if (ratio <= 80) { grade = 1; text = '주의 구간입니다'; }
      else if (ratio <= 90) { grade = 2; text = '위험 구간입니다'; }
      else { grade = 3; text = '매우 위험한 구간입니다'; }
      if (ratio >= 100) { grade = 3; text = '보증금과 선순위 채권이 시세를 넘습니다'; }

      if (rRes) { rRes.hidden = false; }
      if (rRatio) { rRatio.textContent = ratio.toFixed(1) + '%'; }
      if (rRoom) {
        rRoom.textContent = room >= 0
          ? '시세에서 보증금과 선순위를 빼면 ' + humanMan(room) + '이 남습니다'
          : '시세보다 ' + humanMan(Math.abs(room)) + '이 더 잡혀 있습니다';
      }
      if (rVerdict) {
        rVerdict.textContent = text;
        rVerdict.className = 'risk-verdict g' + grade;
      }
      if (rFill) {
        var pct = Math.max(2, Math.min(100, ratio / 120 * 100));
        rFill.style.width = pct + '%';
        rFill.style.background = grade === 0 ? '#2f8a5f' : grade === 1 ? '#c3a273' : grade === 2 ? '#b4713b' : '#8e2f22';
      }
    }
    risk.addEventListener('input', runRisk);
    runRisk();
  }

  /* ---------- 4) 간편 상담 문의 ----------------------------------------
     입력 내용을 복사한 뒤 카카오톡 채널을 새 창으로 엽니다.
     서버 전송은 하지 않습니다(정적 사이트). */
  function copyText(text) {
    var ok = false;
    try {
      var ta = document.createElement('textarea');
      ta.value = text;
      ta.setAttribute('readonly', 'readonly');
      ta.style.position = 'fixed';
      ta.style.left = '-9999px';
      document.body.appendChild(ta);
      ta.select();
      ta.setSelectionRange(0, text.length);
      ok = document.execCommand('copy');
      document.body.removeChild(ta);
    } catch (e) { ok = false; }
    if (!ok && navigator.clipboard && navigator.clipboard.writeText) {
      try { navigator.clipboard.writeText(text); ok = true; } catch (e2) { ok = false; }
    }
    return ok;
  }

  var form = document.querySelector('[data-inquiry]');
  if (form) {
    var toast = form.querySelector('[data-inquiry-toast]');
    form.addEventListener('submit', function (e) {
      e.preventDefault();
      var nameEl = form.querySelector('[name="name"]');
      var telEl = form.querySelector('[name="tel"]');
      var msgEl = form.querySelector('[name="message"]');
      var agreeEl = form.querySelector('[name="agree"]');
      var name = (nameEl.value || '').trim();
      var tel = (telEl.value || '').trim();
      var msg = (msgEl.value || '').trim();
      var digits = tel.replace(/[^0-9]/g, '');

      function warn(text) {
        if (!toast) { return; }
        toast.textContent = text;
        toast.className = 'inquiry-toast is-visible is-error';
      }

      if (!name) { warn('이름을 적어 주세요.'); nameEl.focus(); return; }
      if (digits.length < 9) { warn('연락처를 정확히 적어 주세요. (예: 010-0000-0000)'); telEl.focus(); return; }
      if (!msg) { warn('상담 내용을 적어 주세요. 단지·상가 이름이나 궁금한 점 한 줄이면 됩니다.'); msgEl.focus(); return; }
      if (agreeEl && !agreeEl.checked) { warn('개인정보 수집·이용에 동의해 주세요.'); agreeEl.focus(); return; }

      var body = '[동탄역한화명성부동산 간편 상담 문의]\n'
        + '이름 : ' + name + '\n'
        + '연락처 : ' + tel + '\n'
        + '내용 : ' + msg;

      // 팝업 차단을 피하려고 클릭 처리 안에서 먼저 창을 엽니다.
      var win = window.open('https://pf.kakao.com/_CGJZG', '_blank', 'noopener');
      var copied = copyText(body);

      if (toast) {
        toast.className = 'inquiry-toast is-visible';
        toast.textContent = copied
          ? '입력하신 내용을 복사했습니다. 열린 카카오톡 채널에서 붙여넣어 보내 주세요.'
          : '카카오톡 채널을 열었습니다. 아래 내용을 복사해 채널에 붙여넣어 보내 주세요.';
      }
      if (!win) {
        window.location.href = 'https://pf.kakao.com/_CGJZG';
      }
    });

    var openBtn = form.querySelector('[data-consent-open]');
    var modal = document.querySelector('[data-consent-modal]');
    if (openBtn && modal) {
      openBtn.addEventListener('click', function () {
        if (modal.showModal) { modal.showModal(); }
        else { modal.setAttribute('open', 'open'); }
      });
      var closeBtns = modal.querySelectorAll('[data-consent-close]');
      for (var c = 0; c < closeBtns.length; c++) {
        closeBtns[c].addEventListener('click', function () {
          if (modal.close) { modal.close(); } else { modal.removeAttribute('open'); }
        });
      }
    }
  }
  /* ---------- 5) 즐겨찾기 추가 안내 ------------------------------------
     브라우저가 자동 북마크 추가를 막아 두어, 현재 주소를 복사하고
     PC 단축키·모바일 메뉴 안내를 잠깐 띄웁니다. */
  var favBtns = document.querySelectorAll('[data-fav-add]');
  if (favBtns.length) {
    var favToast = document.createElement('div');
    favToast.className = 'fav-toast';
    favToast.setAttribute('role', 'status');
    favToast.setAttribute('aria-live', 'polite');
    document.body.appendChild(favToast);
    var favTimer = null;
    var favTouch = window.matchMedia ? window.matchMedia('(pointer: coarse)').matches : ('ontouchstart' in window);
    var favMac = /Mac|iPhone|iPad|iPod/i.test(navigator.platform || navigator.userAgent);
    var favGuide = favTouch
      ? '브라우저 메뉴(⋮ 또는 공유)에서 <b>북마크</b>나 <b>홈 화면에 추가</b>를 선택하세요.'
      : (favMac ? '<b>⌘ + D</b>를 눌러 즐겨찾기에 추가하세요.' : '<b>Ctrl + D</b>를 눌러 즐겨찾기에 추가하세요.');

    for (var fb = 0; fb < favBtns.length; fb++) {
      favBtns[fb].addEventListener('click', function () {
        var copied = copyText(window.location.href);
        favToast.innerHTML = '<strong>' + (copied ? '페이지 주소를 복사했습니다' : '즐겨찾기에 추가하세요') + '</strong>' + favGuide;
        favToast.className = 'fav-toast is-visible';
        clearTimeout(favTimer);
        favTimer = setTimeout(function () { favToast.className = 'fav-toast'; }, 6500);
      });
    }
  }
})();
