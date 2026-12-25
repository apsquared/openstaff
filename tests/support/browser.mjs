// Drives a real Chrome over its debugging port, so the click tests need nothing installed.
// It uses a throwaway profile and never touches your own browser.
import { spawn } from 'node:child_process';
import { existsSync, mkdtempSync, readdirSync, rmSync, writeFileSync } from 'node:fs';
import { homedir, tmpdir } from 'node:os';
import { join } from 'node:path';

export function findChrome() {
  const cache = join(homedir(), 'Library/Caches/ms-playwright');
  const headless = existsSync(cache) ? readdirSync(cache).filter(d => d.startsWith('chromium_headless_shell')).sort().reverse().map(d => join(cache, d, 'chrome-headless-shell-mac-arm64/chrome-headless-shell')) : [];
  return [process.env.CHROME, ...headless, '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome', '/usr/bin/google-chrome', '/usr/bin/chromium'].find(p => p && existsSync(p));
}
export const nap = ms => new Promise(done => setTimeout(done, ms));

export async function openBrowser() {
  const bin = findChrome();
  if (!bin) return null;
  const profile = mkdtempSync(join(tmpdir(), 'openstaff-browser-'));
  const chrome = spawn(bin, ['--headless=new', '--remote-debugging-port=0', '--user-data-dir=' + profile, '--no-first-run', '--hide-scrollbars', 'about:blank']);
  const address = await new Promise((done, fail) => { let out = ''; chrome.stderr.on('data', part => { out += part; const m = /ws:\/\/\S+/.exec(out); if (m) done(m[0]); }); chrome.on('exit', () => fail(Error('Chrome closed'))); });
  const pages = await (await fetch(address.replace('ws:', 'http:').replace(/\/devtools.*/, '/json'))).json();
  const socket = new WebSocket(pages.find(p => p.type === 'page').webSocketDebuggerUrl), waiting = new Map(), errors = [], outside = [];
  await new Promise(done => { socket.onopen = done; });
  let n = 0;
  socket.onmessage = event => {
    const m = JSON.parse(event.data);
    if (m.id) waiting.get(m.id)(m.result ?? m.error);
    else if (m.method === 'Runtime.exceptionThrown') errors.push(m.params.exceptionDetails.exception?.description ?? 'exception');
    else if (m.method === 'Log.entryAdded' && m.params.entry.level === 'error') errors.push(m.params.entry.text + ' ' + (m.params.entry.url ?? ''));
    else if (m.method === 'Network.requestWillBeSent' && !/^(data:|http:\/\/127\.0\.0\.1:)/.test(m.params.request.url)) outside.push(m.params.request.url);
  };
  const cdp = (method, params = {}) => new Promise(done => { waiting.set(++n, done); socket.send(JSON.stringify({id:n, method, params})); });
  for (const domain of ['Page','Runtime','Log','Network']) await cdp(domain + '.enable');
  const js = async code => { const r = await cdp('Runtime.evaluate', {expression:code, awaitPromise:true, returnByValue:true}); if (r.exceptionDetails) throw Error(r.exceptionDetails.exception?.description); return r.result.value; };
  // Waits for a condition on the page instead of guessing how long it takes.
  const until = async (code, what = code) => { for (let i = 0; i < 100; i++) { if (await js(`Boolean(${code})`)) return; await nap(50); } throw Error('Never happened: ' + what); };
  return {
    js, until, errors, outside, cdp,
    size:(width, height) => cdp('Emulation.setDeviceMetricsOverride', {width, height, deviceScaleFactor:1, mobile:width < 600}),
    go:async url => { await cdp('Page.navigate', {url}); await until(`document.readyState === 'complete' && !document.querySelector('#app > .starting')`, 'page ready'); },
    text:() => js('document.body.innerText'),
    click:async label => { await until(`(globalThis.__hit = [...document.querySelectorAll('button, a')].filter(b => b.getClientRects().length && !b.disabled).find(b => { const parts = [], walk = document.createTreeWalker(b, NodeFilter.SHOW_TEXT); while (walk.nextNode()) if (!walk.currentNode.parentElement.closest('[aria-hidden=true]')) parts.push(walk.currentNode.data.trim()); return [b.getAttribute('aria-label'), parts[0], parts.join(' ')].includes(${JSON.stringify(label)}); }))`, 'can click ' + label); await js('__hit.click()'); await nap(30); },
    type:async (selector, value) => { await js(`document.querySelector(${JSON.stringify(selector)}).focus()`); await cdp('Input.insertText', {text:value}); await nap(20); },
    key:async (key, more = {}) => { for (const type of ['keyDown','keyUp']) await cdp('Input.dispatchKeyEvent', {type, key, code:key, windowsVirtualKeyCode:{Enter:13, Escape:27, ArrowDown:40, Tab:9}[key], ...(key === 'Enter' ? {text:'\r'} : {}), ...more}); await nap(20); },
    // Anything off the side of the screen, cut off, or too small to tap.
    layout:() => js(`(() => { const out = []; if (document.documentElement.scrollWidth > innerWidth) out.push('page scrolls sideways');
      for (const e of document.querySelectorAll('#app *')) { if (e.closest('svg') && e.tagName !== 'svg' || e.closest('.hidden, .quote, .paste')) continue; const r = e.getBoundingClientRect(); if (!r.width) continue; const s = e.innerText?.slice(0, 30) ?? e.tagName;
        if (r.right > innerWidth + 1 || r.left < -1) out.push('off screen: ' + s); if (['B','SPAN','H1','H2','BUTTON'].includes(e.tagName) && !e.matches('.stand') && e.clientWidth && e.scrollWidth > e.clientWidth + 1) out.push('cut off: ' + s);
        if (e.tagName === 'BUTTON' && r.height < 43.5 && !e.classList.contains('link')) out.push('small button: ' + s); } return [...new Set(out)]; })()`),
    shot:async file => writeFileSync(file, Buffer.from((await cdp('Page.captureScreenshot', {format:'png'})).data, 'base64')),
    close:async () => { const gone = new Promise(done => chrome.on('exit', done)); socket.close(); chrome.kill(); await gone; rmSync(profile, {recursive:true, force:true, maxRetries:5}); }
  };
}
