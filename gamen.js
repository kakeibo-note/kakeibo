'use strict';
/* 画面。版（HAN）と「変わったこと」（KAWATTA）は、試し/han.py で変える。sw.js の版と同じでないと、新しい版に切り替わらない */
const HAN='2026.12.31-4',KAWATTA='マネーフォワードから書き出した記録（CSV）を入れられるようにしました';
let K=null,tab='today',mTsuki='',mKazu=60,yomuDake=false;
const kyou=()=>ymd(new Date());
const atarashiiId=()=>Date.now().toString(36)+Math.random().toString(36).slice(2,7);
const kazu=n=>n.toLocaleString('ja-JP');
const opt=(a,v)=>a.map(x=>{const[k,n]=Array.isArray(x)?x:[x,x];return`<option value="${esc(k)}"${k===v?' selected':''}>${esc(n)}</option>`}).join('');
const cats=(shu,v)=>opt(v&&!K.cats[shu].includes(v)?K.cats[shu].concat(v):K.cats[shu],v);
/* 見出しは「、」の所で折り返す（言葉の途中で切れないように） */
const kugiru=()=>{for(const e of document.querySelectorAll('main h1'))e.innerHTML=(e.textContent.match(/[^、]+、?/g)||[]).map(x=>`<span>${esc(x)}</span>`).join('')};
const dame=b=>{$('dame-obi').hidden=!b;$('dame-bun').textContent=b||''};

/* ---- 変えて、保存する ---- */
let retsu=Promise.resolve(),chuu=0,shiraseT=0;
/* f(k) で記録を変えて保存する。前の形を取っておき、「取り消す」で戻せる。続けて押されても、順に1つずつ行う */
function kaeru(f,bun,modosu=true){chuu++;return retsu=retsu.then(()=>naka(f,bun,modosu)).catch(()=>false).then(r=>{chuu--;kirikaeMiru();return r})}
async function naka(f,bun,modosu){
 if(yomuDake)return false;const mae=JSON.stringify(K),n=JSON.parse(mae);if(f(n)===false)return false;
 try{await kirokuKaku(n,kyou())}catch(e){if(e.message==='furui'){K=(await kirokuYomu(kyou())).k;kaku();shirase('別の画面で変わっていたので、読み直しました。もう一度入れてください')}else dame('保存できませんでした。iPadの空きが足りないかもしれません。控えを書き出してから、アプリを開き直してください');return false}
 K=n;dame('');if(!MIHON&&navigator.storage&&navigator.storage.persist)navigator.storage.persist().catch(()=>{});
 kaku();if(bun)shirase(bun,modosu?()=>kaeru(k=>{const r=k.rev;for(const x of Object.keys(k))delete k[x];Object.assign(k,JSON.parse(mae),{rev:r})},'取り消しました',false):null);return true}
function shirase(bun,modosu){const e=$('shirase'),b=e.querySelector('button');clearTimeout(shiraseT);e.querySelector('span').textContent=bun;b.hidden=!modosu;b.onclick=()=>{e.hidden=true;modosu()};e.hidden=true;void e.offsetWidth;e.hidden=false;shiraseT=setTimeout(()=>{e.hidden=true},modosu?8000:4000)}
const oboeru=(k,x)=>{const q=miseKagi(x.mise);if(q)k.oboe[x.shu+'|'+q]=x.cat};

/* ---- 窓（入れる・直す） ---- */
let madoF=null;
function mado(dai,html,f,{ok='保存',keshi=null,hiroi=false}={}){
 $('mado').className=hiroi?'hiroi':'';$('mado-form').innerHTML=`<h2>${esc(dai)}</h2>${html}<p class="ayamari" role="alert" hidden></p><div class="ashi">${f?`<button class="omo">${esc(ok)}</button>`:''}<button type="button" data-do="tojiru">${f?'やめる':'閉じる'}</button>${keshi?`<button type="button" class="keshi" id="mado-keshi">${esc(keshi[0])}</button>`:''}</div>`;
 madoF=f;if(keshi)$('mado-keshi').onclick=async()=>{$('mado').close();keshi[1]()};if(!$('mado').open)$('mado').showModal();$('mado').scrollTop=0}
const ayamari=(b,e)=>{const p=$('mado-form').querySelector('.ayamari');p.textContent=b;p.hidden=!b;if(e)e.focus();return false};
$('mado-form').onsubmit=async e=>{e.preventDefault();if(!madoF)return;const b=e.target.querySelector('.omo');if(b.disabled)return;b.disabled=true;try{if(await madoF(e.target.elements)!==false)$('mado').close()}finally{b.disabled=false}};
$('mado').addEventListener('close',()=>{madoF=null;$('mado-form').innerHTML='';kirikaeMiru()});
/* 欄の値を確かめる。だめなら理由を出して null */
const yKin=(e,na='金額',min=1)=>{const v=kinYomu(e.value);if(v===null||v<min||Math.abs(v)>999999999){ayamari(`${na}を数字で入れてください`,e);return null}return v};
const yHi=(e,max)=>{if(!hiOk(e.value)){ayamari('日を選んでください',e);return null}if(max&&e.value>max){ayamari('先の日です。これからの支払いは「予定」に入れてください',e);return null}return e.value};
const yNa=(e,na='名前')=>{const v=e.value.trim();if(!v){ayamari(`${na}を入れてください`,e);return null}return v};

/* ---- 今日 ---- */
let iAuto=true;
const ireShu=()=>$('ire').elements.shu.value;
function kakuIreCat(){const s=ireShu();$('i-cat').innerHTML=K.cats[s].map(c=>`<label><input type="radio" name="cat" value="${esc(c)}"><span>${esc(c)}</span></label>`).join('');iAuto=true;$('i-how').innerHTML=opt(K.how)}
function ireKesu(){$('i-kin').value='';$('i-mise').value='';$('i-ayamari').hidden=true;for(const r of $('i-cat').querySelectorAll('input'))r.checked=false;iAuto=true}
$('i-cat').addEventListener('change',()=>{iAuto=false});
$('ire').addEventListener('change',e=>{if(e.target.name==='shu')kakuIreCat()});
$('i-mise').addEventListener('input',()=>{if(!iAuto)return;const c=cateAteru($('i-mise').value,ireShu(),K);for(const r of $('i-cat').querySelectorAll('input'))r.checked=r.value===c});
$('i-kin').addEventListener('blur',()=>{const v=kinYomu($('i-kin').value);if(v!==null)$('i-kin').value=kazu(v)});
$('ire').onsubmit=async e=>{e.preventDefault();
 const no=(b,x)=>{$('i-ayamari').textContent=b;$('i-ayamari').hidden=false;if(x)x.focus()},kin=kinYomu($('i-kin').value),shu=ireShu(),cat=(($('i-cat').querySelector('input:checked'))||{}).value,hi=$('i-hi').value;
 if(!(kin>0&&kin<1e9))return no('金額を数字で入れてください',$('i-kin'));if(!cat)return no('カテゴリを選んでください');if(!hiOk(hi))return no('日を選んでください');if(hi>kyou())return no('先の日です。これからの支払いは「予定」に入れてください');
 const x={id:atarashiiId(),hi,kin,shu,cat,mise:$('i-mise').value.trim(),how:$('i-how').value,tsukutta:Date.now()};document.activeElement.blur();
 if(await kaeru(k=>{k.kiroku.push(x);oboeru(k,x)},`${x.mise||cat} ${yen(kin)}を入れました`))ireKesu()};
const kingaku=x=>x.shu==='in'?`＋${yen(x.kin)}`:x.kin<0?`${yen(-x.kin)} 戻り`:yen(x.kin);
const gyo=x=>`<button class="gyo" data-do="naosu" data-id="${esc(x.id)}"><span class="hi">${md(x.hi)}</span><span>${esc(x.mise||x.cat)}<small>${[x.mise?x.cat:'',x.how,x.ikkai?'毎月はないもの':''].filter(Boolean).map(esc).join('・')}</small></span><b>${kingaku(x)}</b></button>`;
function kakuToday(){
 const h=kyou(),t=tsukiNo(h),b=tsukiBetsu(K.kiroku),m=b[t]||{out:0,in:0},mae=tsukiTasu(t,-1),hatsu=!K.kiroku.length;
 $('t-dai').textContent=m.out>0?`${getsu(t)}は、これまでに${yen(m.out)}使いました`:'使ったお金を、ここに入れます';
 if(!$('i-cat').children.length)kakuIreCat();if(!$('i-hi').value)$('i-hi').value=h;$('i-hi').max=h;
 $('mise-kouho').innerHTML=[...new Set(K.kiroku.slice(-400).map(x=>x.mise).filter(Boolean))].slice(-80).reverse().map(x=>`<option value="${esc(x)}">`).join('');
 let hiku='';if(sorotta(K,h).includes(mae)){const d=Math.min(+h.slice(8),nissu(mae)),o=wa(K.kiroku.filter(x=>x.shu==='out'&&tsukiNo(x.hi)===mae&&+x.hi.slice(8)<=d).map(x=>x.kin)),sa=m.out-o;hiku=Math.abs(sa)<100?`先月の${d}日までと同じくらい`:`先月の${d}日までより ${man(Math.abs(sa))}${sa>0?'多い':'少ない'}`}
 const mado14=hiTasu(h,14),y=K.yotei.filter(x=>x.hi<=mado14).sort((a,b)=>a.hi<b.hi?-1:1),L=[];
 if(hatsu)L.push(['はじめに','使ったお金を1つ入れると、ここに今月の合計が出ます。分からない所は、見本を見ると早いです。','<button data-do="mihon">見本を見る</button>']);
 const zs=zanSuii(K.zandaka),zh=zs.length?zs[zs.length-1].hi:'';
 if(!hatsu&&!zh)L.push(['口座の残高を入れると、先の予想が出ます','','<button data-do="zandaka">残高を入れる</button>']);else if(zh&&nichi(h,zh)>=31)L.push(['口座の残高を新しくする',`前に入れたのは${md(zh)}です。`,'<button data-do="zandaka">残高を入れる</button>']);
 const hk=K.settei.hikae;if(K.kiroku.length>=10&&(!hk||nichi(h,hk)>=30))L.push(['控えをファイルに残す',hk?`前に残したのは${md(hk)}です。`:'iPadがこわれても、控えがあれば記録を戻せます。','<button data-do="hikaeDasu">控えを書き出す</button>']);
 $('t-migi').innerHTML=`<div class="suji"><div><span class="s">${getsu(t)}の収入</span><strong>${yen(m.in)}</strong></div><div><span class="s">${getsu(t)}の差し引き</span><strong>${yen(m.in-m.out)}</strong></div></div>${hiku?`<p class="s" style="margin-bottom:20px">使ったお金は、${hiku}です</p>`:''}`
  +(y.length?`<h3>もうすぐの予定</h3>${y.map(x=>{const n=nichi(x.hi,h);return`<div class="kado" data-id="${esc(x.id)}"><div class="ue"><span>${esc(x.na)}</span><b>${x.shu==='in'?'＋':''}${yen(x.kin)}</b></div><small${n<0?' class="sugita"':''}>${md(x.hi)}　${n<0?`${-n}日過ぎています`:n?`あと${n}日`:'今日'}</small><div class="te"><button data-do="haratta">${x.shu==='in'?'入ってきた':'払った'}</button><button data-do="tobasu">今回はなし</button></div></div>`}).join('')}`:'')
  +(L.length?`<h3${y.length?' style="margin-top:20px"':''}>やること</h3>${L.map(x=>`<div class="kado"><b>${x[0]}</b>${x[1]?`<p>${x[1]}</p>`:''}<div class="te">${x[2]}</div></div>`).join('')}`:'');
 $('t-saikin').innerHTML=K.kiroku.length?K.kiroku.slice().sort((a,b)=>(b.tsukutta||0)-(a.tsukutta||0)||(a.hi<b.hi?1:-1)).slice(0,8).map(gyo).join('')+'<p class="s" style="margin-top:12px">押すと、直したり消したりできます。全部の記録は「月ごと」にあります。</p>':'<p class="kara">まだ何も入っていません。</p>'}
function naosu(id){
 const x=K.kiroku.find(x=>x.id===id);if(!x)return;
 mado(x.shu==='in'?'入ってきたお金を直す':'使ったお金を直す',`<div class="futatsu"><label>金額（円）<input name="kin" type="text" inputmode="${x.kin<0?'text':'numeric'}" value="${kazu(x.kin)}"></label><label>カテゴリ<select name="cat">${cats(x.shu,x.cat)}</select></label><label>お店・メモ<input name="mise" type="text" maxlength="60" value="${esc(x.mise)}"></label><label>日<input name="hi" type="date" value="${x.hi}" max="${kyou()}"></label><label>払い方<select name="how">${opt(x.how&&!K.how.includes(x.how)?K.how.concat(x.how):K.how,x.how)}</select></label></div><label class="check"><input type="checkbox" name="ikkai"${x.ikkai?' checked':''}><span>毎月はないもの<small style="display:block">先の予想を出すときの、毎月の平均に入れません</small></span></label>`,
  e=>{const v=kinYomu(e.kin.value);if(!v||Math.abs(v)>999999999)return ayamari('金額を数字で入れてください',e.kin);const hi=yHi(e.hi,kyou());if(!hi)return false;return kaeru(k=>{const y=k.kiroku.find(y=>y.id===id);if(!y)return false;Object.assign(y,{kin:v,cat:e.cat.value,mise:e.mise.value.trim(),hi,how:e.how.value});if(e.ikkai.checked)y.ikkai=true;else delete y.ikkai;oboeru(k,y)},'直しました')},
  {keshi:['この記録を消す',()=>kaeru(k=>{k.kiroku=k.kiroku.filter(y=>y.id!==id)},`${x.mise||x.cat} ${yen(Math.abs(x.kin))}を消しました`)]})}

/* ---- 月ごと ---- */
const iroIchiran=()=>{const o={};for(const x of K.kiroku)if(x.shu==='out')o[x.cat]=(o[x.cat]||0)+x.kin;const a=Object.entries(o).sort((a,b)=>b[1]-a[1]).slice(0,7).map(x=>x[0]);return c=>{const i=a.indexOf(c);return i<0?'':`--c${i+1}`}};
function kakuMonths(){
 const b=tsukiBetsu(K.kiroku),ts=Object.keys(b).sort(),ima=tsukiNo(kyou()),so=sorotta(K,kyou());
 for(const x of['m-zu-ran','m-naka','m-ran'])$(x).hidden=!ts.length;if(!ts.length){$('m-dai').textContent='記録を入れると、ここに月ごとの動きが出ます';return}
 if(!b[mTsuki])mTsuki=ts[ts.length-1];const zen=[];for(let t=ts[0];t<=ts[ts.length-1];t=tsukiTasu(t,1))zen.push({t,in:0,out:0,...b[t],tochu:!so.includes(t)});
 const m=b[mTsuki],sa=m.in-m.out,toch=mTsuki===ima;$('m-dai').textContent=toch?`${getsu(mTsuki)}は、いまのところ${man(Math.abs(sa))}の${sa<0?'赤字':'黒字'}`:`${tsukiYomi(mTsuki)}は、${man(Math.abs(sa))}の${sa<0?'赤字':'黒字'}`;
 const erabu=t=>{mTsuki=t;mKazu=60;kaku()};zuTsuki($('m-zu'),zen,mTsuki,erabu);$('m-tsuki').innerHTML=opt(ts.slice().reverse().map(t=>[t,tsukiYomi(t)]),mTsuki);$('m-tsuki').onchange=e=>erabu(e.target.value);
 const iro=iroIchiran(),r=Object.entries(m.cat).sort((a,b)=>b[1]-a[1]),mx=Math.max(1,...r.map(a=>a[1])),q=$('m-kotoba').value.trim();
 $('m-uchi').textContent=`${getsu(mTsuki)}に使った${yen(m.out)}の内訳`;zuEn($('m-en'),r,iro,`${getsu(mTsuki)}の支出`);
 $('m-bou').innerHTML=r.map(a=>`<button class="bou" data-do="catMiru" data-cat="${esc(a[0])}" aria-pressed="${q===a[0]}"><span>${esc(a[0])}</span><span><u style="width:${Math.max(0,a[1])/mx*100}%;background:var(${iro(a[0])||'--jiku'})"></u></span><span>${yen(a[1])}</span></button>`).join('')||'<p class="kara">この月の支出は、まだありません。</p>';kakuIchiran()}
function kakuIchiran(){
 const q=$('m-kotoba').value.normalize('NFKC').toLowerCase().trim(),a=K.kiroku.filter(x=>tsukiNo(x.hi)===mTsuki&&(!q||[x.mise,x.cat,x.how].join(' ').normalize('NFKC').toLowerCase().includes(q))).sort((a,b)=>a.hi<b.hi?1:a.hi>b.hi?-1:(b.tsukutta||0)-(a.tsukutta||0)),o=wa(a.filter(x=>x.shu==='out').map(x=>x.kin));
 $('m-ken').textContent=`${getsu(mTsuki)}の記録 ${kazu(a.length)}件${q?`（支出 ${yen(o)}）`:''}`;$('m-hyou').innerHTML=(a.slice(0,mKazu).map(gyo).join('')||'<p class="kara">当てはまる記録はありません。</p>')+(a.length>mKazu?`<div class="te"><button data-do="motto">続きを見る（あと${kazu(a.length-mKazu)}件）</button></div>`:'')}
$('m-kotoba').addEventListener('input',()=>{mKazu=60;kakuIchiran();for(const b of $('m-bou').querySelectorAll('.bou'))b.setAttribute('aria-pressed',b.dataset.cat===$('m-kotoba').value.trim())});

/* ---- 予想 ---- */
const YOSOU_KURI={'1':'一回だけ',tsuki:'毎月',nen:'毎年'};
function kakuYosou(){
 const h=kyou(),zs=zanSuii(K.zandaka),z=zs[zs.length-1],p=pace(K,h),w=p.te?0:wakuNo(K.hoshii.waku,tsukiNo(h)),sa=p.sa-w,s=z&&p.ari?yosen(z.kin,z.hi,sa,K.yotei):null,nen=s&&!s.zero?sennoKin(s.ten,hiTasu(z.hi,365)):0;
 $('y-zu-ran').hidden=!z;$('y-suji').hidden=!z;$('y-kouza-ran').hidden=!z;$('y-sen').hidden=!s;
 $('y-dai').textContent=!z?'口座の残高を入れると、これからの預金の動きが見えます':!s?`預金は、合わせて${yen(z.kin)}です`:s.zero?`いまのペースだと、預金は${tsukiYomi(s.zero)}ごろになくなります`:`いまのペースなら、1年後の預金は約${man(nen)}です`;
 $('y-bun').textContent=!z?'銀行の口座と、手元の現金などを入れます。月に1回、同じころに入れると、動きがよく分かります。':!s?'予想を出すには、ひと月分の記録がいります。すぐに見たいときは、下で「自分で決める」を選んで、毎月いくら増えるか（減るなら −5000 のように）を入れてください。':'';$('y-bun').hidden=!$('y-bun').textContent;if(!z)return;
 const na=p.te?'自分で決めた額':p.ari?p.tsuki.length===1?`${getsu(p.tsuki[0])}と同じ`:`${getsu(p.tsuki[0])}〜${getsu(p.tsuki[p.tsuki.length-1])}の平均`:'';
 $('y-suji').innerHTML=[['預金の合計',yen(z.kin),`${md(z.hi)}に入れた残高${z.kazu>1?`（${z.kazu}つの合計）`:''}`],...(p.ari?[['毎月の差し引き',yen(sa),p.te?na:`${na}。収入 ${man(p.in)}、支出 ${man(p.out)}${w?`、ほしいものの枠 ${man(w)}`:''}`],s.zero?['預金がもつ期間',(n=>n<1?'1か月以内':n<24?`約${Math.floor(n)}か月`:`約${Math.floor(n/12)}年`)(nichi(s.zero,z.hi)/30.44),'いまのペースが続くとき']:['1年後の預金',man(nen),'いまのペースが続くとき']]:[])].map(a=>`<div><span class="s">${a[0]}</span><strong>${a[1]}</strong><span class="s">${esc(a[2])}</span></div>`).join('');
 $('y-pace').value=K.settei.pace;$('y-te-ran').hidden=K.settei.pace!=='te';if(document.activeElement!==$('y-te'))$('y-te').value=kazu(K.settei.paceKin);zuYosou($('y-zu'),zs,s);
 $('y-memo').textContent=s?['点線は、毎月の差し引きがこのまま続くとしたときの予想です。',s.de.length?'「予定」に入れた一回だけの支払い・入金と、毎年のものは、その日に足し引きしています。毎月のものは、平均に入っているとして足していません。':'',p.hazushi>0?'「毎月はないもの」の印を付けた記録は、平均に入れていません。':'',w?'ほしいものの枠は、毎月使うとして引いています。':'',p.shunyuNashi&&p.shunyuNashi.length?`${p.shunyuNashi.map(getsu).join('・')}は収入の記録がないので、実際より悪く出ているかもしれません。`:''].join(''):'';
 const kz=[...new Set(K.zandaka.map(x=>x.kouza))];$('y-kouza').innerHTML=kz.map(n=>{const x=K.zandaka.filter(x=>x.kouza===n).sort((a,b)=>a.hi<b.hi?1:-1)[0];return`<button class="gyo" data-do="kouza" data-na="${esc(n)}"><span class="hi">${md(x.hi)}</span><span>${esc(n)}</span><b>${yen(x.kin)}</b></button>`}).join('')+'<p class="s" style="margin-top:12px">押すと、名前を変えたり、入れた残高を直したりできます。</p>'}
$('y-pace').onchange=e=>kaeru(k=>{k.settei.pace=e.target.value});
$('y-te').onchange=e=>{const v=kinYomu(e.target.value);if(v===null||Math.abs(v)>99999999)return shirase('毎月の差し引きを、数字で入れてください');kaeru(k=>{k.settei.paceKin=v})};
function zandaka(){
 const kz=[...new Set(K.zandaka.map(x=>x.kouza))],ran=(na,i)=>na?`<label>${esc(na)}（円）<input name="k${i}" data-na="${esc(na)}" type="text" inputmode="text" maxlength="14" placeholder="前は ${yen(K.zandaka.filter(x=>x.kouza===na).sort((a,b)=>a.hi<b.hi?1:-1)[0].kin)}"></label>`:'';
 mado('口座の残高を入れる',`<label>いつの残高<input name="hi" type="date" value="${kyou()}" max="${kyou()}"></label><div class="futatsu">${kz.map(ran).join('')}</div><h3>${kz.length?'口座を足す':'口座'}</h3><div class="futatsu"><label>名前<input name="na" type="text" maxlength="20" placeholder="例：銀行、現金"></label><label>残高（円）<input name="kin" type="text" inputmode="text" maxlength="14"></label></div>${kz.length?'<p class="s" style="margin:0">空のままの口座は、前の残高を使います。</p>':'<p class="s" style="margin:0">2つ目の口座は、もう一度このボタンから足せます。</p>'}`,
  e=>{const hi=yHi(e.hi,kyou());if(!hi)return false;const a=[];for(const x of $('mado-form').querySelectorAll('[data-na]'))if(x.value.trim()){const v=yKin(x,x.dataset.na,-999999999);if(v===null)return false;a.push([x.dataset.na,v])}
   const n=e.na.value.trim();if(n||e.kin.value.trim()){if(!n)return ayamari('口座の名前を入れてください',e.na);const v=yKin(e.kin,'残高',-999999999);if(v===null)return false;if(kz.includes(n))return ayamari('同じ名前の口座が、もうあります',e.na);a.push([n,v])}
   if(!a.length)return ayamari('残高を入れてください');return kaeru(k=>{for(const[n,v]of a){k.zandaka=k.zandaka.filter(x=>x.hi!==hi||x.kouza!==n);k.zandaka.push({id:atarashiiId(),hi,kouza:n,kin:v})}},'残高を入れました')})}
function kouza(na){
 const a=K.zandaka.filter(x=>x.kouza===na).sort((a,b)=>a.hi<b.hi?1:-1);
 mado(na,`<label>口座の名前<input name="na" type="text" maxlength="20" value="${esc(na)}"></label><h3>入れた残高</h3><div class="futatsu">${a.slice(0,12).map(x=>`<label>${md(x.hi)}<input data-zan="${esc(x.id)}" type="text" inputmode="text" maxlength="14" value="${kazu(x.kin)}"></label>`).join('')}</div><p class="s" style="margin:0">空にすると、その日の残高を消します。${a.length>12?'新しいほうから12回分を出しています。':''}</p>`,
  e=>{const n=yNa(e.na);if(!n)return false;if(n!==na&&K.zandaka.some(x=>x.kouza===n))return ayamari('同じ名前の口座が、もうあります',e.na);const v={};for(const x of $('mado-form').querySelectorAll('[data-zan]')){if(!x.value.trim()){v[x.dataset.zan]=null;continue}const q=yKin(x,'残高',-999999999);if(q===null)return false;v[x.dataset.zan]=q}
   return kaeru(k=>{k.zandaka=k.zandaka.filter(x=>v[x.id]!==null);for(const x of k.zandaka){if(x.id in v)x.kin=v[x.id];if(x.kouza===na)x.kouza=n}},'直しました')},
  {keshi:['この口座を消す',()=>kaeru(k=>{k.zandaka=k.zandaka.filter(x=>x.kouza!==na)},`${na}を消しました`)]})}

/* ---- 予定 ---- */
function kakuYotei(){
 const h=kyou(),made=hiTasu(h,30),a=K.yotei.slice().sort((a,b)=>a.hi<b.hi?-1:1),de=wa(a.filter(x=>x.shu==='out').map(x=>yoteiHi(x,made).length*x.kin)),mai=wa(a.filter(x=>x.shu==='out'&&x.kuri==='tsuki').map(x=>x.kin));
 $('yt-dai').textContent=!a.length?'これからの支払いを、入れておきます':de?`これから30日の支払いは、合わせて${yen(de)}`:'これから30日は、支払いの予定がありません';
 $('yt-bun').textContent=a.length?`毎月の支払いは、合わせて${yen(mai)}です。2週間前になると「今日」に出ます。`:'スマホ代や家賃のような毎月のもの、保険や旅行のような大きなもの、給料や賞与の入金も入れられます。2週間前になると「今日」に出ます。';
 $('yt-hyou').innerHTML=a.length?`<table class="stack"><thead><tr><th>日</th><th>名前</th><th class="n">金額</th><th>くり返し</th><th></th></tr></thead><tbody>${a.map(x=>{const n=nichi(x.hi,h);return`<tr data-id="${esc(x.id)}"><td><span${n<0?' class="sugita"':''}>${x.hi.slice(0,4)!==h.slice(0,4)?x.hi.slice(0,4)+'年':''}${md(x.hi)}</span><br><small>${n<0?`${-n}日過ぎています`:n?`あと${kazu(n)}日`:'今日'}</small></td><td>${esc(x.na)}<br><small>${esc(x.cat)}</small></td><td class="n" data-l="${x.shu==='in'?'入金':'支払い'}">${x.shu==='in'?'＋':''}${yen(x.kin)}</td><td data-l="くり返し">${YOSOU_KURI[x.kuri]}</td><td><div class="te"><button data-do="haratta">${x.shu==='in'?'入ってきた':'払った'}</button><button data-do="yotei">直す</button></div></td></tr>`}).join('')}</tbody></table>`:''}
function yotei(id){
 const x=K.yotei.find(x=>x.id===id)||{na:'',kin:'',hi:'',kuri:'tsuki',cat:'',shu:'out'},cat=s=>cats(s,x.shu===s?x.cat:'');
 mado(id?'予定を直す':'予定を足す',`<div class="futatsu"><label>種類<select name="shu">${opt([['out','支払い'],['in','入ってくるお金']],x.shu)}</select></label><label>くり返し<select name="kuri">${opt(Object.entries(YOSOU_KURI).sort((a,b)=>['tsuki','1','nen'].indexOf(a[0])-['tsuki','1','nen'].indexOf(b[0])),x.kuri)}</select></label><label>名前<input name="na" type="text" maxlength="40" value="${esc(x.na)}" placeholder="例：スマホ代"></label><label>金額（円）<input name="kin" type="text" inputmode="numeric" maxlength="12" value="${x.kin?kazu(x.kin):''}"></label><label>次の日<input name="hi" type="date" value="${x.hi}"></label><label>カテゴリ<select name="cat">${cat(x.shu)}</select></label></div>`,
  e=>{const na=yNa(e.na),kin=na&&yKin(e.kin),hi=kin&&yHi(e.hi);if(!hi)return false;const n={na,kin,hi,bi:id&&hi===x.hi?x.bi:+hi.slice(8),kuri:e.kuri.value,cat:e.cat.value,shu:e.shu.value};return kaeru(k=>{const y=k.yotei.find(y=>y.id===id);if(y)Object.assign(y,n);else k.yotei.push({id:atarashiiId(),...n})},id?'直しました':`${na}を予定に入れました`)},
  id?{keshi:['この予定を消す',()=>kaeru(k=>{k.yotei=k.yotei.filter(y=>y.id!==id)},`${x.na}を予定から消しました`)]}:{});
 const f=$('mado-form').elements;f.shu.onchange=()=>{f.cat.innerHTML=cat(f.shu.value)}}
const susumeru=(k,id)=>{const y=k.yotei.find(y=>y.id===id);if(!y)return false;const n=tsugiHi(y);if(n)y.hi=n;else k.yotei=k.yotei.filter(x=>x.id!==id)};
function haratta(id){
 const x=K.yotei.find(x=>x.id===id);if(!x)return;const h=kyou();
 mado(x.shu==='in'?`${x.na}が入ってきた`:`${x.na}を払った`,`<div class="futatsu"><label>金額（円）<input name="kin" type="text" inputmode="numeric" maxlength="12" value="${kazu(x.kin)}"></label><label>日<input name="hi" type="date" value="${x.hi>h?h:x.hi}" max="${h}"></label><label>払い方<select name="how">${opt(K.how)}</select></label></div><p class="s" style="margin:0">記録に入れて、${x.kuri==='1'?'予定からは消します':`予定は次の${md(tsugiHi(x))}に進めます`}。カードの明細（CSV）でも入れるものは、「今回はなし」を押すと二重になりません。</p>`,
  e=>{const kin=yKin(e.kin),hi=kin&&yHi(e.hi,h);if(!hi)return false;return kaeru(k=>{if(susumeru(k,id)===false)return false;const n={id:atarashiiId(),hi,kin,shu:x.shu,cat:k.cats[x.shu].includes(x.cat)?x.cat:k.cats[x.shu][k.cats[x.shu].length-1],mise:x.na,how:e.how.value,tsukutta:Date.now()};if(x.kuri!=='tsuki')n.ikkai=true;k.kiroku.push(n)},`${x.na} ${yen(kin)}を記録しました`)},{ok:'記録する'})}

/* ---- ほしいもの ---- */
function kakuHoshii(){
 const H=K.hoshii,h=kyou(),p=keikaku(H,h),a=H.mono.filter(m=>!m.katta),su=H.mono.filter(m=>m.katta).sort((a,b)=>a.katta.hi<b.katta.hi?1:-1),w=wakuNo(H.waku,tsukiNo(h));
 $('h-dai').textContent=p.ari?p.tama<0?`枠より${yen(-p.tama)}多く使っています`:`いま、ほしいものに使えるのは${yen(p.tama)}`:'ほしいものを、計画して買う';
 $('h-bun').textContent=p.ari?`毎月${yen(w)}ずつたまり、使わなかった分は次の月に残ります。上から順に、いちばん早く買える月を出しています。`:'毎月いくらまで使うかを決めると、上から順に「何月に買えるか」が出ます。使わなかった分は、次の月に残ります。';
 $('h-waku').textContent=p.ari?'毎月の枠を変える':'毎月の枠を決める';
 $('h-hyou').innerHTML=a.length?`<table class="stack"><thead><tr><th>順</th><th>ほしいもの</th><th class="n">だいたいの額</th><th>買える月</th><th></th></tr></thead><tbody>${a.map((m,i)=>{const t=p.itsu[m.id];return`<tr data-id="${esc(m.id)}"><td><select data-jun aria-label="${esc(m.na)}の順番">${a.map((_,j)=>`<option${j===i?' selected':''}>${j+1}</option>`).join('')}</select></td><td>${esc(m.na)}</td><td class="n" data-l="額">${yen(m.kin)}</td><td data-l="買える月">${p.ari?t?`<b>${t===tsukiNo(h)?'今月':tsukiYomi(t)}</b>`:'10年以内には、たまりません':'枠を決めると出ます'}${m.itsu?`<br><small>希望は${tsukiYomi(m.itsu)}${t&&t>m.itsu&&m.itsu>=tsukiNo(h)?'。枠が足りず、遅れます':''}</small>`:''}</td><td><div class="te"><button data-do="katta">買った</button><button data-do="hoshii">直す</button></div></td></tr>`}).join('')}</tbody></table>`:'<p class="kara">まだ何も入っていません。</p>';
 $('h-sunda-ran').hidden=!su.length;$('h-sunda').innerHTML=su.map(m=>`<button class="gyo" data-do="kattaModosu" data-id="${esc(m.id)}"><span class="hi">${md(m.katta.hi)}</span><span>${esc(m.na)}</span><b>${yen(m.katta.kin)}</b></button>`).join('')}
$('h-hyou').addEventListener('change',e=>{if(!e.target.matches('[data-jun]'))return;const id=e.target.closest('tr').dataset.id,j=+e.target.value-1;kaeru(k=>{const a=k.hoshii.mono.filter(m=>!m.katta),su=k.hoshii.mono.filter(m=>m.katta),i=a.findIndex(m=>m.id===id);a.splice(j,0,...a.splice(i,1));k.hoshii.mono=a.concat(su)},'順番を変えました')});
function hoshii(id){
 const x=K.hoshii.mono.find(m=>m.id===id)||{na:'',kin:'',itsu:''},ts=[['','決めない']];for(let i=0,t=tsukiNo(kyou());i<36;i++,t=tsukiTasu(t,1))ts.push([t,tsukiYomi(t)]);if(x.itsu&&!ts.some(t=>t[0]===x.itsu))ts.splice(1,0,[x.itsu,tsukiYomi(x.itsu)]);
 mado(id?'ほしいものを直す':'ほしいものを足す',`<div class="futatsu"><label>名前<input name="na" type="text" maxlength="40" value="${esc(x.na)}" placeholder="例：コート、旅行"></label><label>だいたいの額（円）<input name="kin" type="text" inputmode="numeric" maxlength="12" value="${x.kin?kazu(x.kin):''}"></label><label>希望の月<select name="itsu">${opt(ts,x.itsu)}</select></label></div>`,
  e=>{const na=yNa(e.na),kin=na&&yKin(e.kin,'額');if(!kin)return false;return kaeru(k=>{const m=k.hoshii.mono.find(m=>m.id===id),n={na,kin,itsu:e.itsu.value};if(m)Object.assign(m,n);else{const i=k.hoshii.mono.findIndex(m=>m.katta);k.hoshii.mono.splice(i<0?k.hoshii.mono.length:i,0,{id:atarashiiId(),...n})}},id?'直しました':`${na}を入れました`)},
  id?{keshi:['やめる（消す）',()=>kaeru(k=>{k.hoshii.mono=k.hoshii.mono.filter(m=>m.id!==id)},`${x.na}を消しました`)]}:{})}
function waku(){const t=tsukiNo(kyou()),w=wakuNo(K.hoshii.waku,t);
 mado('毎月の枠',`<label>ほしいものに使う額（月・円）<input name="kin" type="text" inputmode="numeric" maxlength="12" value="${w?kazu(w):''}" placeholder="例：10000"></label><p class="s" style="margin:0">${w?'今月の分から変わります。前の月までの分はそのままです。':'今月の分からたまり始めます。無理のない額で始めて、あとから変えられます。'}0にすると、たまらなくなります。</p>`,
  e=>{const v=yKin(e.kin,'額',0);if(v===null)return false;return kaeru(k=>{k.hoshii.waku=k.hoshii.waku.filter(x=>x[0]<t).concat([[t,v]])},`毎月の枠を${yen(v)}にしました`)})}
function katta(id){
 const x=K.hoshii.mono.find(m=>m.id===id);if(!x)return;const h=kyou(),c=cateAteru(x.na,'out',K)||K.cats.out[K.cats.out.length-1];
 mado(`${x.na}を買った`,`<div class="futatsu"><label>金額（円）<input name="kin" type="text" inputmode="numeric" maxlength="12" value="${kazu(x.kin)}"></label><label>日<input name="hi" type="date" value="${h}" max="${h}"></label><label>カテゴリ<select name="cat">${cats('out',c)}</select></label><label>払い方<select name="how">${opt(K.how)}</select></label></div><label class="check"><input type="checkbox" name="ireru" checked><span>使ったお金の記録にも入れる<small style="display:block">もう入れてあるとき、カードの明細（CSV）で入れるときは、外してください</small></span></label>`,
  e=>{const kin=yKin(e.kin),hi=kin&&yHi(e.hi,h);if(!hi)return false;return kaeru(k=>{const m=k.hoshii.mono.find(m=>m.id===id);if(!m)return false;m.katta={hi,kin};if(e.ireru.checked){const n={id:atarashiiId(),hi,kin,shu:'out',cat:e.cat.value,mise:x.na,how:e.how.value,ikkai:true,tsukutta:Date.now()};m.katta.kid=n.id;k.kiroku.push(n);oboeru(k,n)}},`${x.na}を「買った」にしました`)},{ok:'買った'})}
function kattaModosu(id){const x=K.hoshii.mono.find(m=>m.id===id);if(!x||!x.katta)return;mado(x.na,`<p style="margin:0">${md(x.katta.hi)}に${yen(x.katta.kin)}で買いました。</p>`,()=>kaeru(k=>{const m=k.hoshii.mono.find(m=>m.id===id);if(m.katta.kid)k.kiroku=k.kiroku.filter(y=>y.id!==m.katta.kid);delete m.katta},'「買った」を取り消しました'),{ok:x.katta.kid?'買ったのを取り消す（記録も消す）':'買ったのを取り消す'})}

/* ---- カードの明細（CSV） ---- */
function fileErabu(f){const i=$('file');i.value='';i.onchange=()=>{if(i.files[0])f(i.files[0])};i.click()}
async function csvIreru(file){
 if(file.size>5e6)return mado('読めませんでした','<p style="margin:0">ファイルが大きすぎます。カードの明細のCSVを選んでください。</p>');
 const g=csvWakeru(csvMoji(await file.arrayBuffer())),c=csvRetsu(g);let a=[];const haba=Math.max(0,...g.slice(0,200).map(r=>r.length));
 if(/^%PDF|^PK/.test(g[0]&&g[0][0]||'')||!haba||!g.some(r=>r.some(x=>csvHi(x))))return mado('読めませんでした','<p style="margin:0">日付のある表が見つかりませんでした。カード会社のページで、明細を「CSV」で保存したものを選んでください。PDFは読めません。</p>');
 const mei=i=>`${i+1}列目：${(c.midashi>=0&&g[c.midashi][i]||(g.find(r=>csvHi(r[c.hi]))||[])[i]||'').slice(0,14)}`,retsu=(k,nashi)=>opt((nashi?[['-1','なし']]:[]).concat([...Array(haba)].map((_,i)=>[String(i),mei(i)])),String(c[k]));
 const mf=!!c.mf;
 mado(mf?'マネーフォワードの記録を入れる':'カードの明細を入れる',`<p id="c-bun" style="margin:0"></p><div class="futatsu"><label>${mf?'払い方（分からないものだけ）':'払い方'}<select name="how">${opt(K.how,K.how.includes('カード')?'カード':K.how[0])}</select></label></div><details style="margin:0"><summary>日・店・金額がずれているとき</summary><div class="futatsu"><label>日の列<select name="r-hi">${retsu('hi')}</select></label><label>店の列<select name="r-mise">${retsu('mise',1)}</select></label><label>金額の列<select name="r-kin">${retsu('kin',1)}</select></label><label>入金の列<select name="r-iri">${retsu('iri',1)}</select></label></div></details>${mf?'<details id="c-tsuki-ran" style="margin:0"><summary>月ごとの合計</summary><div id="c-tsuki"></div></details>':''}<table class="csv"><tbody id="c-hyou"></tbody></table><button type="button" id="c-motto" hidden></button>`,
  e=>{const n=a.filter(x=>x.ireru);if(!n.length)return ayamari('入れるものを選んでください');const how=e.how.value,ima=Date.now();return kaeru(k=>{n.forEach((x,i)=>{const y={id:atarashiiId()+i,hi:x.hi,kin:x.kin,shu:x.shu,cat:x.cat,mise:x.mise,how:x.how&&k.how.includes(x.how)?x.how:how,tsukutta:ima};if(x.ikkai)y.ikkai=true;k.kiroku.push(y);if(x.eranda)oboeru(k,y)})},`${kazu(n.length)}件を入れました`)},{ok:'入れる',hiroi:true});
 const kei=()=>{const n=a.filter(x=>x.ireru),o=n.filter(x=>x.shu==='out'),i=n.filter(x=>x.shu==='in');$('c-bun').innerHTML=a.length?`<b>${kazu(n.length)}件を入れます。</b>支出 ${kazu(o.length)}件・${yen(wa(o.map(x=>x.kin)))}${i.length?`、収入 ${kazu(i.length)}件・${yen(wa(i.map(x=>x.kin)))}`:''}。${a.length>n.length?`外してあるもの ${kazu(a.length-n.length)}件。`:''}${mf?'マネーフォワードの合計と合うか、見てください。':'合計が明細と合うか、見てください。'}`:'<b>日と金額が読めませんでした。</b>下の「ずれているとき」で、列を選び直してください。';$('mado-form').querySelector('.omo').disabled=!n.length;
  if(mf){const t=tsukiBetsu(n);$('c-tsuki').innerHTML=Object.keys(t).sort().reverse().map(m=>`<p class="s" style="margin:6px 0">${m.slice(0,4)}年${+m.slice(5)}月　支出 ${yen(t[m].out)}　収入 ${yen(t[m].in)}</p>`).join('')}};
 const MADE=100;let made=MADE;   // 1年分だと数千件になるので、表は100件ずつ出す（出していない分も入る）
 const gyou=(x,i)=>`<tr${x.ireru?'':' class="nashi"'}><td><input type="checkbox" data-c="${i}"${x.ireru?' checked':''} aria-label="入れる"></td><td>${md(x.hi)}</td><td>${esc(x.mise||'（名前なし）')}${x.hazusu||x.ikkai?`<br><small>${esc(x.hazusu||'毎月はないもの（特別な支出）')}</small>`:''}</td><td class="n">${kingaku(x)}</td><td><select data-cc="${i}" aria-label="カテゴリ">${cats(x.shu,x.cat)}</select></td></tr>`;
 const dasu=()=>{$('c-hyou').innerHTML=a.slice(0,made).map(gyou).join('');const b=$('c-motto');b.hidden=a.length<=made;b.textContent=`つづきを見る（あと${kazu(a.length-made)}件。見なくても、一緒に入ります）`};
 const miru=()=>{made=MADE;a=csvKasanari(csvDasu(g,c),K.kiroku).filter(x=>x.hi<=kyou()).map(x=>({...x,ireru:!x.hazusu,cat:cateAteru(x.mise,x.shu,K,x.cat)||K.cats[x.shu][K.cats[x.shu].length-1]}));dasu();kei()};
 $('c-hyou').onchange=e=>{const d=e.target.dataset;if(d.c){a[d.c].ireru=e.target.checked;e.target.closest('tr').className=e.target.checked?'':'nashi';kei()}else if(d.cc){const x=a[d.cc];x.cat=e.target.value;x.eranda=true;a.forEach((y,i)=>{if(y!==x&&!y.eranda&&y.shu===x.shu&&x.mise&&miseKagi(y.mise)===miseKagi(x.mise)){y.cat=x.cat;const s=$('c-hyou').querySelector(`[data-cc="${i}"]`);if(s)s.value=x.cat}})}};
 $('c-motto').onclick=()=>{made+=MADE;dasu()};
 for(const k of['hi','mise','kin','iri'])$('mado-form').elements['r-'+k].onchange=e=>{c[k]=+e.target.value;miru()};miru()}

/* ---- 設定 ---- */
async function kakuSettei(){
 const bun=(k,d,a)=>`<div class="koumoku"><h2>${d}</h2><div class="chips">${a.map(n=>`<button data-do="na" data-k="${k}" data-na="${esc(n)}">${esc(n)}</button>`).join('')}<button data-do="naTasu" data-k="${k}">＋ 足す</button></div></div>`,hk=K.settei.hikae;
 $('s-naka').innerHTML=`<div class="koumoku" style="border-top:0;padding-top:0"><h2>控え</h2><p>記録は、このiPadの中だけにあります。iPadがこわれたり、このアプリをホーム画面から消したりすると、記録も消えます。月に1回、控えをファイルに残してください。${hk?`前に残したのは${hk.slice(0,4)}年${md(hk)}です。`:'まだ残していません。'}</p><div class="te"><button class="omo" data-do="hikaeDasu">控えを書き出す</button><button data-do="hikaeModosu">控えから戻す</button><button data-do="jidou">自動の控えを見る</button></div></div>
 ${bun('out','使ったお金のカテゴリ',K.cats.out)}${bun('in','入ってきたお金のカテゴリ',K.cats.in)}${bun('how','払い方',K.how)}
 <div class="koumoku"><h2>見本</h2><p>作りものの数字で、画面の使い方を見られます。自分の記録は変わりません。</p><div class="te">${MIHON?'<button data-do="mihonYameru">自分の家計簿に戻る</button>':'<button data-do="mihon">見本を見る</button>'}</div></div>
 <div class="koumoku"><h2>このアプリ</h2><p>版は${esc(HAN)}です。新しい版があると、開いたときに自動で切り替わります。記録が${kazu(K.kiroku.length)}件入っています。</p><div class="te"><button data-do="zenkeshi" class="keshi">記録を全部消す</button></div></div>`}
const NA_K={out:'カテゴリ',in:'カテゴリ',how:'払い方'},naRetsu=(k,s)=>s==='how'?k.how:k.cats[s];
function naHen(s,na){
 const tsukau=s==='how'?K.kiroku.some(x=>x.how===na):K.kiroku.some(x=>x.shu===s&&x.cat===na)||K.yotei.some(x=>x.shu===s&&x.cat===na),a=naRetsu(K,s);
 mado(na?`「${na}」を変える`:`${NA_K[s]}を足す`,`<label>名前<input name="na" type="text" maxlength="14" value="${esc(na||'')}"></label>${na?`<p class="s" style="margin:0">前に入れた記録の名前も、一緒に変わります。${tsukau?'記録で使っているので、消すことはできません。':''}</p>`:''}`,
  e=>{const n=yNa(e.na);if(!n)return false;if(n!==na&&a.includes(n))return ayamari('同じ名前が、もうあります',e.na);return kaeru(k=>{const r=naRetsu(k,s);if(!na){r.splice(s==='how'?r.length:Math.max(0,r.length-1),0,n);return}r[r.indexOf(na)]=n;if(s==='how'){for(const x of k.kiroku)if(x.how===na)x.how=n;return}for(const x of k.kiroku.concat(k.yotei))if(x.shu===s&&x.cat===na)x.cat=n;for(const q in k.oboe)if(q.startsWith(s+'|')&&k.oboe[q]===na)k.oboe[q]=n},na?'直しました':`${n}を足しました`).then(r=>{if(r)kakuIreCat();return r})},
  na&&!tsukau&&a.length>1?{keshi:['消す',()=>kaeru(k=>{const r=naRetsu(k,s);r.splice(r.indexOf(na),1)},`${na}を消しました`).then(()=>kakuIreCat())]}:{})}
const nakami=k=>`使ったお金と収入 ${kazu(k.kiroku.length)}件、残高 ${kazu(k.zandaka.length)}件、予定 ${kazu(k.yotei.length)}件、ほしいもの ${kazu(k.hoshii.mono.length)}件`;
function irekae(k,itsu){mado('控えの記録に戻す',`<p style="margin:0">いまの記録を、${esc(itsu)}の控えと入れ替えます。いまの記録も、自動の控えに残します。</p><p style="margin:0"><b>控え</b>：${nakami(k)}<br><b>いま</b>：${nakami(K)}</p>`,async()=>{await hikaeOku(K,'控えを戻す前');return kaeru(n=>{const r=n.rev;for(const x of Object.keys(n))delete n[x];Object.assign(n,JSON.parse(JSON.stringify(k)),{rev:r})},'控えの記録に戻しました').then(r=>{if(r)kakuIreCat();return r})},{ok:'入れ替える'})}
const hiji=s=>{const d=new Date(s);return isNaN(d)?'日が分からない控え':`${d.getFullYear()}年${md(ymd(d))} ${d.getHours()}時${nibu(d.getMinutes())}分`};
async function jidou(){const a=await hikaeIchiran();mado('自動の控え',`<p style="margin:0">その日に最初に変える前の記録を、${HIKAE_KAZU}日分まで残しています。</p><div>${a.map((x,i)=>`<button type="button" class="gyo" data-do="jidouModosu" data-i="${i}" style="grid-template-columns:minmax(0,1fr) auto"><span>${hiji(x.itsu)}<small>${x.wake==='1日1回'?'':esc(x.wake)}</small></span><span>${kazu(x.kiroku.kiroku.length)}件</span></button>`).join('')||'<p class="kara">まだありません。</p>'}</div>`,null)}

/* ---- 押したとき ---- */
const idNo=b=>(b.closest('[data-id]')||{dataset:{}}).dataset.id;
const SURU={
 tojiru:()=>$('mado').close(),naosu:b=>naosu(idNo(b)),zandaka,kouza:b=>kouza(b.dataset.na),yotei:b=>yotei(idNo(b)),haratta:b=>haratta(idNo(b)),
 tobasu:b=>{const id=idNo(b),x=K.yotei.find(x=>x.id===id);if(x)kaeru(k=>susumeru(k,id),x.kuri==='1'?`${x.na}を予定から消しました`:`${x.na}を次の${md(tsugiHi(x))}に進めました`)},
 hoshii:b=>hoshii(idNo(b)),waku,katta:b=>katta(idNo(b)),kattaModosu:b=>kattaModosu(idNo(b)),csv:()=>fileErabu(csvIreru),
 catMiru:b=>{const c=b.dataset.cat,e=$('m-kotoba');e.value=e.value.trim()===c?'':c;e.dispatchEvent(new Event('input'));if(e.value)$('m-ran').scrollIntoView({behavior:'smooth',block:'start'})},motto:()=>{mKazu+=200;kakuIchiran()},
 hikaeDasu:async()=>{if(await hikaeDasu(K,kyou()))kaeru(k=>{k.settei.hikae=kyou()},'控えを書き出しました',false)},
 hikaeModosu:()=>fileErabu(async f=>{try{const r=await hikaeYomu(f);irekae(r.k,r.dashita?hiji(r.dashita):'ファイル')}catch(e){mado('戻せませんでした',`<p style="margin:0">${esc(e.message)}。いまの記録は、そのままです。</p>`)}}),
 jidou,jidouModosu:async b=>{const x=(await hikaeIchiran())[b.dataset.i],w=x&&kataMiru(x.kiroku);if(x&&!w)irekae(x.kiroku,hiji(x.itsu))},
 na:b=>naHen(b.dataset.k,b.dataset.na),naTasu:b=>naHen(b.dataset.k,''),
 mihon:()=>{location.href='./?mihon=1#/today'},mihonYameru:()=>{location.href='./#/today'},kirikae:()=>kirikaeru(),
 zenkeshi:()=>mado('記録を全部消す',`<p style="margin:0">${nakami(K)}を、全部消します。消す前の記録は、自動の控えに残します。</p><label class="check"><input type="checkbox" name="ok"><span>全部消してよい</span></label>`,async e=>{if(!e.ok.checked)return ayamari('消してよければ、チェックを付けてください');await hikaeOku(K,'全部消す前');return kaeru(k=>{const r=k.rev;for(const x of Object.keys(k))delete k[x];Object.assign(k,atarashii(kyou()),{rev:r})},'全部消しました').then(r=>{if(r)kakuIreCat();return r})},{ok:'消す'})};
document.addEventListener('click',e=>{const b=e.target.closest('[data-do]');if(b&&K)SURU[b.dataset.do](b);else if(b&&b.dataset.do==='mihon')SURU.mihon()});

/* ---- 画面の切り替え ---- */
const TAB={today:kakuToday,months:kakuMonths,yosou:kakuYosou,yotei:kakuYotei,hoshii:kakuHoshii,settei:kakuSettei};
function kaku(){if(!K)return;TAB[tab]();kugiru()}
function gamen(){const t=location.hash.slice(2);tab=TAB[t]?t:'today';   // 画面の名前は '#/today' の形（'#today' にすると、ブラウザが勝手に途中まで動かす）
 for(const x of Object.keys(TAB))$(x).hidden=x!==tab;for(const a of document.querySelectorAll('nav a'))if(a.hash==='#/'+tab)a.setAttribute('aria-current','page');else a.removeAttribute('aria-current');kaku();window.scrollTo(0,0)}
addEventListener('hashchange',()=>{if(K)gamen()});
let haba=innerWidth,rt=0;addEventListener('resize',()=>{if(innerWidth===haba)return;haba=innerWidth;clearTimeout(rt);rt=setTimeout(()=>{if(tab==='months'||tab==='yosou')kaku()},120)});

/* ---- 新しい版への切り替え ---- */
let matsu=null,atarashiku=!!(navigator.serviceWorker&&navigator.serviceWorker.controller);
const nyuryokuChu=()=>$('mado').open||!!$('i-kin').value||!!$('i-mise').value||/^(INPUT|SELECT|TEXTAREA)$/.test((document.activeElement||{}).tagName||'');
const kirikaeru=()=>{if(matsu)matsu.postMessage('kirikae')};
/* 入力の途中と、保存の途中では切り替えない */
function kirikaeMiru(){if(!matsu)return;if(nyuryokuChu()||chuu){$('shinpan-obi').hidden=false;return}kirikaeru()}
document.addEventListener('focusout',()=>setTimeout(kirikaeMiru,300));
function koushin(){
 if(!navigator.serviceWorker)return;navigator.serviceWorker.addEventListener('controllerchange',()=>{if(atarashiku)location.reload();atarashiku=true});
 navigator.serviceWorker.register('sw.js',{updateViaCache:'none'}).then(r=>{const tameta=w=>{if(!w)return;const f=()=>{if(w.state==='installed'&&navigator.serviceWorker.controller){matsu=w;kirikaeMiru()}};f();w.addEventListener('statechange',f)};tameta(r.waiting);tameta(r.installing);r.addEventListener('updatefound',()=>tameta(r.installing));
  const miru=()=>r.update().catch(()=>{});document.addEventListener('visibilitychange',()=>{if(document.visibilityState==='visible')miru();else kirikaeMiru()});miru()}).catch(()=>{});
 try{const m=localStorage.getItem('kakeibo-ipad-han');if(m&&m!==HAN&&KAWATTA)shirase(`新しい版になりました。${KAWATTA}`);localStorage.setItem('kakeibo-ipad-han',HAN)}catch(e){}}

/* ---- はじまり ---- */
async function hajime(){
 if(!window.HTMLDialogElement||!window.indexedDB)return dame('このiPadでは動きません。設定の「一般」→「ソフトウェアアップデート」で、iPadを新しくしてください（iPadOS 15.4からです）');
 /* Safariのタブとホーム画面のアプリは、記録の入れ物が別。先にホーム画面に追加してもらう */
 if(navigator.maxTouchPoints>1&&'standalone'in navigator&&!navigator.standalone&&!MIHON){$('annai').hidden=false;kugiru();koushin();return}
 $('mihon-obi').hidden=!MIHON;
 try{const r=await kirokuYomu(kyou());K=r.k;if(r.dame){yomuDake=true;dame(r.dame+'。いまは見るだけで、変えられません')}}
 catch(e){return dame('記録を読めませんでした。アプリを開き直してください。続くときは、控えから戻せます')}
 $('atama').hidden=false;let hiMae=kyou();gamen();
 if(tsuushin)tsuushin.onmessage=async()=>{if(chuu)return;K=(await kirokuYomu(kyou())).k;kaku()};
 const hiMiru=()=>{if(document.visibilityState==='visible'&&kyou()!==hiMae){hiMae=kyou();if(!$('i-kin').value)$('i-hi').value=hiMae;kaku()}};document.addEventListener('visibilitychange',hiMiru);setInterval(hiMiru,6e4);koushin()}
hajime();
