'use strict';
/* 計算だけのファイル。画面にも保存にも触らないので、これだけで試せる（試し/keisan_test.js）。
   日は '2026-12-31'、月は '2026-12' の文字で扱う。古いiPad（iPadOS 15.4）でも動く書き方にする */
const KATA=1;   // 記録の形の番号。形を変えるときは1つ上げて、kiroku.js の IKOU に直し方を足す
const OUT_CATS=['食費','外食','日用品','交通','服・美容','趣味・娯楽','交際','医療','住まい','水道・光熱','通信','サブスク','教育','保険・税金','旅行','その他'];
const IN_CATS=['給料','バイト代','お小遣い','賞与','その他の収入'];
const atarashii=kyou=>({kata:KATA,rev:0,hajimeta:kyou,kiroku:[],zandaka:[],yotei:[],hoshii:{waku:[],mono:[]},
 cats:{out:OUT_CATS.slice(),in:IN_CATS.slice()},how:['現金','カード','電子マネー','口座から'],oboe:{},settei:{pace:'heikin',paceKin:0,hikae:''}});

const nibu=n=>String(n).padStart(2,'0');
const ymd=d=>`${d.getFullYear()}-${nibu(d.getMonth()+1)}-${nibu(d.getDate())}`;
const D=s=>new Date(s+'T00:00:00');
const nichi=(a,b)=>Math.round((D(a)-D(b))/864e5);
const hiTasu=(s,n)=>{const d=D(s);d.setDate(d.getDate()+n);return ymd(d)};
const tsukiNo=s=>s.slice(0,7);
const tsukiTasu=(t,n)=>{const k=+t.slice(0,4)*12+ +t.slice(5,7)-1+n;return`${Math.floor(k/12)}-${nibu(k%12+1)}`};
const nissu=t=>new Date(+t.slice(0,4),+t.slice(5,7),0).getDate();
const hiOk=s=>/^\d{4}-\d{2}-\d{2}$/.test(s)&&!isNaN(D(s))&&ymd(D(s))===s;
const wa=a=>a.reduce((s,x)=>s+x,0);

/* 金額の文字を数にする。全角・カンマ・円・▲にも対応。数でなければ null */
function kinYomu(v){
 const s=String(v??'').normalize('NFKC').replace(/[¥,円\s]/g,'').replace(/^[▲△−–―ー]/,'-');
 return/^[-+]?\d+(\.\d+)?$/.test(s)?Math.round(+s):null}

/* 月ごとの合計。{ '2026-12': {out, in, cat:{食費:…}, kazu} } */
function tsukiBetsu(kiroku){
 const o={};
 for(const x of kiroku){const t=tsukiNo(x.hi),m=o[t]||(o[t]={out:0,in:0,cat:{},kazu:0});m[x.shu]+=x.kin;m.kazu++;if(x.shu==='out')m.cat[x.cat]=(m.cat[x.cat]||0)+x.kin}
 return o}

/* 平均に使える月。先月までで、記録がある月だけ。記録を始めた月は、5日までの記録があるときだけ入れる（途中から始めた月は少なく出るため） */
function sorotta(k,kyou){
 if(!k.kiroku.length)return[];const hs=k.kiroku.map(x=>x.hi).sort(),ari=new Set(hs.map(tsukiNo)),ima=tsukiNo(kyou),saisho=tsukiNo(hs[0]);
 return[...ari].sort().filter(t=>t<ima&&(t!==saisho||+hs[0].slice(8)<=5))}

/* 予想に使う、1か月あたりの収入と支出。「毎月はないもの」（ikkai）は入れない */
function pace(k,kyou){
 const s=k.settei,ts=sorotta(k,kyou),tsukau=s.pace==='sengetsu'?ts.slice(-1):ts.slice(-6);
 if(s.pace==='te')return{ari:true,te:true,tsuki:[],in:0,out:0,sa:s.paceKin,hazushi:0};
 if(!tsukau.length)return{ari:false,tsuki:[],in:0,out:0,sa:0,hazushi:0};
 const a=k.kiroku.filter(x=>tsukau.includes(tsukiNo(x.hi))),kei=(shu,i)=>wa(a.filter(x=>x.shu===shu&&!!x.ikkai===i).map(x=>x.kin)),n=tsukau.length;
 const i=kei('in',false)/n,o=kei('out',false)/n;return{ari:true,tsuki:tsukau,in:i,out:o,sa:i-o,hazushi:kei('out',true)+kei('in',true),shunyuNashi:tsukau.filter(t=>!a.some(x=>x.shu==='in'&&tsukiNo(x.hi)===t))}}

/* 口座の残高を、日ごとの合計にする。kazu は、そのときの口座の数 */
function zanSuii(z){
 const ima={};return[...new Set(z.map(x=>x.hi))].sort().map(hi=>{for(const x of z)if(x.hi===hi)ima[x.kouza]=x.kin;return{hi,kin:wa(Object.values(ima)),kazu:Object.keys(ima).length,uchi:{...ima}}})}

/* 予定の次の日。毎月31日は、短い月では月末にする（もとの日は bi に残す） */
function tsugiHi(y){
 if(y.kuri==='1')return null;const t=tsukiTasu(tsukiNo(y.hi),y.kuri==='nen'?12:1);return`${t}-${nibu(Math.min(y.bi||+y.hi.slice(8),nissu(t)))}`}
/* made までに来る日を全部 */
function yoteiHi(y,made){const r=[];let q={...y};while(q.hi<=made&&r.length<600){r.push(q.hi);const n=tsugiHi(q);if(!n)break;q={...q,hi:n}}return r}

/* 預金の予想の線。毎月の差し引き sa を日割りで足し、一回だけ・毎年の予定をその日に足す（毎月の予定は、平均に入っているので足さない）。
   0円になる日があれば zero */
function yosen(zan,hi,sa,yotei,nen=3){
 const made=hiTasu(hi,Math.round(365.25*nen)),per=sa*12/365.25,ten=[{hi,kin:zan}];let d=hi,k=zan;
 const de=yotei.filter(y=>y.kuri!=='tsuki').flatMap(y=>yoteiHi(y,made).map(h=>({hi:h<=hi?hiTasu(hi,1):h,kin:y.shu==='in'?y.kin:-y.kin,na:y.na}))).sort((a,b)=>a.hi<b.hi?-1:a.hi>b.hi?1:b.kin-a.kin);
 const susumu=h=>{const g=nichi(h,d),n=k+per*g;if(n<0){const z=hiTasu(d,Math.floor(k/-per));ten.push({hi:z,kin:0});return z}d=h;k=n;return null};
 if(k<=0)return{ten,zero:hi,de};
 for(const n of de){const z=susumu(n.hi);if(z)return{ten,zero:z,de};ten.push({hi:d,kin:k});if(k+n.kin<0){ten.push({hi:d,kin:0});return{ten,zero:d,de}}k+=n.kin;ten.push({hi:d,kin:k,na:n.na,sa:n.kin})}
 const z=susumu(made);if(z)return{ten,zero:z,de};ten.push({hi:made,kin:k});return{ten,zero:null,de}}
/* 線の上の、ある日の額 */
function sennoKin(ten,h){for(let i=ten.length-2;i>=0;i--){const a=ten[i],b=ten[i+1];if(h>=a.hi){const n=nichi(b.hi,a.hi);return h>=b.hi||!n?b.kin:a.kin+(b.kin-a.kin)*nichi(h,a.hi)/n}}return ten[0].kin}

/* ほしいもの。毎月の枠をためて、上から順に「いちばん早く買える月」を決める。使わなかった枠は次の月に残る。
   先に決めたものの分を、あとのものが食べないように、その月から先の残りがずっと足りる月だけを選ぶ */
const wakuNo=(waku,t)=>{let k=0;for(const[m,v]of waku)if(m<=t)k=v;return k};
function keikaku(h,kyou,kazu=120){
 const r={itsu:{},tama:0,ari:h.waku.length>0&&h.waku.some(x=>x[1]>0)};if(!r.ari)return r;
 const ima=tsukiNo(kyou),hajime=h.waku[0][0]<ima?h.waku[0][0]:ima,katta=h.mono.filter(m=>m.katta&&tsukiNo(m.katta.hi)>=hajime);
 let z=-wa(katta.map(m=>m.katta.kin));for(let t=hajime;t<ima;t=tsukiTasu(t,1))z+=wakuNo(h.waku,t);
 const ts=[];for(let i=0,t=ima;i<kazu;i++,t=tsukiTasu(t,1)){z+=wakuNo(h.waku,t);ts.push({t,z})}r.tama=ts[0].z;
 for(const m of h.mono){if(m.katta)continue;let i=-1,mi=Infinity;for(let j=ts.length-1;j>=0;j--){mi=Math.min(mi,ts[j].z);if(mi>=m.kin&&(!m.itsu||ts[j].t>=m.itsu))i=j}
  if(i>=0){for(let j=i;j<ts.length;j++)ts[j].z-=m.kin;r.itsu[m.id]=ts[i].t}}
 return r}
