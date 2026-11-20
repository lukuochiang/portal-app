/* icp — Cloud Storage Price Index, runtime logic. */
(function () {
  'use strict';

  var P = window.ICP;
  var $ = function (id) { return document.getElementById(id); };

  var params = new URLSearchParams(window.location.search);
  var DEFAULT_DATA = './data/prices.json';
  var override = params.get('src');
  /* only allow http(s) or path-like sources, never javascript: or data: */
  var DATA_URL = (override && /^(https?:\/\/|\/|\.\/)/i.test(override))
    ? override : DEFAULT_DATA;

  var el = {
    loading: $('loadingState'),
    error: $('errorState'),
    shell: $('shell'),
    errorText: $('errorText'),
    errorHint: $('errorHint'),
    retry: $('retryBtn'),
    headRow: $('headRow'),
    tbody: $('tbody'),
    tableScroll: $('tableScroll'),
    grid: $('grid'),
    currency: $('currencySelect'),
    search: $('searchInput'),
    refresh: $('refreshBtn'),
    share: $('shareBtn'),
    shareLabel: $('shareLabel'),
    theme: $('themeBtn'),
    themeLabel: $('themeLabel'),
    themeMeta: document.querySelector('meta[name="theme-color"]'),
    pricesUpdated: $('pricesUpdated'),
    ratesUpdated: $('ratesUpdated'),
    host: $('hostName'),
    rowCount: $('rowCount'),
    sortState: $('sortState'),
    bestNote: $('bestNote'),
    toast: $('toast')
  };

  var THEME_KEY = 'icp.theme';
  var THEME_MODES = ['system', 'light', 'dark'];
  var THEME_LABELS = { system: 'System', light: 'Light', dark: 'Dark' };

  var state = {
    data: null,
    target: 'CNY',
    tier: '50GB',
    direction: 'asc',
    query: '',
    busy: false
  };

  var paramCurrency = (params.get('currency') || '').toUpperCase();
  if (P.DISPLAY_CURRENCIES.indexOf(paramCurrency) !== -1) state.target = paramCurrency;
  var paramSort = params.get('sort');
  if (P.TIERS.indexOf(paramSort) !== -1) state.tier = paramSort;
  if (params.get('dir') === 'desc') state.direction = 'desc';

  /* ---------- theme ---------- */

  function readMode() {
    try {
      var v = localStorage.getItem(THEME_KEY);
      if (v === 'auto') { localStorage.setItem(THEME_KEY, 'system'); return 'system'; }
      return THEME_MODES.indexOf(v) !== -1 ? v : 'system';
    } catch (e) { return 'system'; }
  }

  function isDark() {
    var mode = readMode();
    return mode === 'dark' ||
      (mode === 'system' && window.matchMedia &&
       window.matchMedia('(prefers-color-scheme: dark)').matches);
  }

  function applyTheme() {
    var mode = readMode();
    var dark = isDark();
    document.documentElement.setAttribute('data-theme', dark ? 'dark' : 'light');
    document.documentElement.setAttribute('data-theme-choice', mode);
    el.theme.dataset.mode = mode;
    el.theme.setAttribute('aria-label', 'Theme: ' + THEME_LABELS[mode] + '. Click to change.');
    el.theme.title = 'Theme: ' + THEME_LABELS[mode];
    el.themeLabel.textContent = THEME_LABELS[mode];
    if (el.themeMeta) el.themeMeta.setAttribute('content', dark ? '#070c15' : '#f8fafc');
  }

  el.theme.addEventListener('click', function () {
    var next = THEME_MODES[(THEME_MODES.indexOf(readMode()) + 1) % THEME_MODES.length];
    try { localStorage.setItem(THEME_KEY, next); } catch (e) { /* ignore */ }
    applyTheme();
  });
  if (window.matchMedia) {
    var mq = window.matchMedia('(prefers-color-scheme: dark)');
    if (mq.addEventListener) mq.addEventListener('change', applyTheme);
  }
  applyTheme();

  /* ---------- view states ---------- */

  function setView(name) {
    el.loading.hidden = name !== 'loading';
    el.error.hidden = name !== 'error';
    el.shell.hidden = name !== 'ready';
  }

  var toastTimer;
  function toast(message) {
    el.toast.textContent = message;
    el.toast.classList.add('is-on');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(function () { el.toast.classList.remove('is-on'); }, 2200);
  }

  /* ---------- data fetching ---------- */

  function dataUrl(bust) {
    if (!bust) return DATA_URL;
    return DATA_URL + (DATA_URL.indexOf('?') === -1 ? '?' : '&') + '_=' + Date.now();
  }

  function load(refreshing) {
    el.refresh.disabled = true;
    if (!refreshing) setView('loading');
    else toast('Refreshing data…');

    fetch(dataUrl(!!refreshing), { cache: 'no-store' })
      .then(function (res) {
        if (!res.ok) throw new Error('HTTP ' + res.status + ' while reading pricing data');
        return res.json();
      })
      .then(function (raw) {
        state.data = P.normalize(raw);
        buildCurrencyOptions();
        buildHead();
        render();
        setView('ready');
        fitRows();
        if (refreshing) toast('Data refreshed');
      })
      .catch(function (err) {
        showError(err);
      })
      .then(function () {
        el.refresh.disabled = false;
      });
  }

  function showError(err) {
    var message = 'Failed to load pricing data. Please try again later.';
    if (err && err.message) message = err.message;
    el.errorText.textContent = message;
    el.errorHint.textContent = window.location.protocol === 'file:'
      ? 'Local JSON cannot be fetched over file://. Serve this folder with python3 -m http.server 8000 and reload.'
      : 'Data source: ' + DATA_URL + ' — make sure the JSON file is reachable, or pass ?src=<url>.';
    el.errorHint.hidden = false;
    setView('error');
  }

  el.retry.addEventListener('click', function () { load(true); });
  el.refresh.addEventListener('click', function () { if (!state.busy) load(true); });
  el.currency.addEventListener('change', function () {
    state.target = el.currency.value;
    render();
  });
  el.search.addEventListener('input', function () {
    state.query = el.search.value;
    render();
  });

  /* ---------- head / controls ---------- */

  function buildCurrencyOptions() {
    var frag = document.createDocumentFragment();
    P.DISPLAY_CURRENCIES.forEach(function (code) {
      if (typeof state.data.rates[code] !== 'number') return;
      var opt = document.createElement('option');
      opt.value = code;
      opt.textContent = code + ' (' + P.symbol(code).trim() + ')';
      frag.appendChild(opt);
    });
    el.currency.replaceChildren(frag);
    el.currency.value = state.target;
  }

  function buildHead() {
    el.headRow.querySelectorAll('th.col-tier').forEach(function (n) { n.remove(); });
    P.TIERS.forEach(function (tier) {
      var th = document.createElement('th');
      th.scope = 'col';
      th.className = 'col-tier';

      var btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'sort';
      btn.dataset.tier = tier;
      btn.setAttribute('aria-label', 'Sort by ' + tier + ' price');

      var label = document.createElement('span');
      label.textContent = tier;
      var arrows = document.createElement('span');
      arrows.className = 'arrows';
      arrows.setAttribute('aria-hidden', 'true');
      ['arrow--up', 'arrow--down'].forEach(function (cls) {
        var i = document.createElement('i');
        i.className = 'arrow ' + cls;
        arrows.appendChild(i);
      });
      btn.append(label, arrows);
      btn.addEventListener('click', function () { setSort(tier); });
      th.appendChild(btn);
      el.headRow.appendChild(th);
    });
  }

  function updateHead() {
    el.headRow.querySelectorAll('th.col-tier').forEach(function (th) {
      var btn = th.querySelector('.sort');
      var active = btn.dataset.tier === state.tier;
      if (active) {
        th.setAttribute('aria-sort', state.direction === 'asc' ? 'ascending' : 'descending');
      } else {
        th.removeAttribute('aria-sort');
      }
      th.querySelector('.arrow--up').classList.toggle('is-on', active && state.direction === 'asc');
      th.querySelector('.arrow--down').classList.toggle('is-on', active && state.direction === 'desc');
    });
  }

  function setSort(tier) {
    if (state.tier === tier) {
      state.direction = state.direction === 'asc' ? 'desc' : 'asc';
    } else {
      state.tier = tier;
      state.direction = 'asc';
    }
    render();
  }

  /* ---------- rows ---------- */

  function visibleRows() {
    var sorted = P.sortRegions(
      state.data.regions, state.tier, state.direction,
      state.data.rates, state.target
    );
    return P.filterRegions(sorted, state.query);
  }

  function render() {
    if (!state.data) return;
    var rates = state.data.rates;
    var best = P.bestByTier(state.data.regions, rates, state.target);
    var rows = visibleRows();
    var frag = document.createDocumentFragment();

    if (!rows.length) {
      var empty = document.createElement('tr');
      empty.className = 'empty-row';
      var cell = document.createElement('td');
      cell.colSpan = 2 + P.TIERS.length;
      cell.textContent = 'No regions match “' + state.query + '”';
      empty.appendChild(cell);
      frag.appendChild(empty);
    }

    rows.forEach(function (r) {
      var tr = document.createElement('tr');

      var tdRegion = document.createElement('td');
      tdRegion.className = 'col-country';
      var flag = document.createElement('span');
      flag.className = 'flag';
      flag.textContent = P.flagEmoji(r.iso);
      flag.setAttribute('aria-hidden', 'true');
      var name = document.createElement('span');
      name.className = 'region';
      name.textContent = r.name;
      tdRegion.append(flag, name);
      tr.appendChild(tdRegion);

      var tdCurrency = document.createElement('td');
      tdCurrency.className = 'col-currency';
      tdCurrency.textContent = r.currency;
      tr.appendChild(tdCurrency);

      P.TIERS.forEach(function (tier) {
        var local = r.prices[tier];
        var converted = P.convert(local, r.currency, state.target, rates);
        var bestCell = P.isBest(converted, best[tier]);

        var td = document.createElement('td');
        td.className = 'cell-price' + (bestCell ? ' is-best' : '');

        var line = document.createElement('div');
        line.className = 'price';
        line.appendChild(document.createTextNode(P.formatLocal(local) + ' '));
        var cur = document.createElement('span');
        cur.className = 'price__cur';
        cur.textContent = r.currency;
        line.appendChild(cur);
        if (bestCell) {
          var badge = document.createElement('span');
          badge.className = 'badge';
          badge.textContent = 'Best';
          line.appendChild(badge);
        }
        var sub = document.createElement('div');
        sub.className = 'converted';
        sub.textContent = P.formatConverted(converted, state.target);
        td.append(line, sub);
        tr.appendChild(td);
      });

      frag.appendChild(tr);
    });

    el.tbody.replaceChildren(frag);
    updateHead();

    el.pricesUpdated.textContent = state.data.meta.pricesUpdated || '—';
    el.ratesUpdated.textContent = (state.data.meta.ratesUpdated || 'snapshot').slice(0, 16);
    el.host.textContent = window.location.hostname || 'local file';
    el.rowCount.textContent = rows.length + ' of ' + state.data.regions.length + ' regions';
    el.sortState.textContent = 'sorted by ' + state.tier + ' ' +
      (state.direction === 'asc' ? '↑ lowest first' : '↓ highest first');
    el.bestNote.textContent = 'Best = lowest price in ' + state.target;
  }

  /* ---------- row fitting ---------- */

  /* the table card stretches to fill the viewport, so the row height is
     solved from the space actually left over: exactly VISIBLE_ROWS rows
     sit on screen and no dead space is left under the table */
  var VISIBLE_ROWS = 10;
  var fitTimer;
  var lastRowH = -1;

  function fitRows() {
    var scroll = el.tableScroll;
    var head = el.grid ? el.grid.tHead : null;
    if (!scroll || !head) return;
    var avail = scroll.clientHeight - head.offsetHeight;
    if (avail <= 0) return;
    /* keep the fraction: VISIBLE_ROWS rows then add up to exactly the space
       available, so neither a sliver of the next row nor a gap shows up */
    var h = avail / VISIBLE_ROWS;
    if (h < 36) h = 36;
    h = Math.round(h * 100) / 100;
    if (Math.abs(h - lastRowH) < 0.5) return;
    lastRowH = h;
    document.documentElement.style.setProperty('--row-h', h + 'px');
  }

  function scheduleFit() {
    clearTimeout(fitTimer);
    fitTimer = setTimeout(fitRows, 80);
  }

  /* the card size also changes when the viewport settles after first paint,
     so follow the element box rather than relying on resize alone */
  if (window.ResizeObserver) {
    new ResizeObserver(function () { fitRows(); }).observe(el.tableScroll);
  }
  window.addEventListener('resize', scheduleFit);

  /* ---------- share as image (plain canvas, no libraries) ---------- */

  var FONT = '-apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, Arial, sans-serif';

  function rounded(ctx, x, y, w, h, r) {
    ctx.beginPath();
    ctx.moveTo(x + r, y);
    ctx.lineTo(x + w - r, y);
    ctx.quadraticCurveTo(x + w, y, x + w, y + r);
    ctx.lineTo(x + w, y + h - r);
    ctx.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
    ctx.lineTo(x + r, y + h);
    ctx.quadraticCurveTo(x, y + h, x, y + h - r);
    ctx.lineTo(x, y + r);
    ctx.quadraticCurveTo(x, y, x + r, y);
    ctx.closePath();
  }

  function drawImage() {
    var rows = visibleRows();
    var best = P.bestByTier(state.data.regions, state.data.rates, state.target);
    var rates = state.data.rates;
    var tiers = P.TIERS;

    var pad = 28;
    var widths = [280, 100, 160, 160, 160, 160, 160];
    var W = 1240;
    var tableW = widths.reduce(function (a, b) { return a + b; }, 0);
    var top = 112;
    var headH = 36;
    var rowH = 32;
    var footH = 58;
    var H = top + headH + Math.max(rows.length, 1) * rowH + footH;

    var xs = [pad];
    widths.forEach(function (w) { xs.push(xs[xs.length - 1] + w); });

    var canvas = document.createElement('canvas');
    canvas.width = W * 2;
    canvas.height = H * 2;
    var ctx = canvas.getContext('2d');
    ctx.scale(2, 2);
    ctx.textBaseline = 'alphabetic';

    ctx.fillStyle = '#ffffff';
    ctx.fillRect(0, 0, W, H);
    ctx.textAlign = 'center';
    ctx.fillStyle = '#2563eb';
    ctx.font = 'bold 28px ' + FONT;
    ctx.fillText('Cloud Storage Price Index', W / 2, 44);
    ctx.fillStyle = '#6b7280';
    ctx.font = '15px ' + FONT;
    ctx.fillText('Find the best storage deal worldwide', W / 2, 68);
    ctx.fillStyle = '#9ca3af';
    ctx.font = '12px ' + FONT;
    ctx.fillText(
      'Shown in ' + state.target + ' · sorted by ' + state.tier + ' ' +
      (state.direction === 'asc' ? 'ascending' : 'descending') + ' · ' +
      rows.length + ' regions · ' + (state.data.meta.pricesUpdated || ''),
      W / 2, 90
    );

    ctx.fillStyle = '#f9fafb';
    ctx.fillRect(pad, top, tableW, headH);
    ctx.fillStyle = '#6b7280';
    ctx.font = '600 13px ' + FONT;
    ctx.textAlign = 'left';
    ctx.fillText('Country', xs[0] + 10, top + 23);
    ctx.fillText('Currency', xs[1] + 10, top + 23);
    tiers.forEach(function (tier, i) {
      ctx.textAlign = 'center';
      ctx.fillText(tier + (tier === state.tier ? (state.direction === 'asc' ? ' ↑' : ' ↓') : ''),
        (xs[2 + i] + xs[3 + i]) / 2, top + 23);
    });

    rows.forEach(function (r, idx) {
      var y = top + headH + idx * rowH;
      tiers.forEach(function (tier, i) {
        var converted = P.convert(r.prices[tier], r.currency, state.target, rates);
        if (P.isBest(converted, best[tier])) {
          ctx.fillStyle = '#ecfdf5';
          ctx.fillRect(xs[2 + i], y, widths[2 + i], rowH);
        }
      });
      ctx.strokeStyle = '#eef2f6';
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(pad, y + rowH - .5);
      ctx.lineTo(pad + tableW, y + rowH - .5);
      ctx.stroke();

      ctx.textAlign = 'left';
      ctx.fillStyle = '#0f172a';
      ctx.font = '500 13px ' + FONT;
      ctx.fillText(P.flagEmoji(r.iso) + '  ' + r.name, xs[0] + 10, y + 21);
      ctx.fillStyle = '#6b7280';
      ctx.font = '12px ' + FONT;
      ctx.fillText(r.currency, xs[1] + 10, y + 21);

      tiers.forEach(function (tier, i) {
        var cx = (xs[2 + i] + xs[3 + i]) / 2;
        var converted = P.convert(r.prices[tier], r.currency, state.target, rates);
        var localText = P.formatLocal(r.prices[tier]) + ' ' + r.currency;
        ctx.textAlign = 'center';
        ctx.fillStyle = '#0f172a';
        ctx.font = '600 12.5px ' + FONT;
        ctx.fillText(localText, cx, y + 14);
        ctx.fillStyle = '#9ca3af';
        ctx.font = '11px ' + FONT;
        ctx.fillText(P.formatConverted(converted, state.target), cx, y + 27);

        if (P.isBest(converted, best[tier])) {
          var bx = cx + ctx.measureText(localText).width / 2 + 6;
          ctx.fillStyle = '#10b981';
          rounded(ctx, bx, y + 3, 34, 14, 3);
          ctx.fill();
          ctx.fillStyle = '#ffffff';
          ctx.font = '600 9px ' + FONT;
          ctx.textAlign = 'center';
          ctx.fillText('Best', bx + 17, y + 13.5);
        }
      });
    });

    var fy = top + headH + Math.max(rows.length, 1) * rowH;
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(0, fy, W, footH);
    ctx.strokeStyle = '#e5e7eb';
    ctx.beginPath();
    ctx.moveTo(0, fy + .5);
    ctx.lineTo(W, fy + .5);
    ctx.stroke();
    ctx.fillStyle = '#3b82f6';
    ctx.font = 'bold 16px ' + FONT;
    ctx.textAlign = 'center';
    ctx.fillText('Generated by icp.fs.kg', W / 2, fy + 36);

    var link = document.createElement('a');
    link.download = 'cloud-storage-price-index.png';
    link.href = canvas.toDataURL('image/png');
    document.body.appendChild(link);
    link.click();
    link.remove();
  }

  function exportImage() {
    if (!state.data || state.busy) return;
    state.busy = true;
    el.share.disabled = true;
    el.refresh.disabled = true;
    el.shareLabel.textContent = 'Generating...';
    /* let the button label paint before the synchronous canvas work */
    setTimeout(function () {
      try {
        drawImage();
        toast('Image downloaded');
      } catch (err) {
        toast('Could not generate image');
      } finally {
        state.busy = false;
        el.share.disabled = false;
        el.refresh.disabled = false;
        el.shareLabel.textContent = 'Share as Image';
      }
    }, 30);
  }

  el.share.addEventListener('click', exportImage);

  /* ---------- go ---------- */
  load(false);
})();
