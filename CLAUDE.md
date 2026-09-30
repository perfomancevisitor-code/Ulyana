@AGENTS.md

# Правила проекта

## Git и GitHub (обязательно)

- После КАЖДОГО изменения (правка кода, стилей, текстов, конфигов, макета) сразу делай `git commit` и `git push` на GitHub. Не копи изменения.
- Репозиторий на GitHub только ПРИВАТНЫЙ. Новый репозиторий создавай с `--private` (`gh repo create ... --private`). Никогда не делай его публичным.
- Не коммить секреты: токен Telegram-бота и любые ключи лежат в `.env.local` (он в `.gitignore`). В коде, в `CLAUDE.md`, `AGENTS.md` и в коммитах токенов быть не должно. Образец переменных: `.env.example`.
- Если `gh` не авторизован, попроси пользователя выполнить `gh auth login`, а коммиты продолжай делать локально.
- В этой сети `gh` иногда падает с TLS/EOF: запускай его с `GODEBUG=http2client=0` и повторяй. Репозиторий: `perfomancevisitor-code/Ulyana` (приватный), ветка `master`.
- В конце сообщения коммита добавляй строку Co-Authored-By, которую задаёт окружение.

## Проект

- Лендинг юриста Ульяны на Next.js 16 (App Router) + Tailwind 4 + shadcn. Тексты: `lib/content.ts`, `lib/anketa.ts`.
- Заявки хранятся в SQLite (`data/ulyana.db`, `lib/db.ts`) и уходят в Telegram-бота (`lib/telegram/`). Бот работает через long polling, запускается из `instrumentation.ts`.
- Перед любым кодом под Next.js читай нужный раздел в `node_modules/next/dist/docs/`.
