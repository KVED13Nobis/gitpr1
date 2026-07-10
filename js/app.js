/* ============================================================
   «Оценим» (OcenIm) — мобильное PWA для оценщика.
   Модули: заказы → осмотры (чек-лист, фото, гео) → отчёты → отправка.
   Плюс экспресс-калькулятор стоимости. Все данные — в localStorage,
   поэтому приложение полностью работает без сети.
   ============================================================ */
(() => {
  'use strict';

  const APP_VERSION = '2.3.0';

  /* ---------- Справочники ---------- */

  // SVG иконки для UI действий
  const UI_ICONS = {
    camera: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M23 19a2 2 0 0 1-2 2H3a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h4l2-3h6l2 3h4a2 2 0 0 1 2 2z"/><circle cx="12" cy="13" r="4"/></svg>`,
    document: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/><polyline points="14 2 14 8 20 8"/><line x1="16" y1="13" x2="8" y2="13"/><line x1="16" y1="17" x2="8" y2="17"/></svg>`,
    check: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><polyline points="20 6 9 17 4 12"/></svg>`,
    checkCircle: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M22 11.08V12a10 10 0 1 1-5.93-9.14"/><polyline points="22 4 12 14.01 9 11.01"/></svg>`,
    pin: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M21 10c0 7-9 13-9 13s-9-6-9-13a9 9 0 0 1 18 0z"/><circle cx="12" cy="10" r="3"/></svg>`,
    clipboard: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M16 4h2a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2h2"/><rect x="8" y="2" width="8" height="4" rx="1" ry="1"/></svg>`,
    send: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><line x1="22" y1="2" x2="11" y2="13"/><polygon points="22 2 15 22 11 13 2 9 22 2"/></svg>`,
    edit: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7"/><path d="M18.5 2.5a2.121 2.121 0 0 1 3 3L12 15l-4 1 1-4 9.5-9.5z"/></svg>`,
    plus: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><line x1="12" y1="5" x2="12" y2="19"/><line x1="5" y1="12" x2="19" y2="12"/></svg>`,
    print: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><polyline points="6 9 6 2 18 2 18 9"/><path d="M6 18H4a2 2 0 0 1-2-2v-5a2 2 0 0 1 2-2h16a2 2 0 0 1 2 2v5a2 2 0 0 1-2 2h-2"/><rect x="6" y="14" width="12" height="8"/></svg>`,
    sign: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"/><polyline points="9 12 11 14 15 10"/></svg>`,
    warning: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M10.29 3.86L1.82 18a2 2 0 0 0 1.71 3h16.94a2 2 0 0 0 1.71-3L13.71 3.86a2 2 0 0 0-3.42 0z"/><line x1="12" y1="9" x2="12" y2="13"/><line x1="12" y1="17" x2="12.01" y2="17"/></svg>`,
    calendar: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><rect x="3" y="4" width="18" height="18" rx="2" ry="2"/><line x1="16" y1="2" x2="16" y2="6"/><line x1="8" y1="2" x2="8" y2="6"/><line x1="3" y1="10" x2="21" y2="10"/></svg>`,
    chart: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><line x1="18" y1="20" x2="18" y2="10"/><line x1="12" y1="20" x2="12" y2="4"/><line x1="6" y1="20" x2="6" y2="14"/></svg>`,
    calc: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><rect x="4" y="2" width="16" height="20" rx="2"/><line x1="8" y1="6" x2="16" y2="6"/><line x1="8" y1="10" x2="8" y2="10.01"/><line x1="12" y1="10" x2="12" y2="10.01"/><line x1="16" y1="10" x2="16" y2="10.01"/><line x1="8" y1="14" x2="8" y2="14.01"/><line x1="12" y1="14" x2="12" y2="14.01"/><line x1="16" y1="14" x2="16" y2="14.01"/><line x1="8" y1="18" x2="8" y2="18.01"/><line x1="12" y1="18" x2="16" y2="18"/></svg>`,
    trash: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><polyline points="3 6 5 6 21 6"/><path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"/></svg>`,
    wifi: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M5 12.55a11 11 0 0 1 14.08 0"/><path d="M1.42 9a16 16 0 0 1 21.16 0"/><path d="M8.53 16.11a6 6 0 0 1 6.95 0"/><line x1="12" y1="20" x2="12.01" y2="20"/></svg>`,
    photo: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><rect x="3" y="3" width="18" height="18" rx="2" ry="2"/><circle cx="8.5" cy="8.5" r="1.5"/><polyline points="21 15 16 10 5 21"/></svg>`,
    download: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><polyline points="7 10 12 15 17 10"/><line x1="12" y1="15" x2="12" y2="3"/></svg>`,
    upload: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><polyline points="17 8 12 3 7 8"/><line x1="12" y1="3" x2="12" y2="15"/></svg>`,
    search: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="11" cy="11" r="8"/><line x1="21" y1="21" x2="16.65" y2="16.65"/></svg>`,
    x: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/></svg>`,
    minus: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><line x1="5" y1="12" x2="19" y2="12"/></svg>`,
    user: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2"/><circle cx="12" cy="7" r="4"/></svg>`,
    settings: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 0 1 0 2.83 2 2 0 0 1-2.83 0l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 0 1-2 2 2 2 0 0 1-2-2v-.09A1.65 1.65 0 0 0 9 19.4a1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 0 1-2.83 0 2 2 0 0 1 0-2.83l.06-.06a1.65 1.65 0 0 0 .33-1.82 1.65 1.65 0 0 0-1.51-1H3a2 2 0 0 1-2-2 2 2 0 0 1 2-2h.09A1.65 1.65 0 0 0 4.6 9a1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 0 1 0-2.83 2 2 0 0 1 2.83 0l.06.06a1.65 1.65 0 0 0 1.82.33H9a1.65 1.65 0 0 0 1-1.51V3a2 2 0 0 1 2-2 2 2 0 0 1 2 2v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 0 1 2.83 0 2 2 0 0 1 0 2.83l-.06.06a1.65 1.65 0 0 0-.33 1.82V9a1.65 1.65 0 0 0 1.51 1H21a2 2 0 0 1 2 2 2 2 0 0 1-2 2h-.09a1.65 1.65 0 0 0-1.51 1z"/></svg>`,
    database: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><ellipse cx="12" cy="5" rx="9" ry="3"/><path d="M21 12c0 1.66-4 3-9 3s-9-1.34-9-3"/><path d="M3 5v14c0 1.66 4 3 9 3s9-1.34 9-3V5"/></svg>`,
    info: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="12" cy="12" r="10"/><line x1="12" y1="16" x2="12" y2="12"/><line x1="12" y1="8" x2="12.01" y2="8"/></svg>`,
    sun: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="12" cy="12" r="5"/><line x1="12" y1="1" x2="12" y2="3"/><line x1="12" y1="21" x2="12" y2="23"/><line x1="4.22" y1="4.22" x2="5.64" y2="5.64"/><line x1="18.36" y1="18.36" x2="19.78" y2="19.78"/><line x1="1" y1="12" x2="3" y2="12"/><line x1="21" y1="12" x2="23" y2="12"/><line x1="4.22" y1="19.78" x2="5.64" y2="18.36"/><line x1="18.36" y1="5.64" x2="19.78" y2="4.22"/></svg>`,
    moon: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M21 12.79A9 9 0 1 1 11.21 3 7 7 0 0 0 21 12.79z"/></svg>`,
    monitor: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><rect x="2" y="3" width="20" height="14" rx="2" ry="2"/><line x1="8" y1="21" x2="16" y2="21"/><line x1="12" y1="17" x2="12" y2="21"/></svg>`
  };

  // SVG иконки для типов имущества
  const TYPE_ICONS = {
    flat: `<svg viewBox="0 0 48 48" fill="none" xmlns="http://www.w3.org/2000/svg">
      <rect x="8" y="12" width="32" height="32" rx="3" fill="white" fill-opacity="0.2"/>
      <rect x="12" y="18" width="8" height="8" rx="1" fill="white"/>
      <rect x="12" y="30" width="8" height="8" rx="1" fill="white"/>
      <rect x="28" y="18" width="8" height="8" rx="1" fill="white"/>
      <rect x="28" y="30" width="8" height="8" rx="1" fill="white"/>
      <rect x="22" y="32" width="4" height="12" fill="white"/>
    </svg>`,
    house: `<svg viewBox="0 0 48 48" fill="none" xmlns="http://www.w3.org/2000/svg">
      <path d="M24 8L6 22H12V40H36V22H42L24 8Z" fill="white" fill-opacity="0.2"/>
      <path d="M24 10L8 22V38H18V28H30V38H40V22L24 10Z" fill="white"/>
      <rect x="20" y="14" width="8" height="6" rx="1" fill="white" fill-opacity="0.3"/>
    </svg>`,
    car: `<svg viewBox="0 0 48 48" fill="none" xmlns="http://www.w3.org/2000/svg">
      <path d="M8 28L12 18H36L40 28V34H8V28Z" fill="white" fill-opacity="0.2"/>
      <path d="M10 30H38V32C38 33.1 37.1 34 36 34H12C10.9 34 10 33.1 10 32V30Z" fill="white"/>
      <path d="M12 20H36L39 28H9L12 20Z" fill="white"/>
      <circle cx="14" cy="34" r="4" fill="white" fill-opacity="0.3"/>
      <circle cx="34" cy="34" r="4" fill="white" fill-opacity="0.3"/>
      <rect x="18" y="22" width="12" height="5" rx="1" fill="white" fill-opacity="0.2"/>
    </svg>`,
    commercial: `<svg viewBox="0 0 48 48" fill="none" xmlns="http://www.w3.org/2000/svg">
      <rect x="6" y="14" width="36" height="30" rx="2" fill="white" fill-opacity="0.2"/>
      <rect x="10" y="18" width="28" height="22" fill="white"/>
      <rect x="14" y="22" width="6" height="4" fill="white" fill-opacity="0.3"/>
      <rect x="24" y="22" width="6" height="4" fill="white" fill-opacity="0.3"/>
      <rect x="14" y="30" width="6" height="4" fill="white" fill-opacity="0.3"/>
      <rect x="24" y="30" width="6" height="4" fill="white" fill-opacity="0.3"/>
      <rect x="20" y="36" width="8" height="8" fill="white" fill-opacity="0.4"/>
    </svg>`,
    machinery: `<svg viewBox="0 0 48 48" fill="none" xmlns="http://www.w3.org/2000/svg">
      <rect x="8" y="20" width="24" height="14" rx="2" fill="white" fill-opacity="0.2"/>
      <rect x="10" y="22" width="10" height="8" fill="white"/>
      <rect x="28" y="16" width="12" height="18" rx="1" fill="white"/>
      <circle cx="14" cy="38" r="5" fill="white" fill-opacity="0.3"/>
      <circle cx="28" cy="38" r="5" fill="white" fill-opacity="0.3"/>
      <path d="M32 16V10L40 14V16H32Z" fill="white" fill-opacity="0.5"/>
    </svg>`,
    garage: `<svg viewBox="0 0 48 48" fill="none" xmlns="http://www.w3.org/2000/svg">
      <path d="M6 22L24 10L42 22V40H6V22Z" fill="white" fill-opacity="0.2"/>
      <rect x="12" y="26" width="24" height="14" rx="1" fill="white"/>
      <rect x="14" y="28" width="20" height="2" fill="white" fill-opacity="0.3"/>
      <rect x="14" y="32" width="20" height="2" fill="white" fill-opacity="0.3"/>
      <rect x="14" y="36" width="20" height="2" fill="white" fill-opacity="0.3"/>
    </svg>`
  };

  const TYPES = {
    flat: {
      label: 'Квартира',
      shortLabel: 'Квартира',
      titlePlaceholder: '2-комн. квартира, 54 м²',
      color: '#3b82f6',
      gradient: 'linear-gradient(135deg, #3b82f6 0%, #1d4ed8 100%)',
      checklist: [
        'Подъезд и придомовая территория',
        'Входная дверь',
        'Стены и потолки',
        'Полы',
        'Окна и балкон/лоджия',
        'Санузел и сантехника',
        'Кухня и плита',
        'Электрика и приборы учёта',
        'Соответствие планировке',
        'Признаки перепланировки'
      ],
      fields: [
        { name: 'rooms', label: 'Комнат', type: 'select', options: ['Студия', '1', '2', '3', '4', '5+'], required: true },
        { name: 'area', label: 'Площадь, м²', type: 'number', min: 1, step: 0.1, placeholder: '54.3' },
        { name: 'floor', label: 'Этаж', type: 'number', min: 1, placeholder: '5' },
        { name: 'floors', label: 'Этажей в доме', type: 'number', min: 1, placeholder: '12' },
        { name: 'year', label: 'Год постройки', type: 'number', min: 1800, max: 2030, placeholder: '2015' }
      ]
    },
    house: {
      label: 'Дом и участок',
      shortLabel: 'Дом',
      titlePlaceholder: 'Дом 120 м², участок 10 сот.',
      color: '#16a34a',
      gradient: 'linear-gradient(135deg, #22c55e 0%, #15803d 100%)',
      checklist: [
        'Фундамент и цоколь',
        'Стены и фасад',
        'Кровля и водостоки',
        'Окна и двери',
        'Инженерные коммуникации',
        'Отопление и котельная',
        'Внутренняя отделка',
        'Участок и ограждение',
        'Хозяйственные постройки'
      ],
      fields: [
        { name: 'houseArea', label: 'Площадь дома, м²', type: 'number', min: 1, placeholder: '148' },
        { name: 'landArea', label: 'Участок, сот.', type: 'number', min: 0.01, step: 0.01, placeholder: '8' },
        { name: 'floors', label: 'Этажей', type: 'select', options: ['1', '2', '3', '4+'] },
        { name: 'wallMaterial', label: 'Материал стен', type: 'select', options: ['Кирпич', 'Газобетон', 'Дерево', 'Каркас', 'Бетон', 'Другое'] },
        { name: 'year', label: 'Год постройки', type: 'number', min: 1800, max: 2030, placeholder: '2018' }
      ]
    },
    car: {
      label: 'Автомобиль',
      shortLabel: 'Авто',
      titlePlaceholder: 'Toyota Camry, 2021 г.',
      color: '#dc2626',
      gradient: 'linear-gradient(135deg, #ef4444 0%, #b91c1c 100%)',
      checklist: [
        'VIN и документы (ПТС/СТС)',
        'Кузов и ЛКП',
        'Стёкла и оптика',
        'Салон и обивка',
        'Двигатель и подкапотное пространство',
        'Ходовая часть',
        'Колёса и шины',
        'Показания одометра',
        'Работа электроники',
        'Следы ДТП / ремонта'
      ],
      fields: [
        { name: 'vin', label: 'VIN-номер', type: 'text', placeholder: 'XTA21703090001234', maxlength: 17 },
        { name: 'brand', label: 'Марка', type: 'text', placeholder: 'Toyota', required: true },
        { name: 'model', label: 'Модель', type: 'text', placeholder: 'Camry' },
        { name: 'year', label: 'Год выпуска', type: 'number', min: 1970, max: 2030, placeholder: '2021' },
        { name: 'mileage', label: 'Пробег, км', type: 'number', min: 0, placeholder: '45000' },
        { name: 'engine', label: 'Двигатель', type: 'select', options: ['Бензин', 'Дизель', 'Гибрид', 'Электро', 'Газ'] }
      ]
    },
    commercial: {
      label: 'Коммерческая',
      shortLabel: 'Коммерция',
      titlePlaceholder: 'Офис 150 м², БЦ «Центр»',
      color: '#7c3aed',
      gradient: 'linear-gradient(135deg, #8b5cf6 0%, #6d28d9 100%)',
      checklist: [
        'Фасад и входная группа',
        'Планировка и площади',
        'Отделка помещений',
        'Инженерные системы',
        'Электроснабжение и мощности',
        'Пожарная безопасность',
        'Парковка и логистика',
        'Текущее использование / арендаторы'
      ],
      fields: [
        { name: 'area', label: 'Площадь, м²', type: 'number', min: 1, placeholder: '250' },
        { name: 'purpose', label: 'Назначение', type: 'select', options: ['Офис', 'Торговля', 'Склад', 'Производство', 'Общепит', 'Другое'] },
        { name: 'floor', label: 'Этаж', type: 'text', placeholder: '1, подвал' },
        { name: 'ceilingHeight', label: 'Высота потолков, м', type: 'number', min: 1, step: 0.1, placeholder: '3.5' },
        { name: 'parking', label: 'Парковка', type: 'select', options: ['Есть', 'Нет', 'Платная рядом'] }
      ]
    },
    machinery: {
      label: 'Спецтехника',
      shortLabel: 'Техника',
      titlePlaceholder: 'Экскаватор Komatsu PC200',
      color: '#d97706',
      gradient: 'linear-gradient(135deg, #f59e0b 0%, #b45309 100%)',
      checklist: [
        'Серийные номера и ПСМ',
        'Рама и несущие элементы',
        'Двигатель',
        'Гидравлика',
        'Кабина и органы управления',
        'Навесное оборудование',
        'Наработка (моточасы)',
        'Следы ремонта'
      ],
      fields: [
        { name: 'machineType', label: 'Тип техники', type: 'select', options: ['Экскаватор', 'Погрузчик', 'Кран', 'Бульдозер', 'Трактор', 'Комбайн', 'Другое'] },
        { name: 'brand', label: 'Производитель', type: 'text', placeholder: 'Komatsu' },
        { name: 'model', label: 'Модель', type: 'text', placeholder: 'PC200-8' },
        { name: 'year', label: 'Год выпуска', type: 'number', min: 1970, max: 2030, placeholder: '2019' },
        { name: 'hours', label: 'Моточасы', type: 'number', min: 0, placeholder: '3500' },
        { name: 'serialNumber', label: 'Серийный номер', type: 'text', placeholder: '' }
      ]
    },
    garage: {
      label: 'Гараж',
      shortLabel: 'Гараж',
      titlePlaceholder: 'Гараж 24 м², ГСК «Волна»',
      color: '#64748b',
      gradient: 'linear-gradient(135deg, #64748b 0%, #334155 100%)',
      checklist: [
        'Ворота и запорные устройства',
        'Стены и перекрытия',
        'Пол и смотровая яма',
        'Электроснабжение',
        'Документы и номер бокса'
      ],
      fields: [
        { name: 'garageType', label: 'Тип', type: 'select', options: ['Гаражный бокс', 'Машино-место', 'Парковка'] },
        { name: 'area', label: 'Площадь, м²', type: 'number', min: 1, placeholder: '24' },
        { name: 'boxNumber', label: 'Номер бокса', type: 'text', placeholder: '125' },
        { name: 'hasPit', label: 'Смотровая яма', type: 'select', options: ['Есть', 'Нет'] },
        { name: 'hasElectricity', label: 'Электричество', type: 'select', options: ['Есть', 'Нет'] }
      ]
    }
  };

  // Получить SVG иконку для типа
  function getTypeIcon(typeId) {
    return TYPE_ICONS[typeId] || TYPE_ICONS.flat;
  }

  // Получить UI иконку с оберткой
  function icon(name, className = '') {
    const svg = UI_ICONS[name] || '';
    return `<span class="ui-icon ${className}">${svg}</span>`;
  }

  const BANKS = [
    'Сбербанк', 'Банк ДОМ.РФ', 'ВТБ', 'Альфа-Банк', 'Газпромбанк',
    'Райффайзенбанк', 'Т-Банк', 'ПСБ', 'Совкомбанк', 'Росбанк',
    'Частный заказчик'
  ];

  const PURPOSES = [
    'Ипотека / залог', 'Купля-продажа', 'Лизинг', 'Страхование',
    'Суд / оспаривание', 'Наследство', 'Иное'
  ];

  const STATUS = {
    new:        { label: 'Новый',       badge: 'new' },
    inspection: { label: 'На осмотре',  badge: 'inspection' },
    report:     { label: 'К отчёту',    badge: 'report' },
    sent:       { label: 'Отправлен',   badge: 'sent' },
    done:       { label: 'Завершён',    badge: 'done' }
  };
  const FLOW = ['new', 'inspection', 'report', 'sent', 'done'];
  const FLOW_SHORT = ['Новый', 'Осмотр', 'Отчёт', 'Отправка', 'Готово'];

  const APPROACHES = ['Сравнительный', 'Затратный', 'Доходный'];

  const REGIONS = [
    { id: 'msk',  label: 'Москва',            m2: 285000 },
    { id: 'spb',  label: 'Санкт-Петербург',   m2: 195000 },
    { id: 'mo',   label: 'Московская обл.',   m2: 155000 },
    { id: 'soch', label: 'Сочи',              m2: 205000 },
    { id: 'kzn',  label: 'Казань',            m2: 175000 },
    { id: 'vld',  label: 'Владивосток',       m2: 165000 },
    { id: 'ekb',  label: 'Екатеринбург',      m2: 128000 },
    { id: 'nn',   label: 'Нижний Новгород',   m2: 132000 },
    { id: 'klg',  label: 'Калининград',       m2: 130000 },
    { id: 'krd',  label: 'Краснодар',         m2: 122000 },
    { id: 'tmn',  label: 'Тюмень',            m2: 120000 },
    { id: 'nsk',  label: 'Новосибирск',       m2: 115000 },
    { id: 'rnd',  label: 'Ростов-на-Дону',    m2: 115000 },
    { id: 'ufa',  label: 'Уфа',               m2: 110000 },
    { id: 'smr',  label: 'Самара',            m2: 105000 },
    { id: 'oth',  label: 'Другой регион',     m2: 90000 }
  ];

  const CAR_CLASSES = [
    { id: 'econom',  label: 'Эконом (компакт)',      base: 1400000 },
    { id: 'middle',  label: 'Средний класс (седан)', base: 2600000 },
    { id: 'suv',     label: 'Кроссовер / SUV',       base: 3400000 },
    { id: 'biz',     label: 'Бизнес-класс',          base: 4800000 },
    { id: 'premium', label: 'Премиум',               base: 8500000 },
    { id: 'lcv',     label: 'Лёгкий коммерческий',   base: 3000000 },
    { id: 'truck',   label: 'Грузовой',              base: 7500000 }
  ];

  const MAX_PHOTOS = 20;

  /* ---------- Хранилище ---------- */

  const DB_KEY = 'ocenim.db.v1';
  let storageBroken = false;

  function defaults() {
    return {
      v: 1,
      profile: { name: '', org: '', sro: '', phone: '', region: 'msk' },
      settings: { theme: 'auto' },
      seq: { order: 1, report: 1 },
      orders: [],
      inspections: [],
      reports: []
    };
  }

  function load() {
    try {
      const raw = localStorage.getItem(DB_KEY);
      if (!raw) return defaults();
      const parsed = JSON.parse(raw);
      return Object.assign(defaults(), parsed);
    } catch (e) {
      return defaults();
    }
  }

  let db = load();

  function save() {
    try {
      localStorage.setItem(DB_KEY, JSON.stringify(db));
      storageBroken = false;
    } catch (e) {
      if (!storageBroken) {
        storageBroken = true;
        toast('Хранилище переполнено. Удалите лишние фото или экспортируйте данные.');
      }
    }
  }

  /* ---------- Фотохранилище (IndexedDB) ----------
     Снимки лежат в IndexedDB, в localStorage — только метаданные.
     photoCache держит dataURL в памяти, чтобы рендер оставался синхронным.
     Если IndexedDB недоступна, фото хранится прямо в записи осмотра. */

  const PHOTO_DB = 'ocenim.photos';
  let idb = null;
  let idbAvailable = false; // флаг доступности IndexedDB для фото
  const photoCache = new Map();

  function idbOpen() {
    return new Promise((resolve) => {
      if (!('indexedDB' in window)) {
        console.warn('[OcenIm] IndexedDB не поддерживается браузером');
        resolve(null);
        return;
      }
      const req = indexedDB.open(PHOTO_DB, 1);
      req.onupgradeneeded = () => { req.result.createObjectStore('photos', { keyPath: 'id' }); };
      req.onsuccess = () => resolve(req.result);
      req.onerror = (e) => {
        console.error('[OcenIm] Ошибка открытия IndexedDB:', e.target.error);
        resolve(null);
      };
      req.onblocked = () => {
        console.warn('[OcenIm] IndexedDB заблокирована другой вкладкой');
        resolve(null);
      };
    });
  }

  function idbPut(rec) {
    return new Promise((resolve) => {
      if (!idb) { resolve(false); return; }
      try {
        const tx = idb.transaction('photos', 'readwrite');
        tx.objectStore('photos').put(rec);
        tx.oncomplete = () => resolve(true);
        tx.onerror = () => resolve(false);
      } catch (e) { resolve(false); }
    });
  }

  function idbDel(id) {
    if (!idb) return;
    try { idb.transaction('photos', 'readwrite').objectStore('photos').delete(id); } catch (e) {}
  }

  function idbClear() {
    return new Promise((resolve) => {
      if (!idb) { resolve(); return; }
      try {
        const tx = idb.transaction('photos', 'readwrite');
        tx.objectStore('photos').clear();
        tx.oncomplete = () => resolve();
        tx.onerror = () => resolve();
      } catch (e) { resolve(); }
    });
  }

  async function initPhotos() {
    idb = await idbOpen();
    idbAvailable = !!idb;
    if (idb) {
      const all = await new Promise((resolve) => {
        try {
          const req = idb.transaction('photos').objectStore('photos').getAll();
          req.onsuccess = () => resolve(req.result || []);
          req.onerror = (e) => {
            console.error('[OcenIm] Ошибка загрузки фото:', e.target.error);
            resolve([]);
          };
        } catch (e) {
          console.error('[OcenIm] Исключение при загрузке фото:', e);
          resolve([]);
        }
      });
      all.forEach((r) => photoCache.set(r.id, r.data));
    }
    // Миграция фото старого формата (v1.0 хранила их в localStorage)
    let migrated = false;
    for (const insp of db.inspections) {
      for (const p of (insp.photos || [])) {
        if (p.data && idb) {
          photoCache.set(p.id, p.data);
          await idbPut({ id: p.id, data: p.data });
          delete p.data;
          migrated = true;
        }
      }
    }
    if (migrated) save();
  }

  function photoSrc(p) {
    return photoCache.get(p.id) || p.data || '';
  }

  function dropPhotos(ids) {
    ids.forEach((id) => { photoCache.delete(id); idbDel(id); });
  }

  /* ---------- Проверка качества фото (резкость и освещённость) ---------- */

  function analyzePhoto(dataUrl) {
    return new Promise((resolve) => {
      const img = new Image();
      img.onload = () => {
        let result = { dark: false, blurry: false };
        try {
          const S = 160;
          const scale = Math.min(1, S / Math.max(img.width, img.height));
          const w = Math.max(3, Math.round(img.width * scale));
          const h = Math.max(3, Math.round(img.height * scale));
          const canvas = document.createElement('canvas');
          canvas.width = w; canvas.height = h;
          const ctx = canvas.getContext('2d');
          ctx.drawImage(img, 0, 0, w, h);
          const d = ctx.getImageData(0, 0, w, h).data;
          const g = new Float32Array(w * h);
          let sum = 0;
          for (let k = 0; k < w * h; k++) {
            const y = 0.299 * d[k * 4] + 0.587 * d[k * 4 + 1] + 0.114 * d[k * 4 + 2];
            g[k] = y; sum += y;
          }
          const mean = sum / (w * h);
          // Резкость — дисперсия лапласиана: у смазанных кадров она низкая
          let ls = 0, lq = 0, n = 0;
          for (let y = 1; y < h - 1; y++) {
            for (let x = 1; x < w - 1; x++) {
              const k = y * w + x;
              const L = g[k - 1] + g[k + 1] + g[k - w] + g[k + w] - 4 * g[k];
              ls += L; lq += L * L; n++;
            }
          }
          const lapVar = n ? (lq / n - (ls / n) * (ls / n)) : 0;
          result = { dark: mean < 55, blurry: lapVar < 60 };
        } catch (e) {
          // используем default result
        }
        // Очистка памяти
        img.src = '';
        resolve(result);
      };
      img.onerror = () => {
        img.src = '';
        resolve({ dark: false, blurry: false });
      };
      img.src = dataUrl;
    });
  }

  /* ---------- Утилиты ---------- */

  const $ = (sel, root) => (root || document).querySelector(sel);

  function esc(s) {
    return String(s == null ? '' : s)
      .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;').replace(/'/g, '&#39;');
  }

  function uid() {
    return (crypto.randomUUID ? crypto.randomUUID() : 'id-' + Date.now() + '-' + Math.random().toString(36).slice(2));
  }

  function debounce(fn, ms) {
    let timer = null;
    return function(...args) {
      clearTimeout(timer);
      timer = setTimeout(() => fn.apply(this, args), ms);
    };
  }

  function fmtMoney(n) {
    if (n == null || isNaN(n)) return '—';
    return Math.round(Number(n)).toLocaleString('ru-RU') + ' ₽';
  }

  function fmtDate(ts) {
    if (!ts) return '—';
    return new Date(ts).toLocaleDateString('ru-RU', { day: '2-digit', month: '2-digit', year: 'numeric' });
  }

  function fmtDateTime(ts) {
    if (!ts) return '—';
    return new Date(ts).toLocaleString('ru-RU', { day: '2-digit', month: '2-digit', year: 'numeric', hour: '2-digit', minute: '2-digit' });
  }

  function toast(msg) {
    const root = $('#toast-root');
    const el = document.createElement('div');
    el.className = 'toast';
    el.textContent = msg;
    root.appendChild(el);
    while (root.children.length > 3) root.firstChild.remove();
    setTimeout(() => el.remove(), 2800);
  }

  const byId = (arr, id) => arr.find((x) => x.id === id);
  const orderOf = (x) => byId(db.orders, x.orderId);
  const inspOf = (o) => (o && o.inspectionId ? byId(db.inspections, o.inspectionId) : null);
  const reportOf = (o) => (o && o.reportId ? byId(db.reports, o.reportId) : null);

  function nextNum(kind) {
    const year = new Date().getFullYear();
    const n = db.seq[kind]++;
    const prefix = kind === 'order' ? 'ОЦ' : 'ОТ';
    return prefix + '-' + year + '-' + String(n).padStart(4, '0');
  }

  /* ---------- Состояние интерфейса ---------- */

  const state = {
    tab: 'home',
    ordersFilter: 'all',
    ordersQuery: '',
    runInspection: null,   // id осмотра, открытого на весь экран
    deferredPrompt: null,
    calcType: 'flat',
    swReady: false
  };

  const isIOS = /iphone|ipad|ipod/i.test(navigator.userAgent) ||
    (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);

  function isStandalone() {
    return window.matchMedia('(display-mode: standalone)').matches || window.navigator.standalone === true;
  }

  /* ---------- Тема ---------- */

  function applyTheme() {
    const t = db.settings.theme || 'auto';
    if (t === 'auto') document.documentElement.removeAttribute('data-theme');
    else document.documentElement.setAttribute('data-theme', t);
  }

  /* ---------- Рендер ---------- */

  function render(opts) {
    const keepScroll = opts && opts.keepScroll;
    const y = window.scrollY;

    document.querySelectorAll('.tabbar__btn').forEach((b) => {
      b.classList.toggle('is-active', b.dataset.tab === state.tab);
      b.setAttribute('aria-current', b.dataset.tab === state.tab ? 'page' : 'false');
    });

    const view = $('#view');
    switch (state.tab) {
      case 'home':    view.innerHTML = viewHome(); break;
      case 'orders':  view.innerHTML = viewOrders(); break;
      case 'inspect': view.innerHTML = state.runInspection ? viewInspectionRun() : viewInspections(); break;
      case 'reports': view.innerHTML = viewReports(); break;
      case 'more':    view.innerHTML = viewMore(); break;
    }

    if (keepScroll) window.scrollTo(0, y); else window.scrollTo(0, 0);
  }

  /* ===== Главная ===== */

  function installBanner() {
    if (isStandalone()) return '';
    if (state.deferredPrompt) {
      return `<div class="banner">
        <div class="banner__text">
          <div class="banner__title">Установите «Оценим»</div>
          <div class="banner__sub">Значок на экране «Домой», работа офлайн</div>
        </div>
        <button class="btn btn--accent" style="width:auto" data-action="install-app">Установить</button>
      </div>`;
    }
    if (isIOS) {
      return `<div class="banner">
        <div class="banner__text">
          <div class="banner__title">Добавьте на экран «Домой»</div>
          <div class="banner__sub">Приложение будет открываться без браузера</div>
        </div>
        <button class="btn btn--accent" style="width:auto" data-action="ios-help">Как?</button>
      </div>`;
    }
    return '';
  }

  function getGreeting() {
    const hour = new Date().getHours();
    if (hour >= 5 && hour < 12) return 'Доброе утро';
    if (hour >= 12 && hour < 17) return 'Добрый день';
    if (hour >= 17 && hour < 22) return 'Добрый вечер';
    return 'Доброй ночи';
  }

  function viewHome() {
    const active = db.orders.filter((o) => ['new', 'inspection', 'report'].includes(o.status)).length;
    const sent = db.orders.filter((o) => o.status === 'sent').length;
    const done = db.orders.filter((o) => o.status === 'done').length;
    const recent = [...db.orders].sort((a, b) => b.createdAt - a.createdAt).slice(0, 3);
    const name = (db.profile.name || '').split(' ')[0];
    const totalValue = db.reports.reduce((sum, r) => sum + (r.marketValue || 0), 0);

    return `
      <div class="stack">
        ${installBanner()}

        <!-- Приветственная карточка -->
        <div class="welcome-card">
          <div class="welcome-card__greeting">${getGreeting()}</div>
          <div class="welcome-card__name">${name ? esc(name) : 'Оценщик'}</div>
          <div class="welcome-card__tagline">Ваш персональный помощник в оценке имущества</div>
        </div>

        <!-- Статистика -->
        <div class="stats">
          <div class="stat">
            <span class="stat__icon">${icon('clipboard')}</span>
            <div class="stat__num">${active}</div>
            <div class="stat__label">В работе</div>
          </div>
          <div class="stat">
            <span class="stat__icon">${icon('send')}</span>
            <div class="stat__num">${sent}</div>
            <div class="stat__label">Отправлено</div>
          </div>
          <div class="stat">
            <span class="stat__icon">${icon('checkCircle')}</span>
            <div class="stat__num">${done}</div>
            <div class="stat__label">Завершено</div>
          </div>
        </div>

        <!-- Быстрые действия -->
        <div>
          <div class="h2">Быстрые действия</div>
          <div class="quick">
            <button class="quick__btn" data-action="new-order">
              <span class="quick__icon">${icon('edit')}</span>
              <div class="quick__text">Новый заказ<span>Создать оценку</span></div>
            </button>
            <button class="quick__btn" data-action="new-inspection">
              <span class="quick__icon">${icon('camera')}</span>
              <div class="quick__text">Осмотр<span>Начать съёмку</span></div>
            </button>
            <button class="quick__btn" data-action="calc-open">
              <span class="quick__icon">${icon('calc')}</span>
              <div class="quick__text">Калькулятор<span>Экспресс-оценка</span></div>
            </button>
            <button class="quick__btn" data-action="nav" data-tab="reports">
              <span class="quick__icon">${icon('document')}</span>
              <div class="quick__text">Отчёты<span>${db.reports.length} документов</span></div>
            </button>
          </div>
        </div>

        <!-- Последние заказы или онбординг -->
        <div>
          ${recent.length ? `
            <div class="h2">Последние заказы</div>
            ${recent.map(orderCard).join('')}
            <button class="btn btn--ghost" style="margin-top:10px" data-action="nav" data-tab="orders">Все заказы</button>
          ` : `
            <div class="card" style="text-align:center;padding:24px 16px">
              <div style="font-size:18px;font-weight:700;margin-bottom:8px">Как пользоваться?</div>
              <div style="font-size:13px;color:var(--text-2);line-height:1.5;margin-bottom:16px">
                <b>1.</b> Создайте заказ на оценку<br>
                <b>2.</b> Проведите осмотр с фото<br>
                <b>3.</b> Сформируйте и отправьте отчёт
              </div>
              <div class="btnrow">
                <button class="btn" data-action="seed-demo">Демо-данные</button>
                <button class="btn btn--primary" data-action="new-order">${icon('plus')} Новый заказ</button>
              </div>
            </div>
          `}
        </div>
      </div>`;
  }

  /* ===== Заказы ===== */

  function orderCard(o) {
    const t = TYPES[o.type] || TYPES.flat;
    const st = STATUS[o.status];
    return `
      <div class="card card--tap order-card" data-action="open-order" data-id="${o.id}" role="button" tabindex="0">
        <div class="order-card__icon order-card__icon--${o.type}">${getTypeIcon(o.type)}</div>
        <div class="order-card__body">
          <div class="order-card__top">
            <span class="order-card__num">${esc(o.num)}</span>
            <span class="order-card__num">${fmtDate(o.createdAt)}</span>
          </div>
          <div class="order-card__title">${esc(o.title)}</div>
          <div class="order-card__sub">${icon('pin')} ${esc(o.address || t.label)}</div>
          <div class="order-card__foot">
            <span class="badge badge--${st.badge}">${st.label}</span>
            <span class="small muted nowrap">${o.bank || ''}</span>
          </div>
        </div>
      </div>`;
  }

  function ordersListHTML() {
    const q = state.ordersQuery.trim().toLowerCase();
    const list = [...db.orders]
      .filter((o) => state.ordersFilter === 'all' || o.status === state.ordersFilter)
      .filter((o) => !q || [o.num, o.title, o.address, o.client, o.bank, o.purpose]
        .some((f) => String(f || '').toLowerCase().includes(q)))
      .sort((a, b) => b.createdAt - a.createdAt);
    return list.length
      ? list.map(orderCard).join('')
      : `<div class="card empty"><div class="empty__icon">${icon('clipboard')}</div><div>${q ? 'Ничего не найдено' : 'Нет заказов в этом статусе'}</div></div>`;
  }

  function viewOrders() {
    const filters = [['all', 'Все'], ...FLOW.map((s) => [s, STATUS[s].label])];
    return `
      <div class="h1">Заказы</div>
      <div class="field" style="margin-bottom:8px">
        <input id="orders-search" type="search" value="${esc(state.ordersQuery)}"
               placeholder="Объект, адрес, заказчик, банк…" aria-label="Поиск по заказам">
      </div>
      <div class="chiprow">
        ${filters.map(([id, label]) =>
          `<button class="chip ${state.ordersFilter === id ? 'is-active' : ''}" data-action="filter-orders" data-filter="${id}">${label}</button>`
        ).join('')}
      </div>
      <div class="stack" id="orders-list">${ordersListHTML()}</div>
      <button class="fab" data-action="new-order" aria-label="Новый заказ">＋</button>`;
  }

  /* ===== Осмотры ===== */

  function inspCard(i) {
    const o = orderOf(i);
    if (!o) return '';
    const t = TYPES[o.type] || TYPES.flat;
    const total = i.items.length;
    const filled = i.items.filter((x) => x.val).length;
    const defects = i.items.filter((x) => x.val === 'defect').length;
    return `
      <div class="card card--tap order-card" data-action="open-inspection" data-id="${i.id}" role="button" tabindex="0">
        <div class="order-card__icon">${t.icon}</div>
        <div class="order-card__body">
          <div class="order-card__top">
            <span class="order-card__num">${esc(o.num)}</span>
            <span class="order-card__num">${i.finishedAt ? fmtDate(i.finishedAt) : 'в процессе'}</span>
          </div>
          <div class="order-card__title">${esc(o.title)}</div>
          <div class="order-card__sub">Пунктов: ${filled}/${total} · Дефектов: ${defects} · Фото: ${i.photos.length}</div>
          <div class="order-card__foot">
            <span class="badge ${i.finishedAt ? 'badge--done' : 'badge--inspection'}">${i.finishedAt ? 'Завершён' : 'Идёт осмотр'}</span>
          </div>
        </div>
      </div>`;
  }

  function viewInspections() {
    const act = db.inspections.filter((i) => !i.finishedAt).sort((a, b) => b.createdAt - a.createdAt);
    const fin = db.inspections.filter((i) => i.finishedAt).sort((a, b) => b.finishedAt - a.finishedAt);
    return `
      <div class="h1">Осмотры</div>
      <div class="stack">
        <button class="btn btn--primary" data-action="new-inspection">${icon('camera')} Новый осмотр</button>
        ${act.length ? `<div class="list-divider">Активные</div>` + act.map(inspCard).join('') : ''}
        ${fin.length ? `<div class="list-divider">Завершённые</div>` + fin.map(inspCard).join('') : ''}
        ${!act.length && !fin.length
          ? `<div class="card empty"><div class="empty__icon">${icon('camera')}</div><div>Осмотров пока нет.<br>Осмотр создаётся из заказа — с чек-листом под тип имущества, фотофиксацией и геометкой.</div></div>`
          : ''}
      </div>`;
  }

  function triBtn(idx, val, current, symbol, cls, title) {
    return `<button data-action="insp-set" data-idx="${idx}" data-val="${val}" class="${current === val ? cls : ''}" title="${title}" aria-label="${title}">${symbol}</button>`;
  }

  function viewInspectionRun() {
    const i = byId(db.inspections, state.runInspection);
    if (!i) { state.runInspection = null; return viewInspections(); }
    const o = orderOf(i);
    if (!o) { state.runInspection = null; return viewInspections(); }
    const t = TYPES[o.type] || TYPES.flat;
    const filled = i.items.filter((x) => x.val).length;
    const pct = Math.round((filled / i.items.length) * 100);
    const ro = !!i.finishedAt; // осмотр завершён — только просмотр

    return `
      <div class="stack">
        <div class="btnrow">
          <button class="btn btn--ghost" style="flex:0 0 auto" data-action="back-inspections">← Назад</button>
          <div style="flex:1"></div>
          ${ro ? `<button class="btn btn--ghost" style="flex:0 0 auto" data-action="insp-reopen" data-id="${i.id}">Возобновить</button>` : ''}
        </div>

        <div class="card">
          <div class="order-card">
            <div class="order-card__icon">${getTypeIcon(o.type)}</div>
            <div class="order-card__body">
              <div class="order-card__num">${esc(o.num)} · ${t.label}</div>
              <div class="order-card__title">${esc(o.title)}</div>
              <div class="order-card__sub">${esc(o.address || '')}</div>
            </div>
          </div>
          <div style="margin-top:12px" class="progressbar"><div style="width:${pct}%"></div></div>
          <div class="small muted" style="margin-top:6px">Заполнено ${filled} из ${i.items.length} · ${ro ? 'Осмотр завершён ' + fmtDateTime(i.finishedAt) : 'Начат ' + fmtDateTime(i.createdAt)}</div>
        </div>

        <div class="card">
          <div class="h2" style="margin-top:0">${icon('pin')} Геопозиция</div>
          ${i.geo
            ? `<div class="small">Зафиксирована: <b>${i.geo.lat.toFixed(5)}, ${i.geo.lon.toFixed(5)}</b> (±${Math.round(i.geo.acc)} м)<br>
               <span class="muted">${fmtDateTime(i.geo.ts)}</span></div>`
            : `<div class="small muted">Геометка подтверждает, что осмотр выполнен по адресу объекта.</div>`}
          ${ro ? '' : `<button class="btn" style="margin-top:10px" data-action="insp-geo">${i.geo ? 'Обновить геометку' : 'Зафиксировать геопозицию'}</button>`}
        </div>

        <div class="card">
          <div class="h2" style="margin-top:0">${icon('clipboard')} Чек-лист осмотра</div>
          <div class="small muted" style="margin-bottom:6px">${icon('check')} — в норме, ${icon('warning')} — дефект, «—» — не применимо</div>
          ${i.items.map((item, idx) => `
            <div class="check-item">
              <div class="check-item__label">
                ${esc(item.label)}
                ${item.val === 'defect' && !ro ? `
                  <input data-insp-note="${idx}" value="${esc(item.note)}" placeholder="Опишите дефект…"
                    style="margin-top:6px;width:100%;padding:8px;border:1px solid var(--line);border-radius:9px;background:var(--surface-2);color:inherit;font-size:13px">` : ''}
                ${item.note && (ro || item.val !== 'defect') ? `<div class="check-item__note">${icon('warning')} ${esc(item.note)}</div>` : ''}
              </div>
              ${ro
                ? `<span class="badge ${item.val === 'ok' ? 'badge--done' : item.val === 'defect' ? 'badge--inspection' : 'badge--ghost'}">${item.val === 'ok' ? 'Норма' : item.val === 'defect' ? 'Дефект' : item.val === 'na' ? 'Н/п' : '—'}</span>`
                : `<div class="tri">
                    ${triBtn(idx, 'ok', item.val, icon('check'), 'is-ok', 'В норме')}
                    ${triBtn(idx, 'defect', item.val, icon('warning'), 'is-defect', 'Дефект')}
                    ${triBtn(idx, 'na', item.val, '–', 'is-na', 'Не применимо')}
                  </div>`}
            </div>`).join('')}
        </div>

        <div class="card">
          <div class="h2" style="margin-top:0">${icon('photo')} Фотофиксация <span class="muted small">(${i.photos.length}/${MAX_PHOTOS})</span></div>
          <div class="photo-grid">
            ${i.photos.map((p) => {
              const src = photoSrc(p);
              const fl = p.flags || {};
              const flagText = (fl.blurry ? 'Возможно, нечёткое. ' : '') + (fl.dark ? 'Слишком тёмное.' : '');
              return `
              <div class="photo">
                ${src ? `<img src="${src}" alt="Фото осмотра">` : `<div class="photo__missing">${icon('photo')}</div>`}
                ${fl.blurry || fl.dark ? `<span class="photo__flag" title="${flagText}">${fl.blurry ? 'B' : ''}${fl.dark ? 'D' : ''}</span>` : ''}
                ${ro ? '' : `<button class="photo__del" data-action="remove-photo" data-pid="${p.id}" aria-label="Удалить фото">${icon('x')}</button>`}
              </div>`;
            }).join('')}
            ${!ro && i.photos.length < MAX_PHOTOS
              ? `<label class="photo photo--add" for="photo-input"><span>${icon('camera')}</span><span>Добавить</span></label>
                 <input type="file" id="photo-input" accept="image/*" multiple class="visually-hidden">`
              : ''}
          </div>
          <div class="hint small muted" style="margin-top:8px">Снимки сжимаются, проверяются на резкость и освещённость (B — нечёткое, D — тёмное) и хранятся на устройстве.</div>
        </div>

        <div class="card">
          <div class="h2" style="margin-top:0">Заключение по осмотру</div>
          ${ro
            ? `<div class="small">${esc(i.conclusion) || '<span class="muted">Без заключения</span>'}</div>`
            : `<textarea id="insp-conclusion" placeholder="Общее состояние объекта, выявленные особенности…"
                 style="width:100%;min-height:80px;padding:10px;border:1px solid var(--line);border-radius:12px;background:var(--surface-2);color:inherit;font:inherit">${esc(i.conclusion)}</textarea>`}
        </div>

        ${ro
          ? `<button class="btn btn--primary" data-action="open-order" data-id="${o.id}">Перейти к заказу →</button>`
          : `<button class="btn btn--primary" data-action="insp-finish">${icon('checkCircle')} Завершить осмотр</button>`}
      </div>`;
  }

  /* ===== Отчёты ===== */

  function reportCard(r) {
    const o = orderOf(r);
    return `
      <div class="card card--tap order-card" data-action="open-report" data-id="${r.id}" role="button" tabindex="0">
        <div class="order-card__icon order-card__icon--report">${icon('document')}</div>
        <div class="order-card__body">
          <div class="order-card__top">
            <span class="order-card__num">${esc(r.num)}</span>
            <span class="order-card__num">${fmtDate(r.createdAt)}</span>
          </div>
          <div class="order-card__title">${esc(o ? o.title : 'Объект удалён')}</div>
          <div class="order-card__sub">Рыночная стоимость: <b>${fmtMoney(r.marketValue)}</b></div>
          <div class="order-card__foot">
            <span>
              <span class="badge ${r.signed ? 'badge--done' : 'badge--ghost'}">${r.signed ? icon('sign') + ' Подписан' : 'Черновик'}</span>
              ${r.sentAt ? `<span class="badge badge--sent">Отправлен</span>` : ''}
            </span>
          </div>
        </div>
      </div>`;
  }

  function viewReports() {
    const list = [...db.reports].sort((a, b) => b.createdAt - a.createdAt);
    return `
      <div class="h1">Отчёты об оценке</div>
      <div class="stack">
        <button class="btn btn--primary" data-action="pick-report-order">${icon('document')} Новый отчёт</button>
        ${list.length
          ? list.map(reportCard).join('')
          : `<div class="card empty"><div class="empty__icon">${icon('document')}</div><div>Отчётов пока нет.<br>Отчёт формируется по заказу: итоговая стоимость, подпись (демо-УКЭП) и отправка в банк.</div></div>`}
      </div>`;
  }

  /* ===== Ещё ===== */

  function viewMore() {
    const p = db.profile;
    const theme = db.settings.theme || 'auto';
    return `
      <div class="h1">Ещё</div>
      <div class="stack">

        <div class="card">
          <div class="h2" style="margin-top:0">${icon('user')} Профиль оценщика</div>
          <form data-form="profile">
            <div class="field"><label>ФИО</label><input name="name" value="${esc(p.name)}" placeholder="Иванова Анна Сергеевна"></div>
            <div class="field"><label>Организация</label><input name="org" value="${esc(p.org)}" placeholder="ООО «Оценим»"></div>
            <div class="field-row">
              <div class="field"><label>Членство в СРО</label><input name="sro" value="${esc(p.sro)}" placeholder="СРО «РОО» № 000-0000"></div>
              <div class="field"><label>Телефон</label><input name="phone" value="${esc(p.phone)}" placeholder="+7 900 000-00-00"></div>
            </div>
            <div class="field"><label>Регион по умолчанию</label>
              <select name="region">${REGIONS.map((r) => `<option value="${r.id}" ${p.region === r.id ? 'selected' : ''}>${r.label}</option>`).join('')}</select>
            </div>
            <button class="btn btn--primary" type="submit">Сохранить профиль</button>
          </form>
        </div>

        <div class="card">
          <div class="h2" style="margin-top:0">${icon('sun')} Тема оформления</div>
          <div class="seg">
            ${[['auto', 'Авто'], ['light', 'Светлая'], ['dark', 'Тёмная']].map(([v, l]) =>
              `<button data-action="theme-set" data-theme="${v}" class="${theme === v ? 'is-active' : ''}">${l}</button>`).join('')}
          </div>
        </div>

        <div class="card">
          <div class="h2" style="margin-top:0">${icon('monitor')} Приложение</div>
          ${isStandalone()
            ? `<div class="small">${icon('checkCircle')} Приложение установлено и работает в автономном режиме.</div>`
            : state.deferredPrompt
              ? `<button class="btn btn--primary" data-action="install-app">Установить на экран «Домой»</button>`
              : `<div class="small muted" style="margin-bottom:10px">Откройте сайт в браузере телефона и добавьте его на экран «Домой» — «Оценим» станет полноценным приложением.</div>
                 <button class="btn" data-action="ios-help">Инструкция по установке</button>`}
          <div class="kv" style="margin-top:12px"><span>Версия</span><b>${APP_VERSION}</b></div>
          <div class="kv"><span>Офлайн-режим</span><b>${state.swReady ? 'активен ' + icon('checkCircle') : 'подготовка…'}</b></div>
          <div class="kv"><span>Соединение</span><b>${navigator.onLine ? 'онлайн' : 'офлайн'}</b></div>
        </div>

        <div class="card">
          <div class="h2" style="margin-top:0">${icon('database')} Данные</div>
          <div class="small muted" style="margin-bottom:10px">Все данные хранятся только на вашем устройстве.</div>
          <div class="stack">
            <button class="btn" data-action="seed-demo">Загрузить демо-данные</button>
            <div class="btnrow">
              <button class="btn" data-action="export-data">${icon('download')} Экспорт</button>
              <button class="btn" data-action="import-click">${icon('upload')} Импорт</button>
            </div>
            <input type="file" id="import-file" accept="application/json,.json" class="visually-hidden">
            <button class="btn btn--danger" data-action="wipe-data">${icon('trash')} Очистить все данные</button>
          </div>
        </div>

        <div class="card">
          <div class="h2" style="margin-top:0">${icon('info')} О приложении</div>
          <div class="small muted">
            «Оценим» — рабочее место оценщика в телефоне: заказы на оценку, осмотры имущества
            с чек-листами, фото и геометкой, отчёты с подписью и отправкой в банк, а также
            экспресс-калькулятор стоимости. Вдохновлено сервисами «Мобильный Оценщик» (ocenka.mobi)
            и «Комиссар Онлайн» (komissar-online.ru). Демо-версия: подпись УКЭП и отправка
            в банк имитируются, расчёты калькулятора — ориентировочные.
          </div>
        </div>
      </div>`;
  }

  /* ---------- Шторки (bottom sheets) ---------- */

  function openSheet(title, bodyHTML, afterOpen) {
    const root = $('#sheet-root');
    root.innerHTML = `
      <div class="sheet-overlay" data-overlay>
        <div class="sheet" role="dialog" aria-modal="true" aria-label="${esc(title)}">
          <div class="sheet__head">
            <div class="sheet__title">${esc(title)}</div>
            <button class="sheet__close" data-action="close-sheet" aria-label="Закрыть">${icon('x')}</button>
          </div>
          <div class="sheet__body">${bodyHTML}</div>
        </div>
      </div>`;
    const overlay = root.firstElementChild;
    overlay.addEventListener('click', (e) => { if (e.target === overlay) closeSheet(); });
    if (afterOpen) afterOpen(overlay);
  }

  function closeSheet() { $('#sheet-root').innerHTML = ''; }

  function confirmAsk(message, yesLabel) {
    return new Promise((resolve) => {
      const wrap = document.createElement('div');
      wrap.className = 'sheet-overlay';
      wrap.setAttribute('data-confirm', '');
      wrap.style.zIndex = '90';
      wrap.innerHTML = `
        <div class="sheet" style="border-radius:22px;margin:0 14px calc(20px + env(safe-area-inset-bottom));max-width:492px">
          <div class="sheet__body">
            <div style="font-weight:700;margin-bottom:14px">${esc(message)}</div>
            <div class="btnrow">
              <button class="btn" data-no>Отмена</button>
              <button class="btn btn--danger" data-yes>${esc(yesLabel || 'Подтвердить')}</button>
            </div>
          </div>
        </div>`;
      document.body.appendChild(wrap);
      const end = (v) => { wrap.remove(); resolve(v); };
      wrap.addEventListener('click', (e) => {
        if (e.target === wrap) end(false);
        else if (e.target.closest('[data-yes]')) end(true);
        else if (e.target.closest('[data-no]')) end(false);
      });
    });
  }

  /* ===== Форма заказа ===== */

  // Генерация HTML для динамических полей по типу имущества
  function typeFieldsHTML(typeId, specs) {
    const t = TYPES[typeId];
    if (!t || !t.fields) return '';
    specs = specs || {};

    let html = `<div class="type-fields-section" style="margin: 16px 0; padding: 14px; background: var(--surface-2); border-radius: 14px; border: 1px solid var(--line);">
      <div class="type-fields-header" style="display: flex; align-items: center; gap: 10px; margin-bottom: 12px;">
        <span style="font-size: 24px;">${t.icon}</span>
        <span style="font-weight: 700; color: var(--text);">Характеристики ${t.label.toLowerCase()}</span>
      </div>
      <div class="type-fields-grid" style="display: grid; grid-template-columns: 1fr 1fr; gap: 10px;">`;

    t.fields.forEach((f) => {
      const val = specs[f.name] || '';
      if (f.type === 'select') {
        html += `<div class="field" style="margin-bottom: 0;">
          <label>${esc(f.label)}${f.required ? ' *' : ''}</label>
          <select name="spec_${f.name}" ${f.required ? 'required' : ''}>
            <option value="">—</option>
            ${f.options.map((opt) => `<option ${val === opt ? 'selected' : ''}>${esc(opt)}</option>`).join('')}
          </select>
        </div>`;
      } else {
        const attrs = [];
        if (f.type) attrs.push(`type="${f.type}"`);
        if (f.min !== undefined) attrs.push(`min="${f.min}"`);
        if (f.max !== undefined) attrs.push(`max="${f.max}"`);
        if (f.step !== undefined) attrs.push(`step="${f.step}"`);
        if (f.maxlength) attrs.push(`maxlength="${f.maxlength}"`);
        if (f.placeholder) attrs.push(`placeholder="${esc(f.placeholder)}"`);
        if (f.required) attrs.push('required');
        if (f.type === 'number') attrs.push('inputmode="numeric"');

        html += `<div class="field" style="margin-bottom: 0;">
          <label>${esc(f.label)}${f.required ? ' *' : ''}</label>
          <input name="spec_${f.name}" value="${esc(val)}" ${attrs.join(' ')}>
        </div>`;
      }
    });

    html += `</div></div>`;
    return html;
  }

  function openOrderForm(existing) {
    const o = existing || {};
    const title = existing ? 'Редактирование заказа' : 'Новый заказ';
    // Тип определяет чек-лист осмотра, поэтому после начала осмотра он фиксируется
    const typeLocked = !!(existing && existing.inspectionId);
    const today = new Date().toISOString().slice(0, 10);
    const currentType = o.type || 'flat';
    const specs = o.specs || {};
    const currentTypeData = TYPES[currentType];

    // Генерация карточек выбора типа имущества
    const typeCardsHTML = Object.entries(TYPES).map(([id, t]) => `
      <button type="button" class="type-card ${currentType === id ? 'type-card--active' : ''}"
              data-type-select="${id}" style="background: ${t.gradient}" ${typeLocked ? 'disabled' : ''}>
        <div class="type-card__icon">${getTypeIcon(id)}</div>
        <div class="type-card__label">${t.shortLabel}</div>
      </button>
    `).join('');

    openSheet(title, `
      <form data-form="order" ${existing ? `data-edit-id="${existing.id}"` : ''}>
        <div class="field">
          <label>Тип имущества *</label>
          <div class="type-cards-grid" id="type-cards-grid">
            ${typeCardsHTML}
          </div>
          <input type="hidden" name="type" id="order-type-input" value="${currentType}" required>
          ${typeLocked ? `<div class="hint">Тип нельзя изменить: по заказу уже проводится осмотр.</div>` : ''}
        </div>

        <div id="type-fields-container">${typeFieldsHTML(currentType, specs)}</div>

        <div class="field"><label>Название объекта *</label>
          <input name="title" id="order-title-input" required value="${esc(o.title)}" placeholder="${currentTypeData.titlePlaceholder}">
          <div class="hint">Краткое описание для списка заказов</div>
        </div>
        <div class="field"><label>Адрес / место осмотра</label>
          <input name="address" value="${esc(o.address)}" placeholder="Город, улица, дом">
        </div>
        <div class="field-row">
          <div class="field"><label>Заказчик</label><input name="client" value="${esc(o.client)}" placeholder="ФИО или организация"></div>
          <div class="field"><label>Телефон</label><input name="phone" value="${esc(o.phone)}" placeholder="+7 …" inputmode="tel"></div>
        </div>
        <div class="field-row">
          <div class="field"><label>Банк / получатель</label>
            <select name="bank">${BANKS.map((b) => `<option ${o.bank === b ? 'selected' : ''}>${b}</option>`).join('')}</select>
          </div>
          <div class="field"><label>Цель оценки</label>
            <select name="purpose">${PURPOSES.map((b) => `<option ${o.purpose === b ? 'selected' : ''}>${b}</option>`).join('')}</select>
          </div>
        </div>
        <div class="field-row">
          <div class="field"><label>Срок сдачи</label><input type="date" name="deadline" min="${today}" value="${esc(o.deadline)}"></div>
          <div class="field"><label>Ориентир стоимости, ₽</label><input type="number" name="priceHint" min="0" step="1000" value="${o.priceHint || ''}" inputmode="numeric"></div>
        </div>
        <div class="field"><label>Комментарий</label><textarea name="comment" placeholder="Особенности объекта, доступ, контакты…">${esc(o.comment)}</textarea></div>
        <button class="btn btn--primary" type="submit">${existing ? 'Сохранить изменения' : 'Создать заказ'}</button>
      </form>`);
  }

  // Обновление полей при смене типа имущества
  function updateTypeFields(typeId) {
    const container = document.getElementById('type-fields-container');
    if (container) {
      container.innerHTML = typeFieldsHTML(typeId, {});
    }
    // Обновляем placeholder для поля названия
    const titleInput = document.getElementById('order-title-input');
    const typeData = TYPES[typeId];
    if (titleInput && typeData) {
      titleInput.placeholder = typeData.titlePlaceholder;
    }
  }

  // Обработка клика на карточку типа имущества
  function selectTypeCard(typeId) {
    // Обновляем скрытое поле
    const input = document.getElementById('order-type-input');
    if (input) input.value = typeId;

    // Обновляем визуальное состояние карточек
    const cards = document.querySelectorAll('.type-card');
    cards.forEach(card => {
      card.classList.toggle('type-card--active', card.dataset.typeSelect === typeId);
    });

    // Обновляем поля формы
    updateTypeFields(typeId);
  }

  /* ===== Карточка заказа ===== */

  function timelineHTML(status) {
    const idx = FLOW.indexOf(status);
    let dots = '';
    FLOW.forEach((s, k) => {
      dots += `<div class="timeline__dot ${k <= idx ? 'is-done' : ''}">${k <= idx ? icon('check') : k + 1}</div>`;
      if (k < FLOW.length - 1) dots += `<div class="timeline__bar ${k < idx ? 'is-done' : ''}"></div>`;
    });
    return `<div class="timeline">${dots}</div>
      <div class="timeline-labels">${FLOW_SHORT.map((l) => `<span>${l}</span>`).join('')}</div>`;
  }

  function openOrderDetail(id) {
    const o = byId(db.orders, id);
    if (!o) return;
    const t = TYPES[o.type] || TYPES.flat;
    const insp = inspOf(o);
    const rep = reportOf(o);
    const st = STATUS[o.status];

    let primary = '';
    if (o.status === 'new') {
      primary = `<button class="btn btn--primary" data-action="start-inspection" data-id="${o.id}">${icon('camera')} Начать осмотр</button>`;
    } else if (o.status === 'inspection' && insp && !insp.finishedAt) {
      primary = `<button class="btn btn--primary" data-action="open-inspection" data-id="${insp.id}">${icon('camera')} Продолжить осмотр</button>`;
    } else if (o.status === 'report') {
      primary = rep
        ? `<button class="btn btn--primary" data-action="open-report" data-id="${rep.id}">${icon('document')} Открыть отчёт</button>`
        : `<button class="btn btn--primary" data-action="new-report" data-id="${o.id}">${icon('document')} Создать отчёт</button>`;
    } else if (o.status === 'sent') {
      primary = `<button class="btn btn--primary" data-action="complete-order" data-id="${o.id}">${icon('checkCircle')} Завершить заказ</button>`;
    }

    openSheet(o.num, `
      <div class="order-card" style="margin-bottom:12px">
        <div class="order-card__icon">${getTypeIcon(o.type)}</div>
        <div class="order-card__body">
          <div class="order-card__title" style="white-space:normal">${esc(o.title)}</div>
          <div class="order-card__sub" style="white-space:normal">${t.label}</div>
        </div>
        <span class="badge badge--${st.badge}">${st.label}</span>
      </div>
      ${timelineHTML(o.status)}
      <div class="card" style="box-shadow:none">
        <div class="kv"><span>Адрес</span><b>${esc(o.address) || '—'}</b></div>
        <div class="kv"><span>Заказчик</span><b>${esc(o.client) || '—'}</b></div>
        <div class="kv"><span>Телефон</span><b>${esc(o.phone) || '—'}</b></div>
        <div class="kv"><span>Банк / получатель</span><b>${esc(o.bank) || '—'}</b></div>
        <div class="kv"><span>Цель оценки</span><b>${esc(o.purpose) || '—'}</b></div>
        <div class="kv"><span>Срок сдачи</span><b>${o.deadline ? fmtDate(o.deadline) : '—'}</b></div>
        <div class="kv"><span>Ориентир стоимости</span><b>${o.priceHint ? fmtMoney(o.priceHint) : '—'}</b></div>
        <div class="kv"><span>Создан</span><b>${fmtDateTime(o.createdAt)}</b></div>
        ${o.comment ? `<div class="kv"><span>Комментарий</span><b style="text-align:right">${esc(o.comment)}</b></div>` : ''}
      </div>

      <div class="list-divider">Связанные материалы</div>
      <div class="stack">
        ${insp
          ? `<button class="btn" data-action="open-inspection" data-id="${insp.id}">${icon('camera')} Осмотр: ${insp.finishedAt ? 'завершён ' + fmtDate(insp.finishedAt) : 'в процессе'} · фото ${insp.photos.length}</button>`
          : `<div class="small muted">Осмотр ещё не проводился.</div>`}
        ${rep
          ? `<button class="btn" data-action="open-report" data-id="${rep.id}">${icon('document')} Отчёт ${esc(rep.num)} · ${fmtMoney(rep.marketValue)}</button>`
          : (insp && insp.finishedAt ? `<button class="btn" data-action="new-report" data-id="${o.id}">${icon('document')} Создать отчёт</button>` : '')}
      </div>

      <div class="list-divider">Действия</div>
      <div class="stack">
        ${primary}
        <div class="btnrow">
          <button class="btn" data-action="edit-order" data-id="${o.id}">${icon('edit')} Изменить</button>
          <button class="btn btn--danger" data-action="delete-order" data-id="${o.id}">${icon('trash')} Удалить</button>
        </div>
      </div>`);
  }

  /* ===== Выбор заказа для осмотра/отчёта ===== */

  function openInspectionPicker() {
    const eligible = db.orders
      .filter((o) => ['new', 'inspection'].includes(o.status))
      .filter((o) => { const i = inspOf(o); return !i || !i.finishedAt; })
      .sort((a, b) => b.createdAt - a.createdAt);

    openSheet('Осмотр: выберите заказ', eligible.length
      ? `<div class="stack">${eligible.map((o) => {
          const t = TYPES[o.type];
          const i = inspOf(o);
          return `<button class="btn" style="justify-content:flex-start;text-align:left" data-action="${i ? 'open-inspection' : 'start-inspection'}" data-id="${i ? i.id : o.id}">
            ${getTypeIcon(o.type)} <span style="flex:1;min-width:0;overflow:hidden;text-overflow:ellipsis">${esc(o.num)} · ${esc(o.title)}</span>
            <span class="small muted nowrap">${i ? 'продолжить' : 'начать'}</span>
          </button>`;
        }).join('')}</div>`
      : `<div class="empty"><div class="empty__icon">${icon('clipboard')}</div><div>Нет заказов, ожидающих осмотра.<br>Сначала создайте заказ.</div>
         <button class="btn btn--primary" style="margin-top:14px" data-action="new-order">${icon('plus')} Новый заказ</button></div>`);
  }

  function openReportPicker() {
    const eligible = db.orders
      .filter((o) => !o.reportId && o.status !== 'done')
      .sort((a, b) => b.createdAt - a.createdAt);

    openSheet('Отчёт: выберите заказ', eligible.length
      ? `<div class="stack">
          ${eligible.map((o) => {
            const t = TYPES[o.type];
            const i = inspOf(o);
            const ready = i && i.finishedAt;
            return `<button class="btn" style="justify-content:flex-start;text-align:left" data-action="new-report" data-id="${o.id}">
              ${getTypeIcon(o.type)} <span style="flex:1;min-width:0;overflow:hidden;text-overflow:ellipsis">${esc(o.num)} · ${esc(o.title)}</span>
              <span class="small nowrap ${ready ? '' : 'muted'}">${ready ? icon('check') + ' осмотр есть' : 'без осмотра'}</span>
            </button>`;
          }).join('')}
         </div>`
      : `<div class="empty"><div class="empty__icon">${icon('document')}</div><div>Все заказы уже с отчётами.<br>Создайте новый заказ.</div></div>`);
  }

  /* ===== Форма и карточка отчёта ===== */

  function openReportForm(orderId) {
    const o = byId(db.orders, orderId);
    if (!o) return;
    const suggested = o.priceHint || '';
    openSheet('Новый отчёт · ' + o.num, `
      <div class="small muted" style="margin-bottom:12px">${esc(o.title)}${o.address ? ' — ' + esc(o.address) : ''}</div>
      <form data-form="report" data-order-id="${o.id}">
        <div class="field"><label>Подход к оценке</label>
          <select name="approach">${APPROACHES.map((a) => `<option>${a}</option>`).join('')}</select>
        </div>
        <div class="field"><label>Рыночная стоимость, ₽ *</label>
          <input type="number" name="marketValue" required min="1000" step="any" inputmode="numeric"
                 value="${suggested}" placeholder="Напр.: 8 500 000">
          <div class="hint">Подобрать значение поможет калькулятор (кнопка в шапке).</div>
        </div>
        <div class="field"><label>Ликвидационная стоимость</label>
          <input value="автоматически: 85 % от рыночной" disabled>
        </div>
        <div class="field"><label>Срок действия отчёта</label>
          <input value="6 месяцев с даты составления" disabled>
        </div>
        <button class="btn btn--primary" type="submit">Сформировать отчёт</button>
      </form>`);
  }

  function openReportView(id) {
    const r = byId(db.reports, id);
    if (!r) return;
    const o = orderOf(r);
    openSheet('Отчёт ' + r.num, `
      <div class="card" style="box-shadow:none">
        <div class="kv"><span>Объект</span><b>${esc(o ? o.title : '—')}</b></div>
        <div class="kv"><span>Заказ</span><b>${esc(o ? o.num : '—')}</b></div>
        <div class="kv"><span>Подход</span><b>${esc(r.approach)}</b></div>
        <div class="kv"><span>Рыночная стоимость</span><b>${fmtMoney(r.marketValue)}</b></div>
        <div class="kv"><span>Ликвидационная</span><b>${fmtMoney(r.liqValue)}</b></div>
        <div class="kv"><span>Составлен</span><b>${fmtDateTime(r.createdAt)}</b></div>
        <div class="kv"><span>Подпись (УКЭП)</span><b>${r.signed ? icon('sign') + ' подписан ' + fmtDateTime(r.signedAt) : 'нет'}</b></div>
        <div class="kv"><span>Отправка</span><b>${r.sentAt ? icon('send') + ' ' + esc(r.sentTo) + ', ' + fmtDateTime(r.sentAt) : 'не отправлен'}</b></div>
      </div>
      <div class="stack" style="margin-top:12px">
        <button class="btn" data-action="print-report" data-id="${r.id}">${icon('print')} Печать / сохранить в PDF</button>
        ${!r.signed ? `<button class="btn btn--primary" data-action="sign-report" data-id="${r.id}">${icon('sign')} Подписать УКЭП (демо)</button>` : ''}
        ${r.signed && !r.sentAt ? `<button class="btn btn--primary" data-action="send-report" data-id="${r.id}">${icon('send')} Отправить в «${esc(o ? o.bank : 'банк')}» (демо)</button>` : ''}
        <button class="btn btn--danger" data-action="delete-report" data-id="${r.id}">${icon('trash')} Удалить отчёт</button>
      </div>`);
  }

  /* ===== Калькулятор ===== */

  function calcFields() {
    const regOpts = REGIONS.map((r) =>
      `<option value="${r.id}" ${db.profile.region === r.id ? 'selected' : ''}>${r.label}</option>`).join('');

    if (state.calcType === 'flat') {
      return `
        <div class="field"><label>Регион</label><select name="region">${regOpts}</select></div>
        <div class="field-row">
          <div class="field"><label>Площадь, м²</label><input type="number" name="area" required min="8" max="500" step="0.1" value="54" inputmode="decimal"></div>
          <div class="field"><label>Год постройки</label>
            <select name="year">
              <option value="1.06">2015 и новее</option>
              <option value="1" selected>2000–2014</option>
              <option value="0.95">1970–1999</option>
              <option value="0.88">до 1970</option>
            </select>
          </div>
        </div>
        <div class="field-row">
          <div class="field"><label>Этаж</label>
            <select name="floor"><option value="1" selected>Средний</option><option value="0.95">Первый</option><option value="0.97">Последний</option></select>
          </div>
          <div class="field"><label>Состояние</label>
            <select name="condition">
              <option value="1.08">Отличное (евроремонт)</option>
              <option value="1" selected>Хорошее</option>
              <option value="0.92">Среднее</option>
              <option value="0.8">Требует ремонта</option>
            </select>
          </div>
        </div>`;
    }
    if (state.calcType === 'house') {
      return `
        <div class="field"><label>Регион</label><select name="region">${regOpts}</select></div>
        <div class="field-row">
          <div class="field"><label>Площадь дома, м²</label><input type="number" name="area" required min="20" max="1500" value="140" inputmode="decimal"></div>
          <div class="field"><label>Участок, соток</label><input type="number" name="land" required min="0" max="200" step="0.5" value="8" inputmode="decimal"></div>
        </div>
        <div class="field-row">
          <div class="field"><label>Материал стен</label>
            <select name="material">
              <option value="1.1">Кирпич</option>
              <option value="1" selected>Газобетон / блок</option>
              <option value="0.85">Дерево (брус, бревно)</option>
              <option value="0.8">Каркасный</option>
            </select>
          </div>
          <div class="field"><label>Состояние</label>
            <select name="condition">
              <option value="1.08">Отличное</option>
              <option value="1" selected>Хорошее</option>
              <option value="0.9">Среднее</option>
              <option value="0.75">Требует ремонта</option>
            </select>
          </div>
        </div>`;
    }
    // car
    return `
      <div class="field"><label>Класс автомобиля</label>
        <select name="class">${CAR_CLASSES.map((c) => `<option value="${c.base}" ${c.id === 'middle' ? 'selected' : ''}>${c.label}</option>`).join('')}</select>
      </div>
      <div class="field-row">
        <div class="field"><label>Возраст, лет</label><input type="number" name="age" required min="0" max="40" value="4" inputmode="numeric"></div>
        <div class="field"><label>Пробег, км</label><input type="number" name="mileage" required min="0" max="1000000" step="1000" value="60000" inputmode="numeric"></div>
      </div>
      <div class="field"><label>Состояние</label>
        <select name="condition">
          <option value="1.05">Отличное</option>
          <option value="1" selected>Хорошее</option>
          <option value="0.9">Среднее</option>
          <option value="0.75">Плохое / после ДТП</option>
        </select>
      </div>`;
  }

  function openCalc() {
    openSheet('Экспресс-оценка стоимости', `
      <div class="seg" style="margin-bottom:14px">
        ${[['flat', '🏢 Квартира'], ['house', '🏡 Дом'], ['car', '🚗 Авто']].map(([v, l]) =>
          `<button data-action="calc-type" data-type="${v}" class="${state.calcType === v ? 'is-active' : ''}">${l}</button>`).join('')}
      </div>
      <form data-form="calc" id="calc-form">
        <div id="calc-fields">${calcFields()}</div>
        <button class="btn btn--primary" type="submit">Рассчитать</button>
      </form>
      <div id="calc-out" style="margin-top:14px"></div>
      <div class="small muted" style="margin-top:12px">Расчёт ориентировочный (демо-методика по укрупнённым показателям) и не заменяет отчёт об оценке.</div>`);
  }

  function runCalc(form) {
    const f = new FormData(form);
    let value = 0;
    let details = '';

    if (state.calcType === 'flat') {
      const reg = REGIONS.find((r) => r.id === f.get('region')) || REGIONS[0];
      const area = parseFloat(f.get('area')) || 0;
      value = reg.m2 * area * parseFloat(f.get('year')) * parseFloat(f.get('floor')) * parseFloat(f.get('condition'));
      details = `${reg.label} · ${area} м² · базовая цена ${fmtMoney(reg.m2)}/м²`;
    } else if (state.calcType === 'house') {
      const reg = REGIONS.find((r) => r.id === f.get('region')) || REGIONS[0];
      const area = parseFloat(f.get('area')) || 0;
      const land = parseFloat(f.get('land')) || 0;
      const house = reg.m2 * 0.55 * area * parseFloat(f.get('material')) * parseFloat(f.get('condition'));
      const landV = land * reg.m2 * 2.2;
      value = house + landV;
      details = `Дом: ${fmtMoney(house)} · Участок (${land} сот.): ${fmtMoney(landV)}`;
    } else {
      const base = parseFloat(f.get('class')) || 0;
      const age = Math.max(0, parseInt(f.get('age'), 10) || 0);
      const mileage = Math.max(0, parseInt(f.get('mileage'), 10) || 0);
      let v = base;
      for (let y = 1; y <= age; y++) v *= (y <= 3 ? 0.89 : 0.93);
      v = Math.max(v, base * 0.12);
      const norm = age * 15000;
      const over = Math.max(0, mileage - norm);
      const mk = Math.max(0.75, 1 - 0.03 * (over / 15000));
      value = v * mk * parseFloat(f.get('condition'));
      details = `Новый аналог: ${fmtMoney(base)} · возраст ${age} г. · пробег ${mileage.toLocaleString('ru-RU')} км`;
    }

    value = Math.round(value / 1000) * 1000;
    const lo = Math.round(value * 0.93 / 1000) * 1000;
    const hi = Math.round(value * 1.07 / 1000) * 1000;
    const liq = Math.round(value * 0.85 / 1000) * 1000;

    $('#calc-out').innerHTML = `
      <div class="calc-result">
        <div class="small muted">Рыночная стоимость (ориентир)</div>
        <div class="calc-result__value">${fmtMoney(value)}</div>
        <div class="calc-result__range">Диапазон: ${fmtMoney(lo)} — ${fmtMoney(hi)}<br>Ликвидационная (85 %): ${fmtMoney(liq)}</div>
        <div class="small" style="margin-top:8px">${details}</div>
      </div>`;
  }

  /* ===== Инструкция установки (iOS и др.) ===== */

  function openIosHelp() {
    openSheet('Установка на экран «Домой»', `
      <div class="stack">
        <div class="card" style="box-shadow:none">
          <b>iPhone / iPad (Safari)</b>
          <ol class="small" style="margin:8px 0 0;padding-left:18px">
            <li>Нажмите кнопку «Поделиться» <b>⎋</b> (квадрат со стрелкой) внизу экрана;</li>
            <li>Выберите <b>«На экран “Домой”»</b> (Add to Home Screen);</li>
            <li>Нажмите <b>«Добавить»</b> — значок «Оценим» появится на рабочем столе.</li>
          </ol>
        </div>
        <div class="card" style="box-shadow:none">
          <b>Android (Chrome)</b>
          <ol class="small" style="margin:8px 0 0;padding-left:18px">
            <li>Откройте меню браузера <b>⋮</b>;</li>
            <li>Выберите <b>«Установить приложение»</b> или «Добавить на главный экран»;</li>
            <li>Подтвердите установку.</li>
          </ol>
        </div>
        <div class="small muted">После установки приложение открывается в полноэкранном режиме и работает даже без интернета.</div>
      </div>`);
  }

  /* ---------- Печатная форма отчёта ---------- */

  function printReport(id) {
    const r = byId(db.reports, id);
    if (!r) return;
    const o = orderOf(r) || {};
    const t = TYPES[o.type] || { label: '—' };
    const insp = inspOf(o);
    const p = db.profile;

    const inspRows = insp ? insp.items.map((it) => `
      <tr>
        <td>${esc(it.label)}</td>
        <td>${it.val === 'ok' ? 'В норме' : it.val === 'defect' ? 'ДЕФЕКТ' : it.val === 'na' ? 'Не применимо' : 'Не проверялось'}</td>
        <td>${esc(it.note) || '—'}</td>
      </tr>`).join('') : '';

    $('#print-root').innerHTML = `
      <div class="print-doc">
        <h1>ОТЧЁТ ОБ ОЦЕНКЕ № ${esc(r.num)}</h1>
        <div class="print-sub">Дата составления: ${fmtDate(r.createdAt)} · Приложение «Оценим» v${APP_VERSION}</div>

        <h2>1. Общие сведения</h2>
        <table>
          <tr><td style="width:38%">Оценщик</td><td>${esc(p.name) || '—'}</td></tr>
          <tr><td>Организация</td><td>${esc(p.org) || '—'}</td></tr>
          <tr><td>Членство в СРО</td><td>${esc(p.sro) || '—'}</td></tr>
          <tr><td>Заказчик</td><td>${esc(o.client) || '—'}</td></tr>
          <tr><td>Основание</td><td>Заказ ${esc(o.num || '—')} от ${fmtDate(o.createdAt)}</td></tr>
          <tr><td>Цель оценки</td><td>${esc(o.purpose) || '—'}${o.bank && o.bank !== 'Частный заказчик' ? ' (получатель: ' + esc(o.bank) + ')' : ''}</td></tr>
        </table>

        <h2>2. Объект оценки</h2>
        <table>
          <tr><td style="width:38%">Тип имущества</td><td>${t.label}</td></tr>
          <tr><td>Наименование</td><td>${esc(o.title) || '—'}</td></tr>
          <tr><td>Адрес / местоположение</td><td>${esc(o.address) || '—'}</td></tr>
        </table>

        ${insp ? `
        <h2>3. Результаты осмотра</h2>
        <table>
          <tr><td style="width:38%">Дата осмотра</td><td>${fmtDateTime(insp.finishedAt || insp.createdAt)}</td></tr>
          ${insp.geo ? `<tr><td>Геопозиция</td><td>${insp.geo.lat.toFixed(5)}, ${insp.geo.lon.toFixed(5)} (точность ±${Math.round(insp.geo.acc)} м)</td></tr>` : ''}
          <tr><td>Фотоматериалы</td><td>${insp.photos.length} шт.</td></tr>
          ${insp.conclusion ? `<tr><td>Заключение</td><td>${esc(insp.conclusion)}</td></tr>` : ''}
        </table>
        <table>
          <tr><th>Элемент</th><th>Состояние</th><th>Примечание</th></tr>
          ${inspRows}
        </table>
        ${insp.photos.length ? `<div class="print-photos">${insp.photos.map((ph) => photoSrc(ph) ? `<img src="${photoSrc(ph)}" alt="Фото">` : '').join('')}</div>` : ''}
        ` : ''}

        <h2>${insp ? '4' : '3'}. Расчёт стоимости</h2>
        <table>
          <tr><td style="width:38%">Применённый подход</td><td>${esc(r.approach)}</td></tr>
          <tr><td>Рыночная стоимость</td><td><b>${fmtMoney(r.marketValue)}</b></td></tr>
          <tr><td>Ликвидационная стоимость (85 %)</td><td>${fmtMoney(r.liqValue)}</td></tr>
        </table>

        <div class="print-total">Итоговая рыночная стоимость объекта оценки:<br>${fmtMoney(r.marketValue)}</div>
        <div>Отчёт действителен в течение 6 месяцев с даты составления.</div>

        <div class="print-sign">
          <div>Оценщик: ______________ / ${esc(p.name) || '________________'} /</div>
          <div>Дата: ${fmtDate(r.createdAt)}</div>
        </div>

        ${r.signed ? `<div class="print-stamp">${icon('sign')} ДОКУМЕНТ ПОДПИСАН УСИЛЕННОЙ КВАЛИФИЦИРОВАННОЙ ЭЛЕКТРОННОЙ ПОДПИСЬЮ (ДЕМО)<br>
          Сертификат: ${esc(r.signId)} · Владелец: ${esc(p.name) || '—'} · ${fmtDateTime(r.signedAt)}</div>` : ''}
        ${r.sentAt ? `<div class="print-stamp">${icon('send')} Передан получателю «${esc(r.sentTo)}» ${fmtDateTime(r.sentAt)} (демо)</div>` : ''}

        <div class="print-disclaimer">Документ сформирован в учебном демо-приложении «Оценим» и не является отчётом об оценке
        в смысле Федерального закона № 135-ФЗ «Об оценочной деятельности в Российской Федерации».</div>
      </div>`;

    window.print();
  }

  /* ---------- Фото ---------- */

  const MAX_CANVAS_DIM = 4096; // Максимальный размер canvas на большинстве мобильных устройств

  function compressImage(file, maxDim, quality) {
    return new Promise((resolve, reject) => {
      const url = URL.createObjectURL(file);
      const img = new Image();
      img.onload = () => {
        try {
          // Ограничиваем размер для безопасности canvas
          const effectiveMax = Math.min(maxDim, MAX_CANVAS_DIM);
          const scale = Math.min(1, effectiveMax / Math.max(img.width, img.height));
          const w = Math.max(1, Math.round(img.width * scale));
          const h = Math.max(1, Math.round(img.height * scale));
          // Проверка на максимальный размер canvas
          if (w > MAX_CANVAS_DIM || h > MAX_CANVAS_DIM) {
            URL.revokeObjectURL(url);
            reject(new Error('image too large'));
            return;
          }
          const canvas = document.createElement('canvas');
          canvas.width = w; canvas.height = h;
          canvas.getContext('2d').drawImage(img, 0, 0, w, h);
          URL.revokeObjectURL(url);
          img.src = ''; // Очистка памяти
          resolve(canvas.toDataURL('image/jpeg', quality));
        } catch (e) { URL.revokeObjectURL(url); reject(e); }
      };
      img.onerror = () => { URL.revokeObjectURL(url); reject(new Error('bad image')); };
      img.src = url;
    });
  }

  async function addPhotos(fileList) {
    const i = byId(db.inspections, state.runInspection);
    if (!i) return;
    if (!idbAvailable) {
      toast('Хранилище фото недоступно. Браузер не поддерживает IndexedDB или работает в приватном режиме.');
      return;
    }
    const files = Array.from(fileList).slice(0, MAX_PHOTOS - i.photos.length);
    if (!files.length) { toast('Достигнут лимит фото (' + MAX_PHOTOS + ')'); return; }
    let lowQuality = 0;
    let addedCount = 0;
    for (const f of files) {
      try {
        const data = await compressImage(f, 1100, 0.72);
        const flags = await analyzePhoto(data);
        if (flags.blurry || flags.dark) lowQuality++;
        const photo = { id: uid(), ts: Date.now(), flags };
        const stored = await idbPut({ id: photo.id, data });
        if (!stored) {
          toast(' Не удалось сохранить фото: хранилище переполнено или недоступно');
          break;
        }
        photoCache.set(photo.id, data);
        i.photos.push(photo);
        addedCount++;
      } catch (e) {
        toast('Не удалось обработать фото');
      }
    }
    if (addedCount > 0) {
      save();
      render({ keepScroll: true });
    }
    if (lowQuality) toast(' Проверка качества: ' + lowQuality + ' фото стоит переснять (тёмное или нечёткое)');
  }

  /* ---------- Действия ---------- */

  function startInspection(orderId) {
    const o = byId(db.orders, orderId);
    if (!o) return;
    let insp = inspOf(o);
    if (!insp || insp.finishedAt) {
      insp = {
        id: uid(),
        orderId: o.id,
        createdAt: Date.now(),
        finishedAt: null,
        geo: null,
        items: (TYPES[o.type] || TYPES.flat).checklist.map((label) => ({ label, val: null, note: '' })),
        photos: [],
        conclusion: ''
      };
      db.inspections.push(insp);
      o.inspectionId = insp.id;
    }
    if (o.status === 'new') o.status = 'inspection';
    save();
    closeSheet();
    state.tab = 'inspect';
    state.runInspection = insp.id;
    render();
  }

  async function finishInspection() {
    const i = byId(db.inspections, state.runInspection);
    if (!i) return;
    const unset = i.items.filter((x) => !x.val).length;
    if (unset > 0) {
      const ok = await confirmAsk(`Не заполнено пунктов: ${unset}. Завершить осмотр всё равно?`, 'Завершить');
      if (!ok) return;
    }
    i.finishedAt = Date.now();
    const o = orderOf(i);
    if (o && ['new', 'inspection'].includes(o.status)) o.status = 'report';
    save();
    state.runInspection = null;
    render();
    toast(' Осмотр завершён. Заказ готов к отчёту.');
  }

  function createReport(orderId, approach, marketValue) {
    const o = byId(db.orders, orderId);
    if (!o) return null;
    const r = {
      id: uid(),
      orderId: o.id,
      num: nextNum('report'),
      createdAt: Date.now(),
      approach,
      marketValue,
      liqValue: Math.round(marketValue * 0.85),
      signed: false,
      signedAt: null,
      signId: null,
      sentAt: null,
      sentTo: null
    };
    db.reports.push(r);
    o.reportId = r.id;
    if (['new', 'inspection'].includes(o.status)) o.status = 'report';
    save();
    return r;
  }

  function exportData() {
    const photos = [];
    db.inspections.forEach((i) => (i.photos || []).forEach((p) => {
      const data = photoSrc(p);
      if (data) photos.push({ id: p.id, data });
    }));
    const payload = { app: 'ocenim-backup', v: 2, db, photos };
    const blob = new Blob([JSON.stringify(payload)], { type: 'application/json' });
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = 'ocenim-backup-' + new Date().toISOString().slice(0, 10) + '.json';
    a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 5000);
    toast('Файл резервной копии сформирован (с фото)');
  }

  // Валидация структуры импортируемых данных
  function validateDb(data) {
    if (!data || typeof data !== 'object') return false;
    // Проверяем обязательные массивы
    if (!Array.isArray(data.orders)) return false;
    if (!Array.isArray(data.inspections)) return false;
    if (!Array.isArray(data.reports)) return false;
    // Проверяем структуру заказов
    for (const o of data.orders) {
      if (!o || typeof o !== 'object' || !o.id || !o.type) return false;
    }
    // Проверяем структуру осмотров
    for (const i of data.inspections) {
      if (!i || typeof i !== 'object' || !i.id || !i.orderId) return false;
      if (!Array.isArray(i.items)) return false;
    }
    // Проверяем структуру отчётов
    for (const r of data.reports) {
      if (!r || typeof r !== 'object' || !r.id || !r.orderId) return false;
    }
    return true;
  }

  function importData(file) {
    if (file.size > 100 * 1024 * 1024) { // 100MB лимит
      toast(' Файл слишком большой (максимум 100 МБ)');
      return;
    }
    const reader = new FileReader();
    reader.onerror = () => {
      toast(' Ошибка чтения файла');
    };
    reader.onload = async () => {
      try {
        const parsed = JSON.parse(reader.result);
        let newDb;
        let photos = [];
        if (parsed && parsed.app === 'ocenim-backup' && parsed.db) {
          newDb = parsed.db;
          photos = parsed.photos || [];
        } else if (parsed && Array.isArray(parsed.orders)) {
          newDb = parsed; // формат v1.0 — фото лежат внутри осмотров
        } else {
          throw new Error('bad format');
        }
        // Валидация структуры данных
        if (!validateDb(newDb)) {
          toast(' Файл повреждён или имеет неправильную структуру');
          return;
        }
        db = Object.assign(defaults(), newDb);
        photoCache.clear();
        await idbClear();
        for (const ph of photos) {
          photoCache.set(ph.id, ph.data);
          await idbPut(ph);
        }
        // Миграция фото из старого формата v1.0 (фото внутри осмотров)
        for (const insp of db.inspections) {
          for (const p of (insp.photos || [])) {
            if (p.data) {
              photoCache.set(p.id, p.data);
              if (idb) {
                await idbPut({ id: p.id, data: p.data });
              }
              delete p.data;
            }
          }
        }
        save();
        applyTheme();
        state.runInspection = null;
        render();
        toast(' Данные импортированы');
      } catch (e) {
        toast(' Не удалось прочитать файл: это не резервная копия «Оценим»');
      }
    };
    reader.readAsText(file);
  }

  /* ---------- Демо-данные ---------- */

  function seedDemo() {
    const now = Date.now();
    const day = 86400000;
    const d = defaults();
    d.profile = { name: 'Иванова Анна Сергеевна', org: 'ООО «Оценим»', sro: 'СРО «РОО» № 007-2019', phone: '+7 900 123-45-67', region: 'spb' };
    d.settings = db.settings;
    d.seq = { order: 5, report: 2 };

    const mk = (labels, vals) => labels.map((label, k) => ({ label, val: vals[k] ? vals[k][0] : null, note: vals[k] ? vals[k][1] || '' : '' }));
    const ok = ['ok', ''];

    d.orders = [
      {
        id: 'o1', num: 'ОЦ-2026-0001', type: 'flat',
        title: '2-комн. квартира, 54,3 м²',
        address: 'Санкт-Петербург, ул. Савушкина, д. 16, кв. 45',
        client: 'Петров Дмитрий Алексеевич', phone: '+7 921 555-12-34',
        bank: 'Сбербанк', purpose: 'Ипотека / залог',
        deadline: new Date(now + day).toISOString().slice(0, 10),
        priceHint: 8900000, comment: 'Ключи у собственника, звонить заранее.',
        status: 'sent', createdAt: now - 6 * day, inspectionId: 'i1', reportId: 'r1'
      },
      {
        id: 'o2', num: 'ОЦ-2026-0002', type: 'car',
        title: 'Toyota Camry (XV70), 2021 г.',
        address: 'Санкт-Петербург, Пулковское ш., д. 40',
        client: 'ООО «Дельта Лизинг»', phone: '+7 812 400-20-20',
        bank: 'Альфа-Банк', purpose: 'Лизинг',
        deadline: new Date(now + 2 * day).toISOString().slice(0, 10),
        priceHint: 2450000, comment: '',
        status: 'report', createdAt: now - 3 * day, inspectionId: 'i2', reportId: null
      },
      {
        id: 'o3', num: 'ОЦ-2026-0003', type: 'house',
        title: 'Дом 148 м², участок 8 сот., КП «Сосновые берега»',
        address: 'Ленинградская обл., Всеволожский р-н',
        client: 'Кузнецова Ольга Викторовна', phone: '+7 911 777-45-67',
        bank: 'Банк ДОМ.РФ', purpose: 'Ипотека / залог',
        deadline: new Date(now + 3 * day).toISOString().slice(0, 10),
        priceHint: 14500000, comment: 'Въезд в посёлок по пропуску.',
        status: 'inspection', createdAt: now - 2 * day, inspectionId: 'i3', reportId: null
      },
      {
        id: 'o4', num: 'ОЦ-2026-0004', type: 'commercial',
        title: 'Торговое помещение 86 м², 1 этаж',
        address: 'Санкт-Петербург, пр. Мира, д. 5',
        client: 'ИП Смирнов А.Н.', phone: '+7 921 300-40-50',
        bank: 'ВТБ', purpose: 'Купля-продажа',
        deadline: new Date(now + 5 * day).toISOString().slice(0, 10),
        priceHint: null, comment: 'Осмотр согласовать с арендатором.',
        status: 'new', createdAt: now - 4 * 3600000, inspectionId: null, reportId: null
      }
    ];

    d.inspections = [
      {
        id: 'i1', orderId: 'o1', createdAt: now - 5 * day, finishedAt: now - 5 * day + 3600000,
        geo: { lat: 59.98712, lon: 30.25714, acc: 8, ts: now - 5 * day },
        items: mk(TYPES.flat.checklist, [ok, ok, ok, ok, ok, ['defect', 'Подтёки под ванной, требуется ревизия смесителя'], ok, ok, ok, ['na']]),
        photos: [],
        conclusion: 'Квартира в хорошем состоянии, планировка соответствует документам. Выявлен незначительный дефект сантехники.'
      },
      {
        id: 'i2', orderId: 'o2', createdAt: now - day, finishedAt: now - day + 5400000,
        geo: { lat: 59.80311, lon: 30.32222, acc: 12, ts: now - day },
        items: mk(TYPES.car.checklist, [ok, ['defect', 'Окрас заднего левого крыла'], ok, ok, ok, ok, ['defect', 'Износ задних шин ~70 %'], ok, ok, ['defect', 'Следы кузовного ремонта задней части']]),
        photos: [],
        conclusion: 'Автомобиль на ходу, техническое состояние хорошее. Зафиксированы следы кузовного ремонта — учтено в корректировках.'
      },
      {
        id: 'i3', orderId: 'o3', createdAt: now - 2 * 3600000, finishedAt: null,
        geo: null,
        items: mk(TYPES.house.checklist, [ok, ok, ok, null, null, null, null, null, null]),
        photos: [],
        conclusion: ''
      }
    ];

    d.reports = [
      {
        id: 'r1', orderId: 'o1', num: 'ОТ-2026-0001', createdAt: now - 4 * day,
        approach: 'Сравнительный', marketValue: 8740000, liqValue: 7429000,
        signed: true, signedAt: now - 4 * day + 1800000, signId: '01D6-8A2F-77C3-B914',
        sentAt: now - 4 * day + 3600000, sentTo: 'Сбербанк'
      }
    ];

    photoCache.clear();
    idbClear();
    db = d;
    save();
    applyTheme();
    state.runInspection = null;
    render();
    toast(' Демо-данные загружены');
  }

  /* ---------- Обработчики событий ---------- */

  const ACTIONS = {
    'nav': (el) => { state.tab = el.dataset.tab; state.runInspection = null; closeSheet(); render(); },
    'filter-orders': (el) => { state.ordersFilter = el.dataset.filter; render(); },

    'new-order': () => { openOrderForm(); },
    'open-order': (el) => { openOrderDetail(el.dataset.id); },
    'edit-order': (el) => { const o = byId(db.orders, el.dataset.id); if (o) openOrderForm(o); },
    'complete-order': (el) => {
      const o = byId(db.orders, el.dataset.id);
      if (!o) return;
      o.status = 'done'; save(); closeSheet(); render();
      toast('🎉 Заказ ' + o.num + ' завершён');
    },
    'delete-order': async (el) => {
      const o = byId(db.orders, el.dataset.id);
      if (!o) return;
      const ok = await confirmAsk('Удалить заказ ' + o.num + ' вместе с осмотром и отчётом?', 'Удалить');
      if (!ok) return;
      db.inspections.filter((i) => i.orderId === o.id)
        .forEach((i) => dropPhotos(i.photos.map((p) => p.id)));
      db.inspections = db.inspections.filter((i) => i.orderId !== o.id);
      db.reports = db.reports.filter((r) => r.orderId !== o.id);
      db.orders = db.orders.filter((x) => x.id !== o.id);
      if (state.runInspection && !byId(db.inspections, state.runInspection)) state.runInspection = null;
      save(); closeSheet(); render();
      toast('Заказ удалён');
    },

    'new-inspection': () => { openInspectionPicker(); },
    'start-inspection': (el) => { startInspection(el.dataset.id); },
    'open-inspection': (el) => {
      closeSheet();
      state.tab = 'inspect';
      state.runInspection = el.dataset.id;
      render();
    },
    'back-inspections': () => { state.runInspection = null; render(); },
    'insp-set': (el) => {
      const i = byId(db.inspections, state.runInspection);
      if (!i || i.finishedAt) return;
      const item = i.items[Number(el.dataset.idx)];
      if (!item) return;
      item.val = item.val === el.dataset.val ? null : el.dataset.val;
      save();
      render({ keepScroll: true });
    },
    'insp-geo': (el) => {
      const i = byId(db.inspections, state.runInspection);
      if (!i) return;
      if (!navigator.geolocation) { toast('Геолокация недоступна на этом устройстве'); return; }
      el.disabled = true;
      navigator.geolocation.getCurrentPosition(
        (pos) => {
          i.geo = { lat: pos.coords.latitude, lon: pos.coords.longitude, acc: pos.coords.accuracy || 0, ts: Date.now() };
          save(); render({ keepScroll: true });
          toast(' Геопозиция зафиксирована');
        },
        (err) => {
          el.disabled = false;
          if (err.code === 1) { // PERMISSION_DENIED
            toast(' Доступ к геолокации запрещён. Разрешите в настройках браузера.');
          } else if (err.code === 2) { // POSITION_UNAVAILABLE
            toast(' Геопозиция недоступна. Проверьте настройки GPS.');
          } else if (err.code === 3) { // TIMEOUT
            toast(' Таймаут определения геопозиции. Попробуйте на открытой местности.');
          } else {
            toast('Не удалось получить геопозицию');
          }
        },
        { enableHighAccuracy: true, timeout: 12000 }
      );
    },
    'remove-photo': async (el) => {
      const i = byId(db.inspections, state.runInspection);
      if (!i) return;
      const ok = await confirmAsk('Удалить фотографию?', 'Удалить');
      if (!ok) return;
      dropPhotos([el.dataset.pid]);
      i.photos = i.photos.filter((p) => p.id !== el.dataset.pid);
      save(); render({ keepScroll: true });
    },
    'insp-finish': () => { finishInspection(); },
    'insp-reopen': async (el) => {
      const i = byId(db.inspections, el.dataset.id);
      if (!i) return;
      const ok = await confirmAsk('Возобновить осмотр? Статус заказа вернётся «На осмотре».', 'Возобновить');
      if (!ok) return;
      i.finishedAt = null;
      const o = orderOf(i);
      if (o && o.status === 'report' && !o.reportId) o.status = 'inspection';
      save(); render({ keepScroll: true });
    },

    'pick-report-order': () => { openReportPicker(); },
    'new-report': (el) => { openReportForm(el.dataset.id); },
    'open-report': (el) => { openReportView(el.dataset.id); },
    'sign-report': (el) => {
      const r = byId(db.reports, el.dataset.id);
      if (!r) return;
      r.signed = true;
      r.signedAt = Date.now();
      r.signId = Array.from({ length: 4 }, () => Math.floor(Math.random() * 0xffff).toString(16).toUpperCase().padStart(4, '0')).join('-');
      save(); openReportView(r.id); render({ keepScroll: true });
      toast(' Отчёт подписан УКЭП (демо)');
    },
    'send-report': (el) => {
      const r = byId(db.reports, el.dataset.id);
      if (!r) return;
      const o = orderOf(r);
      r.sentAt = Date.now();
      r.sentTo = (o && o.bank) || 'Банк';
      if (o && o.status !== 'done') o.status = 'sent';
      save(); openReportView(r.id); render({ keepScroll: true });
      toast(' Отчёт отправлен: ' + r.sentTo + ' (демо)');
    },
    'print-report': (el) => { printReport(el.dataset.id); },
    'delete-report': async (el) => {
      const r = byId(db.reports, el.dataset.id);
      if (!r) return;
      const ok = await confirmAsk('Удалить отчёт ' + r.num + '?', 'Удалить');
      if (!ok) return;
      const o = orderOf(r);
      if (o) {
        o.reportId = null;
        if (['sent'].includes(o.status)) o.status = 'report';
      }
      db.reports = db.reports.filter((x) => x.id !== r.id);
      save(); closeSheet(); render();
      toast('Отчёт удалён');
    },

    'calc-open': () => { openCalc(); },
    'calc-type': (el) => {
      state.calcType = el.dataset.type;
      openCalc();
    },

    'install-app': async () => {
      const e = state.deferredPrompt;
      if (!e) { openIosHelp(); return; }
      e.prompt();
      const choice = await e.userChoice.catch(() => null);
      state.deferredPrompt = null;
      render();
      if (choice && choice.outcome === 'accepted') toast('🎉 Приложение устанавливается…');
    },
    'ios-help': () => { openIosHelp(); },

    'theme-set': (el) => {
      db.settings.theme = el.dataset.theme;
      save(); applyTheme(); render({ keepScroll: true });
    },
    'seed-demo': async () => {
      if (db.orders.length) {
        const ok = await confirmAsk('Заменить текущие данные демонстрационными?', 'Заменить');
        if (!ok) return;
      }
      closeSheet();
      seedDemo();
    },
    'export-data': () => { exportData(); },
    'import-click': () => { const f = $('#import-file'); if (f) f.click(); },
    'wipe-data': async () => {
      const ok = await confirmAsk('Удалить ВСЕ данные приложения без возможности восстановления?', 'Удалить всё');
      if (!ok) return;
      db = defaults();
      photoCache.clear();
      idbClear();
      try { localStorage.removeItem(DB_KEY); } catch (e) {}
      save(); applyTheme(); state.runInspection = null; render();
      toast('Данные очищены');
    },

    'close-sheet': () => { closeSheet(); }
  };

  document.addEventListener('click', (e) => {
    // Обработка выбора типа имущества через карточки
    const typeCard = e.target.closest('[data-type-select]');
    if (typeCard && !typeCard.disabled) {
      selectTypeCard(typeCard.dataset.typeSelect);
      return;
    }

    const el = e.target.closest('[data-action]');
    if (!el) return;
    const fn = ACTIONS[el.dataset.action];
    if (fn) fn(el, e);
  });

  document.addEventListener('submit', (e) => {
    const form = e.target.closest('form[data-form]');
    if (!form) return;
    e.preventDefault();
    const kind = form.dataset.form;
    const f = new FormData(form);

    if (kind === 'order') {
      const editId = form.dataset.editId;
      // Собираем спецификации (поля, начинающиеся с spec_)
      const specs = {};
      for (const [key, val] of f.entries()) {
        if (key.startsWith('spec_') && val) {
          specs[key.replace('spec_', '')] = String(val).trim();
        }
      }
      const fields = {
        type: f.get('type'),
        title: String(f.get('title') || '').trim(),
        address: String(f.get('address') || '').trim(),
        client: String(f.get('client') || '').trim(),
        phone: String(f.get('phone') || '').trim(),
        bank: f.get('bank'),
        purpose: f.get('purpose'),
        deadline: f.get('deadline') || '',
        priceHint: f.get('priceHint') ? Number(f.get('priceHint')) : null,
        comment: String(f.get('comment') || '').trim(),
        specs
      };
      if (!fields.title) return;
      if (editId) {
        const o = byId(db.orders, editId);
        if (o) Object.assign(o, fields);
        save(); closeSheet(); render();
        toast('Заказ обновлён');
      } else {
        const o = Object.assign({
          id: uid(), num: nextNum('order'), status: 'new',
          createdAt: Date.now(), inspectionId: null, reportId: null
        }, fields);
        db.orders.push(o);
        save(); closeSheet();
        state.tab = 'orders'; state.ordersFilter = 'all';
        render();
        toast(' Заказ ' + o.num + ' создан');
      }
    }

    if (kind === 'report') {
      const orderId = form.dataset.orderId;
      const mv = Number(f.get('marketValue'));
      if (!mv || isNaN(mv) || mv <= 0) {
        toast(' Укажите корректную рыночную стоимость (больше 0)');
        return;
      }
      const r = createReport(orderId, f.get('approach'), Math.round(mv));
      if (r) {
        render();
        openReportView(r.id);
        toast(' Отчёт ' + r.num + ' сформирован');
      }
    }

    if (kind === 'calc') { runCalc(form); }

    if (kind === 'profile') {
      db.profile = {
        name: String(f.get('name') || '').trim(),
        org: String(f.get('org') || '').trim(),
        sro: String(f.get('sro') || '').trim(),
        phone: String(f.get('phone') || '').trim(),
        region: f.get('region')
      };
      save();
      toast(' Профиль сохранён');
      render({ keepScroll: true });
    }
  });

  // Debounced-обновление списка заказов при поиске
  const updateOrdersList = debounce(() => {
    const list = $('#orders-list');
    if (list) list.innerHTML = ordersListHTML();
  }, 150);

  document.addEventListener('input', (e) => {
    // Поиск обновляет только список, не трогая поле ввода (фокус сохраняется)
    if (e.target.id === 'orders-search') {
      state.ordersQuery = e.target.value;
      updateOrdersList();
    }
  });

  document.addEventListener('change', (e) => {
    const el = e.target;

    // Смена типа имущества в форме заказа
    if (el.id === 'order-type-select') {
      updateTypeFields(el.value);
      return;
    }

    if (el.id === 'photo-input' && el.files && el.files.length) {
      addPhotos(el.files);
      el.value = '';
      return;
    }

    if (el.id === 'import-file' && el.files && el.files[0]) {
      importData(el.files[0]);
      el.value = '';
      return;
    }

    if (el.hasAttribute && el.hasAttribute('data-insp-note')) {
      const i = byId(db.inspections, state.runInspection);
      if (!i) return;
      const item = i.items[Number(el.getAttribute('data-insp-note'))];
      if (item) { item.note = el.value.trim(); save(); }
      return;
    }

    if (el.id === 'insp-conclusion') {
      const i = byId(db.inspections, state.runInspection);
      if (i) { i.conclusion = el.value.trim(); save(); }
    }
  });

  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape') {
      // Сначала закрывается верхний слой — диалог подтверждения, потом шторка
      const confirmEl = document.querySelector('[data-confirm] [data-no]');
      if (confirmEl) confirmEl.click();
      else closeSheet();
      return;
    }
    // Карточки-«кнопки» открываются с клавиатуры
    if ((e.key === 'Enter' || e.key === ' ') && e.target.closest) {
      const btn = e.target.closest('[role="button"][data-action]');
      if (btn) { e.preventDefault(); btn.click(); }
    }
  });

  window.addEventListener('online', updateOnline);
  window.addEventListener('offline', updateOnline);
  function updateOnline() {
    const chip = $('#offline-chip');
    if (chip) chip.hidden = navigator.onLine;
  }

  window.addEventListener('afterprint', () => { $('#print-root').innerHTML = ''; });

  /* ---------- PWA: установка и service worker ---------- */

  window.addEventListener('beforeinstallprompt', (e) => {
    e.preventDefault();
    state.deferredPrompt = e;
    if (state.tab === 'home' || state.tab === 'more') render({ keepScroll: true });
  });

  window.addEventListener('appinstalled', () => {
    state.deferredPrompt = null;
    toast('🎉 «Оценим» установлено на устройство');
    render({ keepScroll: true });
  });

  function registerSW() {
    if (!('serviceWorker' in navigator) || location.protocol === 'file:') return;
    navigator.serviceWorker.register('sw.js').then((reg) => {
      state.swReady = true;
      if (state.tab === 'more') render({ keepScroll: true });
      reg.addEventListener('updatefound', () => {
        const nw = reg.installing;
        if (!nw) return;
        nw.addEventListener('statechange', () => {
          if (nw.state === 'installed' && navigator.serviceWorker.controller) {
            toast('Приложение обновлено до новой версии');
          }
        });
      });
    }).catch(() => {});
  }

  /* ---------- Запуск ---------- */

  function handleStartParams() {
    const p = new URLSearchParams(location.search);
    const action = p.get('action');
    if (p.has('action') || p.has('source')) {
      history.replaceState(null, '', location.pathname);
    }
    if (action === 'new-order') { state.tab = 'orders'; render(); openOrderForm(); }
    else if (action === 'calc') { openCalc(); }
  }

  async function init() {
    applyTheme();
    updateOnline();
    try { await initPhotos(); } catch (e) {
      console.error('[OcenIm] Ошибка инициализации фото:', e);
    }
    render();
    // Предупреждение о недоступности хранилища фото (показываем с задержкой чтобы UI успел отрисоваться)
    if (!idbAvailable) {
      setTimeout(() => {
        toast('Хранилище фото недоступно. Фотографии не будут сохраняться.');
      }, 500);
    }
    handleStartParams();
    registerSW();
    if (navigator.storage && navigator.storage.persist) {
      navigator.storage.persist().catch(() => {});
    }
  }

  init();
})();
