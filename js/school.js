/* ---------- whole-school timetable: departments & import from sub_timetable ---------- */
const DEPT_ORDER=['ภาษาไทย','คณิตศาสตร์','วิทยาศาสตร์','คอมพิวเตอร์','สังคมศึกษาฯ','สุขศึกษาและพลศึกษา','ศิลปะ','การงานอาชีพ','ภาษาต่างประเทศ','แนะแนว'];
const tDept=t=>(t&&t.dept)||'';
function depts(){const s=new Set(DB.teachers.map(tDept).filter(Boolean));const o=DEPT_ORDER.filter(d=>s.has(d));s.forEach(d=>{if(!o.includes(d))o.push(d);});return o;}
const tView=()=>tSorted().filter(t=>!V.dept||tDept(t)===V.dept);
const DEPT_DOT={'ภาษาไทย':'#c0603f','คณิตศาสตร์':'#4166a8','วิทยาศาสตร์':'#2f8a6b','คอมพิวเตอร์':'#7a6a2a','สังคมศึกษาฯ':'#5a8a45','สุขศึกษาและพลศึกษา':'#c27a1f','ศิลปะ':'#a2457f','การงานอาชีพ':'#8a6f3a','ภาษาต่างประเทศ':'#b04a5a','แนะแนว':'#6b7a4f'};
/* search box: filters the chips inside the nearest .qscope as you type · Enter picks the first match */
function searchBox(ph){return`<label class="qbox"><svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="11" cy="11" r="7"/><path d="m20 20-3.5-3.5"/></svg><input class="pk-q" type="search" autocomplete="off" placeholder="${esc(ph)}" value="${esc(V.pqv===V.view?V.pq||'':'')}"><span class="qn"></span></label>`;}
/* department tabs */
function deptBar(){const ds=depts();if(ds.length<2)return'';
  return`<div class="dtabs" role="tablist" aria-label="กลุ่มสาระ"><button role="tab" data-dept="" aria-selected="${!V.dept}">ทั้งหมด <span class="code">${DB.teachers.length}</span></button>${ds.map(d=>`<button role="tab" data-dept="${esc(d)}" aria-selected="${V.dept===d}" style="--dot:${DEPT_DOT[d]||'var(--muted)'}"><i></i>${esc(d.replace(/ฯ$/,''))} <span class="code">${DB.teachers.filter(t=>tDept(t)===d).length}</span></button>`).join('')}</div>`;}
const tq=t=>esc((t.code+' '+t.name+' '+tShort(t)).toLowerCase());
function teacherChipsByDept(attr,isOn){
  const ds=depts(),chip=t=>`<button class="chip" ${attr}="${t.uid}" data-q="${tq(t)}" aria-pressed="${isOn(t.uid)}"><span class="code">${esc(t.code)}</span>${esc(tShort(t))}</button>`;
  if(ds.length<2)return`<div class="chips qg">${tSorted().map(chip).join('')}</div>`;
  return ds.map(d=>`<div class="chips qg${V.dept&&d!==V.dept?' dhide':''}"><span class="lvl wide" style="--dot:${DEPT_DOT[d]||'var(--muted)'}">${esc(d)}</span>${tSorted().filter(t=>tDept(t)===d).map(chip).join('')}</div>`).join('');}
function teacherPickerHTML(attr,isOn){return`<div class="qscope">${searchBox('พิมพ์ชื่อหรือรหัสครู เช่น ปรัชญา หรือ 0905')}${deptBar()}${teacherChipsByDept(attr,isOn)}</div>`;}
function applyQ(scope){if(!scope)return;const inp=scope.querySelector('.pk-q');if(!inp)return;
  const q=inp.value.trim().toLowerCase().replace(/^ม\.?\s*/,'').replace(/^ครู/,'');scope.classList.toggle('searching',!!q);let n=0;
  scope.querySelectorAll('.chip[data-q]').forEach(c=>{const on=!q||c.dataset.q.includes(q);c.hidden=!on;if(on&&q)n++;});
  scope.querySelectorAll('.qg').forEach(g=>{g.classList.toggle('qnone',!!q&&!g.querySelector('.chip[data-q]:not([hidden])'));});
  const qn=scope.querySelector('.qn');if(qn)qn.textContent=q?(n?`พบ ${n}`:'ไม่พบ'):'';}
document.addEventListener('input',e=>{if(!e.target.classList.contains('pk-q'))return;V.pq=e.target.value;V.pqv=V.view;applyQ(e.target.closest('.qscope'));});
document.addEventListener('keydown',e=>{if(!e.target.classList||!e.target.classList.contains('pk-q'))return;
  if(e.key==='Enter'){e.preventDefault();const c=e.target.closest('.qscope').querySelector('.chip[data-q]:not([hidden])');if(c){const keep=V.pq;c.click();V.pq='';const i=document.querySelector('#picker .pk-q');if(i){i.value='';applyQ(i.closest('.qscope'));}}}
  if(e.key==='Escape'){e.target.value='';V.pq='';applyQ(e.target.closest('.qscope'));}});
AFTER.push(()=>document.querySelectorAll('.qscope').forEach(applyQ));
document.addEventListener('click',e=>{const b=e.target.closest('[data-dept]');if(!b||!b.closest('#picker,#view'))return;V.dept=b.dataset.dept;
  if(V.view==='teacher'&&V.dept&&tDept(TU(V.t))!==V.dept){const f=tSorted().find(t=>tDept(t)===V.dept);if(f)V.t=f.uid;}render();});

/* --- convert sub_timetable rows → this app's data --- */
function fromSchool(list,meta){
  const teachers=[],raw=[];
  list.forEach(t=>{if(!t||!t.id)return;const u='t'+t.id,on='';teachers.push({uid:u,code:String(t.id),name:on||t.name||String(t.id),dept:t.dept||'',...(on&&on!==t.name?{srcName:t.name}:{})});
    (t.e||[]).forEach(x=>{const d=+x[0]-1,p=+x[1]-1,code=String(x[2]||'');if(!(d>=0&&d<5&&p>=0&&p<NP)||!code)return;
      if(code[0]==='~')raw.push({type:'act',act:code.slice(1).trim(),d,p,tids:[u]});
      else raw.push({type:'subj',code,cls:String(x[3]||''),room:String(x[4]||''),d,p,tids:[u]});});});
  const lessons=[],map={};
  raw.forEach(L=>{const k=L.type==='act'?`a|${L.d}|${L.p}|${L.act}`:`s|${L.d}|${L.p}|${L.cls}|${L.room}`;const M=map[k];
    if(M&&(L.type==='act'||M.code===L.code||isNative(M.code)||isNative(L.code))){L.tids.forEach(x=>{if(!M.tids.includes(x))M.tids.push(x);});if(isNative(M.code)&&!isNative(L.code))M.code=L.code;}
    else{const N={id:uid(),...L};if(!M)map[k]=N;lessons.push(N);}});
  const db=finishDB({teachers,lessons});
  db.source={table:'sub_timetable',id:meta.id,term:meta.term||'',updated_at:meta.updated_at||'',imported_at:new Date().toISOString()};
  return db;}
function carryOver(nd,od){if(!od)return nd;
  const adm=new Set((od.teachers||[]).filter(t=>t.admin).map(t=>t.code));nd.teachers.forEach(t=>{if(adm.has(t.code))t.admin=true;});
  (od.teachers||[]).forEach(o=>{const t=nd.teachers.find(x=>x.code===o.code);if(!t)return;['grps','duty','dutyL','pos'].forEach(k=>{if(o[k]!=null&&t[k]==null)t[k]=JSON.parse(JSON.stringify(o[k]));});});
  ['settings','tcons','absences','pending'].forEach(k=>{if(od[k])nd[k]=od[k];});
  const day=s=>{const [y,m,d]=String(s).split('-').map(Number);const w=new Date(y,m-1,d).getDay();return w-1;};
  nd.subs=(od.subs||[]).map(s=>{if(nd.lessons.some(L=>L.id===s.lid))return s;
    const L=nd.lessons.find(L=>L.d===day(s.date)&&L.p===s.p&&L.tids.includes(s.from)&&(!s.cls||L.cls===s.cls));return L?{...s,lid:L.id}:s;});
  return nd;}
const SCH={row:null,err:''};
const sbc=()=>{try{return SB||null;}catch(e){return null;}};
async function fetchSchool(){const sb=sbc();if(!sb)return null;
  const {data,error}=await sb.from('sub_timetable').select('id,term,label,data,updated_at').eq('is_current',true).order('updated_at',{ascending:false}).limit(1).maybeSingle();
  if(error){SCH.err=error.message;return null;}SCH.row=data;SCH.err='';return data;}
async function loadSchoolInitial(){const r=await fetchSchool();if(!r||!Array.isArray(r.data)||!r.data.length)return false;
  DB=carryOver(fromSchool(r.data,r),DB);UNDO=[];REDO=[];render();toast(`ดึงตารางของโรงเรียนแล้ว · ครู ${DB.teachers.length} คน`);return true;}
/* names follow the school's own timetable data (ข้อมูลล่าสุด 1 ธ.ค. 2569) */
function syncSchoolNames(r){if(!r||!Array.isArray(r.data)||!DB.source||DB.source.table!=='sub_timetable')return 0;let n=0;
  r.data.forEach(x=>{const t=DB.teachers.find(y=>y.code===String(x.id));if(t&&x.name&&t.name!==x.name){t.name=x.name;delete t.srcName;n++;}});
  if(n){persist();render();}return n;}
async function checkSchoolNewer(){const r=await fetchSchool();if(!r)return;syncSchoolNames(r);
  if(DB.source&&r.updated_at&&r.updated_at>DB.source.updated_at){toast('ตารางของโรงเรียนมีข้อมูลใหม่ · ไปที่ จัดการข้อมูล → ตารางโรงเรียน');}
  if(V.view==='data'&&V.dtab==='school')render();}
function schoolHTML(){const src=DB.source,r=SCH.row,fmt=s=>s?new Date(s).toLocaleString('th-TH',{dateStyle:'medium',timeStyle:'short'}):'–';
  const newer=src&&r&&r.updated_at>src.updated_at;
  let h=`<div class="sheet"><div class="sheet-head"><div><h2>ดึงข้อมูลจากตารางของโรงเรียน</h2><div class="meta">ตารางสอนทุกกลุ่มสาระที่เก็บไว้ในฐานข้อมูลของโรงเรียน (Supabase · ตาราง sub_timetable) ระบบแปลงเป็นตารางครู ตารางเรียน และตารางห้องให้อัตโนมัติ</div></div></div>`;
  if(!sbc())return h+`<div class="warn bad"><span>ยังไม่ได้เชื่อมต่อฐานข้อมูล จึงดึงข้อมูลจากที่นี่ไม่ได้</span><span>เปิดจากเว็บไซต์ของโรงเรียน (GitHub Pages) เพื่อใช้งานส่วนนี้</span></div></div>`;
  h+=`<div class="tiles"><div class="tile"><span>ข้อมูลในระบบนี้</span><b>${DB.teachers.length}</b><small>ครู · ${DB.lessons.length} คาบ</small></div>
    <div class="tile"><span>ดึงมาจาก</span><b style="font-size:16px">${esc(src?src.term||src.id:'ไฟล์ PDF เริ่มต้น')}</b><small>${src?'อัปเดตต้นทาง '+fmt(src.updated_at):'ยังไม่เคยดึงจากตารางโรงเรียน'}</small></div>
    <div class="tile"><span>ตารางโรงเรียนล่าสุด</span><b style="font-size:16px">${r?esc(r.label||r.term||r.id):SCH.err?'อ่านไม่ได้':'กำลังตรวจสอบ…'}</b><small>${r?`${r.data.length} ครู · อัปเดต ${fmt(r.updated_at)}`:esc(SCH.err)}</small></div></div>
    ${newer?'<div class="warn bad"><span>ตารางของโรงเรียนมีการแก้ไขหลังจากที่ดึงมาครั้งล่าสุด</span></div>':src&&r?'<div class="warn good"><span>ข้อมูลตรงกับตารางของโรงเรียนล่าสุดแล้ว</span></div>':''}
    <div class="row"><button class="btn primary" id="schPull" ${r?'':'disabled'}>ดึงข้อมูลล่าสุดจากตารางโรงเรียน</button><button class="btn" id="schCheck">ตรวจสอบอีกครั้ง</button></div>
    <div class="note">การดึงข้อมูลจะแทนที่ครู รายวิชา และคาบสอนทั้งหมดด้วยข้อมูลของโรงเรียน ชื่อครู ชั้นเรียน และห้องใช้ตามตารางของโรงเรียน (ข้อมูลล่าสุด 1 ธ.ค. 2569) ส่วนการตั้งค่า เงื่อนไขจัดตาราง ประวัติการลา สอนแทน และแลกคาบยังอยู่ครบ · กด "เลิกทำ" ได้ถ้าเปลี่ยนใจ</div></div>`;
  return h;}
document.addEventListener('click',async e=>{const b=e.target.closest('#schPull,#schCheck');if(!b)return;
  if(b.id==='schCheck'){SCH.row=null;render();await fetchSchool();return render();}
  const r=SCH.row||await fetchSchool();if(!r){toast('ดึงข้อมูลไม่สำเร็จ '+(SCH.err||''));return;}
  ask('ดึงข้อมูลจากตารางโรงเรียน?',`ครูและคาบสอนทั้งหมดในระบบนี้จะถูกแทนที่ด้วยตารางของโรงเรียน (${r.data.length} ครู) กดเลิกทำได้ภายหลัง`,()=>mutate(()=>{DB=carryOver(fromSchool(r.data,r),DB);return`ดึงตารางของโรงเรียนแล้ว · ครู ${DB.teachers.length} คน ${DB.lessons.length} คาบ`;}));});

AFTER.push(()=>{if(V.view==='data'&&V.dtab==='school'&&!SCH.row&&!SCH.err&&!SCH.loading&&sbc()){SCH.loading=true;fetchSchool().then(()=>{SCH.loading=false;render();});}});

/* --- class advisors (ครูที่ปรึกษา) --- */
function advisorsOf(cls){if(typeof CLASS_ADVISORS==='undefined')return[];const b=baseCls(cls)||cls;
  return(CLASS_ADVISORS[b]||[]).map(a=>{const t=a.id&&TU('t'+a.id);return t?tShort(t):'ครู'+a.n;});}
function advisedBy(code){if(typeof CLASS_ADVISORS==='undefined')return[];return Object.keys(CLASS_ADVISORS).filter(c=>CLASS_ADVISORS[c].some(a=>a.id===code)).sort(sortCls);}
