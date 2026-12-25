import { avatar } from './portraits.mjs';
import { showcase, blueprint, download } from './exports.mjs';

const { people, steps } = showcase();
const stages = ['Assignment', 'Calendar assist', 'Simulated review', 'Correction', 'Decision'];
const interval = 2000;
const duration = interval * steps.length;

// Only this element owns playback time. No board, storage or task handlers.
class TeamReplay extends HTMLElement {
  elapsed = 0;
  started = null;
  frame = -1;
  ready = true;

  connectedCallback() {
    this.innerHTML = `
      <div class="screen-head"><strong>Agent Board · Simulated</strong>
        <button class="button" name="expand">Fullscreen</button></div>
      <h1>Three workouts this week</h1>
      <div class="cast">${people.map(person => `<div>${avatar(person.avatar)}
        <strong>${person.name}</strong><small>${person.role}</small></div>`).join('')}</div>
      <div class="exchange" role="status" aria-atomic="true"></div>
      <div class="film-time"><progress max="${duration}" value="0" aria-label="Replay progress"></progress>
        <span>0:00 / 0:10</span></div>
      <div class="actions">
        <button name="play" class="button primary">Play 10 seconds</button>
        <button name="restart" class="button">Restart</button>
        <button name="previous" class="button">Previous</button>
        <button name="next" class="button">Next</button>
      </div>
      <details><summary>Read the conversation</summary><ol>${steps.map((step,i) =>
        `<li><strong>${stages[i]}</strong> · ${step}</li>`).join('')}</ol></details>
      ${document.body.classList.contains('screening') ? '<button class="button" name="starter">Use this team with my assistant</button>' : ''}`;
    this.onclick = event => this.control(event.target.closest('button')?.name);
    this.onfullscreenchange = () => this.syncSize();
    document.addEventListener('visibilitychange', this.visibility);
    this.frame = -1;
    this.draw();
  }

  disconnectedCallback() {
    this.pause();
    document.removeEventListener('visibilitychange', this.visibility);
  }

  visibility = () => {
    if (document.hidden) this.pause();
  };

  syncSize() {
    this.querySelector('[name=expand]').textContent =
      document.fullscreenElement === this || this.classList.contains('expanded') ? 'Exit fullscreen' : 'Fullscreen';
  }

  async control(name) {
    if (!name) return;
    if (name === 'expand') {
      if (document.fullscreenElement === this) await document.exitFullscreen();
      else if (this.classList.contains('expanded')) this.classList.remove('expanded');
      else {
        try { await this.requestFullscreen(); }
        catch { this.classList.add('expanded'); }
      }
      this.syncSize();
      return;
    }
    if (name === 'starter') {
      download(new Blob([blueprint()], {type:'text/markdown'}), 'team-starter.md');
      return;
    }
    this.ready = false;
    const playing = this.started !== null;
    this.pause();
    if (name === 'previous' || name === 'next') {
      this.elapsed = (this.frame + (name === 'next' ? 1 : -1)) * interval;
    } else if (name === 'restart' || (name === 'play' && !playing)) {
      if (name === 'restart' || this.elapsed >= duration) this.elapsed = 0;
      this.querySelector('details').open = false;
      this.started = performance.now() - this.elapsed;
      this.tick();
    }
    this.draw();
  }

  pause() {
    if (this.started === null) return;
    clearTimeout(this.timer);
    this.elapsed = Math.min(duration, performance.now() - this.started);
    this.started = null;
    this.draw();
  }

  tick = () => {
    this.elapsed = Math.min(duration, performance.now() - this.started);
    if (this.elapsed === duration) this.started = null;
    else this.timer = setTimeout(this.tick, 1000 - this.elapsed % 1000);
    this.draw();
  };

  draw() {
    const i = Math.min(steps.length - 1, Math.floor(this.elapsed / interval));
    const finished = this.elapsed === duration;
    this.querySelector('progress').value = this.elapsed;
    this.querySelector('.film-time span').textContent = '0:' + String(Math.floor(this.elapsed / 1000)).padStart(2,'0') + ' / 0:10';
    this.querySelector('[name=play]').textContent = this.started !== null ? 'Pause' :
      finished ? 'Play again' : this.elapsed ? 'Resume' : 'Play 10 seconds';
    this.querySelector('[name=previous]').disabled = i === 0;
    this.querySelector('[name=next]').disabled = i === steps.length - 1;
    const starter = this.querySelector('[name=starter]');
    if (starter) starter.style.visibility = finished ? 'visible' : 'hidden';
    if (this.ready) {
      this.querySelector('.exchange').innerHTML = `
        <strong>Team conversation</strong>
        <h2>Ready when you are</h2>
        <p>Watch the team plan a week in 10 seconds.</p>`;
      return;
    }
    if (this.frame === i) return;
    this.frame = i;
    const [route, line] = steps[i].split(' · ');
    this.querySelectorAll('.cast > div').forEach((el,index) =>
      el.classList.toggle('speaking', route.startsWith(people[index].name + ' ')));
    this.querySelectorAll('li').forEach((el,index) => {
      if (index === i) el.setAttribute('aria-current','step');
      else el.removeAttribute('aria-current');
    });
    const slots = i < 1 ? ['25 min','25 min','25 min'] :
      i < 3 ? ['Monday', i === 2 ? 'Wed · 20 min' : 'Wednesday', 'Thursday'] :
      ['✓ Monday','✓ Thursday','✓ Saturday'];
    this.querySelector('.exchange').innerHTML = `
      <strong>${route} <span>· ${stages[i]}</span></strong>
      <h2>${line}</h2>
      <div class="slots" data-step="${i}">${slots.map(day => `<b>${day}</b>`).join('')}</div>
      <strong class="decision-line">${i === 4 ? 'Plan verified · booking waiting' : ''}</strong>`;
  }
}

customElements.define('team-replay', TeamReplay);
