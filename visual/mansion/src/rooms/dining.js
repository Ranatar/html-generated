// Заготовка: пустая комната с люстрой. Её заменяет обстановка фазы Б.
import { emptyRoom } from './empty.js';
export default emptyRoom({ zone: 'dining', text: 'Обстановка появится в следующей фазе.', views: [{ id: 'dining', title: 'Столовая', at: [5.0, 6.4], look: [11, 1.3, 2.6], sees: null }] });
