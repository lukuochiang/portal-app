/* ==========================================================================
   主题切换：跟随系统（🖥️）/ 夜间（🌙）/ 日间（☀️）
   在 <head> 中同步加载：先落 data-theme 防止首帧闪白/闪黑，
   DOM 就绪后再给 [data-theme-toggle] 按钮挂事件。
   ========================================================================== */
(function () {
  var KEY = 'jobless.theme';
  var MODES = ['auto', 'dark', 'light'];
  var ICON = { auto: '🖥️', dark: '🌙', light: '☀️' };
  var NAME = { auto: '跟随系统', dark: '夜间', light: '日间' };

  var root = document.documentElement;

  function current() {
    var v = root.getAttribute('data-theme');
    return MODES.indexOf(v) >= 0 ? v : 'auto';
  }

  function stored() {
    try {
      var v = localStorage.getItem(KEY);
      if (MODES.indexOf(v) >= 0) return v;
    } catch (e) { /* 隐私模式：退回跟随系统 */ }
    return 'auto';
  }

  /* ---- 把浏览器 chrome（地址栏）颜色跟当前底色对齐 ---- */
  function syncMeta() {
    var meta = document.querySelector('meta[name="theme-color"]');
    if (!meta) return;
    var paper = getComputedStyle(root).getPropertyValue('--paper').trim();
    if (paper) meta.setAttribute('content', paper);
  }

  function paint() {
    var mode = current();
    var btns = document.querySelectorAll('[data-theme-toggle]');
    for (var i = 0; i < btns.length; i++) {
      btns[i].textContent = ICON[mode];
      btns[i].setAttribute('aria-label', '主题：' + NAME[mode] + '，点击切换');
      btns[i].setAttribute('title', '主题：' + NAME[mode]);
    }
  }

  function set(mode) {
    root.setAttribute('data-theme', mode);
    try {
      localStorage.setItem(KEY, mode);
    } catch (e) { /* 忽略写入失败，本次会话内仍生效 */ }
    paint();
    syncMeta();
  }

  function cycle() {
    var i = MODES.indexOf(current());
    set(MODES[(i + 1) % MODES.length]);
  }

  /* 首帧：在样式计算之前定好主题 */
  root.setAttribute('data-theme', stored());

  function mount() {
    var btns = document.querySelectorAll('[data-theme-toggle]');
    for (var i = 0; i < btns.length; i++) {
      btns[i].addEventListener('click', cycle);
    }
    paint();
    syncMeta();
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', mount);
  } else {
    mount();
  }

  /* 跟随系统时，系统切换深浅色也要同步 chrome 颜色 */
  var mq = window.matchMedia && window.matchMedia('(prefers-color-scheme: dark)');
  if (mq) {
    var onChange = function () {
      if (current() === 'auto') syncMeta();
    };
    if (mq.addEventListener) mq.addEventListener('change', onChange);
    else if (mq.addListener) mq.addListener(onChange);
  }
})();
