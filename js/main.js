/* ==========================================================================
   MIXUE. — YOUR SSH GATEWAY.
   原生 JS：导航 / Hero 打字机 / 模拟终端 / 命令复制。无依赖、无构建。
   安全边界：不执行任何系统命令，不 eval，不使用 Function，终端只能跳两个固定地址。
   ========================================================================== */
(function () {
  'use strict'

  var reduceMotion =
    typeof window.matchMedia === 'function' &&
    window.matchMedia('(prefers-reduced-motion: reduce)').matches

  /* 站点名称 / 提示符：由 index.html 头部的域名脚本写入 window.SITE_BRAND */
  var BRAND = window.SITE_BRAND || { name: 'MIXUE.', slug: 'mixue' }
  var PROMPT = 'guest@' + BRAND.slug + ':~$'

  /* 填充正文里的 data-brand 占位；没有脚本时保留 HTML 里写死的默认名称 */
  ;(function fillBrand() {
    var slots = document.querySelectorAll('[data-brand]')
    for (var i = 0; i < slots.length; i++) {
      var key = slots[i].getAttribute('data-brand')
      if (key === 'name') slots[i].textContent = BRAND.name
      else if (key === 'slug') slots[i].textContent = BRAND.slug
      else if (key === 'prompt') slots[i].textContent = PROMPT
    }
  })()

  /* ------------------------------------------------------------------------
     1. 导航：移动端折叠 + 当前区块高亮
     ------------------------------------------------------------------------ */
  ;(function nav() {
    var toggle = document.getElementById('nav-toggle')
    var menu = document.getElementById('nav-menu')
    var links = document.querySelectorAll('[data-nav-link]')
    if (!toggle || !menu) return

    function setOpen(open) {
      toggle.setAttribute('aria-expanded', open ? 'true' : 'false')
      toggle.setAttribute('aria-label', open ? 'Close navigation' : 'Open navigation')
      menu.setAttribute('data-open', open ? 'true' : 'false')
    }

    toggle.addEventListener('click', function () {
      setOpen(toggle.getAttribute('aria-expanded') !== 'true')
    })

    document.addEventListener('keydown', function (event) {
      if (event.key === 'Escape') setOpen(false)
    })

    window.addEventListener('resize', function () {
      if (window.innerWidth > 860) setOpen(false)
    })

    menu.addEventListener('click', function (event) {
      if (event.target.closest && event.target.closest('a')) setOpen(false)
    })

    var ids = ['home', 'services', 'commands', 'about']

    function syncActive() {
      var probe = window.pageYOffset + 140
      var current = ids[0]

      for (var i = 0; i < ids.length; i++) {
        var section = document.getElementById(ids[i])
        if (section && section.offsetTop <= probe) current = ids[i]
      }

      for (var j = 0; j < links.length; j++) {
        if (links[j].getAttribute('data-nav-link') === current) {
          links[j].setAttribute('aria-current', 'true')
        } else {
          links[j].removeAttribute('aria-current')
        }
      }
    }

    window.addEventListener('scroll', syncActive, { passive: true })
    syncActive()
  })()

  /* ------------------------------------------------------------------------
     2. Hero：逐字打出命令，再逐行吐输出
     HTML 里已写好完整内容：无 JS 或减少动态效果时直接显示终态。
     ------------------------------------------------------------------------ */
  ;(function heroTyping() {
    var typed = document.getElementById('hero-typed')
    var out = document.getElementById('hero-out')
    var state = document.getElementById('hero-state')
    if (!typed || !out || reduceMotion) return

    var COMMAND = './welcome.sh'
    var LINES = [
      { text: 'Initializing MIXUE gateway...', tone: 'out' },
      { text: 'Loading SSH services...', tone: 'out' },
      { text: 'Checking portal configuration...', tone: 'out' },
      { text: 'System ready.', tone: 'ok' }
    ]

    function setState(label) {
      if (!state) return
      state.innerHTML = '<span class="chip__dot"></span>' + label
    }

    setState('BOOT')
    typed.textContent = ''
    out.innerHTML = ''

    var char = 0
    var typer = window.setInterval(function () {
      char += 1
      typed.textContent = COMMAND.slice(0, char)

      if (char < COMMAND.length) return
      window.clearInterval(typer)

      var index = 0
      var reveal = window.setInterval(function () {
        var item = LINES[index]
        var row = document.createElement('div')
        row.className = 'term__line ' + (item.tone === 'ok' ? 'term__ok' : 'term__out')

        var span = document.createElement('span')
        span.textContent = item.text
        row.appendChild(span)
        out.appendChild(row)

        index += 1
        if (index >= LINES.length) {
          window.clearInterval(reveal)
          setState('READY')
        }
      }, 260)
    }, 32)
  })()

  /* ------------------------------------------------------------------------
     3. 模拟终端
     ------------------------------------------------------------------------ */
  ;(function terminal() {
    var box = document.getElementById('console-panel')
    var out = document.getElementById('console-out')
    var form = document.getElementById('console-form')
    var input = document.getElementById('console-input')
    if (!box || !out || !form || !input) return

    /* 唯二允许跳转的地址，写死在这里，不接受任何外部输入 */
    var SERVICES = {
      cloudssh: { name: 'CloudSSH', url: 'https://cloudssh.kuochiang.cc/' },
      sshterm: { name: 'SSHTerm', url: 'https://ternssh.kuochiang.cc/' }
    }

    var HELP = [
      ['help', 'list every supported command'],
      ['about', 'what MIXUE. is'],
      ['services', 'both SSH services, URLs and config state'],
      ['cloudssh', 'open CloudSSH in a new tab'],
      ['sshterm', 'open SSHTerm in a new tab'],
      ['clear', 'clear the console output'],
      ['date', 'your local time']
    ]

    var history = []
    var cursor = -1

    function scrollDown() {
      out.scrollTop = out.scrollHeight
    }

    function addLine(kind, text, withPrompt) {
      var row = document.createElement('div')
      row.className = 'console__line console__line--' + kind

      if (withPrompt) {
        var prompt = document.createElement('span')
        prompt.className = 'console__prompt'
        prompt.setAttribute('aria-hidden', 'true')
        prompt.textContent = PROMPT
        row.appendChild(prompt)
      }

      var span = document.createElement('span')
      span.textContent = text
      row.appendChild(span)

      out.appendChild(row)
      scrollDown()
    }

    function openService(id) {
      var service = SERVICES[id]
      if (!service) {
        addLine('err', id + ': not configured')
        return
      }
      addLine('ok', 'Opening ' + service.name + ' → ' + service.url)
      window.open(service.url, '_blank', 'noopener,noreferrer')
    }

    function execute(raw) {
      var text = raw.trim()
      addLine('in', text, true)
      if (!text) return

      if (history[history.length - 1] !== text) history.push(text)
      cursor = -1

      var head = text.split(/\s+/)[0]
      var command = head.toLowerCase()

      switch (command) {
        case 'help':
          addLine('out', 'Available commands:')
          for (var i = 0; i < HELP.length; i++) {
            addLine('out', '  ' + pad(HELP[i][0]) + HELP[i][1])
          }
          break

        case 'about':
          addLine('out', BRAND.name + ' — YOUR SSH GATEWAY.')
          addLine('out', 'A lightweight gateway for accessing remote terminal services.')
          addLine('dim', 'One place. Two SSH services. Your remote world.')
          break

        case 'services':
          addLine('out', '2 services configured:')
          addLine('ok', '[01] CloudSSH — Cloud-based SSH access.')
          addLine('out', '     url     ' + SERVICES.cloudssh.url)
          addLine('out', '     command cloudssh')
          addLine('dim', '     status  unknown (no monitoring attached)')
          addLine('ok', '[02] SSHTerm — Web-based SSH terminal.')
          addLine('out', '     url     ' + SERVICES.sshterm.url)
          addLine('out', '     command sshterm')
          addLine('dim', '     status  unknown (no monitoring attached)')
          break

        case 'cloudssh':
        case 'sshterm':
          openService(command)
          break

        case 'clear':
          out.innerHTML = ''
          break

        case 'date':
          addLine('out', new Date().toString())
          break

        default:
          addLine('err', 'command not found: ' + head)
      }
    }

    function pad(text) {
      var out = text
      while (out.length < 10) out += ' '
      return out
    }

    form.addEventListener('submit', function (event) {
      event.preventDefault()
      var value = input.value
      input.value = ''
      execute(value)
    })

    input.addEventListener('keydown', function (event) {
      if (event.key === 'ArrowUp') {
        if (!history.length) return
        event.preventDefault()
        cursor = cursor < 0 ? history.length - 1 : Math.max(0, cursor - 1)
        input.value = history[cursor]
        return
      }

      if (event.key === 'ArrowDown') {
        if (cursor < 0) return
        event.preventDefault()
        cursor += 1
        if (cursor >= history.length) {
          cursor = -1
          input.value = ''
        } else {
          input.value = history[cursor]
        }
        return
      }

      if (event.key.toLowerCase() === 'l' && (event.ctrlKey || event.metaKey)) {
        event.preventDefault()
        out.innerHTML = ''
      }
    })

    /* 点终端任意位置都能继续输入，但不抢走文本选中 */
    box.addEventListener('click', function (event) {
      if (event.target === input) return
      var selection = window.getSelection()
      if (selection && String(selection).length) return
      input.focus()
    })
  })()

  /* ------------------------------------------------------------------------
     4. 命令复制 + 轻提示
     ------------------------------------------------------------------------ */
  ;(function copyCommands() {
    var toast = document.getElementById('toast')
    var toastTimer = null
    var buttonTimers = new Map()

    function showToast(message) {
      if (!toast) return
      toast.textContent = message
      toast.setAttribute('data-show', 'true')
      window.clearTimeout(toastTimer)
      toastTimer = window.setTimeout(function () {
        toast.removeAttribute('data-show')
      }, 1800)
    }

    function copyText(text) {
      if (navigator.clipboard && window.isSecureContext) {
        return navigator.clipboard.writeText(text).then(
          function () {
            return true
          },
          function () {
            return fallbackCopy(text)
          },
        )
      }
      return Promise.resolve(fallbackCopy(text))
    }

    function fallbackCopy(text) {
      if (typeof document.execCommand !== 'function') return false
      try {
        var area = document.createElement('textarea')
        area.value = text
        area.setAttribute('readonly', '')
        area.style.position = 'fixed'
        area.style.top = '-1000px'
        area.style.opacity = '0'
        document.body.appendChild(area)
        area.select()
        var ok = document.execCommand('copy')
        document.body.removeChild(area)
        return ok
      } catch (error) {
        return false
      }
    }

    document.addEventListener('click', function (event) {
      var button = event.target.closest ? event.target.closest('[data-copy]') : null
      if (!button) return

      var text = button.getAttribute('data-copy') || ''

      button.textContent = 'COPYING…'

      copyText(text).then(function (ok) {
        button.textContent = ok ? 'COPIED' : 'COPY FAILED'
        button.setAttribute('data-copied', ok ? 'true' : 'false')
        showToast(ok ? 'COPIED TO CLIPBOARD' : 'COPY FAILED — SELECT MANUALLY')

        /* 每个按钮各自计时，连续点不同按钮不会互相清掉状态 */
        var previous = buttonTimers.get(button)
        if (previous) window.clearTimeout(previous)

        buttonTimers.set(
          button,
          window.setTimeout(function () {
            button.textContent = 'COPY'
            button.removeAttribute('data-copied')
            buttonTimers.delete(button)
          }, 1800),
        )
      })
    })
  })()

  /* ------------------------------------------------------------------------
     5. 页脚年份
     ------------------------------------------------------------------------ */
  ;(function footerYear() {
    var year = document.getElementById('year')
    if (year) year.textContent = String(new Date().getFullYear())
  })()
})()
