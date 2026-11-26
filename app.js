(function () {
      /* ---- GAP 计时器（支持多人 + 页面内编辑）----------------------------
         数据存在 localStorage（键见 STORAGE_KEY），点标题右侧「编辑」即可
         增删姓名与起始日（本地时区，YYYY-MM-DD）。首次访问用 DEFAULTS。
         某人没有起始日、或列表为空，就保持参考稿的 "---" 与「等待配置」提示。
         也可以用 ?since=2026-10-01 临时覆盖第一个人的起始日（不写回存储）。
         ------------------------------------------------------------------ */
      var STORAGE_KEY = 'nap.tracker.people.v1';

      /* 内置头像：Emoji，无需外部图片；编辑面板里也能输入自定义字符 */
      var AVATARS = [
        '🙂', '🐱', '🐶', '🦊', '🐼', '🐧', '🐟', '🌱',
        '☕', '🌙', '⭐', '🍀', '🍞', '🫧', '🐰', '🪐'
      ];

      var DEFAULTS = [
        { name: '我', since: '2025-01-08', avatar: '🐱' },
        { name: '她', since: '2026-11-02', avatar: '🌙' },
      ];

      function normAvatar(v) {
        if (typeof v !== 'string') return '';
        var s = v.trim();
        if (!s) return '';
        /* 按字符（含代理对）截断到 2 个码位，避免存入超长串 */
        return Array.from(s).slice(0, 2).join('');
      }

      function normPeople(raw) {
        if (!Array.isArray(raw)) return null;
        var out = [];
        for (var i = 0; i < raw.length; i++) {
          var it = raw[i];
          if (!it || typeof it !== 'object') continue;
          var name = typeof it.name === 'string' ? it.name.trim() : '';
          if (!name) continue;
          var since = typeof it.since === 'string' ? it.since.trim() : '';
          out.push({
            name: name,
            since: /^\d{4}-\d{2}-\d{2}$/.test(since) ? since : '',
            avatar: normAvatar(it.avatar)
          });
        }
        return out;
      }

      function loadPeople() {
        try {
          var saved = normPeople(JSON.parse(localStorage.getItem(STORAGE_KEY)));
          if (saved) return saved;
        } catch (e) { /* 存储不可用或内容损坏时回退到默认值 */ }
        return DEFAULTS.map(function (p) {
          return { name: p.name, since: p.since, avatar: p.avatar };
        });
      }

      function savePeople(list) {
        try {
          localStorage.setItem(STORAGE_KEY, JSON.stringify(list));
        } catch (e) { /* 隐私模式可能不可写，忽略 */ }
      }

      function parseISO(v) {
        if (!v || !/^\d{4}-\d{2}-\d{2}$/.test(v)) return null;
        var p = v.split('-');
        var d = new Date(+p[0], +p[1] - 1, +p[2]);
        return isNaN(d.getTime()) ? null : d;
      }

      function fmt(d) {
        return d.getFullYear() + '.' +
          String(d.getMonth() + 1).padStart(2, '0') + '.' +
          String(d.getDate()).padStart(2, '0');
      }

      function pad(v, w) {
        var s = String(v);
        while (s.length < w) s = '0' + s;
        return s;
      }

      /* 从 a 到 b 的日历差：年 / 月 / 天 + 时 / 分 / 秒 / 毫秒 */
      function parts(a, b) {
        var y = b.getFullYear() - a.getFullYear();
        var mo = b.getMonth() - a.getMonth();
        var d = b.getDate() - a.getDate();
        var h = b.getHours() - a.getHours();
        var mi = b.getMinutes() - a.getMinutes();
        var s = b.getSeconds() - a.getSeconds();
        var ms = b.getMilliseconds() - a.getMilliseconds();

        if (ms < 0) { ms += 1000; s--; }
        if (s < 0) { s += 60; mi--; }
        if (mi < 0) { mi += 60; h--; }
        if (h < 0) { h += 24; d--; }
        if (d < 0) { d += new Date(b.getFullYear(), b.getMonth(), 0).getDate(); mo--; }
        if (mo < 0) { mo += 12; y--; }

        return { y: y, mo: mo, d: d, h: h, mi: mi, s: s, ms: ms };
      }

      /* ---- 渲染多人 + 统一计时循环 ---- */
      var peopleEl = document.getElementById('people');
      var editorEl = document.getElementById('editor');
      var rowsEl = document.getElementById('editor-rows');
      var editBtn = document.getElementById('edit-btn');

      var people = loadPeople();
      var qSince = parseISO(new URLSearchParams(location.search).get('since'));
      var refs = [];
      var ticking = false;

      function displayList() {
        var mapped = people.map(function (p, i) {
          return {
            name: p.name || '某人',
            since: parseISO(p.since),
            avatar: p.avatar || AVATARS[i % AVATARS.length]
          };
        });
        if (qSince && mapped.length) mapped[0].since = qSince;
        return mapped.filter(function (p) { return p.since; });
      }

      function unitCells() {
        return ['年', '月', '天', '时', '分', '秒', '毫秒'].map(function (l) {
          return '<span class="u"><b>0</b><i>' + l + '</i></span>';
        }).join('');
      }

      function buildPerson(p) {
        var el = document.createElement('div');
        el.className = 'person';
        el.innerHTML =
          '<div class="person-top">' +
            '<span class="avatar" aria-hidden="true"></span>' +
            '<span class="who"></span></div>' +
          '<p class="days" aria-live="polite">' +
            '<span class="num">---</span><span class="unit">Days</span></p>' +
          '<div class="units" aria-hidden="true" hidden>' + unitCells() + '</div>' +
          '<p class="hint">GAP 计时器等待配置</p>';
        el.querySelector('.avatar').textContent = p.avatar;
        el.querySelector('.who').textContent = p.name;
        return el;
      }

      function tick() {
        var now = new Date();
        for (var i = 0; i < refs.length; i++) {
          var r = refs[i];
          var p = now < r.p.since
            ? { y: 0, mo: 0, d: 0, h: 0, mi: 0, s: 0, ms: 0 }
            : parts(r.p.since, now);

          r.cells[0].textContent = String(p.y);
          r.cells[1].textContent = String(p.mo);
          r.cells[2].textContent = String(p.d);
          r.cells[3].textContent = pad(p.h, 2);
          r.cells[4].textContent = pad(p.mi, 2);
          r.cells[5].textContent = pad(p.s, 2);
          r.cells[6].textContent = pad(p.ms, 3);

          /* 大号天数只在跨天时改，避免每帧都写 aria-live */
          var n = Math.max(0, Math.floor((now - r.p.since) / 86400000));
          if (n !== r.lastDays) {
            r.lastDays = n;
            r.numEl.textContent = String(n);
            r.hintEl.textContent = n === 0
              ? '自 ' + fmt(r.p.since) + ' 起 · 第 1 天'
              : '自 ' + fmt(r.p.since) + ' 起';
            r.daysEl.setAttribute('aria-label',
              r.p.name + ' 已待业 ' + p.y + ' 年 ' + p.mo + ' 个月 ' + p.d + ' 天');
          }
        }
        requestAnimationFrame(tick);
      }

      function render() {
        var list = displayList();
        refs = [];
        peopleEl.innerHTML = '';

        if (list.length === 0) {
          peopleEl.innerHTML =
            '<p class="days" aria-live="polite">' +
              '<span class="num">---</span><span class="unit">Days</span></p>' +
            '<p class="hint">GAP 计时器等待配置</p>';
          return;
        }

        refs = list.map(function (p) {
          var el = buildPerson(p);
          peopleEl.appendChild(el);
          el.querySelector('.units').hidden = false;
          return {
            p: p,
            daysEl: el.querySelector('.days'),
            numEl: el.querySelector('.num'),
            hintEl: el.querySelector('.hint'),
            cells: el.querySelectorAll('.units b'),
            lastDays: -1
          };
        });

        if (!ticking) {
          ticking = true;
          requestAnimationFrame(tick);
        }
      }

      /* ---- 头像选择弹层 ------------------------------------------------ */
      var popEl = null;      // 当前打开的面板
      var popBtn = null;     // 触发面板的按钮

      function closeAvatarPop() {
        if (popEl) { popEl.remove(); popEl = null; }
        if (popBtn) {
          popBtn.setAttribute('aria-expanded', 'false');
          popBtn = null;
        }
      }

      function applyAvatar(btn, value) {
        var v = normAvatar(value) || AVATARS[0];
        btn.dataset.value = v;
        btn.textContent = v;
      }

      function openAvatarPop(btn) {
        if (popBtn === btn) { closeAvatarPop(); return; }
        closeAvatarPop();

        var pop = document.createElement('div');
        pop.className = 'avatar-pop';
        pop.setAttribute('role', 'dialog');
        pop.setAttribute('aria-label', '选择头像');

        var grid = document.createElement('div');
        grid.className = 'avatar-grid';
        for (var i = 0; i < AVATARS.length; i++) {
          (function (a) {
            var b = document.createElement('button');
            b.type = 'button';
            b.className = 'avatar-opt';
            b.textContent = a;
            if (btn.dataset.value === a) b.classList.add('is-on');
            b.addEventListener('click', function () {
              applyAvatar(btn, a);
              closeAvatarPop();
            });
            grid.appendChild(b);
          })(AVATARS[i]);
        }

        var custom = document.createElement('input');
        custom.type = 'text';
        custom.className = 'avatar-input';
        custom.maxLength = 4;
        custom.placeholder = '自定义头像（如 🦦）';
        custom.setAttribute('aria-label', '自定义头像，1 到 2 个字符');
        if (AVATARS.indexOf(btn.dataset.value) < 0) custom.value = btn.dataset.value;
        custom.addEventListener('input', function () {
          applyAvatar(btn, custom.value);
        });

        pop.appendChild(grid);
        pop.appendChild(custom);
        document.body.appendChild(pop);

        /* 定位到按钮正下方，右侧超界时向左收 */
        var r = btn.getBoundingClientRect();
        var pw = pop.offsetWidth;
        var left = r.left + window.pageXOffset;
        var maxLeft = window.pageXOffset + document.documentElement.clientWidth - pw - 8;
        if (left > maxLeft) left = Math.max(8, maxLeft);
        pop.style.top = (r.bottom + window.pageYOffset + 6) + 'px';
        pop.style.left = left + 'px';

        popEl = pop;
        popBtn = btn;
        btn.setAttribute('aria-expanded', 'true');
        custom.focus();
      }

      document.addEventListener('click', function (e) {
        if (!popEl) return;
        if (popEl.contains(e.target) || (popBtn && popBtn.contains(e.target))) return;
        closeAvatarPop();
      });

      document.addEventListener('keydown', function (e) {
        if (e.key === 'Escape' && popEl) {
          var b = popBtn;
          closeAvatarPop();
          if (b) b.focus();
        }
      });

      window.addEventListener('resize', closeAvatarPop);
      window.addEventListener('scroll', closeAvatarPop, true);

      /* ---- 编辑面板 ---------------------------------------------------- */
      function makeRow(p, fallback) {
        var row = document.createElement('div');
        row.className = 'editor-row';

        var av = document.createElement('button');
        av.type = 'button';
        av.className = 'avatar-pick';
        av.dataset.value = p && p.avatar ? p.avatar : (fallback || AVATARS[0]);
        av.textContent = av.dataset.value;
        av.setAttribute('aria-label', '选择头像');
        av.setAttribute('aria-haspopup', 'dialog');
        av.setAttribute('aria-expanded', 'false');
        av.addEventListener('click', function () {
          openAvatarPop(av);
        });

        var name = document.createElement('input');
        name.type = 'text';
        name.className = 'f-name';
        name.placeholder = '姓名';
        name.value = p && p.name ? p.name : '';
        name.autocomplete = 'off';
        name.spellcheck = false;
        name.setAttribute('aria-label', '姓名');

        var date = document.createElement('input');
        date.type = 'date';
        date.className = 'f-date';
        date.value = p && p.since ? p.since : '';
        date.setAttribute('aria-label', '起始日');

        var del = document.createElement('button');
        del.type = 'button';
        del.className = 'row-del';
        del.textContent = '×';
        del.setAttribute('aria-label', '删除这一行');
        del.addEventListener('click', function () {
          closeAvatarPop();
          row.remove();
        });

        row.appendChild(av);
        row.appendChild(name);
        row.appendChild(date);
        row.appendChild(del);
        return row;
      }

      function fillEditor() {
        closeAvatarPop();
        rowsEl.innerHTML = '';
        if (people.length === 0) {
          rowsEl.appendChild(makeRow(null));
          return;
        }
        for (var i = 0; i < people.length; i++) {
          rowsEl.appendChild(makeRow(people[i], AVATARS[i % AVATARS.length]));
        }
      }

      function setEditorOpen(open) {
        if (open) fillEditor();
        else closeAvatarPop();
        editorEl.hidden = !open;
        editBtn.setAttribute('aria-expanded', open ? 'true' : 'false');
        editBtn.textContent = open ? '收起' : '编辑';
        if (open) {
          var first = rowsEl.querySelector('.f-name');
          if (first) first.focus();
        }
      }

      editBtn.addEventListener('click', function () {
        setEditorOpen(editorEl.hidden);
      });

      document.getElementById('add-row').addEventListener('click', function () {
        var row = makeRow(null, AVATARS[rowsEl.children.length % AVATARS.length]);
        rowsEl.appendChild(row);
        row.querySelector('.f-name').focus();
      });

      document.getElementById('cancel-edit').addEventListener('click', function () {
        setEditorOpen(false);
      });

      editorEl.addEventListener('submit', function (e) {
        e.preventDefault();

        var rows = rowsEl.querySelectorAll('.editor-row');
        var next = [];
        var bad = null;

        for (var i = 0; i < rows.length; i++) {
          var avEl = rows[i].querySelector('.avatar-pick');
          var nameEl = rows[i].querySelector('.f-name');
          var dateEl = rows[i].querySelector('.f-date');
          var name = nameEl.value.trim();
          var since = dateEl.value.trim();

          if (!name) continue;
          if (!parseISO(since)) {
            dateEl.setAttribute('aria-invalid', 'true');
            if (!bad) bad = dateEl;
            continue;
          }
          dateEl.removeAttribute('aria-invalid');
          next.push({
            name: name,
            since: since,
            avatar: normAvatar(avEl.dataset.value)
          });
        }

        if (bad) {
          bad.focus();
          return;
        }

        people = next;
        savePeople(people);
        render();
        setEditorOpen(false);
      });

      render();

      /* ---- 主题：跟随系统 / 日间 / 夜间 ----
         data-theme-choice 存用户选择，data-theme 存实际生效的浅/深主题 */
      var THEME_KEY = 'nap.theme';
      var THEME_MODES = ['system', 'light', 'dark'];
      var THEME_LABELS = { system: '跟随系统', light: '日间', dark: '夜间' };

      var rootEl = document.documentElement;
      var meta = document.querySelector('meta[name="theme-color"]');
      var themeBtn = document.querySelector('[data-theme-toggle]');

      function readMode() {
        try {
          var v = localStorage.getItem(THEME_KEY);
          if (v === 'auto') { localStorage.setItem(THEME_KEY, 'system'); return 'system'; }
          return THEME_MODES.indexOf(v) >= 0 ? v : 'system';
        } catch (e) { return 'system'; }
      }

      function isDark(mode) {
        return mode === 'dark' ||
          (mode === 'system' && window.matchMedia &&
           window.matchMedia('(prefers-color-scheme: dark)').matches);
      }

      /* 跟着当前实际底色改浏览器 chrome 颜色 */
      function syncMeta() {
        if (!meta) return;
        var paper = getComputedStyle(rootEl).getPropertyValue('--paper').trim();
        if (paper) meta.setAttribute('content', paper);
      }

      function applyTheme() {
        var mode = readMode();
        rootEl.setAttribute('data-theme', isDark(mode) ? 'dark' : 'light');
        rootEl.setAttribute('data-theme-choice', mode);
        if (themeBtn) {
          themeBtn.dataset.mode = mode;
          themeBtn.setAttribute('aria-label', '主题：' + THEME_LABELS[mode] + '，点击切换');
          themeBtn.setAttribute('title', '主题：' + THEME_LABELS[mode]);
        }
        syncMeta();
      }

      if (themeBtn) {
        themeBtn.addEventListener('click', function () {
          var next = THEME_MODES[(THEME_MODES.indexOf(readMode()) + 1) % THEME_MODES.length];
          try { localStorage.setItem(THEME_KEY, next); } catch (e) {}
          applyTheme();
        });
      }

      if (window.matchMedia) {
        var mq = window.matchMedia('(prefers-color-scheme: dark)');
        if (mq.addEventListener) mq.addEventListener('change', applyTheme);
        else if (mq.addListener) mq.addListener(applyTheme);
      }
      applyTheme();

      /* ---- 木鱼键：按压反馈 + 功德计数（本地保存） ---------------------- */
      var MERIT_KEY = 'nap.merit.v1';
      var meritBtn = document.getElementById('muyu-btn');
      var meritEl = document.getElementById('merit-count');

      function loadMerit() {
        try {
          var n = parseInt(localStorage.getItem(MERIT_KEY), 10);
          return isFinite(n) && n > 0 ? Math.floor(n) : 0;
        } catch (e) { return 0; }
      }

      function paintMerit(n) {
        if (meritEl) meritEl.textContent = String(n).padStart(4, '0');
      }

      var merit = loadMerit();
      paintMerit(merit);

      if (meritBtn) {
        meritBtn.addEventListener('click', function () {
          merit += 1;
          paintMerit(merit);
          try { localStorage.setItem(MERIT_KEY, String(merit)); } catch (e) {}
          try { if (navigator.vibrate) navigator.vibrate(8); } catch (e) {}

          meritBtn.classList.remove('is-tapped');
          void meritBtn.offsetWidth;
          meritBtn.classList.add('is-tapped');
          window.setTimeout(function () { meritBtn.classList.remove('is-tapped'); }, 180);

          var pop = document.createElement('span');
          pop.className = 'merit-pop';
          pop.textContent = '+1';
          meritBtn.appendChild(pop);
          window.setTimeout(function () { pop.remove(); }, 700);
        });
      }
    })();
