# Rollback: Life OS display titles (2026-12-01)

Data-only change to display titles; no ids, codes, links, flags or priorities were touched.

## Previous values

`life_situations` (code → title_ru / title_en where changed):
- arrival → Приезд
- departure → Уезжаю с острова
- living → Жизнь на острове / Living here
- family → Переезд семьёй / Family relocation
- health → Здоровье и лечение
- relocation → Релокация
- settling → Документы и обустройство
- visa_renewal → Виза и продление
- investing → Инвестирование
- managing → Управление объектом
- leisure → Активности и досуг / Leisure
- business → Бизнес и операции / Business

`life_scenarios` (code → title_ru):
- property.rental → Поиск жилья
- health.wellness → Wellness и фитнес
- business.networking → Нетворкинг
- family.childcare → Уход за детьми и обучение
- living.settling_in → Обустройство
- leisure.vacation → Отдых и активности
- arrival.pre_trip → Планирование до приезда

`life_tasks`: «Найти необычные впечатления» ← «Найти уникальный опыт».

## Restore

Set the titles above back with an `UPDATE ... WHERE code = ...` per row (or edit them in Admin → Life OS).
The public listing rule (`src/lib/lifeos/publicSituations.ts`) is code-only: reverting the commit restores the full list.
