// Заготовка: пустая комната с люстрой. Её заменяет обстановка фазы Б.
import { emptyRoom } from './empty.js';
export default emptyRoom({ zone: 'garden', text: 'Беседка и бассейн появятся в следующей фазе.', views: [{ id: 'garden', title: 'Сад', at: [3.6, -23], look: [0, 2.6, -9.4], sees: 'door-terrace' }] });
