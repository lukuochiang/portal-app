/* IDLE. — 渲染与交互，零依赖 */
(function () {
  'use strict';

  function $(id) { return document.getElementById(id); }
  function esc(s) {
    return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
    });
  }

  var SITE = window.IDLE_SITE || {};
  var FIRST7 = window.IDLE_FIRST7 || [];
  var ROUTES = window.IDLE_ROUTES || [];
  var PHASES = window.IDLE_PHASES || [];
  var SOPS = window.IDLE_SOPS || [];
  var FAQS = window.IDLE_FAQS || [];

  /* ---------- theme ---------- */
  var THEME_KEY = 'idle.theme';
  var LABELS = { system: 'System', light: 'Light', dark: 'Dark' };
  var order = ['system', 'light', 'dark'];
  function stored() { try { return localStorage.getItem(THEME_KEY) || 'system'; } catch (e) { return 'system'; } }
  function apply(choice) {
    var dark = window.matchMedia && window.matchMedia('(prefers-color-scheme: dark)').matches;
    var mode = choice === 'system' ? (dark ? 'dark' : 'light') : choice;
    var r = document.documentElement;
    r.setAttribute('data-theme', mode);
    r.setAttribute('data-theme-choice', choice);
    var meta = document.querySelector('meta[name="theme-color"]');
    if (meta) meta.setAttribute('content', mode === 'dark' ? '#111311' : '#f8f8f5');
    $('themeLabel').textContent = LABELS[choice];
    $('themeToggle').setAttribute('aria-label', 'Theme: ' + LABELS[choice] + '. Click to change.');
  }
  apply(stored());
  $('themeToggle').addEventListener('click', function () {
    var next = order[(order.indexOf(stored()) + 1) % order.length];
    try { localStorage.setItem(THEME_KEY, next); } catch (e) {}
    apply(next);
  });
  if (window.matchMedia && window.matchMedia('(prefers-color-scheme: dark)').addEventListener) {
    window.matchMedia('(prefers-color-scheme: dark)').addEventListener('change', function () {
      if (stored() === 'system') apply('system');
    });
  }

  /* ---------- chrome ---------- */
  $('footerHost').textContent = window.location.hostname || 'idle.fs.kg';
  $('panelHost').textContent = (window.location.hostname || 'idle.fs.kg') + ' / first-7-days';
  var menu = $('menuToggle'), nav = $('nav');
  menu.addEventListener('click', function () {
    var open = nav.classList.toggle('is-open');
    menu.setAttribute('aria-expanded', String(open));
    menu.setAttribute('aria-label', open ? '收起菜单' : '展开菜单');
  });
  nav.addEventListener('click', function (e) {
    if (e.target.tagName === 'A') { nav.classList.remove('is-open'); menu.setAttribute('aria-expanded', 'false'); }
  });

  /* ---------- hero preview ---------- */
  $('panelCount').textContent = FIRST7.length + ' STEPS';
  $('recentList').innerHTML = FIRST7.map(function (f, i) {
    return '<li><span class="panel-id">' + (i + 1) + '</span>' +
      '<span class="panel-name"><b>' + esc(f.title) + '</b><small>' + esc(f.when) + '</small></span>' +
      '<span class="panel-when">' + esc(f.when) + '</span></li>';
  }).join('');

  /* ---------- checklist ---------- */
  var CHECK_KEY = 'idle.checks.v1';
  var checks = {};
  try { checks = JSON.parse(localStorage.getItem(CHECK_KEY) || '{}') || {}; } catch (e) { checks = {}; }

  function renderChecks() {
    var box = $('checklist');
    box.innerHTML = '';
    var done = 0;
    FIRST7.forEach(function (f, i) {
      var isDone = !!checks[f.id];
      if (isDone) done++;
      var el = document.createElement('div');
      el.className = 'item reveal' + (isDone ? ' is-done' : '');
      el.innerHTML =
        '<button class="item-check" type="button" aria-label="' + (isDone ? '取消完成' : '标记完成') + '：' + esc(f.title) + '" aria-pressed="' + isDone + '">' +
        '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 12l5 5L19 7"/></svg></button>' +
        '<div><h3 class="item-title"><span class="item-n">0' + (i + 1) + '</span>' + esc(f.title) +
        '<span class="item-when">' + esc(f.when) + '</span></h3>' +
        '<p class="item-body">' + esc(f.body) + '</p>' +
        '<p class="item-done"><b>完成标准</b>' + esc(f.done) + '</p></div>';
      var btn = el.querySelector('.item-check');
      btn.addEventListener('click', function () {
        checks[f.id] = !checks[f.id];
        try { localStorage.setItem(CHECK_KEY, JSON.stringify(checks)); } catch (e) {}
        renderChecks();
      });
      box.appendChild(el);
    });
    $('progressLabel').textContent = done + ' / ' + FIRST7.length + ' 已完成';
    $('progressBar').style.width = (FIRST7.length ? (done / FIRST7.length) * 100 : 0) + '%';
    observe();
  }
  $('resetChecks').addEventListener('click', function () {
    checks = {};
    try { localStorage.removeItem(CHECK_KEY); } catch (e) {}
    renderChecks();
  });

  /* ---------- triage ---------- */
  var routeBox = $('routeChips');
  ROUTES.forEach(function (r, i) {
    var b = document.createElement('button');
    b.type = 'button';
    b.className = 'route-chip' + (i === 0 ? ' is-active' : '');
    b.innerHTML = '<b>' + esc(r.label) + '</b><small>' + esc(r.hint) + '</small>';
    b.addEventListener('click', function () {
      Array.prototype.forEach.call(routeBox.querySelectorAll('.route-chip'), function (c) { c.classList.toggle('is-active', c === b); });
      showRoute(r);
    });
    routeBox.appendChild(b);
  });
  function showRoute(r) {
    $('routeCard').hidden = false;
    $('routeTarget').textContent = r.target;
    $('routeSteps').innerHTML = r.steps.map(function (s) { return '<li>' + esc(s) + '</li>'; }).join('');
    $('triageResult').textContent = r.label;
  }
  if (ROUTES.length) showRoute(ROUTES[0]);

  /* ---------- phases / sop / faq ---------- */
  $('phasesGrid').innerHTML = PHASES.map(function (p) {
    return '<article class="phase reveal"><div><div class="phase-n">' + esc(p.n) + '</div>' +
      '<div class="phase-label">' + esc(p.label) + '</div><div class="phase-range">' + esc(p.range) + '</div></div>' +
      '<div><p class="phase-focus">' + esc(p.focus) + '</p><ul class="phase-tasks">' +
      p.tasks.map(function (t) { return '<li>' + esc(t) + '</li>'; }).join('') + '</ul></div></article>';
  }).join('');

  $('sopGrid').innerHTML = SOPS.map(function (s) {
    return '<details class="sop"><summary>' + esc(s.title) + '<span class="sop-goal">' + esc(s.goal) + '</span></summary>' +
      '<div class="sop-body"><ol>' + s.steps.map(function (x) { return '<li>' + esc(x) + '</li>'; }).join('') + '</ol></div></details>';
  }).join('');

  $('faqList').innerHTML = FAQS.map(function (f) {
    return '<details class="faq"><summary>' + esc(f.q) + '</summary><p>' + esc(f.a) + '</p></details>';
  }).join('');

  /* ---------- calculators ---------- */
  function num(id) {
    var v = parseFloat($(id).value);
    return isFinite(v) && v >= 0 ? v : null;
  }
  function calc() {
    var cash = num('cash'), debt = num('debt'), burn = num('burn');
    var months = null;
    if (cash !== null && debt !== null && burn !== null && burn > 0) {
      months = Math.max(0, (cash - debt) / burn);
      $('bufferResult').innerHTML = '约 <b>' + months.toFixed(1) + '</b> 个月的缓冲<br>' +
        (months < 2 ? '不足 2 个月：优先处理现金流，先看「快没钱了」那一步。' :
         months < 6 ? '够你稳住节奏，建议按 7 件事逐项推进。' :
         '相对从容，可以按阶段认真挑选方向。');
    } else {
      $('bufferResult').textContent = '填入三个数字，结果会出现在这里。';
    }
    var income = num('income13');
    if (cash !== null && debt !== null && burn !== null && income !== null && burn > 0) {
      var totalOut = burn * 3;
      var net = cash - debt + income - totalOut;
      $('weekResult').innerHTML = '13 周后预计净余额 <b>' + Math.round(net) + '</b> 元<br>' +
        (net < 0 ? '有缺口：先削减可延期支出，并提前启动短期收入。' : '暂时安全：把每周账单排进表格，盯住最低那一周。');
    } else {
      $('weekResult').textContent = '先算出上面的缓冲，再填这一栏。';
    }
  }
  ['cash', 'debt', 'burn', 'income13'].forEach(function (id) {
    $(id).addEventListener('input', calc);
  });

  /* ---------- reveal ---------- */
  var io = window.IntersectionObserver ? new IntersectionObserver(function (entries) {
    entries.forEach(function (en) { if (en.isIntersecting) { en.target.classList.add('in'); io.unobserve(en.target); } });
  }, { threshold: .06 }) : null;
  function observe() {
    Array.prototype.forEach.call(document.querySelectorAll('.reveal:not(.in)'), function (n) {
      if (io) io.observe(n); else n.classList.add('in');
    });
  }

  renderChecks();
  observe();
})();
