// ==========================================================
// js/state.js — выбор хранилища и общее состояние приложения
// ==========================================================
'use strict';

let Store = USE_FIREBASE ? Fire : Local;

/* ===================== состояние ===================== */
const S = {
  view:'boot', user:null, profile:null,
  authTab:'login', authEmail:'', authName:'',
  feedType:'offer', cat:'all', q:'',
  mineTab:'ads',
  createType:'offer', createKind:'rent', createCat:'tools', draft:{},
  listings:[], incoming:[], outgoing:[], loaded:false, unsubs:[],
  sheet:null, addrEdit:false, pendingName:''
};
