'use strict';
/* カード会社などのCSV（明細の表のファイル）を読む。読んだファイルは残さない。画面には触らない */
/* 文字の種類を見分けて読む（日本のカード会社は Shift_JIS が多い） */
function csvMoji(buf){try{return new TextDecoder('utf-8',{fatal:true}).decode(buf).replace(/^\uFEFF/,'')}catch(e){return new TextDecoder('shift_jis').decode(buf)}}
/* 行と列に分ける。"" で囲んだ中のカンマや改行も扱う */
function csvWakeru(s){
 const t=(s.slice(0,3000).match(/\t/g)||[]).length>(s.slice(0,3000).match(/,/g)||[]).length?'\t':',',r=[];let g=[],c='',q=false;
 for(let i=0;i<s.length;i++){const x=s[i];
  if(q){if(x==='"'){if(s[i+1]==='"'){c+='"';i++}else q=false}else c+=x}
  else if(x==='"'&&!c.trim())q=true,c='';else if(x===t)g.push(c),c='';else if(x==='\n'||x==='\r'){if(x==='\r'&&s[i+1]==='\n')i++;g.push(c);r.push(g);g=[];c=''}else c+=x}
 if(c||g.length){g.push(c);r.push(g)}
 return r.map(g=>g.map(c=>c.trim())).filter(g=>g.some(c=>c))}
/* 日の文字を '2026-12-31' にする。日でなければ '' */
function csvHi(v){
 const s=String(v??'').normalize('NFKC').trim(),m=s.match(/^(\d{4})[\/.\-年](\d{1,2})[\/.\-月](\d{1,2})日?(?=$|[\sT(])/)||s.match(/^(20\d{2})(\d{2})(\d{2})$/)||s.match(/^(\d{2})[\/.](\d{1,2})[\/.](\d{1,2})$/);if(!m)return'';
 const r=`${m[1].length===2?'20'+m[1]:m[1]}-${nibu(m[2])}-${nibu(m[3])}`;return hiOk(r)?r:''}
const MIDASHI={
 hi:['ご利用日','利用日','お取引日','取引日','お取扱日','取扱日','購入日','決済日','年月日','日付'],
 kin:['利用金額','出金金額','お引出し','お支払金額','支払金額','支払い金額','出金額','出金','支払総額','金額'],
 iri:['入金金額','お預入れ','お預け入れ','入金額','入金','預入'],
 mise:['利用店名','ご利用店','ご利用先','利用先','店名','加盟店','取引先','お取扱内容','取扱内容','摘要','取引内容','商品名','内容']};
/* どの列が、日・店名・金額（・入金）かを決める。見出しがあれば見出しで、なければ中身で。分からない列は -1 */
function csvRetsu(g){
 const na=c=>c.normalize('NFKC').replace(/\s/g,''),sagasu=(r,k,nozoku=[])=>{for(const w of MIDASHI[k]){const i=r.findIndex((c,i)=>!nozoku.includes(i)&&na(c).includes(w)&&na(c).length<=w.length+14&&csvHi(c)===''&&kinYomu(c)===null);if(i>=0)return i}return-1};
 for(let n=0;n<Math.min(30,g.length);n++){const hi=sagasu(g[n],'hi'),iri=sagasu(g[n],'iri',[hi]),kin=sagasu(g[n],'kin',[hi,iri]);if(hi>=0&&kin>=0)return{midashi:n,hi,kin,iri,mise:sagasu(g[n],'mise',[hi,kin,iri]),mf:mfRetsu(g[n].map(na))}}
 const hiRetsu=[],haba=Math.max(0,...g.map(r=>r.length)),mei=g.filter(r=>r.some(c=>csvHi(c)));if(!mei.length)return{midashi:-1,hi:-1,kin:-1,iri:-1,mise:-1};
 for(let i=0;i<haba;i++)hiRetsu.push(mei.filter(r=>csvHi(r[i])).length);const hi=hiRetsu.indexOf(Math.max(...hiRetsu));let kin=-1,mise=-1,naga=0;
 for(let i=0;i<haba;i++){if(i===hi)continue;const v=mei.map(r=>kinYomu(r[i])).filter(x=>x!==null);if(kin<0&&v.length>=mei.length*.8&&Math.max(...v)>=100&&!mei.every(r=>csvHi(r[i])))kin=i}
 for(let i=0;i<haba;i++){if(i===hi||i===kin)continue;const n=wa(mei.map(r=>r[i]&&kinYomu(r[i])===null&&!csvHi(r[i])?Math.min(r[i].length,40):0));if(n>naga){naga=n;mise=i}}
 return{midashi:-1,hi,kin,iri:-1,mise}}
/* マネーフォワード ME の書き出し。支出はマイナス・収入はプラスで、カテゴリ（大項目・中項目）も付いている。マネーフォワードの形でなければ null */
function mfRetsu(r){const n=w=>r.indexOf(w),dai=n('大項目');return dai<0?null:{dai,chu:n('中項目'),keisan:n('計算対象'),furi:n('振替'),saki:n('保有金融機関')}}
const MF_CAT={'食費':'食費','日用品':'日用品','趣味・娯楽':'趣味・娯楽','交際費':'交際','交通費':'交通','衣服・美容':'服・美容','健康・医療':'医療','自動車':'交通','教養・教育':'教育','特別な支出':'その他','現金・カード':'その他','水道・光熱費':'水道・光熱','通信費':'通信','住宅':'住まい','税・社会保障':'保険・税金','保険':'保険・税金','その他':'その他'};
const mfCat=(dai,chu)=>dai==='収入'?/給与|給料/.test(chu)?'給料':/賞与|ボーナス/.test(chu)?'賞与':/バイト/.test(chu)?'バイト代':'その他の収入':dai==='食費'&&/外食|カフェ|ご飯/.test(chu)?'外食':dai==='趣味・娯楽'&&/旅行/.test(chu)?'旅行':MF_CAT[dai]==='その他'?'':MF_CAT[dai]||'';   // 「その他」になるものは、お店の名前からも当ててみる
const mfHow=s=>/カード|CARD/i.test(s)?'カード':/銀行|信用金庫|信金|信託|信用組合|農協|JA/i.test(s)?'口座から':/SUICA|PASMO|ICOCA|PAYPAY|ペイ|PAY|NANACO|WAON|EDY|電子マネー/i.test(s)?'電子マネー':/現金|財布|サイフ/.test(s)?'現金':'';
function mfDasu(g,c){
 const f=c.mf,mei=g.slice(c.midashi+1).filter(x=>csvHi(x[c.hi])&&kinYomu(x[c.kin])),fugo=mei.some(x=>kinYomu(x[c.kin])<0),t=(x,i)=>i>=0?(x[i]||'').normalize('NFKC').trim():'';
 return mei.map(x=>{const o=kinYomu(x[c.kin]),dai=t(x,f.dai),chu=t(x,f.chu),shu=fugo?o>0&&(dai==='収入'||!MF_CAT[dai])?'in':'out':dai==='収入'?'in':'out';
  return{hi:csvHi(x[c.hi]),mise:t(x,c.mise).replace(/\s+/g,' ').slice(0,60),kin:shu==='in'||!fugo?o:-o,shu,cat:shu==='in'&&dai!=='収入'?'':mfCat(dai,chu),how:mfHow(t(x,f.saki)),ikkai:dai==='特別な支出',
   hazusu:t(x,f.furi)==='1'?'口座の間の移動（振替）です':t(x,f.keisan)==='0'?'マネーフォワードで、計算に入れないことになっています':''}})}
/* 記録の候補にする。日と金額のない行（名前の行・合計の行）は飛ばす。金額がマイナスなら返品なので、支出のマイナスのまま入れる */
const IDOU=[[/チャージ/,'in','自分のお金のチャージ'],[/カ-?ー?ド|クレジット|クレカ|JCB|VISA|ペイメント/i,'out','カードの引き落とし。カードの明細と重なります'],[/ATM|引出|引き出し|カ-?ー?ド出金|現金/i,'out','現金の引き出し。使ったときに入れるなら、重なります']];
function csvDasu(g,c){
 const r=[];if(c.hi<0||c.kin<0)return r;if(c.mf)return mfDasu(g,c);
 for(const x of g.slice(c.midashi+1)){const hi=csvHi(x[c.hi]);if(!hi)continue;const o=kinYomu(x[c.kin]),i=c.iri>=0?kinYomu(x[c.iri]):null,mise=c.mise>=0?(x[c.mise]||'').normalize('NFKC').replace(/\s+/g,' ').trim().slice(0,60):'';
  const shu=o?'out':i?'in':'';if(!shu)continue;const zen=x.join(' ').normalize('NFKC');let hazusu='';
  if(c.iri>=0)for(const[re,s,b]of IDOU)if(!hazusu&&s===shu&&re.test(s==='in'?zen:mise))hazusu=b;
  r.push({hi,mise,kin:o||i,shu,hazusu})}
 return r}
/* もう入っている記録と、日・金額が同じものに印を付ける（同じ日に同じ額が2回あれば、2回分まで） */
function csvKasanari(a,kiroku){
 const key=x=>`${x.hi}|${x.kin}|${x.shu}`,n={};for(const x of kiroku)n[key(x)]=(n[key(x)]||0)+1;
 return a.map(x=>{if(n[key(x)]>0){n[key(x)]--;return{...x,hazusu:'同じ日・同じ額の記録が、もうあります'}}return x})}

/* 店の名前からカテゴリを当てる。前に付けたカテゴリ（oboe）が先。分からなければ「その他」 */
const miseKagi=s=>String(s||'').normalize('NFKC').toUpperCase().replace(/([ァ-ヶぁ-ん])[-−‐]/g,'$1ー').replace(/[\s・.,'’\-_/*]/g,'');
const ATERU=[
 ['保険・税金',['保険','共済','国税','市税','年金']],
 ['旅行',['ホテル','旅館','楽天トラベル','じゃらん','AIRBNB','ANA','JAL','えきねっと','スマートEX','新幹線']],
 ['外食',['マクドナルド','スターバックス','スタバ','ドトール','タリーズ','コメダ','すき家','吉野家','松屋','サイゼリヤ','ガスト','ジョナサン','デニーズ','モスバーガー','ケンタッキー','ミスタードーナツ','スシロー','くら寿司','はま寿司','丸亀製麺','UBEREATS','出前館','カフェ','レストラン','食堂','居酒屋','ラーメン','珈琲']],
 ['食費',['イレブン','ローソン','ファミリーマート','ファミマ','ミニストップ','イオン','西友','ライフ','マルエツ','ベルク','ヤオコー','業務スーパー','サミット','成城石井','オーケー','コープ','生協','スーパー','コンビニ','まいばすけっと','イトーヨーカ']],
 ['医療',['病院','クリニック','医院','歯科','皮膚科','眼科','調剤','処方']],
 ['日用品',['マツモトキヨシ','マツキヨ','ウエルシア','スギ薬局','ツルハ','サンドラッグ','ココカラ','ドラッグ','薬局','ダイソー','セリア','キャンドゥ','ニトリ','無印良品','カインズ','コーナン','IKEA','AMAZON','アマゾン','楽天市場','ヨドバシ','ビックカメラ','ヤマダデンキ','ロフト','ハンズ','ドンキ','ドン・キホーテ']],
 ['服・美容',['ユニクロ','GU','ZOZO','SHEIN','しまむら','ビューティー','美容','ヘアサロン','ネイル','コスメ','ルミネ','パルコ']],
 ['交通',['SUICA','PASMO','ICOCA','メトロ','JR東日本','東日本旅客','鉄道','電鉄','タクシー','バス','LUUP','ENEOS','駐車場','タイムズ']],
 ['通信',['ドコモ','DOCOMO','ソフトバンク','SOFTBANK','KDDI','UQMOBILE','ワイモバイル','YMOBILE','楽天モバイル','AHAMO','POVO','LINEMO']],
 ['サブスク',['APPLECOM','アップルドットコム','NETFLIX','SPOTIFY','YOUTUBE','ディズニープラス','DISNEY','HULU','UNEXT','ABEMA','GOOGLE','ICLOUD']],
 ['水道・光熱',['東京電力','電力','ガス','水道']],
 ['趣味・娯楽',['映画','シネマ','TOHO','カラオケ','ゲーム','書店','ブックオフ','紀伊國屋','チケット','ぴあ','美術館','水族館','STEAM','任天堂']],
 ['教育',['大学','学院','スクール','予備校','検定']]].map(([c,a])=>[c,a.map(miseKagi)]);
/* mf＝マネーフォワードのカテゴリから決めたもの。お店からの当て推量より先に使う */
function cateAteru(mise,shu,k,mf){
 const q=miseKagi(mise);if(q&&k.oboe[shu+'|'+q]&&k.cats[shu].includes(k.oboe[shu+'|'+q]))return k.oboe[shu+'|'+q];
 if(mf&&k.cats[shu].includes(mf))return mf;
 if(shu==='out'&&q)for(const[c,a]of ATERU)if(k.cats.out.includes(c)&&a.some(w=>/^[A-Z]{1,3}$/.test(w)?q.startsWith(w):q.includes(w)))return c;return''}
