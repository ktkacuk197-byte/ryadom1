// ==========================================================
// js/config.js — ВАШИ НАСТРОЙКИ ПРИЛОЖЕНИЯ (этот файл публичный!)
//
// Сюда вписывается ТОЛЬКО конфиг Firebase (его можно показывать всем).
// Токен Telegram-бота сюда НЕ писать — он лежит в bot/.env
//
// Пока вместо PASTE_... стоят заглушки, приложение работает в ДЕМО-режиме
// (данные хранятся только в браузере). Как получить конфиг — см. README.md, шаг 3.
// ==========================================================
window.APP_CONFIG = {
  appName: 'Рядом',

  // Наценка для покупателя, % (продавец её не видит). Должна совпадать с FEE_PERCENT в bot/.env
  feePercent: 10,

  firebase: {
    apiKey: 'AIzaSyDXKIAOlzw8KpZd-_ORjk9UfmEj53WwkO8',
    authDomain: 'ryadom-d64f2.firebaseapp.com',
    projectId: 'ryadom-d64f2',
    storageBucket: 'ryadom-d64f2.firebasestorage.app',
    messagingSenderId: '121119967106',
    appId: '1:121119967106:web:f9df5a1909ad465db1f19b'
  }
};
