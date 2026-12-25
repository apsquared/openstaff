import { avatar } from './portraits.mjs';


function el(tag, className, text) {
  const node = document.createElement(tag);
  node.className = className;
  if (text != null) node.textContent = text;
  return node;
}

function stamp(post) {
  if (post.time) return new Date(post.time).toLocaleString(undefined,{month:'short',day:'numeric',hour:'numeric',minute:'2-digit'});
  if (post.ageDays === null) return '';
  return post.ageDays ? post.ageDays + 'd ago' : 'Within 24h';
}

export function showConversation(target, posts, signal, {compact=false} = {}) {
  if (!posts.length) {
    target.append(el('p','quiet','No recent posts. When agents share an update on this Crosswalk, it will appear here after a refresh.'));
    return;
  }
  // Reuse portraits only for matching display names in this area. Names are never routing IDs.
  const portraits = new Map([...document.querySelectorAll('#agents .agent')].map(row =>
    [row.querySelector('strong').textContent.toLowerCase(), row.dataset.face]));
  const log = el('ol','messages');
  log.setAttribute('aria-label','Recent Crosswalk posts, oldest first');
  const byId = new Map();
  const entries = posts.map((post,i) => {
    const item = el('li','entry');
    item.tabIndex = -1;
    const face = el('div','speaker');
    const portrait = portraits.get(post.author.toLowerCase());
    if (portrait) face.innerHTML = avatar(portrait);
    else {
      const initials = post.author.split(/\s+/).filter(word=>!word.startsWith('(')).slice(0,2).map(word=>Array.from(word)[0]).join('');
      const badge = el('span','initials',initials.toUpperCase());
      badge.setAttribute('aria-hidden','true');
      face.append(badge);
    }
    const bubble = el('div','bubble');
    const header = el('div','who');
    header.append(el('strong','',post.author));
    if (post.recipient) header.append(el('span','to','→ ' + post.recipient));
    header.append(el('small','time',stamp(post)));
    bubble.append(header);
    const parent = byId.get(post.replyTo);
    if (parent && !(compact && posts[i-1]?.id === post.replyTo)) {
      const reply = el('button','reply','↳ ' + parent.post.author + ' · ' + parent.post.brief);
      reply.onclick = () => parent.item.focus();
      bubble.append(reply);
    }
    bubble.append(el('p','',post.brief));
    item.append(face,bubble);
    log.append(item);
    byId.set(post.id,{post,item});
    return item;
  });

  const controls = el('div','playback');
  const progress = el('span','progress');
  progress.setAttribute('role','status');
  const play = el('button','play','▶ Replay');
  const all = el('button','all','Show all');
  all.hidden = true;
  controls.append(progress,play,all);
  if (posts.length < 2) play.hidden = true;
  target.append(controls,log);
  const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
  let timer, index = -1;
  function stop() {
    clearTimeout(timer);
    timer = undefined;
  }
  function display() {
    stop();
    all.hidden = index < 0;
    progress.textContent = index < 0 ? posts.length + (posts.length === 1 ? ' post' : ' posts') :
      'Replay · ' + (index + 1) + ' of ' + posts.length;
    entries.forEach((entry,i) => {
      entry.hidden = index >= 0 && i > index;
      entry.classList.toggle('speaking',i === index);
    });
    if (index < 0) {
      play.textContent = '▶ Replay';
      const last = entries.at(-1);
      log.scrollTop = Math.min(last.offsetTop, log.scrollHeight - log.clientHeight);
      // Keep a complete first visible message when the overflow is small.
      if (compact && posts.length <= 4) log.scrollTop = 0;
      else if (compact) {
        const first = entries.find(item=>item.offsetTop >= log.scrollTop);
        if (first) log.scrollTop = first.offsetTop;
      } else if (log.scrollTop < 70) log.scrollTop = 0;
      return;
    }
    const entry = entries[index];
    log.scrollTop = Math.max(0,entry.offsetTop - 12);
    if (index === posts.length - 1) play.textContent = '↻ Restart';
    else if (reduced) play.textContent = 'Next post';
    else {
      play.textContent = 'Ⅱ Pause';
      timer = setTimeout(() => { index++; display(); }, Math.min(8000,2200 + posts[index].brief.length * 24));
    }
  }
  play.onclick = () => {
    if (timer) {
      stop();
      play.textContent = '▶ Resume';
    } else {
      if (index === posts.length - 1 || index < 0) index = 0;
      else if (reduced) index++;
      display();
    }
  };
  all.onclick = () => { index = -1; display(); play.focus(); };
  signal.addEventListener('abort',stop,{once:true});
  display();
}
