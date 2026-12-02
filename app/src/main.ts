import { app } from './lib/firebase';
import './style.css';

const icon = (name: string) => {
  const paths: Record<string, string> = {
    home: '<path d="M3 10 12 3l9 7v10H3Z"/><path d="M9 20v-7h6v7"/>',
    map: '<path d="m3 6 6-3 6 3 6-3v15l-6 3-6-3-6 3Z"/><path d="M9 3v15M15 6v15"/>',
    book: '<path d="M12 5v16M12 5C8 2 3 3 3 3v15s5-1 9 3c4-4 9-3 9-3V3s-5-1-9 2Z"/>',
    spark: '<path d="m12 3 2.4 6.6L21 12l-6.6 2.4L12 21l-2.4-6.6L3 12l6.6-2.4Z"/>',
    sound: '<path d="m11 4-6 5H2v6h3l6 5ZM15 8c3 2 3 6 0 8M18 5c5 4 5 10 0 14"/>',
    clock: '<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/>',
    close: '<path d="m6 6 12 12M6 18 18 6"/>',
  };
  return `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${paths[name] || paths.spark}</svg>`;
};

const subjects = [
  { name: 'Kannada', kn: 'ಕನ್ನಡ', color: '#fe885f', target: 34, total: 35, topic: 'The architecture of sound', detail: 'Vowels, consonants, and the patterns beneath words.', question: 'How many ಸ್ವರ (vowels) are in the 49-letter Kannada alphabet used in your lesson?', options: ['13', '14', '15', '16'], correct: 0, explanation: '13 ಸ್ವರ + 2 ಯೋಗವಾಹ + 34 ವ್ಯಂಜನ = 49. Keep the three groups separate when recalling the alphabet.', source: 'Your notes · Kannada lesson 1: ವರ್ಣಮಾಲೆ' },
  { name: 'General knowledge', kn: 'ಸಾಮಾನ್ಯ ಜ್ಞಾನ', color: '#b6b5e8', target: 94, total: 100, topic: 'Small facts. Strong connections.', detail: 'Build understanding before chasing more questions.', question: 'Which organ pumps blood through the human body?', options: ['Liver', 'Lungs', 'Heart', 'Kidneys'], correct: 2, explanation: 'The heart is the muscular organ that pumps blood. The lungs exchange gases, while the kidneys filter blood.', source: 'Illustrative practice · Human biology' },
  { name: 'English', kn: 'ಇಂಗ್ಲಿಷ್', color: '#c8dca3', target: 33, total: 35, topic: 'Notice the structure.', detail: 'Learn to recognise the rule inside the sentence.', question: 'Choose the correct sentence.', options: ['She have a book.', 'She has a book.', 'She having a book.', 'She are a book.'], correct: 1, explanation: 'The third-person singular subject “she” takes “has” in the present tense.', source: 'Illustrative practice · Subject–verb agreement' },
  { name: 'Computer', kn: 'ಕಂಪ್ಯೂಟರ್', color: '#e4c586', target: 29, total: 30, topic: 'Understand the machine.', detail: 'Turn familiar technology into reliable marks.', question: 'What does CPU stand for?', options: ['Computer Personal Unit', 'Central Processing Unit', 'Central Program Utility', 'Control Processing User'], correct: 1, explanation: 'CPU means Central Processing Unit. It executes instructions and performs the main processing operations of a computer.', source: 'Illustrative practice · Computer fundamentals' },
];
let active = 0;
let selected: number | null = null;
let confidence: string | null = null;
let checked = false;
let running = false;
let remaining = 25 * 60;
let timer: ReturnType<typeof setInterval> | undefined;

function instrument() {
  let lines = '';
  // A woven field: each strand belongs to the same shape, rather than a stock chart.
  for (let j = 0; j < 30; j++) {
    const phase = j / 29;
    let d = '';
    for (let i = 0; i <= 180; i++) {
      const t = i / 180 * Math.PI * 2;
      const r = 125 + j * 2.15 + Math.sin(t * 3 + .8) * 23;
      const x = 320 + Math.cos(t) * r * 1.25 + Math.sin(t * 2) * 19;
      const y = 225 + Math.sin(t) * r * .91;
      d += `${i ? 'L' : 'M'}${x.toFixed(2)},${y.toFixed(2)} `;
    }
    lines += `<path d="${d}Z" fill="none" stroke="url(#thread)" stroke-opacity="${.13 + phase * .28}" stroke-width=".65"/>`;
  }
  let dots = '';
  for (let i = 0; i < 200; i++) {
    const t = i / 200 * Math.PI * 2;
    const r = 200 + Math.sin(t * 3 + .8) * 23;
    const x = 320 + Math.cos(t) * r * 1.25 + Math.sin(t * 2) * 19;
    const y = 225 + Math.sin(t) * r * .91;
    dots += `<circle cx="${x}" cy="${y}" r="${i % 5 === 0 ? 2.3 : 1.15}" fill="${i < 190 ? '#f4aa82' : '#44464c'}"/>`;
  }
  return `<svg class="instrument" viewBox="0 0 640 450" role="img" aria-label="Target illustration: 190 bright points out of 200. This is a goal, not measured progress."><defs><linearGradient id="thread" x1="0" y1="0" x2="1" y2="1"><stop stop-color="#d7d6ed"/><stop offset=".4" stop-color="#8989a8"/><stop offset=".75" stop-color="#f18a5a"/><stop offset="1" stop-color="#ffb28e"/></linearGradient><radialGradient id="glow"><stop stop-color="#b9572e" stop-opacity=".13"/><stop offset="1" stop-color="#b9572e" stop-opacity="0"/></radialGradient></defs><ellipse cx="320" cy="225" rx="280" ry="220" fill="url(#glow)"/>${lines}${dots}<text x="320" y="233" text-anchor="middle" class="goal-number">190<tspan class="goal-total">/200</tspan></text><text x="320" y="267" text-anchor="middle" class="goal-caption">THE DESTINATION</text><path d="M320 291v20" stroke="#6a554b"/><circle cx="320" cy="316" r="2" fill="#ff956b"/></svg>`;
}

const root = document.querySelector<HTMLElement>('#app')!;
root.innerHTML = `
  <aside class="rail" aria-label="Page sections">
    <a class="brand-symbol" href="#top" aria-label="Geluvu home"><span></span><span></span><span></span></a>
    <div class="rail-links"><a class="rail-link current" href="#top" aria-label="Today">${icon('home')}</a><a class="rail-link" href="#field" aria-label="Target map">${icon('map')}</a><a class="rail-link" href="#practice" aria-label="Practice">${icon('book')}</a></div>
    <span class="rail-word" lang="kn">ಗೆಲುವು</span><div class="avatar" title="Sachin's workspace">S</div>
  </aside>
  <div class="workspace" id="top">
    <header class="header"><a class="wordmark" href="#top">geluvu<span>ಗೆಲುವು</span></a><span class="edition">A practice in becoming.</span><div class="header-end"><span class="prototype">DESIGN STUDY / 01</span><button class="quiet-button" id="focus-toggle">${icon('spark')}<span>Quiet mode</span></button></div></header>
    <main>
      <div class="page-meta"><span><span class="live-mark"></span>YOUR PERSONAL STUDY SPACE</span><span>FDA 2027 <span class="meta-divider">/</span> Aiming higher, every day</span></div>
      <section class="hero" aria-labelledby="hero-title">
        <div class="hero-copy"><p class="eyebrow">THE DISTANCE IS LEARNABLE.</p><h1 id="hero-title">Make it<br><em>second nature.</em></h1><p class="hero-description">Not just something you know.<br>Something you can call on, under pressure.</p><div class="session-action"><button class="primary-button" id="begin">${icon('spark')} Begin a focused session</button><span>25 minutes. One meaningful step.</span></div><div class="hero-footnote"><span class="tiny-line"></span><p>Build certainty.<br>Let the score follow the work.</p></div></div>
        <div class="goal-field" id="field">${instrument()}<span class="field-coordinate coordinate-a">INTENTION</span><span class="field-coordinate coordinate-b">REPETITION</span><div class="field-bottom"><span>200 points of possibility.</span><span>190 is the intention.</span></div></div>
      </section>
      <section class="subjects" aria-label="Explore subject targets"><div class="subject-intro"><span class="eyebrow">ONE DESTINATION.</span><p>Four ways in.</p></div>${subjects.map((s, i) => `<button class="subject ${i === 0 ? 'active' : ''}" data-subject="${i}" aria-pressed="${i === 0}" style="--subject-color:${s.color}"><span class="subject-top"><span class="subject-mark">${['ಅ', '◎', 'Aa', '⌘'][i]}</span><span class="subject-target">${s.target}<span> / ${s.total}</span></span></span><span class="subject-name">${s.name}</span><span class="subject-sub"><span lang="kn">${s.kn}</span><span>Target</span></span><span class="subject-line"></span></button>`).join('')}</section>
      <div class="section-divider"><span>THE WORK, TODAY</span><span>Targets above are a proposed split · practice below is a sample</span></div>
      <section class="work-grid" id="practice" aria-label="Your focused practice">
        <div class="session-panel"><div class="panel-heading"><span class="eyebrow">A SMALL, COMPLETE SESSION</span><span class="time-display" id="timer">${icon('clock')}<span>25:00</span></span></div><h2 id="session-title">The architecture <br>of sound.</h2><p id="session-detail">Vowels, consonants, and the patterns beneath words.</p><ol class="session-steps"><li class="step active"><span class="step-symbol">◌</span><div><strong>Find the pattern</strong><span>One idea, understood clearly.</span></div><span class="step-time">5 min</span></li><li class="step"><span class="step-symbol">✳</span><div><strong>Recall without looking</strong><span>A question. A moment of honesty.</span></div><span class="step-time">15 min</span></li><li class="step"><span class="step-symbol">⊙</span><div><strong>Close the loop</strong><span>Keep the reason, not just the answer.</span></div><span class="step-time">5 min</span></li></ol><div class="session-controls"><button class="text-button" id="timer-control">Start timer</button><button class="text-button subtle" id="timer-reset">Reset</button><span id="session-status" role="status">At your pace.</span></div></div>
        <div class="recall-panel"><div class="panel-heading"><span class="eyebrow">THE RECALL ROOM</span><span class="sample-tag">SAMPLE QUESTION</span></div><div id="question-content"></div></div>
      </section>
      <footer><span class="footer-note">A little less unfamiliar. Every day.</span><span>GELUVU <span class="footer-cross">✳</span> DESIGN PROTOTYPE · SESSION DATA RESETS ON REFRESH</span></footer>
    </main>
  </div>
`;

function renderQuestion() {
  const s = subjects[active];
  document.querySelector('#question-content')!.innerHTML = `<h2 class="question-title">${s.question}</h2><p class="question-source">${s.source}</p><div class="answers" role="group" aria-label="Answer options">${s.options.map((o, i) => `<button class="answer ${selected === i ? 'selected' : ''} ${checked && i === s.correct ? 'correct' : ''} ${checked && selected === i && selected !== s.correct ? 'incorrect' : ''}" data-answer="${i}" aria-pressed="${selected === i}" ${checked ? 'disabled' : ''}><span class="answer-letter">${String.fromCharCode(65 + i)}</span><span>${o}</span><span class="answer-end">${checked && i === s.correct ? '✓' : selected === i ? '●' : ''}</span></button>`).join('')}</div><div class="confidence-row"><span>How certain are you?</span><div class="confidence-choices" role="group" aria-label="Confidence">${['Exploring', 'Fairly sure', 'Certain'].map(c => `<button data-confidence="${c}" class="${confidence === c ? 'chosen' : ''}" aria-pressed="${confidence === c}" ${checked ? 'disabled' : ''}>${c}</button>`).join('')}</div></div>${checked ? `<div class="feedback ${selected === s.correct ? 'success' : 'review'}" role="status"><strong>${selected === s.correct ? 'A connection made.' : 'A useful thing to discover.'}</strong><p>${s.explanation}</p><span>${selected !== s.correct && confidence === 'Certain' ? 'You felt certain. Give this concept another look before moving on.' : selected === s.correct && confidence === 'Exploring' ? 'Correct, even with uncertainty. Revisit it to build confidence.' : 'Notice the reason. That is what you want to remember.'}</span></div><button class="text-button try-again" id="try-again">Try this question again</button>` : `<div class="check-row"><span id="answer-hint">Choose an answer and your confidence.</span><button class="check-button" id="check" ${selected === null || !confidence ? 'disabled' : ''}>Reveal the reasoning</button></div>`}`;
  document.querySelectorAll<HTMLButtonElement>('[data-answer]').forEach(b => b.onclick = () => { selected = Number(b.dataset.answer); renderQuestion(); document.querySelector<HTMLButtonElement>(`[data-answer="${selected}"]`)?.focus({ preventScroll: true }); });
  document.querySelectorAll<HTMLButtonElement>('[data-confidence]').forEach(b => b.onclick = () => { confidence = b.dataset.confidence!; renderQuestion(); document.querySelector<HTMLButtonElement>(`[data-confidence="${confidence}"]`)?.focus({ preventScroll: true }); });
  document.querySelector<HTMLButtonElement>('#check')?.addEventListener('click', () => { checked = true; renderQuestion(); document.querySelector<HTMLButtonElement>('#try-again')?.focus({ preventScroll: true }); });
  document.querySelector<HTMLButtonElement>('#try-again')?.addEventListener('click', () => { selected = null; confidence = null; checked = false; renderQuestion(); });
}
renderQuestion();
document.querySelectorAll<HTMLButtonElement>('[data-subject]').forEach(b => b.onclick = () => {
  active = Number(b.dataset.subject); selected = null; confidence = null; checked = false;
  document.querySelectorAll('[data-subject]').forEach(el => { const on = el === b; el.classList.toggle('active', on); el.setAttribute('aria-pressed', String(on)); });
  document.querySelector('#session-title')!.textContent = subjects[active].topic;
  document.querySelector('#session-detail')!.textContent = subjects[active].detail;
  renderQuestion();
});
function updateTimer() {
  document.querySelector('#timer span')!.textContent = `${String(Math.floor(remaining / 60)).padStart(2, '0')}:${String(remaining % 60).padStart(2, '0')}`;
  document.querySelector('#timer-control')!.textContent = running ? 'Pause timer' : remaining === 1500 ? 'Start timer' : 'Resume timer';
  document.querySelector('#session-status')!.textContent = remaining === 0 ? 'Session complete. Take a breath.' : running ? 'Just this moment. Just this question.' : 'At your pace.';
}
function toggleTimer() {
  if (remaining === 0) remaining = 1500;
  running = !running;
  if (timer) clearInterval(timer);
  if (running) timer = setInterval(() => { remaining = Math.max(0, remaining - 1); if (remaining === 0) { running = false; clearInterval(timer); } updateTimer(); }, 1000);
  updateTimer();
}
document.querySelector('#timer-control')!.addEventListener('click', toggleTimer);
document.querySelector('#timer-reset')!.addEventListener('click', () => { clearInterval(timer); running = false; remaining = 1500; updateTimer(); });
document.querySelector('#begin')!.addEventListener('click', () => { if (!running) toggleTimer(); document.querySelector('#practice')!.scrollIntoView({ behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'instant' : 'smooth', block: 'start' }); });
document.querySelector('#focus-toggle')!.addEventListener('click', () => { const quiet = document.body.classList.toggle('quiet-mode'); const b = document.querySelector('#focus-toggle')!; b.setAttribute('aria-pressed', String(quiet)); b.querySelector('span')!.textContent = quiet ? 'Leave quiet mode' : 'Quiet mode'; if (quiet) document.querySelector('#practice')!.scrollIntoView({ block: 'start' }); });
console.info('Firebase SDK initialized for project:', app.options.projectId);
