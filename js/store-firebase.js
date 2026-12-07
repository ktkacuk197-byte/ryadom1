// ==========================================================
// js/store-firebase.js — хранилище Firebase: регистрация по почте + база Firestore
// ==========================================================
'use strict';

/* ===================== ХРАНИЛИЩЕ: FIREBASE ===================== */
const Fire = {
  mode:'firebase',
  init(cb){
    firebase.initializeApp(FB_CFG);
    this.auth = firebase.auth();
    this.db = firebase.firestore();
    this.auth.onAuthStateChanged(u => cb(u ? {uid:u.uid, email:u.email, displayName:u.displayName} : null));
  },
  async signUp(email, pass, name){
    const c = await this.auth.createUserWithEmailAndPassword(email, pass);
    try { await c.user.updateProfile({displayName:name}); await c.user.sendEmailVerification(); } catch(e){}
  },
  async signIn(email, pass){ await this.auth.signInWithEmailAndPassword(email, pass); },
  signOut(){ return this.auth.signOut(); },
  resetPassword(email){ return this.auth.sendPasswordResetEmail(email); },
  async getProfile(id){ const d = await this.db.collection('users').doc(id).get(); return d.exists ? d.data() : null; },
  saveProfile(id, data){ return this.db.collection('users').doc(id).set(data, {merge:true}); },
  subscribeListings(key, cb){
    return this.db.collection('listings').where('addressKey','==',key).onSnapshot(
      s => cb(s.docs.map(d => ({id:d.id, ...d.data()}))),
      e => { console.error(e); toast(errText(e), 'err'); }
    );
  },
  async addListing(l){ const r = await this.db.collection('listings').add(l); return r.id; },
  updateListing(id, p){ return this.db.collection('listings').doc(id).update(p); },
  deleteListing(id){ return this.db.collection('listings').doc(id).delete(); },
  subscribeResponses(uid, cb){
    let inc = [], out = [];
    const push = () => cb({incoming:inc, outgoing:out});
    const c = this.db.collection('responses');
    const err = e => { console.error(e); toast(errText(e), 'err'); };
    const u1 = c.where('ownerId','==',uid).onSnapshot(s => { inc = s.docs.map(d => ({id:d.id, ...d.data()})); push(); }, err);
    const u2 = c.where('fromId','==',uid).onSnapshot(s => { out = s.docs.map(d => ({id:d.id, ...d.data()})); push(); }, err);
    return () => { u1(); u2(); };
  },
  async addResponse(r){ await this.db.collection('responses').add(r); },
  updateResponse(id, p){ return this.db.collection('responses').doc(id).update(p); },
  deleteResponse(id){ return this.db.collection('responses').doc(id).delete(); },
  // Просим бота выставить счёт. Сумму считает бот, а не приложение — подменить её нельзя.
  async requestPayment(responseId, uid){
    const ref = await this.db.collection('payments').add({responseId, buyerId:uid, status:'requested', createdAt:Date.now()});
    return new Promise((res, rej) => {
      const t = setTimeout(() => { un(); rej({message:'Бот не отвечает, попробуйте позже'}); }, 20000);
      const un = ref.onSnapshot(s => {
        const d = s.data(); if (!d) return;
        if (d.invoiceUrl) { clearTimeout(t); un(); res(d.invoiceUrl); }
        else if (d.status === 'error') { clearTimeout(t); un(); rej({message:d.error}); }
      }, e => { clearTimeout(t); rej(e); });
    });
  }
};
