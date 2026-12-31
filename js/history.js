/* ---------- ประวัติการแก้ไข + เทียบเวอร์ชัน ----------
   ทุกครั้งที่บันทึกขึ้นระบบ จะเก็บรายการที่แก้ (ข้อความจากแต่ละการแก้ไข) ลง timetable_log พร้อมผู้แก้และเลขเวอร์ชัน
   ฐานข้อมูลเก็บสำเนาตารางก่อนบันทึกทุกครั้ง (timetable_history, 200 เวอร์ชันล่าสุด) → เลือก 2 เวอร์ชันมาเทียบ หรือกู้คืนได้ */
const LOGQ=[];
{const _m=mutate;mutate=function(fn){return _m(()=>{const r=fn();if(typeof r==='string'&&r)LOGQ.push(r);return r;});};}
{const _u=undo;undo=function(){const n=UNDO.length;_u();if(UNDO.length<n)LOGQ.push('เลิกทำ');};}
{const _r=redo;redo=function(){const n=REDO.length;_r();if(REDO.length<n)LOGQ.push('ทำซ้ำ');};}
{const _s=save;save=async function(force){const q=LOGQ.splice(0);const before=CL.ver;await _s(force);
  if(CL.ver>before&&q.length&&CL.user){const msg=[...new Set(q)].slice(0,40).join(' · ').slice(0,1500);
    try{await SB.from('timetable_log').insert({id:TERM,email:CL.user.email,version:CL.ver,msg});}catch(e){}HS.log=null;}
  else if(CL.ver===before)LOGQ.unshift(...q);};}
const HS={rows:null,log:null,loading:false,a:'',b:'',diff:null,err:''};
async function hsLoad(){if(HS.loading||typeof SB==='undefined'||!SB)return;HS.loading=true;
  const [h,l]=await Promise.all([SB.from('timetable_history').select('hid,version,saved_at,saved_by_email').eq('id',TERM).order('hid',{ascending:false}).limit(200),
    SB.from('timetable_log').select('version,at,email,msg').eq('id',TERM).order('lid',{ascending:false}).limit(500)]);
  HS.loading=false;if(h.error){HS.err=h.error.message;HS.rows=[];}else HS.rows=h.data;HS.log=l.data||[];render();}
async function hsData(k){if(k==='cur')return DB;const {data,error}=await SB.from('timetable_history').select('data').eq('hid',+k).single();if(error)throw error;return finishDB(data.data);}
const lsig=L=>[L.type,L.code||L.act||'',L.cls||'',L.room||'',[...(L.tids||[])].sort().join('+'),L.d,L.p].join('|');
const lname=(A,L)=>{const T=u=>{const t=A.teachers.find(x=>x.uid===u);return t?(typeof tShort==='function'?tShort(t):t.name):u;};return`${L.type==='act'?L.act:L.code}${L.cls?' ม.'+L.cls:''}${L.room?' ห้อง '+L.room:''} · ${(L.tids||[]).map(T).join(', ')}`;};
const slot=L=>`${DAYS[L.d]} คาบ ${L.p+1}`;
function hsDiff(A,B){const mA=new Map(A.lessons.map(L=>[L.id,L])),mB=new Map(B.lessons.map(L=>[L.id,L]));const add=[],del=[],mov=[],chg=[];
  B.lessons.forEach(L=>{const o=mA.get(L.id);if(!o)add.push(L);else if(lsig(o)!==lsig(L)){if((o.d!==L.d||o.p!==L.p)&&lsig({...o,d:L.d,p:L.p})===lsig(L))mov.push([o,L]);else chg.push([o,L]);}});
  A.lessons.forEach(L=>{if(!mB.has(L.id))del.push(L);});
  /* คาบที่ถูกลบแล้วเพิ่มใหม่ด้วยรหัสต่างกันแต่เนื้อหาเดียวกัน = ไม่เปลี่ยน */
  const key=L=>lsig(L);const ks=new Map();del.forEach(L=>ks.set(key(L),(ks.get(key(L))||0)+1));
  const add2=add.filter(L=>{const k=key(L);if(ks.get(k)>0){ks.set(k,ks.get(k)-1);return false;}return true;});
  const used=new Map();add.filter(L=>!add2.includes(L)).forEach(L=>used.set(key(L),(used.get(key(L))||0)+1));
  const del2=del.filter(L=>{const k=key(L);if(used.get(k)>0){used.set(k,used.get(k)-1);return false;}return true;});
  const tA=new Set(A.teachers.map(t=>t.uid)),tB=new Set(B.teachers.map(t=>t.uid));
  const pn=X=>(X.pending||[]).reduce((a,P)=>a+(+P.n||0),0);
  const who={};const bump=(D,L)=>(L.tids||[]).forEach(u=>{const t=D.teachers.find(x=>x.uid===u);const k=t?t.code+' '+t.name:u;who[k]=(who[k]||0)+1;});
  add2.forEach(L=>bump(B,L));del2.forEach(L=>bump(A,L));mov.forEach(([o,L])=>bump(B,L));chg.forEach(([o,L])=>{bump(A,o);bump(B,L);});
  return{add:add2,del:del2,mov,chg,tAdd:B.teachers.filter(t=>!tA.has(t.uid)),tDel:A.teachers.filter(t=>!tB.has(t.uid)),pend:[pn(A),pn(B)],n:[A.lessons.length,B.lessons.length],who,A,B};}
function hsLabel(k){if(k==='cur')return`ปัจจุบัน (เวอร์ชัน ${CL.ver})`;const r=(HS.rows||[]).find(x=>String(x.hid)===String(k));return r?`เวอร์ชัน ${r.version} · ${new Date(r.saved_at).toLocaleString('th-TH',{dateStyle:'short',timeStyle:'short'})}`:k;}
function histHTML(){
  if(typeof CL==='undefined'||!CL.on)return'<div class="sheet"><h2>ประวัติการแก้ไข</h2><div class="note">ต้องเชื่อมต่อฐานข้อมูลออนไลน์ก่อน</div></div>';
  if(!CL.user||!CL.role)return'<div class="sheet"><h2>ประวัติการแก้ไข</h2><div class="warn"><span>เข้าสู่ระบบด้วยบัญชีที่ผู้ดูแลระบบเพิ่มไว้ จึงจะดูประวัติได้</span></div></div>';
  if(!HS.rows&&!HS.loading)hsLoad();
  const rows=HS.rows||[],logs=HS.log||[],byV={};logs.forEach(l=>(byV[l.version]??=[]).push(l));
  const opts=sel=>`<option value="cur" ${sel==='cur'?'selected':''}>${hsLabel('cur')}</option>`+rows.map(r=>`<option value="${r.hid}" ${String(r.hid)===String(sel)?'selected':''}>${esc(hsLabel(r.hid))} · ${esc((r.saved_by_email||'').split('@')[0])}</option>`).join('');
  if(!HS.a&&rows[0])HS.a=String(rows[0].hid);if(!HS.b)HS.b='cur';
  const D=HS.diff;
  const list=(arr,f)=>arr.length?`<ul class="hlist">${arr.slice(0,200).map(f).join('')}</ul>${arr.length>200?`<div class="note">… อีก ${arr.length-200} รายการ</div>`:''}`:'<div class="note">ไม่มี</div>';
  const diffH=D?`<div class="sheet"><div class="sheet-head"><div><h2>ผลการเทียบ</h2><div class="meta">${esc(hsLabel(HS.a))} → ${esc(hsLabel(HS.b))} · คาบในตาราง ${D.n[0]} → ${D.n[1]} · คาบรอลงในถาด ${D.pend[0]} → ${D.pend[1]}</div></div></div>
      <div class="kpis">${[['เพิ่ม',D.add.length,'ok'],['ลบ',D.del.length,'bad'],['ย้ายวัน/คาบ',D.mov.length,'info'],['เปลี่ยนครู/ห้อง/วิชา',D.chg.length,'wait'],['ครูเพิ่ม/ออก',D.tAdd.length+D.tDel.length,'']].map(([l,n,k])=>`<div class="kpi ${k}"><b>${n}</b><span>${l}</span></div>`).join('')}</div>
      ${Object.keys(D.who).length?`<h3>ครูที่ได้รับผลกระทบ (${Object.keys(D.who).length} คน)</h3><div class="chips">${Object.entries(D.who).sort((a,b)=>b[1]-a[1]).map(([k,n])=>`<span class="chip">${esc(k)} <span class="code">${n}</span></span>`).join('')}</div>`:''}
      <details open><summary><b>ย้ายวัน/คาบ (${D.mov.length})</b></summary>${list(D.mov,([o,L])=>`<li>${esc(lname(D.B,L))}: ${slot(o)} → <b>${slot(L)}</b></li>`)}</details>
      <details open><summary><b>เปลี่ยนครู/ห้อง/วิชา (${D.chg.length})</b></summary>${list(D.chg,([o,L])=>`<li>${slot(o)}: ${esc(lname(D.A,o))} → <b>${esc(lname(D.B,L))}</b>${o.d!==L.d||o.p!==L.p?' ('+slot(L)+')':''}</li>`)}</details>
      <details><summary><b>เพิ่ม (${D.add.length})</b></summary>${list(D.add,L=>`<li>${slot(L)} · ${esc(lname(D.B,L))}</li>`)}</details>
      <details><summary><b>ลบ (${D.del.length})</b></summary>${list(D.del,L=>`<li>${slot(L)} · ${esc(lname(D.A,L))}</li>`)}</details>
      ${D.tAdd.length||D.tDel.length?`<details><summary><b>ครูเพิ่ม/ออก</b></summary>${list([...D.tAdd.map(t=>'+ '+t.code+' '+t.name),...D.tDel.map(t=>'− '+t.code+' '+t.name)],x=>`<li>${esc(x)}</li>`)}</details>`:''}</div>`:'';
  return`<div class="sheet"><div class="sheet-head"><div><h2>เทียบเวอร์ชัน</h2><div class="meta">${esc(termLabel?termLabel(TERM):TERM)} · ระบบเก็บสำเนาก่อนบันทึกทุกครั้ง 200 เวอร์ชันล่าสุด</div></div></div>
      <div class="row"><div class="field"><label for="hsA">ฉบับก่อน</label><select class="sel" id="hsA">${opts(HS.a)}</select></div><span style="align-self:end;padding-bottom:8px">→</span>
      <div class="field"><label for="hsB">ฉบับหลัง</label><select class="sel" id="hsB">${opts(HS.b)}</select></div>
      <button class="btn primary" data-hs="cmp">เทียบ</button><button class="btn ghost" data-hs="reload">โหลดใหม่</button></div>
      ${HS.err?`<div class="warn bad"><span>${esc(HS.err)}</span></div>`:''}</div>${diffH}
    <div class="sheet"><div class="sheet-head"><div><h2>ประวัติการแก้ไข</h2><div class="meta">ใคร แก้อะไร เมื่อไร · รายละเอียดเริ่มบันทึกตั้งแต่เวอร์ชัน 2.10.0</div></div></div>
      ${HS.loading&&!HS.rows?'<div class="note">กำลังโหลด…</div>':`<table class="dt"><thead><tr><th style="width:90px">เวอร์ชัน</th><th style="width:150px">เวลา</th><th style="width:170px">ผู้แก้ไข</th><th>รายการที่แก้</th><th></th></tr></thead><tbody>
      <tr><td><b>${CL.ver}</b> (ปัจจุบัน)</td><td>${CL.meta&&CL.meta.updated_at?new Date(CL.meta.updated_at).toLocaleString('th-TH',{dateStyle:'short',timeStyle:'short'}):''}</td><td>${esc((CL.meta&&CL.meta.updated_by_email)||'')}</td><td>${(byV[CL.ver]||[]).map(l=>esc(l.msg)).join('<br>')||'<span class="note">–</span>'}</td><td></td></tr>
      ${rows.map(r=>{const nx=r.version+0;return`<tr><td>${r.version}</td><td>${new Date(r.saved_at).toLocaleString('th-TH',{dateStyle:'short',timeStyle:'short'})}</td><td>${esc(r.saved_by_email||'')}</td><td>${(byV[nx]||[]).map(l=>esc(l.msg)).join('<br>')||'<span class="note">–</span>'}</td>
        <td class="act"><button class="btn sm ghost" data-hs-cmp="${r.hid}">เทียบกับปัจจุบัน</button>${canEdit()?`<button class="btn sm ghost" data-hs-rest="${r.hid}" data-v="${r.version}">กู้คืน</button>`:''}</td></tr>`;}).join('')}</tbody></table>`}</div>`;}
async function hsCompare(){try{toast('กำลังเทียบ…');const [A,B]=await Promise.all([hsData(HS.a),hsData(HS.b)]);HS.diff=hsDiff(A,B);HS.err='';}catch(e){HS.err='โหลดเวอร์ชันไม่สำเร็จ: '+(e.message||e);}render();}
document.addEventListener('change',e=>{if(V.view!=='hist')return;if(e.target.id==='hsA'){HS.a=e.target.value;HS.diff=null;}if(e.target.id==='hsB'){HS.b=e.target.value;HS.diff=null;}});
document.addEventListener('click',e=>{if(V.view!=='hist')return;const b=e.target.closest('button');if(!b)return;const D=b.dataset;
  if(D.hs==='cmp')return hsCompare();
  if(D.hs==='reload'){HS.rows=null;HS.log=null;return render();}
  if(D.hsCmp){HS.a=D.hsCmp;HS.b='cur';return hsCompare();}
  if(D.hsRest){return askDel(`กู้คืนเวอร์ชัน ${D.v}?`,'ตารางปัจจุบันจะถูกแทนที่ด้วยเวอร์ชันนี้ (ยังย้อนกลับได้ด้วย เลิกทำ หรือกู้คืนจากประวัติอีกครั้ง)',async()=>{
    const {data,error}=await SB.from('timetable_history').select('data,version').eq('hid',+D.hsRest).single();if(error)return toast('โหลดเวอร์ชันนี้ไม่สำเร็จ');
    mutate(()=>{DB=finishDB(data.data);return`กู้คืนเวอร์ชัน ${data.version}`;});HS.rows=null;});}});
TITLES.hist='ประวัติการแก้ไข / เทียบเวอร์ชัน';
{const _rv=renderView;renderView=function(){if(V.view!=='hist')return _rv();$('#picker').innerHTML='';$('#view').innerHTML=histHTML();};}
{const _rp=renderPicker;renderPicker=function(){if(V.view==='hist'){$('#picker').innerHTML='';return;}return _rp();};}
{const nb=document.querySelector('#nav [data-view="sub"]');if(nb)nb.insertAdjacentHTML('afterend','<button data-view="hist"><svg class="ni" viewBox="0 0 24 24" aria-hidden="true"><path d="M3 12a9 9 0 1 0 3-6.7L3 8"/><path d="M3 3v5h5M12 7v5l3 2"/></svg><span>ประวัติ / เทียบเวอร์ชัน</span></button>');}
