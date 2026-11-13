(function () {
      /* ---- 求职状态 --------------------------------------------------
         三档可选：open / break / casual
         open   → OPEN TO OPPORTUNITIES  （正在寻找机会）
         break  → TAKING A BREAK         （暂时休息）
         casual → OPEN TO ANYTHING       （随缘，什么都可以聊）
         ---------------------------------------------------------------- */
      var JOB_STATUS = 'open';
      var STATUS_TEXT = {
        open: 'Open to opportunities',
        break: 'Taking a break',
        casual: 'Open to anything'
      };

      /* ---- 失业计时器 --------------------------------------------------
         填上开始待业那天（YYYY-MM-DD），状态行会追加「· 已待业 N 天」；
         留 null 则保持参考稿原样。也可用 ?since=2026-10-01 临时覆盖。
         ---------------------------------------------------------------- */
      var GAP_SINCE = null;

      var openEl = document.getElementById('open');
      if (openEl && STATUS_TEXT[JOB_STATUS]) {
        openEl.textContent = STATUS_TEXT[JOB_STATUS];
      }

      var counterEl = document.getElementById('counter');

      function parseISO(v) {
        if (!v || !/^\d{4}-\d{2}-\d{2}$/.test(v)) return null;
        var p = v.split('-');
        var d = new Date(+p[0], +p[1] - 1, +p[2]);
        return isNaN(d.getTime()) ? null : d;
      }

      var q = new URLSearchParams(location.search).get('since');
      var since = parseISO(q) || parseISO(GAP_SINCE);

      if (since && counterEl) {
        var now = new Date();
        var today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
        var n = Math.max(0, Math.round((today - since) / 86400000));
        counterEl.textContent = ' · 已待业 ' + n + ' 天';
      }
    })();
