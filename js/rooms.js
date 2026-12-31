/* ---------- ห้องประจำ / ห้องเรียน ----------
   ห้องประจำ (classes[].room)  = ห้องที่ชั้นนั้นใช้เรียนเป็นหลัก เช่น ม.1/1 → 421
   ห้องเรียน (lessons[].room)  = ห้องที่ใช้จริงในคาบนั้น อาจต้องย้ายไป เช่น พ21103 → โรงยิม1 */
const homeRoom=c=>(DB.classes.find(x=>x.id===c)||{}).room||'';
const isAway=L=>!!(L&&L.type==='subj'&&L.cls&&L.room&&homeRoom(L.cls)&&L.room!==homeRoom(L.cls));
/* พิมพ์ชื่อย่อ เช่น "โรงยิม" แล้วมีห้องเดียวที่ตรง → ใช้ชื่อในระบบ (กันห้องซ้ำสองชื่อ) */
function roomName(v){v=String(v||'').trim();if(!v||DB.rooms.some(r=>r.id===v))return v;const m=DB.rooms.filter(r=>r.id.startsWith(v)&&!/^\d/.test(v));return m.length===1?m[0].id:v;}
/* ห้องเรียนของวิชา: ที่ระบุไว้ → ห้องที่วิชานี้ของชั้นนี้ใช้อยู่ → ห้องพิเศษที่วิชานี้ใช้กับทุกชั้น → ห้องประจำ */
function lessonRoom(code,cls,given){const g=roomName(given);if(g)return g;const S=DB.lessons.filter(L=>L.type==='subj'&&L.code===code&&L.room);
  const top=a=>{const n={};a.forEach(L=>n[L.room]=(n[L.room]||0)+1);return(Object.entries(n).sort((x,y)=>y[1]-x[1])[0]||[''])[0];};
  const own=S.filter(L=>L.cls===cls);if(own.length)return top(own);
  if(S.length&&S.every(isAway)&&new Set(S.map(L=>L.room)).size===1)return S[0].room;return homeRoom(cls);}
function edRoomHint(v){const h=v.cls?homeRoom(v.cls):'';const a=$('#edHome'),b=$('#edRoomHint');if(!a||!b)return;a.textContent=h?`ห้องประจำ ${h}`:'';
  const known=!v.room||DB.rooms.some(r=>r.id===v.room);b.textContent=!known?'ห้องใหม่ จะถูกเพิ่มในรายชื่อห้อง':h&&v.room&&v.room!==h?'ย้ายไปเรียน ไม่ใช่ห้องประจำ':h&&v.room===h?'เรียนที่ห้องประจำ':'';}
/* เลือกรหัสวิชาแล้ว ห้องเรียนเปลี่ยนตามวิชา ถ้ายังไม่ได้แก้เอง */
document.addEventListener('change',e=>{if(e.target.id==='edCode'&&ED&&!ED.id){const c=$('#edCls').value.trim(),r=$('#edRoom');if(c&&(!r.value||r.value===homeRoom(c)||r.value===ED.autoRoom)){r.value=ED.autoRoom=lessonRoom(e.target.value.trim(),c);edRefresh();}}
  if(e.target.id==='plRoom'){const P=placeItem();if(P){V.placeRoom={id:P.id,room:roomName(e.target.value)||homeRoom(P.cls)};render();}}});
document.addEventListener('click',e=>{if(e.target.closest('[data-homeroom]')){const P=placeItem();if(P){V.placeRoom={id:P.id,room:homeRoom(P.cls)};render();}}});
