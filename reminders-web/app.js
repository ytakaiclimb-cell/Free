{
const SB='https://ftyyyxvejzhkhgwgomsl.supabase.co/rest/v1/rpc/';
const SBKEY='sb_publishable__k6L9vFabikCVxj_3dHeTA_KErpyCQl'; // 公開用キー(画面に置いてよい種類)
const $=s=>document.querySelector(s);
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const pad=n=>String(n).padStart(2,'0');
const ymd=d=>d.getFullYear()+'-'+pad(d.getMonth()+1)+'-'+pad(d.getDate());
const T=()=>ymd(new Date());
const addD=(s,n)=>{const[y,m,d]=s.split('-').map(Number);return ymd(new Date(y,m-1,d+n))};
const nowHM=()=>{const d=new Date();return pad(d.getHours())+':'+pad(d.getMinutes())};
const newKey=()=>crypto.randomUUID?crypto.randomUUID():'10000000-1000-4000-8000-100000000000'.replace(/[018]/g,c=>(c^crypto.getRandomValues(new Uint8Array(1))[0]&15>>c/4).toString(16));
const uid=()=>'r'+Date.now().toString(36)+Math.random().toString(36).slice(2,8);
const UUID=/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const COLORS=['#ff3b30','#ff9500','#ffcc00','#34c759','#5ac8fa','#007aff','#5856d6','#af52de','#ff2d55','#a2845e','#8e8e93'];
const SVG={
 today:'<svg viewBox="0 0 24 24"><path d="M7 2h2v2h6V2h2v2h3v17H4V4h3zm-1 7v10h12V9z"/><text x="12" y="17.5" font-size="8" font-weight="700" text-anchor="middle" fill="#fff">'+new Date().getDate()+'</text></svg>',
 scheduled:'<svg viewBox="0 0 24 24"><path d="M7 2h2v2h6V2h2v2h3v17H4V4h3zm-1 7v10h12V9zm2 2h3v3H8z"/></svg>',
 all:'<svg viewBox="0 0 24 24"><path d="M3 5h18l-2 6v8H5v-8zm3 6 1 2h10l1-2z"/></svg>',
 flagged:'<svg viewBox="0 0 24 24"><path d="M5 2h2v20H5zm3 1h11l-3 5 3 5H8z"/></svg>',
 completed:'<svg viewBox="0 0 24 24"><path d="m9 16.2-4.2-4.2-1.4 1.4L9 19 21 7l-1.4-1.4z"/></svg>',
 list:'<svg viewBox="0 0 24 24"><circle cx="5" cy="6" r="2"/><circle cx="5" cy="12" r="2"/><circle cx="5" cy="18" r="2"/><path d="M9 5h12v2H9zm0 6h12v2H9zm0 6h12v2H9z"/></svg>',
 people:'<svg viewBox="0 0 24 24"><circle cx="9" cy="8" r="4"/><path d="M1 20c0-4 4-6 8-6s8 2 8 6z"/><circle cx="17" cy="7" r="3"/><path d="M18 13c3 0 5 2 5 5h-4c0-2-.5-3.5-1-5z"/></svg>'
};
const FLAG='<svg class="flag" width="14" height="14" viewBox="0 0 24 24"><path d="M5 2h2v20H5zm3 1h11l-3 5 3 5H8z"/></svg>';
const SMART=[
 {id:'today',name:'今日',color:'#007aff',f:r=>!r.done&&r.date&&r.date<=T()},
 {id:'scheduled',name:'日時設定',color:'#ff3b30',f:r=>!r.done&&!!r.date},
 {id:'all',name:'すべて',color:'#636366',f:r=>!r.done},
 {id:'flagged',name:'フラグ付き',color:'#ff9500',f:r=>!r.done&&r.flag},
 {id:'completed',name:'完了済み',color:'#8e8e93',f:r=>r.done}
];

// 自分のリスト一覧(合言葉key)は端末に、中身はサーバーに保存
const K_MINE='rem2.mine',K_CACHE='rem2.cache',K_Q='rem2.queue';
const ls={get(k,d){try{const v=localStorage.getItem(k);return v?JSON.parse(v):d}catch(e){return d}},set(k,v){try{localStorage.setItem(k,JSON.stringify(v))}catch(e){}}};
let mine=ls.get(K_MINE,[]); // [{key,order,shared}]
let lmap=new Map(),items=new Map(),queue=ls.get(K_Q,[]);
{const c=ls.get(K_CACHE,null);if(c){(c.lists||[]).forEach(l=>lmap.set(l.key,l));(c.items||[]).forEach(i=>items.set(i.id,i))}}
let view={t:'s',id:'today'},q='',showDone={},linger=new Set(),draft=null,undoBuf=null,rendering=false,editing=null,listEdit=null,delArm=false,online=true;

const saveMine=()=>ls.set(K_MINE,mine);
const saveCache=()=>ls.set(K_CACHE,{lists:[...lmap.values()],items:[...items.values()]});
async function rpc(fn,args){
 const r=await fetch(SB+fn,{method:'POST',headers:{'apikey':SBKEY,'Content-Type':'application/json'},body:JSON.stringify(args)});
 if(!r.ok)throw new Error(fn+' '+r.status);
 const t=await r.text();return t?JSON.parse(t):null;
}
let flushing=false;
async function flush(){
 if(flushing)return;flushing=true;
 try{while(queue.length){const op=queue[0];await rpc(op.fn,op.args);queue.shift();ls.set(K_Q,queue)}setOnline(true)}
 catch(e){setOnline(false)}
 flushing=false;
}
function send(fn,args){queue.push({fn,args});ls.set(K_Q,queue);flush()}
function setOnline(v){if(online!==v){online=v;status(v?'同期済み':'オフラインです。つながったら自動で保存します')}else if(v)status('同期済み')}
async function pull(){
 if(queue.length){await flush();if(queue.length)return}
 const keys=mine.map(m=>m.key);if(!keys.length){render();return}
 try{
  const d=await rpc('rem_get',{keys});
  if(queue.length)return;
  const found=new Set((d.lists||[]).map(l=>l.key));
  // サーバーで消されたリストは自分の一覧からも外す(作りかけの空リストは残す)
  const before=mine.length;mine=mine.filter(m=>found.has(m.key)||m.local);if(mine.length!==before)saveMine();
  lmap=new Map((d.lists||[]).map(l=>[l.key,l]));
  mine.filter(m=>m.local&&!found.has(m.key)).forEach(m=>{const o=ls.get('rem2.l.'+m.key,null);if(o)lmap.set(m.key,o)});
  items=new Map((d.items||[]).filter(i=>i&&i.id).map(i=>[i.id,i]));
  saveCache();setOnline(true);render();checkDue();
 }catch(e){setOnline(false)}
}
function saveList(l){lmap.set(l.key,l);saveCache();send('rem_save_list',{k:l.key,n:l.name,c:l.color});const m=mine.find(x=>x.key===l.key);if(m&&m.local){delete m.local;saveMine()}}
function put(x){items.set(x.id,x);saveCache();send('rem_save_item',{k:x.list,item:x})}
function drop(x){items.delete(x.id);saveCache();send('rem_delete_item',{k:x.list,iid:x.id})}
function status(s){$('#status').textContent=s}

const R=()=>[...items.values()].filter(r=>lmap.has(r.list)&&mine.some(m=>m.key===r.list));
function lists(){
 const l=mine.map(m=>lmap.get(m.key)?{...lmap.get(m.key),order:m.order,shared:!!m.shared,id:m.key}:null).filter(Boolean).sort((a,b)=>a.order-b.order);
 return l.length?l:[{key:'default',id:'default',name:'リマインダー',color:'#007aff',order:0,virtual:true}];
}
const listOf=id=>lists().find(l=>l.id===id)||lists()[0];
const maxOrder=()=>Math.max(0,...mine.map(m=>m.order||0));
function ensureList(id){
 const l=listOf(id);if(!l.virtual)return l.key;
 const key=newKey();mine.push({key,order:1});saveMine();saveList({key,name:l.name,color:l.color});
 if(view.t==='l'&&view.id==='default')view={t:'l',id:key};
 return key;
}
const byOrder=(a,b)=>(a.done-b.done)||(a.created-b.created);
const byDate=(a,b)=>((a.date||'9')+(a.time||'99')).localeCompare((b.date||'9')+(b.time||'99'))||a.created-b.created;
const isLate=r=>!r.done&&r.date&&(r.date<T()||(r.date===T()&&r.time&&r.time<nowHM()));
const safeUrl=u=>/^https:\/\/[^\s"'<>]+$/i.test(u||'')?u:'';
function fmtDate(r){
 if(!r.date)return'';const t=T();const[y,m,d]=r.date.split('-').map(Number);
 let s=r.date===t?'今日':r.date===addD(t,1)?'明日':r.date===addD(t,-1)?'昨日':(y!==new Date().getFullYear()?y+'/':'')+m+'/'+d;
 return s+(r.time?' '+r.time:'');
}
function dayHead(s){const[y,m,d]=s.split('-').map(Number);return m+'月'+d+'日('+'日月火水木金土'[new Date(y,m-1,d).getDay()]+')'}

// 描画
function renderSide(){
 const rs=R();
 $('#tiles').innerHTML=SMART.map(s=>`<button class="tile${view.t==='s'&&view.id===s.id&&!q?' on':''}" data-smart="${s.id}"><span class="ic" style="background:${s.color}">${SVG[s.id]}</span><span class="n">${rs.filter(s.f).length}</span><span class="l">${s.name}</span></button>`).join('');
 $('#lists').innerHTML=lists().map(l=>`<button class="lrow${view.t==='l'&&view.id===l.id&&!q?' on':''}" data-list="${esc(l.id)}"><span class="ic" style="background:${esc(l.color)}">${SVG.list}</span><span class="lname"><span>${esc(l.name)}</span>${l.shared?`<span class="shb">${SVG.people}</span>`:''}<span class="c">${rs.filter(r=>r.list===l.id&&!r.done).length}</span><span class="c">›</span></span></button>`).join('');
 const canN='Notification' in window,perm=canN?Notification.permission:'none';
 $('#ntf').innerHTML=`<p>時刻の通知は、リマインダーの詳細から「カレンダーに追加」すると、カレンダーアプリが知らせてくれます。</p>${canN&&perm==='default'?'<button class="blue" id="nperm">アプリを開いている間の通知を許可</button>':''}<button class="blue" id="devLink">別の端末でも同じリストを使う</button>`;
}
function rowHTML(r,showList){
 const l=listOf(r.list),meta=[];const u=safeUrl(r.url);
 if(r.date)meta.push(`<span class="${isLate(r)?'late':''}">${esc(fmtDate(r))}</span>`);
 if(showList)meta.push(`<span>${esc(l.name)}</span>`);
 return `<li class="row${r.done?' done':''}" data-id="${esc(r.id)}" style="--c:${esc(l.color)}"><button class="chk" aria-label="${r.done?'未完了に戻す':'完了にする'}"></button><div class="body"><div class="txt"><div class="pti">${r.pri?`<span class="pri">${'!'.repeat(r.pri)}</span>`:''}<input class="ti" value="${esc(r.title)}" aria-label="タイトル"></div>${r.notes?`<div class="nt">${esc(r.notes)}</div>`:''}${u?`<a class="lnk" href="${esc(u)}" target="_blank" rel="noopener noreferrer">↗ ${esc(u.replace(/^https:\/\//i,'').replace(/\/$/,''))}</a>`:''}${meta.length?`<div class="meta">${meta.join('')}</div>`:''}</div>${r.flag?FLAG:''}<button class="info" aria-label="詳細">i</button></div></li>`;
}
function newHTML(key,color){
 if(draft&&draft.key===key)return `<li class="row" style="--c:${esc(color)}"><span class="chk"></span><div class="body"><div class="txt"><input class="ti" id="draft" placeholder="新規リマインダー" aria-label="新規リマインダー"></div></div></li>`;
 return '';
}
function addBtn(key,ctx,color){return `<button class="new" data-new="${esc(key)}" data-ctx="${esc(JSON.stringify(ctx))}" style="--c:${esc(color)}"><b>+</b>新規リマインダー</button>`}
const vis=(r,key)=>!r.done||showDone[key]||linger.has(r.id);

function renderMain(){
 const rs=R();let title,color,count,secs=[],key,doneToggle=true,isList=false,sub='';
 if(q){
  const k=q.toLowerCase();title='「'+q+'」の検索結果';color='var(--ink)';key='search';doneToggle=false;
  const hit=rs.filter(r=>(r.title+' '+(r.notes||'')+' '+(r.url||'')).toLowerCase().includes(k));count=hit.length;
  lists().forEach(l=>{const it=hit.filter(r=>r.list===l.id).sort(byOrder);if(it.length)secs.push({head:l.name,hc:l.color,items:it})});
 }else if(view.t==='l'){
  const l=listOf(view.id);title=l.name;color=l.color;key=l.id;isList=true;if(l.shared)sub='共有リスト';
  const all=rs.filter(r=>r.list===l.id);count=all.filter(r=>!r.done).length;
  secs.push({items:all.filter(r=>vis(r,key)).sort(byOrder),add:{key,ctx:{list:l.id},color:l.color}});
 }else{
  const s=SMART.find(x=>x.id===view.id);title=s.name;color=s.color;key=s.id;
  const base=rs.filter(s.f);count=base.length;const dl=lists()[0].id,dc=listOf(dl).color;
  if(s.id==='today'){
   secs.push({items:rs.filter(r=>r.date&&r.date<=T()&&vis(r,key)).sort(byDate),showList:true,add:{key,ctx:{list:dl,date:T()},color:dc}});
  }else if(s.id==='scheduled'){
   const it=rs.filter(r=>r.date&&vis(r,key)).sort(byDate),t=T(),tm=addD(t,1);
   const late=it.filter(r=>r.date<t);if(late.length)secs.push({head:'期限切れ',hc:'var(--red)',items:late,showList:true});
   secs.push({head:'今日',items:it.filter(r=>r.date===t),showList:true,add:{key:key+'t',ctx:{list:dl,date:t},color:dc}});
   secs.push({head:'明日',items:it.filter(r=>r.date===tm),showList:true,add:{key:key+'m',ctx:{list:dl,date:tm},color:dc}});
   [...new Set(it.filter(r=>r.date>tm).map(r=>r.date))].forEach(d=>secs.push({head:dayHead(d),items:it.filter(r=>r.date===d),showList:true}));
  }else if(s.id==='all'){
   lists().forEach(l=>secs.push({head:l.name,hc:l.color,items:rs.filter(r=>r.list===l.id&&vis(r,key)).sort(byOrder),add:{key:'all'+l.id,ctx:{list:l.id},color:l.color}}));
  }else if(s.id==='flagged'){
   secs.push({items:rs.filter(r=>r.flag&&vis(r,key)).sort(byOrder),showList:true,add:{key,ctx:{list:dl,flag:true},color:dc}});
  }else{
   doneToggle=false;secs.push({items:base.concat(rs.filter(r=>linger.has(r.id)&&!r.done)).sort((a,b)=>(b.doneAt||0)-(a.doneAt||0)),showList:true});
  }
 }
 $('#main').innerHTML=`<div class="mh"><button class="back" id="back">‹ リスト</button><span class="sp"></span>${doneToggle?`<button class="tool" id="tgl">${showDone[key]?'完了済みを非表示':'完了済みを表示'}</button>`:''}${isList?`<button class="tool" id="editList">共有・編集</button>`:''}</div>
 <div class="ttl"><div><h1 style="color:${esc(color)}">${esc(title)}</h1>${sub?`<p class="sub">${esc(sub)}</p>`:''}</div><span class="big">${count}</span></div>
 ${secs.map(s=>`${s.head?`<div class="sec${secs.length>1&&!s.hc?' sm':''}" style="${s.hc?'color:'+esc(s.hc):''}">${esc(s.head)}</div>`:''}<ul>${s.items.map(r=>rowHTML(r,s.showList)).join('')}${s.add?newHTML(s.add.key,s.add.color):''}</ul>${s.add?addBtn(s.add.key,s.add.ctx,s.add.color):''}`).join('')}
 ${!secs.some(s=>s.items.length)&&!draft?`<p class="empty">${q?'見つかりませんでした':view.id==='completed'&&view.t==='s'?'完了済みのリマインダーはありません':'リマインダーはありません'}</p>`:''}`;
}
function render(){
 if(editing||listEdit){renderSide();if(!$('#main').contains(document.activeElement))renderMain();return}
 rendering=true;const ae=document.activeElement;const keepDraft=ae&&ae.id==='draft';
 const editingRow=ae&&ae.classList&&ae.classList.contains('ti')&&ae.id!=='draft';
 renderSide();if(!editingRow)renderMain();
 const d=$('#draft');if(d&&(keepDraft||draft?.focus)){d.focus();draft.focus=false}
 rendering=false;
}

// カレンダーに追加
const fmtICS=(d,t)=>d.replace(/-/g,'')+(t?'T'+t.replace(':','')+'00':'');
function calRange(r){
 if(r.time){const[y,m,d]=r.date.split('-').map(Number),[h,mi]=r.time.split(':').map(Number);const e=new Date(y,m-1,d,h,mi+15);return[fmtICS(r.date,r.time),fmtICS(ymd(e),pad(e.getHours())+':'+pad(e.getMinutes()))]}
 return[fmtICS(r.date),fmtICS(addD(r.date,1))];
}
function gcalUrl(r){const[s,e]=calRange(r);const p=new URLSearchParams({action:'TEMPLATE',text:'リマインダー: '+r.title,dates:s+'/'+e,details:[r.notes,safeUrl(r.url)].filter(Boolean).join('\n')});return 'https://calendar.google.com/calendar/render?'+p}
function icsFile(r){
 const[s,e]=calRange(r);const x=v=>String(v||'').replace(/[\\;,]/g,m=>'\\'+m).replace(/\n/g,'\\n');
 const dt=r.time?`DTSTART:${s}\r\nDTEND:${e}`:`DTSTART;VALUE=DATE:${s}\r\nDTEND;VALUE=DATE:${e}`;
 const alarm=r.time?'TRIGGER:PT0M':'TRIGGER:PT9H';
 const txt=`BEGIN:VCALENDAR\r\nVERSION:2.0\r\nPRODID:-//reminders//JA\r\nBEGIN:VEVENT\r\nUID:${r.id}@reminders\r\nDTSTAMP:${new Date().toISOString().replace(/[-:]/g,'').slice(0,15)}Z\r\n${dt}\r\nSUMMARY:${x('リマインダー: '+r.title)}\r\nDESCRIPTION:${x([r.notes,safeUrl(r.url)].filter(Boolean).join('\n'))}\r\nTRANSP:TRANSPARENT\r\nBEGIN:VALARM\r\nACTION:DISPLAY\r\nDESCRIPTION:${x(r.title)}\r\n${alarm}\r\nEND:VALARM\r\nEND:VEVENT\r\nEND:VCALENDAR\r\n`;
 const a=document.createElement('a');a.href=URL.createObjectURL(new Blob([txt],{type:'text/calendar'}));a.download='reminder.ics';document.body.appendChild(a);a.click();setTimeout(()=>{URL.revokeObjectURL(a.href);a.remove()},1000);
}

// 操作
function go(t,id){view={t,id};q='';$('#q').value='';draft=null;$('#app').dataset.pane='list';render();$('#main').scrollTop=0}
$('#tiles').addEventListener('click',e=>{const b=e.target.closest('[data-smart]');if(b)go('s',b.dataset.smart)});
$('#lists').addEventListener('click',e=>{const b=e.target.closest('[data-list]');if(b)go('l',b.dataset.list)});
$('#q').addEventListener('input',e=>{q=e.target.value.trim();if(q)$('#app').dataset.pane='list';render()});
$('#addList').addEventListener('click',()=>openList(null));
$('#ntf').addEventListener('click',e=>{
 if(e.target.id==='nperm'){try{Notification.requestPermission().then(()=>renderSide())}catch(err){toast('この端末では通知を許可できません')}}
 if(e.target.id==='devLink')openDevice();
});

function saveR(prev,n){if(prev&&prev.list!==n.list)drop(prev);put(n)}
function toggleDone(r){saveR(r,{...r,done:!r.done,doneAt:r.done?null:Date.now()});linger.add(r.id);render();setTimeout(()=>{linger.delete(r.id);render()},1400)}
function createFrom(ctx,title){const list=ensureList(ctx.list);put({id:uid(),title,notes:'',url:'',date:ctx.date||'',time:'',flag:!!ctx.flag,pri:0,list,done:false,doneAt:null,created:Date.now()})}
function removeR(r){drop(r);undoBuf=r;toast('「'+(r.title||'リマインダー')+'」を削除しました',true);render()}

$('#main').addEventListener('click',e=>{
 const t=e.target;
 if(t.closest('#back')){$('#app').dataset.pane='home';draft=null;render();return}
 if(t.closest('#tgl')){showDone[view.id]=!showDone[view.id];render();return}
 if(t.closest('#editList')){openList(view.id);return}
 const nb=t.closest('[data-new]');if(nb){draft={key:nb.dataset.new,ctx:JSON.parse(nb.dataset.ctx),focus:true};render();return}
 const row=t.closest('.row[data-id]');if(!row)return;const r=items.get(row.dataset.id);if(!r)return;
 if(t.closest('.chk'))toggleDone(r);else if(t.closest('.info'))openDetail(r.id);
});
$('#main').addEventListener('keydown',e=>{
 if(e.key!=='Enter'||e.isComposing)return;
 if(e.target.id==='draft'){const v=e.target.value.trim();if(v){createFrom(draft.ctx,v);draft.focus=true;render()}else{draft=null;render()}e.preventDefault()}
 else if(e.target.classList.contains('ti'))e.target.blur();
});
$('#main').addEventListener('focusout',e=>{
 if(rendering)return;const el=e.target;
 if(el.id==='draft'){const v=el.value.trim();const ctx=draft?.ctx;draft=null;if(v&&ctx)createFrom(ctx,v);setTimeout(render,0);return}
 if(el.classList.contains('ti')){const row=el.closest('.row');const r=row&&items.get(row.dataset.id);if(!r)return;const v=el.value.trim();
  if(!v)removeR(r);else if(v!==r.title)saveR(r,{...r,title:v});setTimeout(render,0)}
});

// 詳細
function openDetail(id){editing=id;const r=items.get(id);if(!r)return;
 $('#sheet').innerHTML=`<div class="sh"><span></span><strong>詳細</strong><button class="blue" data-close>完了</button></div>
 <div class="grp"><div class="f"><input type="text" id="dTitle" value="${esc(r.title)}" placeholder="タイトル" aria-label="タイトル"></div><div class="f"><textarea id="dNotes" placeholder="メモ" aria-label="メモ">${esc(r.notes)}</textarea></div><div class="f"><input type="text" inputmode="url" id="dUrl" value="${esc(r.url||'')}" placeholder="URL(リンク)" aria-label="URL"></div></div>
 <div class="grp"><div class="f"><label for="dDateOn">日付</label><input type="date" id="dDate" value="${esc(r.date)}" ${r.date?'':'hidden'} aria-label="日付"><input type="checkbox" class="sw" id="dDateOn" ${r.date?'checked':''}></div>
 <div class="f"><label for="dTimeOn">時刻</label><input type="time" id="dTime" value="${esc(r.time)}" ${r.time?'':'hidden'} aria-label="時刻"><input type="checkbox" class="sw" id="dTimeOn" ${r.time?'checked':''}></div>
 ${r.date?`<div class="calb"><a href="${esc(gcalUrl(r))}" target="_blank" rel="noopener">Googleカレンダーに追加</a><button id="dIcs">iPhone・他のカレンダーに追加</button></div><div class="note">追加すると、${r.time?'指定の時刻に':'当日の朝9時に'}カレンダーアプリから通知が届きます。あとで日時を変えたときは、もう一度追加してください。</div>`:''}</div>
 <div class="grp"><div class="f"><label for="dFlag">フラグ</label><input type="checkbox" class="sw" id="dFlag" ${r.flag?'checked':''}></div></div>
 <div class="grp"><div class="f"><label for="dPri">優先順位</label><select id="dPri">${['なし','低 (!)','中 (!!)','高 (!!!)'].map((p,i)=>`<option value="${i}" ${r.pri===i?'selected':''}>${p}</option>`).join('')}</select></div>
 <div class="f"><label for="dList">リスト</label><select id="dList">${lists().map(l=>`<option value="${esc(l.id)}" ${l.id===r.list?'selected':''}>${esc(l.name)}${l.shared?'(共有)':''}</option>`).join('')}</select></div></div>
 <button class="del" id="dDel">リマインダーを削除</button>`;
 showOv();
}
function upd(p){const r=items.get(editing);if(!r)return;const n={...r,...p};if(p.list)n.list=ensureList(p.list);saveR(r,n);render()}
function normUrl(v){v=v.trim();if(!v)return'';if(!/^https?:\/\//i.test(v))v='https://'+v;return v.replace(/^http:\/\//i,'https://')}
$('#sheet').addEventListener('change',e=>{
 const id=e.target.id,v=e.target.value,c=e.target.checked;
 if(!editing)return;const r=items.get(editing);if(!r)return;
 if(id==='dTitle'){if(v.trim())upd({title:v.trim()})}
 else if(id==='dNotes')upd({notes:v});
 else if(id==='dUrl'){const u=normUrl(v);e.target.value=u;upd({url:u})}
 else if(id==='dDateOn'){upd(c?{date:r.date||T()}:{date:'',time:''});openDetail(editing)}
 else if(id==='dDate'){if(v){upd({date:v});openDetail(editing)}}
 else if(id==='dTimeOn'){upd(c?{time:r.time||'09:00',date:r.date||T()}:{time:''});openDetail(editing)}
 else if(id==='dTime'){if(v){upd({time:v});openDetail(editing)}}
 else if(id==='dFlag')upd({flag:c});
 else if(id==='dPri')upd({pri:+v});
 else if(id==='dList')upd({list:v});
});

// リスト編集・共有
const BASE=()=>location.origin+location.pathname;
function openList(id){const l=id?listOf(id):null;listEdit={id:l?l.id:null,name:l?l.name:'',color:l?l.color:COLORS[5],isNew:!l,dev:false};delArm=false;drawList();showOv();if(!l)setTimeout(()=>$('#lName')?.focus(),30)}
function linkBox(link,note){return `<div class="linkbox"><input id="lLink" readonly value="${esc(link)}" aria-label="リンク"><button class="btn" id="lCopy">コピー</button></div><div class="note">${note}</div>`}
function drawList(){const L=listEdit;if($('#lName'))L.name=$('#lName').value;const l=L.id?listOf(L.id):null;
 $('#sheet').innerHTML=`<div class="sh"><button class="blue" data-close>キャンセル</button><strong>${L.isNew?'新規リスト':'リスト情報'}</strong><button class="blue" id="lSave">完了</button></div>
 <div class="grp"><div class="lic" style="background:${esc(L.color)}">${SVG.list}</div><div class="f"><input type="text" id="lName" value="${esc(L.name)}" placeholder="リスト名" aria-label="リスト名" style="text-align:center;font-size:20px;font-weight:700"></div></div>
 <div class="grp"><div class="sws">${COLORS.map(c=>`<button data-color="${c}" class="${c===L.color?'on':''}" style="--c:${c}" aria-label="色 ${c}"></button>`).join('')}</div></div>
 ${L.isNew||l.virtual?'':l.shared?`<div class="grp"><div class="f"><strong>共有リンク</strong></div>${linkBox(BASE()+'#join='+l.key,'このリンクを送ると、開いた人がこのリストに参加できます。ログインやClaudeは不要です。リンクを知っている人は誰でも見たり編集したりできるので、送る相手に気をつけてください。')}</div>
  <button class="wide" id="lLeave">自分の一覧から外す(ほかの人には残ります)</button><button class="del" id="lDel">リストを削除(全員から消えます)</button>`
 :`<button class="wide" id="lShare">${SVG.people.replace('<svg','<svg width="18" height="18" style="fill:currentColor;vertical-align:-3px"')} 他の人と共有する</button><div class="note">共有リンクを作ります。リンクを開いた人と、一緒に追加・完了・編集ができます。</div><button class="del" id="lDel">リストを削除</button>`}`;
}
function openDevice(){listEdit={dev:true};const keys=mine.map(m=>m.key).join(',');
 $('#sheet').innerHTML=`<div class="sh"><span></span><strong>別の端末で使う</strong><button class="blue" data-close>閉じる</button></div>
 <div class="grp">${keys?linkBox(BASE()+'#keys='+keys,'このリンクを、自分のスマホやPCで開いてください。今あるリストがすべてその端末にも表示され、同じ内容で同期されます。リストの合言葉が入っているので、他の人には送らないでください。'):'<div class="note">まだリストがありません。リマインダーを1件追加してから開いてください。</div>'}</div>`;
 showOv();
}
function saveListSheet(){const L=listEdit;const name=$('#lName').value.trim();if(!name){$('#lName').focus();return}
 if(L.isNew){const key=newKey();mine.push({key,order:maxOrder()+1});saveMine();saveList({key,name,color:L.color});closeOv();go('l',key)}
 else{const l=listOf(L.id);if(l.virtual){const key=ensureList('default');saveList({key,name,color:L.color});closeOv();go('l',key)}else{saveList({key:l.key,name,color:L.color});closeOv();render()}}
}
$('#sheet').addEventListener('click',e=>{
 const t=e.target;
 if(t.closest('[data-close]')){closeOv();return}
 if(t.id==='dDel'){const r=items.get(editing);closeOv();if(r)removeR(r);return}
 if(t.id==='dIcs'){const r=items.get(editing);if(r)icsFile(r);return}
 const sw=t.closest('[data-color]');if(sw){listEdit.color=sw.dataset.color;drawList();return}
 if(t.id==='lSave')saveListSheet();
 if(t.closest('#lShare')){const m=mine.find(x=>x.key===listEdit.id);if(m){m.shared=true;saveMine();const name=$('#lName').value.trim();if(name)saveList({key:m.key,name,color:listEdit.color})}drawList();render()}
 if(t.id==='lCopy'){const inp=$('#lLink');const done=()=>toast('リンクをコピーしました');try{navigator.clipboard.writeText(inp.value).then(done,()=>{inp.select();document.execCommand('copy');done()})}catch(err){inp.select();document.execCommand('copy');done()}}
 if(t.id==='lLeave'){const id=listEdit.id;mine=mine.filter(m=>m.key!==id);saveMine();closeOv();go('s','all');toast('一覧から外しました')}
 if(t.id==='lDel'){
  if(!delArm){delArm=true;t.textContent='もう一度押すと削除します(中のリマインダーも消えます)';return}
  const id=listEdit.id;send('rem_delete_list',{k:id});[...items.values()].filter(r=>r.list===id).forEach(r=>items.delete(r.id));lmap.delete(id);mine=mine.filter(m=>m.key!==id);saveMine();saveCache();closeOv();go('s','all');
 }
});
$('#sheet').addEventListener('keydown',e=>{if(e.key==='Enter'&&!e.isComposing&&e.target.id==='lName'){e.preventDefault();saveListSheet()}});

function showOv(){$('#ov').classList.add('show')}
function closeOv(){if(document.activeElement&&$('#sheet').contains(document.activeElement))document.activeElement.blur();$('#ov').classList.remove('show');editing=null;listEdit=null;render()}
$('#ov').addEventListener('click',e=>{if(e.target.id==='ov')closeOv()});
document.addEventListener('keydown',e=>{if(e.key==='Escape'&&$('#ov').classList.contains('show'))closeOv()});

let tt;function toast(m,undo){$('#tmsg').textContent=m;$('#tundo').hidden=!undo;$('#toast').classList.add('show');clearTimeout(tt);tt=setTimeout(()=>{$('#toast').classList.remove('show');undoBuf=null},5000)}
$('#tundo').addEventListener('click',()=>{if(undoBuf){const r=undoBuf;undoBuf=null;if(lmap.has(r.list))put(r);render()}$('#toast').classList.remove('show')});

// アプリを開いている間の時刻通知
let fired=new Set(ls.get('rem2.fired',[]).slice(-200)),alertId=null;
function checkDue(){
 const now=Date.now();
 for(const r of R()){
  if(r.done||!r.date||!r.time)continue;
  const[y,m,d]=r.date.split('-').map(Number),[h,mi]=r.time.split(':').map(Number);
  const due=new Date(y,m-1,d,h,mi).getTime(),k=r.id+r.date+r.time;
  if(due<=now&&now-due<10*60000&&!fired.has(k)){
   fired.add(k);ls.set('rem2.fired',[...fired]);
   alertId=r.id;$('#atxt').textContent=r.title;$('#alert').classList.add('show');
   try{if('Notification' in window&&Notification.permission==='granted')new Notification('リマインダー',{body:r.title,icon:'icon-192.png'})}catch(e){}
  }
 }
}
$('#adone').addEventListener('click',()=>{const r=alertId&&items.get(alertId);if(r&&!r.done)toggleDone(r);$('#alert').classList.remove('show')});
$('#aclose').addEventListener('click',()=>$('#alert').classList.remove('show'));

// リンクから参加・端末の引き継ぎ
function handleHash(){
 const h=location.hash;let added=[];
 const j=h.match(/^#join=([0-9a-f-]{36})$/i),k=h.match(/^#keys=([0-9a-f,-]+)$/i);
 const keys=j?[j[1]]:k?k[1].split(',').filter(x=>UUID.test(x)).slice(0,50):[];
 keys.forEach(key=>{key=key.toLowerCase();if(!mine.some(m=>m.key===key)){mine.push({key,order:maxOrder()+1,shared:!!j});added.push(key)}else if(j){mine.find(m=>m.key===key).shared=true}});
 if(keys.length){saveMine();try{history.replaceState(null,'',location.pathname+location.search)}catch(e){}
  pull().then(()=>{if(j){const l=lmap.get(keys[0].toLowerCase());if(l){go('l',l.key);toast('共有リスト「'+l.name+'」に参加しました')}else toast('共有リストが見つかりませんでした。削除された可能性があります')}else toast(added.length+'件のリストを追加しました')});
 }
}
window.addEventListener('hashchange',handleHash);

loadDone:{
 render();checkDue();
 if(matchMedia('(min-width:760px)').matches)$('#app').dataset.pane='list';
 handleHash();pull();
 setInterval(()=>{if(document.visibilityState==='visible')pull();checkDue()},15000);
 document.addEventListener('visibilitychange',()=>{if(document.visibilityState==='visible')pull()});
 window.addEventListener('online',()=>pull());
 if('serviceWorker' in navigator&&location.protocol==='https:')navigator.serviceWorker.register('sw.js').catch(()=>{});
}
}
