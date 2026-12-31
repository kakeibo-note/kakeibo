'use strict';
/* 見本の数字。全部、作りものの名前と額。毎回同じ形になるように、乱数の種を決めてある */
function mihonTsukuru(kyou){
 const k=atarashii(kyou);let s=7,n=0;const ran=()=>(s=(s*1103515245+12345)%2147483648)/2147483648,kara=(a,b)=>Math.round((a+ran()*(b-a))/10)*10,id=()=>'m'+(++n);
 const ire=(hi,kin,cat,mise,how,shu='out',o)=>{if(hi<=kyou)k.kiroku.push({id:id(),hi,kin,shu,cat,mise,how,tsukutta:n,...o})},ima=tsukiNo(kyou);let zan=640000;
 for(let i=6;i>=0;i--){const t=tsukiTasu(ima,-i),h=d=>`${t}-${nibu(Math.min(d,nissu(t)))}`,mae=k.kiroku.length;
  ire(h(1),35000,'住まい','家に入れるお金','現金');ire(h(3),990,'サブスク','動画の見放題','カード');ire(h(25),205000,'給料','給料','口座から','in');ire(h(27),2980,'通信','スマホ','口座から');
  for(let d=2;d<=nissu(t);d+=2+Math.floor(ran()*2))ire(h(d),kara(450,2300),'食費',ran()<.6?'コンビニ':'スーパー',ran()<.5?'電子マネー':'現金');
  for(const d of[4,6,11,13,19,22,26])ire(h(d+Math.floor(ran()*2)),kara(900,3400),'外食',ran()<.5?'カフェ':'ごはん','カード');
  ire(h(8),5000,'交通','交通系ICのチャージ','カード');if(i%2)ire(h(18),5000,'交通','交通系ICのチャージ','カード');
  ire(h(9),kara(1500,4200),'日用品','ドラッグストア','カード');ire(h(14),kara(5000,14000),'交際','友だちとごはん','電子マネー');ire(h(10),15000,'その他','奨学金の返済','口座から');ire(h(15),kara(4000,16000),'服・美容',i%2?'美容院':'洋服','カード');ire(h(21),kara(1500,7000),'趣味・娯楽',i%3?'映画':'本','カード');
  if(i===4)ire(h(16),48000,'旅行','温泉旅行','カード','out',{ikkai:true});if(i===2)ire(h(20),32000,'日用品','イヤホン','カード','out',{ikkai:true});
  if(i){zan+=wa(k.kiroku.slice(mae).map(x=>x.shu==='in'?x.kin:-x.kin));k.zandaka.push({id:id(),hi:h(31),kouza:'銀行',kin:zan-18000},{id:id(),hi:h(31),kouza:'現金',kin:18000})}}
 const tsugi=d=>{let h=`${ima}-${nibu(Math.min(d,nissu(ima)))}`;if(h<kyou){const t=tsukiTasu(ima,1);h=`${t}-${nibu(Math.min(d,nissu(t)))}`}return h};
 const y=(na,kin,hi,kuri,cat,shu='out')=>k.yotei.push({id:id(),na,kin,hi,kuri,cat,shu,bi:+hi.slice(8)});
 y('スマホ',2980,tsugi(27),'tsuki','通信');y('家に入れるお金',35000,tsugi(1),'tsuki','住まい');y('給料',205000,tsugi(25),'tsuki','給料','in');y('友だちの結婚式',30000,hiTasu(kyou,9),'1','交際');y('車の保険',58000,`${tsukiTasu(ima,3)}-15`,'nen','保険・税金');y('夏の賞与',180000,`${tsukiTasu(ima,6)}-10`,'nen','賞与','in');
 k.hoshii={waku:[[tsukiTasu(ima,-1),15000]],mono:[{id:id(),na:'冬のコート',kin:28000,itsu:''},{id:id(),na:'ライブの遠征',kin:42000,itsu:tsukiTasu(ima,3)},{id:id(),na:'新しいスマホ',kin:98000,itsu:''}]};k.settei.hikae=kyou;return k}
