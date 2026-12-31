/* ---------- find.html: teachers look up a timetable and print it ---------- */
(function(){
const CFG=window.APP_CONFIG||{},TERM=CFG.termId||'2569-2';
const SET=typeof SIGNED_SETS!=='undefined'?SIGNED_SETS[TERM]:null;
const BASE=SET?'signed/'+SET.term+'/':'';
const TIMES=['08.50–09.40','09.40–10.30','10.30–11.20','11.20–12.10','12.10–13.00','13.00–13.50','13.50–14.40','14.40–15.30'],NP=8;
const $=s=>document.querySelector(s);
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const isNative=c=>/^(ENG|Ind)/i.test(c||'');
function kind(L){if(L.type==='act')return/^ค้นคว้า/.test(L.act)?'k-is':'k-act';const c=L.code||'';
  if(isNative(c))return'k-nat';const m=c.match(/^\D\d\d(\d)/);
  if(c[0]==='อ')return m&&m[1]==='2'?'k-en2':'k-en1';return({'จ':'k-zh','ญ':'k-ja','ส':'k-so','ท':'k-th','ค':'k-ma','ว':'k-sc','พ':'k-pe','ศ':'k-ar','ง':'k-ca','ก':'k-gu'})[c[0]]||'k-act';}
const DEPT_COL={'ภาษาไทย':'#c0603f','คณิตศาสตร์':'#4166a8','วิทยาศาสตร์':'#2f8a6b','คอมพิวเตอร์':'#7a6a2a','สังคมศึกษาฯ':'#5a8a45','สุขศึกษาและพลศึกษา':'#c27a1f','ศิลปะ':'#a2457f','การงานอาชีพ':'#8a6f3a','ภาษาต่างประเทศ':'#b04a5a','แนะแนว':'#6b7a4f'};
const DEPT_ORDER=Object.keys(DEPT_COL);
const store={get(k){try{return JSON.parse(localStorage.getItem('find-'+k));}catch(e){return null;}},set(k,v){try{localStorage.setItem('find-'+k,JSON.stringify(v));}catch(e){}}};
const S={type:'teacher',q:'',g:'',sel:null,tab:'live',opt:Object.assign({sig:true,col:false},store.get('opt')||{})};
let M=null,items={teacher:[],class:[],room:[]};
const [yy,tt]=TERM.split('-');$('#heroTerm').textContent=`ภาคเรียนที่ ${tt}/${yy}`;

/* --- data: saved timetable (timetables) → whole-school import (sub_timetable) --- */
function uid(){return Math.random().toString(36).slice(2,10);}
function fromSchool(list){const teachers=[],raw=[];
  list.forEach(t=>{if(!t||!t.id)return;const u='t'+t.id,on='';teachers.push({uid:u,code:String(t.id),name:on||t.name||String(t.id),dept:t.dept||''});
    (t.e||[]).forEach(x=>{const d=+x[0]-1,p=+x[1]-1,code=String(x[2]||'');if(!(d>=0&&d<5&&p>=0&&p<NP)||!code)return;
      if(code[0]==='~')raw.push({type:'act',act:code.slice(1).trim(),d,p,tids:[u]});
      else raw.push({type:'subj',code,cls:String(x[3]||''),room:String(x[4]||''),d,p,tids:[u]});});});
  const lessons=[],map={};
  raw.forEach(L=>{const k=L.type==='act'?`a|${L.d}|${L.p}|${L.act}`:`s|${L.d}|${L.p}|${L.cls}|${L.room}`;const X=map[k];
    if(X&&(L.type==='act'||X.code===L.code||isNative(X.code)||isNative(L.code))){L.tids.forEach(x=>{if(!X.tids.includes(x))X.tids.push(x);});if(isNative(X.code)&&!isNative(L.code))X.code=L.code;}
    else{const N={id:uid(),...L};if(!X)map[k]=N;lessons.push(N);}});
  return{teachers,lessons};}
function finish(db){db.classes=db.classes||[];db.rooms=db.rooms||[];db.subjects=db.subjects||[];
  const cls=new Set(db.classes.map(c=>c.id)),rooms=new Set(db.rooms.map(r=>r.id)),freq={};
  db.lessons.forEach(L=>{if(L.type!=='subj')return;if(L.room&&!rooms.has(L.room)){rooms.add(L.room);db.rooms.push({id:L.room,note:''});}
    if(L.cls){const f=(freq[L.cls]??={});f[L.room]=(f[L.room]||0)+1;}});
  Object.keys(freq).forEach(c=>{if(cls.has(c))return;const f=freq[c];db.classes.push({id:c,room:Object.keys(f).sort((a,b)=>f[b]-f[a])[0]||''});});
  if(SET)db.rooms.forEach(r=>{if(!r.note&&SET.room[r.id])r.note=SET.room[r.id].label;});
  return db;}
async function load(){if(!window.supabase||!CFG.supabaseUrl)throw new Error('no db');
  const sb=window.supabase.createClient(CFG.supabaseUrl,CFG.supabaseAnonKey);
  let db=null;
  const a=await sb.from('timetables').select('data').eq('id',TERM).maybeSingle();
  if(!a.error&&a.data&&a.data.data&&Array.isArray(a.data.data.lessons)&&a.data.data.lessons.length)db=a.data.data;
  if(!db){const b=await sb.from('sub_timetable').select('data').eq('is_current',true).order('updated_at',{ascending:false}).limit(1).maybeSingle();
    if(b.error||!b.data||!Array.isArray(b.data.data))throw new Error('no data');db=fromSchool(b.data.data);}
  db=finish(db);
  if(!db.teachers.some(t=>t.admin))db.lessons.forEach(L=>{if(L.type==='act'&&/ประชุม\s*(ผู้)?บริหาร/.test(L.act))L.tids.forEach(u=>{const t=db.teachers.find(x=>x.uid===u);if(t)t.admin=true;});});
  {const st=db.settings||{},nm=st.appName||'ระบบจัดตารางสอน ตารางเรียน และตารางการใช้ห้อง',sc=st.school||'โรงเรียนวรราชาทินัดดามาตุวิทยา',dep=[st.division||'กลุ่มบริหารวิชาการ',st.work||'งานจัดตารางสอน'].join(' · ');const p=document.querySelector('.top p');if(p)p.textContent=`${sc} · ${dep}`;document.title=`ค้นหาตาราง · ${nm}`;}
  const advMap={};if(typeof CLASS_ADVISORS!=='undefined')Object.entries(CLASS_ADVISORS).forEach(([c,a])=>a.forEach(x=>{if(x.id)(advMap[x.id]??=new Set()).add(OFF.lvOf(c));}));
  const sn={};(db.subjects||[]).forEach(s=>{if(s.name)sn[s.code]=s.name;});
  M={teachers:db.teachers,lessons:db.lessons,classes:db.classes,rooms:db.rooms,school:(db.settings&&db.settings.school)||'โรงเรียนวรราชาทินัดดามาตุวิทยา',
    term:`ภาคเรียนที่ ${tt}/${yy}`,lunch:(db.settings&&db.settings.lunch)||{lower:3,upper:4},NP,TIMES,kind,sig:true,
    subjName:c=>c==='Ind.Study'?'Independent Study':(sn[c]||(typeof SUBJECT_NAMES!=='undefined'&&SUBJECT_NAMES[c])||({ก:'แนะแนว',ท:'ภาษาไทย',ค:'คณิตศาสตร์',ว:'วิทยาศาสตร์และเทคโนโลยี',ส:'สังคมศึกษาฯ',พ:'สุขศึกษาและพลศึกษา',ศ:'ศิลปะ',ง:'การงานอาชีพ',อ:'ภาษาอังกฤษ',จ:'ภาษาจีน',ญ:'ภาษาญี่ปุ่น'}[c[0]]||'')).replace(/\s*\(ใหม่[^)]*\)/,''),share:OFF.shareMap(db.lessons),rules:(db.settings&&db.settings.rules)||OFF.DEFAULT_RULES,advLv:t=>advMap[t.code]||new Set()};}

const dOrd=d=>{const i=DEPT_ORDER.indexOf(d);return i<0?99:i;};
function buildItems(){
  if(M){items.teacher=M.teachers.filter(t=>M.lessons.some(L=>L.tids.includes(t.uid))).map(t=>({k:t.code,uid:t.uid,title:t.name,code:t.code,group:t.dept||'อื่น ๆ',search:(t.code+' '+t.name).toLowerCase()}))
      .sort((a,b)=>dOrd(a.group)-dOrd(b.group)||a.k.localeCompare(b.k));
    items.class=M.classes.map(c=>c.id).sort(OFF.sortCls).map(k=>({k,title:'ม.'+k,group:'ม.'+k.split('/')[0],sub:'ห้องประจำ '+(M.classes.find(c=>c.id===k).room||'–'),search:('ม.'+k+' '+k+' ม'+k).toLowerCase()}));
    items.room=M.rooms.map(r=>r.id).sort((a,b)=>String(a).localeCompare(String(b),'th',{numeric:true})).map(k=>{const r=M.rooms.find(x=>x.id===k);return{k,title:/^\d/.test(k)?'ห้อง '+k:k,label:r.note||'',group:/^\d/.test(k)?'อาคาร '+k[0]:'สนามและอาคารกีฬา',search:(k+' '+(r.note||'')+' ห้อง'+k).toLowerCase()};});}
  else if(SET){items.teacher=Object.entries(SET.teacher).map(([k,v])=>({k,title:v.name,code:k,group:v.dept,search:(k+' '+v.name).toLowerCase()})).sort((a,b)=>dOrd(a.group)-dOrd(b.group)||a.k.localeCompare(b.k));
    items.class=Object.keys(SET.class).map(k=>({k,title:'ม.'+k,group:'ม.'+k.split('/')[0],search:('ม.'+k+' '+k).toLowerCase()}));
    items.room=Object.entries(SET.room).map(([k,v])=>({k,title:/^\d/.test(k)?'ห้อง '+k:k,label:v.label,group:/^\d/.test(k)?'อาคาร '+k[0]:'สนามและอาคารกีฬา',search:(k+' '+v.label).toLowerCase()}));}}
const scanOf=(type,k)=>SET&&SET[type]&&SET[type][k]||null;
const itemOf=(type,k)=>items[type].find(i=>i.k===k);
const offIt=(type,k)=>type==='teacher'?{ctx:'teacher',key:'t'+k}:{ctx:type,key:k};

const PH={teacher:'พิมพ์ชื่อครู หรือรหัส เช่น 0905',class:'พิมพ์ชั้น เช่น 2/5 หรือ 4/3Com',room:'พิมพ์เลขห้อง เช่น 421 หรือ โดม'};
const TYPE_LBL={teacher:'ตารางสอน',class:'ตารางเรียน',room:'ตารางการใช้ห้อง'};
const gcol=g=>DEPT_COL[g]?'--g:'+DEPT_COL[g]:'';
function visible(){const q=S.q.trim().toLowerCase().replace(/^ม\.?\s*/,'');return items[S.type].filter(it=>(!S.g||it.group===S.g)&&(!q||it.search.includes(q)));}
function renderChips(){const gs=[...new Set(items[S.type].map(i=>i.group))];
  $('#chips').innerHTML=gs.map(g=>`<button type="button" data-g="${esc(g)}" aria-pressed="${S.g===g}" style="${gcol(g)}"><i></i>${esc(g)}</button>`).join('');}
/* รายชื่อแสดงเฉพาะตอนพิมพ์ค้นหาหรือแตะเลือกกลุ่ม เลือกแล้วซ่อน */
function renderList(){const on=!!(S.q.trim()||S.g);$('#list').hidden=!on;if(!on){$('#list').innerHTML='';return;}const v=visible();let h='',last=null;
  v.forEach(it=>{if(it.group!==last){last=it.group;h+=`<div class="h" style="${gcol(it.group)}"><i></i>${esc(it.group)}</div>`;}
    const cur=S.sel&&S.sel.type===S.type&&S.sel.k===it.k;
    h+=`<button class="item" role="listitem" type="button" data-k="${esc(it.k)}" aria-current="${cur}">${S.type==='teacher'?`<code>${esc(it.code)}</code>`:''}<span>${esc(it.title)}</span>${it.label?`<em>${esc(it.label)}</em>`:it.sub?`<em>${esc(it.sub)}</em>`:''}</button>`;});
  $('#list').innerHTML=h||`<div class="empty">ไม่พบ “${esc(S.q)}”</div>`;}
function renderMine(){const m=store.get('mine'),b=$('#mine');const it=m&&itemOf(m.type,m.k);
  if(it){b.classList.add('on');b.innerHTML=`★ <b>ตารางของฉัน</b> ${esc(it.title)}<span>แตะเพื่อเปิด</span>`;b.onclick=()=>open(m.type,m.k);}else b.classList.remove('on');}
function setType(t){S.type=t;S.g='';S.q='';$('#q').value='';document.body.dataset.type=t;$('#q').placeholder=PH[t];
  document.querySelectorAll('.seg button').forEach(b=>b.setAttribute('aria-pressed',b.dataset.t===t));renderChips();renderList();}
const ico={print:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M6 9V3h12v6M6 18H4v-7h16v7h-2M8 14h8v7H8z"/></svg>',
  pdf:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M14 3H6v18h12V7zM14 3v4h4"/></svg>',
  link:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M10 14a4 4 0 0 0 6 0l3-3a4 4 0 0 0-6-6l-1 1M14 10a4 4 0 0 0-6 0l-3 3a4 4 0 0 0 6 6l1-1"/></svg>',
  star:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="m12 3 2.7 5.6 6.1.9-4.4 4.3 1 6.1L12 17l-5.4 2.9 1-6.1-4.4-4.3 6.1-.9z"/></svg>',
  grp:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="9" cy="8" r="3"/><circle cx="17" cy="9" r="2.5"/><path d="M3 20c.6-3 3-4.5 6-4.5s5.4 1.5 6 4.5M15 15.5c2.6 0 4.5 1.3 5 4"/></svg>'};
function renderView(){const v=$('#view');
  if(!S.sel){v.innerHTML=`<div class="blank">ตารางจะแสดงที่นี่</div>`;return;}
  const {type,k}=S.sel,it=itemOf(type,k),sc=scanOf(type,k),mine=store.get('mine'),isMine=mine&&mine.type===type&&mine.k===k;
  if(!M||!it)S.tab='scan';else if(!sc)S.tab='live';
  const sub=type==='teacher'?`<span class="tag">${esc(it.group)}</span>รหัส ${esc(k)}`:type==='room'&&it.label?`<span class="tag">${esc(it.label)}</span>`:it.sub?esc(it.sub):'';
  const grpBtn=type==='teacher'&&M?`<button class="btn" type="button" id="prg" title="พิมพ์ครูทุกคนในกลุ่มสาระ">${ico.grp}ทั้งกลุ่มสาระ</button>`:'';
  let body;
  if(S.tab==='live'){body=`<div class="vb">${OFF.block(M,offIt(type,k),{...S.opt,sum:true})}</div>
      <div class="opt"><label>กระดาษ <select id="oSize">${[['a5','A5 แนวนอน (1 ตาราง)'],['a4x2','A4 แนวตั้ง (2 ตาราง)'],['a4sum','A4 แนวนอน มีสรุปท้ายตาราง']].map(([k,l])=>`<option value="${k}" ${k===(S.opt.size||'a5')?'selected':''}>${l}</option>`).join('')}</select></label><label>ลายมือชื่อผู้มีอำนาจลงนาม <select id="oSig"><option value="1" ${S.opt.sig?'selected':''}>แสดง</option><option value="" ${S.opt.sig?'':'selected'}>ไม่แสดง (ลงนามจริง)</option></select></label><label><input type="checkbox" id="oCol" ${S.opt.col?'checked':''}> สีแยกกลุ่มสาระ</label></div>`;}
  else body=`<div class="vb"><a href="${esc(BASE+sc.img)}" target="_blank" rel="noopener"><img src="${esc(BASE+sc.img)}" alt="${esc(TYPE_LBL[type]+' '+(it?it.title:k))} ฉบับลงนาม"></a></div>
      <div class="note">ภาพสแกนจากเอกสารที่ลงนามแล้ว ${esc(SET.edition)} · <a href="${esc(BASE+SET.pdf[type])}#page=${sc.page}" target="_blank" rel="noopener">เปิด PDF หน้า ${sc.page}</a></div>`;
  v.innerHTML=`<div class="vh"><div><h2>${TYPE_LBL[type]} ${esc(it?it.title:k)}</h2><div class="sub">${sub}</div></div>
    <div class="acts"><button class="btn pri" type="button" id="pr">${ico.print}พิมพ์</button>${grpBtn}
      <button class="btn" type="button" id="cp" title="คัดลอกลิงก์">${ico.link}ลิงก์</button>
      <button class="btn" type="button" id="me" aria-pressed="${isMine}">${ico.star}${isMine?'ของฉัน':'ตั้งเป็นของฉัน'}</button></div></div>
    ${M&&sc?`<div class="tabs" role="tablist"><button role="tab" data-tab="live" aria-selected="${S.tab==='live'}">ตารางปัจจุบัน</button><button role="tab" data-tab="scan" aria-selected="${S.tab==='scan'}">ฉบับสแกนลงนาม</button></div>`:''}${body}`;
  if(S.tab==='live'){const vb=v.querySelector('.vb');OFF.fitScreen(vb);if(document.fonts&&document.fonts.ready)document.fonts.ready.then(()=>vb.isConnected&&OFF.fitScreen(vb));}
  $('#pr').onclick=()=>S.tab==='live'?printOff([offIt(type,k)]):printImgs([BASE+sc.img]);
  if($('#prg'))$('#prg').onclick=()=>{const g=items.teacher.filter(x=>x.group===it.group);printOff(g.map(x=>offIt('teacher',x.k)),`กำลังเตรียม ${g.length} ตาราง กลุ่มสาระ${it.group}…`);};
  $('#cp').onclick=()=>{const u=location.href.split('#')[0]+'#'+type+'/'+encodeURIComponent(k);(navigator.clipboard?navigator.clipboard.writeText(u):Promise.reject()).then(()=>toast('คัดลอกลิงก์แล้ว'),()=>prompt('คัดลอกลิงก์นี้',u));};
  $('#me').onclick=()=>{store.set('mine',isMine?null:{type,k});renderMine();renderView();toast(isMine?'ยกเลิกตารางของฉันแล้ว':'ตั้งเป็นตารางของฉันแล้ว · เปิดหน้านี้ครั้งต่อไปจะเห็นทันที');};
  v.querySelectorAll('[data-tab]').forEach(b=>b.onclick=()=>{S.tab=b.dataset.tab;renderView();});
  [['oSig','sig'],['oCol','col'],['oSize','size']].forEach(([id,key])=>{const c=$('#'+id);if(c)c.onchange=()=>{S.opt[key]=id==='oCol'?c.checked:id==='oSig'?!!c.value:c.value;store.set('opt',S.opt);renderView();};});}
function open(type,k){if(!itemOf(type,k))return;if(S.type!==type)setType(type);S.sel={type,k};S.g='';S.q='';$('#q').value='';renderChips();
  history.replaceState(null,'','#'+type+'/'+encodeURIComponent(k));renderList();renderView();
  const el=document.querySelector(`.item[data-k="${CSS.escape(k)}"]`);if(el)el.scrollIntoView({block:'nearest'});
  if(matchMedia('(max-width:860px)').matches)$('#view').scrollIntoView({behavior:'smooth',block:'start'});}

/* --- print --- */
function whenReady(pa,msg){toast(msg);const ims=[...pa.querySelectorAll('img')];
  Promise.all([document.fonts?Promise.all([document.fonts.load('16px THSarabunDoc'),document.fonts.load('bold 16px THSarabunDoc')]).catch(()=>1):1,...ims.map(im=>im.complete?1:new Promise(r=>{im.onload=im.onerror=r;}))]).then(()=>setTimeout(()=>{OFF.fit(pa);window.print();},80));}
async function printOff(its,msg){toast(msg||'กำลังสร้าง PDF…');
  try{const b=await PDFX.tables(M,its,{...S.opt,size:S.opt.size||'a5',num:its.length>1}),i=its[0];PDFX.done(b,`${TYPE_LBL[i.ctx]}_${its.length>1?(M.teachers.find(t=>t.uid===i.key)||{}).dept||'หลายตาราง':i.ctx==='teacher'?i.key.slice(1):i.key.replace('/','-')}_${M.term.replace(/^\S+\s*/,'').replace('/','-')}.pdf`);}
  catch(e){console.error(e);toast(e.message||'สร้าง PDF ไม่สำเร็จ');}}
function printImgs(srcs){const pa=$('#printArea'),pg=[];for(let i=0;i<srcs.length;i+=2)pg.push(srcs.slice(i,i+2));
  pa.innerHTML=pg.map(p=>`<section class="scanp">${p.map(s=>`<img src="${esc(s)}" alt="">`).join('')}</section>`).join('');
  whenReady(pa,srcs.length>1?`กำลังเตรียม ${srcs.length} ตาราง…`:'กำลังเตรียมพิมพ์…');}
window.addEventListener('afterprint',()=>{$('#printArea').innerHTML='';});
let tmo;function toast(m){const t=$('#toast');t.textContent=m;t.classList.add('on');clearTimeout(tmo);tmo=setTimeout(()=>t.classList.remove('on'),2600);}

document.querySelector('.seg').addEventListener('click',e=>{const b=e.target.closest('button');if(b)setType(b.dataset.t);});
$('#q').addEventListener('input',e=>{S.q=e.target.value;renderList();});
$('#q').addEventListener('keydown',e=>{if(e.key==='Enter'){const v=visible();if(v.length)open(S.type,v[0].k);}});
$('#chips').addEventListener('click',e=>{const b=e.target.closest('button');if(!b)return;S.g=S.g===b.dataset.g?'':b.dataset.g;renderChips();renderList();});
$('#list').addEventListener('click',e=>{const b=e.target.closest('.item');if(b)open(S.type,b.dataset.k);});

let rz;addEventListener('resize',()=>{clearTimeout(rz);rz=setTimeout(()=>{const vb=document.querySelector('#view .vb');if(vb)OFF.fitScreen(vb);},150);});
function start(){buildItems();const m=decodeURIComponent(location.hash.slice(1)).match(/^(teacher|class|room)\/(.+)$/);
  setType(m?m[1]:'teacher');renderMine();
  if(m)open(m[1],m[2]);else{const mine=store.get('mine');if(mine&&itemOf(mine.type,mine.k))open(mine.type,mine.k);else renderView();}}
load().then(start,err=>{console.warn(err);M=null;if(!SET){$('#list').hidden=false;$('#list').innerHTML='<div class="empty">โหลดตารางไม่สำเร็จ ตรวจสอบอินเทอร์เน็ตแล้วลองใหม่</div>';return;}start();toast('แสดงฉบับสแกนลงนาม (โหลดตารางล่าสุดไม่สำเร็จ)');});
})();
