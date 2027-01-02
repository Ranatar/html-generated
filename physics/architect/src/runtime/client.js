// Сторона интерфейса: запросы с ответами. Если рабочий поток не запускается, тот же исполнитель работает здесь же.
import { createHost } from './host.js';

export function createClient(workerSource, { onFrame, onMode }) {
  let n = 0,
    gen = 0,
    send = null;
  const waiting = new Map(),
    backlog = [];
  const receive = m => {
    if (m.type === 'ready') {
      connect(m.via);
      return;
    }
    if (m.gen !== undefined) {
      if (m.gen < gen) {
        if (m.type === 'reply') waiting.delete(m.req);
        return;
      }
      gen = m.gen;
    } // опоздавший ответ прежнего мира
    if (m.type === 'frame') onFrame(m);
    else if (m.type === 'reply') {
      waiting.get(m.req)?.(m);
      waiting.delete(m.req);
    }
  };
  let post = null;
  const connect = () => {
    if (send) return;
    send = post;
    backlog.splice(0).forEach(send);
  };
  function local(why) {
    if (send) return;
    // кадр копируется и здесь: иначе представление держало бы ссылку на сам мир
    const own = m => {
        try {
          return structuredClone(m);
        } catch {
          return m;
        }
      },
      host = createHost({
        post: m => {
          const c = own(m);
          queueMicrotask(() => receive(c));
        },
        now: () => performance.now(),
      });
    post = m => host.handle(m);
    setInterval(() => {
      if (host.pump()) onFrame(own(host.frame()));
    }, 16);
    onMode('main', why);
    connect();
  }
  try {
    const url = URL.createObjectURL(new Blob([workerSource], { type: 'text/javascript' }));
    const w = new Worker(url);
    post = m => w.postMessage(m);
    w.onmessage = e => {
      if (e.data.type === 'ready') onMode('worker');
      receive(e.data);
    };
    w.onerror = e => {
      if (!send) {
        w.terminate();
        local(e.message || 'поток не запустился');
      } else {
        onMode('failed', e.message);
        for (const ok of waiting.values())
          ok({
            ok: false,
            diagnostics: [
              {
                code: 'host.dead',
                path: '',
                severity: 'error',
                message: 'Расчёт остановился из-за сбоя.',
                fix: 'Перезагрузите страницу и продолжите с автосохранения.',
              },
            ],
          });
        waiting.clear();
      }
    };
    setTimeout(() => {
      if (!send) {
        w.terminate();
        local('поток не ответил');
      }
    }, 3000);
  } catch (err) {
    local(err.message);
  }
  return {
    ask: (type, data = {}) =>
      new Promise(ok => {
        const req = ++n;
        waiting.set(req, ok);
        const m = { ...data, type, req };
        if (send) send(m);
        else backlog.push(m);
      }),
  };
}
