# StepMarket

React + Vite клиент для каталога магазина обуви, подключённый к Express, Sequelize и PostgreSQL API.

## Структура

- `client/` — React-приложение и изображения интерфейса.
- `server/` — API и модели Sequelize.
- `mockData.json` — исходные данные для `server/src/seed.js`.

## Настройка и запуск

1. Создайте PostgreSQL базу и заполните переменные `DB_NAME`, `DB_USER`, `DB_PASSWORD`, `DB_HOST` в `server/.env` (порт по умолчанию `5001`).
2. Заполните `server/.env` по примеру `server/.env.example`.
3. При первом запуске базы заполните её командами из папки `server`:

   ```bash
   npm install
   npm run seed
   ```

4. Запустите backend из `server`:

   ```bash
   npm start
   ```

5. Запустите frontend из `client`:

   ```bash
   cp .env.example .env
   npm install
   npm run dev
   ```

Клиент обращается к `http://localhost:5001/api`. При необходимости измените `VITE_API_URL` в `client/.env`.

## Проверки

Из папки `client`: `npm test` и `npm run build`. Синтаксис backend можно проверить командой `node --check src/server.js` из папки `server`.

Для входа используйте логины из пользователей, созданных seed-скриптом: `client1`, `manager1`, `admin1`.
