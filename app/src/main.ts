import { app } from './lib/firebase';
import './style.css';

const root = document.querySelector<HTMLElement>('#app');
if (!root) throw new Error('App container is missing.');

root.innerHTML = `
  <p class="eyebrow">ಗೆಲುವು · FDA 2027</p>
  <h1>Your preparation starts here.</h1>
  <p>Past papers, focused lessons, and practice for the next step.</p>
  <section aria-labelledby="workspace-title">
    <h2 id="workspace-title">Study workspace</h2>
    <p>The foundation is ready. Lessons and practice are next.</p>
  </section>
`;

// Confirms local SDK initialization; no database or authentication request is made.
console.info('Firebase SDK initialized for project:', app.options.projectId);
