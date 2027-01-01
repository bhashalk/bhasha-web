/* BHASHA Supabase browser client (public anon key only).
   All privileged operations (quiz grading, AI tutor, quotas) go through
   JWT-verified Edge Functions; correct_answer is never selected by the client. */
window.BhashaApi = (() => {
  const { supabaseUrl, anonKey } = window.BHASHA_CONFIG;
  const REST = `${supabaseUrl}/rest/v1`;
  const AUTH = `${supabaseUrl}/auth/v1`;
  const FNS = `${supabaseUrl}/functions/v1`;
  const SESSION_KEY = 'bhasha.session.v1';

  let cachedSession = loadSession();

  function loadSession() {
    try { return JSON.parse(localStorage.getItem(SESSION_KEY) || 'null'); }
    catch { return null; }
  }
  function saveSession(s) {
    cachedSession = s;
    if (s) localStorage.setItem(SESSION_KEY, JSON.stringify(s));
    else localStorage.removeItem(SESSION_KEY);
  }
  function isSignedIn() {
    return !!(cachedSession && cachedSession.access_token && cachedSession.user);
  }
  function getSession() { return cachedSession; }
  function getUserId() { return cachedSession?.user?.id || null; }
  function getToken() { return cachedSession?.access_token || null; }

  async function req(url, options = {}) {
    const headers = { apikey: anonKey, 'Content-Type': 'application/json', ...(options.headers || {}) };
    if (getToken() && !headers.Authorization) headers.Authorization = `Bearer ${getToken()}`;
    const res = await fetch(url, { ...options, headers });
    const text = await res.text();
    let data = null;
    try { data = text ? JSON.parse(text) : null; } catch { data = text; }
    if (!res.ok) {
      const msg = (data && (data.msg || data.message || data.error_description || data.error)) || res.statusText;
      const err = new Error(String(msg));
      err.status = res.status;
      throw err;
    }
    return data;
  }

  const q = (params) => new URLSearchParams(params).toString();

  return {
    isSignedIn, getSession, getUserId, getToken, saveSession,

    async signUp(email, password, displayName) {
      const data = await req(`${AUTH}/signup`, {
        method: 'POST',
        body: JSON.stringify({ email, password, data: { name: displayName } }),
      });
      if (data.access_token) saveSession(data);
      return data;
    },

    async signIn(email, password) {
      const data = await req(`${AUTH}/token?grant_type=password`, {
        method: 'POST',
        body: JSON.stringify({ email, password }),
      });
      saveSession(data);
      return data;
    },

    async refresh(refreshToken) {
      const data = await req(`${AUTH}/token?grant_type=refresh_token`, {
        method: 'POST',
        headers: { Authorization: `Bearer ${anonKey}` },
        body: JSON.stringify({ refresh_token: refreshToken }),
      });
      saveSession(data);
      return data;
    },

    async recover(email) {
      return req(`${AUTH}/recover`, { method: 'POST', body: JSON.stringify({ email }) });
    },

    async signOut() {
      try {
        if (getToken()) await req(`${AUTH}/logout`, { method: 'POST', headers: { Authorization: `Bearer ${getToken()}` } });
      } finally { saveSession(null); }
    },

    async getProfile() {
      const id = getUserId();
      if (!id) return null;
      const rows = await req(`${REST}/profiles?${q({ select: '*', id: `eq.${id}`, limit: '1' })}`);
      return rows?.[0] || null;
    },

    async updateDisplayName(name) {
      const id = getUserId();
      if (!id) throw new Error('NOT_SIGNED_IN');
      return req(`${REST}/profiles?${q({ id: `eq.${id}` })}`, {
        method: 'PATCH',
        body: JSON.stringify({ display_name: name }),
        headers: { Prefer: 'return=representation' },
      });
    },

    async getCourses() {
      return req(`${REST}/courses?${q({ select: '*', is_published: 'eq.true', order: 'sort_order.asc' })}`);
    },

    async getLessons(courseId) {
      return req(`${REST}/lessons?${q({ select: '*', course_id: `eq.${courseId}`, is_published: 'eq.true', order: 'sort_order.asc' })}`);
    },

    async getVocabulary(lessonId) {
      return req(`${REST}/vocabulary?${q({ select: '*', lesson_id: `eq.${lessonId}`, order: 'id.asc' })}`);
    },

    async getQuiz(lessonId) {
      const quizzes = await req(`${REST}/quizzes?${q({ select: '*', lesson_id: `eq.${lessonId}`, limit: '1' })}`);
      const quiz = quizzes?.[0];
      if (!quiz) return null;
      // SECURITY: correct_answer is never selected from the client.
      const questions = await req(`${REST}/quiz_questions?${q({
        select: 'id,quiz_id,question_si,question_hi,options,explanation_si,sort_order',
        quiz_id: `eq.${quiz.id}`, order: 'sort_order.asc',
      })}`);
      return { ...quiz, questions };
    },

    async getProgress() {
      if (!isSignedIn()) return [];
      return req(`${REST}/lesson_progress?${q({ select: '*', user_id: `eq.${getUserId()}` })}`);
    },

    async upsertProgress(lessonId, percent, status) {
      if (!isSignedIn()) return null;
      return req(`${REST}/lesson_progress`, {
        method: 'POST',
        headers: { Prefer: 'resolution=merge-duplicates' },
        body: JSON.stringify({ user_id: getUserId(), lesson_id: lessonId, progress_percent: percent, status }),
      });
    },

    /** Server-side quiz grading — correct answers never reach the browser. */
    async gradeQuiz(quizId, answers) {
      return req(`${FNS}/grade-quiz`, {
        method: 'POST',
        body: JSON.stringify({ quiz_id: quizId, answers }),
      });
    },

    /** Server-side AI Hindi Tutor — AI keys live only in Edge Function secrets. */
    async chat(conversationId, message) {
      return req(`${FNS}/ai-hindi-tutor`, {
        method: 'POST',
        body: JSON.stringify({ conversation_id: conversationId || null, message }),
      });
    },
  };
})();
