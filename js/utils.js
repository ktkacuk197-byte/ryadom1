// ==========================================================
// js/utils.js — константы, справочники категорий, тексты ошибок, нормализация адреса, мелкие функции
// ==========================================================
'use strict';

const APP_NAME = window.APP_CONFIG.appName;
const FB_CFG = window.APP_CONFIG.firebase;
const FEE_PCT = Number(window.APP_CONFIG.feePercent) || 0;
const withFee = n => Math.floor((n * (100 + FEE_PCT) + 50) / 100);   // цена для покупателя (с наценкой)
const kindOf = l => l.kind || 'rent';                                // 'rent' — аренда, 'sale' — продажа
const isPriced = l => l.type === 'offer' && !!(l.price || l.priceHour || l.priceDay);
const UNIT = {hour:'ч', day:'дн.', item:''};
const USE_FIREBASE = !!(window.firebase && FB_CFG.apiKey && !/^PASTE/.test(FB_CFG.apiKey));

/* ===================== утилиты ===================== */
const $ = (s, r=document) => r.querySelector(s);
const esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const fmt = n => new Intl.NumberFormat('ru-RU').format(n);
const first = n => String(n || '').trim().split(' ')[0];
const clean = s => String(s || '').trim().replace(/\s+/g, ' ');
const num = v => { const n = parseInt(v, 10); return n > 0 ? n : null; };
function ago(ts){
  const s = (Date.now() - ts) / 1000;
  if (s < 60) return 'только что';
  if (s < 3600) return Math.floor(s/60) + ' мин назад';
  if (s < 86400) return Math.floor(s/3600) + ' ч назад';
  return Math.floor(s/86400) + ' дн назад';
}

/* ===================== справочники ===================== */
const CATS = [
  {id:'tools',  icon:'🛠️', name:'Инструменты',     h:28},
  {id:'home',   icon:'🏠', name:'Для дома',        h:200},
  {id:'sport',  icon:'🚲', name:'Спорт и отдых',   h:150},
  {id:'kids',   icon:'🧸', name:'Детям',           h:330},
  {id:'tech',   icon:'📷', name:'Техника',         h:255},
  {id:'party',  icon:'🎉', name:'Праздник',        h:290},
  {id:'garden', icon:'🌱', name:'Сад и дача',      h:110},
  {id:'other',  icon:'📦', name:'Другое',          h:220}
];
const catOf = id => CATS.find(c => c.id === id) || CATS[CATS.length-1];

const ERR = {
  'auth/email-already-in-use':'Эта почта уже зарегистрирована — попробуйте войти',
  'auth/invalid-email':'Проверьте адрес почты',
  'auth/weak-password':'Слишком простой пароль — минимум 6 символов',
  'auth/wrong-password':'Неверный пароль',
  'auth/user-not-found':'Пользователь не найден',
  'auth/invalid-credential':'Неверная почта или пароль',
  'auth/too-many-requests':'Слишком много попыток, попробуйте позже',
  'auth/network-request-failed':'Нет соединения с интернетом',
  'auth/operation-not-allowed':'В Firebase не включён вход по почте и паролю',
  'app/name':'Введите ваше имя',
  'demo/no-reset':'В демо-режиме сброс пароля недоступен',
  'permission-denied':'Нет доступа — проверьте правила Firestore'
};
const errText = e => ERR[e && e.code] || ('Ошибка: ' + ((e && e.message) || e));

/* ===== нормализация адреса: "ул. Ленина, д. 12 к.2" == "Ленина 12к2" ===== */
const nz = s => String(s||'').toLowerCase().replace(/ё/g,'е').replace(/[^a-zа-я0-9]/g,'');
const nCity = s => nz(String(s||'').toLowerCase().replace(/^\s*(город\s+|г\.\s*|г\s+)/,''));
const nStreet = s => nz(String(s||'').toLowerCase().replace(/(^|\s)(улица|ул\.?|проспект|пр-т|просп\.?|пр\.?|переулок|пер\.?|бульвар|б-р|шоссе|ш\.|набережная|наб\.?|проезд|пр-д)(?=[\s.]|$)/g,' '));
const nHouse = s => nz(String(s||'').toLowerCase()
  .replace(/^\s*(дом|д\.?)\s*/,'')
  .replace(/(\d)\s*(корпус|корп\.?|к\.?|\/)\s*(\d)/g,'$1к$3')
  .replace(/(\d)\s*(строение|стр\.?|с\.?)\s*(\d)/g,'$1с$3'));
const addrKey = (c,s,h) => [nCity(c), nStreet(s), nHouse(h)].join('|');

function normContact(c){
  c = clean(c);
  if (/^[A-Za-z0-9_]{5,32}$/.test(c) && !/^\d+$/.test(c)) return '@' + c;
  return c;
}
function contactUrl(c){
  c = clean(c);
  if (!c) return null;
  if (/^@?[A-Za-z][A-Za-z0-9_]{4,31}$/.test(c)) return 'https://t.me/' + c.replace('@','');
  const ph = c.replace(/[^\d+]/g,'');
  if (ph.replace(/\D/g,'').length >= 10) return 'tel:' + ph;
  return null;
}
