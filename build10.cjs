// Developer only. Node 20+, npm install --no-save esbuild@0.28.2 acorn@8, then node build10.cjs.
const fs=require('fs'),es=require('esbuild'),acorn=require('acorn'),path=require('path');
const compat=`
if(!Object.entries)Object.entries=function(o){return Object.keys(o).map(function(k){return [k,o[k]]})};
if(!Object.values)Object.values=function(o){return Object.keys(o).map(function(k){return o[k]})};
if(!Object.fromEntries)Object.fromEntries=function(items){var out={};Array.from(items).forEach(function(a){Object.defineProperty(out,a[0],{value:a[1],enumerable:true,configurable:true,writable:true})});return out};
if(!Array.prototype.flatMap)Array.prototype.flatMap=function(f,x){return [].concat.apply([],this.map(f,x))};
if(!String.prototype.padStart)String.prototype.padStart=function(n,s){var a=String(this);while(a.length<n)a=(s||' ').slice(0,1)+a;return a};
if(!window.queueMicrotask)window.queueMicrotask=function(f){Promise.resolve().then(f)};
if(!window.globalThis)window.globalThis=window;
`;
const plugin={name:'firebase-web',setup(b){
 b.onResolve({filter:/^https:\/\/www.gstatic.com\/firebasejs\/10\.14\.1\/firebase-(app|auth|database)\.js$/},o=>({path:o.path,namespace:'firebase-web'}));
 b.onLoad({filter:/.*/,namespace:'firebase-web'},async({path})=>{const res=await fetch(path);if(!res.ok)throw Error(path);return {contents:await res.text(),loader:'js'}});
}};
(async()=>{const opts={entryPoints:{'screen10':'tv.js','phone10':'player.js','entry10':'entry.js','demo-tv10':'preview.js'},absWorkingDir:__dirname,outdir:'.',target:'chrome55',format:'iife',bundle:true,minify:true,plugins:[plugin],legalComments:'inline',banner:{js:compat},write:false};
const r=await es.build(opts);
for(let o of r.outputFiles){acorn.parse(o.text,{ecmaVersion:2017,sourceType:'script'});fs.mkdirSync(path.dirname(o.path),{recursive:true});fs.writeFileSync(o.path,o.contents);console.log(o.path,o.contents.length,'ES2017 ok')}})().catch(e=>{console.log(String(e).slice(0,350));process.exitCode=1})
