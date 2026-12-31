/* ---------- easy scheduling inside จัดตาราง: a tray of subjects still to place → tap one → tap a green slot ----------
   green = teacher, class and room are all free · grey = taken (hover to see why) */
document.body.insertAdjacentHTML('beforeend',`<dialog id="dlgAddS"><form class="dlg" id="asForm" method="dialog" novalidate>
  <div class="dlg-head"><div><h3>เพิ่มวิชาที่จะจัด</h3><div class="sub" id="asSub"></div></div><button type="button" class="x" data-as="close" aria-label="ปิด">×</button></div>
  <div class="field"><label for="asSubj">วิชา (พิมพ์รหัสหรือชื่อวิชา)</label><input id="asSubj" list="dlAsSubj" autocomplete="off" placeholder="เช่น อ23101 หรือ ภาษาอังกฤษ"><datalist id="dlAsSubj"></datalist><div class="hint" id="asSubjHint"></div></div>
  <div class="field"><span class="lbl">ชั้น (เลือกได้หลายห้อง)</span><div class="qscope"><label class="qbox"><svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="11" cy="11" r="7"/><path d="m20 20-3.5-3.5"/></svg><input class="pk-q" type="search" placeholder="พิมพ์ชั้น เช่น 3/4"><span class="qn"></span></label><div id="asCls"></div></div></div>
  <div class="field"><span class="lbl">จำนวนคาบต่อสัปดาห์ (ต่อห้อง)</span><div class="stepper"><button type="button" data-as="minus" aria-label="ลด">−</button><b id="asN">2</b><button type="button" data-as="plus" aria-label="เพิ่ม">+</button></div></div>
  <div class="field"><label for="asRoom">ห้องเรียน (เว้นว่าง = ห้องประจำของแต่ละชั้น)</label><input id="asRoom" list="dlRoom" autocomplete="off" placeholder="เช่น โรงยิม1"></div>
  <div class="field"><label for="asCo">ครูสอนร่วม (ถ้ามี)</label><input id="asCo" list="dlAsT" autocomplete="off" placeholder="พิมพ์ชื่อครู เช่น ENG1"><datalist id="dlAsT"></datalist></div>
  <div class="dlg-actions"><button type="button" class="btn ghost" data-as="close">ยกเลิก</button><button type="submit" class="btn primary">เพิ่มลงถาด</button></div>
</form></dialog>`);
const AS={cls:new Set(),n:2};
const subjLabel=c=>{const n=subjTitle(c);return n?`${c} ${n}`:c;};
const trayOf=uid=>pend().filter(P=>P.tids.includes(uid)&&P.n>0).sort((a,b)=>numSort(a.code,b.code)||sortCls(a.cls,b.cls));
function placeWhy(P,d,p){const Ls=IDX[d][p];
  if(P.tids.some(u=>Ls.some(L=>L.tids.includes(u))))return'ครูไม่ว่าง';
  if(P.cls&&Ls.some(L=>inClass(L,P.cls)))return'ชั้นไม่ว่าง';
  if(P.room&&Ls.some(L=>L.type==='subj'&&L.room===P.room))return'ห้องไม่ว่าง';
  const S=settings();if(P.cls&&p===S.lunch[clsKey(P.cls)[0]>=4?'upper':'lower'])return'พักกลางวัน';
  if(P.cls&&appRule('class',P.cls,d,p))return appRule('class',P.cls,d,p);
  for(const u of P.tids){const r=appRule('teacher',u,d,p);if(r)return'ครู: '+r;if((tcon(u).off||[]).includes(d*NP+p))return'ครูแจ้งไม่สะดวก';}
  return'';}
/* tray source: the survey (รายวิชาที่สอน) + subjects added by hand · mode follows the pane the user picked */
function trayItems(){const m=V.tray||'teacher',key=m==='teacher'?V.t:m==='class'?V.c:V.r;
  const man=pend().filter(P=>P.n>0&&(m==='teacher'?P.tids.includes(key):m==='class'?P.cls===key:P.room===key)).map(P=>({...P,manual:true}));
  return[...reqItems(m,key),...man];}
const placeItem=()=>{const x=V.place?trayItems().find(x=>x.id===V.place)||null:null;if(x&&V.placeRoom&&V.placeRoom.id===x.id)x.room=V.placeRoom.room;return x;};
function trayHTML(t){const m=V.tray||'teacher',IT=trayItems(),todo=IT.filter(x=>x.n>0),done=IT.filter(x=>x.req&&x.n<=0),sel=placeItem();
  const who=m==='teacher'?'ของ'+tShort(t):m==='class'?'ของชั้น ม.'+V.c:'ที่ใช้ห้อง '+V.r;
  const card=x=>`<button class="tcard ${x.act?'k-act':kind({type:'subj',code:x.code})}" data-place="${esc(x.id)}" aria-pressed="${x.id===V.place}"><b>${esc(x.act||x.code)}</b><span>${esc(x.act?'กิจกรรม':(subjTitle(x.code)||x.name||'').replace(/ · .*$/,''))}</span><span>${x.cls?'ม.'+esc(x.cls):''}${m!=='teacher'?' · '+esc(x.tids.map(u=>tShort(TU(u))).join(', ')):''}${x.room?' · ห้อง '+esc(x.room):''}</span><em>${x.req?`เหลือ ${x.n} คาบ`:`เหลือ ${x.n} คาบ`}</em>${x.manual?`<i data-pdel="${esc(x.id)}" title="ลบออกจากถาด">×</i>`:''}</button>`;
  const R=reqData(),srcNote=Object.keys(R.t).length?`จากไฟล์สำรวจรายวิชา${R.src?' ('+esc(R.src)+')':''}`:'ยังไม่มีไฟล์สำรวจรายวิชา · นำเข้าได้ที่ ตั้งค่าระบบ → รายวิชาที่สอน';
  return`<div class="sheet tray"><div class="sheet-head"><div><h2>วิชาที่ต้องจัด${esc(who)} <span class="code">${todo.reduce((a,x)=>a+x.n,0)} คาบ</span></h2>
      <div class="meta">${sel?`<b>กำลังวาง ${esc(sel.code)} ม.${esc(sel.cls)}</b> · แตะช่อง<span class="okdot"></span>สีเขียวในตารางเพื่อวาง · แตะวิชาเดิมอีกครั้งเพื่อยกเลิก`:canEdit()&&todo.length?'แตะวิชา แล้วแตะช่องสีเขียว':''}</div></div>
      <div class="row"><div class="seg2" role="tablist">${[['teacher','ตามครู'],['class','ตามชั้น'],['room','ตามห้อง']].map(([k,l])=>`<button data-tray="${k}" aria-selected="${k===m}">${l}</button>`).join('')}</div>${canEdit()?'<button class="btn primary sm" data-as="open">+ เพิ่มวิชา</button>':''}</div></div>
    ${sel&&!sel.act?`<div class="proom"><span>ห้องประจำ <b>${esc(homeRoom(sel.cls)||'–')}</b></span><label>ห้องเรียน <input id="plRoom" list="dlRoom" autocomplete="off" value="${esc(sel.room)}"></label>${sel.room!==homeRoom(sel.cls)?'<button type="button" class="btn sm ghost" data-homeroom>ใช้ห้องประจำ</button>':''}</div>`:''}
    <div class="traylist">${todo.map(card).join('')||`<span class="note">${IT.length?'✓ จัดครบทุกวิชาแล้ว':'ไม่มีวิชาค้าง · กด "+ เพิ่มวิชา" เพื่อเพิ่มวิชาที่ต้องจัด'}</span>`}</div>
    ${done.length?`<details class="donebox"><summary>จัดครบแล้ว ${done.length} รายการ</summary><div class="chips">${done.map(x=>`<span class="chip ${x.n<0?'over':''}" title="${esc(subjTitle(x.code)||'')}">${x.n<0?'⚠':'✓'} ${esc(x.code)} ม.${esc(x.cls)} ${x.placed}/${x.per}${x.n<0?' เกิน '+(-x.n):''}</span>`).join('')}</div></details>`:''}</div>`;}
/* put the tray above the three linked grids */
{const _ph=planHTML;planHTML=function(){const t=TU(V.t);let sel=placeItem();if(V.place&&(!sel||sel.n<=0)){V.place=null;sel=null;}
  if(sel&&sel.cls)V.c=sel.cls;if(sel&&sel.room)V.r=sel.room;
  const h=_ph();if(!t)return h;const i=h.indexOf('<div class="sheet planpane"');return h.slice(0,i)+trayHTML(t)+h.slice(i);};}
/* colour the free / busy slots while a subject is selected */
AFTER.push(()=>{if(V.view!=='plan')return;const P=placeItem();document.body.classList.toggle('placing',!!P);if(!P)return;
  document.querySelectorAll('#view [data-pane] td.cell').forEach(td=>{const w=placeWhy(P,+td.dataset.d,+td.dataset.p);td.classList.add(w?'badslot':'okslot');td.title=w||'วางได้';});});
document.getElementById('view').addEventListener('click',e=>{if(V.view!=='plan')return;
  const del=e.target.closest('[data-pdel]');if(del){e.stopImmediatePropagation();const P=pend().find(x=>x.id===del.dataset.pdel);if(!P)return;
    return askDel(`ลบ ${P.code} ม.${P.cls} ออกจากถาด?`,`ยังเหลือ ${P.n} คาบที่ยังไม่ได้วาง`,()=>mutate(()=>{DB.pending=pend().filter(x=>x!==P);if(V.place===P.id)V.place=null;return'ลบออกจากถาดแล้ว';}));}
  const tr=e.target.closest('[data-tray]');if(tr){e.stopImmediatePropagation();V.tray=tr.dataset.tray;V.place=null;return render();}
  const card=e.target.closest('[data-place]');if(card){e.stopImmediatePropagation();V.place=V.place===card.dataset.place?null:card.dataset.place;
    const it=placeItem();if(it&&it.tids[0]&&V.tray&&V.tray!=='teacher')V.t=it.tids[0];return render();}
  if(e.target.closest('[data-as="open"]')){e.stopImmediatePropagation();return openAddS();}
  const P=placeItem();if(!P)return;const td=e.target.closest('[data-pane] td.cell');if(!td)return;e.stopImmediatePropagation();
  const d=+td.dataset.d,p=+td.dataset.p,w=placeWhy(P,d,p);if(w){toast(`วางไม่ได้ · ${w}`);return;}
  mutate(()=>{const f=P.act?{type:'act',act:P.act,cls:P.cls||'',room:P.room||''}:{type:'subj',code:P.code,cls:P.cls,room:P.room};if(!P.act)ensureCatalog(f);DB.lessons.push({id:uid(),...f,tids:[...P.tids],d,p});const left=P.n-1;
    if(P.manual){const Q=pend().find(x=>x.id===P.id);if(Q){Q.n--;if(Q.n<=0)DB.pending=pend().filter(x=>x!==Q);}}
    if(left<=0)V.place=null;return`วาง ${P.act||P.code}${P.cls?' ม.'+P.cls:''} วัน${DAYS[d]} คาบ ${p+1}${left>0?` · เหลือ ${left} คาบ`:' · ครบแล้ว'}`;});},true);
document.addEventListener('keydown',e=>{if(e.key==='Escape'&&V.place&&V.view==='plan'){V.place=null;render();}});
/* --- add-subject dialog --- */
function openAddS(){const t=TU(V.t);AS.cls=new Set();AS.n=2;$('#asSub').textContent=`ครูผู้สอน: ${t.name}`;$('#asSubj').value='';$('#asCo').value='';$('#asRoom').value='';$('#asSubjHint').textContent='';$('#asN').textContent=AS.n;
  const codes=[...new Set([...DB.subjects.map(s=>s.code),...(typeof SUBJECT_NAMES!=='undefined'?Object.keys(SUBJECT_NAMES):[])])].sort(numSort);
  $('#dlAsSubj').innerHTML=codes.map(c=>`<option value="${esc(subjLabel(c))}">`).join('');
  $('#dlAsT').innerHTML=tSorted().filter(x=>x.uid!==t.uid).map(x=>`<option value="${esc(x.code+' '+x.name)}">`).join('');
  const mine=new Set(DB.lessons.filter(L=>L.type==='subj'&&L.tids.includes(t.uid)).map(L=>L.cls));
  const lv={};DB.classes.map(c=>c.id).sort(sortCls).forEach(c=>(lv[clsKey(c)[0]]??=[]).push(c));
  $('#asCls').innerHTML=Object.entries(lv).map(([l,a])=>`<div class="chips qg"><span class="lvl">${l<99?'ม.'+l:'อื่น'}</span>${a.map(c=>`<button type="button" class="chip${mine.has(c)?' mine':''}" data-as-c="${esc(c)}" data-q="${esc(c.toLowerCase())}" aria-pressed="false">${esc(c)}</button>`).join('')}</div>`).join('');
  $('#dlgAddS').showModal();setTimeout(()=>$('#asSubj').focus(),50);}
$('#dlgAddS').addEventListener('click',e=>{const b=e.target.closest('button');if(!b)return;
  if(b.dataset.asC){const c=b.dataset.asC;AS.cls.has(c)?AS.cls.delete(c):AS.cls.add(c);b.setAttribute('aria-pressed',AS.cls.has(c));return;}
  const a=b.dataset.as;if(a==='close')return $('#dlgAddS').close();
  if(a==='minus'||a==='plus'){AS.n=Math.max(1,Math.min(10,AS.n+(a==='plus'?1:-1)));$('#asN').textContent=AS.n;}});
$('#asSubj').addEventListener('input',()=>{const c=$('#asSubj').value.trim().split(/\s+/)[0];const n=subjTitle(c)||(typeof SUBJECT_NAMES!=='undefined'&&SUBJECT_NAMES[c])||'';$('#asSubjHint').textContent=n?`${c} · ${n}`:'';});
$('#asForm').addEventListener('submit',e=>{e.preventDefault();const t=TU(V.t),code=$('#asSubj').value.trim().split(/\s+/)[0];
  if(!code){toast('เลือกวิชาก่อน');return;}if(!AS.cls.size){toast('เลือกชั้นอย่างน้อย 1 ห้อง');return;}
  const co=$('#asCo').value.trim(),coT=co?tSorted().find(x=>co.startsWith(x.code+' ')||x.code===co||x.name===co||tShort(x)===co):null;
  if(co&&!coT){toast('ไม่พบครูสอนร่วม เลือกจากรายการ');return;}
  $('#dlgAddS').close();
  mutate(()=>{let first=null;[...AS.cls].sort(sortCls).forEach(c=>{const P={id:uid('P'),code,cls:c,room:lessonRoom(code,c,$('#asRoom').value),tids:[t.uid,...(coT?[coT.uid]:[])],n:AS.n,dbl:false};pend().push(P);first=first||P.id;});
    if(!subjOf(code))DB.subjects.push({code,name:(typeof SUBJECT_NAMES!=='undefined'&&SUBJECT_NAMES[code])||''});V.place=first;
    return`เพิ่ม ${code} ${AS.cls.size} ห้อง ห้องละ ${AS.n} คาบ · แตะช่องสีเขียวเพื่อวาง`;});});
/* point the auto-scheduler page to the easier way */
{const _ah=autoHTML;autoHTML=function(){return`<div class="easybox"><b>วิธีที่ง่ายกว่า:</b><span>ไปที่เมนู <b>จัดตาราง</b> → เลือกครู → กด <b>+ เพิ่มวิชา</b> → แตะช่องสีเขียวเพื่อวางทีละคาบ</span><button class="btn primary sm" data-goview="plan">ไปที่จัดตาราง ›</button></div>`+_ah();};}
document.getElementById('view').addEventListener('click',e=>{const b=e.target.closest('[data-goview]');if(!b||!b.closest('#view'))return;V.view=b.dataset.goview;render();});
/* tapping a teacher, a class or a room switches the tray to that timetable's subjects */
document.getElementById('picker').addEventListener('click',e=>{if(V.view==='plan'&&e.target.closest('[data-pick-t]')){V.tray='teacher';V.place=null;}},true);
document.getElementById('picker').addEventListener('keydown',e=>{if(V.view==='plan'&&e.key==='Enter'&&e.target.classList.contains('pk-q')){V.tray='teacher';V.place=null;}},true);
document.getElementById('view').addEventListener('click',e=>{if(V.view!=='plan')return;const b=e.target.closest('[data-plan-c],[data-plan-r]');if(b){V.tray=b.dataset.planC?'class':'room';V.place=null;}},true);
document.addEventListener('change',e=>{const s=e.target.closest('[data-plan-pick]');if(s&&s.value&&V.view==='plan'){V.tray=s.dataset.planPick==='c'?'class':'room';V.place=null;}},true);
