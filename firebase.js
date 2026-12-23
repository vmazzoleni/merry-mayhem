import {initializeApp} from 'https://www.gstatic.com/firebasejs/10.14.1/firebase-app.js';
import {getAuth,signInAnonymously,onAuthStateChanged} from 'https://www.gstatic.com/firebasejs/10.14.1/firebase-auth.js';
import {getDatabase,ref,get,set,update,onValue,runTransaction,serverTimestamp} from 'https://www.gstatic.com/firebasejs/10.14.1/firebase-database.js';
import {firebaseConfig} from './firebase-config.js?v=71';
const app=initializeApp(firebaseConfig),auth=getAuth(app),db=getDatabase(app);await new Promise((resolve,reject)=>{let off=onAuthStateChanged(auth,async u=>{off();try{if(!u)await signInAnonymously(auth);resolve()}catch(e){reject(e)}})});
export const uid=auth.currentUser.uid;export const room=(code,path='')=>ref(db,`v71/${code}${path?'/'+path:''}`);export {get,set,update,onValue,runTransaction,serverTimestamp};
