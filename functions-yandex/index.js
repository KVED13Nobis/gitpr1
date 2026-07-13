/* Yandex Cloud Function — шлюз к Yandex Object Storage для фото осмотров «Оценим».

   Зачем нужна эта функция:
   Фото хранятся в приватном бакете Yandex Object Storage. Секретные ключи от
   бакета нельзя класть в код браузера (кто угодно их достанет и получит доступ
   ко всему хранилищу). Поэтому клиент (js/cloud.js) просит эту функцию выдать
   временную подписанную ссылку на загрузку/скачивание ОДНОГО конкретного файла,
   а функция сама проверяет:
     1) что запрос пришёл от настоящего залогиненного пользователя Firebase
        (проверка подписи ID-токена по публичным ключам Google);
     2) что этот пользователь — участник заказа orderId (оценщик/банк/залогодатель,
        те же appraiserId/bankId/pledgerId, что и в Firestore Security Rules) —
        читает документ заказа из Firestore по служебному GCP-ключу.
   Только после этого выдаёт на 5–60 минут подписанную ссылку на файл в бакете.

   Firebase ID-токен клиент передаёт в заголовке X-Firebase-Token, НЕ в
   Authorization — заголовок Authorization перехватывает сам Yandex Cloud для
   собственной IAM-проверки ещё до вызова функции (даже у публичных функций),
   и любое отличное от настоящего IAM-токена значение там будет отклонено
   платформой с ошибкой "Forbidden: Not authorized" раньше, чем запрос вообще
   дойдёт до этого кода.

   === Переменные окружения (задать в консоли Yandex Cloud Function) ===
   FIREBASE_PROJECT_ID   — ocenim-8a867
   GCP_SA_JSON           — содержимое JSON-ключа сервисного аккаунта Google Cloud
                           с ролью "Cloud Datastore User" (или "Firestore User")
                           в проекте ocenim-8a867 (см. инструкцию ниже), вставить
                           как есть, одной строкой (в консоли Yandex это можно
                           хранить как секрет).
   YC_BUCKET             — имя бакета Object Storage, например ocenim-photos
   YC_ACCESS_KEY_ID      — статический ключ сервисного аккаунта Yandex,
                           у которого есть только storage.editor на этот бакет
   YC_SECRET_ACCESS_KEY  — секрет к этому ключу
   ALLOWED_ORIGIN        — origin вашего сайта (например https://username.github.io)
                           для CORS; можно оставить "*" на время тестов

   === Как получить GCP_SA_JSON (для чтения Firestore проекта Firebase) ===
   1. https://console.cloud.google.com/iam-admin/serviceaccounts?project=ocenim-8a867
   2. «Create service account» → любое имя, например ocenim-photo-gateway.
   3. Роль: «Cloud Datastore User» (datastore.user) — этого достаточно для чтения.
   4. Keys → Add key → Create new key → JSON → скачается файл — его содержимое
      целиком и есть значение GCP_SA_JSON.

   === Развёртывание ===
   В папке functions-yandex/: `npm install`, затем в консоли Yandex Cloud →
   Cloud Functions → Create function → Node.js 20 → загрузить содержимое папки
   (index.js, package.json, node_modules) → Entry point: index.handler →
   задать переменные окружения выше → создать HTTP-триггер (публичный,
   без авторизации Yandex — авторизацию делает сама функция через Firebase). */

'use strict';

const { AwsClient } = require('aws4fetch');
const { GoogleAuth } = require('google-auth-library');
const jwt = require('jsonwebtoken');
const jwksClient = require('jwks-rsa');

const FIREBASE_PROJECT_ID = process.env.FIREBASE_PROJECT_ID;
const ALLOWED_ORIGIN = process.env.ALLOWED_ORIGIN || '*';

const jwks = jwksClient({
  jwksUri: 'https://www.googleapis.com/service_accounts/v1/jwk/securetoken@system.gserviceaccount.com'
});

let googleAuthClient = null;
function getGoogleAuth() {
  if (!googleAuthClient) {
    const credentials = JSON.parse(process.env.GCP_SA_JSON);
    googleAuthClient = new GoogleAuth({
      credentials,
      scopes: ['https://www.googleapis.com/auth/datastore']
    });
  }
  return googleAuthClient;
}

function corsHeaders() {
  return {
    'Access-Control-Allow-Origin': ALLOWED_ORIGIN,
    'Access-Control-Allow-Methods': 'POST, OPTIONS',
    'Access-Control-Allow-Headers': 'Content-Type, X-Firebase-Token'
  };
}

function json(statusCode, obj) {
  return { statusCode, headers: { ...corsHeaders(), 'Content-Type': 'application/json' }, body: JSON.stringify(obj) };
}

function getSigningKey(kid) {
  return new Promise((resolve, reject) => {
    jwks.getSigningKey(kid, (err, key) => {
      if (err) return reject(err);
      resolve(key.getPublicKey());
    });
  });
}

// Проверяет Firebase ID-токен и возвращает uid, либо бросает ошибку
async function verifyFirebaseIdToken(idToken) {
  const decoded = jwt.decode(idToken, { complete: true });
  if (!decoded || !decoded.header || !decoded.header.kid) throw new Error('bad token');
  const publicKey = await getSigningKey(decoded.header.kid);
  const payload = jwt.verify(idToken, publicKey, {
    algorithms: ['RS256'],
    audience: FIREBASE_PROJECT_ID,
    issuer: 'https://securetoken.google.com/' + FIREBASE_PROJECT_ID
  });
  if (!payload.sub) throw new Error('no sub claim');
  return payload.sub;
}

// Читает заказ из Firestore (REST) и проверяет, что uid — участник (appraiser/bank/pledger)
async function checkOrderAccess(orderId, uid) {
  const auth = getGoogleAuth();
  const client = await auth.getClient();
  const url = `https://firestore.googleapis.com/v1/projects/${FIREBASE_PROJECT_ID}/databases/(default)/documents/orders/${orderId}`;
  const res = await client.request({ url }).catch((e) => {
    if (e.response && e.response.status === 404) return null;
    throw e;
  });
  if (!res) return false;
  const fields = res.data.fields || {};
  const val = (name) => fields[name] && fields[name].stringValue;
  return val('appraiserId') === uid || val('bankId') === uid || val('pledgerId') === uid;
}

function ycClient() {
  return new AwsClient({
    accessKeyId: process.env.YC_ACCESS_KEY_ID,
    secretAccessKey: process.env.YC_SECRET_ACCESS_KEY,
    region: 'ru-central1',
    service: 's3'
  });
}

// Подписанная (presigned) ссылка на объект в Yandex Object Storage (S3-совместимый API)
async function presignUrl(method, key, expiresInSeconds) {
  const url = new URL(`https://storage.yandexcloud.net/${process.env.YC_BUCKET}/${key}`);
  url.searchParams.set('X-Amz-Expires', String(expiresInSeconds));
  const signed = await ycClient().sign(url.toString(), { method, aws: { signQuery: true } });
  return signed.url;
}

module.exports.handler = async function (event) {
  if (event.httpMethod === 'OPTIONS') {
    return { statusCode: 204, headers: corsHeaders(), body: '' };
  }
  if (event.httpMethod !== 'POST') {
    return json(405, { error: 'method not allowed' });
  }

  let body;
  try {
    body = JSON.parse(event.body || '{}');
  } catch (e) {
    return json(400, { error: 'invalid json body' });
  }

  const { action, orderId, photoId } = body;
  if (!['upload', 'download'].includes(action) || !orderId || !photoId) {
    return json(400, { error: 'action, orderId and photoId are required' });
  }

  // Не используем заголовок Authorization: Yandex Cloud перехватывает его для
  // своей собственной IAM-проверки ещё до вызова функции, даже когда функция
  // публичная. Firebase ID-токен передаём в отдельном заголовке.
  const idToken = (event.headers && (event.headers['X-Firebase-Token'] || event.headers['x-firebase-token'])) || '';
  if (!idToken) return json(401, { error: 'missing X-Firebase-Token header' });

  let uid;
  try {
    uid = await verifyFirebaseIdToken(idToken);
  } catch (e) {
    return json(401, { error: 'invalid Firebase ID token' });
  }

  let allowed;
  try {
    allowed = await checkOrderAccess(orderId, uid);
  } catch (e) {
    return json(502, { error: 'could not verify order access' });
  }
  if (!allowed) return json(403, { error: 'not a participant of this order' });

  const key = `orders/${orderId}/photos/${photoId}.jpg`;
  const method = action === 'upload' ? 'PUT' : 'GET';

  try {
    const url = await presignUrl(method, key, action === 'upload' ? 300 : 3600);
    return json(200, { url });
  } catch (e) {
    return json(500, { error: 'could not sign url' });
  }
};
