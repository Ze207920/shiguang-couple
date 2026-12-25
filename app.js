/* 拾光 · 网页应用前端逻辑（静态共享版）
 * 合规边界：不读取、不监听任何聊天记录；仅在用户主动提交文字后做本地规则语气识别；
 * 数据保存在当前浏览器 localStorage；情侣双人通过「绑定对象码 + 共享备份包合并」同步，
 * 未接入服务端账号、实时云同步或大模型密钥。
 */
(function () {
  'use strict';

  var STORAGE_KEY = 'shiguang_web_v1';
  var DAY = 24 * 60 * 60 * 1000;

  var ICONS = {
    sun: '<svg class="icon-inline" viewBox="0 0 20 20" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round"><circle cx="10" cy="10" r="3.4"/><path d="M10 1.8v2M10 16.2v2M1.8 10h2M16.2 10h2M4.2 4.2l1.4 1.4M14.4 14.4l1.4 1.4M15.8 4.2l-1.4 1.4M5.6 14.4l-1.4 1.4"/></svg>',
    image: '<svg class="icon-inline" viewBox="0 0 20 20" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linejoin="round"><rect x="2.5" y="3.5" width="15" height="13" rx="2.5"/><circle cx="7" cy="8" r="1.4"/><path d="M3.5 14.5l4-4 3 3 2.5-2 3.5 3.5"/></svg>',
    drop: '<svg class="icon-inline" viewBox="0 0 20 20" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linejoin="round"><path d="M10 17c4.2 0 7-2.8 7-6.2 0-3.9-3.8-6-7-9-3.2 3-7 5.1-7 9 0 3.4 2.8 6.2 7 6.2z"/></svg>',
    user: '<svg class="icon-inline" viewBox="0 0 20 20" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round"><circle cx="10" cy="6.5" r="3.2"/><path d="M3.5 16.5c.8-3.2 3-4.8 6.5-4.8s5.7 1.6 6.5 4.8"/></svg>',
    heart: '<svg class="icon-inline" viewBox="0 0 20 20" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linejoin="round"><path d="M10 16.5s-6.5-4-6.5-8.2a3.7 3.7 0 0 1 6.5-2.4 3.7 3.7 0 0 1 6.5 2.4c0 4.2-6.5 8.2-6.5 8.2z"/></svg>',
    lock: '<svg class="icon-inline" viewBox="0 0 20 20" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round"><rect x="4" y="9" width="12" height="9" rx="2"/><path d="M7 9V6.5a3 3 0 0 1 6 0V9"/><circle cx="10" cy="13.5" r="1" fill="currentColor" stroke="none"/></svg>',
    check: '<svg class="icon-sm" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M3.5 8.5l3 3 6-6.5"/></svg>',
    chat: '<svg class="icon-inline" viewBox="0 0 22 22" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linejoin="round"><path d="M3.5 5.5A2.5 2.5 0 0 1 6 3h10a2.5 2.5 0 0 1 2.5 2.5v8A2.5 2.5 0 0 1 16 16H9l-4 3v-3H6a2.5 2.5 0 0 1-2.5-2.5v-8z"/><path d="M7.5 8h7M7.5 11h4.5" stroke-linecap="round"/></svg>',
    photo: '<svg class="icon-inline" viewBox="0 0 22 22" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linejoin="round"><rect x="2.5" y="4" width="17" height="14" rx="2.5"/><circle cx="8" cy="9" r="1.6"/><path d="M3 16l5-5 3.5 3.5L14 12l5 4"/></svg>',
    people: '<svg class="icon-inline" viewBox="0 0 44 44" fill="none" stroke="currentColor" stroke-width="1.6"><circle cx="17" cy="18" r="5"/><path d="M8 32c1-5 4-7 9-7s8 2 9 7" stroke-linecap="round"/><circle cx="29" cy="19" r="4.2"/><path d="M23 31c.6-4 3-6 6-6 3.4 0 5.8 2 6.4 6" stroke-linecap="round"/></svg>',
    chevron: '<svg class="icon-inline" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"><path d="M6 3.5l4.5 4.5L6 12.5"/></svg>',
    download: '<svg class="icon-inline" viewBox="0 0 20 20" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"><path d="M10 3v10m0 0l-3.5-3.5M10 13l3.5-3.5M3.5 16.5h13"/></svg>'
  };

  var TABS = [
    { key: 'today', label: '今天', icon: 'sun' },
    { key: 'memories', label: '回忆', icon: 'image' },
    { key: 'calm', label: '冷静', icon: 'drop' },
    { key: 'mine', label: '我的', icon: 'user' }
  ];

  var MOODS = [
    { label: '很累', face: '<path d="M12 29c3-2 9-2 12 0M14 20h.1M22 20h.1"/>' },
    { label: '有点闷', face: '<path d="M13 28c2.5-1.5 7.5-1.5 10 0M14 20h.1M22 20h.1"/>' },
    { label: '还好', face: '<path d="M14 25h8M14 20h.1M22 20h.1"/>' },
    { label: '不错', face: '<path d="M13 24c2.5 2 7.5 2 10 0M14 20h.1M22 20h.1"/>' },
    { label: '很甜', face: '<path d="M12 23c3 4 9 4 12 0M14 20h.1M22 20h.1"/>' }
  ];

  function moodFaceSvg(level, size) {
    var m = MOODS[level];
    if (!m) return '';
    var s = size || 32;
    return '<span class="mood-face"><svg width="' + s + '" height="' + s +
      '" viewBox="0 0 36 36" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round">' +
      m.face + '</svg></span>';
  }

  function esc(value) {
    return String(value == null ? '' : value)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  }

  function pad(n) { return n < 10 ? '0' + n : String(n); }

  function formatDate(d) {
    return d.getFullYear() + '.' + pad(d.getMonth() + 1) + '.' + pad(d.getDate());
  }

  function inputDate(d) {
    return d.getFullYear() + '-' + pad(d.getMonth() + 1) + '-' + pad(d.getDate());
  }

  function greeting(d) {
    var weeks = ['周日', '周一', '周二', '周三', '周四', '周五', '周六'];
    var h = d.getHours();
    var p = h < 6 ? '凌晨好' : h < 11 ? '早上好' : h < 14 ? '中午好' : h < 18 ? '下午好' : '晚上好';
    return (d.getMonth() + 1) + '月' + d.getDate() + '日 ' + weeks[d.getDay()] + '，' + p;
  }

  function daysBetween(a, b) {
    var start = new Date(String(a).replace(/\./g, '-'));
    if (isNaN(start.getTime())) return 0;
    return Math.max(0, Math.floor(Math.abs(((b || new Date()).getTime() - start.getTime()) / DAY)));
  }

  function uid() {
    return 'm' + Date.now().toString(36) + Math.random().toString(36).slice(2, 7);
  }

  function defaultState() {
    var anniversary = inputDate(new Date(Date.now() - 428 * DAY));
    return {
      version: 2,
      profile: {
        name: '我',
        partnerName: '小满',
        anniversary: anniversary,
        bound: true,
        paired: false,
        bindCode: '',
        demo: true
      },
      memories: [
        {
          id: 'demo-sea',
          title: '去年的海边黄昏',
          date: '2025.08.17',
          photos: ['assets/海边黄昏合影.jpg'],
          chatLines: ['以后吵架我们都先冷静十分钟好不好', '好，拉钩'],
          author: '小满',
          createdAt: Date.now() - 100000
        },
        {
          id: 'demo-cafe',
          title: '常去的那家咖啡馆',
          date: '2026.03.12',
          photos: ['assets/咖啡馆回忆.jpg'],
          chatLines: ['下次还坐靠窗的位置', '嗯，你点拿铁我点美式'],
          author: '我',
          createdAt: Date.now() - 200000
        },
        {
          id: 'demo-ten',
          title: '那天说好的十分钟',
          date: '2026.06.02',
          photos: [],
          chatLines: ['先抱一下，再讲道理', '拉钩上吊，一百年不许变'],
          author: '我',
          createdAt: Date.now() - 300000
        }
      ],
      mood: 2,
      todayStatus: freshTodayStatus(2),
      calmDraft: '',
      lastAnalysis: null,
      remindCursor: 0,
      inviteCode: '',
      lastSyncAt: ''
    };
  }

  function freshTodayStatus(mine) {
    return {
      date: inputDate(new Date()),
      mine: mine,
      partner: null,
      mineAt: Date.now(),
      partnerAt: 0
    };
  }

  function currentToday() {
    var today = inputDate(new Date());
    if (!state.todayStatus || typeof state.todayStatus !== 'object' || state.todayStatus.date !== today) {
      state.todayStatus = freshTodayStatus(state.mood);
      saveState();
    }
    state.todayStatus.mine = state.mood;
    return state.todayStatus;
  }

  function loadState() {
    try {
      var raw = localStorage.getItem(STORAGE_KEY);
      if (!raw) return defaultState();
      var parsed = JSON.parse(raw);
      if (!parsed || !Array.isArray(parsed.memories) || !parsed.profile) return defaultState();
      parsed.version = 2;
      parsed.mood = typeof parsed.mood === 'number' ? parsed.mood : 2;
      parsed.todayStatus = (parsed.todayStatus && typeof parsed.todayStatus === 'object')
        ? parsed.todayStatus
        : freshTodayStatus(parsed.mood);
      parsed.calmDraft = typeof parsed.calmDraft === 'string' ? parsed.calmDraft : '';
      parsed.lastAnalysis = null;
      parsed.remindCursor = parsed.remindCursor || 0;
      parsed.inviteCode = parsed.inviteCode || '';
      parsed.lastSyncAt = parsed.lastSyncAt || '';
      parsed.profile.paired = !!parsed.profile.paired;
      // 兼容旧版字段 pairCode
      parsed.profile.bindCode = parsed.profile.bindCode || parsed.profile.pairCode || '';
      delete parsed.profile.pairCode;
      parsed.profile.name = parsed.profile.name || '我';
      parsed.profile.partnerName = parsed.profile.partnerName || 'TA';
      return parsed;
    } catch (err) {
      return defaultState();
    }
  }

  var state = loadState();
  var ui = {
    tab: 'today',
    modal: null,
    edit: null,
    bindDraft: null
  };

  function saveState() {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify({
        version: 2,
        profile: state.profile,
        memories: state.memories,
        mood: state.mood,
        todayStatus: state.todayStatus,
        calmDraft: state.calmDraft,
        remindCursor: state.remindCursor,
        inviteCode: state.inviteCode,
        lastSyncAt: state.lastSyncAt
      }));
    } catch (err) {
      toast('本机存储空间不足，请减少照片或导出备份后清理');
    }
  }

  var toastTimer = null;
  function toast(msg, duration) {
    var el = document.getElementById('toast');
    el.textContent = msg;
    el.classList.add('show');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(function () { el.classList.remove('show'); }, duration || 2600);
  }

  function isDesktop() {
    return window.matchMedia && window.matchMedia('(min-width: 1024px)').matches;
  }

  function coverOf(m) {
    return (m.photos && m.photos.length) ? m.photos[0] : '';
  }

  function photoCount(m) {
    return (m.photos && m.photos.length) || 0;
  }

  function analyzeTone(text) {
    var risky = ['每次都', '你总是', '从来不', '受够了', '真烦', '烦死了', '分手', '累死了',
      '随便你', '不想理', '你根本', '够了', '凭什么', '真讨厌', '懒得说', '别管我'];
    var gentle = ['希望', '我们', '可以吗', '对不起', '抱抱', '慢慢', '聊一聊', '有点难过'];
    var hits = risky.filter(function (w) { return text.indexOf(w) >= 0; });
    var soft = gentle.filter(function (w) { return text.indexOf(w) >= 0; }).length;
    var score = Math.max(8, Math.min(96, hits.length * 32 + 14 - soft * 8));
    var level = score >= 55 ? 'high' : score >= 32 ? 'medium' : 'low';
    return {
      level: level,
      score: score,
      label: level === 'high' ? '情绪偏高' : level === 'medium' ? '有点上头' : '语气平和',
      description: hits.length
        ? '这句话里有 ' + hits.length + ' 处容易让对方难受的表达。要先看看你们当初的样子吗？'
        : '此刻语气还算平和，也可以看看回忆再决定要不要发。',
      suggestion: level === 'low' ? '' : '我有点难过，想先和你慢慢说清楚，可以吗？',
      hits: hits,
      engine: '本地演示规则 · 未接入大模型'
    };
  }

  function pickMemory() {
    var pool = state.memories.filter(function (m) {
      return photoCount(m) > 0 || (m.chatLines && m.chatLines.length > 0);
    });
    if (!pool.length) return null;
    var idx = (state.remindCursor || 0) % pool.length;
    state.remindCursor = idx + 1;
    saveState();
    return pool[idx];
  }

  /* ---------- 渲染导航 ---------- */
  function navButtons(compact) {
    return TABS.map(function (t) {
      return '<button type="button" class="tab-item' + (ui.tab === t.key ? ' active' : '') + '" ' +
        'data-action="nav" data-tab="' + t.key + '" aria-current="' + (ui.tab === t.key ? 'page' : 'false') + '">' +
        ICONS[t.icon] + '<span>' + t.label + '</span></button>';
    }).join('');
  }

  function renderNav() {
    document.getElementById('sidebar').innerHTML =
      '<div class="brand"><span class="brand-mark">' + ICONS.heart + '</span><span>拾光</span></div>' +
      '<div class="side-nav">' + navButtons(true) + '</div>' +
      '<div class="side-foot"><strong>拾光 · 绑定对象共享</strong>' +
      '<span>数据只存在本机浏览器；与对方通过共享备份包合并，不上传、不监听聊天</span></div>';
    document.getElementById('bottomTabs').innerHTML =
      '<div class="tab-pill">' + navButtons(false) + '</div>';
  }

  /* ---------- 渲染：今天双方状态 ---------- */
  function renderTodayPair() {
    var today = currentToday();
    var p = state.profile;
    var partnerMood = (typeof today.partner === 'number' && MOODS[today.partner]) ? today.partner : null;
    var mineLabel = MOODS[state.mood] ? MOODS[state.mood].label : '还好';
    var partnerNote = partnerMood !== null
      ? (today.partnerAt ? '来自 ' + esc(formatDate(new Date(today.partnerAt))) + ' 的共享包' : '已同步')
      : '';

    return '<div class="card today-pair-card">' +
      '<div class="row-between" style="margin-bottom:12px"><div class="rel-name">今天的状态 · 双方可见</div>' +
      '<span class="tag-pill">' + esc(String(today.date).slice(5)) + '</span></div>' +
      '<div class="today-pair">' +
      '<div class="pair-side">' +
      '<div class="pair-who">我 · ' + esc(p.name || '我') + '</div>' +
      moodFaceSvg(state.mood, 28) +
      '<div class="pair-mood">' + esc(mineLabel) + '</div>' +
      '<div class="hint">本机已更新</div>' +
      '</div>' +
      '<div class="pair-side is-partner">' +
      '<div class="pair-who">' + esc(p.partnerName || '对方') + '</div>' +
      (partnerMood !== null
        ? moodFaceSvg(partnerMood, 28) +
          '<div class="pair-mood">' + esc(MOODS[partnerMood].label) + '</div>' +
          '<div class="hint">' + partnerNote + '</div>'
        : '<div class="pair-wait">还没收到对方今天的状态<br>导入对方的共享包后即可看到</div>') +
      '</div>' +
      '</div>' +
      '<div class="pair-note"><span class="hint">通过共享包互相同步（非实时），不会覆盖各自的心情</span>' +
      '<button type="button" class="btn btn-secondary btn-sm" data-action="pack-copy">发状态给对方</button></div>' +
      '</div>';
  }

  /* ---------- 渲染：今天 ---------- */
  function renderToday() {
    var p = state.profile;
    var days = p.bound ? daysBetween(p.anniversary) : 0;
    var latest = state.memories.slice().sort(function (a, b) { return (b.createdAt || 0) - (a.createdAt || 0); })[0];
    var cover = latest ? coverOf(latest) : '';
    var summary = latest
      ? photoCount(latest) + ' 张照片 · ' + ((latest.chatLines && latest.chatLines.length) || 0) + ' 段聊天摘录'
      : '';

    var html = '<div class="main-inner">' +
      '<div class="page-heading"><div class="greeting">' + esc(greeting(new Date())) + '</div>' +
      '<h1 class="page-title">今天，也好好说话</h1></div>' +

      '<div class="card rel-card" data-action="bind-open" role="button" tabindex="0">' +
      '<span class="avatar-circle">' + ICONS.people + '</span>' +
      '<span class="grow"><span class="rel-name">' + (p.bound ? '已和 ' + esc(p.partnerName) + ' 一起' : '还没有绑定亲密对象') + '</span>' +
      '<div class="sub-text">' + (p.bound
        ? '在一起的第 ' + days + ' 天 · ' + (p.paired ? '绑定对象码 ' + esc(p.bindCode) : '未设置绑定对象码')
        : '设置称呼与纪念日，输入绑定对象码即可绑定') + '</div></span>' +
      (p.paired ? '<span class="badge-check">' + ICONS.check + '</span>' : '<span class="tag-pill">去绑定</span>') +
      '</div>' +

      '<div class="card mood-card"><div class="mood-title">此刻心情怎么样</div><div class="mood-row">' +
      MOODS.map(function (m, i) {
        return '<button type="button" class="mood-item' + (state.mood === i ? ' active' : '') + '" ' +
          'data-action="mood" data-level="' + i + '" aria-pressed="' + (state.mood === i) + '">' +
          moodFaceSvg(i, 32) +
          '<span>' + m.label + '</span></button>';
      }).join('') +
      '</div><div class="hint">选好后发给对方，对方导入共享包就能看到你今天的状态</div></div>' +

      renderTodayPair() +

      '<button type="button" class="btn btn-primary" data-action="go-calm">' + ICONS.drop + '有点上头，先冷静一下</button>';

    if (latest) {
      html += '<div class="section-title">最近存入</div>' +
        '<div class="card preview-card" data-action="memory-detail" data-id="' + esc(latest.id) + '" role="button" tabindex="0">' +
        (cover ? '<img class="thumb" src="' + esc(cover) + '" alt="' + esc(latest.title) + '" />'
               : '<div class="thumb thumb-text">' + esc((latest.chatLines && latest.chatLines[0]) || '聊天摘录').slice(0, 18) + '</div>') +
        '<span class="grow"><span class="rel-name truncate">' + esc(latest.title) + '</span>' +
        '<div class="hint">' + esc(latest.date || '') + ' · ' + esc(summary) + '</div></span>' +
        '<span class="chevron">' + ICONS.chevron + '</span></div>';
    } else {
      html += '<div class="empty-state" style="margin-top:16px"><div class="empty-icon">' + ICONS.heart + '</div>' +
        '<div class="empty-title">存下第一段共同回忆</div>' +
        '<div class="empty-desc">一段聊天摘录或一张照片，都会在需要时陪你缓一缓</div>' +
        '<button type="button" class="btn btn-secondary" data-action="upload-photo">去存回忆</button></div>';
    }

    if (isDesktop()) {
      html += '<div class="card" style="margin-top:20px"><div class="rel-name" style="margin-bottom:14px">这一周，你们一起走过的</div>' +
        '<div class="timeline">' +
        '<div><div class="timeline-day">周一</div><div class="timeline-text">存入 3 张海边的照片</div></div>' +
        '<div><div class="timeline-day">周三</div><div class="timeline-text">一起用了一次「冷静一下」</div></div>' +
        '<div><div class="timeline-day">今天</div><div class="timeline-text">互相说了一句好好说话</div></div>' +
        '</div></div>';
    }
    return html + '</div>';
  }

  /* ---------- 渲染：回忆库 ---------- */
  function renderMemories() {
    var p = state.profile;
    var days = p.bound ? daysBetween(p.anniversary) : 0;
    var list = state.memories.slice().sort(function (a, b) { return (b.createdAt || 0) - (a.createdAt || 0); });

    var html = '<div class="main-inner">' +
      '<div class="page-heading"><h1 class="page-title">我们的回忆</h1>' +
      '<p class="page-sub">只有你主动存入的内容，才会出现在这里</p></div>' +

      '<div class="card stats-strip">' +
      '<div><div class="stat-num">' + (p.bound ? days : '—') + '</div><div class="stat-label">在一起的天数</div></div>' +
      '<div><div class="stat-num">' + list.length + '</div><div class="stat-label">共同存入的回忆</div></div>' +
      '<div><div class="stat-num">' + (p.paired ? '2 人' : '未绑定') + '</div><div class="stat-label">' + (p.paired ? '绑定对象码 ' + esc(p.bindCode) : '绑定对象码') + '</div></div>' +
      '</div>' +

      '<div class="card rel-card" data-action="bind-open" role="button" tabindex="0">' +
      '<span class="avatar-circle">' + ICONS.heart + '</span>' +
      '<span class="grow"><span class="rel-name">' + (p.paired ? '已绑定对象 · ' + esc(p.partnerName) : '绑定亲密对象') + '</span>' +
      '<div class="hint">' + (p.paired
        ? (state.lastSyncAt ? '最近同步：' + esc(state.lastSyncAt) : '通过「导出共享包 → 对方导入合并」交换回忆')
        : '两人使用同一个绑定对象码，再交换共享备份包即可共享回忆') + '</div></span>' +
      '<span class="chevron">' + ICONS.chevron + '</span></div>' +

      '<div class="upload-row">' +
      '<button type="button" class="upload-box" data-action="upload-chat">' + ICONS.chat + '<span>存一段聊天</span></button>' +
      '<button type="button" class="upload-box" data-action="upload-photo">' + ICONS.photo + '<span>存几张照片</span></button>' +
      '</div>' +
      '<div class="section-title">最近存入</div>';

    if (list.length) {
      html += '<div class="memory-grid">' + list.map(function (m) {
        var cover = coverOf(m);
        return '<div class="memory-tile" data-action="memory-detail" data-id="' + esc(m.id) + '" role="button" tabindex="0">' +
          (cover
            ? '<img class="tile-photo" src="' + esc(cover) + '" alt="' + esc(m.title) + '" />'
            : '<div class="tile-photo text-only">' + esc((m.chatLines && m.chatLines[0]) || '一段聊天摘录') + '</div>') +
          '<div class="tile-title truncate">' + esc(m.title) + '</div>' +
          '<div class="tile-date">' + esc(m.date || '') + (m.author ? ' · ' + esc(m.author) : '') + '</div></div>';
      }).join('') + '</div>';
    } else {
      html += '<div class="empty-state"><div class="empty-icon">' + ICONS.image + '</div>' +
        '<div class="empty-title">还没有存入回忆</div>' +
        '<div class="empty-desc">把想留住的聊天摘录和照片放在这里，情绪上头时它们会提醒你</div>' +
        '<button type="button" class="btn btn-secondary" data-action="upload-photo">存第一段回忆</button></div>';
    }
    return html + '</div>';
  }

  /* ---------- 渲染：冷静一下（仅在「冷静」页展示） ---------- */
  function renderCalmPanel() {
    var a = state.lastAnalysis;
    var html = '<div class="main-inner">' +
      '<div class="page-heading"><h1 class="page-title">冷静一下</h1><p class="page-sub">先在这里把情绪放一放</p></div>' +

      '<div class="notice-card">' + ICONS.lock +
      '<span>写下此刻想对 TA 说的话。AI 只识别你主动输入的这段文字，不会读取微信聊天记录。</span></div>' +

      '<div class="card input-card">' +
      '<textarea class="calm-textarea" data-action="calm-input" ' +
      'placeholder="把此刻最想说的话写下来…" maxlength="500" aria-label="此刻想对 TA 说的话">' + esc(state.calmDraft) + '</textarea>' +
      '<div class="row-between"><span class="hint">仅自己可见 · 不会发送给对方</span><span class="hint">' + state.calmDraft.length + '/500</span></div>' +
      '</div>' +
      '<button type="button" class="btn btn-primary" data-action="analyze">识别一下这段话</button>';

    if (a) {
      html += '<div class="card result-card" style="margin-top:16px">' +
        '<div class="row-between"><span class="result-title">语气识别</span>' +
        '<span class="tag-pill' + (a.level === 'high' ? ' tag-warn' : '') + '">' + esc(a.label) + '</span></div>' +
        '<div class="result-desc">' + esc(a.description) + '</div>' +
        '<div class="bar-bg"><div class="bar-fill" style="width:' + a.score + '%"></div></div>' +
        (a.suggestion ? '<div class="suggestion-box">温和一点可以这样说：「' + esc(a.suggestion) + '」</div>' : '') +
        '<div class="row" style="gap:8px">' +
        (a.suggestion ? '<button type="button" class="btn btn-secondary btn-sm" data-action="suggest">换个说法</button>' : '') +
        '<button type="button" class="btn btn-secondary btn-sm" data-action="show-memory">看看我们的回忆</button>' +
        '</div>' +
        '<div class="hint">识别引擎：' + esc(a.engine) + '</div></div>';
    }

    html += '<div class="demo-note">识别在你主动提交后进行 · 数据仅存本机浏览器</div></div>';
    return html;
  }

  /* ---------- 渲染：我的 ---------- */
  function renderMine() {
    return '<div class="main-inner">' +
      '<div class="page-heading"><h1 class="page-title">我的</h1><p class="page-sub">拾光 · 只属于你们的安静角落</p></div>' +
      '<div class="card row"><span class="avatar-circle">' + ICONS.user + '</span>' +
      '<span class="grow"><span class="rel-name">' + esc(state.profile.name || '我') +
      (state.profile.bindCode ? ' <span class="tag-pill" style="margin-left:8px">' + esc(state.profile.bindCode) + '</span>' : '') + '</span>' +
      '<div class="hint">绑定对象 · 数据仅保存在本机浏览器</div></span></div>' +
      '<div class="card menu-card">' +
      '<button type="button" class="menu-item" data-action="bind-open"><span>绑定对象码设置</span><span class="chevron">' + ICONS.chevron + '</span></button>' +
      (state.profile.paired || state.profile.bound
        ? '<button type="button" class="menu-item danger" data-action="bind-unbind"><span>取消绑定</span><span class="chevron">' + ICONS.chevron + '</span></button>'
        : '') +
      '<button type="button" class="menu-item" data-action="pack-copy"><span>复制共享包内容（含今天的状态）</span><span class="chevron">' + ICONS.chevron + '</span></button>' +
      '<button type="button" class="menu-item" data-action="pack-paste"><span>粘贴对方的共享包内容（同步状态与回忆）</span><span class="chevron">' + ICONS.chevron + '</span></button>' +
      '<button type="button" class="menu-item" data-action="data-export"><span>导出共享备份包（下载 JSON 文件）</span><span class="chevron">' + ICONS.download + '</span></button>' +
      '<button type="button" class="menu-item" data-action="sync-import"><span>导入对方的共享包文件</span><span class="chevron">' + ICONS.chevron + '</span></button>' +
      '<button type="button" class="menu-item" data-action="data-clear"><span>清空所有回忆</span><span class="chevron">' + ICONS.chevron + '</span></button>' +
      '<button type="button" class="menu-item danger" data-action="data-reset"><span>恢复演示数据</span><span class="chevron">' + ICONS.chevron + '</span></button>' +
      '</div><input id="syncImportInput" type="file" accept=".json,.txt,application/json,text/plain" hidden />' +
      '<div class="card card-flat stack"><div class="rel-name">怎么发给对方？</div>' +
      '<div class="sub-text">方式一（推荐，不用找文件）：点「复制共享包内容」，把整段文字粘贴到微信发给对方；对方点「粘贴对方的共享包内容」即可合并回忆，并在「今天」页看到双方的心情状态，不会覆盖各自的心情。</div>' +
      '<div class="sub-text">方式二（文件）：点「导出共享备份包」，文件会下载到浏览器「下载」文件夹（如 拾光-共享包-XXXXXX-20261225.json），把文件发给对方，对方点「导入对方的共享包文件」选择它合并；若微信拦截 .json，可改名为 .txt 再发。</div>' +
      '<div class="sub-text">如果在内置预览或手机浏览器里找不到下载文件，请直接用方式一。</div></div>' +
      '<div class="card card-flat stack"><div class="rel-name">我们的原则</div>' +
      '<div class="sub-text">· 不监听、不读取任何微信聊天记录</div>' +
      '<div class="sub-text">· 只分析你在网页内主动输入的文字</div>' +
      '<div class="sub-text">· 你存入的回忆可随时删除，数据只在本机</div>' +
      '<div class="sub-text">· 取消绑定只解除对象关系，已存入的回忆会保留</div>' +
      '<div class="sub-text">· 共享备份包含全部照片与文字，请只发给信任的人</div></div>' +
      '<div class="card" style="border:1px solid var(--line);box-shadow:none">' +
      '<div class="rel-name" style="margin-bottom:6px">关于此网页版</div>' +
      '<div class="hint" style="line-height:1.8">当前为静态共享版：两人使用同一绑定对象码后，通过「导出共享备份包 → 对方导入合并」交换回忆，暂不支持实时云同步；语气识别使用本地关键词规则，未接入大模型、账号登录与消息推送。</div></div>' +
      '</div>';
  }

  function renderAll() {
    renderNav();
    var mainHtml = ui.tab === 'memories' ? renderMemories()
      : ui.tab === 'mine' ? renderMine()
      : ui.tab === 'calm' ? renderCalmPanel()
      : renderToday();
    document.getElementById('mainView').innerHTML = mainHtml;
  }

  /* ---------- 弹窗 ---------- */
  function openModal(html) {
    var root = document.getElementById('modalRoot');
    root.innerHTML = '<div class="modal-mask" data-action="modal-mask">' + html + '</div>';
    ui.modal = true;
  }

  function closeModal() {
    document.getElementById('modalRoot').innerHTML = '';
    ui.modal = null;
    ui.edit = null;
    ui.bindDraft = null;
  }

  function openMemoryRemind(memory) {
    var m = memory || pickMemory();
    var cover = m ? coverOf(m) : '';
    var lines = (m && m.chatLines) || [];
    openModal(
      '<div class="modal" role="dialog" aria-modal="true" aria-labelledby="remindTitle">' +
      '<span class="tag-pill" style="align-self:flex-start">回忆提醒</span>' +
      '<h2 class="modal-title" id="remindTitle">先看看这些，再决定要不要说重话</h2>' +
      (cover ? '<img class="modal-photo" src="' + esc(cover) + '" alt="共同回忆照片" />'
             : '<div class="modal-photo" style="display:flex;align-items:center;justify-content:center;color:var(--text-muted);font-size:12px">还没有存入照片</div>') +
      (m && m.date ? '<div class="hint">' + esc(m.date) + '</div>' : '') +
      (lines.length
        ? '<div class="modal-quote-box"><div class="hint">那天你们说</div>' +
          lines.map(function (line) { return '<div class="modal-quote">「' + esc(line) + '」</div>'; }).join('') + '</div>'
        : '') +
      '<div class="hint">这些是你亲手存下来的回忆，只属于你们两个人</div>' +
      '<button type="button" class="btn btn-primary" data-action="remind-close">我想清楚了</button>' +
      '<button type="button" class="btn btn-secondary" style="height:44px" data-action="remind-stay">再陪我待一会儿</button>' +
      '<div class="modal-footnote">由你主动触发，不监听任何聊天</div>' +
      '</div>'
    );
  }

  function openEditModal(id, type) {
    var existing = id ? state.memories.find(function (m) { return m.id === id; }) : null;
    ui.edit = existing ? {
      id: existing.id,
      title: existing.title,
      date: existing.date,
      chatText: (existing.chatLines || []).join('\n'),
      photos: (existing.photos || []).slice()
    } : {
      id: '',
      title: '',
      date: formatDate(new Date()),
      chatText: '',
      photos: []
    };
    if (!existing && type === 'photo') ui.edit.focusPhoto = true;
    renderEditModal();
  }

  function renderEditModal() {
    var d = ui.edit;
    if (!d) return;
    var picker = d.photos.map(function (src, i) {
      return '<div class="picker-item"><img src="' + esc(src) + '" alt="已选照片 ' + (i + 1) + '" />' +
        '<button type="button" class="picker-remove" data-action="picker-remove" data-index="' + i + '" aria-label="移除照片">×</button></div>';
    }).join('');
    openModal(
      '<div class="modal" role="dialog" aria-modal="true" aria-labelledby="editTitle">' +
      '<h2 class="modal-title" id="editTitle">' + (d.id ? '编辑回忆' : '存一段回忆') + '</h2>' +
      '<div><label class="field-label" for="fTitle">标题</label>' +
      '<input id="fTitle" class="field-input" data-edit-field="title" maxlength="30" placeholder="给这段回忆起个名字" value="' + esc(d.title) + '" /></div>' +
      '<div><label class="field-label" for="fDate">日期</label>' +
      '<input id="fDate" class="field-input" data-edit-field="date" maxlength="16" placeholder="YYYY.MM.DD" value="' + esc(d.date) + '" /></div>' +
      '<div><label class="field-label" for="fChat">聊天摘录（每行一句，仅手动输入）</label>' +
      '<textarea id="fChat" class="field-textarea" data-edit-field="chatText" maxlength="1000" placeholder="把想留住的那几句话抄在这里…">' + esc(d.chatText) + '</textarea>' +
      '<div class="hint">不会自动读取微信聊天记录</div></div>' +
      '<div><span class="field-label">照片（最多 9 张，自动压缩后存本机）</span>' +
      '<div class="photo-picker-grid">' + picker +
      (d.photos.length < 9 ? '<button type="button" class="picker-add" data-action="picker-add" aria-label="添加照片">+</button>' : '') +
      '</div><input id="photoInput" type="file" accept="image/*" multiple hidden /></div>' +
      '<button type="button" class="btn btn-primary" data-action="save-edit">保存这段回忆</button>' +
      (d.id ? '<button type="button" class="btn btn-secondary btn-danger" data-action="delete-edit">删除这段回忆</button>' : '') +
      '<button type="button" class="btn btn-secondary" data-action="modal-close">取消</button>' +
      '</div>'
    );
    if (d.focusPhoto) {
      d.focusPhoto = false;
      var input = document.getElementById('photoInput');
      if (input) input.click();
    }
  }

  function openBindModal() {
    var p = state.profile;
    ui.bindDraft = {
      name: p.name || '我',
      partnerName: p.partnerName || '',
      anniversary: p.anniversary || inputDate(new Date()),
      bindCode: p.bindCode || '',
      codeInput: ''
    };
    renderBindModal();
  }

  function renderBindModal() {
    var p = state.profile;
    var d = ui.bindDraft;
    if (!d) return;
    var days = p.bound ? daysBetween(p.anniversary) : 0;
    var body =
      '<div class="hint" style="line-height:1.7">两人输入同一个 6 位绑定对象码即完成绑定；当前为静态网页版，回忆通过「导出共享备份包 → 对方导入合并」同步，暂不支持实时云同步。</div>' +
      (p.paired
        ? '<div class="card card-flat" style="box-shadow:none"><div class="rel-name">绑定对象码 ' + esc(p.bindCode) + '</div>' +
          '<div class="sub-text">与 ' + esc(p.partnerName) + ' 在一起的第 ' + days + ' 天 · 可随时取消绑定</div></div>'
        : '') +
      '<div><label class="field-label" for="bSelf">我的称呼</label>' +
      '<input id="bSelf" class="field-input" data-bind-field="name" maxlength="16" value="' + esc(d.name) + '" /></div>' +
      '<div><label class="field-label" for="bName">对方称呼</label>' +
      '<input id="bName" class="field-input" data-bind-field="partnerName" maxlength="16" value="' + esc(d.partnerName) + '" /></div>' +
      '<div><label class="field-label" for="bDate">在一起的日子</label>' +
      '<input id="bDate" class="field-input" type="date" data-bind-field="anniversary" value="' + esc(d.anniversary) + '" /></div>' +
      '<div><label class="field-label" for="bCode">绑定对象码（6 位，双方保持一致）</label>' +
      '<div class="field-row"><input id="bCode" class="field-input" data-bind-field="bindCode" maxlength="6" placeholder="例如 A8K2QM" value="' + esc(d.bindCode) + '" />' +
      '<button type="button" class="btn btn-secondary btn-sm" data-action="bind-generate">生成</button>' +
      '<button type="button" class="btn btn-link" data-action="bind-copy">复制</button></div>' +
      '<div class="hint">一方生成后发给对方，对方在两台设备上填同一个码</div></div>' +
      '<button type="button" class="btn btn-primary" data-action="bind-confirm">确认绑定</button>' +
      (p.paired || p.bound ? '<button type="button" class="btn btn-secondary btn-danger" data-action="bind-unbind">取消绑定</button>' : '');

    openModal('<div class="modal" role="dialog" aria-modal="true" aria-labelledby="bindTitle">' +
      '<h2 class="modal-title" id="bindTitle">绑定对象码</h2>' + body +
      '<button type="button" class="btn btn-secondary" data-action="modal-close">关闭</button></div>');
  }

  function openPhotoPreview(src) {
    if (!src) return;
    openModal('<div class="modal" style="padding:12px;max-width:640px" role="dialog" aria-modal="true" aria-label="查看照片">' +
      '<img src="' + esc(src) + '" alt="回忆照片" style="width:100%;max-height:72vh;object-fit:contain;border-radius:14px" />' +
      '<button type="button" class="btn btn-secondary" data-action="modal-close">关闭</button></div>');
  }

  /* ---------- 业务动作 ---------- */
  function runAnalysis() {
    var text = (state.calmDraft || '').trim();
    if (!text) { toast('先写下一两句吧'); return; }
    var result = analyzeTone(text);
    state.lastAnalysis = result;
    renderAll();
    if (result.level !== 'low') {
      setTimeout(function () { openMemoryRemind(); }, 260);
    } else {
      toast('语气平和，也可以看看我们的回忆');
    }
  }

  function compressImage(file, maxSide, quality) {
    return new Promise(function (resolve, reject) {
      var reader = new FileReader();
      reader.onerror = function () { reject(new Error('读取图片失败')); };
      reader.onload = function () {
        var img = new Image();
        img.onerror = function () { reject(new Error('图片格式无法解析')); };
        img.onload = function () {
          var scale = Math.min(1, maxSide / Math.max(img.width, img.height));
          var w = Math.round(img.width * scale);
          var h = Math.round(img.height * scale);
          var canvas = document.createElement('canvas');
          canvas.width = w;
          canvas.height = h;
          canvas.getContext('2d').drawImage(img, 0, 0, w, h);
          resolve(canvas.toDataURL('image/jpeg', quality));
        };
        img.src = reader.result;
      };
      reader.readAsDataURL(file);
    });
  }

  function saveEdit() {
    var d = ui.edit;
    if (!d) return;
    var lines = d.chatText.split('\n').map(function (s) { return s.trim(); }).filter(Boolean);
    if (!lines.length && !d.photos.length) { toast('写点什么或选一张照片吧'); return; }
    var item = {
      id: d.id || uid(),
      title: d.title.trim() || (lines[0] ? lines[0].slice(0, 18) : '一段共同回忆'),
      date: d.date.trim() || formatDate(new Date()),
      chatLines: lines,
      photos: d.photos.slice(),
      author: d.id
        ? ((state.memories.find(function (m) { return m.id === d.id; }) || {}).author || state.profile.name || '我')
        : (state.profile.name || '我'),
      createdAt: d.id ? (state.memories.find(function (m) { return m.id === d.id; }) || {}).createdAt || Date.now() : Date.now()
    };
    if (d.id) {
      state.memories = state.memories.map(function (m) { return m.id === d.id ? item : m; });
    } else {
      state.memories.unshift(item);
    }
    saveState();
    closeModal();
    renderAll();
    toast('已存好');
  }

  function buildPack() {
    return {
      app: '拾光',
      version: 2,
      bindCode: state.profile.bindCode || '',
      pairCode: state.profile.bindCode || '', // 兼容旧版共享包
      exportedAt: new Date().toISOString(),
      profile: {
        name: state.profile.name,
        partnerName: state.profile.partnerName,
        anniversary: state.profile.anniversary
      },
      memories: state.memories,
      today: {
        date: currentToday().date,
        mood: state.mood,
        updatedAt: currentToday().mineAt
      }
    };
  }

  function exportData() {
    var blob = new Blob([JSON.stringify(buildPack(), null, 2)],
      { type: 'application/json;charset=utf-8' });
    var url = URL.createObjectURL(blob);
    var a = document.createElement('a');
    a.href = url;
    var fileName = '拾光-共享包-' + (state.profile.bindCode || '未绑定') + '-' +
      formatDate(new Date()).replace(/\./g, '') + '.json';
    a.download = fileName;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    // 延迟释放，避免浏览器尚未写完文件就撤销链接导致下载被取消
    setTimeout(function () { URL.revokeObjectURL(url); }, 60000);
    toast('已导出「' + fileName + '」，请到浏览器「下载」文件夹查找；找不到可用「复制共享包内容」', 5000);
  }

  function safePhotos(list) {
    if (!Array.isArray(list)) return [];
    return list.filter(function (src) {
      return typeof src === 'string' && (
        /^data:image\/(jpeg|jpg|png|webp|gif);base64,/i.test(src) ||
        /^assets\/[A-Za-z0-9_\-\u4e00-\u9fa5.]+\.(jpg|jpeg|png|webp)$/i.test(src) ||
        /^https:\/\//i.test(src)
      );
    }).slice(0, 9);
  }

  function mergePack(data) {
      if (!data || !Array.isArray(data.memories)) { toast('共享包里没有回忆数据'); return; }

      var added = 0;
      var updated = 0;
      var incoming = data.memories.filter(function (m) { return m && typeof m === 'object'; }).map(function (m) {
        return {
          id: typeof m.id === 'string' && m.id ? m.id : uid(),
          title: String(m.title || '一段共同回忆').slice(0, 30),
          date: String(m.date || '').slice(0, 16),
          chatLines: Array.isArray(m.chatLines)
            ? m.chatLines.filter(function (s) { return typeof s === 'string'; }).map(function (s) { return s.slice(0, 300); }).slice(0, 20)
            : [],
          photos: safePhotos(m.photos),
          author: String(m.author || data.profile && data.profile.name || '对方').slice(0, 16),
          createdAt: Number(m.createdAt) || Date.now()
        };
      });

      var index = {};
      state.memories.forEach(function (m, i) { index[m.id] = i; });
      incoming.forEach(function (m) {
        if (index[m.id] === undefined) {
          index[m.id] = state.memories.length;
          state.memories.push(m);
          added += 1;
        } else {
          var old = state.memories[index[m.id]];
          if ((m.createdAt || 0) > (old.createdAt || 0)) {
            state.memories[index[m.id]] = m;
            updated += 1;
          }
        }
      });

      var moodSynced = false;
      var today = data.today;
      if (today && today.date === inputDate(new Date()) &&
          typeof today.mood === 'number' && today.mood >= 0 && today.mood < MOODS.length) {
        var current = currentToday();
        current.partner = today.mood;
        current.partnerAt = Number(today.updatedAt) || Date.now();
        moodSynced = true;
      }

      state.lastSyncAt = formatDate(new Date());
      var incomingCode = String(data.bindCode || data.pairCode || '').slice(0, 6);
      if (incomingCode && !state.profile.bindCode) state.profile.bindCode = incomingCode;
      saveState();
      closeModal();
      renderAll();
      var mismatch = incomingCode && state.profile.bindCode && incomingCode !== state.profile.bindCode;
      toast('合并完成：新增 ' + added + ' 条' + (updated ? '，更新 ' + updated + ' 条' : '') +
        (moodSynced ? '，已同步对方今天的状态' : '') +
        (mismatch ? '（绑定对象码不一致，请核对）' : ''), moodSynced || added || updated ? 3600 : 2600);
  }

  function importSyncFile(file) {
    var reader = new FileReader();
    reader.onerror = function () { toast('读取共享包失败'); };
    reader.onload = function () {
      var data;
      try { data = JSON.parse(String(reader.result)); }
      catch (err) { toast('文件格式不正确，请选择拾光导出的共享包文件'); return; }
      mergePack(data);
    };
    reader.readAsText(file, 'utf-8');
  }

  function openPackTextModal(mode) {
    var isCopy = mode === 'copy';
    var text = isCopy ? JSON.stringify(buildPack(), null, 2) : '';
    openModal('<div class="modal" role="dialog" aria-modal="true" aria-labelledby="packTitle">' +
      '<h2 class="modal-title" id="packTitle">' + (isCopy ? '复制共享包内容' : '粘贴对方的共享包内容') + '</h2>' +
      '<div class="hint" style="line-height:1.7">' + (isCopy
        ? '已生成共享包内容，可直接粘贴到微信发给对方；也可以点「我的」里的导出按钮下载 JSON 文件。'
        : '把对方发来的整段内容粘贴到下面，点「导入并合并」，不会覆盖你本机的回忆。') + '</div>' +
      '<textarea id="packText" class="calm-textarea" style="min-height:180px;font-size:12px" placeholder="' +
        (isCopy ? '' : '在这里粘贴对方发来的共享包内容…') + '">' + esc(text) + '</textarea>' +
      '<button type="button" class="btn btn-primary" data-action="' + (isCopy ? 'pack-copy-final' : 'pack-merge') + '">' +
        (isCopy ? '复制内容' : '导入并合并') + '</button>' +
      '<button type="button" class="btn btn-secondary" data-action="modal-close">关闭</button></div>');
    var ta = document.getElementById('packText');
    if (isCopy && ta) {
      ta.focus();
      ta.select();
      if (navigator.clipboard && navigator.clipboard.writeText) {
        navigator.clipboard.writeText(text).then(function () {
          toast('已自动复制，直接粘贴发给对方即可', 4000);
        }).catch(function () {});
      }
    } else if (ta) {
      ta.focus();
    }
  }

  /* ---------- 事件委托 ---------- */
  document.addEventListener('click', function (e) {
    var target = e.target.closest('[data-action]');
    if (!target) return;
    var action = target.getAttribute('data-action');

    if (action === 'modal-mask') {
      if (e.target === target) closeModal();
      return;
    }

    switch (action) {
      case 'nav':
        ui.tab = target.getAttribute('data-tab');
        renderAll();
        break;
      case 'mood':
        state.mood = Number(target.getAttribute('data-level'));
        var moodToday = currentToday();
        moodToday.mine = state.mood;
        moodToday.mineAt = Date.now();
        saveState();
        renderAll();
        break;
      case 'go-calm':
        ui.tab = 'calm';
        renderAll();
        break;
      case 'bind-open': openBindModal(); break;
      case 'upload-chat': openEditModal('', 'chat'); break;
      case 'upload-photo': openEditModal('', 'photo'); break;
      case 'memory-detail': {
        var id = target.getAttribute('data-id');
        var m = state.memories.find(function (x) { return x.id === id; });
        if (m) openEditModal(m.id);
        break;
      }
      case 'analyze': runAnalysis(); break;
      case 'suggest':
        if (state.lastAnalysis && state.lastAnalysis.suggestion) {
          state.calmDraft = state.lastAnalysis.suggestion;
          saveState();
          renderAll();
          toast('已换成更温和的说法');
        }
        break;
      case 'show-memory': openMemoryRemind(); break;
      case 'remind-close': closeModal(); toast('慢慢来，好好说话'); break;
      case 'remind-stay': closeModal(); toast('不用急着回复，先陪自己待一会儿'); break;
      case 'modal-close': closeModal(); break;
      case 'picker-add': {
        var fileInput = document.getElementById('photoInput');
        if (fileInput) fileInput.click();
        break;
      }
      case 'picker-remove':
        if (ui.edit) {
          ui.edit.photos.splice(Number(target.getAttribute('data-index')), 1);
          renderEditModal();
        }
        break;
      case 'save-edit': saveEdit(); break;
      case 'delete-edit':
        if (ui.edit && ui.edit.id && window.confirm('删除后不可恢复，确定删除这段回忆吗？')) {
          state.memories = state.memories.filter(function (m) { return m.id !== ui.edit.id; });
          saveState();
          closeModal();
          renderAll();
          toast('已删除');
        }
        break;
      case 'bind-generate': {
        var chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
        var code = '';
        for (var i = 0; i < 6; i += 1) code += chars[Math.floor(Math.random() * chars.length)];
        state.inviteCode = code;
        if (ui.bindDraft) ui.bindDraft.bindCode = code;
        saveState();
        renderBindModal();
        toast('绑定对象码已生成，发给对方在两台设备上填同一个码');
        break;
      }
      case 'bind-copy': {
        var copyCode = (ui.bindDraft && ui.bindDraft.bindCode) || state.profile.bindCode || state.inviteCode;
        if (copyCode && navigator.clipboard) {
          navigator.clipboard.writeText(copyCode).then(function () { toast('绑定对象码已复制'); }).catch(function () {});
        }
        break;
      }
      case 'bind-confirm': {
        var c = ((ui.bindDraft && ui.bindDraft.bindCode) || '').trim().toUpperCase();
        if (!/^[A-Z0-9]{6}$/.test(c)) { toast('请设置或生成 6 位绑定对象码'); return; }
        state.profile.bound = true;
        state.profile.paired = true;
        state.profile.name = (ui.bindDraft.name || '').trim() || '我';
        state.profile.partnerName = (ui.bindDraft.partnerName || '').trim() || 'TA';
        state.profile.anniversary = ui.bindDraft.anniversary || inputDate(new Date());
        state.profile.bindCode = c;
        state.profile.demo = false;
        saveState();
        closeModal();
        renderAll();
        toast('绑定对象已就位，去「我的」导出共享包发给对方吧');
        break;
      }
      case 'bind-unbind': {
        var who = state.profile.partnerName ? '「' + state.profile.partnerName + '」' : '对方';
        if (window.confirm('确定取消与' + who + '的绑定吗？已存入的回忆会保留在本机，绑定对象码与对象称呼将清除，之后可重新绑定。')) {
          state.profile.bound = false;
          state.profile.paired = false;
          state.profile.bindCode = '';
          state.profile.partnerName = '';
          state.profile.anniversary = '';
          state.inviteCode = '';
          state.lastSyncAt = '';
          if (state.todayStatus) state.todayStatus.partner = null;
          ui.bindDraft = null;
          saveState();
          closeModal();
          renderAll();
          toast('已取消绑定，回忆已保留');
        }
        break;
      }
      case 'data-export': exportData(); break;
      case 'pack-copy': openPackTextModal('copy'); break;
      case 'pack-paste': openPackTextModal('paste'); break;
      case 'pack-copy-final': {
        var packText = (document.getElementById('packText') || {}).value || '';
        if (navigator.clipboard && navigator.clipboard.writeText) {
          navigator.clipboard.writeText(packText)
            .then(function () { toast('已复制，直接粘贴发给对方即可', 4000); })
            .catch(function () { toast('请全选文本框内容手动复制'); });
        } else {
          toast('请全选文本框内容手动复制');
        }
        break;
      }
      case 'pack-merge': {
        var raw = (document.getElementById('packText') || {}).value || '';
        var parsed;
        try { parsed = JSON.parse(raw.trim()); }
        catch (err) { toast('粘贴的内容不完整，请复制整段共享包内容'); return; }
        mergePack(parsed);
        break;
      }
      case 'sync-import': {
        var syncInput = document.getElementById('syncImportInput');
        if (syncInput) syncInput.click();
        break;
      }
      case 'data-clear':
        if (window.confirm('将清空本机所有已存入的回忆，不可恢复。确定吗？')) {
          state.memories = [];
          saveState();
          renderAll();
          toast('已清空回忆');
        }
        break;
      case 'data-reset':
        if (window.confirm('将用演示数据覆盖当前内容，确定吗？')) {
          state = defaultState();
          saveState();
          closeModal();
          renderAll();
          toast('已恢复演示数据');
        }
        break;
      default: break;
    }
  });

  document.addEventListener('keydown', function (e) {
    if (e.key === 'Escape' && ui.modal) closeModal();
    if ((e.key === 'Enter' || e.key === ' ') && e.target.matches('[role="button"]')) {
      e.preventDefault();
      e.target.click();
    }
  });

  document.addEventListener('input', function (e) {
    var el = e.target;
    if (el.getAttribute('data-action') === 'calm-input') {
      state.calmDraft = el.value;
      saveState();
      // 同步另一处输入框与字数，不整页重绘以免打断输入
      document.querySelectorAll('[data-action="calm-input"]').forEach(function (ta) {
        if (ta !== el) ta.value = el.value;
      });
      var counter = el.parentElement && el.parentElement.querySelector('.hint:last-child');
      if (counter) counter.textContent = el.value.length + '/500';
    } else if (el.hasAttribute('data-edit-field') && ui.edit) {
      ui.edit[el.getAttribute('data-edit-field')] = el.value;
    } else if (el.hasAttribute('data-bind-field') && ui.bindDraft) {
      ui.bindDraft[el.getAttribute('data-bind-field')] = el.value;
    }
  });

  document.addEventListener('change', function (e) {
    if (e.target.id === 'photoInput' && ui.edit && e.target.files && e.target.files.length) {
      var files = Array.from(e.target.files).slice(0, 9 - ui.edit.photos.length);
      var currentEdit = ui.edit;
      Promise.all(files.map(function (f) { return compressImage(f, 1000, 0.8); }))
        .then(function (dataUrls) {
          if (ui.edit !== currentEdit) return;
          ui.edit.photos = ui.edit.photos.concat(dataUrls);
          renderEditModal();
        })
        .catch(function (err) { toast(err.message || '照片处理失败'); });
      e.target.value = '';
    }
    if (e.target.id === 'syncImportInput' && e.target.files && e.target.files[0]) {
      importSyncFile(e.target.files[0]);
      e.target.value = '';
    }
    if (e.target.hasAttribute('data-bind-field') && ui.bindDraft) {
      ui.bindDraft[e.target.getAttribute('data-bind-field')] = e.target.value;
    }
  });

  window.addEventListener('resize', function () {
    renderAll();
  });

  renderAll();
})();
