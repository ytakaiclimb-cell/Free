{
const SB='https://ftyyyxvejzhkhgwgomsl.supabase.co/rest/v1/rpc/';
const SBKEY='sb_publishable__k6L9vFabikCVxj_3dHeTA_KErpyCQl'; // 公開用キー(画面に置いてよい種類)
const $=s=>document.querySelector(s);
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const pad=n=>String(n).padStart(2,'0');
const ymd=d=>d.getFullYear()+'-'+pad(d.getMonth()+1)+'-'+pad(d.getDate());
const T=()=>ymd(new Date());
const addD=(s,n)=>{const[y,m,d]=s.split('-').map(Number);return ymd(new Date(y,m-1,d+n))};
const newKey=()=>crypto.randomUUID?crypto.randomUUID():'10000000-1000-4000-8000-100000000000'.replace(/[018]/g,c=>(c^crypto.getRandomValues(new Uint8Array(1))[0]&15>>c/4).toString(16));
const uid=p=>p+Date.now().toString(36)+Math.random().toString(36).slice(2,8);
const UUID=/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const COLORS=['#ff3b30','#ff9500','#ffcc00','#34c759','#5ac8fa','#007aff','#5856d6','#af52de','#ff2d55','#a2845e','#8e8e93'];
const KINDS={notice:{name:'お知らせ',ack:'理解した',done:'理解'},shift:{name:'シフト募集'},handover:{name:'申し送り',ack:'確認した',done:'確認'},task:{name:'タスク',ack:'完了にする',done:'完了'},manual:{name:'マニュアル'}};
const SHIFT=[['出れる','ok'],['時間指定あり','mid'],['出れない','ng']];
const SVG={
 todo:'<svg viewBox="0 0 24 24"><path d="M4 4h16v12H7l-3 3zm7 3v4h2V7zm0 5v2h2v-2z"/></svg>',
 important:'<svg viewBox="0 0 24 24"><path d="M11 3h2l-.5 12h-1zm1 14a2 2 0 1 1 0 4 2 2 0 0 1 0-4z"/></svg>',
 due:'<svg viewBox="0 0 24 24"><path d="M7 2h2v2h6V2h2v2h3v17H4V4h3zm-1 7v10h12V9zm2 2h3v3H8z"/></svg>',
 all:'<svg viewBox="0 0 24 24"><path d="M3 5h18l-2 6v8H5v-8zm3 6 1 2h10l1-2z"/></svg>',
 done:'<svg viewBox="0 0 24 24"><path d="m9 16.2-4.2-4.2-1.4 1.4L9 19 21 7l-1.4-1.4z"/></svg>',
 notice:'<svg viewBox="0 0 24 24"><path d="M3 10v4h3l5 4V6L6 10zm13-2a6 6 0 0 1 0 8l-1.4-1.4a4 4 0 0 0 0-5.2zm3-3a10 10 0 0 1 0 14l-1.4-1.4a8 8 0 0 0 0-11.2z"/></svg>',
 shift:'<svg viewBox="0 0 24 24"><path d="M12 2a10 10 0 1 1 0 20 10 10 0 0 1 0-20zm-1 5v6l5 3 1-1.6-4-2.4V7z"/></svg>',
 handover:'<svg viewBox="0 0 24 24"><path d="M4 3h12l4 4v14H4zm3 6v2h10V9zm0 4v2h10v-2zm0 4v2h7v-2z"/></svg>',
 task:'<svg viewBox="0 0 24 24"><path d="M4 4h16v16H4zm2 2v12h12V6zm3.5 5.5 2 2 4-4 1.4 1.4-5.4 5.4-3.4-3.4z"/></svg>',
 manual:'<svg viewBox="0 0 24 24"><path d="M4 4h6a3 3 0 0 1 2 1 3 3 0 0 1 2-1h6v15h-6a2 2 0 0 0-2 2 2 2 0 0 0-2-2H4zm2 2v11h4l1 .3V7a1 1 0 0 0-1-1zm12 0h-4a1 1 0 0 0-1 1v10.3l1-.3h4z"/></svg>',
 mytask:'<svg viewBox="0 0 24 24"><circle cx="12" cy="7" r="4"/><path d="M4 21c0-4 3.6-7 8-7s8 3 8 7z"/></svg>'
};
const FLAG='<svg class="flag" width="14" height="14" viewBox="0 0 24 24" style="fill:var(--red)"><path d="M5 2h2v20H5zm3 1h11l-3 5 3 5H8z"/></svg>';

// 状態
const ls={get(k,d){try{const v=localStorage.getItem(k);return v?JSON.parse(v):d}catch(e){return d}},set(k,v){try{localStorage.setItem(k,JSON.stringify(v))}catch(e){}},del(k){try{localStorage.removeItem(k)}catch(e){}}};
let bkey=ls.get('rb.board',null),me=ls.get('rb.me',''),demo=false;
let board=null,posts=new Map(),acks=new Map(),comments=new Map(),queue=ls.get('rb.queue',[]);
{const c=ls.get('rb.cache',null);if(c&&c.key===bkey)apply(c.data)}
let view={t:'s',id:'todo'},q='',showEnded={},linger=new Set(),draft=null,rendering=false,editing=null,listEdit=null,delArm=false;

function apply(d){
 if(!d)return;board=d.board;posts=new Map((d.posts||[]).filter(p=>p&&p.id).map(p=>[p.id,p]));
 acks=new Map();(d.acks||[]).forEach(a=>{if(!acks.has(a.post))acks.set(a.post,new Map());acks.get(a.post).set(a.name,a.status)});
 comments=new Map();(d.comments||[]).forEach(c=>{if(!comments.has(c.post))comments.set(c.post,[]);comments.get(c.post).push(c)});
}
function snapshot(){const a=[];acks.forEach((m,p)=>m.forEach((s,n)=>a.push({post:p,name:n,status:s})));const c=[];comments.forEach(l=>c.push(...l));return{board,posts:[...posts.values()],acks:a,comments:c}}
const saveCache=()=>{if(!demo)ls.set('rb.cache',{key:bkey,data:snapshot()})};

// サーバー
let mock=null;
async function rpc(fn,a){
 if(demo)return mockRpc(fn,a);
 const r=await fetch(SB+fn,{method:'POST',headers:{'apikey':SBKEY,'Content-Type':'application/json'},body:JSON.stringify(a)});
 if(!r.ok)throw new Error(fn+' '+r.status);const t=await r.text();return t?JSON.parse(t):null;
}
function mockRpc(fn,a){
 const m=mock;
 if(fn==='rb_get')return JSON.parse(JSON.stringify(m));
 if(fn==='rb_save_board')m.board=a.d;
 if(fn==='rb_save_post'){m.posts=m.posts.filter(p=>p.id!==a.post.id);m.posts.push(a.post)}
 if(fn==='rb_delete_post')m.posts=m.posts.filter(p=>p.id!==a.pid);
 if(fn==='rb_ack'){m.acks=m.acks.filter(x=>!(x.post===a.pid&&x.name===a.nm));if(a.st)m.acks.push({post:a.pid,name:a.nm,status:a.st})}
 if(fn==='rb_comment')m.comments.push({id:a.cid,post:a.pid,name:a.nm,body:a.b,at:new Date().toISOString()});
 if(fn==='rb_delete_comment')m.comments=m.comments.filter(c=>c.id!==a.cid);
 return null;
}
let flushing=false;
async function flush(){
 if(flushing)return;flushing=true;
 try{while(queue.length){await rpc(queue[0].fn,queue[0].args);queue.shift();if(!demo)ls.set('rb.queue',queue)}status('同期済み')}
 catch(e){status('オフラインです。つながったら自動で送ります')}
 flushing=false;
}
function send(fn,args){queue.push({fn,args:{k:bkey,...args}});if(!demo)ls.set('rb.queue',queue);saveCache();flush()}
async function pull(){
 if(!bkey)return;
 if(queue.length){await flush();if(queue.length)return}
 try{
  const d=await rpc('rb_get',{k:bkey});if(queue.length)return;
  if(!d){toast('このボードは削除されたか、見つかりません');leave();return}
  apply(d);saveCache();status(demo?'見本データで表示中(保存されません)':'同期済み');render();
 }catch(e){status('オフラインです。つながったら自動で同期します')}
}
function status(s){const e=$('#status');if(e)e.textContent=s}

// 便利関数
const staff=()=>(board&&board.staff)||[];
const chans=()=>(board&&board.lists)||[];
const chanOf=id=>chans().find(c=>c.id===id)||chans()[0]||{id:'',name:'連絡',color:'#007aff',kind:'notice'};
const kindOf=p=>KINDS[chanOf(p.list).kind]?chanOf(p.list).kind:'notice';
const myAck=p=>(acks.get(p.id)||new Map()).get(me)||'';
const taskDone=p=>{for(const[n,s] of (acks.get(p.id)||new Map()))if(s==='完了')return n;return''};
const isDone=p=>{const k=kindOf(p);return k==='task'?!!taskDone(p):k==='manual'?true:!!myAck(p)};
const countable=p=>kindOf(p)!=='manual';
const myTask=p=>kindOf(p)==='task'&&!taskDone(p)&&(!p.assignee||p.assignee===me);
const P=()=>[...posts.values()];
const active=p=>!p.ended;
const isLate=p=>p.due&&p.due<T()&&!isDone(p);
const safeUrl=u=>/^https:\/\/[^\s"'<>]+$/i.test(u||'')?u:'';
const linkify=s=>esc(s).replace(/https:\/\/[^\s<>"']+/g,u=>`<a href="${u}" target="_blank" rel="noopener noreferrer">${u}</a>`);
function fmtDay(s){if(!s)return'';const t=T();const[y,m,d]=s.split('-').map(Number);return s===t?'今日':s===addD(t,1)?'明日':s===addD(t,-1)?'昨日':(y!==new Date().getFullYear()?y+'/':'')+m+'/'+d}
function fmtAt(ms){const d=new Date(ms);return fmtDay(ymd(d))+' '+pad(d.getHours())+':'+pad(d.getMinutes())}
const newest=(a,b)=>(b.important-a.important)||(b.created-a.created);
const SMART=[
 {id:'todo',name:'未確認',color:'#ff3b30',f:p=>active(p)&&countable(p)&&kindOf(p)!=='task'&&!isDone(p)},
 {id:'mytask',name:'自分のタスク',color:'#af52de',f:p=>active(p)&&myTask(p)},
 {id:'important',name:'重要',color:'#ff9500',f:p=>active(p)&&countable(p)&&p.important&&!isDone(p)},
 {id:'due',name:'期限あり',color:'#5856d6',f:p=>active(p)&&countable(p)&&!!p.due&&!isDone(p)},
 {id:'all',name:'すべて',color:'#636366',f:p=>active(p)&&countable(p)},
 {id:'done',name:'確認・完了済み',color:'#34c759',f:p=>active(p)&&countable(p)&&isDone(p)}
];

// はじめの画面
function showStart(){
 $('#app').hidden=true;const s=$('#start');s.hidden=false;
 if(!bkey){
  s.innerHTML=`<div class="welcome"><h1>連絡ボード</h1><p class="sub">お店やチームのお知らせ・シフト募集・申し送りを、確認したら丸を押すだけで共有できます。</p>
  <div class="grp"><div class="f"><strong>新しくボードを作る</strong></div><div class="f"><input type="text" id="wBoard" placeholder="ボードの名前(例:船橋店)" aria-label="ボードの名前"></div><div class="f"><input type="text" id="wName" placeholder="あなたの名前" aria-label="あなたの名前"></div><div class="linkbox"><button class="btn" id="wCreate">作る</button></div></div>
  <div class="note">すでにボードがある場合は、作った人から届いた参加リンクを開いてください。</div>
  <button class="wide" id="wDemo">見本データで試してみる</button></div>`;
 }else{
  s.innerHTML=`<div class="welcome"><h1>${esc(board?board.name:'連絡ボード')}</h1><p class="sub">あなたの名前を選んでください。確認の記録に使います。</p>
  <div class="grp"><div class="names">${staff().map(n=>`<button data-name="${esc(n)}">${esc(n)}</button>`).join('')||'<span class="sub">まだメンバーがいません</span>'}</div>
  <div class="f"><input type="text" id="wNew" placeholder="一覧にない場合は名前を入力" aria-label="名前"></div><div class="linkbox"><button class="btn" id="wAdd">この名前で入る</button></div></div>
  ${board?'':'<div class="note">読み込み中…</div>'}<button class="wide" id="wLeave">このボードから抜ける</button></div>`;
 }
}
$('#start').addEventListener('click',async e=>{
 const t=e.target;
 if(t.id==='wCreate'){
  const bn=$('#wBoard').value.trim(),nm=$('#wName').value.trim();if(!bn){$('#wBoard').focus();return}if(!nm){$('#wName').focus();return}
  const key=newKey();const d={name:bn,staff:[nm],lists:[{id:uid('c'),name:'お知らせ',color:'#007aff',kind:'notice'},{id:uid('c'),name:'シフト募集',color:'#34c759',kind:'shift'},{id:uid('c'),name:'申し送り',color:'#ff9500',kind:'handover'},{id:uid('c'),name:'タスク',color:'#af52de',kind:'task'},{id:uid('c'),name:'マニュアル',color:'#8e8e93',kind:'manual'}]};
  t.disabled=true;t.textContent='作成中…';
  try{await rpc('rb_save_board',{k:key,d})}catch(err){t.disabled=false;t.textContent='作る';toast('作れませんでした。通信を確認してください');return}
  bkey=key;me=nm;ls.set('rb.board',key);ls.set('rb.me',nm);board=d;posts=new Map();acks=new Map();comments=new Map();saveCache();enter();setTimeout(openSettings,300);
 }
 if(t.id==='wDemo')startDemo();
 const nb=t.closest('[data-name]');if(nb){setMe(nb.dataset.name);return}
 if(t.id==='wAdd'){const nm=$('#wNew').value.trim();if(!nm){$('#wNew').focus();return}if(!staff().includes(nm)&&board){board={...board,staff:[...staff(),nm]};send('rb_save_board',{d:board})}setMe(nm)}
 if(t.id==='wLeave')leave();
});
function setMe(n){me=n;if(!demo)ls.set('rb.me',n);enter()}
function enter(){$('#start').hidden=true;$('#app').hidden=false;if(matchMedia('(min-width:760px)').matches)$('#app').dataset.pane='list';render();pull()}
function leave(){ls.del('rb.board');ls.del('rb.me');ls.del('rb.cache');ls.del('rb.queue');bkey=null;me='';board=null;demo=false;queue=[];closeOv(true);showStart()}
function startDemo(){
 demo=true;bkey='demo';me='佐藤';const c1='c1',c2='c2',c3='c3',now=Date.now(),H=3600000;
 mock={board:{name:'見本の店',staff:['山田','佐藤','鈴木','高橋'],lists:[{id:c1,name:'お知らせ',color:'#007aff',kind:'notice'},{id:c2,name:'シフト募集',color:'#34c759',kind:'shift'},{id:c3,name:'申し送り',color:'#ff9500',kind:'handover'},{id:'c4',name:'タスク',color:'#af52de',kind:'task'},{id:'c5',name:'マニュアル',color:'#8e8e93',kind:'manual'}]},
  posts:[{id:'p1',list:c1,title:'年末年始の営業時間',body:'12/31は18時閉店、1/1は休業です。\n詳しくは https://example.com',important:true,due:addD(T(),3),by:'山田',created:now-30*H},
   {id:'p2',list:c1,title:'シューズの置き場所が変わりました',body:'受付裏の棚に移動しました。',by:'山田',created:now-50*H},
   {id:'p3',list:c2,title:'12/20(土) 10-15時に入れる人',body:'1名足りていません。',due:addD(T(),5),by:'山田',created:now-5*H},
   {id:'p4',list:c3,title:'レジ横の電球が切れかけ',body:'替えは倉庫の上の棚です。',by:'鈴木',created:now-2*H},
   {id:'p5',list:'c4',title:'レジ横の電球を交換',body:'替えは倉庫の上の棚。',assignee:'佐藤',due:addD(T(),1),by:'山田',created:now-H},
   {id:'p6',list:'c4',title:'チョークの発注',body:'',assignee:'',by:'山田',created:now-26*H},
   {id:'p7',list:'c4',title:'年末の大掃除リスト作成',assignee:'山田',by:'山田',created:now-60*H},
   {id:'p8',list:'c5',cat:'開店・閉店',title:'開店の手順',body:'1. 鍵を開ける\n2. 照明・空調をつける\n3. レジを立ち上げる',by:'山田',created:now-900*H},
   {id:'p9',list:'c5',cat:'開店・閉店',title:'閉店の手順',body:'1. レジ締め\n2. 戸締まり確認\n3. 施錠',by:'山田',created:now-899*H},
   {id:'p10',list:'c5',cat:'ルール',title:'休憩の取り方',body:'6時間以上の勤務で45分。',by:'山田',created:now-800*H}],
  acks:[{post:'p1',name:'山田',status:'理解'},{post:'p1',name:'鈴木',status:'理解'},{post:'p2',name:'佐藤',status:'理解'},{post:'p3',name:'鈴木',status:'出れない'},{post:'p7',name:'山田',status:'完了'}],
  comments:[{id:'m1',post:'p1',name:'鈴木',body:'1/2は通常営業ですか?',at:new Date(now-20*H).toISOString()}]};
 apply(JSON.parse(JSON.stringify(mock)));enter();
}

// 描画
function renderSide(){
 const ps=P();
 $('#bname').textContent=board?board.name:'連絡';
 $('#tiles').innerHTML=SMART.map(s=>`<button class="tile${view.t==='s'&&view.id===s.id&&!q?' on':''}" data-smart="${s.id}"><span class="ic" style="background:${s.color}">${SVG[s.id]}</span><span class="n">${ps.filter(s.f).length}</span><span class="l">${s.name}</span></button>`).join('');
 $('#lists').innerHTML=chans().map(c=>`<button class="lrow${view.t==='c'&&view.id===c.id&&!q?' on':''}" data-chan="${esc(c.id)}"><span class="ic" style="background:${esc(c.color)}">${SVG[c.kind]||SVG.notice}</span><span class="lname"><span>${esc(c.name)}</span><span class="c">${(c.kind==='manual'?0:c.kind==='task'?ps.filter(p=>p.list===c.id&&active(p)&&myTask(p)).length:ps.filter(p=>p.list===c.id&&active(p)&&!isDone(p)).length)||''}</span><span class="c">›</span></span></button>`).join('');
 $('#meLine').innerHTML=`<span>${esc(me)} として表示中${demo?'(見本)':''}</span><button class="blue" id="chName">名前を変える</button>`;
}
function ackSummary(p){
 const m=acks.get(p.id)||new Map(),k=kindOf(p),n=staff().length;
 if(k==='manual')return'';
 if(k==='task'){const d=taskDone(p);return `<span>担当: ${esc(p.assignee||'誰でも')}</span>`+(d?` <span class="st ok">完了 ${esc(d)}</span>`:'')}
 if(k==='shift'){const c={};m.forEach(s=>c[s]=(c[s]||0)+1);return SHIFT.filter(([s])=>c[s]).map(([s,cl])=>`<span class="st ${cl}">${esc(s)} ${c[s]}</span>`).join(' ')||'<span>返答なし</span>'}
 const done=staff().filter(x=>m.has(x)).length;return `<span class="ack${n&&done>=n?' all':''}">確認 ${done}/${n}</span>`;
}
function rowHTML(p,showChan){
 const c=chanOf(p.list),k=kindOf(p),mine=myAck(p),meta=[],cc=(comments.get(p.id)||[]).length,u=safeUrl(p.url);
 if(k==='manual'){if(p.cat&&showChan)meta.push(`<span>${esc(p.cat)}</span>`)}else meta.push(`<span>${esc(fmtAt(p.created))} ${esc(p.by||'')}</span>`);
 if(p.due)meta.push(`<span class="${isLate(p)?'late':''}">期限 ${esc(fmtDay(p.due))}</span>`);
 if(showChan)meta.push(`<span>${esc(c.name)}</span>`);
 {const a=ackSummary(p);if(a)meta.push(a)}if(cc)meta.push(`<span>コメント${cc}</span>`);
 const mineTag=k==='shift'&&mine?` <span class="st ${(SHIFT.find(x=>x[0]===mine)||[])[1]||''}">あなた:${esc(mine)}</span>`:'';
 const dn=k==='task'?!!taskDone(p):!!mine;
 return `<li class="row${dn&&k!=='manual'?' done':''}" data-id="${esc(p.id)}" style="--c:${esc(c.color)}">${k==='manual'?`<span class="ic" style="background:${esc(c.color)};width:26px;height:26px">${SVG.manual}</span>`:`<button class="chk" aria-label="${k==='shift'?'返答する':k==='task'?(dn?'未完了に戻す':'完了にする'):mine?'確認を取り消す':'確認した'}"></button>`}<div class="body"><div class="txt"><div class="pti">${p.important?'<span class="imp">!</span>':''}<input class="ti" value="${esc(p.title)}" aria-label="件名" readonly></div>${p.body?`<div class="nt">${esc(p.body)}</div>`:''}${u?`<a class="lnk" href="${esc(u)}" target="_blank" rel="noopener noreferrer">↗ ${esc(u.replace(/^https:\/\//i,'').replace(/\/$/,''))}</a>`:''}<div class="meta">${meta.join('')}${mineTag}</div></div>${p.important?FLAG:''}<button class="info" aria-label="詳細">i</button></div></li>`;
}
function newHTML(key,color){return draft&&draft.key===key?`<li class="row" style="--c:${esc(color)}"><span class="chk"></span><div class="body"><div class="txt"><input class="ti" id="draft" placeholder="件名を入力してEnter" aria-label="新規の件名"></div></div></li>`:''}
function addBtn(key,ctx,color,label){return `<button class="new" data-new="${esc(key)}" data-ctx="${esc(JSON.stringify(ctx))}" style="--c:${esc(color)}"><b>+</b>${esc(label||'新規連絡')}</button>`}
let openCats=new Set(ls.get('rb.open',[]));
function renderMain(){
 const ps=P();let title,color,count,secs=[],key,endToggle=false,isChan=false,sub='';
 const dc=chans()[0]||{id:'',color:'#007aff'};
 if(q){
  const k=q.toLowerCase();title='「'+q+'」の検索結果';color='var(--ink)';key='search';
  const hit=ps.filter(p=>(p.title+' '+(p.body||'')+' '+(p.by||'')).toLowerCase().includes(k)).sort(newest);count=hit.length;
  chans().forEach(c=>{const it=hit.filter(p=>p.list===c.id);if(it.length)secs.push({head:c.name,hc:c.color,items:it})});
 }else if(view.t==='c'){
  const c=chanOf(view.id);title=c.name;color=c.color;key=c.id;isChan=true;endToggle=c.kind!=='manual';sub=KINDS[c.kind]?.name||'';
  const add={key,ctx:{list:c.id},color:c.color,label:c.kind==='task'?'新規タスク':c.kind==='manual'?'新規マニュアル':'新規連絡'};
  if(c.kind==='manual'){
   const it=ps.filter(p=>p.list===c.id);count=it.length;
   const cats=[...new Set(it.map(p=>p.cat||'その他'))].sort((a,b)=>a==='その他'?1:b==='その他'?-1:a.localeCompare(b,'ja'));
   cats.forEach(ct=>{const ci=it.filter(p=>(p.cat||'その他')===ct).sort((a,b)=>a.title.localeCompare(b.title,'ja'));secs.push({cat:ct,open:openCats.has(c.id+'|'+ct),items:ci})});
   secs.push({items:[],add});
  }else if(c.kind==='task'){
   const it=ps.filter(p=>p.list===c.id&&((active(p)&&!taskDone(p))||linger.has(p.id)||showEnded[key])).sort((a,b)=>(!!taskDone(a)-!!taskDone(b))||((a.due||'9')).localeCompare(b.due||'9')||a.created-b.created);
   count=ps.filter(p=>p.list===c.id&&active(p)&&!taskDone(p)).length;secs.push({items:it,add});
  }else{
   const it=ps.filter(p=>p.list===c.id&&(active(p)||showEnded[key])).sort(newest);count=it.filter(p=>active(p)&&!isDone(p)).length;
   secs.push({items:it,add});
  }
 }else{
  const s=SMART.find(x=>x.id===view.id);title=s.name;color=s.color;key=s.id;
  const it=ps.filter(p=>s.f(p)||(linger.has(p.id)&&active(p)));count=ps.filter(s.f).length;
  if(s.id==='due'||s.id==='mytask')it.sort((a,b)=>(a.due||'9').localeCompare(b.due||'9')||a.created-b.created);else it.sort(newest);
  const tc=chans().find(x=>x.kind==='task');
  secs.push({items:it,showChan:true,add:s.id==='mytask'&&tc?{key,ctx:{list:tc.id,assignee:me},color:tc.color,label:'新規タスク'}:s.id==='todo'||s.id==='all'||s.id==='important'?{key,ctx:{list:dc.id,important:s.id==='important'},color:dc.color}:null});
 }
 $('#main').innerHTML=`<div class="mh"><button class="back" id="back">‹ ${esc(board?board.name:'戻る')}</button><span class="sp"></span>${endToggle?`<button class="tool" id="tgl">${chanOf(view.id).kind==='task'?(showEnded[key]?'完了分を非表示':'完了分を表示'):(showEnded[key]?'終了分を非表示':'終了分を表示')}</button>`:''}${isChan?'<button class="tool" id="editChan">編集</button>':''}</div>
 <div class="ttl"><div><h1 style="color:${esc(color)}">${esc(title)}</h1>${sub?`<p class="sub">${esc(sub)}</p>`:''}</div><span class="big">${count}</span></div>
 ${secs.map(s=>s.cat!==undefined?`<button class="sec catb" data-cat="${esc(s.cat)}" aria-expanded="${s.open}" style="display:flex;width:100%;justify-content:space-between;align-items:center;min-height:44px">${esc(s.cat)}<span style="color:var(--sub);font-size:15px;font-weight:500">${s.items.length}件 ${s.open?'▲':'▼'}</span></button>${s.open?`<ul>${s.items.map(p=>rowHTML(p,false)).join('')}</ul>`:''}`
 :`${s.head?`<div class="sec" style="color:${esc(s.hc)}">${esc(s.head)}</div>`:''}<ul>${s.items.map(p=>rowHTML(p,s.showChan)).join('')}${s.add?newHTML(s.add.key,s.add.color):''}</ul>${s.add?addBtn(s.add.key,s.add.ctx,s.add.color,s.add.label):''}`).join('')}
 ${!secs.some(s=>s.items.length)&&!draft?`<p class="empty">${q?'見つかりませんでした':view.id==='todo'&&view.t==='s'?'未確認の連絡はありません':view.id==='mytask'&&view.t==='s'?'自分のタスクはありません':'まだありません'}</p>`:''}`;
}
function render(){
 if(!bkey||!me){showStart();return}
 if(editing){const p=posts.get(editing);if(!p){closeOv()}else if(!$('#sheet').contains(document.activeElement)||document.activeElement.id==='dAck')drawDetail()}
 renderSide();
 if(editing||listEdit){if(!$('#main').contains(document.activeElement))renderMain();return}
 rendering=true;const ae=document.activeElement,keep=ae&&ae.id==='draft';
 renderMain();const d=$('#draft');if(d&&(keep||draft?.focus)){d.focus();draft.focus=false}
 rendering=false;
}

// 操作
function go(t,id){view={t,id};q='';$('#q').value='';draft=null;$('#app').dataset.pane='list';render();$('#main').scrollTop=0}
$('#tiles').addEventListener('click',e=>{const b=e.target.closest('[data-smart]');if(b)go('s',b.dataset.smart)});
$('#lists').addEventListener('click',e=>{const b=e.target.closest('[data-chan]');if(b)go('c',b.dataset.chan)});
$('#q').addEventListener('input',e=>{q=e.target.value.trim();if(q)$('#app').dataset.pane='list';render()});
$('#addList').addEventListener('click',()=>openChan(null));
$('#settings').addEventListener('click',openSettings);
$('#meLine').addEventListener('click',e=>{if(e.target.id==='chName'){me='';showStart()}});

function setAck(p,st){
 if(!acks.has(p.id))acks.set(p.id,new Map());const m=acks.get(p.id);
 if(st)m.set(me,st);else m.delete(me);
 send('rb_ack',{pid:p.id,nm:me,st:st||''});
 if(st){linger.add(p.id);setTimeout(()=>{linger.delete(p.id);render()},1400)}
 render();
}
function toggleTask(p){const d=taskDone(p);if(d){const m=acks.get(p.id);m.forEach((s,n)=>{if(s==='完了'){m.delete(n);send('rb_ack',{pid:p.id,nm:n,st:''})}});render()}else setAck(p,'完了')}
function savePost(p){posts.set(p.id,p);send('rb_save_post',{post:p})}
function createFrom(ctx,title){
 if(!chans().length){toast('先にチャンネルを作ってください');return null}
 const p={id:uid('p'),list:ctx.list||chans()[0].id,title,body:'',url:'',due:'',important:!!ctx.important,by:me,created:Date.now(),ended:false};
 if(KINDS[chanOf(p.list).kind]&&chanOf(p.list).kind==='task')p.assignee=ctx.assignee||'';
 savePost(p);return p;
}
$('#main').addEventListener('click',e=>{
 const t=e.target;
 if(t.closest('#back')){$('#app').dataset.pane='home';draft=null;render();return}
 if(t.closest('#tgl')){showEnded[view.id]=!showEnded[view.id];render();return}
 if(t.closest('#editChan')){openChan(view.id);return}
 const cb=t.closest('[data-cat]');if(cb){const k=view.id+'|'+cb.dataset.cat;openCats.has(k)?openCats.delete(k):openCats.add(k);ls.set('rb.open',[...openCats]);render();return}
 const nb=t.closest('[data-new]');if(nb){draft={key:nb.dataset.new,ctx:JSON.parse(nb.dataset.ctx),focus:true};render();return}
 const row=t.closest('.row[data-id]');if(!row)return;const p=posts.get(row.dataset.id);if(!p)return;
 if(t.closest('.chk')){const k=kindOf(p);if(k==='shift')openDetail(p.id,true);else if(k==='task')toggleTask(p);else setAck(p,myAck(p)?'':KINDS[k].done);return}
 if(t.closest('a'))return;
 openDetail(p.id);
});
$('#main').addEventListener('keydown',e=>{
 if(e.key!=='Enter'||e.isComposing||e.target.id!=='draft')return;e.preventDefault();
 const v=e.target.value.trim();const ctx=draft.ctx;draft=null;
 if(v){const p=createFrom(ctx,v);render();if(p)openDetail(p.id,false,true)}else render();
});
$('#main').addEventListener('focusout',e=>{
 if(rendering||e.target.id!=='draft')return;const v=e.target.value.trim(),ctx=draft?.ctx;draft=null;if(v&&ctx)createFrom(ctx,v);setTimeout(render,0);
});

// 詳細
let detailEdit=false,focusAck=false;
function openDetail(id,ack,edit){editing=id;detailEdit=!!edit;focusAck=!!ack;drawDetail();showOv();
 if(edit)setTimeout(()=>$('#dBody')?.focus(),50);else if(ack)setTimeout(()=>$('#ackSec')?.scrollIntoView({block:'center'}),50)}
function drawDetail(){
 const p=posts.get(editing);if(!p)return;const c=chanOf(p.list),k=kindOf(p),mine=myAck(p),m=acks.get(p.id)||new Map(),cs=comments.get(p.id)||[];
 const others=[...m.keys()].filter(n=>!staff().includes(n));
 const whoList=[...staff(),...others].map(n=>{const s=m.get(n);const cl=s?(SHIFT.find(x=>x[0]===s)||[0,'ok'])[1]:'';return `<div><span>${esc(n)}</span>${s?`<span class="st ${cl}">${esc(s)}</span>`:'<span class="no">未</span>'}</div>`}).join('');
 const td=taskDone(p);
 const ackUI=k==='task'?`<div class="seg"><button id="dTask" class="${td?'on':''}">${td?'✓ 完了('+esc(td)+') 押すと未完了に戻す':'完了にする'}</button></div>`:k==='shift'?`<div class="seg">${SHIFT.map(([s])=>`<button data-reply="${esc(s)}" class="${mine===s?'on':''}">${esc(s)}</button>`).join('')}</div>`
  :`<div class="seg"><button id="dAck" class="${mine?'on':''}">${mine?'✓ '+KINDS[k].done+'済み(押すと取り消し)':KINDS[k].ack}</button></div>`;
 const view=`<div class="grp"><div class="f" style="padding-top:12px;padding-bottom:4px;align-items:flex-start"><strong style="font-size:19px">${p.important?'<span class="imp">!</span>':''}${esc(p.title)}</strong></div>
  <div class="note" style="padding-top:0">${esc(c.name)} ・ ${esc(fmtAt(p.created))} ${esc(p.by||'')}${p.due?` ・ <span class="${isLate(p)?'late':''}" style="${isLate(p)?'color:var(--red)':''}">期限 ${esc(fmtDay(p.due))}</span>`:''}${p.ended?' ・ 掲載終了':''}${k==='task'?' ・ 担当 '+esc(p.assignee||'誰でも'):''}${k==='manual'&&p.cat?' ・ '+esc(p.cat):''}</div>
  ${p.body?`<div class="body2">${linkify(p.body)}</div>`:''}${safeUrl(p.url)?`<div class="f"><a class="lnk" href="${esc(p.url)}" target="_blank" rel="noopener noreferrer">↗ ${esc(p.url)}</a></div>`:''}</div>`;
 const form=`<div class="grp"><div class="f"><input type="text" id="dTitle" value="${esc(p.title)}" placeholder="件名" aria-label="件名"></div><div class="f"><textarea id="dBody" placeholder="本文" aria-label="本文" style="min-height:120px">${esc(p.body)}</textarea></div><div class="f"><input type="text" inputmode="url" id="dUrl" value="${esc(p.url||'')}" placeholder="URL(リンク)" aria-label="URL"></div></div>
  <div class="grp"><div class="f"><label for="dDueOn">期限</label><input type="date" id="dDue" value="${esc(p.due)}" ${p.due?'':'hidden'} aria-label="期限"><input type="checkbox" class="sw" id="dDueOn" ${p.due?'checked':''}></div>
  <div class="f"><label for="dImp">重要</label><input type="checkbox" class="sw" id="dImp" ${p.important?'checked':''}></div>
  ${k==='task'?`<div class="f"><label for="dAsg">担当</label><select id="dAsg"><option value="">誰でも</option>${staff().map(n=>`<option ${p.assignee===n?'selected':''}>${esc(n)}</option>`).join('')}</select></div>`:''}
  ${k==='manual'?`<div class="f"><label for="dCat" style="flex:none">カテゴリ</label><input type="text" id="dCat" list="catList" value="${esc(p.cat||'')}" placeholder="例:開店・閉店" style="text-align:right"><datalist id="catList">${[...new Set(P().filter(x=>x.list===p.list&&x.cat).map(x=>x.cat))].map(x=>`<option value="${esc(x)}">`).join('')}</datalist></div>`:''}
  <div class="f"><label for="dChan">チャンネル</label><select id="dChan">${chans().map(x=>`<option value="${esc(x.id)}" ${x.id===p.list?'selected':''}>${esc(x.name)}</option>`).join('')}</select></div></div>`;
 $('#sheet').innerHTML=`<div class="sh"><button class="blue" id="dEdit">${detailEdit?'表示に戻る':'編集'}</button><strong>${detailEdit?'編集':KINDS[k].name}</strong><button class="blue" data-close>閉じる</button></div>
 ${detailEdit?form:view}
 ${k==='manual'?'':`<div class="grp" id="ackSec"><div class="f"><strong>${k==='shift'?'あなたの返答':k==='task'?'タスク':'あなたの確認'}</strong></div>${ackUI}<div class="f"><span>${k==='shift'?'みんなの返答':k==='task'?'状況':'確認した人'}</span><span class="c" style="color:var(--sub)">${ackSummary(p).replace(/<[^>]+>/g,' ')}</span></div>${k==='task'?'':`<div class="who">${whoList||'<span class="sub">メンバーがいません</span>'}</div>`}</div>`}
 <div class="grp"><div class="f"><strong>質問・コメント</strong></div>${cs.map(x=>`<div class="cm"><b>${esc(x.name)}</b><time>${esc(fmtAt(Date.parse(x.at)||Date.now()))}</time>${x.name===me?` <button data-delc="${esc(x.id)}">削除</button>`:''}<p>${linkify(x.body)}</p></div>`).join('')}
 <div class="cbox"><textarea id="cIn" rows="1" placeholder="コメントを書く" aria-label="コメント"></textarea><button class="btn" id="cSend">送信</button></div></div>
 ${k==='manual'?'':`<button class="wide" id="dEnd">${p.ended?'掲載を再開する':'掲載を終了する(一覧から隠す)'}</button>`}
 <button class="del" id="dDel">削除</button>`;
}
function upd(x){const p=posts.get(editing);if(!p)return;savePost({...p,...x});renderSide();if(!$('#main').contains(document.activeElement))renderMain()}
function normUrl(v){v=v.trim();if(!v)return'';if(!/^https?:\/\//i.test(v))v='https://'+v;return v.replace(/^http:\/\//i,'https://')}
$('#sheet').addEventListener('change',e=>{
 const id=e.target.id,v=e.target.value,c=e.target.checked;
 if(editing){const p=posts.get(editing);if(!p)return;
  if(id==='dTitle'){if(v.trim())upd({title:v.trim()})}
  else if(id==='dBody')upd({body:v});
  else if(id==='dUrl'){const u=normUrl(v);e.target.value=u;upd({url:u})}
  else if(id==='dDueOn'){upd({due:c?(p.due||addD(T(),7)):''});drawDetail()}
  else if(id==='dDue'){if(v)upd({due:v})}
  else if(id==='dImp')upd({important:c});
  else if(id==='dChan')upd({list:v});
  else if(id==='dAsg'){upd({assignee:v});drawDetail()}
  else if(id==='dCat')upd({cat:v.trim()});
 }
 if(listEdit&&id==='cKind')listEdit.kind=v;
});
$('#sheet').addEventListener('click',e=>{
 const t=e.target;
 if(t.closest('[data-close]')){closeOv();return}
 if(editing){const p=posts.get(editing);if(!p)return;
  if(t.id==='dEdit'){detailEdit=!detailEdit;drawDetail();return}
  if(t.closest('#dTask')){toggleTask(p);drawDetail();return}
  if(t.closest('#dAck')){setAck(p,myAck(p)?'':KINDS[kindOf(p)].done);drawDetail();return}
  const rb=t.closest('[data-reply]');if(rb){setAck(p,myAck(p)===rb.dataset.reply?'':rb.dataset.reply);drawDetail();return}
  if(t.id==='cSend'){const v=$('#cIn').value.trim();if(!v)return;const cm={id:uid('m'),post:p.id,name:me,body:v,at:new Date().toISOString()};if(!comments.has(p.id))comments.set(p.id,[]);comments.get(p.id).push(cm);send('rb_comment',{cid:cm.id,pid:p.id,nm:me,b:v});drawDetail();render();return}
  const dc=t.closest('[data-delc]');if(dc){const id=dc.dataset.delc;comments.set(p.id,(comments.get(p.id)||[]).filter(x=>x.id!==id));send('rb_delete_comment',{cid:id});drawDetail();render();return}
  if(t.id==='dEnd'){upd({ended:!p.ended});closeOv();toast(p.ended?'掲載を再開しました':'掲載を終了しました');return}
  if(t.id==='dDel'){if(!delArm){delArm=true;t.textContent='もう一度押すと削除します(確認やコメントも消えます)';return}posts.delete(p.id);send('rb_delete_post',{pid:p.id});closeOv();toast('削除しました');return}
 }
 if(listEdit){
  const sw=t.closest('[data-color]');if(sw){listEdit.color=sw.dataset.color;drawChan();return}
  if(t.id==='cSave')saveChan();
  if(t.id==='cDel'){if(!delArm){delArm=true;t.textContent='もう一度押すと削除します(中の連絡も消えます)';return}
   const id=listEdit.id;P().filter(p=>p.list===id).forEach(p=>{posts.delete(p.id);send('rb_delete_post',{pid:p.id})});board={...board,lists:chans().filter(c=>c.id!==id)};send('rb_save_board',{d:board});closeOv();go('s','todo')}
  if(t.id==='sAdd'){const v=$('#sName').value.trim();if(v&&!staff().includes(v)){board={...board,staff:[...staff(),v]};send('rb_save_board',{d:board})}drawSettings();return}
  const rm=t.closest('[data-rmstaff]');if(rm){const n=rm.dataset.rmstaff;if(rm.dataset.arm!=='1'){rm.dataset.arm='1';rm.textContent='もう一度で外す';return}board={...board,staff:staff().filter(x=>x!==n)};send('rb_save_board',{d:board});drawSettings();return}
  if(t.id==='bSave'){const v=$('#bName').value.trim();if(v){board={...board,name:v};send('rb_save_board',{d:board});toast('名前を変えました');render()}return}
  if(t.id==='lCopy'){const inp=$('#lLink');const ok=()=>toast('リンクをコピーしました');try{navigator.clipboard.writeText(inp.value).then(ok,()=>{inp.select();document.execCommand('copy');ok()})}catch(err){inp.select();document.execCommand('copy');ok()}}
  if(t.id==='bLeave'){if(!delArm){delArm=true;t.textContent='もう一度押すとこの端末から抜けます';return}leave()}
 }
});
$('#sheet').addEventListener('keydown',e=>{
 if(e.key!=='Enter'||e.isComposing)return;
 if(e.target.id==='cName'){e.preventDefault();saveChan()}
 if(e.target.id==='sName'){e.preventDefault();$('#sAdd').click()}
});

// チャンネル
function openChan(id){const c=id?chanOf(id):null;listEdit={type:'chan',id:c?c.id:null,name:c?c.name:'',color:c?c.color:COLORS[5],kind:c?c.kind:'notice',isNew:!c};delArm=false;drawChan();showOv();if(!c)setTimeout(()=>$('#cName')?.focus(),30)}
function drawChan(){const L=listEdit;if($('#cName'))L.name=$('#cName').value;
 $('#sheet').innerHTML=`<div class="sh"><button class="blue" data-close>キャンセル</button><strong>${L.isNew?'新しいチャンネル':'チャンネル'}</strong><button class="blue" id="cSave">完了</button></div>
 <div class="grp"><div class="lic" style="background:${esc(L.color)}">${SVG[L.kind]||SVG.notice}</div><div class="f"><input type="text" id="cName" value="${esc(L.name)}" placeholder="チャンネル名(例:A店、全体)" aria-label="チャンネル名" style="text-align:center;font-size:20px;font-weight:700"></div></div>
 <div class="grp"><div class="f"><label for="cKind">種類</label><select id="cKind">${Object.entries(KINDS).map(([k,v])=>`<option value="${k}" ${L.kind===k?'selected':''}>${v.name}</option>`).join('')}</select></div><div class="note">お知らせ=「理解した」で確認 / シフト募集=「出れる・時間指定あり・出れない」で返答 / 申し送り=「確認した」で確認 / タスク=担当を決めて「完了」 / マニュアル=カテゴリごとに整理(確認なし)</div></div>
 <div class="grp"><div class="sws">${COLORS.map(c=>`<button data-color="${c}" class="${c===L.color?'on':''}" style="--c:${c}" aria-label="色 ${c}"></button>`).join('')}</div></div>
 ${L.isNew?'':'<button class="del" id="cDel">チャンネルを削除</button>'}`;
}
function saveChan(){const L=listEdit;const name=$('#cName').value.trim();if(!name){$('#cName').focus();return}const kind=$('#cKind').value;
 if(L.isNew){const id=uid('c');board={...board,lists:[...chans(),{id,name,color:L.color,kind}]};send('rb_save_board',{d:board});closeOv();go('c',id)}
 else{board={...board,lists:chans().map(c=>c.id===L.id?{...c,name,color:L.color,kind}:c)};send('rb_save_board',{d:board});closeOv();render()}
}

// 設定・メンバー
function openSettings(){listEdit={type:'set'};delArm=false;drawSettings();showOv()}
function drawSettings(){
 const link=location.origin+location.pathname+'#board='+bkey;
 $('#sheet').innerHTML=`<div class="sh"><span></span><strong>設定・メンバー</strong><button class="blue" data-close>閉じる</button></div>
 <div class="grp"><div class="f"><strong>参加リンク</strong></div>${demo?'<div class="note">見本データでは参加リンクは使えません。</div>':`<div class="linkbox"><input id="lLink" readonly value="${esc(link)}" aria-label="参加リンク"><button class="btn" id="lCopy">コピー</button></div><div class="note">このリンクをLINEなどでメンバーに送ってください。開いた人は名前を選ぶだけで使えます(ログイン不要)。リンクを知っている人は誰でも読み書きできるので、メンバー以外には送らないでください。</div>`}</div>
 <div class="grp"><div class="f"><strong>メンバー</strong><span class="c" style="color:var(--sub)">${staff().length}人</span></div><div class="note" style="padding-top:0">確認の「○/○人」はこの人数で数えます。</div>
 ${staff().map(n=>`<div class="f"><span style="flex:1">${esc(n)}${n===me?'(あなた)':''}</span><button class="blue" data-rmstaff="${esc(n)}" style="color:var(--red)">外す</button></div>`).join('')}
 <div class="f"><input type="text" id="sName" placeholder="メンバーを追加" aria-label="メンバー名"><button class="btn" id="sAdd">追加</button></div></div>
 <div class="grp"><div class="f"><input type="text" id="bName" value="${esc(board?board.name:'')}" aria-label="ボード名"><button class="btn" id="bSave">名前を変更</button></div></div>
 <button class="del" id="bLeave">${demo?'見本を終わる':'この端末でボードから抜ける'}</button>`;
}

function showOv(){$('#ov').classList.add('show')}
function closeOv(silent){if(document.activeElement&&$('#sheet').contains(document.activeElement))document.activeElement.blur();$('#ov').classList.remove('show');editing=null;listEdit=null;delArm=false;if(!silent)render()}
$('#ov').addEventListener('click',e=>{if(e.target.id==='ov')closeOv()});
document.addEventListener('keydown',e=>{if(e.key==='Escape'&&$('#ov').classList.contains('show'))closeOv()});
let tt;function toast(m){$('#tmsg').textContent=m;$('#tundo').hidden=true;$('#toast').classList.add('show');clearTimeout(tt);tt=setTimeout(()=>$('#toast').classList.remove('show'),4000)}

// 参加リンク
function handleHash(){
 const m=location.hash.match(/^#board=([0-9a-f-]{36})$/i);if(!m||!UUID.test(m[1]))return;
 const key=m[1].toLowerCase();try{history.replaceState(null,'',location.pathname+location.search)}catch(e){}
 if(key!==bkey){bkey=key;me='';demo=false;board=null;posts=new Map();acks=new Map();comments=new Map();queue=[];ls.set('rb.board',key);ls.del('rb.me');ls.del('rb.queue');ls.del('rb.cache')}
 showStart();rpc('rb_get',{k:key}).then(d=>{if(!d){toast('ボードが見つかりませんでした');leave();return}apply(d);saveCache();if(me)enter();else showStart()}).catch(()=>toast('読み込めませんでした。通信を確認してください'));
}
window.addEventListener('hashchange',handleHash);

if(location.hash.startsWith('#board='))handleHash();
else if(bkey&&me)enter();else{showStart();if(bkey)pull().then(()=>{if(!me)showStart()})}
setInterval(()=>{if(document.visibilityState==='visible'&&bkey&&me&&!document.activeElement?.matches?.('textarea,input:not([readonly])'))pull()},15000);
document.addEventListener('visibilitychange',()=>{if(document.visibilityState==='visible'&&bkey)pull()});
window.addEventListener('online',()=>pull());
if('serviceWorker' in navigator&&location.protocol==='https:')navigator.serviceWorker.register('sw.js').catch(()=>{});
}
