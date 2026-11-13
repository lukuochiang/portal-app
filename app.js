(function () {
  'use strict';

  /* 两种生活各自独立的存储命名空间：即便同 origin（如本地 ?host= 预览），
     上班 / 下班的主题、设置、打卡状态也不互通 */
  function modeSuffix() {
    return document.documentElement.getAttribute('data-mode') === 'off' ? 'off' : 'work';
  }
  function storageGet(k) { try { return localStorage.getItem(k); } catch (e) { return null; } }
  function storageSet(k, v) { try { localStorage.setItem(k, v); } catch (e) {} }
  /* 优先读按模式隔离的键（timer.x.work / timer.x.off），缺失时回退旧版共享键，避免升级丢数据 */
  function readKey(base) { var v = storageGet(base + '.' + modeSuffix()); return v !== null ? v : storageGet(base); }
  function writeKey(base, v) { storageSet(base + '.' + modeSuffix(), v); }

  var SETTINGS_BASE = 'timer.settings.v1';
  var PUNCH_BASE = 'timer.punch.v1';
  var HISTORY_BASE = 'timer.history.v1';

  /* 每日台账：按 YYYY-MM-DD 记录当天 已赚 / 打卡起止 / 实勤，跨天不丢 */
  function loadHistory() {
    try {
      var raw = JSON.parse(readKey(HISTORY_BASE) || '{}');
      if (raw && typeof raw === 'object') return raw;
    } catch (e) {}
    return {};
  }
  function saveHistory() { try { writeKey(HISTORY_BASE, JSON.stringify(history)); } catch (e) {} }

  var history = loadHistory();
  var lastHistorySave = 0;   /* 落盘节流时间戳 */
  var punchDirty = false;    /* 打卡变化时立即落盘 */

  var DEFAULTS = {
    hourly: 17.24,
    payMode: 'hourly',
    payInput: 17.24,
    start: '09:00',
    end: '18:00',
    breakStart: '12:00',
    breakEnd: '13:30',
    weekdays: [1, 2, 3, 4, 5],
    itemName: '一件 T 恤',
    itemPrice: 129.3
  };

  var WEEK = ['周日', '周一', '周二', '周三', '周四', '周五', '周六'];

  function $(id) { return document.getElementById(id); }

  function clamp(v, min, max) { return v < min ? min : v > max ? max : v; }

  function pad(n) { return n < 10 ? '0' + n : '' + n; }

  function ymd(d) {
    return d.getFullYear() + '-' + pad(d.getMonth() + 1) + '-' + pad(d.getDate());
  }

  /* 'HH:MM' -> 分钟（含小数秒时用浮点分钟） */
  function toMin(hhmm) {
    var parts = String(hhmm || '').split(':');
    var h = parseInt(parts[0], 10);
    var m = parseInt(parts[1], 10);
    if (isNaN(h) || isNaN(m)) return 0;
    return h * 60 + m;
  }

  /* 'HH:MM:SS' / 'HH:MM' -> 秒 */
  function toSec(hhmmss) {
    var parts = String(hhmmss || '').split(':');
    var h = parseInt(parts[0], 10) || 0;
    var m = parseInt(parts[1], 10) || 0;
    var s = parseInt(parts[2], 10) || 0;
    return h * 3600 + m * 60 + s;
  }

  function validTime(v) { return /^\d{1,2}:\d{2}$/.test(String(v || '')); }

  function loadSettings() {
    var out = {};
    for (var k in DEFAULTS) out[k] = DEFAULTS[k];
    try {
      var raw = JSON.parse(readKey(SETTINGS_BASE) || 'null');
      if (raw && typeof raw === 'object') {
        if (typeof raw.hourly === 'number' && raw.hourly >= 0) out.hourly = raw.hourly;
        if (typeof raw.itemName === 'string' && raw.itemName.trim()) out.itemName = raw.itemName.slice(0, 12);
        if (typeof raw.itemPrice === 'number' && raw.itemPrice >= 0) out.itemPrice = raw.itemPrice;
        ['start', 'end', 'breakStart', 'breakEnd'].forEach(function (key) {
          if (validTime(raw[key])) out[key] = raw[key];
        });
        if (Array.isArray(raw.weekdays)) {
          out.weekdays = raw.weekdays.filter(function (d) { return d >= 0 && d <= 6; });
        }
        if (raw.payMode === 'hourly' || raw.payMode === 'month' || raw.payMode === 'day' || raw.payMode === 'week') {
          out.payMode = raw.payMode;
        }
        if (typeof raw.payInput === 'number' && raw.payInput >= 0) out.payInput = raw.payInput;
        /* 老版本只有 hourly、没有 payInput 时，让输入值与时薪保持一致 */
        else if (typeof out.payInput !== 'number') out.payInput = out.hourly;
      }
    } catch (e) { /* 损坏的数据直接回默认 */ }
    if (toMin(out.end) <= toMin(out.start)) {
      out.start = DEFAULTS.start;
      out.end = DEFAULTS.end;
    }
    return out;
  }

  function saveSettings() {
    try { writeKey(SETTINGS_BASE, JSON.stringify(settings)); } catch (e) {}
  }

  function loadPunch(today) {
    try {
      var raw = JSON.parse(readKey(PUNCH_BASE) || 'null');
      if (raw && raw.date === today) {
        return { date: today, start: raw.start || null, end: raw.end || null };
      }
    } catch (e) {}
    return { date: today, start: null, end: null };
  }

  function savePunch() {
    try { writeKey(PUNCH_BASE, JSON.stringify(punch)); } catch (e) {}
  }

  var settings = loadSettings();
  var now0 = new Date();
  var punch = loadPunch(ymd(now0));

  /* 仅供调试 / 截图：?now=2026-11-02T15:05:37 固定时间 */
  var fixed = null;
  try {
    var q = new URLSearchParams(window.location.search).get('now');
    if (q) {
      var d = new Date(q);
      if (!isNaN(d.getTime())) fixed = d;
    }
  } catch (e) {}

  function currentTime() {
    return fixed ? new Date(fixed.getTime()) : new Date();
  }

  /* ---- 排班信息（全部用秒，避免分钟四舍五入） ---- */
  function shift() {
    var startSec = toSec(settings.start);
    var endSec = toSec(settings.end);
    var bStartSec = toSec(settings.breakStart);
    var bEndSec = toSec(settings.breakEnd);
    var restSec = Math.max(0, bEndSec - bStartSec);
    var paidSec = Math.max(0, endSec - startSec - restSec);
    return {
      startSec: startSec,
      endSec: endSec,
      bStartSec: bStartSec,
      bEndSec: bEndSec,
      restSec: restSec,
      paidSec: paidSec
    };
  }

  function isWorkday(d) {
    return settings.weekdays.indexOf(d.getDay()) >= 0;
  }

  /* 本周（周一为起点）每日收入 + 合计，供迷你柱状展示 */
  function weekData(now) {
    var y = now.getFullYear(), m = now.getMonth(), today = now.getDate();
    var dow = now.getDay();
    var diff = (dow === 0 ? 6 : dow - 1);            /* 距本周一的天数 */
    var monday = new Date(y, m, today - diff);
    var dayPay = settings.hourly * (shift().paidSec / 3600) || 1;
    var bars = [], keys = [], total = 0;
    for (var i = 0; i < 7; i++) {
      var d = new Date(monday.getFullYear(), monday.getMonth(), monday.getDate() + i);
      var key = ymd(d);
      keys.push(key);
      var pastOrToday = d.getFullYear() < y ||
        (d.getFullYear() === y && (d.getMonth() < m || (d.getMonth() === m && d.getDate() <= today)));
      var val = 0;
      if (pastOrToday) {
        if (history[key] && typeof history[key].earned === 'number') val = history[key].earned;
        else if (isWorkday(d)) val = dayPay;
      }
      bars.push(val);
      if (pastOrToday) total += val;
    }
    return { total: total, bars: bars, keys: keys, max: dayPay };
  }

  function renderWeekBars(wd) {
    var box = el.weekBars;
    if (!box) return;
    var bars = wd.bars, keys = wd.keys;
    if (box.childElementCount !== 7) {
      box.innerHTML = '';
      for (var i = 0; i < 7; i++) box.appendChild(document.createElement('span'));
    }
    var dayPay = settings.hourly * (shift().paidSec / 3600) || 1;
    for (var j = 0; j < 7; j++) {
      var bar = box.children[j];
      bar.className = 'week__bar' + (bars[j] <= 0 ? ' week__bar--empty' : '');
      bar.dataset.date = keys[j];
      bar.title = keys[j].slice(5) + (bars[j] > 0 ? '  ¥' + bars[j].toFixed(2) : '');
      var pct = bars[j] > 0 ? Math.max(6, Math.min(100, (bars[j] / dayPay) * 100)) : 0;
      bar.style.height = pct + '%';
    }
  }

  /* ---- 核心计算：给定时刻，返回这一天的全部数字 ---- */
  function compute(now) {
    var sh = shift();
    var dayPay = settings.hourly * (sh.paidSec / 3600);
    var workday = isWorkday(now);

    var pStartSec = punch.start ? toSec(punch.start) : null;
    var pEndSec = punch.end ? toSec(punch.end) : null;

    var beginSec = pStartSec !== null ? pStartSec : sh.startSec;
    var finishSec = pEndSec !== null ? pEndSec : sh.endSec;

    var nowSec = now.getHours() * 3600 + now.getMinutes() * 60 + now.getSeconds();

    var state;
    if (pEndSec !== null) state = 'done';
    else if (!workday && pStartSec === null) state = 'rest';
    else if (nowSec < beginSec) state = 'before';
    else if (nowSec >= finishSec) state = 'over';
    else state = 'working';

    var workedSec = 0;
    if (state !== 'rest') {
      var upTo = Math.min(nowSec, finishSec);
      var raw = Math.max(0, upTo - beginSec);
      /* 扣掉已经过去的午休时段 */
      var overlap = Math.min(upTo, sh.bEndSec) - Math.max(beginSec, sh.bStartSec);
      if (overlap > 0) raw -= overlap;
      workedSec = clamp(raw, 0, sh.paidSec);
    }

    var earned = (settings.hourly * workedSec) / 3600;
    if (state === 'rest') earned = 0;

    var progress = dayPay > 0 ? clamp(earned / dayPay, 0, 1) : 0;

    /* 剩余 / 超出的秒数 */
    var remainSec = 0;
    if (state === 'before') remainSec = beginSec - nowSec;
    else if (state === 'working') remainSec = finishSec - nowSec;
    else if (state === 'over') remainSec = nowSec - finishSec;

    /* 本月累计：优先用每日台账真实流水；缺失的过去出勤日按满勤补算 */
    var monthTotal = earned;
    var y = now.getFullYear();
    var m = now.getMonth();
    var today = now.getDate();
    for (var day = 1; day < today; day++) {
      var d = new Date(y, m, day);
      var h = history[ymd(d)];
      if (h) monthTotal += h.earned;
      else if (isWorkday(d)) monthTotal += dayPay;
    }

    /* 还差多少才赚回目标物品 */
    var perSec = settings.hourly / 3600;
    var left = settings.itemPrice - earned;
    var itemText;
    /* 浮点误差容差：129.29999999999998 也算赚够了 */
    if (left <= 1e-6) {
      itemText = '今天已经赚回' + settings.itemName + '了。';
    } else if (perSec > 0) {
      var needSec = Math.ceil(left / perSec);
      var hh = Math.floor(needSec / 3600);
      var mm = Math.floor((needSec % 3600) / 60);
      var ss = needSec % 60;
      var when;
      if (hh > 0) when = hh + ' 小时' + (mm > 0 ? ' ' + mm + ' 分' : '');
      else if (mm > 0) when = mm + ' 分' + (ss > 0 ? ' ' + ss + ' 秒' : '');
      else when = ss + ' 秒';
      itemText = '再过 ' + when + '，' + settings.itemName + '就赚回来了。';
    } else {
      itemText = '把时薪填上，就知道还能赚多少了。';
    }

    return {
      state: state,
      workday: workday,
      workedSec: workedSec,
      paidSec: sh.paidSec,
      earned: earned,
      dayPay: dayPay,
      progress: progress,
      remainSec: remainSec,
      monthTotal: monthTotal,
      perSec: perSec,
      itemText: itemText
    };
  }

  /* ---- 格式化 ---- */
  function money(v) { return '¥' + v.toFixed(4); }

  function duration(sec) {
    sec = Math.max(0, Math.round(sec));
    var h = Math.floor(sec / 3600);
    var m = Math.floor((sec % 3600) / 60);
    var s = sec % 60;
    if (h > 0) return h + '小时' + m + '分' + s + '秒';
    if (m > 0) return m + '分' + s + '秒';
    return s + '秒';
  }

  function clockText(d) {
    return ymd(d) + ' ' + WEEK[d.getDay()] + ' ' +
      pad(d.getHours()) + ':' + pad(d.getMinutes()) + ':' + pad(d.getSeconds());
  }

  /* ---- 渲染 ---- */
  var el = {
    clock: $('clock'),
    state: $('state'),
    ants: $('ants'),
    countdown: $('countdown'),
    earned: $('earned'),
    rate: $('rate'),
    quip: $('quip'),
    punch: $('punch'),
    pct: $('pct'),
    worked: $('worked'),
    paid: $('paid'),
    fill: $('fill'),
    track: $('track'),
    month: $('month'),
    weekBars: $('weekBars'),
    week: $('week'),
    hourly: $('hourly'),
    full: $('full'),
    confetti: $('confetti'),
    historyOpen: $('history-open'),
    historyDrawer: $('history'),
    historyClose: $('history-close'),
    historyOverlay: $('history-overlay'),
    historyList: $('history-list'),
    historySum: $('history-sum'),
    barTitle: $('barTitle'),
    earnedLabel: $('earnedLabel'),
    slogan: $('slogan'),
    lifeSwitch: $('lifeSwitch')
  };

  /* 动效状态：B 金额进位脉冲、D 目标达成庆祝 */
  var lastMilestone = -1;
  var celebrated = false;

  function prefersReduced() {
    return !!(window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches);
  }

  function burstConfetti() {
    var box = el.confetti;
    if (!box || prefersReduced()) return;
    /* 纸屑配色跟随“两种生活”：上班偏橙蓝，下班偏绿 */
    var colors = MODE === 'off'
      ? ['#2bb673', '#1f9e8a', '#34d399', '#3ecf8e', '#1f9e8a']
      : ['#f5783a', '#1f4fd8', '#c2410c', '#5b8cff', '#2bb673'];
    for (var i = 0; i < 14; i++) {
      var p = document.createElement('i');
      p.className = 'confetti__p';
      p.style.left = (8 + Math.random() * 84) + '%';
      p.style.background = colors[i % colors.length];
      p.style.animationDelay = (Math.random() * 0.12) + 's';
      p.style.transform = 'rotate(' + (Math.random() * 360) + 'deg)';
      box.appendChild(p);
      (function (node) {
        setTimeout(function () { if (node.parentNode) node.parentNode.removeChild(node); }, 1100);
      })(p);
    }
  }

  var STATE_TEXT = {
    rest: '今天休息',
    before: '还没上班',
    working: '上班中',
    over: '已到下班时间',
    done: '今日已下班'
  };

  function render() {
    var now = currentTime();
    /* 跨天：重置打卡 */
    if (punch.date !== ymd(now)) {
      punch = { date: ymd(now), start: null, end: null };
      savePunch();
    }

    var r = compute(now);
    var pct = r.progress * 100;

    el.clock.textContent = clockText(now);

    el.state.textContent = STATE_TEXT[r.state];
    el.state.classList.toggle('state--rest', r.state === 'rest');

    /* 蚂蚁搬家：仅在“上班中”显示，其余状态（未上班/休息/下班/已打卡）收起 */
    el.ants.classList.toggle('ants--on', r.state === 'working');

    var MT = MODE_TEXT[MODE];

    if (r.state === 'before') {
      el.countdown.innerHTML = MT.cdBefore(duration(r.remainSec));
    } else if (r.state === 'working') {
      el.countdown.innerHTML = MT.cdWorking(duration(r.remainSec));
    } else if (r.state === 'over') {
      el.countdown.innerHTML = MT.cdOver(duration(r.remainSec));
    } else if (r.state === 'done') {
      el.countdown.textContent = MT.cdDone;
    } else {
      el.countdown.textContent = MT.cdRest;
    }

    el.earned.textContent = money(r.earned);
    el.rate.textContent = '¥' + r.perSec.toFixed(4);
    el.quip.textContent = r.itemText;

    /* B. 金额跨过整数（每满 1 元）时轻放大回弹一次 */
    var milestone = Math.floor(r.earned);
    if (r.earned < lastMilestone) lastMilestone = -1; /* 新的一天/重置 */
    if (r.earned >= 1 && milestone !== lastMilestone) {
      lastMilestone = milestone;
      el.earned.classList.remove('pulse');
      void el.earned.offsetWidth; /* 重启动画 */
      el.earned.classList.add('pulse');
    }

    /* D. 今日已赚 ≥ 目标物品价：触发一次温和庆祝 */
    var reached = r.earned >= settings.itemPrice && settings.itemPrice > 0;
    if (reached && !celebrated) {
      celebrated = true;
      el.quip.classList.remove('celebrate');
      void el.quip.offsetWidth;
      el.quip.classList.add('celebrate');
      burstConfetti();
    } else if (!reached) {
      celebrated = false;
    }

    el.pct.textContent = pct.toFixed(1) + '%';
    el.worked.textContent = (r.workedSec / 3600).toFixed(2);
    el.paid.textContent = (r.paidSec / 3600).toFixed(2);
    el.fill.style.width = pct.toFixed(2) + '%';
    el.track.setAttribute('aria-valuenow', pct.toFixed(0));

    el.month.textContent = money(r.monthTotal);
    el.hourly.textContent = '¥' + settings.hourly.toFixed(2);
    el.full.textContent = '¥' + r.dayPay.toFixed(2);

    /* 每日台账：记录今天已赚/打卡/实勤；落盘节流（约 15s 或打卡变化时） */
    var todayKey = ymd(now);
    history[todayKey] = { start: punch.start, end: punch.end, earned: r.earned, workedSec: r.workedSec };
    if (punchDirty || (now.getTime() - lastHistorySave) > 15000) {
      saveHistory();
      lastHistorySave = now.getTime();
      punchDirty = false;
    }

    /* 周统计：本周每日收入 + 迷你柱状 */
    var wd = weekData(now);
    if (el.week) el.week.textContent = money(wd.total);
    renderWeekBars(wd);

    var PT = MODE_TEXT[MODE].punch;
    if (punch.end) el.punch.textContent = PT.done;
    else if (punch.start) el.punch.textContent = PT.working;
    else if (r.state === 'before') el.punch.textContent = PT.before;
    else if (r.state === 'rest') el.punch.textContent = PT.rest;
    else el.punch.textContent = PT.other;
  }

  /* ---- 交互：打卡（只影响今天的账，不改排班） ---- */
  function stamp(d) {
    return pad(d.getHours()) + ':' + pad(d.getMinutes()) + ':' + pad(d.getSeconds());
  }

  function onPunch() {
    var now = currentTime();
    var today = ymd(now);
    var r = compute(now);

    if (punch.end) {
      /* 撤销：回到按排班推算 */
      punch = { date: today, start: null, end: null };
    } else if (r.state === 'before') {
      /* 还没到上班时间：提前开工，从此刻开始算 */
      punch.start = stamp(now);
    } else if (r.state === 'rest') {
      /* 休息日也要上班：按正常排班记一天 */
      punch.start = settings.start + ':00';
    } else if (r.state === 'over') {
      /* 过了下班时间才打卡：按满勤收工，不因晚点被倒扣 */
      if (!punch.start) punch.start = settings.start + ':00';
      punch.end = settings.end + ':00';
    } else {
      /* 在班中下班：早退按实际时间结算 */
      punch.end = stamp(now);
    }

    savePunch();
    punchDirty = true;
    render();
  }

  /* ---- 设置抽屉 ---- */
  var toggle = $('settings-toggle');
  var panel = $('settings');
  var overlay = $('overlay');
  var drawerClose = $('drawer-close');
  var fields = {
    paymode: $('f-paymode'),
    pay: $('f-pay'),
    hourlyDisplay: $('f-hourly-display'),
    itemName: $('f-item'),
    start: $('f-start'),
    end: $('f-end'),
    breakStart: $('f-bstart'),
    breakEnd: $('f-bend'),
    itemPrice: $('f-price'),
    paid: $('f-paid')
  };
  var daysEl = $('days');

  var PAY_LABELS = {
    hourly: '时薪（元/小时）',
    month: '月薪（元/月）',
    day: '日薪（元/天）',
    week: '周薪（元/周）'
  };
  function setPayLabel() {
    var el = document.getElementById('f-pay-label');
    if (el) el.textContent = PAY_LABELS[settings.payMode] || PAY_LABELS.hourly;
  }

  function fillForm() {
    fields.paymode.value = settings.payMode;
    fields.pay.value = settings.payInput;
    setPayLabel();
    fields.hourlyDisplay.value = settings.hourly.toFixed(2) + ' 元/小时';
    fields.itemName.value = settings.itemName;
    fields.start.value = settings.start;
    fields.end.value = settings.end;
    fields.breakStart.value = settings.breakStart;
    fields.breakEnd.value = settings.breakEnd;
    fields.itemPrice.value = settings.itemPrice;

    var sh = shift();
    fields.paid.value = (sh.paidSec / 3600).toFixed(2) + ' 小时';

    daysEl.innerHTML = '';
    for (var i = 0; i < 7; i++) {
      var b = document.createElement('button');
      b.type = 'button';
      b.className = 'day';
      b.textContent = WEEK[i].replace('周', '');
      b.setAttribute('aria-pressed', settings.weekdays.indexOf(i) >= 0 ? 'true' : 'false');
      b.dataset.day = String(i);
      daysEl.appendChild(b);
    }
  }

  /* 按「计算方式」把输入值折算成时薪（核心计算始终只用 settings.hourly） */
  function deriveHourly() {
    var mode = settings.payMode;
    var val = parseFloat(fields.pay.value);
    if (isNaN(val) || val < 0) return 0;
    var paidH = paidHoursFromFields();
    if (paidH <= 0) return 0;
    if (mode === 'month') return val / 21.75 / paidH;
    if (mode === 'day') return val / paidH;
    if (mode === 'week') return val / (5 * paidH);
    return val;
  }

  function paidHoursFromFields() {
    var s = toSec(fields.start.value);
    var e = toSec(fields.end.value);
    var b = Math.max(0, toSec(fields.breakEnd.value) - toSec(fields.breakStart.value));
    return Math.max(0, (e - s - b)) / 3600;
  }

  function readForm() {
    var price = parseFloat(fields.itemPrice.value);

    settings.payMode = fields.paymode.value || 'hourly';
    var val = parseFloat(fields.pay.value);
    if (!isNaN(val) && val >= 0) {
      settings.payInput = val;
      var h = deriveHourly();
      if (h > 0) settings.hourly = h;
    }
    if (!isNaN(price) && price >= 0) settings.itemPrice = price;

    if (validTime(fields.start.value) && validTime(fields.end.value) &&
        toMin(fields.end.value) > toMin(fields.start.value)) {
      settings.start = fields.start.value;
      settings.end = fields.end.value;
    }
    if (validTime(fields.breakStart.value)) settings.breakStart = fields.breakStart.value;
    if (validTime(fields.breakEnd.value)) settings.breakEnd = fields.breakEnd.value;

    var name = String(fields.itemName.value || '').trim();
    if (name) settings.itemName = name.slice(0, 12);

    settings.weekdays = [];
    var on = daysEl.querySelectorAll('[aria-pressed="true"]');
    for (var i = 0; i < on.length; i++) settings.weekdays.push(Number(on[i].dataset.day));

    saveSettings();
    fillForm();
    render();
  }

  function openDrawer() {
    toggle.setAttribute('aria-expanded', 'true');
    panel.classList.add('open');
    panel.setAttribute('aria-hidden', 'false');
    panel.setAttribute('aria-modal', 'true');
    overlay.hidden = false;
    if (window.requestAnimationFrame) {
      window.requestAnimationFrame(function () { overlay.classList.add('show'); });
    } else {
      overlay.classList.add('show');
    }
    fillForm();
    if (fields.pay && fields.pay.focus) fields.pay.focus();
  }

  function closeDrawer() {
    toggle.setAttribute('aria-expanded', 'false');
    panel.classList.remove('open');
    panel.setAttribute('aria-hidden', 'true');
    panel.removeAttribute('aria-modal');
    overlay.classList.remove('show');
    setTimeout(function () { overlay.hidden = true; }, 240);
  }

  toggle.addEventListener('click', function () {
    if (panel.classList.contains('open')) closeDrawer();
    else openDrawer();
  });
  if (drawerClose) drawerClose.addEventListener('click', closeDrawer);
  overlay.addEventListener('click', closeDrawer);
  document.addEventListener('keydown', function (e) {
    if (e.key === 'Escape' && panel.classList.contains('open')) closeDrawer();
  });

  /* ---- 记账历史抽屉 ---- */
  function dayPayOf() { return settings.hourly * (shift().paidSec / 3600); }

  function renderHistoryList() {
    var keys = Object.keys(history).sort(function (a, b) { return a < b ? 1 : -1; }); /* 倒序：最新在前 */
    var total = 0, days = 0, html = '';
    for (var i = 0; i < keys.length; i++) {
      var key = keys[i];
      var h = history[key];
      if (!h) continue;
      days++;
      total += (h.earned || 0);
      var p = key.split('-');
      var wd = WEEK[new Date(+p[0], +p[1] - 1, +p[2]).getDay()];
      var start = h.start ? h.start : '未打卡';
      var end = h.end ? h.end : '未打卡';
      var earned = (h.earned || 0);
      var pct = dayPayOf() > 0 ? Math.min(100, (earned / dayPayOf()) * 100) : 0;
      html +=
        '<div class="history__row" role="listitem" data-date="' + key + '">' +
          '<button type="button" class="history__head" aria-expanded="false">' +
            '<span class="history__date">' + key.slice(5) + ' <i>' + wd + '</i></span>' +
            '<span class="history__earn">' + money(earned) + '</span>' +
          '</button>' +
          '<div class="history__detail" hidden>' +
            '<div class="history__kv"><span>上班打卡</span><b>' + start + '</b></div>' +
            '<div class="history__kv"><span>下班打卡</span><b>' + end + '</b></div>' +
            '<div class="history__kv"><span>实勤</span><b>' + duration(h.workedSec || 0) + '</b></div>' +
            '<div class="history__kv"><span>当日收入</span><b>' + money(earned) + '</b></div>' +
            '<div class="history__bar"><span style="width:' + pct.toFixed(1) + '%"></span></div>' +
          '</div>' +
        '</div>';
    }
    el.historyList.innerHTML = html ||
      '<p class="history__empty">还没有记录。<br>开着页面过完一天，就会自动记上一笔。</p>';
    el.historySum.textContent = days ? ('已记录 ' + days + ' 天 · 累计 ' + money(total)) : '';
  }

  function openHistory(focusDate) {
    renderHistoryList();
    el.historyOpen.setAttribute('aria-expanded', 'true');
    el.historyDrawer.classList.add('open');
    el.historyDrawer.setAttribute('aria-hidden', 'false');
    el.historyDrawer.setAttribute('aria-modal', 'true');
    el.historyOverlay.hidden = false;
    if (window.requestAnimationFrame) {
      window.requestAnimationFrame(function () { el.historyOverlay.classList.add('show'); });
    } else {
      el.historyOverlay.classList.add('show');
    }
    if (focusDate) {
      var row = el.historyList.querySelector('.history__row[data-date="' + focusDate + '"]');
      if (row) {
        row.classList.add('is-open');
        var hd = row.querySelector('.history__head');
        if (hd) hd.setAttribute('aria-expanded', 'true');
        var dt = row.querySelector('.history__detail');
        if (dt) dt.hidden = false;
        if (row.scrollIntoView) row.scrollIntoView({ block: 'nearest' });
      }
    }
  }

  function closeHistory() {
    el.historyOpen.setAttribute('aria-expanded', 'false');
    el.historyDrawer.classList.remove('open');
    el.historyDrawer.setAttribute('aria-hidden', 'true');
    el.historyDrawer.removeAttribute('aria-modal');
    el.historyOverlay.classList.remove('show');
    setTimeout(function () { el.historyOverlay.hidden = true; }, 240);
  }

  if (el.historyOpen) el.historyOpen.addEventListener('click', function () { openHistory(); });
  if (el.historyClose) el.historyClose.addEventListener('click', closeHistory);
  if (el.historyOverlay) el.historyOverlay.addEventListener('click', closeHistory);
  document.addEventListener('keydown', function (e) {
    if (e.key === 'Escape' && el.historyDrawer.classList.contains('open')) closeHistory();
  });

  /* 列表内点某天：手风琴展开/收起明细 */
  if (el.historyList) {
    el.historyList.addEventListener('click', function (e) {
      var head = e.target.closest ? e.target.closest('.history__head') : null;
      if (!head) return;
      var row = head.parentElement;
      var detail = row.querySelector('.history__detail');
      var open = row.classList.toggle('is-open');
      head.setAttribute('aria-expanded', open ? 'true' : 'false');
      detail.hidden = !open;
    });
  }

  /* 周柱状点击：直接打开历史并定位到那一天 */
  if (el.weekBars) {
    el.weekBars.addEventListener('click', function (e) {
      var bar = e.target.closest ? e.target.closest('.week__bar') : null;
      if (bar && bar.dataset.date) openHistory(bar.dataset.date);
    });
  }

  ['paymode', 'pay', 'itemName', 'start', 'end', 'breakStart', 'breakEnd', 'itemPrice'].forEach(function (key) {
    fields[key].addEventListener('change', readForm);
  });

  daysEl.addEventListener('click', function (event) {
    var btn = event.target.closest('.day');
    if (!btn) return;
    var pressed = btn.getAttribute('aria-pressed') === 'true';
    btn.setAttribute('aria-pressed', pressed ? 'false' : 'true');
    readForm();
  });

  $('reset').addEventListener('click', function () {
    settings = {};
    for (var k in DEFAULTS) settings[k] = DEFAULTS[k];
    saveSettings();
    fillForm();
    render();
  });

  el.punch.addEventListener('click', onPunch);

  /* ---- 主题：跟随系统 / 日间 / 夜间（按模式隔离存储）---- */
  var THEME_BASE = 'timer.theme';
  var themeBtns = [].slice.call(document.querySelectorAll('.theme-btn'));
  var metaTheme = $('themeColor');
  var mqDark = window.matchMedia
    ? window.matchMedia('(prefers-color-scheme: dark)')
    : { matches: false, addEventListener: function () {} };

  function loadTheme() {
    try {
      var v = readKey(THEME_BASE);
      if (v === 'system' || v === 'light' || v === 'dark') return v;
    } catch (e) {}
    return 'system';
  }

  var theme = loadTheme();

  /* ---- 域名双生：on.fs.kg=上班，off.fs.kg=下班（data-mode 由 head 早应用写入）---- */
  var MODE = document.documentElement.getAttribute('data-mode') === 'off' ? 'off' : 'work';

  /* 两种生活的文案与强调色（light/dark 各一套） */
  var MODE_TEXT = {
    work: {
      title: '上班计时器 — 看着钱一秒一秒长出来',
      desc:  '上班计时器：按排班和时薪实时计算今日已赚、工时进度、本月累计，以及距离下班还有多久。',
      bar: '上班计时器',
      slogan: '<span class="slogan__lead">Work ON.</span><span class="slogan__rest">Work doesn’t have to be everything.</span>',
      earned: '今日已赚',
      cdBefore:  function (s) { return '距离上班还有 <b>' + s + '</b>'; },
      cdWorking: function (s) { return '距离下班还有 <b>' + s + '</b>'; },
      cdOver:    function (s) { return '已过下班时间 <b>' + s + '</b>'; },
      cdDone:    '打卡下班，明天见。',
      cdRest:    '今天不在排班里，好好放松。',
      punch: { done: '撤销打卡', working: '下班打卡', before: '提前开工', rest: '今天也上班', other: '下班打卡' }
    },
    off: {
      title: '下班计时器 — 上班归上班，生活也是生活',
      desc:  '下班计时器：同一套页面，换个域名就是另一种活法——今天赚的已经落袋，剩下的时间属于你自己。',
      bar: '下班计时器',
      slogan: '<span class="slogan__lead">Life ON.</span><span class="slogan__rest">Work doesn’t have to be everything.</span>',
      earned: '今日已赚（落袋安心花）',
      cdBefore:  function (s) { return '离开工还有 <b>' + s + '</b>，再撑撑'; },
      cdWorking: function (s) { return '再忍忍，还有 <b>' + s + '</b> 就下班'; },
      cdOver:    function (s) { return '已经到点啦，磨蹭了 <b>' + s + '</b>'; },
      cdDone:    '已打卡下班，去享受生活。',
      cdRest:    '今天不上班，彻底放松。',
      punch: { done: '撤回打卡', working: '提前溜了', before: '假装开工', rest: '今天也休假', other: '溜了溜了' }
    }
  };

  var ACCENT = {
    work: { light: { money:'#c2410c', bar:'#1f4fd8', glow:'rgba(31,79,216,.10)' },
            dark:  { money:'#f5783a', bar:'#5b8cff', glow:'rgba(91,140,255,.12)' } },
    off:  { light: { money:'#1f9e8a', bar:'#2bb673', glow:'rgba(43,182,115,.12)' },
            dark:  { money:'#34d399', bar:'#2bb673', glow:'rgba(43,182,115,.16)' } }
  };

  function applyModeAccent() {
    var pal = ACCENT[MODE] && ACCENT[MODE][isDark() ? 'dark' : 'light'];
    if (!pal) return;
    var s = document.documentElement.style;
    s.setProperty('--money', pal.money);
    s.setProperty('--bar', pal.bar);
    s.setProperty('--bg-glow', pal.glow);
  }

  function isDark() {
    return theme === 'dark' || (theme === 'system' && mqDark.matches);
  }

  function applyTheme() {
    var root = document.documentElement;
    if (theme === 'system') root.removeAttribute('data-theme');
    else root.setAttribute('data-theme', theme);

    if (metaTheme) metaTheme.content = isDark() ? '#151514' : '#fbfaf7';

    applyModeAccent();

    for (var i = 0; i < themeBtns.length; i++) {
      themeBtns[i].setAttribute(
        'aria-pressed',
        themeBtns[i].dataset.themeOpt === theme ? 'true' : 'false'
      );
    }
  }

  themeBtns.forEach(function (btn) {
    btn.addEventListener('click', function () {
      theme = btn.dataset.themeOpt;
      try { writeKey(THEME_BASE, theme); } catch (e) {}
      applyTheme();
    });
  });

  /* 跟随系统模式下，系统偏好变化时同步主题色 */
  if (typeof mqDark.addEventListener === 'function') {
    mqDark.addEventListener('change', applyTheme);
  }

  applyTheme();

  fillForm();
  /* ---- 域名双生：套用“两种生活”的标题/描述/标题栏/标签 ---- */
  function initMode() {
    var MT = MODE_TEXT[MODE];
    document.title = MT.title;
    var md = document.querySelector('meta[name="description"]');
    if (md) md.content = MT.desc;
    if (el.barTitle) el.barTitle.textContent = MT.bar;
    if (el.earnedLabel) el.earnedLabel.textContent = MT.earned;
    if (el.slogan) el.slogan.innerHTML = MT.slogan;
    /* 左上角图标固定为钟表（不再随模式切换）；仅更新无障碍标注指向目标生活 */
    if (el.lifeSwitch) {
      var tgt = MODE === 'off' ? 'work' : 'off';
      var tgtLabel = tgt === 'off' ? '下班生活（off.fs.kg）' : '上班生活（on.fs.kg）';
      el.lifeSwitch.setAttribute('aria-label', '切换到' + tgtLabel);
      el.lifeSwitch.title = '切换到' + tgtLabel;
    }
  }

  /* 左上角图标点击：在 on/off 两个域名间直接跳转（本地预览则用 ?host= 切换） */
  var LIFE_DOMAIN = { work: 'on.fs.kg', off: 'off.fs.kg' };

  function goToLife() {
    var target = MODE === 'off' ? 'work' : 'off';
    var targetDomain = LIFE_DOMAIN[target];
    var cur = location.hostname.toLowerCase();
    if (cur === LIFE_DOMAIN.work || cur === LIFE_DOMAIN.off) {
      var u = new URL(location.href);
      u.searchParams.delete('host');
      u.host = targetDomain;
      location.href = u.href;
    } else {
      var u2 = new URL(location.href);
      u2.searchParams.set('host', targetDomain);
      location.href = u2.href;
    }
  }
  if (el.lifeSwitch) el.lifeSwitch.addEventListener('click', goToLife);
  initMode();

  render();
  window.setInterval(render, 500);

  /* PWA：注册 Service Worker 以支持离线 / 主屏安装（不支持时静默忽略） */
  if ('serviceWorker' in navigator) {
    window.addEventListener('load', function () {
      navigator.serviceWorker.register('sw.js').catch(function () {});
    });
  }

  /* ---- 卡片底部：蚂蚁搬家（纯装饰；JS 不可用时留空）---- */
  (function buildAnts() {
    var track = $('ants-track');
    if (!track) return;

    var BUG = '<svg class="ant__bug" viewBox="0 0 32 20" aria-hidden="true">' +
      '<g fill="currentColor">' +
        '<circle cx="9.4" cy="9" r="2.7"/>' +
        '<ellipse cx="16.2" cy="9.5" rx="2.8" ry="2.4"/>' +
        '<ellipse cx="23.6" cy="9.7" rx="4.4" ry="3.4"/>' +
      '</g>' +
      '<g fill="none" stroke="currentColor" stroke-width="1.3" stroke-linecap="round" stroke-linejoin="round">' +
        '<path class="ant__feel" d="M7.6 7.2 4.3 4.2M10.4 6.9 9 3.1"/>' +
        '<path class="ant__leg ant__leg--f" d="M14.2 11.6 10.6 16.6"/>' +
        '<path class="ant__leg ant__leg--m" d="M16.6 11.8 16.2 17"/>' +
        '<path class="ant__leg ant__leg--h" d="M19.6 11.5 22.6 15.8"/>' +
      '</g>' +
      '</svg>';

    var LOAD = '<svg class="ant__load" viewBox="0 0 14 14" aria-hidden="true">' +
      '<circle cx="7" cy="7" r="5.2" fill="none" stroke="currentColor" stroke-width="1.7"/>' +
      '<circle cx="7" cy="7" r="2" fill="currentColor"/>' +
      '</svg>';

    var PER_RUN = 14;
    var run = '';
    for (var i = 0; i < PER_RUN; i++) {
      /* 每只蚂蚁独立的步频、相位、体型与基线：整排不重样，像一群活的在走 */
      var bob = (0.9 + Math.random() * 0.5).toFixed(2);
      var leg = (0.52 + Math.random() * 0.16).toFixed(2);
      var phase = (-Math.random() * 1.6).toFixed(2);
      var scale = (0.85 + Math.random() * 0.28).toFixed(2);
      var y = (Math.random() * 5 - 2.5).toFixed(1);
      /* 间距疏密不一：多数 12–38px，约 1/4 概率挤成一簇 2–7px；最后一只固定 24px 作接缝，保证无缝循环 */
      var gap = Math.random() < 0.25 ? (2 + Math.random() * 5) : (12 + Math.random() * 26);
      if (i === PER_RUN - 1) gap = 24;
      run += '<span class="ant" style="--bob:' + bob + 's;--leg:' + leg + 's;--phase:' + phase + 's;' +
             '--scale:' + scale + ';--y:' + y + 'px;margin-right:' + gap.toFixed(1) + 'px">' +
             LOAD + BUG + '</span>';
    }
    track.innerHTML =
      '<span class="ants__run">' + run + '</span>' +
      '<span class="ants__run" aria-hidden="true">' + run + '</span>';
  })();

  /* 供测试/调试读取当前计算结果 */
  window.TIMER = {
    compute: function () { return compute(currentTime()); },
    settings: function () { return settings; }
  };
})();
