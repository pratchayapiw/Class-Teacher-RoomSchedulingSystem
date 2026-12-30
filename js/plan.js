/* ---------- จัดตาราง: one screen that links a teacher's timetable with the class and room timetables ----------
   every grid is editable (drag to move / swap, tap to add or edit); all three redraw together and changes
   are saved online straight away, so everyone who has the site open sees them within a second or two */
function planLinks(){const t=TU(V.t);const Ls=t?DB.lessons.filter(L=>L.type==='subj'&&L.tids.includes(t.uid)):[];
  const cls=[...new Set(Ls.map(L=>L.cls).filter(Boolean))].sort(sortCls),rooms=[...new Set(Ls.map(L=>L.room).filter(Boolean))].sort(numSort);
  return{cls,rooms};}
function planHTML(){const t=TU(V.t);if(!t)return'<div class="sheet"><p class="note">ยังไม่มีครูในระบบ</p></div>';
  const {cls,rooms}=planLinks();
  if(!V.c||!DB.classes.some(c=>c.id===V.c))V.c=cls[0]||DB.classes.map(c=>c.id).sort(sortCls)[0]||'';
  if(!V.r||!DB.rooms.some(r=>r.id===V.r))V.r=rooms[0]||DB.rooms.map(r=>r.id).sort(numSort)[0]||'';
  const fT=L=>L.tids.includes(t.uid),fC=L=>inClass(L,V.c),fR=L=>L.type==='subj'&&L.room===V.r;
  const cnt=f=>DB.lessons.filter(L=>f(L)&&L.type==='subj').length;
  const others=(list,cur,all,attr,lab)=>`<select class="sel sm" data-plan-pick="${attr}" aria-label="เลือก${lab}อื่น"><option value="">${lab}อื่น…</option>${all.filter(x=>!list.includes(x)).map(x=>`<option value="${esc(x)}" ${x===cur?'selected':''}>${esc(lab==='ห้อง'?x:'ม.'+x)}</option>`).join('')}</select>`;
  const rt=`<div class="rtbar"><span class="dot ${CL&&CL.on?(CL.editor?'live':'view'):'off'}"></span><b>${CL&&CL.on?(CL.editor?'แก้ไขแบบเรียลไทม์':'ดูแบบเรียลไทม์'):'ทำงานในเครื่องนี้'}</b>
    <span>${CL&&CL.on?(CL.editor?'ลากคาบในตารางใดก็ได้ อีก 2 ตารางเปลี่ยนตาม และบันทึกขึ้นระบบอัตโนมัติ คนอื่นเห็นทันที':'เข้าสู่ระบบด้วยบัญชีผู้แก้ไขเพื่อแก้ไข · ตารางจะอัปเดตเองเมื่อมีคนแก้'):'ยังไม่ได้เชื่อมฐานข้อมูล'}</span><span class="spacer"></span><span id="presence" class="note">${presenceText()}</span></div>`;
  return rt+`<div class="sheet planpane" data-pane="teacher"><div class="sheet-head"><div><h2><span class="code">${esc(t.code)}</span>${esc(t.name)}</h2>
      <div class="meta">ตารางสอน · ${esc(posOf(t))}${tDept(t)?' · '+esc(tDept(t)):''} · ${cnt(fT)} คาบสอน · แตะคาบครั้งแรกเพื่อเปิดตารางเรียนและห้องของคาบนั้นด้านล่าง แตะซ้ำเพื่อแก้ไข</div></div></div>${grid(fT,'teacher')}</div>
    <div class="sheet planpane" data-pane="class"><div class="sheet-head"><div><h2>ตารางเรียน ม.${esc(V.c)}</h2><div class="meta">ห้องประจำ ${esc((DB.classes.find(c=>c.id===V.c)||{}).room||'–')} · ${cnt(fC)} คาบ</div></div>
      <div class="chips">${cls.map(c=>`<button class="chip" data-plan-c="${esc(c)}" aria-pressed="${c===V.c}">${esc(c)}</button>`).join('')}${others(cls,V.c,DB.classes.map(c=>c.id).sort(sortCls),'c','ชั้น')}</div></div>${grid(fC,'class')}</div>
    <div class="sheet planpane" data-pane="room"><div class="sheet-head"><div><h2>ตารางการใช้ห้อง ${esc(V.r)}</h2><div class="meta">${esc((DB.rooms.find(r=>r.id===V.r)||{}).note||'')} · ใช้ ${cnt(fR)} คาบ</div></div>
      <div class="chips">${rooms.map(r=>`<button class="chip" data-plan-r="${esc(r)}" aria-pressed="${r===V.r}">${esc(r)}</button>`).join('')}${others(rooms,V.r,DB.rooms.map(r=>r.id).sort(numSort),'r','ห้อง')}</div></div>${grid(fR,'room')}</div>`;}
{const _rp=renderPicker;renderPicker=function(){if(V.view!=='plan')return _rp();if(!TU(V.t))V.t=tSorted()[0]?.uid||'';$('#picker').innerHTML=teacherPickerHTML('data-pick-t',u=>u===V.t).replace('class="qscope"',`class="qscope${V.dept?'':' compact'}"`);};}
{const _rv=renderView;renderView=function(){if(V.view!=='plan')return _rv();$('#view').innerHTML=planHTML();};}
/* first tap on a lesson in the teacher grid links the class and room panes to it; a second tap edits it */
document.getElementById('view').addEventListener('click',e=>{if(V.view!=='plan'||MOVE)return;
  const b=e.target.closest('[data-plan-c],[data-plan-r]');if(b){if(b.dataset.planC){V.c=b.dataset.planC;V.tray='class';}else{V.r=b.dataset.planR;V.tray='room';}V.place=null;render();return;}
  const chip=e.target.closest('[data-pane="teacher"] .lz');if(!chip)return;const L=LB(chip.dataset.lid);if(!L||L.type!=='subj')return;
  if((L.cls&&L.cls!==V.c)||(L.room&&L.room!==V.r)){e.stopImmediatePropagation();V.c=L.cls||V.c;V.r=L.room||V.r;V.hl=L.id;render();}},true);
document.addEventListener('change',e=>{const s=e.target.closest('[data-plan-pick]');if(!s||!s.value)return;if(s.dataset.planPick==='c'){V.c=s.value;V.tray='class';}else{V.r=s.value;V.tray='room';}V.place=null;render();});
/* hovering a lesson highlights the same lesson in the other grids */
document.getElementById('view').addEventListener('mouseover',e=>{if(V.view!=='plan')return;const c=e.target.closest('.lz');const id=c&&c.dataset.lid;
  if(id===PLAN_HL)return;PLAN_HL=id;document.querySelectorAll('#view .lz.hl').forEach(x=>x.classList.remove('hl'));if(id)document.querySelectorAll(`#view .lz[data-lid="${id}"]`).forEach(x=>x.classList.add('hl'));});
let PLAN_HL=null;
AFTER.push(()=>{if(V.view!=='plan'||!V.hl)return;document.querySelectorAll(`#view .lz[data-lid="${V.hl}"]`).forEach(x=>x.classList.add('hl'));V.hl=null;});

/* --- who else has the timetable open (Supabase realtime presence) --- */
const PRES={ch:null,list:[]};
function presenceText(){if(!PRES.list.length)return'';const ed=PRES.list.filter(p=>p.editor),n=PRES.list.length;
  return`ออนไลน์ ${n} คน${ed.length?` · ผู้แก้ไข: ${[...new Set(ed.map(p=>p.name))].join(', ')}`:''}`;}
function presenceJoin(){if(PRES.ch||typeof SB==='undefined'||!SB)return;
  PRES.ch=SB.channel('online-'+TERM,{config:{presence:{key:Math.random().toString(36).slice(2)}}});
  if(typeof PRES.ch.presenceState!=='function')return;PRES.ch.on('presence',{event:'sync'},()=>{const st=PRES.ch.presenceState();PRES.list=Object.values(st).map(a=>a[0]).filter(Boolean);const el=document.getElementById('presence');if(el)el.textContent=presenceText();})
    .subscribe(s=>{if(s==='SUBSCRIBED')presenceTrack();});}
function presenceTrack(){if(!PRES.ch||typeof PRES.ch.track!=='function')return;PRES.ch.track({name:(CL.user&&CL.user.email||'ผู้ชม').split('@')[0],editor:!!CL.editor}).catch(()=>{});}
let presWho='';AFTER.push(()=>{presenceJoin();const w=(CL.user&&CL.user.email||'')+CL.editor;if(PRES.ch&&w!==presWho){presWho=w;presenceTrack();}});
