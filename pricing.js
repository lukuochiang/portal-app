/* icp — pure pricing helpers.

   Loaded as a plain <script> in the browser (window.ICP) and via require()
   in the Node smoke tests. It has no DOM dependency, so conversion, sorting
   and best-price logic can be verified without a browser. */
(function (root, factory) {
  var api = factory();
  if (typeof module === 'object' && module.exports) module.exports = api;
  else root.ICP = api;
})(typeof globalThis !== 'undefined' ? globalThis : this, function () {
  'use strict';

  var TIERS = ['50GB', '200GB', '2TB', '6TB', '12TB'];

  /* Currencies offered as conversion targets; anything missing from the
     rate table is skipped by the UI. */
  var DISPLAY_CURRENCIES = [
    'CNY', 'USD', 'EUR', 'JPY', 'HKD', 'GBP', 'TWD', 'SGD',
    'AUD', 'CAD', 'KRW', 'INR', 'BRL', 'TRY'
  ];

  var SYMBOLS = {
    CNY: '¥', USD: '$', EUR: '€', JPY: '¥', HKD: 'HK$', GBP: '£',
    TWD: 'NT$', SGD: 'S$', AUD: 'A$', CAD: 'C$', KRW: '₩', INR: '₹',
    BRL: 'R$', TRY: '₺', THB: '฿', VND: '₫', PHP: '₱', RUB: '₽',
    IDR: 'Rp', MYR: 'RM', PLN: 'zł', CHF: 'CHF ', NOK: 'kr ',
    SEK: 'kr ', DKK: 'kr ', CZK: 'Kč ', HUF: 'Ft ', ZAR: 'R',
    NZD: 'NZ$', MXN: 'MX$', AED: 'AED ', SAR: 'SR ', ILS: '₪'
  };

  var numberFormat = new Intl.NumberFormat('en-US', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2
  });

  /* Validate and trim a raw JSON payload so a malformed snapshot cannot
     produce NaN prices or break the table. */
  function normalize(raw) {
    if (!raw || !raw.meta || !raw.rates || !Array.isArray(raw.regions)) {
      throw new Error('Unexpected data shape');
    }
    if (!raw.meta.tiers || raw.meta.tiers.join() !== TIERS.join()) {
      throw new Error('Unexpected plan tiers');
    }
    if (typeof raw.rates.CNY !== 'number' || raw.rates.CNY !== 1) {
      throw new Error('Rate table must be CNY based');
    }

    var regions = [];
    for (var i = 0; i < raw.regions.length; i++) {
      var r = raw.regions[i];
      if (!r || typeof r.name !== 'string' || !/^[A-Za-z]{2}$/.test(r.iso || '')) continue;
      if (typeof raw.rates[r.currency] !== 'number' || raw.rates[r.currency] <= 0) continue;
      var prices = {};
      var valid = true;
      for (var j = 0; j < TIERS.length; j++) {
        var v = r.prices && r.prices[TIERS[j]];
        if (typeof v !== 'number' || !isFinite(v) || v <= 0) { valid = false; break; }
        prices[TIERS[j]] = v;
      }
      if (valid) {
        regions.push({
          name: r.name,
          iso: r.iso.toUpperCase(),
          currency: r.currency,
          prices: prices
        });
      }
    }
    if (!regions.length) throw new Error('No usable pricing rows');

    return {
      meta: raw.meta,
      rates: raw.rates,
      regions: regions
    };
  }

  /* rates are "1 unit of currency -> CNY", so every conversion is one divide. */
  function convert(price, fromCurrency, toCurrency, rates) {
    var from = rates[fromCurrency];
    var to = rates[toCurrency];
    if (!from || !to) return NaN;
    return price * from / to;
  }

  /* Lowest converted price for each tier across the whole (unfiltered) set. */
  function bestByTier(regions, rates, target) {
    var best = {};
    for (var i = 0; i < TIERS.length; i++) best[TIERS[i]] = Infinity;
    for (var j = 0; j < regions.length; j++) {
      var r = regions[j];
      for (var k = 0; k < TIERS.length; k++) {
        var tier = TIERS[k];
        var value = convert(r.prices[tier], r.currency, target, rates);
        if (value < best[tier]) best[tier] = value;
      }
    }
    for (var m = 0; m < TIERS.length; m++) {
      if (!isFinite(best[TIERS[m]])) best[TIERS[m]] = 0;
    }
    return best;
  }

  /* Returns a new array. Rows missing the tier go last; ties keep the
     original order so the result is deterministic. */
  function sortRegions(regions, tier, direction, rates, target) {
    var desc = direction === 'desc';
    return regions
      .map(function (r, i) {
        var v = convert(r.prices[tier], r.currency, target, rates);
        return { r: r, i: i, v: isFinite(v) ? v : Infinity };
      })
      .sort(function (a, b) {
        if (a.v !== b.v) return desc ? b.v - a.v : a.v - b.v;
        return a.i - b.i;
      })
      .map(function (x) { return x.r; });
  }

  function filterRegions(regions, query) {
    var q = String(query || '').trim().toLowerCase();
    if (!q) return regions.slice();
    return regions.filter(function (r) {
      return r.name.toLowerCase().indexOf(q) !== -1 ||
        r.iso.toLowerCase().indexOf(q) !== -1 ||
        r.currency.toLowerCase().indexOf(q) !== -1;
    });
  }

  function flagEmoji(iso) {
    var s = String(iso || '').toUpperCase();
    if (!/^[A-Z]{2}$/.test(s)) return '';
    return String.fromCodePoint.apply(null, s.split('').map(function (c) {
      return 127397 + c.charCodeAt(0);
    }));
  }

  function formatLocal(price) {
    return String(price);
  }

  function symbol(code) {
    return SYMBOLS[code] || (code + ' ');
  }

  function formatConverted(value, currency) {
    if (!isFinite(value)) return '—';
    return symbol(currency) + numberFormat.format(value);
  }

  /* Small epsilon guards floating point noise when comparing to the minimum. */
  function isBest(value, minimum) {
    return isFinite(value) && isFinite(minimum) &&
      Math.abs(value - minimum) < 1e-9;
  }

  return {
    TIERS: TIERS,
    DISPLAY_CURRENCIES: DISPLAY_CURRENCIES,
    SYMBOLS: SYMBOLS,
    normalize: normalize,
    convert: convert,
    bestByTier: bestByTier,
    sortRegions: sortRegions,
    filterRegions: filterRegions,
    flagEmoji: flagEmoji,
    formatLocal: formatLocal,
    formatConverted: formatConverted,
    symbol: symbol,
    isBest: isBest
  };
});
