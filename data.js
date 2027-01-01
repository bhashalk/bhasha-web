/* BHASHA built-in starter curriculum (shown instantly and used as offline fallback).
   When signed in / online, live Supabase content supersedes these records. */
window.BHASHA_DATA = (() => {
  const levels = [
    { id: 'level-01', n: '01', titleSi: 'හින්දි අකුරු', titleEn: 'Hindi Alphabet', descSi: 'ස්වර 13 සහ ව්‍යංජන 22 කියවීමට ඉගෙන ගන්න', premium: false, accent: 'teal' },
    { id: 'level-02', n: '02', titleSi: 'මූලික වචන', titleEn: 'Basic Words', descSi: 'ආචාර හා එදිනෙදා භාවිත වචන', premium: false, accent: 'gold' },
    { id: 'level-03', n: '03', titleSi: 'එදිනෙදා වාක්‍ය', titleEn: 'Everyday Sentences', descSi: 'සරල වාක්‍ය නිර්මාණය සහ ප්‍රශ්න', premium: false, accent: 'violet' },
    { id: 'level-04', n: '04', titleSi: 'මූලික ව්‍යාකරණ', titleEn: 'Basic Grammar', descSi: 'ලිංගභේදය, ක්‍රියාපද සහ කාල භේද', premium: false, accent: 'coral' },
    { id: 'level-05', n: '05', titleSi: 'සංවාද', titleEn: 'Conversations', descSi: 'ස්වභාවික හින්දි කතාබහ', premium: true, accent: 'teal' },
    { id: 'level-06', n: '06', titleSi: 'මධ්‍යම හින්දි', titleEn: 'Intermediate Hindi', descSi: 'කාල භේද සහ සංකීර්ණ වාක්‍ය', premium: true, accent: 'gold' },
    { id: 'level-07', n: '07', titleSi: 'උසස් හින්දි', titleEn: 'Advanced Hindi', descSi: 'උසස් ව්‍යාකරණ හා ප්‍රකාශන', premium: true, accent: 'violet' },
    { id: 'level-08', n: '08', titleSi: 'සුචිනිපුණ කථනය', titleEn: 'Fluent Speaking', descSi: 'විශ්වාසයෙන් හින්දි කතා කිරීම', premium: true, accent: 'coral' },
  ];

  const modules = [
    { id: 'alphabet', icon: 'अ', titleSi: 'හින්දි අකුරු', sub: 'ස්වර · ව්‍යංජන', color: 'teal' },
    { id: 'vocabulary', icon: 'प', titleSi: 'වචන මාලාව', sub: 'හින්දි · සිංහල · උච්චාරණය', color: 'gold' },
    { id: 'grammar', icon: 'व्या', titleSi: 'ව්‍යාකරණ', sub: 'වාක්‍ය · කාල භේද', color: 'violet' },
    { id: 'speaking', icon: '🎙', titleSi: 'කතා පුහුණුව', sub: 'හඬ සහ උච්චාරණය', color: 'coral' },
    { id: 'tutor', icon: '✦', titleSi: 'AI ගුරුවරයා', sub: 'සිංහලෙන් අහන්න', color: 'navy' },
    { id: 'quiz', icon: '★', titleSi: 'ප්‍රශ්නපත්‍ර', sub: 'XP · Streak · සහතික', color: 'teal' },
  ];

  const vowels = [
    ['अ', 'a', 'අ'], ['आ', 'aa', 'ආ'], ['इ', 'i', 'ඉ'], ['ई', 'ee', 'ඈ'],
    ['उ', 'u', 'උ'], ['ऊ', 'oo', 'ඌ'], ['ऋ', 'ri', 'ඍ'], ['ए', 'e', 'එ'],
    ['ऐ', 'ai', 'ඒ'], ['ओ', 'o', 'ඔ'], ['औ', 'au', 'ඕ'], ['अं', 'an', 'අං'], ['अः', 'ah', 'අඃ'],
  ];
  const consonants = [
    ['क', 'ka', 'ක'], ['ख', 'kha', 'ඛ'], ['ग', 'ga', 'ග'], ['घ', 'gha', 'ඝ'], ['ङ', 'nga', 'ඞ'],
    ['च', 'cha', 'ච'], ['ज', 'ja', 'ජ'], ['ट', 'ta', 'ට'], ['ड', 'da', 'ඩ'], ['त', 'ta', 'ත'],
    ['द', 'da', 'ද'], ['न', 'na', 'න'], ['प', 'pa', 'ප'], ['ब', 'ba', 'බ'], ['म', 'ma', 'ම'],
    ['य', 'ya', 'ය'], ['र', 'ra', 'ර'], ['ल', 'la', 'ල'], ['व', 'va', 'ව'], ['श', 'sha', 'ශ'],
    ['स', 'sa', 'ස'], ['ह', 'ha', 'හ'],
  ];

  const vocabulary = [
    { hi: 'नमस्ते', pron: 'නමස්තේ', si: 'ආයුබෝවන්', en: 'Hello', exHi: 'नमस्ते, आप कैसे हैं?', exSi: 'ආයුබෝවන්, ඔබට කොහොමද?' },
    { hi: 'धन्यवाद', pron: 'ධන්‍යවාද්', si: 'ස්තූතියි', en: 'Thank you', exHi: 'आपका धन्यवाद', exSi: 'ඔබට ස්තූතියි' },
    { hi: 'कैसे हैं', pron: 'කෛසේ හෛන්', si: 'කොහොමද?', en: 'How are you?', exHi: 'आप कैसे हैं?', exSi: 'ඔබට කොහොමද?' },
    { hi: 'मेरा नाम', pron: 'මේරා නාම්', si: 'මගේ නම', en: 'My name is', exHi: 'मेरा नाम सूरज है', exSi: 'මගේ නම සූරජ්' },
    { hi: 'अलविदा', pron: 'අල්විදා', si: 'සමුගන්නවා', en: 'Goodbye', exHi: 'अलविदा, फिर मिलेंगे', exSi: 'සමුගන්නවා, ආයෙත් හමුවෙමු' },
    { hi: 'कृपया', pron: 'කෘපයා', si: 'කරුණාකර', en: 'Please', exHi: 'कृपया मदद कीजिए', exSi: 'කරුණාකර මට උදව් කරන්න' },
    { hi: 'हाँ / नहीं', pron: 'හාං / නහීං', si: 'ඔව් / නැහැ', en: 'Yes / No', exHi: 'हाँ, मैं ठीक हूँ', exSi: 'ඔව්, මම හොඳින් ඉන්නවා' },
    { hi: 'मैं', pron: 'මෛං', si: 'මම', en: 'I', exHi: 'मैं हिन्दी सीख रहा हूँ', exSi: 'මම හින්දි ඉගෙන ගන්නවා' },
    { hi: 'आप', pron: 'ආප්', si: 'ඔබ', en: 'You (respectful)', exHi: 'आप कहाँ से हैं?', exSi: 'ඔබ කොහෙන්ද?' },
    { hi: 'पानी', pron: 'පානී', si: 'වතුර', en: 'Water', exHi: 'कृपया पानी दीजिए', exSi: 'කරුණාකර වතුර දෙන්න' },
    { hi: 'खाना', pron: 'ඛානා', si: 'කෑම', en: 'Food', exHi: 'खाना बहुत स्वादिष्ट है', exSi: 'කෑම ගොඩක් රසයි' },
    { hi: 'शुभ प्रभात', pron: 'ශුභ් ප්‍රභාත්', si: 'සුභ උදෑසනක්', en: 'Good morning', exHi: 'शुभ प्रभात!', exSi: 'සුභ උදෑසනක්!' },
  ];

  const grammar = [
    { hi: 'वाक्य क्रम', si: 'වාක්‍ය පිළිවෙළ', body: 'හින්දි වලින් කර්තෘ → කර්ම → ක්‍රියාපද පිළිවෙළ භාවිතා වේ.', exHi: 'मैं हिन्दी सीखता हूँ', exSi: 'මම හින්දි ඉගෙන ගන්නවා' },
    { hi: 'लिंग', si: 'ලිංගභේදය', body: 'නාමපද පුල්ලිංග හෝ ස්ත්‍රීලිංග වේ. ක්‍රියාපදයත් ඒ අනුව වෙනස් වේ.', exHi: 'लड़का खेलता है / लड़की खेलती है', exSi: 'පිරිමි දරුවා ක්‍රීඩා කරයි / ගැහැනු දරුවා ක්‍රීඩා කරයි' },
    { hi: 'काल', si: 'කාල භේදය', body: 'වර්තමාන, අතීත සහ භවිෂ්‍ය ක්‍රියාපද රටා පහත පරිදි වේ.', exHi: 'जाता हूँ · गया · जाऊँगा', exSi: 'යනවා · ගියා · යනු ඇත' },
    { hi: 'प्रश्न', si: 'ප්‍රශ්න නිර්මාණය', body: 'වාක්‍යය අවසානයේ «क्या» යෙදීමෙන් සරල ප්‍රශ්නයක් සාදයි.', exHi: 'आप हिन्दी बोलते हैं क्या?', exSi: 'ඔබ හින්දි කතා කරනවාද?' },
  ];

  const lessonSteps = [
    { kicker: 'පාඩම 01 · ආචාර කිරීම', hi: 'नमस्ते', pron: 'නමස්තේ', si: 'ආයුබෝවන්', note: 'හින්දි භාෂාවේ ප්‍රධාන ආචාර වචනය. දෑත් එක් කර «නමස්තේ» කියනවා.' },
    { kicker: 'පාඩම 01 · ප්‍රශ්නය', hi: 'आप कैसे हैं?', pron: 'ආප් කෛසේ හෛන්?', si: 'ඔබට කොහොමද?', note: '«आप» = ඔබ (ගෞරවය), «कैसे» = කොහොම, «हैं» = වෙනවා' },
    { kicker: 'පාඩම 01 · පිළිතුර', hi: 'मैं ठीक हूँ, धन्यवाद', pron: 'මෛං ඨීක් හූං, ධන්‍යවාද්', si: 'මම හොඳින් ඉන්නවා, ස්තූතියි', note: '«ठीक हूँ» = හොඳින් ඉන්නවා · «धन्यवाद» = ස්තූතියි' },
    { kicker: 'පාඩම 01 · හැඳින්වීම', hi: 'मेरा नाम ... है', pron: 'මේරා නාම් ... හෛ', si: 'මගේ නම ... වෙයි', note: 'තමන්ගේ නම කියන්න මේ රටාව භාවිතා කරන්න.' },
  ];

  const quizQuestions = [
    { id: 'q1', questionSi: '«नमस्ते» යන්නෙහි සිංහල තේරුම කුමක්ද?', questionHi: 'नमस्ते', options: ['ආයුබෝවන්', 'ස්තූතියි', 'සමුගන්නවා', 'කරුණාකර'], correct: 'ආයුබෝවන්', explanation: 'නමස්තේ යනු හින්දි ආචාර වචනයයි — සිංහලෙන් ආයුබෝවන්.' },
    { id: 'q2', questionSi: '«धन्यवाद» යන්නෙහි සිංහල තේරුම කුමක්ද?', questionHi: 'धन्यवाद', options: ['ආයුබෝවන්', 'ස්තූතියි', 'කොහොමද?', 'මගේ නම'], correct: 'ස්තූතියි', explanation: 'ධන්‍යවාද් = ස්තූතියි (Thank you).' },
    { id: 'q3', questionSi: '«ඔබට කොහොමද?» යනු හින්දිවලින් කෙසේද?', questionHi: '?', options: ['नमस्ते', 'धन्यवाद', 'आप कैसे हैं?', 'अलविदा'], correct: 'आप कैसे हैं?', explanation: 'ආප් කෛසේ හෛන් = ඔබට කොහොමද?' },
    { id: 'q4', questionSi: '«पानी» යන්නෙහි තේරුම කුමක්ද?', questionHi: 'पानी', options: ['කෑම', 'වතුර', 'ගෙදර', 'පොත'], correct: 'වතුර', explanation: 'පානී = වතුර (Water).' },
    { id: 'q5', questionSi: '«अ» අකුරේ සිංහල සමානය කුමක්ද?', questionHi: 'अ', options: ['ආ', 'අ', 'ඉ', 'එ'], correct: 'අ', explanation: 'अ (a) = සිංහල «අ».' },
  ];

  const achievements = [
    { icon: '🌱', title: 'පළමු පියවර', desc: 'පළමු පාඩම සම්පූර්ණ කළා', need: 1, metric: 'lessons' },
    { icon: '✍️', title: 'අකුරු මාස්ටර්', desc: 'අකුරු 10ක් ඇහුවා', need: 10, metric: 'letters' },
    { icon: '🏆', title: 'ප්‍රශ්නපත්‍ර ජයග්‍රාහකයා', desc: 'ප්‍රශ්නපත්‍රයක් සමත් වුණා', need: 1, metric: 'quizzes' },
    { icon: '💬', title: 'සංවාදකරු', desc: 'AI ගුරුවරයා සමඟ කතා කළා', need: 1, metric: 'chats' },
    { icon: '🔥', title: 'දින 3ක ගමන', desc: 'දින 3ක් අඛණ්ඩව ඉගෙන ගත්තා', need: 3, metric: 'streak' },
    { icon: '👑', title: 'හින්දි මිතුරා', desc: 'XP 200ක් ලබා ගත්තා', need: 200, metric: 'xp' },
  ];

  const demoReplies = [
    { hi: 'नमस्ते! आप कैसे हैं?', si: 'ආයුබෝවන්! ඔබට කොහොමද?', pron: 'නමස්තේ! ආප් කෛසේ හෛන්?', tip: '«नमस्ते» = ආයුබෝවන් · «आप» = ඔබ (ගෞරවයි)' },
    { hi: 'मैं हिन्दी सीख रहा हूँ।', si: 'මම හින්දි ඉගෙන ගන්නවා.', pron: 'මෛං හින්දී සීඛ් රහා හූං', tip: '«सीख रहा हूँ» = ඉගෙන ගන්නවා (පිරිමි) / «सीख रही हूँ» (ගැහැනු)' },
    { hi: 'कृपया धीरे बोलिए।', si: 'කරුණාකර හෙමින් කතා කරන්න.', pron: 'කෘපයා ධීරේ බෝලියේ', tip: '«धीरे» = හෙමින් · «बोलिए» = කතා කරන්න' },
  ];

  return { levels, modules, vowels, consonants, vocabulary, grammar, lessonSteps, quizQuestions, achievements, demoReplies };
})();
