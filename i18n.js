import {titlesEN} from './questions-en.js?v=100';
export const lang=v=>v==='en'?'en':'it';
export function localQ(q,l){return l==='en'?{...q,text:q.textEN||q.text,options:q.optionsEN||q.options,label:titlesEN[q.type]}:q}
export const tr=(l,it,en)=>l==='en'?en:it;
export {titlesEN};
