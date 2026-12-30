/* ---------- easy scheduling inside จัดตาราง: a tray of subjects still to place → tap one → tap a green slot ----------
   green = teacher, class and room are all free · grey = taken (hover to see why) */
document.body.insertAdjacentHTML('beforeend',`<dialog id="dlgAddS"><form class="dlg" id="asForm" method="dialog" novalidate>
  <div class="dlg-head"><div><h3>เพิ่มวิชาที่จะจัด</h3><div class="sub" id="asSub"></div></div><button type="button" class="x" data-as="close" aria-label="ปิด">×</button></div>
  <div class="field"><label for="asSubj">วิชา (พิมพ์รหัสหรือชื่อวิชา)</label><input id="asSubj" list="dlAsSubj" autocomplete="off" placeholder="เช่น อ23101 หรือ ภาษาอังกฤษ"><datalist id="dlAsSubj"></datalist><div class="hint" id="asSubjHint"></div></div>
  <div class="field"><span class="lbl">ชั้น (เลือกได้หลายห้อง)</span><div class="qscope"><label class="qbox"><svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="11" cy="11" r="7"/><path d="m20 20-3.5-3.5"/></svg><input class="pk-q" type="search" placeholder="พิมพ์ชั้น เช่น 3/4"><span class="qn"></span></label><div id="asCls"></div></div></div>
  <div class="field"><span class="lbl">จำนวนคาบต่อสัปดาห์ (ต่อห้อง)</span><div class="stepper"><button type="button" data-as="minus" aria-label="ลด">−</button><b id="asN">2</b><button type="button" data-as="plus" aria-label="เพิ่ม">+</button></div></div>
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
  for(const u of P.tids){const r=appRule('teacher',u,d,p);if(r)return'ครู: '+r;}
  return'';}
function trayHTML(t){const T=trayOf(t.uid),sel=pend().find(P=>P.id===V.place);
  return`<div class="sheet tray"><div class="sheet-head"><div><h2>วิชาที่ต้องจัดของ${esc(tShort(t))} <span class="code">${T.reduce((a,P)=>a+P.n,0)} คาบ</span></h2>
      <div class="meta">${sel?`<b>กำลังวาง ${esc(sel.code)} ม.${esc(sel.cls)}</b> · แตะช่อง<span class="okdot"></span>สีเขียวในตารางด้านล่างเพื่อวาง · แตะวิชาเดิมอีกครั้งเพื่อยกเลิก`:'1) แตะวิชา  2) แตะช่องสีเขียวในตาราง ระบบตรวจครู ชั้น ห้อง และคาบพักให้เอง'}</div></div>
      <button class="btn primary sm" data-as="open">+ เพิ่มวิชา</button></div>
    <div class="traylist">${T.map(P=>`<button class="tcard ${kind({type:'subj',code:P.code})}" data-place="${P.id}" aria-pressed="${P.id===V.place}"><b>${esc(P.code)}</b><span>${esc(subjTitle(P.code)||'')}</span><span>ม.${esc(P.cls)}${P.room?' · ห้อง '+esc(P.room):''}${P.tids.length>1?' · ร่วม '+esc(P.tids.filter(u=>u!==t.uid).map(u=>tShort(TU(u))).join(', ')):''}</span><em>เหลือ ${P.n} คาบ</em><i data-pdel="${P.id}" title="ลบออกจากถาด">×</i></button>`).join('')||'<span class="note">ไม่มีวิชาค้าง · กด "+ เพิ่มวิชา" เพื่อเพิ่มวิชาที่ต้องจัด</span>'}</div></div>`;}
/* put the tray above the three linked grids */
{const _ph=planHTML;planHTML=function(){const t=TU(V.t);if(V.place&&!pend().some(P=>P.id===V.place&&P.n>0))V.place=null;
  const sel=pend().find(P=>P.id===V.place);if(sel&&sel.cls)V.c=sel.cls;if(sel&&sel.room)V.r=sel.room;
  const h=_ph();if(!t)return h;const i=h.indexOf('<div class="sheet planpane"');return h.slice(0,i)+trayHTML(t)+h.slice(i);};}
/* colour the free / busy slots while a subject is selected */
AFTER.push(()=>{if(V.view!=='plan')return;const P=pend().find(x=>x.id===V.place);document.body.classList.toggle('placing',!!P);if(!P)return;
  document.querySelectorAll('#view [data-pane] td.cell').forEach(td=>{const w=placeWhy(P,+td.dataset.d,+td.dataset.p);td.classList.add(w?'badslot':'okslot');td.title=w||'วางได้';});});
document.getElementById('view').addEventListener('click',e=>{if(V.view!=='plan')return;
  const del=e.target.closest('[data-pdel]');if(del){e.stopImmediatePropagation();const P=pend().find(x=>x.id===del.dataset.pdel);if(!P)return;
    return askDel(`ลบ ${P.code} ม.${P.cls} ออกจากถาด?`,`ยังเหลือ ${P.n} คาบที่ยังไม่ได้วาง`,()=>mutate(()=>{DB.pending=pend().filter(x=>x!==P);if(V.place===P.id)V.place=null;return'ลบออกจากถาดแล้ว';}));}
  const card=e.target.closest('[data-place]');if(card){e.stopImmediatePropagation();V.place=V.place===card.dataset.place?null:card.dataset.place;return render();}
  if(e.target.closest('[data-as="open"]')){e.stopImmediatePropagation();return openAddS();}
  const P=pend().find(x=>x.id===V.place);if(!P)return;const td=e.target.closest('[data-pane] td.cell');if(!td)return;e.stopImmediatePropagation();
  const d=+td.dataset.d,p=+td.dataset.p,w=placeWhy(P,d,p);if(w){toast(`วางไม่ได้ · ${w}`);return;}
  mutate(()=>{const f={type:'subj',code:P.code,cls:P.cls,room:P.room};ensureCatalog(f);DB.lessons.push({id:uid(),...f,tids:[...P.tids],d,p});P.n--;
    if(P.n<=0){DB.pending=pend().filter(x=>x!==P);V.place=null;}return`วาง ${P.code} ม.${P.cls} วัน${DAYS[d]} คาบ ${p+1}${P.n>0?` · เหลือ ${P.n} คาบ`:' · ครบแล้ว'}`;});},true);
document.addEventListener('keydown',e=>{if(e.key==='Escape'&&V.place&&V.view==='plan'){V.place=null;render();}});
/* --- add-subject dialog --- */
function openAddS(){const t=TU(V.t);AS.cls=new Set();AS.n=2;$('#asSub').textContent=`ครูผู้สอน: ${t.name}`;$('#asSubj').value='';$('#asCo').value='';$('#asSubjHint').textContent='';$('#asN').textContent=AS.n;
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
  mutate(()=>{let first=null;[...AS.cls].sort(sortCls).forEach(c=>{const P={id:uid('P'),code,cls:c,room:(DB.classes.find(x=>x.id===c)||{}).room||'',tids:[t.uid,...(coT?[coT.uid]:[])],n:AS.n,dbl:false};pend().push(P);first=first||P.id;});
    if(!subjOf(code))DB.subjects.push({code,name:(typeof SUBJECT_NAMES!=='undefined'&&SUBJECT_NAMES[code])||''});V.place=first;
    return`เพิ่ม ${code} ${AS.cls.size} ห้อง ห้องละ ${AS.n} คาบ · แตะช่องสีเขียวเพื่อวาง`;});});
/* point the auto-scheduler page to the easier way */
{const _ah=autoHTML;autoHTML=function(){return`<div class="easybox"><b>วิธีที่ง่ายกว่า:</b><span>ไปที่เมนู <b>จัดตาราง</b> → เลือกครู → กด <b>+ เพิ่มวิชา</b> → แตะช่องสีเขียวเพื่อวางทีละคาบ</span><button class="btn primary sm" data-goview="plan">ไปที่จัดตาราง ›</button></div>`+_ah();};}
document.getElementById('view').addEventListener('click',e=>{const b=e.target.closest('[data-goview]');if(!b||!b.closest('#view'))return;V.view=b.dataset.goview;render();});
