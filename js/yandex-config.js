/* Адрес развёрнутой Yandex Cloud Function — шлюза к Object Storage для фото
   осмотров (см. functions-yandex/index.js). Публичный URL функции не секретен
   сам по себе (это просто адрес, доступ к файлам защищён проверкой Firebase
   ID-токена и прав на заказ внутри самой функции) — можно коммитить в git.

   Как заполнить: после деплоя функции в Yandex Cloud → Cloud Functions её
   карточка покажет "HTTP-триггер" со ссылкой вида
   https://functions.yandexcloud.net/<function-id>?integration=raw — вставьте
   её сюда вместо плейсхолдера.

   Пока здесь плейсхолдер — фото просто не синхронизируются в облако (остаются
   доступны только на устройстве оценщика), всё остальное (аккаунты, заказы,
   отчёты, реальное время) работает независимо от этого файла. */

export const YANDEX_FUNCTION_URL = 'https://functions.yandexcloud.net/d4ev9osc0gk5lltt8lqr';

export const isYandexConfigured = YANDEX_FUNCTION_URL !== 'YOUR_YANDEX_FUNCTION_URL' && !!YANDEX_FUNCTION_URL;
