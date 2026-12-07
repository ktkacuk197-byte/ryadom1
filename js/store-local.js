// ==========================================================
// js/store-local.js — ДЕМО-хранилище в localStorage (работает без Firebase)
// ==========================================================
'use strict';

/* ===================== ХРАНИЛИЩЕ: ДЕМО (localStorage) ===================== */
const Local = (() => {
  const KEY = 'ryadom_demo_v1';
  let db;
  try { db = JSON.parse(localStorage.getItem(KEY)) || {}; } catch(e){ db = {}; }
  db = Object.assign({users:{}, profiles:{}, listings:[], responses:[], session:null}, db);
  const save = () => { try { localStorage.setItem(KEY, JSON.stringify(db)); } catch(e){} };
  const subs = new Set();
  const emit = () => subs.forEach(f => f());
  const uid = () => 'u' + Math.random().toString(36).slice(2,10) + Date.now().toString(36);
  const sha = async s => {
    try {
      const b = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(s));
      return [...new Uint8Array(b)].map(x => x.toString(16).padStart(2,'0')).join('');
    } catch(e){ return btoa(unescape(encodeURIComponent(s))); }
  };
  const seeds = [
    {authorId:'demo-igor',  authorName:'Игорь',  kind:'sale', type:'offer', category:'sport', title:'Самокат Xiaomi', description:'Пробег 300 км, зарядка в комплекте.', price:12000, min:200},
    {authorId:'demo-anna',  authorName:'Анна',   kind:'sale', type:'offer', category:'kids',  title:'Детский стульчик для кормления', description:'Состояние хорошее, снимается столешница.', price:1500, min:600},
    {authorId:'demo-igor',  authorName:'Игорь',  type:'offer',   category:'tools',  title:'Перфоратор Bosch', description:'Мощный, с набором буров. Могу показать, как им пользоваться.', priceHour:150, priceDay:700, deposit:3000, min:25},
    {authorId:'demo-maria', authorName:'Мария',  type:'offer',   category:'sport',  title:'Горный велосипед', description:'Рама M, 21 скорость, замок в комплекте. Шлем дам.', priceHour:null, priceDay:500, deposit:5000, min:180},
    {authorId:'demo-olga',  authorName:'Ольга',  type:'request', category:'tech',   title:'Нужен проектор на вечер', description:'Хочу устроить кино для детей в субботу, часа на 3–4.', priceHour:100, priceDay:null, deposit:null, min:90},
    {authorId:'demo-anna',  authorName:'Анна',   type:'offer',   category:'kids',   title:'Детская коляска-трость', description:'Лёгкая, складывается одной рукой. Подойдёт для поездок.', priceHour:null, priceDay:300, deposit:null, min:1800},
    {authorId:'demo-sergey',authorName:'Сергей', type:'offer',   category:'home',   title:'Стремянка 3 ступени', description:'Алюминиевая, выдерживает до 150 кг. Бесплатно для соседей.', priceHour:null, priceDay:null, deposit:null, min:3000},
    {authorId:'demo-igor',  authorName:'Игорь',  type:'request', category:'garden', title:'Ищу газонокосилку', description:'Нужна на пару часов в выходные.', priceHour:null, priceDay:400, deposit:null, min:400},
    {authorId:'demo-maria', authorName:'Мария',  type:'offer',   category:'party',  title:'Колонка JBL и световой шар', description:'Для домашней вечеринки. Заряда хватает на 10 часов.', priceHour:null, priceDay:600, deposit:2000, min:600}
  ];
  function seed(key){
    if (db.listings.some(l => l.addressKey === key && l.demo)) return;
    seeds.forEach(s => {
      const {min, ...rest} = s;
      db.listings.push({...rest, id:uid(), demo:true, active:true, addressKey:key, createdAt:Date.now() - min*60000});
    });
  }
  const user = u => ({uid:u.uid, email:u.email, displayName:u.name});
  return {
    mode:'demo',
    init(cb){
      this.cb = cb;
      setTimeout(() => {
        const u = db.session && Object.values(db.users).find(x => x.uid === db.session);
        cb(u ? user(u) : null);
      }, 250);
    },
    async signUp(email, pass, name){
      email = email.toLowerCase();
      if (db.users[email]) throw {code:'auth/email-already-in-use'};
      const u = {uid:uid(), email, hash:await sha(pass), name};
      db.users[email] = u; db.session = u.uid; save();
      this.cb(user(u));
    },
    async signIn(email, pass){
      email = email.toLowerCase();
      const u = db.users[email];
      if (!u || u.hash !== await sha(pass)) throw {code:'auth/invalid-credential'};
      db.session = u.uid; save();
      this.cb(user(u));
    },
    async signOut(){ db.session = null; save(); this.cb(null); },
    async resetPassword(){ throw {code:'demo/no-reset'}; },
    async getProfile(id){ return db.profiles[id] || null; },
    async saveProfile(id, data){
      db.profiles[id] = {...(db.profiles[id] || {}), ...data};
      if (data.addressKey) seed(data.addressKey);
      save(); emit();
    },
    subscribeListings(key, cb){
      const f = () => cb(db.listings.filter(l => l.addressKey === key).map(x => ({...x})));
      subs.add(f); f(); return () => subs.delete(f);
    },
    async addListing(l){
      const item = {...l, id:uid()};
      db.listings.push(item); save(); emit();
      // демо: через 6 секунд «сосед» откликается на ваше объявление
      setTimeout(() => {
        db.responses.push({
          id:uid(), listingId:item.id, listingTitle:item.title, listingType:item.type, listingKind:kindOf(item), priced:isPriced(item),
          ownerId:item.authorId, ownerName:item.authorName,
          fromId:'demo-anna', fromName:'Анна', fromContact:'@telegram',
          message: item.type === 'offer' ? 'Здравствуйте! Можно взять на выходные? Заберу в субботу утром.' : 'Здравствуйте! У меня есть такое, могу дать на нужный срок.',
          status:'pending', ownerContact:null, createdAt:Date.now()
        });
        save(); emit();
      }, 6000);
      return item.id;
    },
    async updateListing(id, patch){ const l = db.listings.find(x => x.id === id); if (l) Object.assign(l, patch); save(); emit(); },
    async deleteListing(id){ db.listings = db.listings.filter(x => x.id !== id); save(); emit(); },
    subscribeResponses(userId, cb){
      const f = () => cb({
        incoming: db.responses.filter(r => r.ownerId === userId).map(x => ({...x})),
        outgoing: db.responses.filter(r => r.fromId === userId).map(x => ({...x}))
      });
      subs.add(f); f(); return () => subs.delete(f);
    },
    async addResponse(r){
      const item = {...r, id:uid()};
      db.responses.push(item); save(); emit();
      if (String(item.ownerId).startsWith('demo-')) {
        setTimeout(() => {
          const x = db.responses.find(y => y.id === item.id);
          if (x && x.status === 'pending') {
            x.ownerContact = '@telegram';
            const l = db.listings.find(y => y.id === x.listingId) || {};
            if (x.priced) { const sale = l.kind === 'sale', unit = sale ? 'item' : l.priceDay ? 'day' : 'hour'; x.status = 'awaiting_payment'; x.deal = {unit, qty:1, base: sale ? l.price : (l.priceDay || l.priceHour)}; }
            else x.status = 'accepted';
            save(); emit();
          }
        }, 4000);
      }
    },
    async updateResponse(id, patch){
      const r = db.responses.find(x => x.id === id); if (r) Object.assign(r, patch); save(); emit();
      // демо: «Анна» оплачивает вашу вещь, а потом подтверждает получение
      if (r && patch.status === 'awaiting_payment' && String(r.fromId).startsWith('demo-')) {
        setTimeout(() => { r.status = 'paid'; save(); emit(); }, 3000);
        setTimeout(() => { r.status = 'completed'; save(); emit(); }, 8000);
      }
    },
    async requestPayment(id){
      setTimeout(() => { const r = db.responses.find(x => x.id === id); if (r && r.status === 'awaiting_payment') { r.status = 'paid'; save(); emit(); } }, 1500);
      return 'demo';
    },
    async deleteResponse(id){ db.responses = db.responses.filter(x => x.id !== id); save(); emit(); }
  };
})();
