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

  firebase: {
    apiKey: 'PASTE_API_KEY',
    authDomain: 'PASTE_PROJECT_ID.firebaseapp.com',
    projectId: 'PASTE_PROJECT_ID',
    storageBucket: 'PASTE_PROJECT_ID.appspot.com',
    messagingSenderId: 'PASTE_SENDER_ID',
    appId: 'PASTE_APP_ID'
  }
};
