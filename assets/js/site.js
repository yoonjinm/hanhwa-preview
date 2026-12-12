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

  // 2026-12-04 — 모바일 하단 고정 상담 바 삭제에 따라 스크롤 표시 로직 제거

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

          // 'noopener'를 세 번째 인자로 넘기면 Chrome이 null을 돌려줍니다.
          // 창을 먼저 연 뒤 opener만 끊습니다(현재 탭 유지).
          var routeWin = window.open(routeUrl(kind, from), '_blank');
          if (routeWin) { routeWin.opener = null; }
        });
      }
    })(routeBoxes[r]);
  }
})();

/* ==========================================================================
   v3 보강 (2026-12-02) — 영업 상태 배지 · 중개보수 계산기 · 전세 위험 점검
   · 간편 상담 문의(메일 접수 — FormSubmit AJAX)
   서버 없이 브라우저에서만 계산합니다. 입력값은 어디에도 저장·전송하지 않습니다.
   ========================================================================== */
(function () {
  /* ---------- 1) 영업 상태 배지 ----------------------------------------
     월~토 09:00~20:00 (한국시간). 일요일 · 매월 둘째 주 월요일 · 넷째 주 토요일 휴무.
     대표님이 2026-12-02에 휴무일을 '일요일 · 매월 둘째 주 월요일 · 넷째 주 토요일'로 확정해 주셨습니다. */
  var CLOSED_MONDAY_NTH = 2;
  var CLOSED_SATURDAY_NTH = 4;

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
    if (p.weekday === 'Sat' && nth === CLOSED_SATURDAY_NTH) { return false; }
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
      if (txt) { txt.textContent = open ? '지금 상담 가능' : '영업 종료'; }
      el.setAttribute('title', open
        ? '월~토 09:00~20:00 상담 중입니다. 예약은 24시간 접수합니다.'
        : '지금은 상담 시간이 아닙니다(일요일 · 매월 둘째 주 월요일 · 넷째 주 토요일 휴무). 예약은 24시간 접수하고, 확인하는 대로 연락드립니다.');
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

  /* ---------- 3-1) 상가 예상 수익률 점검 (2026-12-02 전문가용) -----------
     상가 페이지(sangga.html #yield)와 계약 전 체크 상가 탭(check.html #commercial)이
     같은 계산기를 씁니다. [data-yield] 하나하나를 따로 묶어 계산하므로
     한 페이지에 여러 개가 있어도 서로 값을 섞지 않습니다.
     입력: 만원 단위 금액 + 대출금리(%) + 예상 연간 공실(0~12개월)
     계산: 실제 투자금 = 매매가 − 보증금 − 대출금 + 초기 부대비용
           순수익 = 연간 임대수익 − 공실 손실 − 대출이자 − 유지비용
     배분 바는 연간 임대수익(=100%)을 네 조각으로 나눠 보여 줍니다. */
  var ycalcs = document.querySelectorAll('[data-yield]');
  for (var yq = 0; yq < ycalcs.length; yq++) {
    (function (ycalc) {
    var YDEFAULT = { price: '80,000', deposit: '5,000', monthly: '300', loan: '30,000', rate: '4.5', cost: '0', upcost: '0', vac: '0' };
    var YKEYS = ['price', 'deposit', 'monthly', 'loan', 'rate', 'cost', 'upcost', 'vac'];
    var yIn = {};
    for (var yi = 0; yi < YKEYS.length; yi++) {
      yIn[YKEYS[yi]] = ycalc.querySelector('[data-in="' + YKEYS[yi] + '"]');
    }
    var yOutEl = {};
    var yOutNames = ['equity', 'surface', 'invest', 'income', 'interest', 'vacancy', 'upcost', 'net', 'monthly', 'vacLabel', 'note', 'status', 'bar'];
    for (var yo = 0; yo < yOutNames.length; yo++) {
      yOutEl[yOutNames[yo]] = ycalc.querySelector('[data-out="' + yOutNames[yo] + '"]');
    }
    var ySegs = {
      net: ycalc.querySelector('[data-bar="net"]'),
      interest: ycalc.querySelector('[data-bar="interest"]'),
      vacancy: ycalc.querySelector('[data-bar="vacancy"]'),
      cost: ycalc.querySelector('[data-bar="cost"]')
    };
    var yReset = ycalc.querySelector('[data-yield-reset]');
    var yBar = yOutEl.bar;

    function yNum(el) {
      if (!el) { return NaN; }
      var v = String(el.value).replace(/[^0-9.]/g, '');
      if (!v || v === '.') { return NaN; }
      return parseFloat(v);
    }

    function yMoney(v) {
      var neg = v < 0;
      var n = Math.round(Math.abs(v));
      return (neg ? '-' : '') + n.toLocaleString('ko-KR') + '만 원';
    }

    function yPct(v) {
      var r = Math.round(v * 100) / 100;
      return (Object.is(r, -0) ? 0 : r).toFixed(2) + '%';
    }

    function ySetValue(el, v) {
      if (el) { el.textContent = v; }
    }

    function yClear() {
      for (var i = 0; i < yOutNames.length; i++) {
        var el = yOutEl[yOutNames[i]];
        if (!el || yOutNames[i] === 'note' || yOutNames[i] === 'status' || yOutNames[i] === 'vacLabel') { continue; }
        if (yOutNames[i] === 'bar') { continue; }
        ySetValue(el, '—');
      }
      yPaintBar(0, 0, 0, 0);
      if (yOutEl.note) { yOutEl.note.hidden = true; }
    }

    function yPaintBar(a, b, c, d) {
      var parts = [['net', a], ['interest', b], ['vacancy', c], ['cost', d]];
      for (var i = 0; i < parts.length; i++) {
        var seg = ySegs[parts[i][0]];
        if (!seg) { continue; }
        seg.style.width = parts[i][1] + '%';
      }
    }

    function yRun() {
      var price = yNum(yIn.price);
      var mon = yNum(yIn.monthly);
      var vac = yNum(yIn.vac);
      vac = isNaN(vac) ? 0 : Math.max(0, Math.min(12, vac));

      if (yOutEl.vacLabel) { yOutEl.vacLabel.textContent = vac + '개월'; }
      if (yIn.vac) { yIn.vac.setAttribute('aria-valuetext', vac + '개월'); }

      if (isNaN(price) || price <= 0 || isNaN(mon)) { yClear(); return; }

      var dep = yNum(yIn.deposit); dep = isNaN(dep) ? 0 : dep;
      var loan = yNum(yIn.loan); loan = isNaN(loan) ? 0 : loan;
      var rate = yNum(yIn.rate); rate = isNaN(rate) ? 0 : rate;
      var cost = yNum(yIn.cost); cost = isNaN(cost) ? 0 : cost;
      var upcost = yNum(yIn.upcost); upcost = isNaN(upcost) ? 0 : upcost;

      var invest = price - dep - loan + cost;
      var income = mon * 12;
      var interest = loan * rate / 100;
      var vacLoss = mon * vac;
      var net = income - vacLoss - interest - upcost;
      var monthlyNet = net / 12;
      var surface = income / price * 100;
      var equity = invest > 0 ? net / invest * 100 : NaN;

      ySetValue(yOutEl.invest, yMoney(invest));
      ySetValue(yOutEl.income, yMoney(income));
      ySetValue(yOutEl.interest, interest > 0 ? yMoney(interest) : '없음');
      ySetValue(yOutEl.vacancy, vacLoss > 0 ? '-' + yMoney(vacLoss) : '없음');
      ySetValue(yOutEl.upcost, upcost > 0 ? '-' + yMoney(upcost) : '없음');
      ySetValue(yOutEl.net, yMoney(net));
      ySetValue(yOutEl.monthly, yMoney(monthlyNet));
      ySetValue(yOutEl.surface, yPct(surface));
      ySetValue(yOutEl.equity, isNaN(equity) ? '—' : yPct(equity));
      if (yOutEl.equity) {
        yOutEl.equity.className = 'yout-card__v' + (!isNaN(equity) && equity < 0 ? ' is-negative' : '');
      }

      /* 배분 바: 연간 임대수익 기준. 비용이 임대수익을 넘으면 지출 3항목 비율로 보여 줍니다. */
      var note = '';
      var barShare = [0, 0, 0, 0];
      if (income <= 0) {
        note = '월 임대료를 넣으면 연간 임대수익 배분이 표시됩니다.';
      } else if (net >= 0) {
        barShare = [net / income * 100, interest / income * 100, vacLoss / income * 100, upcost / income * 100];
      } else {
        var spend = interest + vacLoss + upcost;
        if (spend > 0) {
          barShare = [0, interest / spend * 100, vacLoss / spend * 100, upcost / spend * 100];
        }
        note = '대출이자·공실 손실·유지비용이 연간 임대수익보다 큽니다. 순수익이 마이너스입니다.';
      }
      yPaintBar(barShare[0], barShare[1], barShare[2], barShare[3]);
      if (invest <= 0) {
        note = '실제 투자금이 0 이하입니다. 보증금·대출금·초기 부대비용을 확인해 주세요.';
      }
      if (yOutEl.note) {
        yOutEl.note.hidden = !note;
        yOutEl.note.textContent = note;
      }

      if (yBar) {
        yBar.setAttribute('aria-label',
          '연간 임대수익 배분 — 순수익 ' + Math.round(barShare[0]) + '%, ' +
          '대출이자 ' + Math.round(barShare[1]) + '%, ' +
          '공실 손실 ' + Math.round(barShare[2]) + '%, ' +
          '유지비용 ' + Math.round(barShare[3]) + '%');
      }
    }

    /* 공실 슬라이더 채움 표시 */
    function yFillTrack() {
      if (!yIn.vac) { return; }
      var max = parseFloat(yIn.vac.max) || 12;
      var v = parseFloat(yIn.vac.value) || 0;
      yIn.vac.style.setProperty('--yfill', (v / max * 100) + '%');
    }

    /* 금액 입력: 숫자만, 입력이 끝나면 천 단위 쉼표 */
    var yMoneyKeys = ['price', 'deposit', 'monthly', 'loan', 'cost', 'upcost'];
    for (var mk = 0; mk < yMoneyKeys.length; mk++) {
      (function (el) {
        if (!el) { return; }
        el.addEventListener('input', function () {
          var clean = el.value.replace(/[^0-9]/g, '');
          if (clean === el.value) { return; }
          /* 쉼표를 지워도 커서가 숫자 사이에 그대로 있도록 자리를 되돌립니다. */
          var pos = el.selectionStart;
          var digitsBefore = el.value.slice(0, pos).replace(/[^0-9]/g, '').length;
          el.value = clean;
          try { el.setSelectionRange(digitsBefore, digitsBefore); } catch (err) {}
        });
        el.addEventListener('blur', function () {
          var n = yNum(el);
          el.value = isNaN(n) ? '' : n.toLocaleString('ko-KR');
          yRun();
        });
      })(yIn[yMoneyKeys[mk]]);
    }
    if (yIn.rate) {
      yIn.rate.addEventListener('input', function () {
        var clean = yIn.rate.value.replace(/[^0-9.]/g, '').replace(/(\..*)\./g, '$1');
        if (clean !== yIn.rate.value) { yIn.rate.value = clean; }
      });
    }

    ycalc.addEventListener('input', function (e) {
      if (e.target === yIn.vac) { yFillTrack(); }
      yRun();
    });

    if (yReset) {
      yReset.addEventListener('click', function () {
        for (var i = 0; i < YKEYS.length; i++) {
          if (yIn[YKEYS[i]]) { yIn[YKEYS[i]].value = YDEFAULT[YKEYS[i]]; }
        }
        yFillTrack();
        yRun();
        if (yOutEl.status) {
          yOutEl.status.textContent = '기본값으로 되돌렸습니다.';
          window.setTimeout(function () { if (yOutEl.status) { yOutEl.status.textContent = ''; } }, 2600);
        }
      });
    }

    yFillTrack();
    yRun();
    })(ycalcs[yq]);
  }

  /* ---------- 3-2) 상담 사례 분야 필터 ---------------------------------- */
  var caseFilter = document.querySelector('[data-case-filter]');
  if (caseFilter) {
    var caseCards = document.querySelectorAll('.case-card');
    var caseGrid = document.querySelector('.cases-grid');
    var caseSeen = {};
    for (var ci = 0; ci < caseCards.length; ci++) {
      var ccat = caseCards[ci].getAttribute('data-cat');
      if (!ccat || caseSeen[ccat]) { continue; }
      caseSeen[ccat] = 1;
      var cbtn = document.createElement('button');
      cbtn.type = 'button';
      cbtn.setAttribute('data-case-cat', ccat);
      cbtn.setAttribute('aria-pressed', 'false');
      cbtn.textContent = caseCards[ci].getAttribute('data-cat-label') || ccat;
      caseFilter.appendChild(cbtn);
    }
    caseFilter.addEventListener('click', function (e) {
      var btn = e.target.closest ? e.target.closest('button') : null;
      if (!btn || !caseFilter.contains(btn)) { return; }
      var cat = btn.getAttribute('data-case-cat');
      var btns = caseFilter.querySelectorAll('button');
      for (var bi = 0; bi < btns.length; bi++) {
        btns[bi].setAttribute('aria-pressed', btns[bi] === btn ? 'true' : 'false');
      }
      var shown = 0;
      for (var ki = 0; ki < caseCards.length; ki++) {
        var keep = cat === 'all' || caseCards[ki].getAttribute('data-cat') === cat;
        caseCards[ki].classList.toggle('is-hidden', !keep);
        if (keep) { shown++; }
      }
      if (caseGrid) { caseGrid.classList.toggle('is-single', shown === 1); }
    });
  }

  /* ---------- 4) 간편 상담 문의 ----------------------------------------
     작성한 내용을 FormSubmit(AJAX)으로 메일 접수합니다(2026-12-09).
     서버를 두지 않고 정적 사이트에서 바로 발송합니다. */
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

  /* 접수 일시 — 한국 시간 기준 'YYYY-MM-DD HH:MM' */
  function seoulStamp() {
    try {
      return new Intl.DateTimeFormat('sv-SE', {
        timeZone: 'Asia/Seoul',
        year: 'numeric', month: '2-digit', day: '2-digit',
        hour: '2-digit', minute: '2-digit', hour12: false
      }).format(new Date()).replace(/\s+/g, ' ').trim();
    } catch (e) {
      var d = new Date(Date.now() + (new Date().getTimezoneOffset() + 540) * 60000);
      var pad = function (n) { return (n < 10 ? '0' : '') + n; };
      return d.getUTCFullYear() + '-' + pad(d.getUTCMonth() + 1) + '-' + pad(d.getUTCDate())
        + ' ' + pad(d.getUTCHours()) + ':' + pad(d.getUTCMinutes());
    }
  }

  var form = document.querySelector('[data-inquiry]');
  if (form) {
    var toast = form.querySelector('[data-inquiry-toast]');
    var submitBtn = form.querySelector('.inquiry-submit');
    var INQUIRY_ENDPOINT = 'https://formsubmit.co/ajax/myeongseong23@naver.com';
    var sending = false;

    form.addEventListener('submit', function (e) {
      e.preventDefault();
      if (sending) { return; }

      var nameEl = form.querySelector('[name="name"]');
      var telEl = form.querySelector('[name="tel"]');
      var msgEl = form.querySelector('[name="message"]');
      var agreeEl = form.querySelector('[name="agree"]');
      var agreeIntlEl = form.querySelector('[name="agree_intl"]');
      var name = (nameEl.value || '').trim();
      var tel = (telEl.value || '').trim();
      var msg = (msgEl.value || '').trim();
      var digits = tel.replace(/[^0-9]/g, '');

      function warn(text, el) {
        if (toast) {
          toast.textContent = text;
          toast.className = 'inquiry-toast is-visible is-error';
        }
        if (el && el.focus) { el.focus(); }
      }

      if (!name) { warn('이름을 적어 주세요.', nameEl); return; }
      if (digits.length < 9) { warn('연락처를 정확히 적어 주세요. (예: 010-0000-0000)', telEl); return; }
      if (!msg) { warn('상담 내용을 적어 주세요. 단지·상가 이름이나 궁금한 점 한 줄이면 됩니다.', msgEl); return; }
      if (agreeEl && !agreeEl.checked) { warn('개인정보 수집·이용에 동의해 주세요.', agreeEl); return; }
      if (agreeIntlEl && !agreeIntlEl.checked) { warn('개인정보 국외 이전(상담 내용 전달)에 동의해 주세요.', agreeIntlEl); return; }

      var subject = '[한화명성부동산] 간편 상담 - ' + name;
      var body = '[동탄역한화명성부동산 간편 상담 문의]\n'
        + '이름 : ' + name + '\n'
        + '연락처 : ' + tel + '\n'
        + '내용 : ' + msg;
      var mailHref = 'mailto:myeongseong23@naver.com?subject=' + encodeURIComponent(subject)
        + '&body=' + encodeURIComponent(body);

      var payload = {
        '_subject': subject,
        '_template': 'table',
        '_captcha': 'false',
        '접수 구분': '간편 상담 문의',
        '성함': name,
        '연락처': tel,
        '상담 내용': msg,
        '개인정보 수집·이용 동의': '동의함',
        '개인정보 국외 이전 동의': '동의함',
        '접수 일시': seoulStamp()
      };

      sending = true;
      var original = submitBtn ? submitBtn.innerHTML : '';
      if (submitBtn) { submitBtn.disabled = true; submitBtn.textContent = '전송 중...'; }
      if (toast) { toast.className = 'inquiry-toast'; toast.textContent = ''; }

      var settled = false;
      var timer = setTimeout(function () {
        if (!settled) { settled = true; fail(); }
      }, 15000);

      function restore() {
        sending = false;
        if (submitBtn) { submitBtn.disabled = false; submitBtn.innerHTML = original; }
      }
      function done() {
        if (settled) { return; }
        settled = true;
        clearTimeout(timer);
        restore();
        form.reset();
        if (toast) {
          toast.className = 'inquiry-toast is-visible';
          toast.textContent = '상담 신청이 접수되었습니다. 빠른 시간 내 연락드리겠습니다.';
        }
      }
      function fail() {
        if (settled) { return; }
        settled = true;
        clearTimeout(timer);
        restore();
        copyText(body);
        if (toast) {
          toast.className = 'inquiry-toast is-visible is-error';
          toast.innerHTML = '지금은 신청을 보내지 못했습니다. 작성하신 내용은 복사해 두었습니다. '
            + '<a href="' + mailHref + '" style="color:inherit;text-decoration:underline">메일로 보내기</a>'
            + '를 눌러 보내 주시거나 전화 031-378-7171로 연락 주세요.';
        }
      }

      fetch(INQUIRY_ENDPOINT, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', 'Accept': 'application/json' },
        body: JSON.stringify(payload)
      }).then(function (res) {
        return res.json().then(function (data) { return { ok: res.ok, data: data }; })
          .catch(function () { return { ok: res.ok, data: {} }; });
      }).then(function (r) {
        var ok = r.ok && r.data && (r.data.ok === true || String(r.data.success).toLowerCase() === 'true');
        if (ok) { done(); } else { fail(); }
      })['catch'](function () { fail(); });
    });


    var openBtns = form.querySelectorAll('[data-consent-open]');
    var modal = document.querySelector('[data-consent-modal]');
    if (openBtns.length && modal) {
      for (var ob = 0; ob < openBtns.length; ob++) {
        openBtns[ob].addEventListener('click', function () {
          if (modal.showModal) { modal.showModal(); }
          else { modal.setAttribute('open', 'open'); }
        });
      }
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

/* ==========================================================================
   v6 (2026-12-02) — 계약 전 체크 페이지(탭·중개보수·안전도 게이지)
   · 상담예약 페이지의 상담 유형 선택 + 간편 문의 폼
   계산은 브라우저에서만 하고 입력값은 어디에도 저장·전송하지 않습니다.
   ========================================================================== */
(function () {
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

  function man(n) {
    n = Math.round(n);
    if (n >= 10000) {
      var eok = Math.floor(n / 10000);
      var rest = n % 10000;
      return eok + '억' + (rest ? ' ' + rest.toLocaleString('ko-KR') + '만' : '') + ' 원';
    }
    return n.toLocaleString('ko-KR') + '만 원';
  }

  function won(n) { return Math.round(n).toLocaleString('ko-KR') + '원'; }

  function num(el) {
    if (!el) { return NaN; }
    var v = String(el.value).replace(/[^0-9.]/g, '');
    if (!v) { return NaN; }
    return parseFloat(v);
  }

  /* ---------- 1) 계약 전 체크: 아파트 / 상가 탭 ------------------------ */
  var tabBtns = document.querySelectorAll('[data-ck-tab]');
  if (tabBtns.length) {
    var panels = document.querySelectorAll('[data-ck-panel]');
    var pickTab = function (key) {
      for (var i = 0; i < tabBtns.length; i++) {
        var on = tabBtns[i].getAttribute('data-ck-tab') === key;
        tabBtns[i].classList.toggle('is-active', on);
        tabBtns[i].setAttribute('aria-selected', on ? 'true' : 'false');
        tabBtns[i].tabIndex = on ? 0 : -1;
      }
      for (var j = 0; j < panels.length; j++) {
        panels[j].hidden = panels[j].getAttribute('data-ck-panel') !== key;
      }
    };
    for (var t = 0; t < tabBtns.length; t++) {
      tabBtns[t].addEventListener('click', function () {
        pickTab(this.getAttribute('data-ck-tab'));
      });
      tabBtns[t].addEventListener('keydown', function (e) {
        if (e.key !== 'ArrowRight' && e.key !== 'ArrowLeft') { return; }
        e.preventDefault();
        var idx = Array.prototype.indexOf.call(tabBtns, this);
        var next = e.key === 'ArrowRight' ? (idx + 1) % tabBtns.length : (idx - 1 + tabBtns.length) % tabBtns.length;
        tabBtns[next].focus();
        pickTab(tabBtns[next].getAttribute('data-ck-tab'));
      });
    }

    /* 앵커로 들어올 때(#commercial = 상가 탭의 상가 예상 수익률 점검) 해당 탭을 엽니다. */
    var tabByHash = { apt: 'apt', sng: 'sng', commercial: 'sng', yield: 'sng' };
    var openTabFromHash = function () {
      var key = tabByHash[(location.hash || '').replace('#', '')];
      if (!key) { return; }
      pickTab(key);
      var target = document.getElementById((location.hash || '').replace('#', ''));
      if (target) {
        window.setTimeout(function () {
          if (target.scrollIntoView) { target.scrollIntoView({ block: 'start' }); }
        }, 0);
      }
    };
    openTabFromHash();
    window.addEventListener('hashchange', openTabFromHash);
  }

  /* ---------- 2) 중개보수(복비) 계산 ----------------------------------
     경기도 주택 중개보수 조례 상한요율 · 주택 외(상가·건물) 0.9% 이내. */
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

  var feeCards = document.querySelectorAll('[data-fee]');
  for (var fc = 0; fc < feeCards.length; fc++) {
    (function (card) {
      var kind = card.querySelector('[data-fee-type][aria-pressed="true"]').getAttribute('data-fee-type');
      var segBtns = card.querySelectorAll('[data-fee-type]');
      var fieldAmount = card.querySelector('[data-fee-field="amount"]');
      var fieldMonthly = card.querySelector('[data-fee-field="monthly"]');
      var result = card.querySelector('[data-fee-result]');
      var outAmount = card.querySelector('[data-out="amount"]');
      var outRate = card.querySelector('[data-out="rate"]');
      var outFee = card.querySelector('[data-out="fee"]');
      var outVat = card.querySelector('[data-out="vat"]');
      var outTag = card.querySelector('[data-out="tag"]');

      function setKind(next) {
        kind = next;
        for (var i = 0; i < segBtns.length; i++) {
          segBtns[i].setAttribute('aria-pressed', segBtns[i].getAttribute('data-fee-type') === kind ? 'true' : 'false');
        }
        var monthly = kind === 'wolse';
        if (fieldAmount) { fieldAmount.hidden = monthly; }
        if (fieldMonthly) { fieldMonthly.hidden = !monthly; }
        run();
      }

      function run() {
        var amountMan = NaN;
        var note = '';
        var sangga = kind === 'sangsale' || kind === 'sanglea';

        if (kind === 'wolse') {
          var dep = num(card.querySelector('[data-fee-in="deposit"]'));
          var mon = num(card.querySelector('[data-fee-in="monthly"]'));
          if (isNaN(dep) && isNaN(mon)) { hide(); return; }
          dep = isNaN(dep) ? 0 : dep;
          mon = isNaN(mon) ? 0 : mon;
          amountMan = dep + mon * 100;
          if (amountMan > 0 && amountMan < 5000) {
            amountMan = dep + mon * 70;
            note = ' · 5천만 원 미만이라 월세 × 70으로 환산';
          }
        } else {
          amountMan = num(card.querySelector('[data-fee-in="amount"]'));
          if (isNaN(amountMan) || amountMan <= 0) { hide(); return; }
        }

        var rate, cap = null;
        if (sangga) {
          rate = 0.009;
        } else {
          var row = pickRate(kind === 'sale' ? RATE.sale : RATE.rent, amountMan);
          rate = row[2];
          cap = row[3];
        }

        var fee = amountMan * rate;
        var capped = false;
        if (cap !== null && fee > cap) { fee = cap; capped = true; }

        if (result) { result.hidden = false; }
        if (outAmount) { outAmount.textContent = man(amountMan) + note; }
        if (outRate) { outRate.textContent = (rate * 100).toFixed(1).replace(/\.0$/, '') + '%'; }
        if (outFee) { outFee.textContent = won(fee * 10000); }
        if (outVat) { outVat.textContent = won(fee * 10000 * 1.1); }
        if (outTag) {
          outTag.textContent = sangga ? '상가·건물은 0.9% 이내에서 협의합니다.'
            : (capped ? '한도액이 적용된 금액입니다.' : '경기도 조례 상한요율 기준입니다.');
        }
      }

      function hide() {
        if (result) { result.hidden = true; }
      }

      for (var i = 0; i < segBtns.length; i++) {
        segBtns[i].addEventListener('click', function () {
          setKind(this.getAttribute('data-fee-type'));
        });
      }
      card.addEventListener('input', run);
      var runBtn = card.querySelector('[data-fee-run]');
      if (runBtn) {
        runBtn.addEventListener('click', function () {
          run();
          if (result && !result.hidden) {
            result.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
          }
        });
      }
    })(feeCards[fc]);
  }

  /* ---------- 3) 전세·임차보증금 안전도 게이지 ------------------------ */
  var riskCards = document.querySelectorAll('[data-risk]');
  for (var rc = 0; rc < riskCards.length; rc++) {
    (function (card) {
      var kind = card.getAttribute('data-risk-kind') || 'apt';
      var price = card.querySelector('[data-risk-in="price"]');
      var loan = card.querySelector('[data-risk-in="loan"]');
      var dep = card.querySelector('[data-risk-in="deposit"]');
      var verdict = card.querySelector('[data-risk-verdict]');
      var room = card.querySelector('[data-risk-room]');
      var pin = card.querySelector('[data-risk-pin]');
      var idle = verdict ? verdict.textContent : '';

      function runRisk() {
        var p = num(price), l = num(loan), d = num(dep);
        l = isNaN(l) ? 0 : l;
        if (isNaN(p) || p <= 0 || isNaN(d)) {
          if (pin) { pin.classList.remove('is-on'); }
          if (verdict) { verdict.textContent = idle; verdict.className = 'ck-verdict'; }
          if (room) { room.textContent = ''; }
          return;
        }
        var ratio = (d + l) / p * 100;
        var left = p - d - l;
        var grade, text;
        if (ratio <= 70) { grade = 0; text = '안전 구간입니다'; }
        else if (ratio <= 80) { grade = 1; text = '주의 구간입니다'; }
        else if (ratio <= 90) { grade = 2; text = '위험 구간입니다'; }
        else { grade = 3; text = '위험 90% 초과 · 매우 위험한 구간입니다'; }

        if (pin) {
          pin.style.left = Math.max(0, Math.min(100, ratio / 110 * 100)) + '%';
          pin.classList.add('is-on');
        }
        if (verdict) {
          verdict.textContent = (kind === 'sng' ? '보증금 비율 ' : '전세가율 ') + ratio.toFixed(1) + '% · ' + text;
          verdict.className = 'ck-verdict g' + grade;
        }
        if (room) {
          room.textContent = left >= 0
            ? '시세에서 보증금과 선순위를 빼면 ' + man(left) + '이 남습니다'
            : '시세보다 ' + man(Math.abs(left)) + '이 더 잡혀 있습니다';
        }
      }

      card.addEventListener('input', runRisk);
      runRisk();
    })(riskCards[rc]);
  }

  /* ---------- 4) 상담예약: 상담 유형 선택 + 간편 문의 ----------------- */
  var cform = document.querySelector('[data-consult-form]');
  if (cform) {
    var typeSel = cform.querySelector('[name="type"]');
    var ctoast = cform.querySelector('[data-consult-toast]');
    var picks = document.querySelectorAll('[data-consult-pick]');
    var applyBox = document.getElementById('apply');

    function warn(text) {
      if (!ctoast) { return; }
      ctoast.textContent = text;
      ctoast.className = 'inquiry-toast is-visible is-error';
    }

    for (var pk = 0; pk < picks.length; pk++) {
      picks[pk].addEventListener('click', function () {
        var val = this.getAttribute('data-consult-pick');
        if (typeSel) { typeSel.value = val; }
        for (var k = 0; k < picks.length; k++) {
          var card = picks[k].parentNode;
          while (card && !(card.classList && card.classList.contains('card--route'))) { card = card.parentNode; }
          if (card) { card.classList.toggle('is-picked', picks[k] === this); }
        }
        if (applyBox) { applyBox.scrollIntoView({ behavior: 'smooth', block: 'start' }); }
        var nameField = cform.querySelector('[name="name"]');
        if (nameField) { setTimeout(function () { nameField.focus({ preventScroll: true }); }, 420); }
      });
    }

    if (typeSel) {
      typeSel.addEventListener('change', function () {
        for (var k = 0; k < picks.length; k++) {
          var card2 = picks[k].parentNode;
          while (card2 && !(card2.classList && card2.classList.contains('card--route'))) { card2 = card2.parentNode; }
          if (card2) { card2.classList.toggle('is-picked', picks[k].getAttribute('data-consult-pick') === typeSel.value); }
        }
      });
    }

    cform.addEventListener('submit', function (e) {
      e.preventDefault();
      var nameEl = cform.querySelector('[name="name"]');
      var telEl = cform.querySelector('[name="tel"]');
      var msgEl = cform.querySelector('[name="message"]');
      var agreeEl = cform.querySelector('[name="agree"]');
      var name = (nameEl.value || '').trim();
      var tel = (telEl.value || '').trim();
      var msg = (msgEl.value || '').trim();
      var type = typeSel ? typeSel.value : '';
      var digits = tel.replace(/[^0-9]/g, '');

      if (!name) { warn('이름을 적어 주세요.'); nameEl.focus(); return; }
      if (digits.length < 9) { warn('연락처를 정확히 적어 주세요. (예: 010-0000-0000)'); telEl.focus(); return; }
      if (!msg) { warn('상담 내용을 한 줄만 적어 주세요. 단지·상가 이름이나 궁금한 점이면 됩니다.'); msgEl.focus(); return; }
      if (agreeEl && !agreeEl.checked) { warn('개인정보 수집·이용에 동의해 주세요.'); agreeEl.focus(); return; }

      var body = '[동탄역한화명성부동산 상담 예약 문의]\n'
        + '상담 유형 : ' + type + '\n'
        + '이름 : ' + name + '\n'
        + '연락처 : ' + tel + '\n'
        + '내용 : ' + msg;

      var win = window.open('https://open.kakao.com/o/sZyjerOf', '_blank');
      if (win) { win.opener = null; }
      var copied = copyText(body);

      if (ctoast) {
        ctoast.className = 'inquiry-toast is-visible';
        ctoast.textContent = copied
          ? '입력하신 내용을 복사했습니다. 열린 카카오톡 대화창에서 붙여넣어 보내 주세요.'
          : '카카오톡 대화창을 열었습니다. 적어 주신 내용을 붙여넣어 보내 주세요.';
      }
    });

    var openBtn2 = cform.querySelector('[data-consent-open]');
    if (openBtn2 && document.querySelector('[data-consent-modal]')) {
      var modal2 = document.querySelector('[data-consent-modal]');
      openBtn2.addEventListener('click', function () {
        if (modal2.showModal) { modal2.showModal(); } else { modal2.setAttribute('open', 'open'); }
      });
      var closes2 = modal2.querySelectorAll('[data-consent-close]');
      for (var c2 = 0; c2 < closes2.length; c2++) {
        closes2[c2].addEventListener('click', function () {
          if (modal2.close) { modal2.close(); } else { modal2.removeAttribute('open'); }
        });
      }
    }
  }
})();

/* ---------- 고객이 전해온 감사 메시지 갤러리 (2026-12-02 신설) ----------
   1) '전체 보기' 토글로 나머지 사진을 펼치고 접습니다.
   2) 사진을 누르면 라이트박스로 크게 띄우고, 이전·다음·ESC·바깥 클릭·좌우 넘기기를 지원합니다. */
(function () {
  var gallery = document.querySelector('[data-thanks-gallery]');
  if (!gallery) { return; }

  var grid = gallery.querySelector('.thanks__grid');
  var items = [].slice.call(gallery.querySelectorAll('[data-thanks-item]'));
  if (!items.length) { return; }
  var total = items.length;

  /* ---- 더보기 / 접기 ---- */
  var toggle = gallery.querySelector('[data-thanks-toggle]');
  var toggleLabel = gallery.querySelector('[data-thanks-toggle-label]');
  var expandedText = toggleLabel ? toggleLabel.textContent : '';
  if (toggle) {
    toggle.addEventListener('click', function () {
      var isOpen = toggle.getAttribute('aria-expanded') === 'true';
      var i, el;
      if (!isOpen) {
        for (i = 0; i < items.length; i++) {
          el = items[i];
          if (el.hasAttribute('data-extra')) {
            el.removeAttribute('hidden');
            el.classList.add('is-in');
          }
        }
        toggle.setAttribute('aria-expanded', 'true');
        if (toggleLabel) { toggleLabel.textContent = '접기'; }
        /* 펼친 사진이 화면에 들어오도록 살짝 이동 */
        var firstExtra = gallery.querySelector('[data-extra]');
        if (firstExtra) {
          var top = firstExtra.getBoundingClientRect().top + window.scrollY - 90;
          window.scrollTo({ top: top, behavior: 'smooth' });
        }
      } else {
        for (i = 0; i < items.length; i++) {
          el = items[i];
          if (el.hasAttribute('data-extra')) {
            el.setAttribute('hidden', '');
            el.classList.remove('is-in');
          }
        }
        toggle.setAttribute('aria-expanded', 'false');
        if (toggleLabel) { toggleLabel.textContent = expandedText; }
        var head = gallery.querySelector('.thanks__head');
        if (head) {
          var t2 = head.getBoundingClientRect().top + window.scrollY - 90;
          window.scrollTo({ top: t2, behavior: 'smooth' });
        }
      }
    });
  }

  /* ---- 라이트박스 ---- */
  var lb = document.querySelector('[data-thanks-lightbox]');
  if (!lb) { return; }
  var lbImg = lb.querySelector('[data-lb-img]');
  var lbCount = lb.querySelector('[data-lb-count]');
  var btnClose = lb.querySelector('[data-lb-close]');
  var btnPrev = lb.querySelector('[data-lb-prev]');
  var btnNext = lb.querySelector('[data-lb-next]');
  var visible = [];
  var cur = 0;
  var lastFocus = null;

  function collect() {
    /* 접힌 상태에서도 전체 65장을 그대로 넘겨 볼 수 있게 합니다. */
    visible = items;
  }

  function show(i) {
    if (!visible.length) { return; }
    cur = (i + visible.length) % visible.length;
    var img = visible[cur].querySelector('img');
    lbImg.src = img.getAttribute('src');
    lbImg.alt = img.getAttribute('alt') || '';
    if (lbCount) { lbCount.textContent = (cur + 1) + ' / ' + visible.length; }
  }

  function open(i) {
    collect();
    lastFocus = document.activeElement;
    show(i);
    lb.removeAttribute('hidden');
    document.body.classList.add('thanks-lb-open');
    if (btnClose) { btnClose.focus(); }
  }

  function close() {
    lb.setAttribute('hidden', '');
    document.body.classList.remove('thanks-lb-open');
    lbImg.removeAttribute('src');
    if (lastFocus && lastFocus.focus) { lastFocus.focus(); }
  }

  gallery.addEventListener('click', function (e) {
    var card = e.target.closest ? e.target.closest('[data-thanks-item]') : null;
    if (!card) { return; }
    collect();
    open(visible.indexOf(card));
  });

  btnClose.addEventListener('click', close);
  btnPrev.addEventListener('click', function () { show(cur - 1); });
  btnNext.addEventListener('click', function () { show(cur + 1); });

  /* 바깥(어두운 배경)을 누르면 닫기 */
  lb.addEventListener('click', function (e) {
    if (e.target === lb) { close(); }
  });

  document.addEventListener('keydown', function (e) {
    if (lb.hasAttribute('hidden')) { return; }
    if (e.key === 'Escape') { close(); }
    else if (e.key === 'ArrowLeft') { show(cur - 1); }
    else if (e.key === 'ArrowRight') { show(cur + 1); }
    else if (e.key === 'Tab') {
      /* 라이트박스 안에서만 초점이 돌도록 */
      var focusables = [btnClose, btnPrev, btnNext];
      var idx = focusables.indexOf(document.activeElement);
      e.preventDefault();
      var next = (idx + (e.shiftKey ? -1 : 1) + focusables.length) % focusables.length;
      focusables[next].focus();
    }
  });

  /* 모바일 좌우 넘기기 */
  var startX = null;
  lb.addEventListener('touchstart', function (e) {
    if (e.touches.length === 1) { startX = e.touches[0].clientX; }
  }, { passive: true });
  lb.addEventListener('touchend', function (e) {
    if (startX === null) { return; }
    var dx = (e.changedTouches[0].clientX || 0) - startX;
    startX = null;
    if (Math.abs(dx) < 45) { return; }
    show(dx > 0 ? cur - 1 : cur + 1);
  }, { passive: true });
})();

/* ==========================================================================
   v7 (2026-12-03) — 계약 전 체크: 4대 계산기(탭 전환) · 대출 상환 · 취득비용
   계산은 브라우저에서만 하고 입력값은 어디에도 저장·전송하지 않습니다.
   ========================================================================== */
(function () {
  function digits(v) { return String(v === undefined || v === null ? '' : v).replace(/[^0-9.]/g, ''); }
  function num(el) {
    if (!el) { return NaN; }
    var v = digits(el.value);
    return v ? parseFloat(v) : NaN;
  }
  function won(n) { return Math.round(n).toLocaleString('ko-KR') + '원'; }
  function eokMan(wonValue) {
    var m = Math.round(wonValue / 10000);
    if (m >= 10000) {
      var eok = Math.floor(m / 10000);
      var rest = m % 10000;
      return eok + '억' + (rest ? ' ' + rest.toLocaleString('ko-KR') + '만' : '') + ' 원';
    }
    return m.toLocaleString('ko-KR') + '만 원';
  }
  function commaOnBlur(el) {
    if (!el) { return; }
    el.addEventListener('blur', function () {
      var v = digits(el.value);
      if (!v) { return; }
      var f = parseFloat(v);
      if (!isNaN(f)) { el.value = f.toLocaleString('ko-KR'); }
    });
    el.addEventListener('focus', function () {
      try { el.select(); } catch (e) {}
    });
  }

  /* ---------- 1) 계산기 선택 (중개보수 · 대출 · 취득비용) ---------------- */
  var pickBtns = document.querySelectorAll('[data-calc-tab]');
  var calcPanels = document.querySelectorAll('[data-calc-panel]');
  if (pickBtns.length && calcPanels.length) {
    var pickCalc = function (key) {
      for (var i = 0; i < pickBtns.length; i++) {
        var on = pickBtns[i].getAttribute('data-calc-tab') === key;
        pickBtns[i].classList.toggle('is-active', on);
        pickBtns[i].setAttribute('aria-pressed', on ? 'true' : 'false');
      }
      for (var j = 0; j < calcPanels.length; j++) {
        calcPanels[j].hidden = calcPanels[j].getAttribute('data-calc-panel') !== key;
      }
    };
    for (var p = 0; p < pickBtns.length; p++) {
      pickBtns[p].addEventListener('click', function () {
        pickCalc(this.getAttribute('data-calc-tab'));
      });
    }
    var calcHash = {
      '#calcpanel-fee': 'fee', '#calcpanel-loan': 'loan', '#calcpanel-tax': 'tax',
      '#calculators': 'fee', '#calc-loan': 'loan', '#calc-tax': 'tax'
    };
    if (calcHash[location.hash]) { pickCalc(calcHash[location.hash]); }
  }

  /* ---------- 2) 중개보수: 금액 쉼표 · 상가 임대차 환산보증금 안내 ------ */
  var feeIns = document.querySelectorAll('[data-fee-in]');
  for (var fi = 0; fi < feeIns.length; fi++) { commaOnBlur(feeIns[fi]); }

  var feeTypeBtns = document.querySelectorAll('[data-fee-type]');
  for (var fb = 0; fb < feeTypeBtns.length; fb++) {
    feeTypeBtns[fb].addEventListener('click', function () {
      var k = this.getAttribute('data-fee-type');
      var card = this.parentNode ? this.parentNode.closest('[data-fee]') : null;
      var hint = card ? card.querySelector('[data-fee-hint]') : null;
      if (hint) { hint.hidden = !(k === 'sangsale' || k === 'sanglea'); }
    });
  }

  /* ---------- 3) 대출 상환 계산 ----------------------------------------- */
  var loanCards = document.querySelectorAll('[data-loan]');
  for (var lc = 0; lc < loanCards.length; lc++) {
    (function (card) {
      var amountEl = card.querySelector('[data-loan-in="amount"]');
      var rateEl = card.querySelector('[data-loan-in="rate"]');
      var yearsEl = card.querySelector('[data-loan-in="years"]');
      var typeBtns = card.querySelectorAll('[data-loan-type]');
      var presets = card.querySelectorAll('[data-loan-preset]');
      var box = card.querySelector('[data-loan-result]');
      var outFirst = card.querySelector('[data-out="loan-first"]');
      var outAvg = card.querySelector('[data-out="loan-avg"]');
      var outInt = card.querySelector('[data-out="loan-interest"]');
      var outTotal = card.querySelector('[data-out="loan-total"]');
      var outMix = card.querySelector('[data-out="loan-mix"]');
      var runBtn = card.querySelector('[data-loan-run]');
      var kind = 'equal';

      commaOnBlur(amountEl);

      function setType(next) {
        kind = next;
        for (var i = 0; i < typeBtns.length; i++) {
          typeBtns[i].setAttribute('aria-pressed', typeBtns[i].getAttribute('data-loan-type') === kind ? 'true' : 'false');
        }
      }

      function hide() { if (box) { box.hidden = true; } }

      function run() {
        var man = num(amountEl);
        var rate = num(rateEl);
        var years = yearsEl ? parseFloat(yearsEl.value) : 30;
        if (isNaN(man) || man <= 0 || isNaN(rate) || rate < 0 || !years) { hide(); return; }

        var principal = man * 10000;
        var i = rate / 100 / 12;
        var n = Math.round(years * 12);
        var first, avg, total, interest, firstPrincipal, firstInterest;

        if (i === 0) {
          firstPrincipal = principal / n; firstInterest = 0;
          first = firstPrincipal; avg = first;
          interest = 0; total = principal;
        } else if (kind === 'principal') {
          firstPrincipal = principal / n; firstInterest = principal * i;
          first = firstPrincipal + firstInterest;
          interest = principal * i * (n + 1) / 2;
          total = principal + interest;
          avg = total / n;
        } else if (kind === 'interest') {
          firstPrincipal = 0; firstInterest = principal * i;
          first = firstInterest;
          interest = principal * i * n;
          total = principal + interest;
          avg = total / n;
        } else {
          var pow = Math.pow(1 + i, n);
          var monthly = principal * i * pow / (pow - 1);
          firstInterest = principal * i;
          firstPrincipal = monthly - firstInterest;
          first = monthly; avg = monthly;
          total = monthly * n; interest = total - principal;
        }

        if (box) { box.hidden = false; }
        if (outFirst) { outFirst.textContent = won(first); }
        if (outAvg) { outAvg.textContent = won(avg); }
        if (outInt) { outInt.textContent = eokMan(interest); }
        if (outTotal) { outTotal.textContent = eokMan(total); }
        if (outMix) {
          if (kind === 'interest') {
            outMix.textContent = '매월 이자 ' + won(principal * i) + ' · 만기에 원금 ' + won(principal) + ' 상환 · 총 상환 ' + won(total);
          } else {
            var pct = first ? Math.round(firstPrincipal / first * 100) : 0;
            outMix.textContent = '1회차 원금 ' + won(firstPrincipal) + '(' + pct + '%) · 이자 ' + won(firstInterest) + '(' + (100 - pct) + '%) · 총 상환 ' + won(total);
          }
        }
      }

      function clearPreset() {
        for (var q = 0; q < presets.length; q++) { presets[q].setAttribute('aria-pressed', 'false'); }
      }

      for (var t = 0; t < typeBtns.length; t++) {
        typeBtns[t].addEventListener('click', function () {
          setType(this.getAttribute('data-loan-type'));
          run();
        });
      }
      for (var px = 0; px < presets.length; px++) {
        presets[px].addEventListener('click', function () {
          var v = parseFloat(this.getAttribute('data-loan-preset'));
          if (amountEl) { amountEl.value = v.toLocaleString('ko-KR'); }
          clearPreset();
          this.setAttribute('aria-pressed', 'true');
          run();
        });
      }
      card.addEventListener('input', function (e) {
        if (e.target && e.target.hasAttribute && e.target.hasAttribute('data-loan-preset')) { return; }
        clearPreset();
        run();
      });
      card.addEventListener('change', run);
      if (runBtn) {
        runBtn.addEventListener('click', function () {
          run();
          if (box && !box.hidden) { box.scrollIntoView({ behavior: 'smooth', block: 'nearest' }); }
        });
      }
      setType('equal');
    })(loanCards[lc]);
  }

  /* ---------- 4) 취득비용(취득세) 계산 ---------------------------------- */
  var taxCards = document.querySelectorAll('[data-tax]');
  for (var tc = 0; tc < taxCards.length; tc++) {
    (function (card) {
      var priceEl = card.querySelector('[data-tax-in="price"]');
      var typeBtns = card.querySelectorAll('[data-tax-type]');
      var areaBtns = card.querySelectorAll('[data-tax-area]');
      var areaGroup = card.querySelector('[data-tax-area-group]');
      var box = card.querySelector('[data-tax-result]');
      var outMain = card.querySelector('[data-out="tax-main"]');
      var outEdu = card.querySelector('[data-out="tax-edu"]');
      var outRural = card.querySelector('[data-out="tax-rural"]');
      var outTotal = card.querySelector('[data-out="tax-total"]');
      var outRate = card.querySelector('[data-out="tax-rate"]');
      var outTag = card.querySelector('[data-out="tax-tag"]');
      var runBtn = card.querySelector('[data-tax-run]');
      var kind = 'home';
      var area = 'small';

      commaOnBlur(priceEl);

      function press(nodes, attr, value) {
        for (var i = 0; i < nodes.length; i++) {
          nodes[i].setAttribute('aria-pressed', nodes[i].getAttribute(attr) === value ? 'true' : 'false');
        }
      }

      function setKind(next) {
        kind = next;
        press(typeBtns, 'data-tax-type', kind);
        if (areaGroup) { areaGroup.hidden = kind !== 'home'; }
      }

      function hide() { if (box) { box.hidden = true; } }

      function run() {
        var man = num(priceEl);
        if (isNaN(man) || man <= 0) { hide(); return; }

        var price = man * 10000;
        var eok = man / 10000;
        var main = 0, edu = 0, rural = 0, ratePct = 0, tag = '';

        if (kind === 'home') {
          if (eok <= 6) { ratePct = 1; tag = '6억 이하 1% 구간'; }
          else if (eok <= 9) { ratePct = eok * 2 / 3 - 3; tag = '6억 초과~9억 이하 누진 구간'; }
          else { ratePct = 3; tag = '9억 초과 3% 구간'; }
          main = price * ratePct / 100;
          edu = main * 0.1;
          rural = area === 'large' ? price * 0.002 : 0;
          if (area === 'large' && rural > 0) { tag += ' · 85㎡ 초과 농특세 0.2%'; }
        } else if (kind === 'home8') {
          main = price * 0.08; edu = price * 0.004; rural = price * 0.006;
          ratePct = 8; tag = '조정지역 2주택 · 농특세는 면적과 관계없이 0.6%';
        } else if (kind === 'home12') {
          main = price * 0.12; edu = price * 0.004; rural = price * 0.01;
          ratePct = 12; tag = '3주택 이상 · 농특세는 면적과 관계없이 1.0%';
        } else {
          main = price * 0.04; edu = price * 0.004; rural = price * 0.002;
          ratePct = 4; tag = '상가·오피스·건물 · 취득세 4.0% + 교육세 0.4% + 농특세 0.2%';
        }

        var total = main + edu + rural;
        var eff = total / price * 100;

        if (box) { box.hidden = false; }
        if (outMain) { outMain.textContent = won(main); }
        if (outEdu) { outEdu.textContent = won(edu); }
        if (outRural) { outRural.textContent = won(rural); }
        if (outTotal) { outTotal.textContent = won(total); }
        if (outRate) { outRate.textContent = eff.toFixed(2) + '%'; }
        if (outTag) {
          var shown = kind === 'home' ? ratePct.toFixed(2).replace(/\.?0+$/, '') : String(ratePct);
          outTag.textContent = tag + ' · 적용 취득세율 ' + shown + '%';
        }
      }

      for (var t = 0; t < typeBtns.length; t++) {
        typeBtns[t].addEventListener('click', function () {
          setKind(this.getAttribute('data-tax-type'));
          run();
        });
      }
      for (var a = 0; a < areaBtns.length; a++) {
        areaBtns[a].addEventListener('click', function () {
          area = this.getAttribute('data-tax-area');
          press(areaBtns, 'data-tax-area', area);
          run();
        });
      }
      card.addEventListener('input', function (e) {
        if (e.target === priceEl) { run(); }
      });
      if (runBtn) {
        runBtn.addEventListener('click', function () {
          run();
          if (box && !box.hidden) { box.scrollIntoView({ behavior: 'smooth', block: 'nearest' }); }
        });
      }
      setKind('home');
      press(areaBtns, 'data-tax-area', area);
    })(taxCards[tc]);
  }
})();
