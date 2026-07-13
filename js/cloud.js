/* Облачный слой «Оценим»: аккаунты и синхронизация данных между кабинетами
   оценщика, банка и залогодателя через Firebase (Auth + Firestore) и Yandex
   Object Storage для фото осмотров (через шлюз functions-yandex/index.js —
   Firebase Storage не используется: в РФ он требует привязки карты к тарифу
   Blaze, которая не принимает карты «Мир»).

   Подключается как ES-модуль, без сборщика — Firebase SDK берётся с CDN.
   Если js/firebase-config.js не заполнен реальными ключами (и не передан
   параметр ?e2eEmulators=1 для локальных тестов на эмуляторах), облако
   считается не настроенным: приложение работает как раньше — полностью
   локально, без экрана входа. app.js слушает событие `cloud-ready` на
   document, чтобы узнать, в каком режиме работать. */

import { initializeApp } from 'https://www.gstatic.com/firebasejs/10.7.1/firebase-app.js';
import {
  getAuth, connectAuthEmulator, createUserWithEmailAndPassword, signInWithEmailAndPassword,
  signOut, onAuthStateChanged, setPersistence, browserLocalPersistence
} from 'https://www.gstatic.com/firebasejs/10.7.1/firebase-auth.js';
import {
  getFirestore, connectFirestoreEmulator, doc, setDoc, updateDoc, deleteDoc, getDoc, addDoc, collection,
  query, where, onSnapshot
} from 'https://www.gstatic.com/firebasejs/10.7.1/firebase-firestore.js';

import { firebaseConfig, isCloudConfigured } from './firebase-config.js';
import { YANDEX_FUNCTION_URL, isYandexConfigured } from './yandex-config.js';

const params = new URLSearchParams(location.search);
const forceEmulators = params.get('e2eEmulators') === '1';
// Позволяет тестам локального демо-режима (tests/e2e.js) проверять офлайн-режим
// без облака, даже когда в firebase-config.js уже вписан боевой проект.
const forceLocalOnly = params.get('e2eLocalOnly') === '1';
const configured = !forceLocalOnly && (isCloudConfigured || forceEmulators);

let auth = null;
let db = null;

if (configured) {
  const app = initializeApp(
    forceEmulators
      ? { projectId: 'demo-ocenim', apiKey: 'demo-emulator-key', authDomain: 'localhost' }
      : firebaseConfig
  );
  auth = getAuth(app);
  db = getFirestore(app);
  if (forceEmulators) {
    connectAuthEmulator(auth, 'http://localhost:9099', { disableWarnings: true });
    connectFirestoreEmulator(db, 'localhost', 8081);
  }
  setPersistence(auth, browserLocalPersistence).catch(() => {});
}

async function fetchUserDoc(uid) {
  const snap = await getDoc(doc(db, 'users', uid));
  return snap.exists() ? { uid, ...snap.data() } : { uid };
}

async function signUp({ email, password, role, displayName, org, phone }) {
  const cred = await createUserWithEmailAndPassword(auth, email, password);
  const profile = {
    email, role, displayName: displayName || '', org: org || '', phone: phone || '',
    createdAt: Date.now()
  };
  await setDoc(doc(db, 'users', cred.user.uid), profile);
  return { uid: cred.user.uid, ...profile };
}

async function signIn({ email, password }) {
  const cred = await signInWithEmailAndPassword(auth, email, password);
  return fetchUserDoc(cred.user.uid);
}

async function signOutUser() { await signOut(auth); }

function onAuthChange(cb) {
  onAuthStateChanged(auth, async (user) => {
    if (!user) { cb(null); return; }
    cb(await fetchUserDoc(user.uid));
  });
}

// Привязка банка/залогодателя к заказу — только через одноразовый код приглашения,
// НЕ автоматическим поиском по названию банка/телефону (иначе кто угодно мог бы
// самостоятельно зарегистрироваться под чужим банком и увидеть чужие заказы).
// Код — это ID документа в отдельной коллекции: получить его можно только уже
// зная точное значение (list запрещён правилами — коллекцию нельзя перебрать).
async function createInviteCode(code, orderId, role) {
  await setDoc(doc(db, 'inviteCodes', code), { orderId, role, createdAt: Date.now(), usedBy: null });
}

async function redeemInviteCode(code, uid) {
  const snap = await getDoc(doc(db, 'inviteCodes', code));
  if (!snap.exists()) throw new Error('code-not-found');
  const { orderId, role, usedBy } = snap.data();
  if (usedBy) throw new Error('code-used');
  const field = role === 'bank' ? 'bankId' : 'pledgerId';
  await updateDoc(doc(db, 'orders', orderId), { [field]: uid });
  await updateDoc(doc(db, 'inviteCodes', code), { usedBy: uid });
  return { orderId, role };
}

function roleOwnerField(role) {
  return role === 'appraiser' ? 'appraiserId' : role === 'bank' ? 'bankId' : 'pledgerId';
}

function subscribeCollection(name, profile, onChange) {
  const q = query(collection(db, name), where(roleOwnerField(profile.role), '==', profile.uid));
  return onSnapshot(q, (snap) => onChange(snap.docs.map((d) => ({ id: d.id, ...d.data() }))), (err) => {
    console.error(`[OcenIm] Ошибка синхронизации ${name}:`, err);
  });
}

const subscribeOrders = (profile, onChange) => subscribeCollection('orders', profile, onChange);
const subscribeInspections = (profile, onChange) => subscribeCollection('inspections', profile, onChange);
const subscribeReports = (profile, onChange) => subscribeCollection('reports', profile, onChange);

// Админ видит ВСЮ коллекцию без фильтра по владельцу (разрешено только роли admin — см. firestore.rules)
function subscribeAll(name, onChange) {
  return onSnapshot(collection(db, name), (snap) => onChange(snap.docs.map((d) => ({ id: d.id, ...d.data() }))), (err) => {
    console.error(`[OcenIm] Ошибка admin-синхронизации ${name}:`, err);
  });
}
const subscribeAllUsers = (onChange) => subscribeAll('users', onChange);
const subscribeAllOrders = (onChange) => subscribeAll('orders', onChange);
const subscribeAllReports = (onChange) => subscribeAll('reports', onChange);
const subscribeAllInviteCodes = (onChange) => subscribeAll('inviteCodes', onChange);

async function setUserBlocked(uid, blocked) { await updateDoc(doc(db, 'users', uid), { blocked }); }
async function deleteUserDoc(uid) { await deleteDoc(doc(db, 'users', uid)); }
async function revokeInviteCode(code) { await deleteDoc(doc(db, 'inviteCodes', code)); }

async function pushOrder(order) { await setDoc(doc(db, 'orders', order.id), order, { merge: true }); }
async function pushInspection(insp) {
  // Бинарные данные фото в Firestore не хранятся — только метаданные, см. uploadPhoto()/Storage
  const { photos, ...rest } = insp;
  const cleanPhotos = (photos || []).map(({ data, ...meta }) => meta);
  await setDoc(doc(db, 'inspections', insp.id), { ...rest, photos: cleanPhotos }, { merge: true });
}
async function pushReport(report) { await setDoc(doc(db, 'reports', report.id), report, { merge: true }); }
async function pushReportEvent(reportId, type, meta) {
  await addDoc(collection(db, 'reports', reportId, 'events'), { type, meta: meta || null, ts: Date.now() });
}

// Просит шлюз functions-yandex/index.js выдать временную подписанную ссылку
// на файл в Yandex Object Storage. Шлюз сам проверяет Firebase ID-токен и то,
// что пользователь — участник заказа, прежде чем подписать ссылку.
async function requestPhotoUrl(action, orderId, photoId) {
  if (!isYandexConfigured || !auth.currentUser) return null;
  const idToken = await auth.currentUser.getIdToken();
  const res = await fetch(YANDEX_FUNCTION_URL, {
    method: 'POST',
    // Не Authorization: Yandex Cloud перехватывает этот заголовок для своей
    // собственной IAM-проверки ещё до вызова функции. Токен передаём отдельным заголовком.
    headers: { 'Content-Type': 'application/json', 'X-Firebase-Token': idToken },
    body: JSON.stringify({ action, orderId, photoId })
  });
  if (!res.ok) return null;
  const data = await res.json();
  return data.url || null;
}

async function uploadPhoto(orderId, photoId, dataUrl) {
  const url = await requestPhotoUrl('upload', orderId, photoId);
  if (!url) return null;
  const blob = await (await fetch(dataUrl)).blob();
  const put = await fetch(url, { method: 'PUT', headers: { 'Content-Type': 'image/jpeg' }, body: blob });
  return put.ok ? url.split('?')[0] : null;
}

async function getPhotoUrl(orderId, photoId) {
  return requestPhotoUrl('download', orderId, photoId);
}

window.Cloud = {
  configured,
  signUp, signIn, signOutUser, onAuthChange,
  createInviteCode, redeemInviteCode,
  subscribeOrders, subscribeInspections, subscribeReports,
  pushOrder, pushInspection, pushReport, pushReportEvent,
  uploadPhoto, getPhotoUrl,
  // Только для роли admin (см. firestore.rules)
  subscribeAllUsers, subscribeAllOrders, subscribeAllReports, subscribeAllInviteCodes,
  setUserBlocked, deleteUserDoc, revokeInviteCode
};

document.dispatchEvent(new CustomEvent('cloud-ready', { detail: { configured } }));
