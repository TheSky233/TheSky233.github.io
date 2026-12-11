(function () {
  'use strict';

  var cfg = window.GEEK_CONFIG || {};
  var root = document.documentElement;

  /* dark mode */
  var toggle = document.getElementById('geek-theme-toggle');
  function syncToggleIcon() {
    if (!toggle) return;
    var icon = toggle.querySelector('i');
    icon.className = root.getAttribute('theme') === 'dark' ? 'fas fa-sun' : 'fas fa-moon';
  }
  syncToggleIcon();
  if (toggle) {
    toggle.addEventListener('click', function () {
      var dark = root.getAttribute('theme') === 'dark';
      if (dark) {
        root.removeAttribute('theme');
      } else {
        root.setAttribute('theme', 'dark');
      }
      try { localStorage.setItem('geek-theme', dark ? 'light' : 'dark'); } catch (e) {}
      syncToggleIcon();
      if (window.__geekGiscus) window.__geekGiscus(!dark);
    });
  }

  /* signature typewriter: type in, hold, delete, next line */
  var sigText = document.getElementById('geek-sig-text');
  if (sigText && cfg.signature && cfg.signature.length) {
    var lines = cfg.signature;
    var li = 0, ci = 0, deleting = false;
    sigText.textContent = '';
    var tick = function () {
      var line = lines[li];
      var delay;
      if (!deleting) {
        ci++;
        if (ci >= line.length) { deleting = true; delay = 2200; }
        else delay = 90 + Math.random() * 60;
      } else {
        ci--;
        if (ci <= 0) { deleting = false; li = (li + 1) % lines.length; delay = 600; }
        else delay = 45;
      }
      sigText.textContent = line.slice(0, ci);
      setTimeout(tick, delay);
    };
    setTimeout(tick, 400);
  }

  /* season date card */
  var now = new Date();
  var m = now.getMonth();
  var season = m < 3 ? 'spring' : m < 6 ? 'summer' : m < 9 ? 'autumn' : 'winter';
  var seasonImg = document.getElementById('geek-season-img');
  if (seasonImg && cfg.seasonBase) seasonImg.src = cfg.seasonBase + season + '.png';
  var seasonTitle = document.getElementById('geek-season-title');
  if (seasonTitle) seasonTitle.textContent = season.charAt(0).toUpperCase() + season.slice(1) + ' Wonderland';
  var todayEl = document.getElementById('geek-today');
  if (todayEl) {
    var monthsEng = ['Jan', 'Feb', 'March', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sept', 'Oct', 'Nov', 'Dec'];
    var day = now.getDate() < 10 ? '0' + now.getDate() : '' + now.getDate();
    todayEl.textContent = day + ' ' + monthsEng[m] + ', ' + now.getFullYear();
  }

  /* calendar */
  var cal = document.getElementById('geek-cal');
  if (cal) {
    var viewY = now.getFullYear();
    var viewM = now.getMonth();
    var renderCal = function () {
      var first = new Date(viewY, viewM, 1);
      var days = new Date(viewY, viewM + 1, 0).getDate();
      var lead = first.getDay();
      var html = '<div class="geek-cal-head">' +
        '<button type="button" data-cal="-1"><i class="fa fa-chevron-left"></i></button>' +
        '<span>' + viewY + ' 年 ' + (viewM + 1) + ' 月</span>' +
        '<button type="button" data-cal="1"><i class="fa fa-chevron-right"></i></button>' +
        '</div><div class="geek-cal-grid">';
      ['日', '一', '二', '三', '四', '五', '六'].forEach(function (d) {
        html += '<span class="dow">' + d + '</span>';
      });
      for (var i = 0; i < lead; i++) html += '<span class="day mute"></span>';
      for (var d = 1; d <= days; d++) {
        var isToday = d === now.getDate() && viewM === now.getMonth() && viewY === now.getFullYear();
        html += '<span class="day' + (isToday ? ' today' : '') + '">' + d + '</span>';
      }
      html += '</div>';
      cal.innerHTML = html;
    };
    cal.addEventListener('click', function (e) {
      var btn = e.target.closest('[data-cal]');
      if (!btn) return;
      viewM += parseInt(btn.getAttribute('data-cal'), 10);
      if (viewM < 0) { viewM = 11; viewY--; }
      if (viewM > 11) { viewM = 0; viewY++; }
      renderCal();
    });
    renderCal();
  }

  /* local search */
  var input = document.getElementById('geek-search-input');
  var results = document.getElementById('geek-search-results');
  var index = null;
  function escapeHtml(s) {
    return s.replace(/[&<>"']/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
    });
  }
  function renderResults(list) {
    if (!list.length) {
      results.innerHTML = '<div class="sr-empty">没有找到相关文章</div>';
    } else {
      results.innerHTML = list.slice(0, 8).map(function (item) {
        return '<a href="' + escapeHtml(item.url) + '">' +
          '<span class="sr-title">' + escapeHtml(item.title) + '</span>' +
          '<span class="sr-text">' + escapeHtml(item.date) + ' · ' + escapeHtml(item.text) + '…</span></a>';
      }).join('');
    }
    results.hidden = false;
  }
  function doSearch() {
    var q = input.value.trim().toLowerCase();
    if (!q) { results.hidden = true; return; }
    if (!index) return;
    renderResults(index.filter(function (item) {
      return item.title.toLowerCase().indexOf(q) !== -1 || item.text.toLowerCase().indexOf(q) !== -1;
    }));
  }
  if (input && results && cfg.searchIndex) {
    fetch(cfg.searchIndex).then(function (r) { return r.json(); }).then(function (data) {
      index = data;
      doSearch();
    }).catch(function () {});
    input.addEventListener('input', doSearch);
    input.addEventListener('focus', doSearch);
    document.addEventListener('click', function (e) {
      if (!e.target.closest('.geek-search')) results.hidden = true;
    });
  }

  /* scroll buttons */
  var top = document.getElementById('geek-top');
  var bottom = document.getElementById('geek-bottom');
  if (top) top.addEventListener('click', function () {
    window.scrollTo({ top: 0, behavior: 'smooth' });
  });
  if (bottom) bottom.addEventListener('click', function () {
    window.scrollTo({ top: document.body.scrollHeight, behavior: 'smooth' });
  });

  /* giscus comments */
  var gbox = document.getElementById('giscus-container');
  if (gbox && cfg.giscus && cfg.giscus.repo) {
    var g = cfg.giscus;
    var isLocal = location.hostname === 'localhost' || location.hostname === '127.0.0.1';
    var base = isLocal ? location.origin : (cfg.origin || location.origin);
    var themeUrl = function (dark) {
      // giscus.app 的 iframe 取不到 localhost 的自定义 CSS，本地预览退回内置主题
      if (isLocal) return dark ? 'dark' : 'light';
      return base + (dark ? g.themeDark : g.themeLight);
    };
    var isDark = function () { return root.getAttribute('theme') === 'dark'; };
    if (!g.categoryId) {
      gbox.innerHTML = '<div class="geek-comments-pending"><i class="fa fa-wrench"></i> 评论区待启用：需在 GitHub 仓库开启 Discussions 并安装 giscus 应用，然后填入 category_id。</div>';
    } else {
      var s = document.createElement('script');
      s.src = 'https://giscus.app/client.js';
      s.async = true;
      s.crossOrigin = 'anonymous';
      s.setAttribute('data-repo', g.repo);
      s.setAttribute('data-repo-id', g.repoId);
      s.setAttribute('data-category', g.category);
      s.setAttribute('data-category-id', g.categoryId);
      s.setAttribute('data-mapping', 'pathname');
      s.setAttribute('data-strict', '0');
      s.setAttribute('data-reactions-enabled', '1');
      s.setAttribute('data-emit-metadata', '0');
      s.setAttribute('data-input-position', 'top');
      s.setAttribute('data-theme', themeUrl(isDark()));
      s.setAttribute('data-lang', 'zh-CN');
      s.setAttribute('data-loading', 'lazy');
      gbox.appendChild(s);
      window.__geekGiscus = function (dark) {
        var f = gbox.querySelector('iframe.giscus-frame');
        if (f && f.contentWindow) {
          f.contentWindow.postMessage({ giscus: { setConfig: { theme: themeUrl(dark) } } }, 'https://giscus.app');
        }
      };
    }
  }
})();