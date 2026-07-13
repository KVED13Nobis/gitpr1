/* Конфигурация Firebase для облачных кабинетов «Оценим»
   (оценщик / банк / залогодатель).

   Как подключить свой проект (займёт 5 минут):
   1. Откройте https://console.firebase.google.com → «Add project» → создайте проект.
   2. В настройках проекта включите Authentication → Sign-in method → Email/Password.
   3. Включите Firestore Database (Native mode) и Storage.
   4. Project settings → General → «Your apps» → добавьте Web-приложение (</>) —
      Firebase покажет объект конфигурации ровно в таком формате, как ниже.
      Скопируйте его сюда вместо значений-плейсхолдеров.
   5. Из корня репозитория выполните `firebase login`, затем
      `firebase deploy --only firestore:rules,storage:rules` — это применит
      правила безопасности (firestore.rules, storage.rules) к вашему проекту.

   Значения ниже — публичные идентификаторы веб-приложения (не секретные ключи):
   безопасность данных обеспечивают правила Firestore/Storage (firestore.rules,
   storage.rules), а не сокрытие этого файла. Его можно спокойно коммитить в git.

   Пока здесь стоят плейсхолдеры — приложение работает как раньше: полностью
   локально, без экрана входа, все данные только в localStorage/IndexedDB
   этого устройства. */

export const firebaseConfig = {
  apiKey: 'AIzaSyBvSJpLamk1_-U2rjiWNzsp7k6_AWK6YKc',
  authDomain: 'ocenim-8a867.firebaseapp.com',
  projectId: 'ocenim-8a867',
  storageBucket: 'ocenim-8a867.firebasestorage.app',
  messagingSenderId: '401925074065',
  appId: '1:401925074065:web:23301597889fc025cde330'
};

export const isCloudConfigured = firebaseConfig.apiKey !== 'YOUR_API_KEY' && !!firebaseConfig.apiKey;
