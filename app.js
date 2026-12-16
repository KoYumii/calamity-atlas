/* Calamity Atlas · local data explorer. No dependencies, no network requests. */
(function () {
  'use strict';
  var DATA = window.ATLAS_DATA;
  if (!DATA) {
    document.getElementById('gearGrid').innerHTML = '<p style="color:#e0a18f">没有读到 data.js。请确认它与 index.html 在同一个文件夹里。</p>';
    return;
  }
  var MOD_COLOR = {Terraria:'#7cc4a4',CalamityMod:'#e06c5d',CalamityEntropy:'#9d8be8',CalamityOverhaul:'#d6a55a',CalValEX:'#5bb8c6',CatalystMod:'#cf7fae',NoxusBoss:'#e8c66a'};
  var MOD_ORDER = ['CalamityMod','CalamityEntropy','CalamityOverhaul','CalValEX','CatalystMod','NoxusBoss'];
  var MOD_FILTER_ORDER = ['Terraria'].concat(MOD_ORDER);
  var CLS_ORDER = ['近战','远程','魔法','召唤','盗贼','全职业','混合'];
  var ACCESSORY_CLS_ORDER = ['近战','远程','魔法','召唤','盗贼','综合'];
  var CLS_COLOR = {'全部':'#d8a362','近战':'#e5786c','远程':'#d6b16d','魔法':'#9b8be8','召唤':'#6bc8b6','盗贼':'#c18cdb','全职业':'#e0bd85','混合':'#a8bdd0','综合':'#b6c4d6'};
  var MISSING_BOSS = {'7':1,'8':1,'12':1,'16':1,'24':1,'29':1,'39':1,'45':1,'84':1};
  /* Runtime item art used when a Boss has no registered head texture, or when an event is clearer as its trigger relic. Names match in-game zh-Hans items. */
  var STAGE_CREST = {
    7:{item:4271,name:'血泪',role:'事件信物'}, 8:{item:7432,name:'腐蚀之泪',role:'事件信物'},
    12:{item:361,name:'哥布林战旗',role:'事件信物'}, 14:{item:3828,name:'埃特尼亚水晶',role:'事件信物'},
    16:{item:7445,name:'畸形肿瘤',role:'召唤物徽记'}, 24:{item:602,name:'水晶雪球',role:'事件信物'},
    26:{item:1315,name:'海盗地图',role:'事件信物'}, 29:{item:7425,name:'极寒之匙',role:'召唤物徽记'},
    32:{item:7432,name:'腐蚀之泪',role:'事件信物'}, 39:{item:2767,name:'日耀碑牌',role:'事件信物'},
    45:{item:1293,name:'丛林蜥蜴电池',role:'召唤物徽记'}, 46:{item:1844,name:'南瓜月勋章',role:'事件信物'},
    49:{item:1958,name:'调皮礼物',role:'事件信物'}, 53:{item:7433,name:'火星危机遥控器',role:'事件信物'},
    76:{item:7432,name:'腐蚀之泪',role:'事件信物'}, 84:{item:7422,name:'祭魂瓮',role:'召唤物徽记'},
    87:{item:10366,name:'意志之种',role:'试炼信物'}
  };
  var SHOP_NAMES = {'Clothier':'服装商','SkeletonMerchant':'骷髅商人','Wizard':'巫师','Cyborg':'机器侠','Demolitionist':'爆破专家','ArmsDealer':'军火商','Merchant':'商人','Dryad':'树妖','Bandit':'强盗','ShadySalesman':'可疑猪贩','Archmage':'大法师','PrimordialWyrmNPC':'妖龙酱','SeaKing':'海王'};
  var COND_LABELS = {'Drops at 3+ deaths to Desert Scourge within a single day.':'单日内被荒漠灾虫击败达到三次以上','Mods.Catalyst.DropCondition.Aureus':'催化剂：与星极史莱姆相关的掉落条件'};
  var TIER_FULL = {derived:'运行时推算',estimated:'含人工估算',special:'残酷世界限定',pending:'来源待考'};
  var TIER_SHORT = {derived:'推算',estimated:'含估算',special:'残酷限定',pending:'来源待考'};
  var MANUAL_NOTE = '运行时没有抓到可直接计算的配方、掉落或商店条目；此装备依据 Wiki 或游戏内说明人工定位到该阶段，请以游戏内实际获取条件为准。';
  var state = {view:'atlas',stage:0,query:'',kind:'all',cls:'all',mod:'all',scope:'new',pendingFilter:'all',pendingQuery:''};
  var counts = {};
  DATA.items.forEach(function (it) { counts[it.stage] = (counts[it.stage] || 0) + 1; });
  var byId = {};
  DATA.items.concat(DATA.unknown).forEach(function (it) { byId[it.id] = it; });

  function $(id) { return document.getElementById(id); }
  function esc(s) {
    return String(s == null ? '' : s).replace(/[&<>"']/g, function (ch) {
      return {'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[ch];
    });
  }
  function pad(n) { return String(n).padStart(2, '0'); }
  function mc(mod) { return MOD_COLOR[mod] || '#d8a362'; }
  function modLabel(mod) { return (DATA.meta.modLabels && DATA.meta.modLabels[mod]) || mod; }
  function reduceMotion() { return !!(window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches); }
  function cleanCond(s) {
    var out = String(s || '').replace(/\[i:[^\]]+\]/g, '[图标]').replace(/\s+/g, ' ').trim();
    return COND_LABELS[out] || out;
  }
  function fmtPct(rate) {
    if (typeof rate !== 'number' || !isFinite(rate) || rate <= 0) return '';
    var p = rate * 100;
    if (p >= 99.999) return '100%';
    if (p >= 10) return String(Number(p.toFixed(1))) + '%';
    if (p >= 1) return String(Number(p.toFixed(2))) + '%';
    if (p >= 0.01) return String(Number(p.toFixed(3))) + '%';
    return String(Number(p.toPrecision(3))) + '%';
  }
  function fmtPrice(copper) {
    var n = Math.round(Number(copper) || 0), parts = [];
    var plat = Math.floor(n / 1000000); n -= plat * 1000000;
    var gold = Math.floor(n / 10000); n -= gold * 10000;
    var silver = Math.floor(n / 100); n -= silver * 100;
    if (plat) parts.push(plat + ' 铂金');
    if (gold) parts.push(gold + ' 金币');
    if (silver) parts.push(silver + ' 银币');
    if (n) parts.push(n + ' 铜币');
    return parts.join(' ') || '0 铜币';
  }
  function prettyShop(raw) {
    var parts = String(raw || '').split('/');
    var code = parts.length >= 2 ? parts[parts.length - 2] : parts[0];
    return SHOP_NAMES[code] || code || raw;
  }
  function itemTag(it) {
    return it.kind === 'accessory' ? '饰品 · ' + (it.cls || '综合') : '武器 · ' + it.cls;
  }
  function iconHtml(it, cls) {
    if (it.icon) return '<img src="' + esc(it.icon) + '" alt="" loading="lazy" decoding="async">';
    var nm = String(it.name || it.internal || '?').trim();
    return '<span class="glyph" aria-hidden="true">' + esc(nm.charAt(0) || '?') + '</span>';
  }
  function tipsOf(it) { return Array.isArray(it.tooltip) ? it.tooltip : []; }
  function isFlavor(line) { return /^[“"「『]/.test(line || ''); }
  function fmtNum(n) { return String(Math.round(Number(n) * 100) / 100); }
  function statTiles(it) {
    var s = it.stats || {}, tiles = [];
    function tile(label, value, sub) { tiles.push('<div class="stat-tile"><span>' + esc(label) + '</span><strong>' + esc(value) + '</strong>' + (sub ? '<small>' + esc(sub) + '</small>' : '') + '</div>'); }
    if (it.kind === 'weapon') {
      if (s.damage > 0) tile('基础伤害', fmtNum(s.damage), '每次命中');
      if (s.crit > 0) tile('额外暴击', '+' + fmtNum(s.crit) + '%', '玩家基础 4% 之外');
      if (s.knockback > 0) tile('击退力度', fmtNum(s.knockback), '基础数值');
      if (s.useTime > 0) tile('使用时间', s.useTime + ' 刻', '约 ' + fmtNum(s.useTime / 60) + ' 秒');
      if (s.mana > 0 || it.cls === '魔法') tile('魔力消耗', fmtNum(s.mana || 0), s.mana > 0 ? '每次使用' : '不消耗魔力');
      if (s.shootSpeed > 0) tile('射弹初速', fmtNum(s.shootSpeed), '像素 / 刻 · 基础值');
      tile('自动使用', s.autoReuse ? '可以' : '不可以', s.autoReuse ? '按住即可连续使用' : '需重复点击');
      if (s.reuseDelay > 0) tile('额外复用延迟', s.reuseDelay + ' 刻', '约 ' + fmtNum(s.reuseDelay / 60) + ' 秒');
      if (s.channel) tile('蓄力使用', '可以', '部分武器需蓄力');
    } else if (s.defense > 0) {
      tile('防御', '+' + fmtNum(s.defense), '装备时提供');
    }
    return tiles.length ? '<div class="stat-grid">' + tiles.join('') + '</div>' : '';
  }
  function effectsHtml(it) {
    var tips = tipsOf(it);
    var body = tips.length ? tips.map(function (line) { return '<p class="' + (isFlavor(line) ? 'is-flavor' : '') + '">' + esc(line) + '</p>'; }).join('') : '<p class="is-empty">这件装备在游戏内没有附加的物品说明。</p>';
    return '<div class="detail-section"><b>装备效果与说明</b><span>IN-GAME TOOLTIP</span></div><div class="effects-box">' + body + '</div>';
  }
  function cardHtml(it, showStage) {
    var name = esc(it.name), internal = esc(it.internal), color = mc(it.mod);
    var stageTag = '';
    if (showStage && it.stage !== null && it.stage !== undefined) {
      var st = DATA.stages[it.stage];
      stageTag = '<span class="tag stage">#' + pad(it.stage) + ' ' + esc(st.short || st.name) + '</span>';
    }
    var fact = '';
    if (it.kind === 'weapon' && typeof it.damage === 'number' && it.damage > 0) fact = '<span class="item-fact">伤害 <b>' + esc(it.damage) + '</b></span>';
    else if (it.kind === 'accessory' && it.defense > 0) fact = '<span class="item-fact">防御 <b>+' + esc(it.defense) + '</b></span>';
    var tips = tipsOf(it), preview = tips.length ? tips[0] : '', previewKind = isFlavor(preview) ? '描述' : '效果';
    var effectRow = preview ? '<span class="item-effect"><span class="effect-k">' + previewKind + '</span><span class="effect-copy" title="' + esc(tips.join(' · ')) + '">' + esc(preview) + '</span></span>' : '';
    return '<button type="button" class="gear-card' + (preview ? ' has-effect' : '') + '" data-id="' + esc(it.id) + '" style="--mc:' + color + '" aria-label="查看 ' + name + ' 的效果、数值与获取详情">' +
      '<span class="item-icon">' + iconHtml(it) + '</span>' +
      '<span class="item-info"><span class="item-name" title="' + name + '">' + name + '</span>' +
      '<span class="item-en" title="' + internal + '">' + internal + '</span>' +
      '<span class="item-tags"><span class="tag mod"><i></i>' + esc(modLabel(it.mod)) + '</span><span class="tag">' + esc(itemTag(it)) + '</span>' + stageTag + '</span></span>' +
      '<span class="item-side"><span class="tier-pill ' + esc(it.status) + '">' + esc(TIER_SHORT[it.status] || it.status) + '</span>' + fact + '</span>' + effectRow + '</button>';
  }

  /* ---------- progression dock ---------- */
  function renderTimeline() {
    $('timeline').innerHTML = DATA.stages.map(function (st) {
      var n = counts[st.id] || 0, color = st.id === 0 ? '#d8a362' : mc(st.mod);
      var crest = st.id > 0 ? STAGE_CREST[st.id] : null;
      var art = crest
        ? '<img class="crest-art" src="assets/crests/' + crest.item + '.png" alt="" draggable="false" title="' + esc(crest.role + ' · ' + crest.name) + '">'
        : st.id > 0 && !MISSING_BOSS[st.id]
        ? '<img src="assets/bosses/' + st.id + '.png" alt="" draggable="false">'
        : '<span class="node-glyph" aria-hidden="true">' + (st.id === 0 ? '✦' : esc(String(st.name).charAt(0))) + '</span>';
      return '<button type="button" role="tab" class="node' + (n === 0 ? ' is-empty' : '') + (st.id === 0 ? ' is-start' : '') + '" data-stage="' + st.id + '" style="--mc:' + color + '" title="' + esc(st.name + ' · 新增 ' + n + ' 件') + '" aria-label="' + esc(st.name + '，最早可获取 ' + n + ' 件') + '" aria-selected="false">' +
        '<span class="node-orb">' + art + '</span><span class="node-name">' + esc(st.short || st.name) + '</span><span class="node-count' + (n ? ' has' : '') + '">' + (n ? '+' + n : '—') + '</span></button>';
    }).join('');
    $('stageSelect').innerHTML = DATA.stages.map(function (st) {
      var n = counts[st.id] || 0;
      return '<option value="' + st.id + '">' + pad(st.id) + ' · ' + esc(st.name) + (n ? '　+' + n : '') + '</option>';
    }).join('');
  }
  function updateRailButtons() {
    var tl = $('timeline');
    var leftOff = tl.scrollLeft <= 2;
    var rightOff = tl.scrollLeft + tl.clientWidth >= tl.scrollWidth - 2;
    $('railLeft').classList.toggle('is-off', leftOff);
    $('railRight').classList.toggle('is-off', rightOff);
    $('railLeft').setAttribute('aria-disabled', leftOff ? 'true' : 'false');
    $('railRight').setAttribute('aria-disabled', rightOff ? 'true' : 'false');
  }
  function syncStageControls(scroll) {
    var tl = $('timeline'), active = null;
    Array.prototype.forEach.call(tl.querySelectorAll('.node'), function (node) {
      var on = Number(node.dataset.stage) === state.stage;
      node.classList.toggle('is-active', on);
      node.setAttribute('aria-selected', on ? 'true' : 'false');
      if (on) active = node;
    });
    $('stageSelect').value = String(state.stage);
    $('prevStage').disabled = state.stage <= 0;
    $('nextStage').disabled = state.stage >= DATA.stages.length - 1;
    if (scroll && active) {
      var target = active.offsetLeft - tl.clientWidth / 2 + active.offsetWidth / 2;
      tl.scrollTo({left: Math.max(0, target), behavior: reduceMotion() ? 'auto' : 'smooth'});
    }
    requestAnimationFrame(updateRailButtons);
  }
  function nextStageWithItems(from) {
    for (var k = 1; k < DATA.stages.length; k++) {
      var id = (from + k) % DATA.stages.length;
      if ((counts[id] || 0) > 0) return id;
    }
    return null;
  }
  function renderStageBanner() {
    var st = DATA.stages[state.stage], n = counts[st.id] || 0;
    var list = DATA.items.filter(function (it) { return it.stage === st.id; });
    var derived = list.filter(function (it) { return it.status === 'derived'; }).length;
    var estimated = list.filter(function (it) { return it.status === 'estimated'; }).length;
    var color = st.id === 0 ? '#d8a362' : mc(st.mod);
    var crest = st.id > 0 ? STAGE_CREST[st.id] : null;
    var hasIcon = st.id > 0 && !MISSING_BOSS[st.id];
    var art = crest
      ? '<img class="crest-img" src="assets/crests/' + crest.item + '.png" alt="' + esc(st.name + ' · ' + crest.role + ' ' + crest.name) + '">'
      : hasIcon ? '<img src="assets/bosses/' + st.id + '.png" alt="' + esc(st.name) + ' 图标">' : '<span class="glyph" aria-hidden="true">' + (st.id === 0 ? '✦' : esc(String(st.name).charAt(0))) + '</span>';
    var kicker = st.id === 0 ? '起点 · START' : (st.mod === 'Terraria' ? '原版 · TERRARIA' : esc(st.modLabel) + ' · ' + esc(typeLabel(st.type)));
    var mods = {};
    list.forEach(function (it) { mods[it.mod] = (mods[it.mod] || 0) + 1; });
    var modHtml = MOD_FILTER_ORDER.filter(function (k) { return mods[k]; }).map(function (k) {
      return '<span style="--mc:' + mc(k) + '"><i></i>' + esc(modLabel(k)) + ' ' + mods[k] + '</span>';
    }).join('');
    var sub = st.id === 0
      ? '一切尚未开始。这里是最初就能安排上的武器与饰品：起始装备、开箱、早期商店与探索所得。<b>它们是你踏入灾厄之前的第一副牌。</b>'
      : (n ? '跨过「' + esc(st.name) + '」的门槛后，以下装备在这一节点首次具备获取条件。按本机运行时数据推算，不按强度排序。' : '这个节点没有新增的常规武器或饰品。它可能是事件、阶段过渡，或对应装备已被归入相邻节点、特殊获取与待考清单。');
    $('stageBanner').style.setProperty('--mc', color);
    $('stageBanner').innerHTML =
      '<div class="stage-emblem' + (crest ? ' has-crest' : '') + '">' + art + '</div>' +
      '<div class="stage-info"><div class="stage-kicker"><span class="k-chip accent">NODE ' + pad(st.id) + ' / ' + pad(DATA.stages.length - 1) + '</span><span class="k-chip">' + kicker + '</span>' + (crest ? '<span class="k-chip crest-chip" title="游戏内道具徽记">' + esc(crest.role) + ' · ' + esc(crest.name) + '</span>' : '') + '</div>' +
      '<h2 class="stage-title">' + esc(st.name) + '<span class="ordinal">NO.' + pad(st.id) + '</span></h2><p class="stage-sub">' + sub + '</p>' +
      (modHtml ? '<div class="stage-mods">' + modHtml + '</div>' : '') + '</div>' +
      '<div class="stage-stats"><div class="s-stat"><b>' + n + '</b><span>本阶段新增</span></div><div class="s-stat"><b>' + derived + '</b><span>运行时推算</span></div><div class="s-stat"><b>' + estimated + '</b><span>含人工估算</span></div></div>' +
      '<span class="stage-ghost" aria-hidden="true">' + pad(st.id) + '</span>';
  }
  function typeLabel(type) {
    return {Boss:'Boss',MiniBoss:'小 Boss',Event:'事件',Start:'起点'}[type] || type || '节点';
  }

  /* ---------- filters ---------- */
  function queryNorm() { return state.query.trim().toLowerCase(); }
  function scopePool() {
    var q = queryNorm();
    if (q) return DATA.items.filter(function (it) { return (it.name + ' ' + it.internal).toLowerCase().indexOf(q) !== -1; });
    return DATA.items.filter(function (it) { return state.scope === 'new' ? it.stage === state.stage : it.stage <= state.stage; });
  }
  function matchKind(it) { return state.kind === 'all' || it.kind === state.kind; }
  function clsOrderFor(kind) { return kind === 'accessory' ? ACCESSORY_CLS_ORDER : kind === 'weapon' ? CLS_ORDER : CLS_ORDER.concat(['综合']); }
  function matchCls(it) { return state.cls === 'all' || it.cls === state.cls; }
  function renderChips() {
    var pool = scopePool();
    var kindPool = pool.filter(matchKind);
    var modCounts = {all:0}, clsCounts = {'全部':0};
    kindPool.forEach(function (it) {
      if (!matchCls(it)) return;
      modCounts.all++; modCounts[it.mod] = (modCounts[it.mod] || 0) + 1;
    });
    pool.forEach(function (it) { if (matchKind(it) && (state.mod === 'all' || it.mod === state.mod)) { clsCounts[it.cls] = (clsCounts[it.cls] || 0) + 1; clsCounts['全部']++; } });
    var modHtml = '<button type="button" class="chip' + (state.mod === 'all' ? ' is-active' : '') + '" data-mod="all" style="--cc:#d8a362" aria-pressed="' + (state.mod === 'all') + '"><i class="dot"></i>全部模组<span class="chip-n">' + modCounts.all + '</span></button>';
    modHtml += MOD_FILTER_ORDER.map(function (key) {
      var count = modCounts[key] || 0;
      return '<button type="button" class="chip' + (state.mod === key ? ' is-active' : '') + (count ? '' : ' is-empty') + '" data-mod="' + key + '" style="--cc:' + mc(key) + '" aria-pressed="' + (state.mod === key) + '"><i class="dot"></i>' + esc(modLabel(key)) + '<span class="chip-n">' + count + '</span></button>';
    }).join('');
    $('modFilter').innerHTML = modHtml;
    $('clsFilter').innerHTML = ['全部'].concat(clsOrderFor(state.kind)).map(function (key) {
      var count = clsCounts[key] || 0, clsVal = key === '全部' ? 'all' : key;
      return '<button type="button" class="chip' + (state.cls === clsVal ? ' is-active' : '') + (count ? '' : ' is-empty') + '" data-cls="' + esc(clsVal) + '" style="--cc:' + (CLS_COLOR[key] || '#d8a362') + '" aria-pressed="' + (state.cls === clsVal) + '">' + esc(key) + '<span class="chip-n">' + count + '</span></button>';
    }).join('');
  }
  function syncToolbar() {
    var q = state.query.trim();
    $('search').value = state.query;
    $('clearSearch').hidden = !q;
    $('search').closest('.search-box').classList.toggle('has-value', !!q);
    $('scopeFilter').classList.toggle('is-hidden', !!q);
    $('clsLabel').textContent = state.kind === 'accessory' ? '职业适配' : state.kind === 'weapon' ? '伤害类型' : '职业 / 类型';
    $('clsNote').hidden = state.kind === 'weapon';
    $('clsFilter').setAttribute('aria-label', state.kind === 'accessory' ? '按饰品适配职业筛选' : '按职业或伤害类型筛选');
    Array.prototype.forEach.call($('kindFilter').querySelectorAll('button'), function (b) {
      var on = b.dataset.kind === state.kind; b.classList.toggle('is-active', on); b.setAttribute('aria-pressed', on ? 'true' : 'false');
    });
    Array.prototype.forEach.call($('scopeFilter').querySelectorAll('button'), function (b) {
      var on = b.dataset.scope === state.scope; b.classList.toggle('is-active', on); b.setAttribute('aria-pressed', on ? 'true' : 'false');
    });
  }
  function resetFilters() {
    state.query = ''; state.kind = 'all'; state.cls = 'all'; state.mod = 'all';
    renderChips(); syncToolbar(); renderBrowse();
  }
  var KIND_ORDER = {weapon:0,accessory:1};
  function sortItems(list) {
    var q = queryNorm();
    return list.slice().sort(function (a, b) {
      if (q) return a.stage - b.stage || KIND_ORDER[a.kind] - KIND_ORDER[b.kind] || String(a.name).localeCompare(String(b.name), 'zh-Hans-CN');
      if (state.scope === 'upto') return b.stage - a.stage || KIND_ORDER[a.kind] - KIND_ORDER[b.kind] || String(a.name).localeCompare(String(b.name), 'zh-Hans-CN');
      return KIND_ORDER[a.kind] - KIND_ORDER[b.kind] || String(a.cls).localeCompare(String(b.cls), 'zh-Hans-CN') || String(a.name).localeCompare(String(b.name), 'zh-Hans-CN');
    });
  }
  function renderBrowse() {
    var q = state.query.trim();
    var pool = scopePool().filter(matchKind).filter(matchCls);
    if (state.mod !== 'all') pool = pool.filter(function (it) { return it.mod === state.mod; });
    var list = q ? pool : sortItems(pool);
    var st = DATA.stages[state.stage];
    var title, sub, label;
    if (q) {
      title = '全库搜索'; sub = '跨全部 ' + DATA.stages.length + ' 个节点检索 · 不限于当前进度';
      label = '关键词「<b>' + esc(q) + '</b>」 · 全库命中 <b>' + list.length + '</b> 件';
    } else if (state.scope === 'new') {
      title = '本阶段新解锁'; sub = 'NODE ' + pad(st.id) + ' · ' + st.name + ' · 只列这一节点首次出现的装备';
      label = '当前节点新增 <b>' + list.length + '</b> 件';
    } else {
      title = '截至此阶段'; sub = 'NODE 00 — ' + pad(st.id) + ' · 累积收录 · 最新解锁在前';
      label = '截至「' + esc(st.name) + '」可获取 <b>' + list.length + '</b> 件';
    }
    $('browseTitle').textContent = title;
    $('browseSub').textContent = sub;
    $('resultsLabel').innerHTML = label;
    $('gearGrid').innerHTML = list.map(function (it) { return cardHtml(it, !!q); }).join('');
    var hasItems = list.length > 0;
    $('gearGrid').hidden = !hasItems;
    $('gearGrid').classList.toggle('is-hidden', !hasItems);
    $('emptyState').hidden = hasItems;
    $('emptyState').classList.toggle('is-hidden', hasItems);
    if (!hasItems) {
      var next = q ? null : nextStageWithItems(state.stage);
      var anyFilter = state.kind !== 'all' || state.cls !== 'all' || state.mod !== 'all';
      var titleEl = $('emptyTitle'), textEl = $('emptyText');
      if (q) {
        titleEl.textContent = '全库里没有找到「' + q + '」';
        textEl.textContent = anyFilter ? '也可能是当前类型、模组或伤害类型筛选把结果挡住了。可以清除筛选，或换个名称 / 英文 ID。' : '检查名称或英文 ID 是否完整，或清除关键词回到当前进度节点。';
      } else if (anyFilter) {
        titleEl.textContent = '当前筛选下没有符合条件的装备';
        textEl.textContent = '可以清除筛选，或继续沿进度轴前往下一个有新增的节点。';
      } else {
        titleEl.textContent = '这个节点没有新增的常规装备';
        textEl.textContent = '它可能是事件或阶段过渡，也可能其装备已归入相邻节点或特殊与待考清单。';
      }
      $('nextAvailable').classList.toggle('is-hidden', next === null);
    }
  }
  function renderAtlas(scroll) {
    syncStageControls(!!scroll);
    renderStageBanner();
    renderChips();
    syncToolbar();
    renderBrowse();
  }
  function setStage(id, scroll) {
    id = Math.max(0, Math.min(DATA.stages.length - 1, Number(id) || 0));
    if (state.query) { state.query = ''; $('search').value = ''; }
    state.stage = id;
    renderAtlas(scroll !== false);
  }

  /* ---------- pending / special view ---------- */
  function renderPending() {
    var all = DATA.unknown;
    var special = all.filter(function (it) { return it.status === 'special'; }).length;
    var pending = all.filter(function (it) { return it.status === 'pending'; }).length;
    $('pendingStats').innerHTML = '<span class="p-stat"><b>' + all.length + '</b> 件未上主轴</span><span class="p-stat"><i></i>残酷世界限定 <b>' + special + '</b></span><span class="p-stat pending"><i></i>来源待考 <b>' + pending + '</b></span>';
    var q = state.pendingQuery.trim().toLowerCase();
    var list = all.filter(function (it) {
      if (state.pendingFilter !== 'all' && it.status !== state.pendingFilter) return false;
      if (q && (it.name + ' ' + it.internal).toLowerCase().indexOf(q) === -1) return false;
      return true;
    }).sort(function (a, b) {
      var rank = {special:0,pending:1};
      return rank[a.status] - rank[b.status] || String(a.name).localeCompare(String(b.name), 'zh-Hans-CN');
    });
    $('pendingSearch').value = state.pendingQuery;
    Array.prototype.forEach.call($('pendingFilter').querySelectorAll('button'), function (b) {
      var on = b.dataset.p === state.pendingFilter; b.classList.toggle('is-active', on); b.setAttribute('aria-pressed', on ? 'true' : 'false');
    });
    $('pendingGrid').innerHTML = list.map(function (it) { return cardHtml(it, false); }).join('');
    $('pendingGrid').hidden = list.length === 0;
    $('pendingGrid').classList.toggle('is-hidden', list.length === 0);
    $('pendingEmpty').hidden = list.length !== 0;
    $('pendingEmpty').classList.toggle('is-hidden', list.length !== 0);
  }
  function switchView(view) {
    state.view = view === 'pending' ? 'pending' : 'atlas';
    document.body.classList.toggle('is-pending', state.view === 'pending');
    $('atlas-view').classList.toggle('is-hidden', state.view !== 'atlas');
    $('pending-view').classList.toggle('is-hidden', state.view !== 'pending');
    Array.prototype.forEach.call(document.querySelectorAll('.nav-btn'), function (b) {
      var on = b.dataset.nav === state.view; b.classList.toggle('is-active', on); b.setAttribute('aria-pressed', on ? 'true' : 'false');
    });
    if (state.view === 'pending') renderPending();
    window.scrollTo(0, 0);
  }

  /* ---------- detail dialog ---------- */
  function conditionsHtml(conds) {
    var seen = {}, arr = [];
    (conds || []).forEach(function (raw) { var c = cleanCond(raw); if (c && !seen[c]) { seen[c] = 1; arr.push(c); } });
    if (!arr.length) return '';
    return '<div class="conditions">' + arr.map(function (c) { return '<span class="cond">' + esc(c) + '</span>'; }).join('') + '</div>';
  }
  function ingredientHtml(ing) {
    var art = ing.icon ? '<img src="' + esc(ing.icon) + '" alt="" loading="lazy">' : esc(String(ing.name || '?').charAt(0));
    var sub = ing.groups && ing.groups.length ? '可用：' + ing.groups.join(' / ') : '';
    return '<div class="ingredient"><span class="ing-icon">' + art + '</span><span class="ing-txt"><span class="ing-name" title="' + esc(ing.name) + '">' + esc(ing.name) + '</span>' + (sub ? '<span class="ing-sub" title="' + esc(sub) + '">' + esc(sub) + '</span>' : '') + '</span><span class="ing-count">×' + esc(ing.count) + '</span></div>';
  }
  function sourceHtml(s) {
    var conds = conditionsHtml(s.conditions);
    if (s.kind === 'recipe') {
      var ings = s.ingredients || [];
      return '<div class="source"><div class="source-head"><span class="source-seal">配</span><span class="source-type">合成配方</span>' + (s.count > 1 ? '<span class="source-rate">一份产出 ×' + esc(s.count) + '</span>' : '') + '</div>' +
        '<div class="ingredients">' + ings.map(ingredientHtml).join('') + '</div>' + conds + '</div>';
    }
    if (s.kind === 'drop') {
      var pct = fmtPct(s.chance);
      var qty = s.max > s.min ? '每次 ' + esc(s.min) + '–' + esc(s.max) + ' 个' : '每次 ' + esc(s.min) + ' 个';
      return '<div class="source"><div class="source-head"><span class="source-seal drop">落</span><span class="source-type">生物掉落</span><span class="source-actor">' + esc(s.actor) + '</span>' + (pct ? '<span class="source-rate">概率 ' + esc(pct) + ' · ' + qty + '</span>' : '') + '</div>' + conds + '</div>';
    }
    if (s.kind === 'container') {
      var pct2 = fmtPct(s.chance);
      var qty2 = s.max > s.min ? '每次 ' + esc(s.min) + '–' + esc(s.max) + ' 个' : '每次 ' + esc(s.min) + ' 个';
      return '<div class="source"><div class="source-head"><span class="source-seal container">箱</span><span class="source-type">开箱 / 宝藏袋</span><span class="source-actor">' + esc(s.actor) + '</span>' + (pct2 ? '<span class="source-rate">概率 ' + esc(pct2) + ' · ' + qty2 + '</span>' : '') + '</div>' + conds + '</div>';
    }
    if (s.kind === 'shop') {
      return '<div class="source"><div class="source-head"><span class="source-seal shop">店</span><span class="source-type">商店出售</span><span class="source-actor">' + esc(prettyShop(s.actor)) + '</span><span class="source-rate">售价 ' + esc(fmtPrice(s.price)) + '</span></div>' + conds + '</div>';
    }
    if (s.kind === 'manual') {
      var note = !s.note || s.note === 'Wiki / 游戏内获取说明' ? MANUAL_NOTE : s.note;
      return '<div class="source"><div class="source-head"><span class="source-seal manual">注</span><span class="source-type">人工归档线索</span></div><p class="source-note" style="margin-top:9px">' + esc(note) + '</p>' + conds + '</div>';
    }
    return '';
  }
  function reasonHtml(it) {
    if (it.status === 'derived') return '<div class="detail-reason"><b>运行时推算</b>最早获取阶段来自本机实际加载的配方、掉落、容器与商店数据，这一条没有引入人工估时。若游戏里还有数据未暴露的特殊途径，实际获取可能更早。</div>';
    if (it.status === 'estimated') {
      var manual = it.sources.some(function (s) { return s.kind === 'manual'; });
      var body = manual ? '此条的获取定位至少有一部分来自 Wiki 或游戏内说明的人工归档，运行时数据没有给出完整的可计算链条。' : '这条链上至少有一环是人工估时，例如普通怪物最早出现时机、商人解锁门槛或原版材料阶段；它不是由运行时数据单独算出的精确结论。';
      return '<div class="detail-reason"><b>含人工估算</b>' + esc(body) + '</div>';
    }
    return it.reason ? '<div class="detail-reason"><b>' + esc(TIER_FULL[it.status] || it.status) + '</b>' + esc(it.reason) + '</div>' : '';
  }
  function openDetail(id) {
    var it = byId[id]; if (!it) return;
    var st = it.stage !== null && it.stage !== undefined ? DATA.stages[it.stage] : null;
    var route = '';
    if (st) {
      var hasIcon = st.id > 0 && !MISSING_BOSS[st.id];
      var art = hasIcon ? '<img src="assets/bosses/' + st.id + '.png" alt="">' : '<span class="glyph" aria-hidden="true">' + (st.id === 0 ? '✦' : esc(String(st.name).charAt(0))) + '</span>';
      route = '<div class="stage-route"><span class="route-art">' + art + '</span><span class="route-txt"><small>最早获取 · EARLIEST ACCESS</small><strong>' + esc(st.name) + '</strong><em>节点 ' + pad(st.id) + ' / ' + pad(DATA.stages.length - 1) + (st.mod !== 'Atlas' ? ' · ' + esc(st.modLabel) : ' · 起点') + '</em></span><span class="route-tag">' + esc(TIER_FULL[it.status]) + '</span></div>';
    }
    var stats = '';
    if (it.kind === 'weapon' && typeof it.damage === 'number') stats = '<span class="tag">基础伤害 ' + esc(it.damage) + '</span>';
    if (it.kind === 'accessory' && it.defense > 0) stats += '<span class="tag">防御 +' + esc(it.defense) + '</span>';
    var src = it.sources || [];
    var srcTitle = st ? '获取途径' : '保留线索';
    var srcHtml = src.map(sourceHtml).join('');
    if (!src.length) srcHtml = '<div class="no-source">' + (st ? '运行时没有保留到这条装备的可读来源记录。' : '运行时没有捕获到它的配方、掉落或商店记录。它仍可能存在，只是需要人工核对 Wiki 或游戏内机制。') + '</div>';
    $('detailBody').innerHTML = '<div class="detail-scroll">' +
      '<div class="detail-hero" style="--mc:' + mc(it.mod) + '"><div class="detail-art">' + iconHtml(it) + '</div><div class="detail-main"><div class="detail-topline"><span class="tier-pill ' + esc(it.status) + '">' + esc(TIER_FULL[it.status] || it.status) + '</span></div>' +
      '<h2 class="detail-name" id="detailName">' + esc(it.name) + '</h2><div class="detail-en">' + esc(it.internal) + ' · ITEM #' + esc(it.id) + '</div>' +
      '<div class="detail-tags"><span class="tag mod"><i></i>' + esc(it.modLabel || modLabel(it.mod)) + '</span><span class="tag">' + esc(itemTag(it)) + '</span>' + stats + '</div></div></div>' +
      '<div class="detail-content" style="--tc:var(--' + esc(it.status) + ')">' +
      (it.kind === 'weapon' ? '<div class="detail-section"><b>基础数值</b><span>BASE STATS</span></div>' + statTiles(it) : (it.defense > 0 ? '<div class="detail-section"><b>基础数值</b><span>BASE STATS</span></div>' + statTiles(it) : '')) +
      effectsHtml(it) + reasonHtml(it) + route +
      '<div class="detail-section"><b>' + srcTitle + '</b><span>SOURCES · ' + src.length + '</span></div>' + srcHtml +
      '<div class="detail-foot"><span>ITEM #' + esc(it.id) + ' · ' + esc(it.internal) + '</span><span>' + esc(modLabel(it.mod)) + ' · 不参与强度排名</span></div></div></div>';
    var scroll = $('detailBody').querySelector('.detail-scroll'); if (scroll) scroll.scrollTop = 0;
    var dialog = $('detail'); if (!dialog.open) { document.body.classList.add('detail-open'); dialog.showModal(); }
  }
  function closeDetail() { var d = $('detail'); if (d.open) d.close(); document.body.classList.remove('detail-open'); }

  function renderFooter() {
    $('statStages').textContent = DATA.stages.length;
    $('statItems').textContent = DATA.items.length;
    $('statMods').textContent = String(MOD_ORDER.length) + '+1';
    $('pendingNavCount').textContent = DATA.unknown.length;
    $('pendingSearch').setAttribute('placeholder', '在这 ' + DATA.unknown.length + ' 件装备里搜索');
    var v = DATA.meta.versions || {};
    var labels = {CalamityMod:'灾厄本体',CalamityEntropy:'灾厄熵',CalamityOverhaul:'灾厄大修',CalValEX:'灾厄虚荣',CatalystMod:'催化剂',NoxusBoss:'灾劫'};
    var versions = MOD_ORDER.map(function (k) { return labels[k] + ' ' + (v[k] || '—'); }).join(' · ');
    var when = '';
    try { when = new Intl.DateTimeFormat('zh-CN', {year:'numeric',month:'long',day:'numeric',timeZone:'Asia/Shanghai'}).format(new Date(DATA.meta.generatedAt)) + ' · '; } catch (e) { when = String(DATA.meta.generatedAt || '').slice(0,10) + ' · '; }
    $('footerVersions').textContent = when + 'tModLoader ' + (v.tModLoader || '—') + ' / Terraria ' + (v.Terraria || '—') + '。' + versions + '。';
  }

  /* ---------- events ---------- */
  function isEditing(el) { return el && (el.tagName === 'INPUT' || el.tagName === 'TEXTAREA' || el.tagName === 'SELECT' || el.isContentEditable); }
  $('timeline').addEventListener('click', function (e) { var b = e.target.closest('.node'); if (b) setStage(Number(b.dataset.stage), true); });
  $('timeline').addEventListener('scroll', function () { requestAnimationFrame(updateRailButtons); }, {passive:true});
  $('stageSelect').addEventListener('change', function (e) { setStage(Number(e.target.value), true); });
  $('prevStage').addEventListener('click', function () { if (state.stage > 0) setStage(state.stage - 1, true); });
  $('nextStage').addEventListener('click', function () { if (state.stage < DATA.stages.length - 1) setStage(state.stage + 1, true); });
  $('railLeft').addEventListener('click', function () { $('timeline').scrollBy({left: -Math.round($('timeline').clientWidth * 0.72), behavior:'smooth'}); });
  $('railRight').addEventListener('click', function () { $('timeline').scrollBy({left: Math.round($('timeline').clientWidth * 0.72), behavior:'smooth'}); });
  $('search').addEventListener('input', function (e) { state.query = e.target.value; renderChips(); syncToolbar(); renderBrowse(); });
  $('clearSearch').addEventListener('click', function () { state.query = ''; renderChips(); syncToolbar(); renderBrowse(); $('search').focus(); });
  $('kindFilter').addEventListener('click', function (e) { var b = e.target.closest('button[data-kind]'); if (!b) return; state.kind = b.dataset.kind; if (state.cls !== 'all' && clsOrderFor(state.kind).indexOf(state.cls) === -1) state.cls = 'all'; renderChips(); syncToolbar(); renderBrowse(); });
  $('scopeFilter').addEventListener('click', function (e) { var b = e.target.closest('button[data-scope]'); if (!b) return; state.scope = b.dataset.scope; renderChips(); syncToolbar(); renderBrowse(); });
  $('modFilter').addEventListener('click', function (e) { var b = e.target.closest('[data-mod]'); if (!b) return; state.mod = b.dataset.mod; renderChips(); syncToolbar(); renderBrowse(); });
  $('clsFilter').addEventListener('click', function (e) { var b = e.target.closest('[data-cls]'); if (!b) return; state.cls = b.dataset.cls; renderChips(); syncToolbar(); renderBrowse(); });
  $('resetFilters').addEventListener('click', resetFilters);
  $('nextAvailable').addEventListener('click', function () { var n = nextStageWithItems(state.stage); if (n !== null) setStage(n, true); });
  $('gearGrid').addEventListener('click', function (e) { var b = e.target.closest('.gear-card'); if (b) openDetail(Number(b.dataset.id)); });
  $('pendingGrid').addEventListener('click', function (e) { var b = e.target.closest('.gear-card'); if (b) openDetail(Number(b.dataset.id)); });
  $('pendingSearch').addEventListener('input', function (e) { state.pendingQuery = e.target.value; renderPending(); });
  $('pendingFilter').addEventListener('click', function (e) { var b = e.target.closest('button[data-p]'); if (!b) return; state.pendingFilter = b.dataset.p; renderPending(); });
  Array.prototype.forEach.call(document.querySelectorAll('.nav-btn'), function (b) { b.addEventListener('click', function () { switchView(b.dataset.nav); }); });
  $('detailClose').addEventListener('click', closeDetail);
  $('detail').addEventListener('click', function (e) { if (e.target === $('detail')) closeDetail(); });
  // Esc closes a native dialog without calling closeDetail; always restore page animations.
  $('detail').addEventListener('close', function () { document.body.classList.remove('detail-open'); });
  document.addEventListener('keydown', function (e) {
    if ($('detail').open) return;
    if (e.key === '/' && !isEditing(e.target) && !e.ctrlKey && !e.metaKey && !e.altKey) { e.preventDefault(); (state.view === 'pending' ? $('pendingSearch') : $('search')).focus(); return; }
    if (state.view !== 'atlas' || isEditing(e.target) || e.ctrlKey || e.metaKey || e.altKey) return;
    if (e.key === 'ArrowLeft') { e.preventDefault(); if (state.stage > 0) setStage(state.stage - 1, true); }
    if (e.key === 'ArrowRight') { e.preventDefault(); if (state.stage < DATA.stages.length - 1) setStage(state.stage + 1, true); }
  });
  window.addEventListener('resize', function () { requestAnimationFrame(updateRailButtons); });

  renderTimeline();
  $('pending-view').hidden = false;
  $('pending-view').classList.add('is-hidden');
  renderFooter();
  renderAtlas(false);
  renderPending();
})();
