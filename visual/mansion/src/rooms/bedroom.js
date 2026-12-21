// Заготовка: пустая комната с люстрой. Её заменяет обстановка фазы Б.
import { emptyRoom } from './empty.js';
export default emptyRoom({ zone: 'bedroom', text: 'Обстановка появится в следующей фазе.', views: [{ id: 'bedroom', title: 'Спальня', at: [-4.8, 3.2], look: [-11, 4.9, 6.5], sees: null }] });
