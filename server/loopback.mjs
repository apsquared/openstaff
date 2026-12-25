// SSH forwards the browser's Host header, including its client-side port.
export function acceptsLoopback(host, origin) {
  if (typeof host !== 'string') return false;
  const match = /^(?:localhost|127\.0\.0\.1|\[::1\])(?::([1-9]\d{0,4}))?$/.exec(host);
  if (!match || Number(match[1]) > 65535) return false;
  return origin === undefined || origin === 'http://' + host;
}
