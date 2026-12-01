# Roadmap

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
