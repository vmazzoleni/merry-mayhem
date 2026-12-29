import {initializeApp} from 'https://www.gstatic.com/firebasejs/10.14.1/firebase-app.js';
import {getAuth,signInAnonymously,onAuthStateChanged} from 'https://www.gstatic.com/firebasejs/10.14.1/firebase-auth.js';
import {getDatabase,ref,get,set,update,onValue,runTransaction,serverTimestamp} from 'https://www.gstatic.com/firebasejs/10.14.1/firebase-database.js';
import {firebaseConfig} from './firebase-config.js?v=100';
const app=initializeApp(firebaseConfig),auth=getAuth(app),db=getDatabase(app);export const ready=new Promise((resolve,reject)=>{let off=onAuthStateChanged(auth,async u=>{off();try{if(!u)await signInAnonymously(auth);resolve(auth.currentUser.uid)}catch(e){reject(e)}},reject)});
export const room=(code,path='')=>ref(db,`v90/${code}${path?'/'+path:''}`);export {get,set,update,onValue,runTransaction,serverTimestamp};

let offset=0;
onValue(ref(db,'.info/serverTimeOffset'),s=>{offset=s.val()||0});
export const now=()=>Date.now()+offset;
