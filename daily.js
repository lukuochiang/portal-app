(function () {
      var FIELDS = [
        ['睡眠时长', [
          '9 小时 12 分（含两次回笼）',
          '7 小时 40 分，中途醒了两次',
          '11 小时，创本月新高',
          '6 小时 05 分，被楼下装修叫醒',
          '8 小时 55 分，其中 40 分钟用来决定要不要起床',
          '10 小时 20 分，睡出了通宵的质感'
        ]],
        ['起床时间', [
          '11:47', '09:58', '13:02', '10:15', '12:30', '08:41'
        ]],
        ['今日产出', [
          '把简历从头读到尾，改了一个标点',
          '整理了桌面，又摆回了原样',
          '研究了三家公司的业务，没有投',
          '写完一段自我介绍，删掉重写了五次',
          '把「找工作」加进了待办清单第九项',
          '给绿萝浇了水，它看起来比我精神'
        ]],
        ['精神状态', [
          '稳定地不太稳定',
          '良好，前提是不看招聘软件',
          '轻度焦虑，重度松弛',
          '平和，像一杯放凉的水',
          '积极，但积极得有点心虚',
          '困，一种与睡眠无关的困'
        ]],
        ['求职进度', [
          '投了 3 份，收到 0 封回复',
          '在看机会，尚未出手',
          '简历已读，世界未读',
          '约了一个电话，改期到下周',
          '投了 1 份，反复检查了三遍邮箱',
          '今天主要在研究「要不要投」'
        ]],
        ['明日计划', [
          '明天一定早起',
          '把简历再改一版，这次真的改',
          '出门走走，顺便看看世界还招不招人',
          '上午投递，下午等消息，晚上假装不等',
          '学点新东西，从打开教程开始',
          '保持希望，但先睡觉'
        ]]
      ];

      var FISH = [
        '去楼下买杯咖啡，路上不要想工作的事。',
        '把手机调成静音，认真发十分钟呆。',
        '重新整理一下书架，按颜色排。',
        '出门走两公里，回来会觉得世界大一点。',
        '给自己做一顿正经的午饭，别吃泡面。',
        '打开招聘软件前，先深呼吸三次。',
        '看一集老剧，允许自己什么都不产出。',
        '给很久没联系的朋友发条消息，别聊工作。',
        '把今天的一件小事做完，就算胜利。'
      ];

      var WEEK = ['星期日', '星期一', '星期二', '星期三', '星期四', '星期五', '星期六'];
      var rowsEl = document.getElementById('rows');
      var dateEl = document.getElementById('date');
      var fishBox = document.getElementById('fishBox');
      var fishText = document.getElementById('fishText');

      function today() {
        var n = new Date();
        return new Date(n.getFullYear(), n.getMonth(), n.getDate());
      }

      /* 用日期做种子，保证同一天打开看到的是同一份 */
      function seedOf(d) {
        return d.getFullYear() * 10000 + (d.getMonth() + 1) * 100 + d.getDate();
      }

      function makeRandom(seed) {
        var s = seed % 2147483647;
        if (s <= 0) s += 2147483646;
        return function () {
          s = (s * 16807) % 2147483647;
          return (s - 1) / 2147483646;
        };
      }

      function pick(arr, rnd) {
        return arr[Math.floor(rnd() * arr.length) % arr.length];
      }

      function render(seed) {
        var rnd = makeRandom(seed);
        var html = '';

        FIELDS.forEach(function (f) {
          html += '<li><span class="rk">' + f[0] + '</span>' +
                  '<span class="rv">' + pick(f[1], rnd) + '</span></li>';
        });

        rowsEl.innerHTML = html;
      }

      var d = today();
      dateEl.textContent = d.getFullYear() + ' 年 ' + (d.getMonth() + 1) + ' 月 ' +
        d.getDate() + ' 日 · ' + WEEK[d.getDay()];

      render(seedOf(d));

      document.getElementById('shuffle').addEventListener('click', function () {
        render(Math.floor(Math.random() * 1000000) + 1);
      });

      document.getElementById('fish').addEventListener('click', function () {
        var rnd = makeRandom(Math.floor(Math.random() * 1000000) + 1);
        fishText.textContent = pick(FISH, rnd);
        fishBox.hidden = false;
      });
    })();
