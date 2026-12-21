// Заготовка: пустая комната с люстрой. Её заменяет обстановка фазы Б.
import { emptyRoom } from './empty.js';
export default emptyRoom({ zone: 'kitchen', text: 'Обстановка появится в следующей фазе.', views: [{ id: 'kitchen', title: 'Кухня', at: [5.4, -1.4], look: [11, 1.3, -7], sees: null }] });
