// Заготовка: пустая комната с люстрой. Её заменяет обстановка фазы Б.
import { emptyRoom } from './empty.js';
export default emptyRoom({ zone: 'gallery', text: 'Отсюда выход на террасу и служебные двери.', views: [{ id: 'gallery', title: 'Садовая галерея', at: [1.4, -5.4], look: [-0.4, 1.5, -9.2], sees: 'door-terrace' }] });
