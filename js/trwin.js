/* ---------- import from the TRWIN timetable program (FoxPro .dbf files) ----------
   teach.dbf  : one row per teacher · T{day}{slot} cells (slot 01 = homeroom, 02–09 = periods 1–8, 10 = period 9)
   subj.dbf   : subject codes → names          room.dbf : room numbers → room names
   stud.dbf   : classes → homeroom              cells read "code  class  room  7name" (7 = subject; 1/2/5 = activity) */
const TRW={files:{},res:null,err:''};
function dbfParse(buf){const dv=new DataView(buf),u8=new Uint8Array(buf),dec=new TextDecoder('windows-874');
  const n=dv.getUint32(4,true),hl=dv.getUint16(8,true),rl=dv.getUint16(10,true),fields=[];let o=32;
  while(u8[o]!==0x0D&&o<hl){let name='';for(let i=0;i<11&&u8[o+i];i++)name+=String.fromCharCode(u8[o+i]);fields.push({name,type:String.fromCharCode(u8[o+11]),len:u8[o+16]});o+=32;}
  const rows=[];for(let i=0;i<n;i++){const s=hl+i*rl;if(s+rl>u8.length)break;if(u8[s]===0x2A)continue;let p=s+1;const r={};
    fields.forEach(f=>{r[f.name]=f.type==='M'?'':dec.decode(u8.subarray(p,p+f.len)).replace(/[\0\s]+$/,'');p+=f.len;});rows.push(r);}
  return{fields:fields.map(f=>f.name),rows};}
const TRW_DEPT={'01':'แนะแนว','02':'ภาษาไทย','03':'วิทยาศาสตร์','04':'คณิตศาสตร์','05':'สังคมศึกษาฯ','06':'สุขศึกษาและพลศึกษา','07':'ศิลปะ','08':'การงานอาชีพ','09':'ภาษาต่างประเทศ'};
/* one TRWIN cell → [code, cls, room] for a subject, or {act, cls, room} for an activity; null when empty / homeroom / PLC */
function trwCell(v){v=String(v||'');if(!v.trim())return null;
  let type=v.charAt(27),head=v.slice(0,27);
  if(!/\d/.test(type)){const m=v.match(/^(.*?)(\d)(\D*)$/);if(!m)return null;type=m[2];head=m[1];}
  const f=[head.slice(0,9),head.slice(9,18),head.slice(18,27)].map(x=>x.trim());
  if(type==='7'||(/^[ก-ฮ]\d{5}/.test(f[0])&&/^\./.test(f[1]))){const [code,cls,room]=f.map(x=>x.replace(/^\./,''));return code?{code,cls,room}:null;}
  const tk=f.join(' ').trim().split(/\s+/).filter(Boolean);
  if(!tk.length||/^(PLC|โฮมรูม|พัก)$/.test(tk[0]))return null;
  let cls='',room='';const words=[];
  tk.forEach(w=>{let r=w.match(/^\.(\S+)$/);if(r){room=r[1];return;}r=w.match(/^ม\.(\d+\/\d+\S*)$/);if(r)cls=r[1];words.push(w);});
  let name='';words.forEach(w=>{name+=(!name?'':/^(ม\.|[A-Za-z(])/.test(w)||/[A-Za-z]$/.test(name)?' ':'')+w;});
  name=name.replace(/^ประชุมหน\.ระดับ/,'ประชุมหัวหน้าระดับ')+(room?` (ห้อง ${room})`:'');
  return{act:name,cls,room};}
function trwinBuild(F){
  if(!F.teach)throw new Error('ต้องมีไฟล์ teach.dbf');
  const old={};DB.teachers.forEach(t=>old[t.code]=t);
  const list=[];
  F.teach.rows.forEach(r=>{const code=String(r.NO_TEACH||'').trim();if(!code)return;const e=[];
    for(let d=1;d<=5;d++)for(let s=2;s<=9;s++){const x=trwCell(r[`T${d}${String(s).padStart(2,'0')}`]);if(!x)continue;
      if(x.code)e.push([d,s-1,x.code,x.cls,x.room]);else e.push([d,s-1,'~'+x.act,x.cls,x.room]);}
    if(!e.length)return;
    const name=`${(r.SEX||'').trim()}${(r.NAME||'').trim()} ${(r.SURNAME||'').trim()}`.trim();
    list.push({id:code,name,dept:(old[code]&&old[code].dept)||(code.slice(0,3)==='032'?'คอมพิวเตอร์':TRW_DEPT[code.slice(0,2)]||''),e});});
  const subjects={},rooms={},homes={};
  (F.subj?F.subj.rows:[]).forEach(r=>{const c=String(r.SUBJECT||'').trim();if(c&&r.NAMESUBJ)subjects[c]=String(r.NAMESUBJ).trim();});
  (F.room?F.room.rows:[]).forEach(r=>{const c=String(r.NO_ROOM||'').trim();if(c&&r.NAME_ROOM)rooms[c]=String(r.NAME_ROOM).trim();});
  (F.stud?F.stud.rows:[]).forEach(r=>{const c=String(r.NAME_STUD||'').trim();if(c&&r.RUSE)homes[c]=String(r.RUSE).trim();});
  // compare with the current data, per teacher
  const key=L=>L.type==='subj'?`${L.d}|${L.p}|${L.code}|${L.cls}|${L.room}`:`${L.d}|${L.p}|~`;
  const cur={};DB.lessons.forEach(L=>{if(L.type!=='subj')return;L.tids.forEach(u=>{(cur[u]??=new Set()).add(key(L));});});
  const changed=[],added=[];
  list.forEach(t=>{const u='t'+t.id,nw=new Set(t.e.filter(x=>x[2][0]!=='~').map(x=>`${x[0]-1}|${x[1]-1}|${x[2]}|${x[3]}|${x[4]}`)),od=cur[u]||new Set();
    if(!old[t.id]){added.push(t);return;}
    const plus=[...nw].filter(k=>!od.has(k)).length,minus=[...od].filter(k=>!nw.has(k)).length;if(plus||minus)changed.push({t,plus,minus});});
  const gone=DB.teachers.filter(t=>!list.some(x=>x.id===t.code)&&DB.lessons.some(L=>L.tids.includes(t.uid)));
  return{list,subjects,rooms,homes,changed,added,gone,lessons:list.reduce((a,t)=>a+t.e.length,0)};}
function trwinApply(R,meta){
  const nd=carryOver(fromSchool(R.list,{id:'trwin',term:meta.term,updated_at:meta.date}),DB);
  nd.source={table:'trwin',id:'TRWIN',term:meta.term,updated_at:meta.date,imported_at:new Date().toISOString()};
  /* TRWIN does not record native teachers co-teaching with Thai teachers: carry those over from the current data */
  if(meta.keepNative!==false){const nat=new Set(DB.teachers.filter(t=>/^ENG/i.test(t.name)).map(t=>t.uid));let kept=0;
    DB.lessons.forEach(L=>{if(L.type!=='subj')return;const ns=L.tids.filter(u=>nat.has(u));if(!ns.length)return;
      const T=nd.lessons.find(N=>N.type==='subj'&&N.d===L.d&&N.p===L.p&&N.cls===L.cls);
      if(T){ns.forEach(u=>{if(!T.tids.includes(u)){T.tids.push(u);kept++;}});return;}
      if(ns.length===L.tids.length&&!nd.lessons.some(N=>N.d===L.d&&N.p===L.p&&N.tids.some(u=>ns.includes(u)))&&nd.teachers.some(t=>ns.includes(t.uid))){nd.lessons.push({...L,id:uid(),tids:[...ns]});kept++;}});
    R.keptNative=kept;}
  nd.subjects.forEach(s=>{if(R.subjects[s.code])s.name=R.subjects[s.code];});
  /* teacher names, classes and rooms follow the current data (1 ธ.ค.); TRWIN only fills what is missing */
  const oldT={},oldR={},oldC={};DB.teachers.forEach(t=>oldT[t.code]=t);DB.rooms.forEach(r=>oldR[r.id]=r);DB.classes.forEach(c=>oldC[c.id]=c);
  nd.teachers.forEach(t=>{const o=oldT[t.code];if(o){t.name=o.name;if(o.dept)t.dept=o.dept;}});
  nd.rooms.forEach(r=>{const o=oldR[r.id];r.note=(o&&o.note)||R.rooms[r.id]||r.note||'';});
  nd.classes.forEach(c=>{const o=oldC[c.id];c.room=(o&&o.room)||R.homes[c.id]||c.room;});
  return nd;}
function trwinHTML(){const F=TRW.files,R=TRW.res,names=Object.keys(F);
  let h=`<div class="sheet"><div class="sheet-head"><div><h2>นำเข้าจากโปรแกรมจัดตารางสอน TRWIN</h2><div class="meta">เลือกไฟล์จากโฟลเดอร์ข้อมูลของโปรแกรม (เช่น C:\\TRWIN606) อย่างน้อย <b>teach.dbf</b> · ใส่ subj.dbf ด้วยจะได้ชื่อวิชา · ชื่อครู ชั้นเรียน และห้อง ยึดข้อมูลล่าสุด 1 ธ.ค. ในระบบ (ใช้ของ TRWIN เฉพาะที่ยังไม่มี)</div></div></div>
    <label class="btn"><input type="file" id="trwFiles" accept=".dbf,.DBF" multiple hidden>เลือกไฟล์ .dbf</label>
    ${names.length?`<div class="note">ไฟล์ที่เลือก: ${names.map(n=>`<b>${esc(n)}.dbf</b> (${F[n].rows.length} แถว)`).join(' · ')}</div>`:''}
    ${TRW.err?`<div class="warn bad"><span>${esc(TRW.err)}</span></div>`:''}`;
  if(R){h+=`<div class="tiles"><div class="tile"><span>ครูในไฟล์</span><b>${R.list.length}</b><small>มีคาบสอน · ${R.lessons} ช่อง</small></div>
      <div class="tile"><span>ครูที่ตารางเปลี่ยน</span><b>${R.changed.length}</b><small>เทียบกับข้อมูลในระบบตอนนี้</small></div>
      <div class="tile"><span>ครูใหม่</span><b>${R.added.length}</b><small>${R.added.map(t=>esc(t.name)).join(', ')||'–'}</small></div>
      <div class="tile"><span>ชื่อวิชา / ห้อง</span><b>${Object.keys(R.subjects).length}</b><small>วิชา · ${Object.keys(R.rooms).length} ห้อง</small></div></div>
      ${R.changed.length?`<details><summary>ดูรายชื่อครูที่ตารางเปลี่ยน (${R.changed.length})</summary><div class="note">${R.changed.map(c=>`${esc(c.t.id)} ${esc(c.t.name)} <span class="code">+${c.plus} / −${c.minus}</span>`).join(' · ')}</div></details>`:''}
      ${R.gone.length?`<div class="warn"><span>ครูที่มีในระบบแต่ไม่มีในไฟล์ (ตารางของคนเหล่านี้จะหายไป): ${R.gone.map(t=>esc(t.name)).join(', ')}</span></div>`:''}
      <div class="row"><button class="btn primary" id="trwGo">ใช้ตารางจาก TRWIN แทนข้อมูลในระบบ</button><span class="note">กดเลิกทำ (Ctrl+Z) ได้ · การตั้งค่า การลา สอนแทน ยังอยู่ครบ</span></div>
      <label class="check"><input type="checkbox" id="trwNat" checked> คงคาบสอนร่วมของครูต่างชาติ (ENG1, ENG2) จากข้อมูลเดิม เพราะ TRWIN ไม่ได้บันทึกไว้</label>`;}
  return h+'</div>';}
{const _sh=schoolHTML;schoolHTML=function(){return _sh()+trwinHTML();};}
document.addEventListener('change',async e=>{if(e.target.id!=='trwFiles')return;TRW.err='';
  for(const f of e.target.files){const n=f.name.replace(/\.dbf$/i,'').toLowerCase();try{TRW.files[n]=dbfParse(await f.arrayBuffer());}catch(err){TRW.err=`อ่านไฟล์ ${f.name} ไม่ได้`;}}
  try{TRW.res=TRW.files.teach?trwinBuild(TRW.files):null;if(!TRW.files.teach)TRW.err=TRW.err||'ยังไม่มีไฟล์ teach.dbf';}catch(err){TRW.err=err.message;TRW.res=null;}
  render();});
document.addEventListener('click',e=>{if(!e.target.closest('#trwGo')||!TRW.res)return;const R=TRW.res,kn=$('#trwNat')?$('#trwNat').checked:true;
  const term=settings().term||'';
  ask('ใช้ตารางจาก TRWIN?',`ครูและคาบสอนทั้งหมดจะถูกแทนที่ด้วยข้อมูลจากไฟล์ (${R.list.length} ครู) ตารางที่เปลี่ยน ${R.changed.length} คน`,()=>mutate(()=>{DB=trwinApply(R,{term,date:new Date().toISOString(),keepNative:kn});TRW.res=null;TRW.files={};return`นำเข้าจาก TRWIN แล้ว · ครู ${DB.teachers.length} คน${R.keptNative?` · คงคาบสอนร่วมครูต่างชาติ ${R.keptNative} คาบ`:''}`;}));});
