// Сторона интерфейса: запросы с ответами. Если рабочий поток не запускается, тот же исполнитель работает здесь же.
import { createHost } from './host.js';

export function createClient(workerSource, { onFrame, onMode }) {
  let n = 0, gen = 0, send = null;
  const waiting = new Map(), backlog = [];
  const receive = (m) => {
    if (m.type === 'ready') { connect(m.via); return; }
    if (m.gen !== undefined) { if (m.gen < gen) { if (m.type === 'reply') waiting.delete(m.req); return; } gen = m.gen; } // опоздавший ответ прежнего мира
    if (m.type === 'frame') onFrame(m);
    else if (m.type === 'reply') { waiting.get(m.req)?.(m); waiting.delete(m.req); }
  };
  let post = null;
  const connect = () => { if (send) return; send = post; backlog.splice(0).forEach(send); };
  function local(why) {
    if (send) return;
    const host = createHost({ post: (m) => queueMicrotask(() => receive(m)), now: () => performance.now() });
    post = (m) => host.handle(m);
    setInterval(() => { if (host.pump()) onFrame(host.frame()); }, 16);
    onMode('main', why);
    connect();
  }
  try {
    const url = URL.createObjectURL(new Blob([workerSource], { type: 'text/javascript' }));
    const w = new Worker(url);
    post = (m) => w.postMessage(m);
    w.onmessage = (e) => { if (e.data.type === 'ready') onMode('worker'); receive(e.data); };
    w.onerror = (e) => { if (!send) { w.terminate(); local(e.message || 'поток не запустился'); } else onMode('failed', e.message); };
    setTimeout(() => { if (!send) { w.terminate(); local('поток не ответил'); } }, 3000);
  } catch (err) { local(err.message); }
  return {
    ask: (type, data = {}) => new Promise((ok) => { const req = ++n; waiting.set(req, ok); const m = { ...data, type, req }; if (send) send(m); else backlog.push(m); }),
  };
}
