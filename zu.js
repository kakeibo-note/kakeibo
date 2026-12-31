'use strict';
/* 図と、画面で使う小さな道具 */
const $=id=>document.getElementById(id);
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const yen=n=>Math.round(n).toLocaleString('ja-JP')+'円';
const man=n=>Math.abs(n)<9999.5?yen(n):(Math.round(n/1000)/10).toLocaleString('ja-JP')+'万円';
const YOUBI='日月火水木金土';
const md=s=>`${+s.slice(5,7)}/${+s.slice(8)}（${YOUBI[D(s).getDay()]}）`;
const tsukiYomi=t=>`${+t.slice(0,4)}年${+t.slice(5,7)}月`,getsu=t=>`${+t.slice(5,7)}月`;
const jikuBun=v=>v===0?'0':Math.abs(v)>=1e4?(v/1e4).toLocaleString('ja-JP')+'万':v.toLocaleString('ja-JP');
const meyasu=max=>{const p=Math.pow(10,Math.floor(Math.log10(max||1))-1);for(const k of[1,2,2.5,5,10,20,25,50])if(max/(k*p)<=5)return k*p;return 100*p};

/* 触った所の中身を出す。指で触ったときは、ほかを触るまで残す */
function fukiTsukeru(s,f){
 const e=s.parentNode.querySelector('.fuki'),kesu=()=>{e.style.display='none';const g=s.querySelector('.gaido');if(g)g.setAttribute('visibility','hidden')};
 const dasu=v=>{const b=s.getBoundingClientRect(),r=f(v.clientX-b.left,v.clientY-b.top,v);if(!r)return kesu();e.textContent=r.bun;e.style.display='block';e.style.left=Math.max(0,Math.min(r.x+12,b.width-e.offsetWidth))+'px';e.style.top=Math.max(-8,r.y-e.offsetHeight-10)+'px';const g=s.querySelector('.gaido');if(g){g.setAttribute('x1',r.x);g.setAttribute('x2',r.x);g.setAttribute('visibility','visible')}};
 s.onpointermove=s.onpointerdown=dasu;s.onpointerleave=v=>{if(v.pointerType!=='touch')kesu()};s.fukiKesu=kesu}
document.addEventListener('pointerdown',e=>{for(const s of document.querySelectorAll('.zu svg'))if(s.fukiKesu&&!s.contains(e.target))s.fukiKesu()});

/* 月ごとの棒。ms=[{t,in,out,tochu}] */
function zuTsuki(s,ms,sel,erabu){
 const w=s.clientWidth,h=280;if(!w)return;ms=ms.slice(-Math.min(12,Math.max(3,Math.floor((w-58)/64))));const L=58,T=26,B=46,mx=Math.max(1,...ms.flatMap(m=>[m.in,m.out])),st=meyasu(mx),top=Math.ceil(mx/st)*st,Y=v=>T+(h-T-B)*(1-Math.max(0,v)/top),bw=Math.min(150,(w-L)/ms.length),b=Math.min(26,bw*.32);
 let o='';for(let v=0;v<=top;v+=st)o+=`<line x1="${L}" x2="${w}" y1="${Y(v)}" y2="${Y(v)}" stroke="var(${v?'--sen':'--jiku'})"/><text x="${L-8}" y="${Y(v)+5}" text-anchor="end">${jikuBun(v)}</text>`;
 const bar=(x,v,c)=>{const H=Y(0)-Y(v),r=Math.min(4,H);return H<=0?'':`<path d="M${x},${Y(0)}v${-(H-r)}q0,${-r} ${r},${-r}h${b-2*r}q${r},0 ${r},${r}v${H-r}z" fill="var(${c})"/>`};
 ms.forEach((m,i)=>{const c=L+bw*(i+.5),z=m.t===sel;
  o+=`<g data-t="${m.t}" tabindex="0" role="button" aria-label="${tsukiYomi(m.t)}、収入${yen(m.in)}、支出${yen(m.out)}" aria-pressed="${z}" style="cursor:pointer"><rect x="${L+bw*i}" y="2" width="${bw}" height="${h-4}" fill="${z?'var(--usu)':'transparent'}" rx="9"/><g opacity="${m.tochu?.45:1}">${bar(c-b-1,m.in,'--ao')}${bar(c+1,m.out,'--daidai')}</g><text x="${c}" y="${h-26}" text-anchor="middle"${z?' class="tsuyo"':''}>${m.t.endsWith('-01')||!i?`${m.t.slice(2,4)}年`:''}${getsu(m.t)}</text><text x="${c}" y="${h-9}" text-anchor="middle">${m.tochu?'途中':''}</text></g>`});
 s.innerHTML=o;
 fukiTsukeru(s,x=>{const i=Math.floor((x-L)/bw),m=ms[i];return m&&{x:L+bw*(i+.5),y:Y(Math.max(m.in,m.out)),bun:`${tsukiYomi(m.t)}${m.tochu?'（途中）':''}\n収入 ${yen(m.in)}\n支出 ${yen(m.out)}\n差し引き ${yen(m.in-m.out)}`}});
 s.onclick=e=>{const g=e.target.closest('g[data-t]');if(g)erabu(g.dataset.t)};s.onkeydown=e=>{const g=e.target.closest('g[data-t]');if(g&&(e.key==='Enter'||e.key===' ')){e.preventDefault();erabu(g.dataset.t);const n=s.querySelector(`g[data-t="${g.dataset.t}"]`);if(n)n.focus()}}}

/* 円グラフ。r=[[カテゴリ,額]]、iro(カテゴリ)=色の名前（なければ「そのほか」にまとめる） */
function zuEn(s,r,iro,naka){
 const w=s.clientWidth,h=300;if(!w)return;const hiroi=w>=380,R=hiroi?Math.min(108,(w-230)/2):Math.min(100,(w-90)/2),q0=R*.6,cx=w/2,cy=h/2,plus=r.filter(a=>a[1]>0),kei=wa(plus.map(a=>a[1]));if(!kei){s.innerHTML='';s.fukiKesu=null;s.onpointermove=s.onpointerdown=null;return}
 const q=plus.filter(a=>iro(a[0])).map(a=>({na:a[0],kin:a[1],c:iro(a[0])})),hoka=plus.filter(a=>!iro(a[0]));if(hoka.length)q.push({na:hoka.length===1?hoka[0][0]:'ほかのカテゴリ',kin:wa(hoka.map(a=>a[1])),c:'--jiku',uchi:hoka.length>1?hoka.slice(0,5):[]});
 const P=(k,u)=>`${cx+k*Math.sin(u)},${cy-k*Math.cos(u)}`;let u=0,o='';const fu=[];
 for(const a of q){const v=Math.min(a.kin/kei*2*Math.PI,2*Math.PI-1e-3),e=u+v,l=v>Math.PI?1:0,m=u+v/2;a.a=u;a.e=e;o+=`<path d="M${P(R,u)}A${R},${R} 0 ${l} 1 ${P(R,e)}L${P(q0,e)}A${q0},${q0} 0 ${l} 0 ${P(q0,u)}Z" fill="var(${a.c})" stroke="var(--bg)" stroke-width="2"/>`;
  if(a.kin/kei>=.045)fu.push({x:cx+(R+12)*Math.sin(m),y:cy-(R+(hiroi?22:12))*Math.cos(m)+(hiroi?-3:4),migi:Math.sin(m)>=0,na:a.na,p:Math.round(a.kin/kei*100)});u=e}
 for(const g of[true,false]){let mae=-99;for(const f of fu.filter(f=>f.migi===g).sort((a,b)=>a.y-b.y)){f.y=Math.max(f.y,mae+(hiroi?36:18));mae=f.y}}
 o+=fu.map(f=>{const k=f.migi?'start':'end';return(hiroi?`<text x="${f.x}" y="${f.y}" text-anchor="${k}">${esc(f.na)}</text>`:'')+`<text class="tsuyo" x="${f.x}" y="${f.y+(hiroi?17:0)}" text-anchor="${k}">${f.p}%</text>`}).join('');
 s.innerHTML=o+`<text x="${cx}" y="${cy-10}" text-anchor="middle">${esc(naka)}</text><text class="tsuyo" x="${cx}" y="${cy+16}" text-anchor="middle" style="font-size:21px">${man(kei)}</text>`;
 fukiTsukeru(s,(x,y)=>{const dx=x-cx,dy=cy-y,k=Math.hypot(dx,dy);if(k<q0-6||k>R+10)return null;const t=(Math.atan2(dx,dy)+2*Math.PI)%(2*Math.PI),a=q.find(a=>t>=a.a&&t<a.e);return a&&{x,y,bun:[`${a.na}　${yen(a.kin)}（${Math.round(a.kin/kei*100)}%）`,...(a.uchi||[]).map(b=>`${b[0]} ${yen(b[1])}`)].join('\n')}})}

/* 預金の動き。suii＝これまで（zanSuii）、sen＝これから（yosen。なければ null） */
function zuYosou(s,suii,sen){
 const w=s.clientWidth,h=270;if(!w||!suii.length)return;const saigo=suii[suii.length-1],hiroi=w>=620,L=62,R=hiroi?104:20,T=28,B=30;
 const kara=hiTasu(saigo.hi,-366),p=suii.filter((q,i)=>q.hi>=kara||i===suii.length-1),a=p[0].hi<saigo.hi?p[0].hi:hiTasu(saigo.hi,-15),b=sen?(sen.zero&&nichi(sen.zero,saigo.hi)>45?sen.zero:sen.zero?hiTasu(saigo.hi,60):hiTasu(saigo.hi,366)):hiTasu(saigo.hi,15),hani=nichi(b,a);
 let ten=[];if(sen){ten=sen.ten.filter(q=>q.hi<=b);if(!sen.zero)ten=ten.concat({hi:b,kin:sennoKin(sen.ten,b)})}
 const mx=Math.max(1,...p.map(q=>q.kin),...ten.map(q=>q.kin)),st=meyasu(mx),top=Math.ceil(mx/st)*st,X=t=>L+(w-L-R)*nichi(t,a)/hani,Y=v=>T+(h-T-B)*(1-Math.max(0,v)/top);let o='';
 for(let v=0;v<=top;v+=st)o+=`<line x1="${L}" x2="${w-R}" y1="${Y(v)}" y2="${Y(v)}" stroke="var(${v?'--sen':'--jiku'})"/><text x="${L-8}" y="${Y(v)+5}" text-anchor="end">${jikuBun(v)}</text>`;
 const k=[1,2,3,6,12].find(k=>(w-L-R)/(hani/30.4)*k>=66)||12;let hajime=true;for(let t=tsukiTasu(tsukiNo(a),1);t+'-01'<=b;t=tsukiTasu(t,1)){if((+t.slice(5)-1)%k)continue;const x=X(t+'-01');o+=`<line x1="${x}" x2="${x}" y1="${Y(0)}" y2="${Y(0)+5}" stroke="var(--jiku)"/><text x="${x}" y="${h-8}" text-anchor="middle">${hajime||t.endsWith('-01')?t.slice(2,4)+'年':''}${getsu(t)}</text>`;hajime=false}
 o+=`<line class="gaido" y1="${T-10}" y2="${Y(0)}" stroke="var(--jiku)" visibility="hidden"/>`;
 // 口座の数が変わった所は、線をつながない（口座を足しただけで、増えたように見えるのを防ぐ）
 let g=[];const kuku=()=>{if(g.length>1)o+=`<polyline points="${g.map(q=>`${X(q.hi)},${Y(q.kin)}`).join(' ')}" fill="none" stroke="var(--ao)" stroke-width="2.5" stroke-linejoin="round"/>`;g=[]};p.forEach((q,i)=>{if(i&&q.kazu!==p[i-1].kazu)kuku();g.push(q)});kuku();
 if(ten.length){const e=ten[ten.length-1];o+=`<polyline points="${ten.map(q=>`${X(q.hi)},${Y(q.kin)}`).join(' ')}" fill="none" stroke="var(--ao)" stroke-width="2.5" stroke-dasharray="6 5" stroke-linejoin="round"/>`;if(sen.zero)o+=`<circle cx="${X(sen.zero)}" cy="${Y(0)}" r="5.5" fill="var(--bg)" stroke="var(--ao)" stroke-width="2.5"/>`;if(hiroi)o+=`<text class="tsuyo fuchi" x="${X(e.hi)+10}" y="${sen.zero?Y(0)-9:Y(e.kin)+5}">${sen.zero?tsukiYomi(sen.zero):man(e.kin)}</text>`;
  if(hiroi){let mae=-999;for(const q of ten)if(q.sa&&X(q.hi)-mae>=150){mae=X(q.hi);const noboru=ten[ten.length-1].kin>ten[0].kin,migi=noboru===q.sa>0?mae>L+130:mae>w-R-120;o+=`<text class="fuchi" x="${mae+(migi?-6:6)}" y="${q.sa>0?Y(q.kin)-9:Y(q.kin)+19}" text-anchor="${migi?'end':'start'}">${esc(q.na.slice(0,8))} ${q.sa>0?'+':'−'}${jikuBun(Math.abs(q.sa))}</text>`}}}
 o+=p.map(q=>`<circle cx="${X(q.hi)}" cy="${Y(q.kin)}" r="5" fill="var(--ao)" stroke="var(--bg)" stroke-width="2"/>`).join('')+`<text class="tsuyo fuchi" x="${Math.max(X(saigo.hi),L+34)}" y="${Y(saigo.kin)-13}" text-anchor="middle">${man(saigo.kin)}</text>`;
 s.innerHTML=o;
 fukiTsukeru(s,x=>{const t=hiTasu(a,Math.max(0,Math.min(hani,Math.round((x-L)/(w-L-R)*hani))));if(sen&&t>saigo.hi){const v=t>=b&&sen.zero?0:sennoKin(sen.ten,t);return{x:X(t),y:Y(v),bun:`${D(t).getFullYear()}年${+t.slice(5,7)}月${+t.slice(8)}日の予想\n約${man(v)}`}}
  const q=p.reduce((m,q)=>Math.abs(X(q.hi)-x)<Math.abs(X(m.hi)-x)?q:m);return{x:X(q.hi),y:Y(q.kin),bun:[`${md(q.hi)}　${yen(q.kin)}`,...(q.kazu>1?Object.entries(q.uchi).map(([n,v])=>`${n} ${yen(v)}`):[])].join('\n')}})}
