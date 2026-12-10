# Отчёт по физическим свойствам видов

Физика минерала в Камене — фонология: твёрдость решает, какую нагрузку камень несёт (§1.1.1), спайность — расколется ли он под каплей (§1.8), допустимые огранки — что о нём вообще можно сказать (§4.5). Поэтому ошибка в этих данных — ошибка грамматики.

**Источник значений.** Общепринятые справочные значения минералогии и геммологии (Mindat, справочники GIA, учебные таблицы по геммологии): твёрдость по Моосу, спайность, прозрачность, блеск, дисперсия (интервал B–G), показатели преломления. Значения внесены по этим справочным данным; построчная онлайн-сверка каждой строки с Mindat ещё не проведена — это открытая задача. При сверке достаточно поправить строку в `lexicon.js`: тесты и страница подхватят изменение.

**Условности.**

- Для органики (жемчуг, янтарь, гагат, коралл, кость) твёрдость дана диапазоном: у природных материалов она меняется от образца к образцу.
- Твёрдость, по которой проверяется нагрузка и напряжённая оправа, — нижняя граница диапазона.
- Опал отнесён к «не выносящим пайки» (`heatSensitive`): по §1.8 он растрескается в жёсткой сцепке.
- Стекло и эмаль — артефакты; их свойства условно взяты для обычного ювелирного стекла.
- Флюорит и кальцит — служебные минералы: в языке они нужны только как образцы совершенной спайности.

| Код | Вид | Моос | Спайность | Оптика | Блеск | Дисперсия | n | Допустимые огранки |
|---|---|---|---|---|---|---|---|---|
| DIA | Алмаз | 10 | совершенная | прозрачный | adamantine | 0.044 | 2.417–2.417 | fac bri stp ros raw int cam bea cab |
| RUB | Рубин | 9 | нет | прозрачный | vitreous | 0.018 | 1.762–1.77 | fac bri stp ros raw int cam bea cab |
| SAP | Сапфир | 9 | нет | прозрачный | vitreous | 0.018 | 1.762–1.77 | fac bri stp ros raw int cam bea cab |
| WSA | Белый сапфир | 9 | нет | прозрачный | vitreous | 0.018 | 1.762–1.77 | fac bri stp ros raw int cam bea cab |
| PAD | Падпараджа | 9 | нет | прозрачный | vitreous | 0.018 | 1.762–1.77 | fac bri stp ros raw int cam bea cab |
| YSA | Жёлтый сапфир | 9 | нет | прозрачный | vitreous | 0.018 | 1.762–1.77 | fac bri stp ros raw int cam bea cab |
| EME | Изумруд | 7.5–8 | несовершенная | прозрачный | vitreous | 0.014 | 1.565–1.602 | fac bri stp ros raw int cam bea cab |
| AQU | Аквамарин | 7.5–8 | несовершенная | прозрачный | vitreous | 0.014 | 1.567–1.59 | fac bri stp ros raw int cam bea cab |
| MOR | Морганит | 7.5–8 | несовершенная | прозрачный | vitreous | 0.014 | 1.572–1.6 | fac bri stp ros raw int cam bea cab |
| HEL | Гелиодор | 7.5–8 | несовершенная | прозрачный | vitreous | 0.014 | 1.57–1.58 | fac bri stp ros raw int cam bea cab |
| GOS | Гошенит | 7.5–8 | несовершенная | прозрачный | vitreous | 0.014 | 1.566–1.58 | fac bri stp ros raw int cam bea cab |
| CRY | Горный хрусталь | 7 | нет | прозрачный | vitreous | 0.013 | 1.544–1.553 | fac bri stp ros raw int cam bea cab |
| AME | Аметист | 7 | нет | прозрачный | vitreous | 0.013 | 1.544–1.553 | fac bri stp ros raw int cam bea cab |
| CIT | Цитрин | 7 | нет | прозрачный | vitreous | 0.013 | 1.544–1.553 | fac bri stp ros raw int cam bea cab |
| SMK | Дымчатый кварц | 7 | нет | прозрачный | vitreous | 0.013 | 1.544–1.553 | fac bri stp ros raw int cam bea cab |
| MRN | Морион | 7 | нет | просвечивающий | vitreous | 0.013 | 1.544–1.553 | fac bri stp ros raw int cam bea cab |
| RQZ | Розовый кварц | 7 | нет | просвечивающий | vitreous | 0.013 | 1.544–1.553 | fac bri stp ros raw int cam bea cab |
| CAR | Сердолик | 6.5–7 | нет | просвечивающий | waxy | — | — | cab bea cam int raw |
| ONX | Оникс | 6.5–7 | нет | непрозрачный | waxy | — | — | cab bea cam int raw |
| AGT | Агат | 6.5–7 | нет | просвечивающий | waxy | — | — | cab bea cam int raw |
| CHA | Халцедон | 6.5–7 | нет | просвечивающий | waxy | — | — | cab bea cam int raw |
| CHR | Хризопраз | 6.5–7 | нет | просвечивающий | waxy | — | — | cab bea cam int raw |
| ALM | Альмандин | 7–7.5 | нет | прозрачный | vitreous | 0.024 | 1.79–1.79 | fac bri stp ros raw int cam bea cab |
| PYR | Пироп | 7–7.5 | нет | прозрачный | vitreous | 0.022 | 1.74–1.74 | fac bri stp ros raw int cam bea cab |
| TSA | Цаворит | 7–7.5 | нет | прозрачный | vitreous | 0.028 | 1.74–1.74 | fac bri stp ros raw int cam bea cab |
| SPE | Спессартин | 7–7.5 | нет | прозрачный | vitreous | 0.027 | 1.8–1.8 | fac bri stp ros raw int cam bea cab |
| DEM | Демантоид | 6.5–7 | нет | прозрачный | adamantine | 0.057 | 1.88–1.89 | fac bri stp ros raw int cam bea cab |
| MOO | Лунный камень | 6–6.5 | совершенная | просвечивающий | pearly | — | — | cab bea cam raw |
| LAB | Лабрадор | 6–6.5 | совершенная | непрозрачный | vitreous | — | — | cab bea cam raw |
| SUN | Солнечный камень | 6–6.5 | совершенная | просвечивающий | vitreous | 0.012 | 1.54–1.55 | fac bri stp ros raw int cam bea cab |
| AMZ | Амазонит | 6–6.5 | совершенная | непрозрачный | vitreous | — | — | cab bea cam int raw |
| OPA | Опал | 5.5–6.5 | нет | просвечивающий | vitreous | — | — | cab bea cam raw |
| LAP | Лазурит | 5–5.5 | нет | непрозрачный | waxy | — | — | cab bea cam int raw |
| TRQ | Бирюза | 5–6 | нет | непрозрачный | waxy | — | — | cab bea cam int raw |
| SOD | Содалит | 5.5–6 | несовершенная | непрозрачный | vitreous | — | — | cab bea cam int raw |
| AZU | Азурит | 3.5–4 | совершенная | непрозрачный | vitreous | — | — | cab bea cam int raw |
| MAL | Малахит | 3.5–4 | совершенная | непрозрачный | silky | — | — | cab bea cam int raw |
| OBS | Обсидиан | 5–5.5 | нет | непрозрачный | vitreous | — | — | cab bea fac cam int raw |
| JET | Гагат | 2.5–4 | нет | непрозрачный | resinous | — | — | cab bea cam int fac |
| HEM | Гематит | 5.5–6.5 | нет | непрозрачный | metallic | — | — | cab bea cam int fac raw |
| SPL | Шпинель | 8 | нет | прозрачный | vitreous | 0.02 | 1.718–1.718 | fac bri stp ros raw int cam bea cab |
| TOP | Топаз | 8 | совершенная | прозрачный | vitreous | 0.014 | 1.61–1.62 | fac bri stp ros raw int cam bea cab |
| ZIR | Циркон | 7.5 | нет | прозрачный | adamantine | 0.039 | 1.92–1.98 | fac bri stp ros raw int cam bea cab |
| PDT | Перидот | 6.5–7 | несовершенная | прозрачный | vitreous | 0.02 | 1.65–1.69 | fac bri stp ros raw int cam bea cab |
| TAN | Танзанит | 6–7 | совершенная | прозрачный | vitreous | 0.021 | 1.69–1.7 | fac bri stp ros raw int cam bea cab |
| IOL | Иолит | 7–7.5 | ясная | прозрачный | vitreous | 0.017 | 1.54–1.55 | fac bri stp ros raw int cam bea cab |
| TUR | Турмалин | 7–7.5 | нет | прозрачный | vitreous | 0.017 | 1.62–1.64 | fac bri stp ros raw int cam bea cab |
| TUW | Турмалин полихромный | 7–7.5 | нет | прозрачный | vitreous | 0.017 | 1.62–1.64 | fac bri stp ros raw int cam bea cab |
| ALX | Александрит | 8.5 | несовершенная | прозрачный | vitreous | 0.015 | 1.746–1.755 | fac bri stp ros raw int cam bea cab |
| AND | Андалузит | 6.5–7.5 | ясная | прозрачный | vitreous | 0.016 | 1.63–1.64 | fac bri stp ros raw int cam bea cab |
| PER | Жемчуг | 2.5–4.5 | нет | непрозрачный | pearly | — | — | cab bea |
| AMB | Янтарь | 2–2.5 | нет | просвечивающий | resinous | — | — | cab bea raw cam |
| CRL | Коралл | 3–4 | нет | непрозрачный | waxy | — | — | cab bea raw cam |
| BON | Кость | 2.5 | нет | непрозрачный | waxy | — | — | cab bea raw cam int |
| GLS | Стекло | 5–6 | нет | прозрачный | vitreous | 0.01 | 1.5–1.6 | fac bri stp ros raw int cam bea cab |
| ENA | Эмаль | 5–6 | нет | непрозрачный | vitreous | — | — | cab |
| PYT | Пирит | 6–6.5 | нет | непрозрачный | metallic | — | — | ros fac raw cab |
| SPH | Сфен | 5–5.5 | ясная | прозрачный | adamantine | 0.051 | 1.84–2.03 | fac bri stp ros raw int cam bea cab |
| FLU | Флюорит | 4 | совершенная | прозрачный | vitreous | 0.007 | 1.434–1.434 | fac bri stp ros raw int cam bea cab |
| CAL | Кальцит | 3 | совершенная | прозрачный | vitreous | 0.017 | 1.486–1.658 | fac bri stp ros raw int cam bea cab |
