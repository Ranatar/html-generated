// Заготовка: пустая комната с люстрой. Её заменяет обстановка фазы Б.
import { emptyRoom } from './empty.js';
export default emptyRoom({ zone: 'terrace', text: 'Каменная терраса со ступенями к саду.', views: [{ id: 'terrace', title: 'Терраса', at: [0, -10.4], look: [0, 0.6, -24], sees: 'steps-garden' }] });
