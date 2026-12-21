// Заготовка: пустая комната с люстрой. Её заменяет обстановка фазы Б.
import { emptyRoom } from './empty.js';
export default emptyRoom({ zone: 'side', text: 'Дорожка вдоль восточной стены связывает двор и сад.', views: [{ id: 'side', title: 'Боковая дорожка', at: [16.6, 9.6], look: [15, 1.2, -6], sees: null }] });
