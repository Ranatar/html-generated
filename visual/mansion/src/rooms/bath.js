// Заготовка: пустая комната с люстрой. Её заменяет обстановка фазы Б.
import { emptyRoom } from './empty.js';
export default emptyRoom({ zone: 'bath', text: 'Обстановка появится в следующей фазе.', views: [{ id: 'bath', title: 'Ванная', at: [4.8, -5.2], look: [11, 4.9, -3.4], sees: null }] });
