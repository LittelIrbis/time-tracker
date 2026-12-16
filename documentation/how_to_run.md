# Как запустить проект

## Запуск Backend (Rust + PostgreSQL)

**Требования:** доступная для подключения база данных PostgreSQL.

1. Установите [cargo](https://doc.rust-lang.org/cargo/getting-started/installation.html)

2. Склонируйте репозиторий и перейдите в папку `backend`:

```bat
# Пример: postgres://postgres:postgres@localhost:5432/time-tracker
DATABASE_URL=postgres://<user>:<password>@<db_host>:<db_port>/<db_name>
```

3. Создайте `.env` файл с содержанием:

```bat
# Пример: postgres://postgres:postgres@localhost:5432/time-tracker
DATABASE_URL=postgres://<user>:<password>C@<db_host>:<db_port>/<db_name>
```

4. Установите [SQLx CLI](https://github.com/transact-rs/sqlx/blob/main/sqlx-cli/README.md) для запуска миграций: `cargo install sqlx-cli`

4. Создайте базу данных (если её ещё нет): `sqlx database create`. Примените миграции: `sqlx migrate run`
5. Скомпилируйте и запустите сервер: `cargo run`

## Запуск Frontend

Требования: Установленный Node.js (версия 18 или выше).

1. Откройте новый терминал и перейдите в папку фронтенда из корня проекта:

```bat
cd time-tracker/frontend
```

2. Установите зависимости проекта:

```bat
npm install
```

3. Запустите dev-сервер:
  
```bat
npm run dev
```

После запуска приложение будет доступно по адресу http://localhost:5173
