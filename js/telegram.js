// ==========================================================
// js/telegram.js — интеграция с Telegram Web App (тема, кнопка «Назад», вибро-отклик, уведомления-toast)
// ==========================================================
'use strict';

/* ===================== Telegram ===================== */
const tg = window.Telegram && window.Telegram.WebApp;
const inTG = !!(tg && tg.initData);
const tgUser = inTG && tg.initDataUnsafe && tg.initDataUnsafe.user || null;
try { if (tg) { tg.ready(); tg.expand(); tg.disableVerticalSwipes && tg.disableVerticalSwipes(); } } catch(e){}
function applyTheme(){
  const dark = inTG ? tg.colorScheme === 'dark' : matchMedia('(prefers-color-scheme: dark)').matches;
  document.documentElement.dataset.theme = dark ? 'dark' : 'light';
  const bg = dark ? '#0d0f19' : '#f2f3fa';
  try { if (inTG) { tg.setHeaderColor(bg); tg.setBackgroundColor(bg); } } catch(e){}
}
applyTheme();
try { inTG && tg.onEvent('themeChanged', applyTheme); } catch(e){}
const hap = (t='light') => { try { inTG && tg.HapticFeedback.impactOccurred(t); } catch(e){} };
const hapOk = () => { try { inTG && tg.HapticFeedback.notificationOccurred('success'); } catch(e){} };
const tgBack = show => { try { if (inTG) show ? tg.BackButton.show() : tg.BackButton.hide(); } catch(e){} };
try { inTG && tg.BackButton.onClick(() => { if (S.sheet) closeSheet(); }); } catch(e){}
const tgFull = () => tgUser ? [tgUser.first_name, tgUser.last_name].filter(Boolean).join(' ') : '';
const tgContact = () => tgUser && tgUser.username ? '@' + tgUser.username : '';
const ask = msg => new Promise(res => {
  if (inTG && tg.showConfirm) { try { tg.showConfirm(msg, res); return; } catch(e){} }
  res(confirm(msg));
});

let toastT;
function toast(msg, kind){
  const t = $('#toast');
  t.textContent = msg;
  t.className = 'show' + (kind === 'err' ? ' err' : '');
  clearTimeout(toastT);
  toastT = setTimeout(() => t.className = '', 3200);
  kind === 'err' ? (()=>{ try{ inTG && tg.HapticFeedback.notificationOccurred('error'); }catch(e){} })() : 0;
}
