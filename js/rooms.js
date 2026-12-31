/* ---------- ห้องประจำ / ห้องเรียน ----------
   ห้องประจำ (classes[].room)  = ห้องที่ชั้นนั้นใช้เรียนเป็นหลัก เช่น ม.1/1 → 421
   ห้องเรียน (lessons[].room)  = ห้องที่ใช้จริงในคาบนั้น อาจต้องย้ายไป เช่น พ21103 → โรงยิม1 */
const homeRoom=c=>(DB.classes.find(x=>x.id===c)||{}).room||'';
const isAway=L=>!!(L&&L.type==='subj'&&L.cls&&L.room&&homeRoom(L.cls)&&L.room!==homeRoom(L.cls));
/* พิมพ์ชื่อย่อ เช่น "โรงยิม" แล้วมีห้องเดียวที่ตรง → ใช้ชื่อในระบบ (กันห้องซ้ำสองชื่อ) */
function roomName(v){v=String(v||'').trim();if(!v||DB.rooms.some(r=>r.id===v))return v;const m=DB.rooms.filter(r=>r.id.startsWith(v)&&!/^\d/.test(v));return m.length===1?m[0].id:v;}
/* ห้องเรียนของวิชา: ที่ระบุในแบบสำรวจ → ห้องที่วิชานี้ของชั้นนี้ลงตารางไว้แล้ว → ตารางห้องเรียนรายวิชา → ห้องประจำ */
function lessonRoom(code,cls,given){const g=roomName(given);if(g)return g;const S=DB.lessons.filter(L=>L.type==='subj'&&L.code===code&&L.room);
  const top=a=>{const n={};a.forEach(L=>n[L.room]=(n[L.room]||0)+1);return(Object.entries(n).sort((x,y)=>y[1]-x[1])[0]||[''])[0];};
  const own=S.filter(L=>L.cls===cls);if(own.length)return top(own);
return tableRoom(code,cls)||homeRoom(cls);}
function edRoomHint(v){const h=v.cls?homeRoom(v.cls):'';const a=$('#edHome'),b=$('#edRoomHint');if(!a||!b)return;a.textContent=h?`ห้องประจำ ${h}`:'';
  const known=!v.room||DB.rooms.some(r=>r.id===v.room);b.textContent=!known?'ห้องใหม่ จะถูกเพิ่มในรายชื่อห้อง':h&&v.room&&v.room!==h?'ย้ายไปเรียน ไม่ใช่ห้องประจำ':h&&v.room===h?'เรียนที่ห้องประจำ':'';}
/* เลือกรหัสวิชาแล้ว ห้องเรียนเปลี่ยนตามวิชา ถ้ายังไม่ได้แก้เอง */
document.addEventListener('change',e=>{if(e.target.id==='edCode'&&ED&&!ED.id){const c=$('#edCls').value.trim(),r=$('#edRoom');if(c&&(!r.value||r.value===homeRoom(c)||r.value===ED.autoRoom)){r.value=ED.autoRoom=lessonRoom(e.target.value.trim(),c);edRefresh();}}
  if(e.target.id==='plRoom'){const P=placeItem();if(P){V.placeRoom={id:P.id,room:roomName(e.target.value)||homeRoom(P.cls)};render();}}});
document.addEventListener('click',e=>{if(e.target.closest('[data-homeroom]')){const P=placeItem();if(P){V.placeRoom={id:P.id,room:homeRoom(P.cls)};render();}}});
/* ---------- ตั้งค่าระบบ → ห้องเรียนรายวิชา: รหัสวิชา · ชื่อวิชา · ห้องเรียน ----------
   เก็บใน settings.subjRooms (ติดไปทุกภาคเรียนที่สร้างต่อ) · ยังไม่แก้ = ใช้ ROOM_DEFAULT */
const roomTable=()=>settings().subjRooms||(typeof ROOM_DEFAULT!=='undefined'?ROOM_DEFAULT:[]);
/* แถวที่ระบุชั้นมาก่อนแถว "ทุกชั้น" */
function tableRoom(code,cls){const R=roomTable().filter(r=>r[0]===code&&r[2]);const b=baseCls(cls);
  const hit=R.find(r=>r[1]&&parseCls(r[1]).some(c=>c===cls||c===b))||R.find(r=>!r[1]);return hit?hit[2]:'';}
const roomSubjName=c=>subjTitle(c)&&!/ · /.test(subjTitle(c))?subjTitle(c):(typeof ROOM_NAMES!=='undefined'&&ROOM_NAMES[c])||subjTitle(c)||'';
const RM_GRP=[['ว','วิทยาศาสตร์ / คอมพิวเตอร์'],['พ','พลศึกษา'],['จ','จีน'],['ญ','ญี่ปุ่น'],['ค','คณิตศาสตร์'],['','อื่น ๆ']];
const rmGrp=c=>{const g=RM_GRP.find(x=>x[0]&&x[0]===c[0]);return g?g[0]:'';};
function roomEdit(fn){return mutate(()=>{const S=settings();if(!S.subjRooms)S.subjRooms=JSON.parse(JSON.stringify(ROOM_DEFAULT));return fn(S.subjRooms);});}
function subroomHTML(){const T=roomTable(),cur=(String(TERM_SEL).match(/-(\d)$/)||[])[1]||'2';V.rmT=V.rmT||cur;const odd=V.rmT==='1',q=(V.rmQ||'').trim().toLowerCase();
  const rows=T.map((r,i)=>({r,i})).filter(({r})=>!r[0]||(/\d$/.test(r[0])?(+r[0].slice(-1)%2===1)===odd:true)).filter(({r})=>!q||(r.join(' ')+' '+roomSubjName(r[0])).toLowerCase().includes(q));
  const cell=({r,i})=>`<tr><td><input data-rm="${i}" data-rf="0" list="dlCode" value="${esc(r[0])}" placeholder="พ21103" aria-label="รหัสวิชา"></td><td>${esc(roomSubjName(r[0]))||'<span class="note">–</span>'}${r[1]?`<small class="rmc">เฉพาะ ${esc(r[1])}</small>`:''}</td><td><input data-rm="${i}" data-rf="2" list="dlRoom" value="${esc(r[2])}" placeholder="โรงยิม1" aria-label="ห้องเรียน ${esc(r[0])}"></td><td><input data-rm="${i}" data-rf="1" value="${esc(r[1])}" placeholder="ทุกชั้น" aria-label="เฉพาะชั้น ${esc(r[0])}"></td><td class="act"><button class="btn sm ghost" data-rmdel="${i}" aria-label="ลบ ${esc(r[0])}">×</button></td></tr>`;
  return`<div class="sheet"><div class="sheet-head"><div><h2>ห้องเรียนรายวิชา</h2><div class="meta">วิชาที่ไม่ได้เรียนที่ห้องประจำ · วิชาที่ไม่อยู่ในรายการนี้ใช้ห้องประจำของชั้น</div></div><button class="btn primary sm" data-rmadd>+ เพิ่มวิชา</button></div>
    <div class="row"><div class="seg2">${[['1','ภาคเรียนที่ 1'],['2','ภาคเรียนที่ 2']].map(([k,l])=>`<button data-rmt="${k}" aria-selected="${k===V.rmT}">${l}</button>`).join('')}</div><input id="rmQ" type="search" placeholder="ค้นหารหัส ชื่อวิชา หรือห้อง" value="${esc(V.rmQ||'')}" aria-label="ค้นหา"></div>
    ${RM_GRP.map(([g,l])=>{const a=rows.filter(x=>rmGrp(x.r[0]||' ')===g).sort((x,y)=>numSort(x.r[0],y.r[0]));return a.length?`<h3>${l} <span class="note">${a.length}</span></h3><div class="tt-wrap" style="border:0"><table class="dt rmt"><thead><tr><th>รหัสวิชา</th><th>ชื่อวิชา</th><th>ห้องเรียน</th><th>เฉพาะชั้น</th><th></th></tr></thead><tbody>${a.map(cell).join('')}</tbody></table></div>`:'';}).join('')||'<p class="note">ไม่พบ</p>'}
    <div class="note">ใช้กับคาบที่วางใหม่ คาบที่ลงตารางแล้วไม่เปลี่ยน · ถ้าแบบสำรวจระบุห้องเรียนไว้ ระบบใช้ห้องในแบบสำรวจก่อน</div>
    ${settings().subjRooms?'<button class="btn sm ghost" data-rmreset>คืนค่าเริ่มต้น</button>':''}</div>`;}
document.addEventListener('change',e=>{const t=e.target;if(t.dataset.rm===undefined||!inTab('subroom'))return;const i=+t.dataset.rm,f=+t.dataset.rf;let v=t.value.trim();
  if(f===0)v=v.split(/\s+/)[0];if(f===2)v=roomName(v);if(f===1&&v&&!parseCls(v).length){toast('เขียนชั้นแบบ ม.4/1Sci หรือ ม.1/1-1/8');return render();}
  roomEdit(T=>{T[i][f]=v;if(f===2&&v)ensureCatalog({type:'subj',room:v});return`บันทึกห้องเรียนของ ${T[i][0]||'วิชาใหม่'} แล้ว`;});});
document.addEventListener('input',e=>{if(e.target.id!=='rmQ')return;V.rmQ=e.target.value;const p=e.target.selectionStart;render();const q=$('#rmQ');if(q){q.focus();q.setSelectionRange(p,p);}});
document.addEventListener('click',e=>{const b=e.target.closest('button');if(!b||!inTab('subroom'))return;const D=b.dataset;
  if(D.rmt){V.rmT=D.rmt;return render();}
  if(D.rmadd!==undefined){V.rmQ='';roomEdit(T=>{T.push(['','','']);return'เพิ่มแถวแล้ว ใส่รหัสวิชาและห้องเรียน';});const a=[...document.querySelectorAll('[data-rf="0"]')].find(x=>!x.value);if(a){a.scrollIntoView({block:'center'});a.focus();}return;}
  if(D.rmdel!==undefined){const i=+D.rmdel,r=roomTable()[i];return askDel(`ลบห้องเรียนของ ${r[0]||'แถวนี้'}?`,'วิชานี้จะกลับไปใช้ห้องประจำ',()=>roomEdit(T=>{T.splice(i,1);return'ลบแล้ว';}));}
  if(D.rmreset!==undefined)return askDel('คืนค่าห้องเรียนรายวิชาเริ่มต้น?','รายการที่แก้ไว้จะหายไป',()=>mutate(()=>{delete settings().subjRooms;return'คืนค่าเริ่มต้นแล้ว';}));});
