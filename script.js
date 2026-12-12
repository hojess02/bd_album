// ---- Pure helpers (also exported for tests) ----
function slotTemplate(answer) {
  return String(answer).split(' ').map(w => '_'.repeat(w.length)).join(' ');
}
function sanitizeAnswer(raw) {
  return String(raw).toUpperCase().replace(/[^A-Z]/g, '');
}
function isCorrect(typed, answer) {
  return sanitizeAnswer(typed) === sanitizeAnswer(answer);
}
function isActivationKey(key) {
  return key === 'Enter' || key === ' ';
}
function resolveImage(path, loaded) {
  return path && loaded ? 'image' : 'placeholder';
}
function audioErrorMessage(path) {
  return '找不到录音：' + path;
}
// state: { cur, ended, riddleOpen, pending, unlocked: boolean[] }
// event: { type: 'select', index } | 'prev' | 'next' | 'ended' | 'correct' | 'cancel' | 'wrong'
// Each event may be a string or an object with a `type`.
function nextState(state, event) {
  const type = typeof event === 'string' ? event : event.type;
  const n = state.unlocked.length;
  const choose = i => {
    if (!Number.isInteger(i) || i < 0 || i >= n) return state;
    if (!state.unlocked[i]) return { ...state, riddleOpen: true, pending: i };
    return { ...state, cur: i, ended: false, riddleOpen: false, pending: -1 };
  };
  switch (type) {
    case 'select': return choose(event.index);
    case 'prev': return choose(state.cur - 1);
    case 'next': return choose(state.cur + 1);
    case 'ended': return { ...state, ended: true };
    case 'correct': {
      if (!state.riddleOpen || state.pending < 0) return state;
      const unlocked = state.unlocked.slice(); unlocked[state.pending] = true;
      return nextState({ ...state, unlocked, riddleOpen: false }, { type: 'select', index: state.pending });
    }
    case 'cancel': return { ...state, riddleOpen: false, pending: -1 };
    default: return state; // 'wrong' and unknown events change nothing
  }
}
if (typeof module !== 'undefined') {
  module.exports = { slotTemplate, sanitizeAnswer, isCorrect, isActivationKey, resolveImage, audioErrorMessage, nextState };
}

// DOM wiring only runs in a page (not when required from Node)
if (typeof document !== 'undefined' && typeof CONFIG !== 'undefined') {
const C = CONFIG, $ = id => document.getElementById(id);
const store = {
  get(k){ try { return localStorage.getItem(k); } catch (e) { return null; } },
  set(k, v){ try { localStorage.setItem(k, v); } catch (e) {} }
};

// 主题 & 字体
const rs = document.documentElement.style;
Object.entries(C.theme).forEach(([k, v]) => rs.setProperty('--' + k, v));
rs.setProperty('--font-title', C.fonts.title);
rs.setProperty('--font-body', C.fonts.body);
if (C.fonts.url) { const l = document.createElement('link'); l.rel = 'stylesheet'; l.href = C.fonts.url; document.head.appendChild(l); }
$('to').textContent = 'To ' + C.to;

// 唱片中间：金色唱片标签（弧形 To 名字 + side + 日期 + 中间小孔），内嵌 SVG，不加载图片文件
const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
function recordLabel() {
  return `<svg viewBox="0 0 100 100" aria-hidden="true" data-icon="record">
    <circle cx="50" cy="50" r="4" style="fill:var(--bg)"/></svg>`;
}


const audio = new Audio();
let cur = -1, dragging = false, pending = -1;
const heard = new Set();   // 这次打开页面后已经放完的歌
const unlocked = i => !C.tracks[i].lock || store.get('unlock' + i) === '1';
// 锁住的歌要等上一首放完，才会在列表里出现（🔒 ???）
const visible = i => unlocked(i) || heard.has(i - 1);
const fmt = s => isFinite(s) ? Math.floor(s / 60) + ':' + String(Math.floor(s % 60)).padStart(2, '0') : '0:00';

function renderList() {
  $('list').innerHTML = '';
  C.tracks.forEach((t, i) => {
    if (!visible(i)) return;
    const li = document.createElement('li');
    li.textContent = unlocked(i) ? t.name : '🔒 ???';
    if (i === cur) li.className = 'active';
    li.onclick = () => select(i, true);
    $('list').appendChild(li);
  });
}

function select(i, play) {
  if (i < 0 || i >= C.tracks.length || !visible(i)) return;
  if (!unlocked(i)) return openLock(i);   // 锁住的歌：弹出 Riddle，当前歌不变
  const t = C.tracks[i];
  cur = i;
  closeViewer();
  $('label').innerHTML = recordLabel(t);
  $('note').textContent = '';
  $('trackName').textContent = t.name;
  audio.src = t.audio;
  try { audio.currentTime = 0; } catch (e) {}
  $('seek').value = 0;
  renderList();
  if (play) audio.play().catch(() => {});
}

audio.addEventListener('timeupdate', () => {
  if (!dragging && audio.duration) $('seek').value = (audio.currentTime / audio.duration) * 1000;
  $('time').textContent = fmt(audio.currentTime) + ' / ' + fmt(audio.duration);
});
audio.addEventListener('play', () => { $('panda').classList.add('playing'); $('play').textContent = '⏸'; });
audio.addEventListener('pause', () => { $('panda').classList.remove('playing'); $('play').textContent = '▶'; });
audio.addEventListener('error', () => { if (cur >= 0) $('note').textContent = audioErrorMessage(C.tracks[cur].audio); });
audio.addEventListener('ended', () => {
  heard.add(cur);
  renderList();                                   // 第一首放完 → 列表出现 🔒 ???
  if (cur === C.tracks.length - 1) openReveal();  // 最后一首放完 → 直接跳出 image1；不会自动播下一首
});

$('play').onclick = () => { if (cur < 0) select(0, true); else audio.paused ? audio.play().catch(() => {}) : audio.pause(); };
$('prev').onclick = () => select(cur - 1, true);
$('next').onclick = () => select(cur + 1, true);
$('seek').addEventListener('input', () => { dragging = true; });
$('seek').addEventListener('change', e => { if (audio.duration) audio.currentTime = (e.target.value / 1000) * audio.duration; dragging = false; });
// 最后的惊喜：image1 跳出来，点一下翻到 image2（路径只从 config.js 读）
function loadFace(el, path, label) {
  const show = ok => {
    if (resolveImage(path, ok) === 'image') {
      el.classList.remove('placeholder');
      el.style.backgroundImage = `url("${path}")`;
    } else {
      el.classList.add('placeholder');
      el.dataset.label = label;
    }
  };
  if (!path) return show(false);
  const probe = new Image();
  probe.onload = () => show(true);
  probe.onerror = () => show(false);
  probe.src = path;
}
const imgs = C.images || {};
loadFace($('img1Face'), imgs.image1, 'Image1 not found');
loadFace($('img2Face'), imgs.image2, 'Image2 not found');

function openReveal() {
  const f = $('flip');
  f.classList.remove('turned', 'pop');
  $('viewer').hidden = false;
  void f.offsetWidth;   // 重新触发跳出动画
  f.classList.add('pop');
  f.focus();
}
function closeViewer() {
  $('viewer').hidden = true;
  $('flip').classList.remove('turned', 'pop');
}
const flip = () => $('flip').classList.toggle('turned');
$('flip').addEventListener('click', flip);
$('flip').addEventListener('keydown', e => { if (isActivationKey(e.key)) { e.preventDefault(); flip(); } });
$('close').onclick = closeViewer;
$('viewer').addEventListener('click', e => { if (e.target === $('viewer')) closeViewer(); });

// Riddle 解锁：答案格子 ______ _____
function renderSlots() {
  const k = C.tracks[pending] && C.tracks[pending].lock;
  if (!k) return;
  const typed = $('answer').value;
  let n = 0;
  $('slots').textContent = slotTemplate(k.answer).replace(/_/g, () => typed[n++] || '_');
}
function openLock(i) {
  closeViewer();
  pending = i;
  const k = C.tracks[i].lock;
  $('riddle').textContent = k.riddle;
  $('hint').textContent = k.hint || '';
  $('wrong').textContent = '';
  $('answer').value = '';
  $('answer').maxLength = sanitizeAnswer(k.answer).length;
  renderSlots();
  $('lock').hidden = false;
  $('answer').focus();
}
function submit() {
  if (pending < 0) return;
  const k = C.tracks[pending].lock;
  if (isCorrect($('answer').value, k.answer)) {
    const i = pending;
    store.set('unlock' + i, '1');
    $('lock').hidden = true;
    pending = -1;
    confetti(24);
    select(i, true);
  } else {
    $('wrong').textContent = k.wrong || '再想想～';
    const c = $('lock').firstElementChild; c.classList.remove('shake'); void c.offsetWidth; c.classList.add('shake');
  }
}
$('answer').addEventListener('input', () => {
  const v = sanitizeAnswer($('answer').value);
  if ($('answer').value !== v) $('answer').value = v;
  renderSlots();
});
// 粘贴时先去掉空格和符号，避免被 maxLength 截断
$('answer').addEventListener('paste', e => {
  const text = e.clipboardData && e.clipboardData.getData('text');
  if (text == null) return;
  e.preventDefault();
  const el = $('answer');
  el.value = sanitizeAnswer(el.value + text).slice(0, el.maxLength);
  renderSlots();
});
$('answer').addEventListener('keydown', e => { if (e.key === 'Enter') submit(); });
$('submit').onclick = submit;
$('cancel').onclick = () => { $('lock').hidden = true; pending = -1; };

function confetti(n) {
  const colors = [C.theme.gold, C.theme.blue, C.theme.text];
  for (let i = 0; i < n; i++) {
    const d = document.createElement('i');
    d.className = 'dot';
    d.style.cssText = `left:${Math.random() * 100}vw;background:${colors[i % 3]};animation-duration:${2.5 + Math.random() * 2.5}s;animation-delay:${Math.random()}s`;
    document.body.appendChild(d);
    setTimeout(() => d.remove(), 6500);
  }
}

select(0, false);

}
