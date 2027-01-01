/* BHASHA — Premium Web App
   Vanilla JS SPA · Supabase Auth/PostgREST/Edge Functions · Offline-friendly */
(() => {
  'use strict';
  const D = window.BHASHA_DATA;
  const API = window.BhashaApi;
  const LS = 'bhasha.local.v1';

  const h = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

  function loadLocal() {
    try { return Object.assign({ onboarded: false, lang: 'si', xp: 0, lessons: 0, letters: 0, quizzes: 0, chats: 0, streak: 1, completed: {} }, JSON.parse(localStorage.getItem(LS) || '{}')); }
    catch { return { onboarded: false, lang: 'si', xp: 0, lessons: 0, letters: 0, quizzes: 0, chats: 0, streak: 1, completed: {} }; }
  }
  let local = loadLocal();
  const saveLocal = () => localStorage.setItem(LS, JSON.stringify(local));

  const state = {
    screen: 'home',
    alphaTab: 0, alphaSelected: D.vowels[0],
    vocabQuery: '', vocabCards: false, vocabFlip: null,
    lessonStep: 0,
    quizIndex: 0, quizAnswers: {}, quizGrade: null, quizSubmitting: false, liveQuiz: null,
    tutorMessages: [], tutorConversationId: null, tutorBusy: false,
    speakIndex: 0, transcript: '', listening: false,
    onboarding: 0, authMode: 'login', authError: '', authInfo: '', authBusy: false,
    profile: null, liveVocab: [], remoteProgress: [],
    settingsMsg: '',
  };

  /* ---------- Helpers ---------- */
  const toastEl = document.getElementById('toast');
  let toastTimer;
  function toast(msg) {
    toastEl.textContent = msg;
    toastEl.classList.add('show');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => toastEl.classList.remove('show'), 3200);
  }

  function speak(text) {
    if (!('speechSynthesis' in window)) { toast('මෙම බ්‍රව්සරයේ හඬ පිටවීම නොමැත'); return; }
    window.speechSynthesis.cancel();
    const u = new SpeechSynthesisUtterance(text);
    u.lang = 'hi-IN'; u.rate = 0.85;
    const voices = window.speechSynthesis.getVoices();
    const v = voices.find((x) => /hi[-_]IN/i.test(x.lang));
    if (v) u.voice = v;
    window.speechSynthesis.speak(u);
  }

  let recognition = null;
  function listen(onResult, onEnd) {
    const SR = window.SpeechRecognition || window.webkitSpeechRecognition;
    if (!SR) { toast('මෙම බ්‍රව්සරයේ කථන හඳුනාගැනීම නොමැත (Chrome භාවිතා කරන්න)'); onEnd?.(); return; }
    recognition = new SR();
    recognition.lang = 'hi-IN'; recognition.interimResults = false; recognition.maxAlternatives = 1;
    recognition.onresult = (e) => onResult(e.results[0][0].transcript);
    recognition.onerror = () => { toast('හඬ හඳුනාගත නොහැකි විය · නැවත උත්සාහ කරන්න'); onEnd?.(); };
    recognition.onend = () => onEnd?.();
    recognition.start();
  }

  function confetti() {
    const c = document.getElementById('confetti');
    const ctx = c.getContext('2d');
    c.width = innerWidth; c.height = innerHeight;
    const colors = ['#12A99A', '#FFB300', '#10243A', '#7C5CFF', '#FF6B6B'];
    const bits = Array.from({ length: 110 }, () => ({
      x: Math.random() * c.width, y: -20 - Math.random() * 260,
      vx: (Math.random() - .5) * 3.5, vy: 2.5 + Math.random() * 3.5,
      w: 6 + Math.random() * 7, h: 4 + Math.random() * 6,
      rot: Math.random() * 6, vr: (Math.random() - .5) * .2, col: colors[(Math.random() * colors.length) | 0],
    }));
    let frame = 0;
    const tick = () => {
      ctx.clearRect(0, 0, c.width, c.height);
      bits.forEach((b) => {
        b.x += b.vx; b.y += b.vy; b.rot += b.vr;
        ctx.save(); ctx.translate(b.x, b.y); ctx.rotate(b.rot);
        ctx.fillStyle = b.col; ctx.fillRect(-b.w / 2, -b.h / 2, b.w, b.h); ctx.restore();
      });
      if (++frame < 150) requestAnimationFrame(tick); else ctx.clearRect(0, 0, c.width, c.height);
    };
    tick();
  }

  function addXp(n) { local.xp += n; saveLocal(); }
  const isPremium = () => state.profile?.tier === 'premium';
  const displayName = () => state.profile?.display_name || API.getSession()?.user?.user_metadata?.name || 'ඉගෙනුම්කරු';
  const totalXp = () => Math.max(local.xp, state.profile?.xp || 0);
  const completedCount = () => Object.keys(local.completed).length;
  const completionPct = () => Math.min(100, Math.round((completedCount() / 8) * 100));

  const navItems = [
    { id: 'home', label: 'Home', si: 'මුල් පිටුව', ico: '⌂' },
    { id: 'learn', label: 'Learn', si: 'ඉගෙන ගන්න', ico: '▤' },
    { id: 'tutor', label: 'AI Tutor', si: 'AI ගුරු', ico: '✦' },
    { id: 'practice', label: 'Practice', si: 'පුහුණුව', ico: '◎' },
    { id: 'profile', label: 'Profile', si: 'පැතිකඩ', ico: '☺' },
  ];

  function go(screen) {
    state.screen = screen;
    window.scrollTo({ top: 0, behavior: 'smooth' });
    render();
  }

  /* ---------- Remote hydration (graceful offline fallback) ---------- */
  async function hydrate() {
    if (!API.isSignedIn()) return;
    try {
      const p = await API.getProfile();
      if (p) state.profile = p;
    } catch { /* offline */ }
    try {
      state.remoteProgress = await API.getProgress();
    } catch { /* offline */ }
    try {
      // Live vocabulary from the first seeded lesson (safe columns only).
      const lessons = await API.getLessons('11111111-1111-4111-8111-111111111102');
      if (lessons?.length) {
        const v = await API.getVocabulary(lessons[0].id);
        if (v?.length) state.liveVocab = v;
      }
    } catch { /* offline */ }
    render();
  }

  /* ---------- Shell ---------- */
  function shell(inner) {
    const name = displayName();
    const side = navItems.map((n) => `
      <button class="nav-item ${state.screen === n.id || (state.screen === 'profile' && n.id === 'profile') ? 'active' : ''}" data-action="go" data-screen="${n.id}">
        <span class="ico">${n.ico}</span><span>${n.label}</span>
        ${n.id === 'tutor' ? '<span class="badge">AI</span>' : ''}
      </button>`).join('');
    const bottom = navItems.map((n) => `
      <button class="${state.screen === n.id ? 'active' : ''}" data-action="go" data-screen="${n.id}">
        <span class="ico">${n.ico}</span><span>${n.label}</span>
      </button>`).join('');
    return `
      <div class="shell">
        <aside class="sidebar">
          <div class="brand">
            <div class="brand-mark">अ</div>
            <div><div class="brand-name">BHASHA</div><div class="brand-sub">Learn Hindi. Speak Confidently.</div></div>
          </div>
          ${side}
          <div class="sidebar-foot">
            <h4>✨ BHASHA Premium</h4>
            <p>සීමා රහිත AI ගුරුවරයා සහ සියලුම මට්ටම් 8 අගුළු ඇරන්න.</p>
            <button data-action="go" data-screen="subscription">Premium බලන්න →</button>
          </div>
        </aside>
        <main class="main">
          <div class="topbar">
            <div>
              <h1 class="hello">${['alphabet', 'vocabulary', 'grammar', 'lesson', 'quiz'].includes(state.screen) ? 'ඉගෙන ගමු' : navItems.find((n) => n.id === state.screen)?.si || 'BHASHA'}</h1>
              <p class="sub">${API.isSignedIn() ? `ආයුබෝවන්, ${h(name)} 👋` : 'සිංහලෙන් හින්දි ඉගෙන ගන්න · දැන් නොමිලේ ගවේෂණය කරන්න'}</p>
            </div>
            <div class="topbar-right">
              <span class="pill xp"><span class="ico">⚡</span><span class="en">${totalXp()} XP</span></span>
              <span class="pill streak"><span class="ico">🔥</span><span class="en">${local.streak}</span> දින</span>
              ${API.isSignedIn()
                ? `<button class="avatar" data-action="go" data-screen="profile" title="${h(name)}">${h(name.trim().charAt(0).toUpperCase())}</button>`
                : `<button class="btn btn-primary btn-sm" data-action="open-auth">පිවිසෙන්න</button>`}
            </div>
          </div>
          ${inner}
        </main>
      </div>
      <nav class="bottom-nav">${bottom}</nav>
      ${overlays()}
    `;
  }

  /* ---------- Overlays (onboarding / auth) ---------- */
  const onboardSlides = [
    { sym: 'नमस्ते', title: 'සිංහලෙන් හින්දි ඉගෙන ගන්න', body: 'ඔබට හුරු සිංහල පැහැදිලි කිරීම් සමඟ හින්දි අකුරු, වචන සහ වාක්‍ය පියවරෙන් පියවර ඉගෙන ගන්න.' },
    { sym: 'अ का', title: 'අකුරු සිට සංවාද දක්වා', body: 'ස්වර, ව්‍යංජන, ව්‍යාකරණ සහ එදිනෙදා කතාබහ ඇතුළු මට්ටම් 8ක් හරහා ඉදිරියට යන්න.' },
    { sym: 'बोलिए', title: 'AI ගුරුවරයා සමඟ පුහුණු වන්න', body: 'සිංහලෙන් ප්‍රශ්න අහන්න, හින්දිවලින් පිළිතුරු දෙන්න. ඔබේ වැරදි නිවැරදි කරගන්න.' },
  ];

  function overlays() {
    if (!local.onboarded) {
      const s = onboardSlides[state.onboarding];
      return `<div class="overlay"><div class="onboard">
        <div class="sym hi">${s.sym}</div>
        <h2>${s.title}</h2><p>${s.body}</p>
        <div class="dots-nav">${onboardSlides.map((_, i) => `<i class="${i === state.onboarding ? 'on' : ''}"></i>`).join('')}</div>
        <div class="row" style="justify-content:center;gap:10px">
          ${state.onboarding > 0 ? `<button class="btn btn-ghost" data-action="onboard-prev">ආපසු</button>` : ''}
          <button class="btn btn-primary" style="min-width:150px" data-action="onboard-next">${state.onboarding === 2 ? 'පටන් ගමු ✦' : 'ඊළඟට →'}</button>
        </div>
        <button class="link" style="margin-top:18px" data-action="onboard-skip">මඟහරින්න</button>
      </div></div>`;
    }
    if (state.authOpen) {
      const mode = state.authMode;
      return `<div class="overlay" data-action="close-auth-bg"><div class="modal" data-stop="1">
        <button class="close" data-action="close-auth" aria-label="වසන්න">×</button>
        <div class="brand-mark">अ</div>
        <h2>${mode === 'register' ? 'ගිණුමක් සාදන්න' : mode === 'forgot' ? 'මුරපදය නැවත සකසන්න' : 'ආයෙත් සාදරයෙන් පිළිගන්නවා'}</h2>
        <p class="sub">${mode === 'register' ? 'ඔබේ ප්‍රගතිය සුරකින්න සහ AI ගුරුවරයා සමඟ කතා කරන්න' : 'ඔබේ ඉගෙනුම් ගමන දිගටම කරගෙන යන්න'}</p>
        ${state.authError ? `<div class="alert err">${h(state.authError)}</div>` : ''}
        ${state.authInfo ? `<div class="alert ok">${h(state.authInfo)}</div>` : ''}
        <form id="auth-form">
          ${mode === 'register' ? `<input class="field" name="name" placeholder="ඔබේ නම" required minlength="2" autocomplete="name" />` : ''}
          <input class="field" name="email" type="email" placeholder="ඊමේල් ලිපිනය" required autocomplete="email" />
          ${mode !== 'forgot' ? `<input class="field" name="password" type="password" placeholder="මුරපදය (අවම අකුරු 6)" required minlength="6" autocomplete="${mode === 'register' ? 'new-password' : 'current-password'}" />` : ''}
          <button class="btn btn-primary btn-block" type="submit" ${state.authBusy ? 'disabled' : ''}>
            ${state.authBusy ? '<span class="loading"></span> සැකසෙමින්…' : mode === 'register' ? 'ගිණුම සාදන්න' : mode === 'forgot' ? 'ඊමේලය යවන්න' : 'පිවිසෙන්න'}
          </button>
        </form>
        ${mode === 'login' ? `<div class="switch"><b data-action="auth-mode" data-mode="forgot">මුරපදය අමතකද?</b></div>` : ''}
        <div class="switch">
          ${mode === 'register' ? 'දැනටමත් ගිණුමක් තිබේද? <b data-action="auth-mode" data-mode="login">පිවිසෙන්න</b>' : 'ගිණුමක් නැද්ද? <b data-action="auth-mode" data-mode="register">නොමිලේ සාදන්න</b>'}
        </div>
        <div style="margin-top:18px;padding-top:14px;border-top:1px solid var(--line);font-size:11px;color:var(--faint);text-align:center">
          🔒 ඔබේ දත්ත ආරක්ෂිතයි · මුරපදය හෝ යතුරු බ්‍රව්සරයේ නොගබඩා වේ
        </div>
      </div></div>`;
    }
    return '';
  }

  /* ---------- HOME ---------- */
  function home() {
    const vocab = state.liveVocab.length ? state.liveVocab.map((v) => ({
      hi: v.word_hi, pron: v.pronunciation, si: v.meaning_si, en: v.meaning_en, exHi: v.example_hi, exSi: v.example_si,
    })) : D.vocabulary;
    const featured = vocab[0];
    return `
      <section class="hero">
        <div class="hero-inner">
          <div>
            <span class="hero-kicker">✦ සිංහලෙන් හින්දි · LEARN HINDI</span>
            <h1>ආයුබෝවන්, ${h(displayName())} 👋<span class="hero-hi">नमस्ते</span></h1>
            <p>අදත් පියවරක් ඉදිරියට තියමු. සිංහල පැහැදිලි කිරීම් සමඟ හින්දි කතා කරන්න ඉගෙන ගන්න.</p>
            <div class="hero-actions">
              <button class="btn btn-primary" data-action="go" data-screen="lesson">පාඩම පටන් ගමු →</button>
              <button class="btn btn-ghost" data-action="go" data-screen="tutor">✦ AI ගුරුවරයා</button>
            </div>
          </div>
          <div class="ring-wrap">
            <div class="ring" style="--p:${completionPct()}%"><div class="ring-in"><b class="en">${completionPct()}%</b><span>සම්පූර්ණයි</span></div></div>
          </div>
        </div>
      </section>

      <div class="stats">
        <div class="stat"><div class="stat-ico t-gold">⚡</div><div><b class="en">${totalXp()}</b><span>සම්පූර්ණ XP</span></div></div>
        <div class="stat"><div class="stat-ico t-coral">🔥</div><div><b class="en">${local.streak}</b><span>දින Streak</span></div></div>
        <div class="stat"><div class="stat-ico t-teal">✓</div><div><b class="en">${completedCount()}</b><span>සම්පූර්ණ පාඩම්</span></div></div>
      </div>

      <div class="sec-head"><div><h2>අද යෝජිත පාඩම</h2><p>Lesson 01 · Greetings · ආචාර කිරීම</p></div><button class="link" data-action="go" data-screen="lesson">පාඩමට →</button></div>
      <div class="card click" data-action="go" data-screen="lesson" style="padding:20px 22px;display:flex;align-items:center;gap:18px">
        <div class="t-teal" style="width:68px;height:68px;border-radius:18px;display:grid;place-items:center;font-family:var(--hi);font-size:26px;font-weight:700;flex:none">${h(featured.hi)}</div>
        <div style="flex:1">
          <div style="font-size:17px;font-weight:700">ආචාර කිරීම සහ හැඳින්වීම</div>
          <div class="muted" style="font-size:12.5px">${h(featured.pron)} · ${h(featured.si)}</div>
          <div style="margin-top:7px"><span class="tag done">පියවර 4ක්</span> <span class="tag">සිංහල පැහැදිලි කිරීම්</span></div>
        </div>
        <button class="sound" data-action="speak" data-text="${h(featured.hi)}" title="අහන්න">🔊</button>
      </div>

      <div class="sec-head"><div><h2>ඉගෙනුම් මොඩියුල් 6</h2><p>අකුරු සිට AI සංවාද දක්වා</p></div></div>
      <div class="grid grid-3">${D.modules.map((m) => `
        <button class="card click module" data-action="module" data-id="${m.id}">
          <div class="module-ico t-${m.color}">${m.icon}</div>
          <div><h3>${m.titleSi}</h3><p>${m.sub}</p></div>
        </button>`).join('')}</div>

      <div class="sec-head"><div><h2>ඉගෙනුම් මට්ටම් 8</h2><p>Level 01 → Level 08 · Fluent Speaking</p></div><button class="link" data-action="go" data-screen="learn">සියල්ල →</button></div>
      <div class="grid grid-2">${D.levels.slice(0, 4).map(levelCard).join('')}</div>
    `;
  }

  function levelCard(l) {
    const done = !!local.completed[l.id];
    const locked = l.premium && !isPremium();
    return `<button class="card click level" data-action="level" data-id="${l.id}">
      <div class="level-num t-${l.accent}">${l.n}</div>
      <div style="min-width:0">
        <h3>${l.titleSi}</h3><p>${l.descSi}</p>
        <div class="tags">
          <span class="tag en">${l.titleEn}</span>
          ${done ? '<span class="tag done">✓ සම්පූර්ණයි</span>' : ''}
          ${locked ? '<span class="tag premium">★ PREMIUM</span>' : '<span class="tag">නොමිලේ</span>'}
        </div>
      </div>
      <span class="arrow">${locked ? '🔒' : '→'}</span>
    </button>`;
  }

  /* ---------- LEARN ---------- */
  function learn() {
    return `
      <div class="card" style="padding:22px 24px;display:flex;align-items:center;justify-content:space-between;gap:16px;flex-wrap:wrap;background:linear-gradient(120deg,#fff,var(--teal-soft))">
        <div>
          <div style="font-size:18px;font-weight:700;color:var(--navy)">ඔබේ ඉගෙනුම් මාර්ගය</div>
          <div class="muted" style="font-size:13px">මුල සිට සුචිනිපුණ හින්දි කථනය දක්වා පියවර 8ක් · සෑම පාඩමකම සිංහල පැහැදිලි කිරීම්</div>
        </div>
        <div class="en" style="font-family:var(--en);font-size:12px;font-weight:600;color:var(--teal-dark);background:#fff;padding:8px 14px;border-radius:50px;border:1px solid #C6ECE7">${completedCount()} / 8 සම්පූර්ණයි</div>
      </div>
      <div class="sec-head"><div><h2>මොඩියුල්</h2><p>ඕනෑම මොඩියුලයකින් පටන් ගන්න</p></div></div>
      <div class="grid grid-3">${D.modules.map((m) => `
        <button class="card click module" data-action="module" data-id="${m.id}">
          <div class="module-ico t-${m.color}">${m.icon}</div>
          <div><h3>${m.titleSi}</h3><p>${m.sub}</p></div>
        </button>`).join('')}</div>
      <div class="sec-head"><div><h2>මට්ටම් 8</h2><p>Alphabet → Fluent Speaking</p></div></div>
      <div class="grid grid-2">${D.levels.map(levelCard).join('')}</div>
    `;
  }

  /* ---------- ALPHABET ---------- */
  function alphabet() {
    const list = state.alphaTab === 0 ? D.vowels : D.consonants;
    const sel = state.alphaSelected;
    return `
      <div class="tabs">
        <button class="${state.alphaTab === 0 ? 'active' : ''}" data-action="alpha-tab" data-tab="0">ස්වර (13) · स्वर</button>
        <button class="${state.alphaTab === 1 ? 'active' : ''}" data-action="alpha-tab" data-tab="1">ව්‍යංජන (22) · व्यंजन</button>
      </div>
      <div class="alpha-grid">${list.map(([glyph, rom, si]) => `
        <button class="card click alpha" data-action="alpha-pick" data-glyph="${glyph}" data-rom="${rom}" data-si="${si}">
          <span class="glyph">${glyph}</span><span class="rom">${rom}</span><span class="sin">සිංහල: ${si}</span>
        </button>`).join('')}</div>
      <div class="alpha-detail">
        <div class="big hi">${sel[0]}</div>
        <div style="flex:1">
          <div style="font-size:19px;font-weight:700">${sel[0]} <span class="muted" style="font-size:14px">· ${sel[1]}</span></div>
          <div style="margin-top:4px">සිංහල සමානය: <b>${sel[2]}</b> · ${state.alphaTab === 0 ? 'ස්වර අකුරක්' : 'ව්‍යංජන අකුරක්'}</div>
          <div class="muted" style="font-size:12px;margin-top:4px">අකුර ඔබා උච්චාරණය අහන්න</div>
        </div>
        <button class="btn btn-primary" data-action="speak" data-text="${sel[0]}">🔊 අහන්න</button>
      </div>
    `;
  }

  /* ---------- VOCABULARY ---------- */
  function vocabulary() {
    const base = state.liveVocab.length ? state.liveVocab.map((v) => ({
      hi: v.word_hi, pron: v.pronunciation, si: v.meaning_si, en: v.meaning_en, exHi: v.example_hi, exSi: v.example_si,
    })) : D.vocabulary;
    const q = state.vocabQuery.trim().toLowerCase();
    const list = base.filter((v) => !q || [v.hi, v.si, v.en, v.pron].some((x) => (x || '').toLowerCase().includes(q)));
    return `
      <div class="sec-head" style="margin-top:0"><div><h2>හින්දි → සිංහල වචන මාලාව</h2><p>හින්දි වචනය · උච්චාරණය · සිංහල තේරුම · උදාහරණ</p></div>
        <button class="btn btn-ghost btn-sm" data-action="vocab-mode">${state.vocabCards ? '📋 ලැයිස්තුව' : '🃏 ෆ්ලෑෂ් කාඩ්'}</button>
      </div>
      <input class="search" id="vocab-search" placeholder="🔍 හින්දි හෝ සිංහල වචනයක් සොයන්න…" value="${h(state.vocabQuery)}" />
      ${state.vocabCards ? (list[0] ? flashcard(state.vocabOverride && list.includes(state.vocabOverride) ? state.vocabOverride : list[0]) : '<div class="empty">වචන හමු නොවීය</div>') : `
        <div class="grid grid-2">${list.map((v) => `
          <div class="card word">
            <div class="word-main">
              <div class="hindi">${h(v.hi)}</div>
              <div class="pron">${h(v.pron || '')}</div>
              <div class="si">${h(v.si)}</div>
              <div class="en">${h(v.en || '')}</div>
              ${v.exHi ? `<div class="ex"><span class="hi-ex">${h(v.exHi)}</span><br>${h(v.exSi || '')}</div>` : ''}
            </div>
            <button class="sound" data-action="speak" data-text="${h(v.hi)}" title="උච්චාරණය අහන්න">🔊</button>
          </div>`).join('') || '<div class="empty">වචන හමු නොවීය</div>'}</div>`}
    `;
  }

  function flashcard(v) {
    const show = state.vocabFlip === 'si';
    return `<div class="card lesson" style="max-width:560px">
      <div class="kicker">ෆ්ලෑෂ් කාඩ් · ${h(v.en || '')}</div>
      ${show
        ? `<div class="big-si" style="font-size:36px;margin:28px 0">${h(v.si)}</div><div class="pron">${h(v.pron || '')}</div><div class="muted">${h(v.exSi || '')}</div>`
        : `<div class="big-hi">${h(v.hi)}</div><div class="big-pron">${h(v.pron || '')}</div><div class="muted">තේරුම බලන්න ඔබන්න</div>`}
      <div class="row" style="justify-content:center;margin-top:24px;gap:10px">
        <button class="btn btn-ghost" data-action="speak" data-text="${h(v.hi)}">🔊 අහන්න</button>
        <button class="btn btn-primary" data-action="vocab-flip">${show ? 'හින්දි පෙන්වන්න' : 'තේරුම පෙන්වන්න'}</button>
        <button class="btn btn-ghost" data-action="vocab-next">ඊළඟ වචනය →</button>
      </div>
    </div>`;
  }

  /* ---------- GRAMMAR ---------- */
  function grammar() {
    return `<div class="sec-head" style="margin-top:0"><div><h2>මූලික හින්දි ව්‍යාකරණ</h2><p>සිංහල පැහැදිලි කිරීම් සහ Devanagari උදාහරණ</p></div></div>
      <div class="grid grid-2">${D.grammar.map((g) => `
        <div class="card" style="padding:22px">
          <div class="hi" style="font-size:22px;font-weight:700;color:var(--teal-dark)">${g.hi}</div>
          <div style="font-size:17px;font-weight:700;margin:2px 0 8px">${g.si}</div>
          <p class="muted" style="font-size:13.5px;margin:0 0 14px">${g.body}</p>
          <div style="padding:12px 14px;border-radius:12px;background:var(--surface-2);border:1px solid var(--line)">
            <div class="hi" style="font-size:17px;font-weight:700">${g.exHi}</div>
            <div class="muted" style="font-size:12px;margin-top:2px">${g.exSi}</div>
          </div>
        </div>`).join('')}</div>`;
  }

  /* ---------- LESSON PLAYER ---------- */
  function lesson() {
    const s = D.lessonSteps[state.lessonStep];
    const pct = Math.round(((state.lessonStep + 1) / D.lessonSteps.length) * 100);
    return `<div class="card lesson">
      <div class="progress-bar" style="margin-bottom:26px"><i style="width:${pct}%"></i></div>
      <div class="kicker">${s.kicker}</div>
      <div class="big-hi">${s.hi}</div>
      <div class="big-pron">${s.pron}</div>
      <div class="big-si">${s.si}</div>
      <div class="note">${s.note}</div>
      <div class="dots">${D.lessonSteps.map((_, i) => `<span class="${i === state.lessonStep ? 'on' : ''}"></span>`).join('')}</div>
      <div class="row" style="justify-content:center;gap:10px;flex-wrap:wrap">
        <button class="btn btn-ghost" data-action="speak" data-text="${h(s.hi)}">🔊 උච්චාරණය අහන්න</button>
        ${state.lessonStep > 0 ? `<button class="btn btn-ghost" data-action="lesson-prev">← ආපසු</button>` : ''}
        <button class="btn btn-primary" data-action="lesson-next">${state.lessonStep === D.lessonSteps.length - 1 ? 'පාඩම සම්පූර්ණ කරන්න ✓' : 'ඊළඟ පියවර →'}</button>
      </div>
    </div>`;
  }

  /* ---------- QUIZ ---------- */
  function quiz() {
    if (state.quizGrade) {
      const g = state.quizGrade;
      return `<div class="card result">
        <div class="result-score en">${g.score}%</div>
        <h2 style="margin:12px 0 6px">${g.passed ? 'ප්‍රශ්නපත්‍රය සමත් වුණා! 🎉' : 'තව ටිකක් පුහුණු වෙමු'}</h2>
        <p class="muted">නිවැරදි පිළිතුරු ${g.correct} / ${g.total} · ${g.server ? 'සේවාදායකය මගින් පරීක්ෂා කළා' : 'පුහුණු මාදිලිය'}</p>
        <div class="row" style="justify-content:center;margin-top:22px;gap:10px">
          <button class="btn btn-primary" data-action="go" data-screen="lesson">ඉගෙන ගැනීම දිගටම →</button>
          <button class="btn btn-ghost" data-action="quiz-restart">නැවත උත්සාහ කරන්න</button>
        </div>
      </div>`;
    }
    const live = state.liveQuiz?.questions?.length ? state.liveQuiz.questions.map((q) => ({
      id: q.id, questionSi: q.question_si, questionHi: q.question_hi, options: q.options,
    })) : D.quizQuestions;
    const q = live[state.quizIndex];
    const letters = ['අ', 'ආ', 'ඇ', 'ඈ'];
    return `<div class="quiz">
      <div class="row between" style="margin-bottom:8px">
        <span class="en" style="font-size:12px;font-weight:600;color:var(--teal-dark)">ප්‍රශ්නය ${state.quizIndex + 1} / ${live.length}</span>
        <span class="tag">✦ සමත් වීමෙන් +10 XP</span>
      </div>
      <div class="progress-bar" style="margin-bottom:24px"><i style="width:${Math.round(((state.quizIndex + 1) / live.length) * 100)}%"></i></div>
      <div class="card" style="padding:26px">
        <h2 style="margin:0 0 4px;font-size:21px;color:var(--navy)">${h(q.questionSi)}</h2>
        ${q.questionHi && q.questionHi !== '?' ? `<div class="hi" style="font-size:24px;color:var(--teal-dark);margin-bottom:18px">${h(q.questionHi)}</div>` : '<div style="height:14px"></div>'}
        ${q.options.map((opt, i) => `
          <button class="q-opt ${state.quizAnswers[q.id] === opt ? 'sel' : ''}" data-action="quiz-pick" data-qid="${h(q.id)}" data-opt="${h(opt)}">
            <span class="letter en">${String.fromCharCode(65 + i)}</span><span>${h(opt)}</span>
          </button>`).join('')}
        <div class="row between" style="margin-top:18px">
          <button class="btn btn-ghost btn-sm" data-action="quiz-restart">නැවත පටන් ගන්න</button>
          <button class="btn btn-primary" data-action="quiz-next" ${!state.quizAnswers[q.id] || state.quizSubmitting ? 'disabled' : ''}>
            ${state.quizSubmitting ? '<span class="loading"></span> පරීක්ෂා වෙමින්…' : state.quizIndex === live.length - 1 ? 'පිළිතුරු යවන්න →' : 'ඊළඟ ප්‍රශ්නය →'}
          </button>
        </div>
      </div>
    </div>`;
  }

  /* ---------- AI TUTOR ---------- */
  function tutorIntro() {
    return `<div class="bubble ai">
      <span class="ai-hi">नमस्ते! මම ඔබේ හින්දි ගුරුවරයා</span>
      <span class="ai-si">සිංහලෙන් ප්‍රශ්නයක් අහන්න</span>
      මම හින්දි වාක්‍යයක්, එහි සිංහල තේරුම සහ උච්චාරණ මාර්ගෝපදේශය ලබා දෙන්නම්. ඔබ හින්දිවලින් පිළිතුරු දුන්නොත් වැරදි නිවැරදි කරලා දෙන්නම්.
      <span class="ai-tip">✦ සෑම පිළිතුරකම හින්දි + සිංහල + උච්චාරණය එකට දැක්වේ</span>
    </div>`;
  }

  function tutor() {
    const msgs = state.tutorMessages.length ? state.tutorMessages.map((m) => `
      <div class="bubble ${m.role === 'user' ? 'user' : 'ai'}">
        ${m.role !== 'user' && m.hi ? `<span class="ai-hi">${h(m.hi)}</span>` : ''}
        ${m.role !== 'user' && m.si ? `<span class="ai-si">${h(m.si)}</span>` : ''}
        ${m.role !== 'user' && m.pron ? `<span class="ai-pron">උච්චාරණය: ${h(m.pron)}</span>` : ''}
        <span>${h(m.content)}</span>
        ${m.tip ? `<span class="ai-tip">${h(m.tip)}</span>` : ''}
      </div>`).join('') : tutorIntro();
    return `<div class="card tutor">
      <div class="tutor-head">
        <div class="brand-mark">अ</div>
        <div style="flex:1"><div style="font-weight:700;color:var(--navy)">AI හින්දි ගුරුවරයා</div>
        <div class="muted" style="font-size:11.5px"><span class="status"></span> සිංහලෙන් ඉගැන්වීම · සේවාදායක AI</div></div>
        ${!API.isSignedIn() ? `<button class="btn btn-ghost btn-sm" data-action="open-auth">පිවිසෙන්න</button>` : '<span class="tag done">සම්බන්ධයි</span>'}
      </div>
      <div class="chips">
        ${['නමස්තේ කියන්නේ මොකක්ද?', 'මට හඳුන්වා දෙන්න කියන්නේ කොහොමද?', 'පානී කියන වචනේ තේරුම?'].map((c) => `<button class="chip" data-action="tutor-chip" data-text="${h(c)}">${c}</button>`).join('')}
      </div>
      <div class="chat-log" id="chat-log">${msgs}${state.tutorBusy ? '<div class="bubble ai"><span class="typing"><i></i><i></i><i></i></span></div>' : ''}</div>
      <form class="chat-input" id="tutor-form">
        <input id="tutor-input" placeholder="සිංහලෙන් හෝ හින්දිවලින් ලියන්න…" autocomplete="off" ${state.tutorBusy ? 'disabled' : ''} />
        <button class="send-btn" type="submit" ${state.tutorBusy ? 'disabled' : ''}>➤</button>
      </form>
    </div>`;
  }

  /* ---------- SPEAKING PRACTICE ---------- */
  function practice() {
    const v = D.vocabulary[state.speakIndex % D.vocabulary.length];
    return `<div class="card mic-stage">
      <div class="kicker" style="color:var(--teal-dark);font-family:var(--en);font-size:11px;letter-spacing:.14em">SPEAKING PRACTICE · ${state.speakIndex + 1} / ${D.vocabulary.length}</div>
      <div class="hi" style="font-size:44px;font-weight:700;color:var(--navy);margin:16px 0 2px">${h(v.hi)}</div>
      <div style="color:var(--teal-dark);font-weight:700">${h(v.pron)}</div>
      <div style="font-size:20px;font-weight:700;margin-top:6px">${h(v.si)}</div>
      <div class="muted" style="font-size:12.5px;margin-top:4px">${h(v.exHi)} · ${h(v.exSi)}</div>
      <div>
        <button class="btn btn-ghost btn-sm" data-action="speak" data-text="${h(v.hi)}">🔊 මුලින් අහන්න</button>
      </div>
      <button class="mic-btn ${state.listening ? 'recording' : ''}" data-action="mic">${state.listening ? '⏹' : '🎙'}</button>
      <div style="font-size:13px;font-weight:600;margin-bottom:14px">${state.listening ? 'ඇහෙමින්… දැන් හින්දිවලින් කියන්න' : 'මයික්‍රෆෝනය ඔබා හින්දිවලින් කියන්න'}</div>
      <div class="transcript">${state.transcript ? `ඔබ කීවේ: <b>${h(state.transcript)}</b>` : 'ඔබේ කථනය මෙතැන පෙන්වේ'}</div>
      <div class="row" style="justify-content:center;margin-top:20px;gap:10px">
        <button class="btn btn-ghost" data-action="speak-prev">← පෙර වාක්‍යය</button>
        <button class="btn btn-primary" data-action="speak-next">ඊළඟ වාක්‍යය →</button>
      </div>
    </div>`;
  }

  /* ---------- PROGRESS ---------- */
  function progress() {
    const metrics = { lessons: completedCount(), letters: local.letters, quizzes: local.quizzes, chats: local.chats, streak: local.streak, xp: totalXp() };
    return `<div class="sec-head" style="margin-top:0"><div><h2>ප්‍රගතිය සහ ජයග්‍රහණ</h2><p>ඔබේ ඉගෙනුම් ගමනේ සන්ධිස්ථාන</p></div></div>
      <div class="stats" style="margin-top:0">
        <div class="stat"><div class="stat-ico t-gold">⚡</div><div><b class="en">${metrics.xp}</b><span>සම්පූර්ණ XP</span></div></div>
        <div class="stat"><div class="stat-ico t-teal">✓</div><div><b class="en">${metrics.lessons}</b><span>පාඩම්</span></div></div>
        <div class="stat"><div class="stat-ico t-coral">🔥</div><div><b class="en">${metrics.streak}</b><span>දින Streak</span></div></div>
      </div>
      <div class="card" style="padding:22px;margin-top:16px">
        <div class="row between"><b>සමස්ත මට්ටම් ප්‍රගතිය</b><span class="en" style="font-weight:700;color:var(--teal-dark)">${completionPct()}%</span></div>
        <div class="progress-bar" style="margin-top:12px"><i style="width:${completionPct()}%"></i></div>
      </div>
      <div class="sec-head"><div><h2>ජයග්‍රහණ</h2><p>ඉගෙන ගෙන බැජ් එකතු කරන්න</p></div></div>
      <div class="grid grid-3">${D.achievements.map((a) => {
        const ok = metrics[a.metric] >= a.need;
        return `<div class="card ach ${ok ? 'unlocked' : ''}"><span class="ico">${a.icon}</span><h4>${a.title}</h4><p>${a.desc}</p></div>`;
      }).join('')}</div>`;
  }

  /* ---------- SUBSCRIPTION ---------- */
  function subscription() {
    return `<div class="sec-head" style="margin-top:0"><div><h2>BHASHA Premium</h2><p>සීමා රහිතව හින්දි ඉගෙන ගන්න</p></div></div>
      <div class="grid grid-2">
        <div class="card plan">
          <h3>Free</h3><div class="muted" style="font-size:12.5px">නොමිලේ ආරම්භ කරන්න</div>
          <div class="price en">Rs. 0</div>
          <ul>
            <li>හින්දි අකුරු සහ මූලික වචන</li>
            <li>මට්ටම් 01–04 සහ ප්‍රශ්නපත්‍ර</li>
            <li>AI ගුරුවරයා දිනපතා සීමිත භාවිතය</li>
            <li>මූලික ප්‍රගති වාර්තා</li>
          </ul>
          <button class="btn btn-ghost btn-block" data-action="go" data-screen="home">දැනට මේක භාවිතා කරන්න</button>
        </div>
        <div class="card plan featured">
          <span class="badge">★ වඩාත් ජනප්‍රියයි</span>
          <h3>Premium</h3><div class="muted" style="font-size:12.5px">සම්පූර්ණ ඉගෙනුම් අත්දැකීම</div>
          <div class="price en">Rs. 1,490 <span style="font-size:13px;color:var(--muted)">/ මාසය</span></div>
          <ul>
            <li>සියලුම මට්ටම් 8 සහ උසස් පාඨමාලා</li>
            <li>සීමා රහිත AI හින්දි ගුරුවරයා</li>
            <li>දීර්ඝ කථන පුහුණුව සහ ප්‍රතිචාර</li>
            <li>පූර්ණ ප්‍රගති විශ්ලේෂණය සහ නොබැඳි පාඩම්</li>
          </ul>
          <button class="btn btn-primary btn-block" data-action="open-auth">${API.isSignedIn() ? 'Premium සඳහා ලියාපදිංචි වන්න' : 'ගිණුමක් සාදන්න'}</button>
        </div>
      </div>
      <div class="card" style="padding:18px 20px;margin-top:16px;font-size:12.5px;color:var(--muted)">
        🔒 <b>ආරක්ෂාව:</b> Free/Premium අවසරය තීරණය කරන්නේ Supabase සේවාදායකය මගිනි. යෙදුමේ අගය වෙනස් කිරීමෙන් හෝ බ්‍රව්සරයේ දත්ත සංස්කරණය කිරීමෙන් Premium ප්‍රවේශය ලබාගත නොහැක.
      </div>`;
  }

  /* ---------- PROFILE ---------- */
  function profile() {
    const name = displayName();
    return `<div class="grid grid-2">
      <div class="card" style="padding:26px;background:linear-gradient(135deg,var(--navy),var(--navy-2));color:#fff;border:0">
        <div class="avatar" style="width:62px;height:62px;font-size:26px;border:2px solid rgba(255,255,255,.28)">${h(name.charAt(0).toUpperCase())}</div>
        <h2 style="margin:14px 0 2px;font-size:21px">${h(name)}</h2>
        <div style="font-family:var(--en);font-size:12px;color:#A9C4D4">${h(API.getSession()?.user?.email || 'අමුත්තා මාදිලිය')}</div>
        <div style="margin-top:14px"><span class="tag ${isPremium() ? 'premium' : ''}" style="${isPremium() ? '' : 'background:rgba(255,255,255,.14);color:#fff'}">${isPremium() ? '★ PREMIUM' : 'FREE මට්ටම'}</span></div>
        <div class="row" style="gap:14px;margin-top:20px;color:#fff">
          <div><b class="en" style="font-size:22px;display:block">${totalXp()}</b><span style="font-size:11px;color:#A9C4D4">XP</span></div>
          <div><b class="en" style="font-size:22px;display:block">${local.streak}</b><span style="font-size:11px;color:#A9C4D4">දින Streak</span></div>
          <div><b class="en" style="font-size:22px;display:block">${completedCount()}</b><span style="font-size:11px;color:#A9C4D4">පාඩම්</span></div>
        </div>
      </div>
      <div style="display:flex;flex-direction:column;gap:12px">
        <button class="card click" style="padding:18px 20px;text-align:left;display:flex;align-items:center;gap:14px" data-action="go" data-screen="progress"><span style="font-size:20px">🏆</span><div><b>ප්‍රගතිය සහ ජයග්‍රහණ</b><div class="muted" style="font-size:12px">සංඛ්‍යා සහ බැජ් බලන්න</div></div><span style="margin-left:auto">→</span></button>
        <button class="card click" style="padding:18px 20px;text-align:left;display:flex;align-items:center;gap:14px" data-action="go" data-screen="subscription"><span style="font-size:20px">✦</span><div><b>BHASHA Premium</b><div class="muted" style="font-size:12px">සීමා රහිත AI සහ මට්ටම් 8</div></div><span style="margin-left:auto">→</span></button>
        <button class="card click" style="padding:18px 20px;text-align:left;display:flex;align-items:center;gap:14px" data-action="go" data-screen="settings"><span style="font-size:20px">⚙</span><div><b>සැකසුම්</b><div class="muted" style="font-size:12px">නම, භාෂාව සහ ගිණුම</div></div><span style="margin-left:auto">→</span></button>
        ${API.isSignedIn()
          ? `<button class="btn btn-ghost btn-block" data-action="signout">පිටවන්න</button>`
          : `<button class="btn btn-primary btn-block" data-action="open-auth">පිවිසෙන්න / ලියාපදිංචි වන්න</button>`}
      </div>
    </div>
    <div style="text-align:center;margin-top:32px;color:var(--faint);font-size:12px">BHASHA · Learn Hindi. Speak Confidently. · සිංහලෙන් හින්දි ඉගෙන ගන්න</div>`;
  }

  /* ---------- SETTINGS ---------- */
  function settings() {
    return `<div style="max-width:560px">
      <div class="sec-head" style="margin-top:0"><div><h2>සැකසුම්</h2><p>ඔබේ ගිණුම සහ යෙදුම් මනාප</p></div></div>
      ${state.settingsMsg ? `<div class="alert ok">${h(state.settingsMsg)}</div>` : ''}
      <div class="card" style="padding:22px;margin-bottom:14px">
        <b>පෙන්වන නම</b>
        <form id="name-form" class="row" style="margin-top:10px;gap:10px">
          <input class="field" style="margin:0;flex:1" id="display-name" value="${h(displayName())}" minlength="2" maxlength="60" required />
          <button class="btn btn-primary btn-sm" type="submit">සුරකින්න</button>
        </form>
      </div>
      <div class="card" style="padding:22px;margin-bottom:14px">
        <b>ඉගැන්වීම් භාෂාව</b>
        <div class="row" style="margin-top:10px;gap:10px">
          <button class="btn ${local.lang === 'si' ? 'btn-primary' : 'btn-ghost'} btn-sm" data-action="set-lang" data-lang="si">සිංහල</button>
          <button class="btn ${local.lang === 'en' ? 'btn-primary' : 'btn-ghost'} btn-sm" data-action="set-lang" data-lang="en">English</button>
        </div>
      </div>
      <div class="card" style="padding:18px 22px;font-size:12.5px;color:var(--muted)">
        <b>ආරක්ෂාව සහ දත්ත</b><br>
        සැසිය Supabase Auth හරහා ක්‍රියාත්මක වේ. AI පිළිතුරු සහ ප්‍රශ්නපත්‍ර ඇගයීම සේවාදායකයේ සිදු වේ. කිසිදු රහස් යතුරක් මෙම පිටුවේ නොපවතී.
      </div>
      ${API.isSignedIn() ? `<button class="btn btn-ghost btn-block" style="margin-top:16px" data-action="signout">පිටවන්න</button>` : ''}
    </div>`;
  }

  /* ---------- Render ---------- */
  const screens = {
    home, learn, alphabet, vocabulary, grammar, lesson, quiz, tutor, practice,
    progress, subscription, profile, settings,
  };
  function render() {
    const body = (screens[state.screen] || home)();
    document.getElementById('app').innerHTML = shell(body);
    const log = document.getElementById('chat-log');
    if (log) log.scrollTop = log.scrollHeight;
    const form = document.getElementById('auth-form');
    if (form) form.addEventListener('submit', submitAuth);
    const tf = document.getElementById('tutor-form');
    if (tf) tf.addEventListener('submit', submitTutor);
    const nf = document.getElementById('name-form');
    if (nf) nf.addEventListener('submit', submitName);
    const vs = document.getElementById('vocab-search');
    if (vs) vs.addEventListener('input', (e) => {
      state.vocabQuery = e.target.value;
      const pos = e.target.selectionStart;
      render();
      const el = document.getElementById('vocab-search');
      if (el) { el.focus(); el.setSelectionRange(pos, pos); }
    });
  }

  /* ---------- Actions ---------- */
  function submitAuth(e) {
    e.preventDefault();
    const f = e.target;
    const email = f.email.value.trim(), password = f.password?.value || '', name = f.name?.value.trim() || '';
    state.authError = ''; state.authInfo = ''; state.authBusy = true;
    render();
    const mode = state.authMode;
    const run = mode === 'register' ? API.signUp(email, password, name)
      : mode === 'forgot' ? API.recover(email)
      : API.signIn(email, password);
    run.then(() => {
      state.authBusy = false; state.authOpen = false;
      if (mode === 'forgot') { toast('මුරපදය නැවත සැකසීමේ ඊමේලය යවා ඇත'); }
      else { toast(mode === 'register' ? 'ගිණුම සාදා ප්‍රොෆයිලය ස්වයංක්‍රීයව හැදුණා! ✦' : 'ආයෙත් සාදරයෙන් පිළිගන්නවා!'); hydrate(); }
      render();
    }).catch((err) => {
      state.authBusy = false;
      state.authError = /500|fetch|network/i.test(err.message)
        ? 'සේවාදායකයට සම්බන්ධ විය නොහැක. නැවත උත්සාහ කරන්න.'
        : /400|401|invalid/i.test(err.message)
          ? 'ඊමේලය හෝ මුරපදය වැරදියි.'
          : /422|duplicate|already/i.test(err.message)
            ? 'මෙම ඊමේලයෙන් ගිණුමක් දැනටමත් පවතී.'
            : err.message;
      render();
    });
  }

  function submitTutor(e) {
    e.preventDefault();
    const input = document.getElementById('tutor-input');
    sendTutor(input.value);
  }

  async function sendTutor(text) {
    text = (text || '').trim();
    if (!text || state.tutorBusy) return;
    state.tutorMessages.push({ role: 'user', content: text });
    state.tutorBusy = true;
    render();
    try {
      if (API.isSignedIn()) {
        const reply = await API.chat(state.tutorConversationId, text);
        if (reply.conversation_id) state.tutorConversationId = reply.conversation_id;
        state.tutorMessages.push({ role: 'assistant', content: reply.content || '' });
      } else {
        // Demo teaching mode for guests — real AI requires sign-in (server-side quotas).
        await new Promise((r) => setTimeout(r, 700));
        const sample = D.demoReplies[local.chats % D.demoReplies.length];
        state.tutorMessages.push({
          role: 'assistant', hi: sample.hi, si: sample.si, pron: sample.pron,
          content: 'පිළිතුර හින්දිවලින් දීලා බලන්න! ඔබේ වැරදි නිවැරදි කරන්නම්.',
          tip: sample.tip + ' · සම්පූර්ණ AI සංවාදයට පිවිසෙන්න',
        });
      }
      local.chats++; saveLocal();
    } catch (err) {
      state.tutorMessages.push({
        role: 'assistant',
        content: err.status === 429
          ? 'අද දිනයේ නොමිලේ AI භාවිත සීමාව සම්පූර්ණ වී ඇත. Premium සමඟ සීමා රහිතව ඉගෙන ගන්න.'
          : 'AI ගුරුවරයා දැන් ප්‍රතිචාර දැක්වීමට නොහැකි විය. පසුව නැවත උත්සාහ කරන්න.',
      });
    }
    state.tutorBusy = false;
    render();
  }

  async function submitName(e) {
    e.preventDefault();
    const name = document.getElementById('display-name').value.trim();
    if (name.length < 2) { toast('නම අකුරු 2ක් හෝ වැඩි විය යුතුය'); return; }
    try {
      if (API.isSignedIn()) await API.updateDisplayName(name);
      state.profile = { ...(state.profile || {}), display_name: name };
      state.settingsMsg = 'නම යාවත්කාලීන කළා ✓';
      toast('නම යාවත්කාලීන කළා');
      render();
    } catch { toast('නම සුරැකීමට නොහැකි විය'); }
  }

  function completeLesson() {
    const id = D.levels[state.lessonStep % D.levels.length].id;
    local.completed[id] = true;
    local.lessons++;
    addXp(15);
    API.upsertProgress(id, 100, 'completed').catch(() => {});
    toast('පාඩම සම්පූර්ණයි! +15 XP ✦');
    go('quiz');
  }

  async function finishQuiz() {
    const live = state.liveQuiz?.questions?.length ? state.liveQuiz.questions : null;
    const correctMap = {};
    (live || D.quizQuestions).forEach((q) => { correctMap[q.id] = q.correct; });
    let correct = 0;
    Object.entries(state.quizAnswers).forEach(([id, ans]) => { if (correctMap[id] === ans) correct++; });
    const total = (live || D.quizQuestions).length;
    const localScore = Math.round((correct * 100) / total);
    let grade = { score: localScore, passed: localScore >= 60, correct, total, server: false };

    if (API.isSignedIn() && state.liveQuiz?.id) {
      state.quizSubmitting = true; render();
      try {
        const r = await API.gradeQuiz(state.liveQuiz.id, state.quizAnswers);
        grade = { score: r.score, passed: r.passed, correct: r.correct_count, total: r.total, server: true };
      } catch {
        toast('සේවාදායක ඇගයීම නොමැත · පුහුණු ප්‍රතිඵලය පෙන්වයි');
      }
      state.quizSubmitting = false;
    }
    state.quizGrade = grade;
    if (grade.passed) {
      local.quizzes++; addXp(10); confetti();
      toast('ප්‍රශ්නපත්‍රය සමත් වුණා! +10 XP 🏆');
    }
    render();
  }

  document.getElementById('app').addEventListener('click', async (e) => {
    const bg = e.target.closest('[data-action="close-auth-bg"]');
    if (bg && !e.target.closest('[data-stop]')) { state.authOpen = false; render(); return; }
    const el = e.target.closest('[data-action]');
    if (!el) return;
    const a = el.dataset.action;

    if (a === 'go') { go(el.dataset.screen); return; }
    if (a === 'module') {
      const id = el.dataset.id;
      if (id === 'quiz') { state.quizGrade = null; state.quizIndex = 0; state.quizAnswers = {}; go('quiz'); }
      else go(id === 'speaking' ? 'practice' : id === 'tutor' ? 'tutor' : id);
      return;
    }
    if (a === 'level') {
      const lvl = D.levels.find((x) => x.id === el.dataset.id);
      if (lvl?.premium && !isPremium()) {
        toast('මෙම මට්ටම Premium සඳහා වෙන් කර ඇත ✦');
        go('subscription'); return;
      }
      state.lessonStep = 0; go('lesson'); return;
    }
    if (a === 'speak') { e.stopPropagation(); speak(el.dataset.text); return; }
    if (a === 'alpha-tab') { state.alphaTab = +el.dataset.tab; state.alphaSelected = (state.alphaTab === 0 ? D.vowels : D.consonants)[0]; render(); return; }
    if (a === 'alpha-pick') {
      state.alphaSelected = [el.dataset.glyph, el.dataset.rom, el.dataset.si];
      local.letters++; saveLocal(); speak(el.dataset.glyph); render(); return;
    }
    if (a === 'vocab-mode') { state.vocabCards = !state.vocabCards; state.vocabFlip = null; state.vocabOverride = null; render(); return; }
    if (a === 'vocab-flip') { state.vocabFlip = state.vocabFlip === 'si' ? null : 'si'; render(); return; }
    if (a === 'vocab-next') {
      const base = state.liveVocab.length ? state.liveVocab.map((v) => ({
        hi: v.word_hi, pron: v.pronunciation, si: v.meaning_si, en: v.meaning_en, exHi: v.example_hi, exSi: v.example_si,
      })) : D.vocabulary;
      const q = state.vocabQuery.trim().toLowerCase();
      const list = base.filter((v) => !q || [v.hi, v.si, v.en, v.pron].some((x) => (x || '').toLowerCase().includes(q)));
      state.vocabIdx = ((state.vocabIdx || 0) + 1) % Math.max(1, list.length);
      state.vocabFlip = null;
      state.vocabOverride = list[state.vocabIdx];
      render(); return;
    }
    if (a === 'lesson-prev') { state.lessonStep = Math.max(0, state.lessonStep - 1); render(); return; }
    if (a === 'lesson-next') {
      if (state.lessonStep < D.lessonSteps.length - 1) { state.lessonStep++; render(); }
      else completeLesson();
      return;
    }
    if (a === 'quiz-pick') { state.quizAnswers[el.dataset.qid] = el.dataset.opt; render(); return; }
    if (a === 'quiz-next') {
      const live = state.liveQuiz?.questions?.length ? state.liveQuiz.questions : D.quizQuestions;
      if (state.quizIndex < live.length - 1) { state.quizIndex++; render(); }
      else await finishQuiz();
      return;
    }
    if (a === 'quiz-restart') { state.quizGrade = null; state.quizIndex = 0; state.quizAnswers = {}; render(); return; }
    if (a === 'tutor-chip') { sendTutor(el.dataset.text); return; }
    if (a === 'speak-next') { state.speakIndex++; state.transcript = ''; render(); return; }
    if (a === 'speak-prev') { state.speakIndex = Math.max(0, state.speakIndex - 1); state.transcript = ''; render(); return; }
    if (a === 'mic') {
      if (state.listening) { recognition?.stop(); state.listening = false; render(); return; }
      state.listening = true; state.transcript = ''; render();
      listen((t) => { state.transcript = t; toast(`ඔබ කීවේ: ${t}`); }, () => { state.listening = false; render(); });
      return;
    }
    if (a === 'onboard-prev') { state.onboarding = Math.max(0, state.onboarding - 1); render(); return; }
    if (a === 'onboard-next') {
      if (state.onboarding < 2) state.onboarding++;
      else { local.onboarded = true; saveLocal(); }
      render(); return;
    }
    if (a === 'onboard-skip') { local.onboarded = true; saveLocal(); render(); return; }
    if (a === 'open-auth') { state.authOpen = true; state.authError = ''; state.authInfo = ''; render(); return; }
    if (a === 'close-auth') { state.authOpen = false; render(); return; }
    if (a === 'auth-mode') { state.authMode = el.dataset.mode; state.authError = ''; state.authInfo = ''; render(); return; }
    if (a === 'signout') { await API.signOut(); state.profile = null; state.liveVocab = []; state.tutorMessages = []; toast('ආරක්ෂිතව පිටවුණා'); go('home'); return; }
    if (a === 'set-lang') { local.lang = el.dataset.lang; saveLocal(); toast('භාෂා මනාපය සුරැකුණා'); render(); return; }
  });

  /* ---------- Boot ---------- */
  hydrate();
  render();
  setTimeout(() => document.getElementById('splash').classList.add('done'), 850);

  // Try live quiz (safe columns only) in the background for signed-in users.
  if (API.isSignedIn()) {
    API.getQuiz('22222222-2222-4222-8222-222222222201')
      .then((q) => { if (q?.questions?.length) state.liveQuiz = q; })
      .catch(() => {});
  }
})();
