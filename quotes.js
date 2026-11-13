(function () {
      var QUOTES = [
        '没有工作的时候，也要按时吃饭——这是目前唯一能按时完成的事。',
        '简历是一次性的自我介绍，面试是二次确认，等待是长期作业。',
        '我不是没有目标，我只是暂时没有工位。',
        '早起的好处是，你能更早地发现自己今天也没什么事。',
        '把每一天过好，比把每一年规划好要难。',
        '失业不是失败，是把时间还给了自己——只是利息有点高。',
        '会做的事很多，愿意招我的公司暂时不多。',
        '不要焦虑，焦虑也不能抵扣房租。',
        '休息也是工作的一部分，只是没人给你发工资。',
        '投递是概率，等待是修行。',
        '世界很大，岗位很多，合适的那个还在路上。',
        '今天也没有消息，但今天的天气还不错。',
        '努力不一定有回报，但至少能让等待显得体面。',
        '我不是在躺平，我是在横向充电。'
      ];

      var quoteEl = document.getElementById('quote');

      function pickByDate() {
        var d = new Date();
        var seed = d.getFullYear() * 10000 + (d.getMonth() + 1) * 100 + d.getDate();
        return QUOTES[seed % QUOTES.length];
      }

      quoteEl.textContent = pickByDate();

      document.getElementById('next').addEventListener('click', function () {
        var i = QUOTES.indexOf(quoteEl.textContent);
        var next = i;
        /* 避免连续两次抽到同一句 */
        while (next === i) next = Math.floor(Math.random() * QUOTES.length);
        quoteEl.textContent = QUOTES[next];
      });
    })();
