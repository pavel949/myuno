# Roadmap

## Disabled Market discovery cleanup (2026-12-05)
- [ ] Remove disabled Market tiles using the existing launch admission, and redirect hidden restaurant/delivery links to the services hub.
- [ ] Verify focused/full catalogue tests and guest browser navigation without production writes or publication.

## Non-functional size reduction (2026-12-02)
- [x] Preserve checksum-verified external backup; remove 736 files of development-plugin payload and unreferenced historical evidence; keep original instructions
- [x] Compress 27 existing catalogue images without changing URLs, formats or dimensions (−1,304,544 bytes)
- [x] Verify archive integrity, 95 tests, retained design checks, mobile home and all changed image URLs; no publication (report: docs/cleanup/2026-12-02-nonfunctional-size-reduction.md)

- [x] Exposed test administrator contained: admin role removed and re-grant denied (migration 0046); account itself not suspended, password unchanged.
- [x] `intake-listing-agent` deployed with the approved-site scrape allowlist (unit tests pass; no live admin import run, to avoid production writes).

- [x] Save Life OS continuation instructions for another AI (`docs/qa/LIFE_OS_AI_HANDOFF_2026_11_27.md`).
- [x] Open Life OS draft handoff PR #376: https://github.com/pavel949/myuno/pull/376 (documentation only; existing code already on main).

- [ ] AI-оценка новых лидов против идеального клиента + краткое резюме + флаг «стоит позвонить» (ждёт: описание идеального клиента)
- [ ] Формы заявки в каталоге впечатлений и «Новостройки» с параметрами в CRM
- [ ] Полная форма бронирования на странице аренды: даты, время, гости, статус в каталоге (high-risk: inventory/holds — нужен аудит и GO)
- [ ] Роль управляющего только после одобрения администратором (high-risk: роли/RLS — нужен GO)
- [ ] Короткие подписанные ссылки на документы новостроек при каждом открытии (storage/RLS)
- [ ] Тестовая заявка из каталога жилья на мобильном, проверка в CRM (пишет в рабочую базу — нужен GO на тестовую запись и её удаление)

## Единый вид маркетплейсов (план от 2026-12-01)
- [x] Сверка всех каталогов и таблица расхождений (`docs/qa/MARKETPLACE_UNIFICATION_AUDIT_2026_12_01.md`)
- [x] Волна 1: общая сетка, карточка, вводный блок, сортировка, отступы; афиша и образование хранят поиск в адресе
- [ ] Волна 2: сервисы, уборка, няни, питомцы, транспорт (ждёт: показ результата волны 1)
- [x] Волна 3, часть 1: два маркетплейса недвижимости — «Аренда» и «Покупка» с раздельным меню; форма поиска аренды
- [x] Волна 3, часть 2а: единый вид карточек объектов (аренда, вторичка, новостройки, коммерция, отели, земля)
- [x] Горизонтальное пролистывание каталогов аренды, вторичного рынка и новостроек на компьютере и телефоне
- [ ] Волна 3, часть 2б: общее меню на странице поиска покупки и новостроек, единые фильтры недвижимости (ждёт: показ части 2а)
- [ ] Волна 4: маркет, аптеки, доставка, объявления, страхование
- [ ] Единый шаблон страницы объекта
- [ ] Единый выбор дат и единая панель фильтров

## Аудит целостности 2026-12-01

Отчёт: `docs/qa/SYSTEM_INTEGRITY_AUDIT_2026_12_01.md`. Исправления ждут согласования владельца.

- [x] Маршруты: `/clearview` в поиске, карточки услуг аэропорта, переезд в персональных подсказках
- [x] Маршруты: «Переезд» из ситуаций открывает `/relocate`; проверка смонтированных путей для поиска, меню и входов по целям; ссылки поиска на CRM и AI в админке
- [ ] Маршруты: категория «Переезд» (`moving`) без адреса в базе — нужно разрешение на изменение данных; `/life/relocation` теперь переадресует на `/relocate`
- [x] Заявки на страховку, переезд и банки сохраняются и видны сотрудникам во «Входящих»
- [ ] Очередь Fast Track для сотрудников (нужно разрешение)
- [ ] Раздел страхования скрыт от гостей режимом сокращённой витрины (решение владельца)
- [ ] Неподтверждённые цены и списки (переезд, школы, няни) — ждут подтверждения владельца
- [ ] Каталоги: состояние ошибки, фильтры и поиск в адресе
- [ ] Оформление: единый заголовок, общая карточка, `/newbuilds`
- [ ] Язык: русские названия, тайские тексты
- [ ] Архитектура: один реестр ссылок (`/life/:code` убран)

## Life OS и общие списки в фильтрах (план от 2026-12-01)

- [x] Список «Жизнь на острове»: поиск во всю ширину на телефоне, один вид строк, одна подпись аудитории, «Сервисы для вас»
- [x] Страницы ситуации и сценария: отдельное сообщение об ошибке загрузки с повтором, полная цепочка навигации
- [x] «Жизнь на острове» на странице «Переезд и проживание» открывает общий список ситуаций
- [x] Районы из общего списка: поиск аренды, вторичный рынок, новостройки, рестораны; неизвестное значение не расширяет выдачу
- [x] `/life/:code` и `/life-flow/:code` переадресуют на страницу ситуации; вводные тексты маршрутов показываются на странице ситуации
- [x] Плитки районов на главной: названия из общего списка районов
- [x] Спальни, бассейн, парковка, кухни, типы яхт, категории событий, коробка и топливо из общих списков; выбор показывает только значения, у которых есть записи
- [x] Один `usePropertyFilterOptions`; быстрые фильтры берут районы из общего списка
- [x] Тест-защита от новых локальных списков (`privateFilterLists.test.ts`)
- [x] Данные: районы Old Town, Kalim, Wichit, Ratsada; варианты написания; район у 73 туров по адресу (откат: `docs/hardening/rollback/shared-filter-lists-2026-12-01.md`)
- [x] Фильтр района в каталоге впечатлений; список мест отправления яхт и фильтр по нему
- [x] Яхты: место отправления берётся из адреса записи; район заполнен по марине
- [ ] Яхты с неточным адресом («Phuket», «Phuket Marina», «Ocean Marina Yacht Club») без места отправления (ждёт: уточнение у поставщиков)
- [ ] Формы поставщиков и запасные таблицы всё ещё держат свои списки (перечень в `privateFilterLists.test.ts`)
- [ ] Два ресторана с противоречием района и зоны (ждёт: решение команды, id в файле отката)
- [x] «Разместить объявление»: четыре варианта (аренда, продажа, впечатления, услуги), категории из общих списков и каталога, возврат после входа, тексты RU/EN/TH
- [x] Статус заявок на размещение на странице «Мои заявки»; сведения заявки в карточке входящих у сотрудников
- [x] Проверка дизайна: 12 замечаний устранены, новых нет
- [ ] В общем списке типов недвижимости нет земли и коммерческих объектов — в форме продажи их выбрать нельзя (ждёт: решение, добавлять ли в общий список)
- [ ] В разделах услуг формы видны справочные категории каталога (SOS, курсы валют, база знаний) — в каталоге они помечены так же, как услуги (ждёт: решение, как их пометить)
- [ ] Одобрение заявки выдаёт только роль; объявление из заявки автоматически не создаётся (ждёт: отдельное решение по бизнес-процессу)

## Codebase cleanup (2026-12-02)
- [x] Phase 1: root notes → archive/, drop scripts/sql-batches and unused public mockup
- [x] Phase 2: delete confirmed dead components/hooks, drop their test mocks
- [x] Phase 3: remove unmounted pages from pageRegistry, drop unused workbox packages (verify with build)
- Kept on recorded decisions (docs/cleanup/2026-10-25-*): `useAdminAnalytics`, PWA `InstallBanner`/`MobileInstallSheet`, `readOperationalScope`; unrouted but test/QA-covered `PropertyIndex`, `AdminControlCenter` (registry export removed only)
- [x] Second pass: archived outdated UX/QA/design documents (106 files) and recompressed catalogue, yacht and experience photos; report `docs/cleanup/2026-12-02-docs-and-media-archive.md`
- [ ] Deployed copies of the archived backend functions are untouched (waits on: invocation audit and owner approval)
- [ ] `public/design-bible.html` (old design bible page, publicly reachable) kept (waits on: owner decision to retire the page)
- [x] Pass 3: removed 141 photos no page or record uses, 30 unreferenced QA scripts, root `audit/`; ratcheted design baseline; report `docs/cleanup/2026-12-02-general-cleanup-pass-3.md`
- [ ] 94 QA scripts referenced only by documents, unused exports (knip: 1,299) and `design/brand` master icon kept (waits on: owner decision)
