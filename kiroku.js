'use strict';
/* 記録の保存と控え。記録はこのiPadの中（IndexedDB）だけに置く。ネットには送らない（index.html の決まりでも、外への通信を止めてある） */
const MIHON=/[?&]mihon/.test(location.search);           // 見本の数字で見るとき。本物の記録とは別の入れ物を使う
const DB_NA=MIHON?'kakeibo-ipad-mihon':'kakeibo-ipad';   // 名前を変えると前の記録が見えなくなるので、変えない
const HIKAE_KAZU=14;

/* 記録の形を変えたときの直し方。IKOU[1] は、形1を形2に直す。例： 1:k=>{k.atarashii=[];k.kata=2} */
const IKOU={};

let db_=null;
const machi=r=>new Promise((ok,ng)=>{r.onsuccess=()=>ok(r.result);r.onerror=()=>ng(r.error)});
function hiraku(){
 return db_||(db_=new Promise((ok,ng)=>{const r=indexedDB.open(DB_NA,1);
  r.onupgradeneeded=()=>{r.result.createObjectStore('ima');r.result.createObjectStore('hikae')};
  r.onsuccess=()=>{r.result.onversionchange=()=>r.result.close();ok(r.result)};r.onerror=()=>{db_=null;ng(r.error)}}))}
const owari=t=>new Promise((ok,ng)=>{t.oncomplete=()=>ok();t.onabort=t.onerror=()=>ng(t.error||new Error('保存が止まりました'))});

/* 記録の形が正しいか。控えを戻すときにも使う。だめなら理由を返す */
function kataMiru(k){
 if(!k||typeof k!=='object'||!Number.isInteger(k.kata))return'このアプリの控えではありません';
 if(k.kata>KATA)return'新しい版のアプリで作った記録です。アプリを新しくしてから開いてください';
 const h=(a,f)=>Array.isArray(a)&&a.every(f),kin=x=>Number.isInteger(x),moji=x=>typeof x==='string';
 if(!h(k.kiroku,x=>x&&moji(x.id)&&hiOk(x.hi)&&kin(x.kin)&&(x.shu==='out'||x.shu==='in')&&moji(x.cat)))return'使ったお金の記録が壊れています';
 if(!h(k.zandaka,x=>x&&moji(x.id)&&hiOk(x.hi)&&kin(x.kin)&&moji(x.kouza)))return'残高の記録が壊れています';
 if(!h(k.yotei,x=>x&&moji(x.id)&&hiOk(x.hi)&&kin(x.kin)&&['1','tsuki','nen'].includes(x.kuri)))return'予定の記録が壊れています';
 if(!k.hoshii||!h(k.hoshii.mono,x=>x&&moji(x.id)&&kin(x.kin))||!h(k.hoshii.waku,x=>Array.isArray(x)&&moji(x[0])&&kin(x[1])))return'ほしいものの記録が壊れています';
 if(!k.cats||!h(k.cats.out,moji)||!h(k.cats.in,moji)||!h(k.how,moji)||!k.settei||!k.oboe)return'設定が壊れています';
 return''}

async function hikaeOku(k,wake){
 const d=await hiraku(),t=d.transaction('hikae','readwrite'),s=t.objectStore('hikae');s.put({wake,itsu:new Date().toISOString(),kiroku:k},new Date().toISOString()+' '+wake);
 const r=s.getAllKeys();r.onsuccess=()=>{for(const w of['1日1回','ほか']){const a=r.result.filter(x=>(x.slice(25)==='1日1回')===(w==='1日1回')).sort();for(const x of a.slice(0,Math.max(0,a.length-HIKAE_KAZU)))s.delete(x)}};
 return owari(t)}
async function hikaeIchiran(){const d=await hiraku();return(await machi(d.transaction('hikae').objectStore('hikae').getAll())).sort((a,b)=>a.itsu<b.itsu?1:-1)}

/* 読む。形が古ければ、控えを取ってから新しい形に直す */
async function kirokuYomu(kyou){
 const d=await hiraku();let k=await machi(d.transaction('ima').objectStore('ima').get('k'));
 if(MIHON&&(!k||k.hajimeta!==kyou)){const m=mihonTsukuru(kyou);m.rev=k?k.rev:0;return{k:m}}   // 見本は、毎日作り直す
 if(!k)return{k:atarashii(kyou),hatsu:true};
 if(k.kata>KATA)return{k,dame:kataMiru(k)};
 if(k.kata<KATA){await hikaeOku(k,'更新の前');k=JSON.parse(JSON.stringify(k));while(k.kata<KATA){const mae=k.kata;IKOU[mae](k);if(k.kata<=mae)throw new Error('形の直し方がまちがっています')}await kirokuKaku(k,kyou)}
 return{k}}

let hikaeHi='';
/* 書く。別の画面が先に書いていたら 'furui' で断る（上書きで消さないため）。1日の最初に書く前の記録は、控えに残す */
async function kirokuKaku(k,kyou){
 const d=await hiraku();
 if(hikaeHi!==kyou){const mae=await machi(d.transaction('ima').objectStore('ima').get('k'));if(mae&&mae.kiroku.length+mae.zandaka.length+mae.yotei.length+mae.hoshii.mono.length){const a=await hikaeIchiran();if(!a.some(x=>x.wake==='1日1回'&&ymd(new Date(x.itsu))===kyou))await hikaeOku(mae,'1日1回')}hikaeHi=kyou}
 const t=d.transaction('ima','readwrite'),s=t.objectStore('ima');let furui=false;
 const r=s.get('k');r.onsuccess=()=>{if(r.result&&r.result.rev!==k.rev){furui=true;t.abort();return}k.rev++;s.put(k,'k')};
 try{await owari(t)}catch(e){if(furui)throw new Error('furui');throw e}
 if(tsuushin)tsuushin.postMessage('kawatta')}
/* 同じiPadで2つ開いているとき、片方で変えたら、もう片方も読み直す */
const tsuushin='BroadcastChannel'in window?new BroadcastChannel(DB_NA):null;

/* 控えをファイルに書き出す。iPadでは「ファイルに保存」などを選ぶ画面が出る */
async function hikaeDasu(k,kyou){
 const na=`家計簿の控え_${kyou}.json`,f=new File([JSON.stringify({app:'kakeibo-ipad',dashita:new Date().toISOString(),kiroku:k})],na,{type:'application/json'});
 if(navigator.maxTouchPoints>1&&navigator.canShare&&navigator.canShare({files:[f]})){try{await navigator.share({files:[f]});return true}catch(e){if(e.name==='AbortError')return false}}
 const a=document.createElement('a');a.href=URL.createObjectURL(f);a.download=na;document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(a.href),6e4);return true}
/* 控えのファイルを読む。だめなら理由を投げる */
async function hikaeYomu(file){
 let o;try{o=JSON.parse(await file.text())}catch(e){throw new Error('控えのファイルとして読めませんでした')}
 if(!o||o.app!=='kakeibo-ipad')throw new Error('このアプリの控えではありません');const k=o.kiroku;while(k&&Number.isInteger(k.kata)&&k.kata<KATA&&IKOU[k.kata])IKOU[k.kata](k);
 const w=kataMiru(k);if(w)throw new Error(w);return{k,dashita:o.dashita}}
