// Рабочий поток: таймер вызывает pump, кадр уходит в интерфейс не чаще 60 раз в секунду.
import { createHost } from './host.js';
const host = createHost({ post: (m) => self.postMessage(m), now: () => performance.now() });
self.onmessage = (e) => host.handle(e.data);
setInterval(() => { if (host.pump()) self.postMessage(host.frame()); }, 16);
self.postMessage({ type: 'ready' });
