/* Latvijas Ziņas (v7) — MD3, Android Ergonomics & Strict CSP Security */
(function () {
  'use strict';

  const SVG_NS = 'http://www.w3.org/2000/svg';

  if ('serviceWorker' in navigator) {
    window.addEventListener('load', () => {
      navigator.serviceWorker.register('./sw.js').catch(() => {});
    });
  }

  const FEEDS = [
    { source: 'LVportals.lv', url: 'https://lvportals.lv/rss', priority: 1 },
    { source: 'LSM.lv', url: 'https://www.lsm.lv/rss/?lang=lv&catid=14', priority: 2 },
    { source: 'LSM.lv', url: 'https://www.lsm.lv/rss/?lang=lv&catid=20', priority: 2 },
    { source: 'DB.lv', url: 'https://www.db.lv/rss/', priority: 3 }
  ];

  const WAR_KEYWORDS = [
    'ukrain', 'kijiv', 'kyiv', 'zelensk', 'kriev', 'kreml', 'putin',
    'fronte', 'apšaud', 'raķet', 'dron', 'karš', 'kara ', 'karavīr',
    'iebruk', 'okupant', 'donbas', 'krim', 'harkiv', 'odes', 'bahmut',
    'kursk', 'nato spēk', 'mobilizāc', 'artilērij', 'himars', 'patriot'
  ];

  const PAYWALL_KEYWORDS = [
    'abonentiem', 'maksas raksts', 'lasīt ar abonementu',
    'tikai abonentiem', 'db+', 'abonē'
  ];

  const OPINION_PATTERNS = [
    '/viedokli/', '/komentari/', '/blogi/', '/blogs/', '/kolonnas/',
    '/redakcijas-viedoklis/', 'viedoklis:', 'komentārs:', 'blogs:',
    'kolonna:', 'autorsleja', 'viedoklis -'
  ];

  const FOREIGN_EXCLUDE = [
    'asv vēlēšan', 'tramps', 'baidens', 'gazas josl', 'izraēl', 'hamas',
    'sīrij', 'taivān', 'ziemeļkorej'
  ];

  const CACHE_KEY = 'lv_zinas_cache_v5';
  const SAVED_KEY = 'lv_zinas_saved_v5';
  const CUSTOM_KW_KEY = 'lv_zinas_kw_v5';
  const THEME_KEY = 'lv_zinas_theme_v5';
  const CACHE_TTL = 5 * 60 * 1000;

  let allArticles = [];
  let activeSource = 'all';
  let searchQuery = '';
  let currentArticle = null;
  let stats = { war: 0, paywall: 0, opinion: 0, custom: 0 };

  function svgEl(tag, attrs = {}) {
    const el = document.createElementNS(SVG_NS, tag);
    for (const [k, v] of Object.entries(attrs)) el.setAttribute(k, String(v));
    return el;
  }

  function createBookmarkSvg(filled, size = 20) {
    const svg = svgEl('svg', {
      width: size,
      height: size,
      viewBox: '0 0 24 24',
      fill: filled ? 'currentColor' : 'none',
      stroke: 'currentColor',
      'stroke-width': '2',
      'aria-hidden': 'true'
    });
    svg.appendChild(svgEl('path', { d: 'm19 21-7-4-7 4V5a2 2 0 0 1 2-2h10a2 2 0 0 1 2 2v16z' }));
    return svg;
  }

  let snackbarTimer = null;
  function showSnackbar(text) {
    const sb = document.getElementById('m3Snackbar');
    if (!sb) return;
    sb.textContent = text;
    sb.classList.add('show');
    clearTimeout(snackbarTimer);
    snackbarTimer = setTimeout(() => sb.classList.remove('show'), 2800);
  }

  function sanitizeUrl(rawUrl) {
    if (!rawUrl || typeof rawUrl !== 'string') return '';
    try {
      const trimmed = rawUrl.trim();
      const parsed = new URL(trimmed);
      if (parsed.protocol === 'https:') return parsed.href;
      if (parsed.protocol === 'http:') {
        parsed.protocol = 'https:';
        return parsed.href;
      }
      return '';
    } catch (e) {
      return '';
    }
  }

  function stripHtml(html) {
    if (!html || typeof html !== 'string') return '';
    const doc = new DOMParser().parseFromString(html, 'text/html');
    return (doc.body.textContent || '').replace(/\s+/g, ' ').trim();
  }

  function sanitizeReaderHtml(html) {
    if (!html || typeof html !== 'string') return document.createDocumentFragment();
    const doc = new DOMParser().parseFromString(html, 'text/html');
    const allowedTags = new Set(['P', 'B', 'STRONG', 'I', 'EM', 'UL', 'OL', 'LI', 'BLOCKQUOTE', 'BR']);
    const fragment = document.createDocumentFragment();

    function cleanNode(node, targetParent) {
      node.childNodes.forEach(child => {
        if (child.nodeType === Node.TEXT_NODE) {
          targetParent.appendChild(document.createTextNode(child.textContent));
        } else if (child.nodeType === Node.ELEMENT_NODE) {
          if (allowedTags.has(child.tagName)) {
            const cleanEl = document.createElement(child.tagName.toLowerCase());
            cleanNode(child, cleanEl);
            targetParent.appendChild(cleanEl);
          } else {
            cleanNode(child, targetParent);
          }
        }
      });
    }

    cleanNode(doc.body, fragment);
    return fragment;
  }

  function validateArticleSchema(item) {
    if (!item || typeof item !== 'object' || Array.isArray(item)) return false;
    return typeof item.id === 'string' &&
           typeof item.title === 'string' &&
           typeof item.source === 'string' &&
           typeof item.link === 'string' &&
           sanitizeUrl(item.link) !== '';
  }

  function getSavedArticles() {
    try {
      const raw = localStorage.getItem(SAVED_KEY);
      if (!raw) return [];
      const parsed = JSON.parse(raw);
      if (!Array.isArray(parsed)) return [];
      return parsed.filter(validateArticleSchema);
    } catch (e) {
      return [];
    }
  }

  function setSavedArticles(list) {
    try {
      localStorage.setItem(SAVED_KEY, JSON.stringify(list.slice(0, 100)));
      updateSavedCount();
    } catch (e) {}
  }

  function getCustomKeywords() {
    try {
      const raw = localStorage.getItem(CUSTOM_KW_KEY);
      const parsed = JSON.parse(raw || '[]');
      return Array.isArray(parsed) ? parsed.filter(w => typeof w === 'string' && w.length <= 40) : [];
    } catch (e) {
      return [];
    }
  }

  function setCustomKeywords(words) {
    try {
      localStorage.setItem(CUSTOM_KW_KEY, JSON.stringify(words.slice(0, 30)));
    } catch (e) {}
  }

  function updateSavedCount() {
    document.getElementById('savedCount').textContent = String(getSavedArticles().length);
  }

  function formatTime(dateStr) {
    const d = new Date(dateStr);
    if (isNaN(d.getTime())) return '';
    const now = new Date();
    const diffMins = Math.floor((now - d) / 60000);
    if (diffMins < 1) return 'Tikko';
    if (diffMins < 60) return diffMins + ' min';
    if (diffMins < 1440) return Math.floor(diffMins / 60) + ' h';
    return d.toLocaleDateString('lv-LV', { day: '2-digit', month: '2-digit' });
  }

  function classifyAndFilter(rawItems) {
    stats = { war: 0, paywall: 0, opinion: 0, custom: 0 };
    const customKws = getCustomKeywords().map(k => k.toLowerCase());
    const seenTitles = new Set();
    const cleanList = [];

    for (const item of rawItems) {
      if (!item || typeof item !== 'object') continue;
      const title = stripHtml(item.title);
      const excerpt = stripHtml(item.description || item.content || '');
      const link = sanitizeUrl(item.link);
      if (!title || !link) continue;

      const normTitle = title.toLowerCase();
      if (seenTitles.has(normTitle)) continue;
      seenTitles.add(normTitle);

      const combined = (title + ' ' + excerpt).toLowerCase();
      const lowerLink = link.toLowerCase();

      if (customKws.some(k => combined.includes(k))) { stats.custom++; continue; }
      if (WAR_KEYWORDS.some(k => combined.includes(k))) { stats.war++; continue; }
      if (PAYWALL_KEYWORDS.some(k => combined.includes(k)) || lowerLink.includes('/plus/')) { stats.paywall++; continue; }
      if (OPINION_PATTERNS.some(p => lowerLink.includes(p.toLowerCase()) || normTitle.startsWith(p.toLowerCase())) || FOREIGN_EXCLUDE.some(k => combined.includes(k))) { stats.opinion++; continue; }

      let image = '';
      if (item.thumbnail) image = sanitizeUrl(item.thumbnail);
      else if (item.enclosure && item.enclosure.link) image = sanitizeUrl(item.enclosure.link);

      cleanList.push({
        id: String(item.source || 'Ziņas') + '_' + btoa(encodeURIComponent(link)).slice(0, 24),
        source: String(item.source || 'Ziņas'),
        priority: Number(item.priority) || 9,
        title: title,
        excerpt: excerpt.slice(0, 220),
        rawContent: item.content || item.description || excerpt,
        link: link,
        image: image,
        pubDate: item.pubDate || new Date().toISOString(),
        timestamp: new Date(item.pubDate || Date.now()).getTime() || 0
      });
    }

    cleanList.sort((a, b) => {
      if (b.timestamp !== a.timestamp) return b.timestamp - a.timestamp;
      return a.priority - b.priority;
    });

    updateFilterStatsUI();
    return cleanList;
  }

  function updateFilterStatsUI() {
    const totalHidden = stats.war + stats.paywall + stats.opinion + stats.custom;
    document.getElementById('filteredBadge').textContent = String(totalHidden);
    document.getElementById('statWar').textContent = String(stats.war);
    document.getElementById('statPaywall').textContent = String(stats.paywall);
    document.getElementById('statOpinion').textContent = String(stats.opinion);
    document.getElementById('statCustom').textContent = String(stats.custom);
    const cntEl = document.getElementById('customKwCount');
    if (cntEl) cntEl.textContent = String(getCustomKeywords().length);
  }

  function parseXmlItems(xmlText, feed) {
    const xml = new DOMParser().parseFromString(xmlText, 'text/xml');
    const items = Array.from(xml.querySelectorAll('item, entry'));
    return items.map(el => {
      const enc = el.querySelector('enclosure');
      const linkEl = el.querySelector('link');
      const linkHref = linkEl ? (linkEl.getAttribute('href') || linkEl.textContent) : '';
      return {
        source: feed.source,
        priority: feed.priority,
        title: el.querySelector('title')?.textContent || '',
        link: linkHref || '',
        description: el.querySelector('description, summary, content')?.textContent || '',
        pubDate: el.querySelector('pubDate, updated, published')?.textContent || '',
        thumbnail: enc ? enc.getAttribute('url') : ''
      };
    });
  }

  async function fetchWithTimeout(url, ms = 7000) {
    const controller = new AbortController();
    const tid = setTimeout(() => controller.abort(), ms);
    try {
      const res = await fetch(url, { signal: controller.signal });
      clearTimeout(tid);
      return res;
    } catch (e) {
      clearTimeout(tid);
      throw e;
    }
  }

  async function fetchFeed(feed) {
    try {
      const apiUrl = 'https://api.rss2json.com/v1/api.json?rss_url=' + encodeURIComponent(feed.url);
      const res = await fetchWithTimeout(apiUrl);
      if (res.ok) {
        const data = await res.json();
        if (data.status === 'ok' && Array.isArray(data.items) && data.items.length > 0) {
          return data.items.map(it => ({ ...it, source: feed.source, priority: feed.priority }));
        }
      }
    } catch (e) {}

    try {
      const proxyUrl = 'https://api.allorigins.win/get?url=' + encodeURIComponent(feed.url);
      const res = await fetchWithTimeout(proxyUrl);
      if (res.ok) {
        const data = await res.json();
        if (data && data.contents) {
          const parsed = parseXmlItems(data.contents, feed);
          if (parsed.length > 0) return parsed;
        }
      }
    } catch (e) {}

    try {
      const cpUrl = 'https://corsproxy.io/?' + encodeURIComponent(feed.url);
      const res = await fetchWithTimeout(cpUrl);
      if (res.ok) {
        const text = await res.text();
        if (text) {
          const parsed = parseXmlItems(text, feed);
          if (parsed.length > 0) return parsed;
        }
      }
    } catch (e) {}

    return [];
  }

  /* Droša skeleton karšu būvēšana bez innerHTML */
  function renderSkeletons() {
    const list = document.getElementById('newsList');
    list.setAttribute('aria-busy', 'true');
    const frag = document.createDocumentFragment();
    for (let i = 0; i < 5; i++) {
      const card = document.createElement('div');
      card.className = 'skeleton-card';
      card.setAttribute('aria-hidden', 'true');
      const s1 = document.createElement('div');
      s1.className = 'skel skel-tag';
      const s2 = document.createElement('div');
      s2.className = 'skel skel-title';
      const s3 = document.createElement('div');
      s3.className = 'skel skel-line';
      card.append(s1, s2, s3);
      frag.appendChild(card);
    }
    list.replaceChildren(frag);
  }

  function renderArticles() {
    const list = document.getElementById('newsList');
    list.setAttribute('aria-busy', 'false');

    const saved = getSavedArticles();
    const savedIds = new Set(saved.map(s => s.id));
    let sourcePool = activeSource === 'saved' ? saved : allArticles;

    if (activeSource !== 'all' && activeSource !== 'saved') {
      sourcePool = sourcePool.filter(a => a.source === activeSource);
    }

    if (searchQuery) {
      const q = searchQuery.toLowerCase();
      sourcePool = sourcePool.filter(a =>
        a.title.toLowerCase().includes(q) || a.excerpt.toLowerCase().includes(q)
      );
    }

    document.getElementById('statusText').textContent = 'Rādīti ' + sourcePool.length + ' raksti';

    if (sourcePool.length === 0) {
      const empty = document.createElement('div');
      empty.className = 'empty-state';
      const p = document.createElement('p');
      p.textContent = activeSource === 'saved'
        ? 'Vēl nav saglabātu rakstu.'
        : 'Šobrīd nav atbilstošu ziņu.';
      empty.appendChild(p);
      if (activeSource !== 'saved') {
        const btn = document.createElement('button');
        btn.type = 'button';
        btn.className = 'retry-btn';
        btn.textContent = 'Atjaunot plūsmu';
        btn.addEventListener('click', () => loadNews(true));
        empty.appendChild(btn);
      }
      list.replaceChildren(empty);
      return;
    }

    const frag = document.createDocumentFragment();
    sourcePool.forEach(article => {
      const isSaved = savedIds.has(article.id);
      const card = document.createElement('article');
      card.className = 'card';
      card.tabIndex = 0;

      const meta = document.createElement('div');
      meta.className = 'card-meta';

      const srcTag = document.createElement('span');
      srcTag.className = 'source-tag';
      srcTag.textContent = article.source;

      const timeTag = document.createElement('span');
      timeTag.className = 'time-tag';
      timeTag.textContent = formatTime(article.pubDate);

      meta.append(srcTag, timeTag);

      const body = document.createElement('div');
      body.className = 'card-body';

      const textWrap = document.createElement('div');
      textWrap.className = 'card-text';

      const title = document.createElement('h2');
      title.className = 'card-title';
      title.textContent = article.title;

      const excerpt = document.createElement('p');
      excerpt.className = 'card-excerpt';
      excerpt.textContent = article.excerpt;

      textWrap.append(title, excerpt);
      body.appendChild(textWrap);

      if (article.image) {
        const img = document.createElement('img');
        img.className = 'card-thumb';
        img.src = article.image;
        img.alt = '';
        img.loading = 'lazy';
        img.addEventListener('error', () => { img.hidden = true; });
        body.appendChild(img);
      }

      const footer = document.createElement('div');
      footer.className = 'card-footer';

      const readLbl = document.createElement('span');
      readLbl.className = 'read-label';
      readLbl.textContent = 'Lasīt pārskatu →';

      const bmBtn = document.createElement('button');
      bmBtn.type = 'button';
      bmBtn.className = 'bookmark-btn' + (isSaved ? ' saved' : '');
      bmBtn.setAttribute('aria-label', isSaved ? 'Noņemt no saglabātajiem' : 'Saglabāt rakstu');
      bmBtn.setAttribute('aria-pressed', String(isSaved));
      bmBtn.appendChild(createBookmarkSvg(isSaved, 20));
      bmBtn.addEventListener('click', (e) => {
        e.stopPropagation();
        const nowSaved = toggleBookmark(article);
        showSnackbar(nowSaved ? 'Raksts saglabāts lasīšanai bezsaistē' : 'Raksts noņemts no saglabātajiem');
        renderArticles();
      });

      footer.append(readLbl, bmBtn);
      card.append(meta, body, footer);

      card.addEventListener('click', () => openReader(article));
      card.addEventListener('keydown', (e) => {
        if (e.target === card && (e.key === 'Enter' || e.key === ' ')) {
          e.preventDefault();
          openReader(article);
        }
      });

      frag.appendChild(card);
    });

    list.replaceChildren(frag);
  }

  function toggleBookmark(article) {
    haptic(12);
    const saved = getSavedArticles();
    const idx = saved.findIndex(s => s.id === article.id);
    let added = false;
    if (idx >= 0) {
      saved.splice(idx, 1);
    } else {
      saved.unshift(article);
      added = true;
    }
    setSavedArticles(saved);
    return added;
  }

  function haptic(ms = 10) {
    if (navigator.vibrate) {
      try { navigator.vibrate(ms); } catch (e) {}
    }
  }

  function openReader(article) {
    haptic(10);
    currentArticle = article;
    document.getElementById('readerSource').textContent = article.source;
    document.getElementById('readerTitle').textContent = article.title;
    document.getElementById('readerMeta').textContent = new Date(article.pubDate).toLocaleString('lv-LV');

    const img = document.getElementById('readerImg');
    if (article.image) {
      img.src = article.image;
      img.hidden = false;
    } else {
      img.removeAttribute('src');
      img.hidden = true;
    }

    const contentEl = document.getElementById('readerContent');
    contentEl.replaceChildren(sanitizeReaderHtml(article.rawContent || article.excerpt));

    const extLink = document.getElementById('readerExtLink');
    extLink.href = sanitizeUrl(article.link) || '#';

    updateReaderBookmarkIcon();
    const dlg = document.getElementById('readerSheet');
    if (typeof dlg.showModal === 'function' && !dlg.open) {
      try { history.pushState({ modalId: 'readerSheet' }, ''); } catch (e) {}
      dlg.showModal();
    } else {
      dlg.setAttribute('open', '');
    }
  }

  function updateReaderBookmarkIcon() {
    if (!currentArticle) return;
    const isSaved = getSavedArticles().some(s => s.id === currentArticle.id);
    const btn = document.getElementById('readerBookmarkBtn');
    btn.style.color = isSaved ? 'var(--md-sys-color-primary)' : 'var(--md-sys-color-on-surface-variant)';
    btn.setAttribute('aria-pressed', String(isSaved));
    btn.setAttribute('aria-label', isSaved ? 'Noņemt no saglabātajiem' : 'Saglabāt rakstu');
    btn.replaceChildren(createBookmarkSvg(isSaved, 22));
  }

  function closeReader(fromPopstate = false) {
    const dlg = document.getElementById('readerSheet');
    const wasOpen = dlg.open || dlg.hasAttribute('open');
    if (dlg.open && typeof dlg.close === 'function') dlg.close();
    else dlg.removeAttribute('open');
    currentArticle = null;
    if (wasOpen && !fromPopstate && history.state && history.state.modalId === 'readerSheet') {
      try { history.back(); } catch (e) {}
    }
  }

  function renderKeywordTags() {
    const container = document.getElementById('kwTags');
    const words = getCustomKeywords();
    const cntEl = document.getElementById('customKwCount');
    if (cntEl) cntEl.textContent = String(words.length);

    const frag = document.createDocumentFragment();
    words.forEach(word => {
      const tag = document.createElement('span');
      tag.className = 'kw-tag';
      tag.textContent = word;
      const del = document.createElement('button');
      del.type = 'button';
      del.className = 'kw-del';
      del.textContent = '×';
      del.setAttribute('aria-label', 'Dzēst vārdu ' + word);
      del.addEventListener('click', () => {
        haptic(8);
        setCustomKeywords(getCustomKeywords().filter(w => w !== word));
        renderKeywordTags();
        loadNews(false);
        showSnackbar('Vārds "' + word + '" noņemts');
      });
      tag.appendChild(del);
      frag.appendChild(tag);
    });
    container.replaceChildren(frag);
  }

  /* Stale-While-Revalidate: vispirms uzreiz parāda kešu, fonā atjauno svaigos datus */
  async function loadNews(forceRefresh = false) {
    let hasValidCache = false;
    let cacheIsFresh = false;

    try {
      const cachedRaw = localStorage.getItem(CACHE_KEY);
      if (cachedRaw) {
        const cached = JSON.parse(cachedRaw);
        if (cached && typeof cached === 'object' && Array.isArray(cached.rawItems) && cached.rawItems.length > 0) {
          allArticles = classifyAndFilter(cached.rawItems);
          hasValidCache = true;
          cacheIsFresh = Number.isFinite(cached.time) && (Date.now() - cached.time < CACHE_TTL);
          document.getElementById('cacheStatus').textContent = cacheIsFresh ? 'No kešatmiņas' : 'Atjauno...';
          renderArticles();
        }
      }
    } catch (e) {}

    if (hasValidCache && cacheIsFresh && !forceRefresh) return;

    if (!hasValidCache) {
      renderSkeletons();
      document.getElementById('statusText').textContent = 'Atjauno ziņas...';
      document.getElementById('cacheStatus').textContent = '';
    }

    const refreshBtn = document.getElementById('refreshBtn');
    if (refreshBtn) refreshBtn.classList.add('spinning');

    try {
      const results = await Promise.all(FEEDS.map(fetchFeed));
      const rawItems = results.flat();

      if (rawItems.length > 0) {
        try {
          localStorage.setItem(CACHE_KEY, JSON.stringify({ time: Date.now(), rawItems }));
        } catch (e) {}
        allArticles = classifyAndFilter(rawItems);
        document.getElementById('cacheStatus').textContent = 'Atjaunots ' + new Date().toLocaleTimeString('lv-LV', { hour: '2-digit', minute: '2-digit' });
        renderArticles();
        if (forceRefresh) showSnackbar('Ziņu plūsma atjaunota');
      } else if (!hasValidCache) {
        allArticles = [];
        document.getElementById('cacheStatus').textContent = 'Nav savienojuma';
        renderArticles();
      } else {
        document.getElementById('cacheStatus').textContent = 'Saglabātās ziņas';
      }
    } finally {
      if (refreshBtn) refreshBtn.classList.remove('spinning');
    }
  }

  // Event Listeners
  const toggleSearchBtn = document.getElementById('toggleSearchBtn');
  toggleSearchBtn.addEventListener('click', () => {
    const bar = document.getElementById('searchBar');
    const isOpen = bar.classList.toggle('open');
    toggleSearchBtn.setAttribute('aria-expanded', String(isOpen));
    if (isOpen) document.getElementById('searchInput').focus();
  });

  document.getElementById('searchInput').addEventListener('input', (e) => {
    searchQuery = e.target.value.trim().slice(0, 60);
    renderArticles();
  });

  document.getElementById('clearSearchBtn').addEventListener('click', () => {
    document.getElementById('searchInput').value = '';
    searchQuery = '';
    renderArticles();
  });

  document.getElementById('refreshBtn').addEventListener('click', () => {
    haptic(10);
    loadNews(true);
  });

  const sourceChips = Array.from(document.querySelectorAll('#sourceChips .chip'));
  function activateSourceChip(chip) {
    haptic(8);
    sourceChips.forEach(c => {
      const active = c === chip;
      c.classList.toggle('active', active);
      c.setAttribute('aria-selected', String(active));
      c.setAttribute('tabindex', active ? '0' : '-1');
    });
    activeSource = chip.dataset.source;
    renderArticles();
  }

  sourceChips.forEach((chip, idx) => {
    chip.addEventListener('click', () => activateSourceChip(chip));
    chip.addEventListener('keydown', (e) => {
      if (e.key === 'ArrowRight' || e.key === 'ArrowLeft') {
        e.preventDefault();
        const dir = e.key === 'ArrowRight' ? 1 : -1;
        const next = sourceChips[(idx + dir + sourceChips.length) % sourceChips.length];
        next.focus();
        activateSourceChip(next);
      }
    });
  });

  document.getElementById('closeReaderBtn').addEventListener('click', () => closeReader(false));
  document.getElementById('closeReaderTopBtn').addEventListener('click', () => closeReader(false));

  document.getElementById('readerBookmarkBtn').addEventListener('click', () => {
    if (!currentArticle) return;
    const nowSaved = toggleBookmark(currentArticle);
    updateReaderBookmarkIcon();
    renderArticles();
    showSnackbar(nowSaved ? 'Raksts saglabāts' : 'Raksts noņemts no saglabātajiem');
  });

  let fontSize = 17;
  document.getElementById('fontIncBtn').addEventListener('click', () => {
    fontSize = Math.min(24, fontSize + 2);
    document.documentElement.style.setProperty('--reader-font-size', fontSize + 'px');
  });
  document.getElementById('fontDecBtn').addEventListener('click', () => {
    fontSize = Math.max(14, fontSize - 2);
    document.documentElement.style.setProperty('--reader-font-size', fontSize + 'px');
  });

  const filterModal = document.getElementById('filterModal');
  function closeFilterDialog(fromPopstate = false) {
    const wasOpen = filterModal.open || filterModal.hasAttribute('open');
    if (filterModal.open && typeof filterModal.close === 'function') filterModal.close();
    else filterModal.removeAttribute('open');
    if (wasOpen && !fromPopstate && history.state && history.state.modalId === 'filterModal') {
      try { history.back(); } catch (e) {}
    }
  }

  document.getElementById('openFilterBtn').addEventListener('click', () => {
    haptic(10);
    renderKeywordTags();
    if (typeof filterModal.showModal === 'function' && !filterModal.open) {
      try { history.pushState({ modalId: 'filterModal' }, ''); } catch (e) {}
      filterModal.showModal();
    } else {
      filterModal.setAttribute('open', '');
    }
  });

  document.getElementById('closeFilterBtn').addEventListener('click', () => closeFilterDialog(false));

  window.addEventListener('popstate', () => {
    const readerDlg = document.getElementById('readerSheet');
    if (readerDlg && (readerDlg.open || readerDlg.hasAttribute('open'))) closeReader(true);
    if (filterModal && (filterModal.open || filterModal.hasAttribute('open'))) closeFilterDialog(true);
  });

  filterModal.addEventListener('click', (e) => {
    if (e.target === filterModal) closeFilterDialog(false);
  });

  document.getElementById('kwForm').addEventListener('submit', (e) => {
    e.preventDefault();
    const input = document.getElementById('kwInput');
    const val = input.value.trim().toLowerCase().slice(0, 40);
    if (val) {
      const current = getCustomKeywords();
      if (!current.includes(val)) {
        current.push(val);
        setCustomKeywords(current);
        renderKeywordTags();
        loadNews(false);
        showSnackbar('Bloķēts vārds "' + val + '"');
      }
    }
    input.value = '';
  });

  // Peldošā "Uz augšu" poga
  const scrollTopBtn = document.getElementById('scrollTopBtn');
  if (scrollTopBtn) {
    window.addEventListener('scroll', () => {
      scrollTopBtn.hidden = window.scrollY < 420;
    }, { passive: true });
    scrollTopBtn.addEventListener('click', () => {
      haptic(8);
      window.scrollTo({ top: 0, behavior: 'smooth' });
    });
  }

  // Dinamiska tēmas sinhronizācija (MD3)
  function applyTheme(theme) {
    const isDark = theme === 'dark';
    document.documentElement.setAttribute('data-theme', theme);
    const meta = document.getElementById('metaThemeColor');
    if (meta) meta.setAttribute('content', isDark ? '#181212' : '#FEF7FF');
    const btn = document.getElementById('themeBtn');
    const svg = document.getElementById('themeIconSvg');
    if (btn) btn.setAttribute('aria-pressed', String(isDark));
    if (svg) {
      if (isDark) {
        svg.replaceChildren(
          svgEl('circle', { cx: '12', cy: '12', r: '4' }),
          svgEl('path', { d: 'M12 2v2M12 20v2M4.93 4.93l1.41 1.41M17.66 17.66l1.41 1.41M2 12h2M20 12h2M6.34 17.66l-1.41 1.41M19.07 4.93l-1.41 1.41' })
        );
      } else {
        svg.replaceChildren(
          svgEl('path', { d: 'M12 3a6 6 0 0 0 9 9 9 9 0 1 1-9-9Z' })
        );
      }
    }
  }

  const savedTheme = localStorage.getItem(THEME_KEY) ||
    (window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light');
  applyTheme(savedTheme);

  document.getElementById('themeBtn').addEventListener('click', () => {
    haptic(10);
    const next = document.documentElement.getAttribute('data-theme') === 'dark' ? 'light' : 'dark';
    applyTheme(next);
    try { localStorage.setItem(THEME_KEY, next); } catch (e) {}
  });

  updateSavedCount();
  loadNews(false);
})();
