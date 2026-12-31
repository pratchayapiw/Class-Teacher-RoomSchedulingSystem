/* ---------- หน้าจอสะอาด: ลดข้อความ ตัดส่วนซ้ำ · มือถือดูทีละตาราง ---------- */
AFTER.push(()=>{document.body.dataset.view=V.view;document.body.dataset.pm=V.pm||'teacher';
  if(V.view!=='plan'||V.one)return;const first=document.querySelector('#view .planpane');if(!first||document.querySelector('#view .pmtabs'))return;
  first.insertAdjacentHTML('beforebegin',`<div class="pmtabs seg2" role="tablist">${[['teacher','ตารางสอน'],['class','ตารางเรียน ม.'+(V.c||'')],['room','ห้อง '+(V.r||'')]].map(([k,l])=>`<button data-pm="${k}" aria-selected="${k===(V.pm||'teacher')}">${esc(l)}</button>`).join('')}</div>`);});
document.addEventListener('click',e=>{const b=e.target.closest('[data-pm]');if(!b)return;V.pm=b.dataset.pm;document.body.dataset.pm=V.pm;
  document.querySelectorAll('.pmtabs [data-pm]').forEach(x=>x.setAttribute('aria-selected',x===b));});
/* แบบสำรวจ: พับกล่องลิงก์และขั้นตอนไว้ เปิดเมื่อต้องใช้ */
{const _l=svLinkBoxHTML;svLinkBoxHTML=function(){return`<details class="fold"><summary>ลิงก์ให้หัวหน้ากลุ่มสาระกรอก</summary>${_l()}</details>`;};}
{const _p=svPlanHTML;svPlanHTML=function(){return`<details class="fold"><summary>ขั้นตอนและกำหนดเวลา (${SV_PLAN.length} ขั้น)</summary>${_p()}</details>`;};}
/* ---------- มือถือ: หน้าดูตาราง ---------- */
const PHONE=matchMedia('(max-width:760px)');PHONE.addEventListener('change',()=>render());
const TVIEWS=['teacher','class','room'];
/* ช่องค้นหาช่องเดียว: แตะหรือพิมพ์แล้วรายชื่อเด้งขึ้นมา (ลอยทับหน้า ไม่กินพื้นที่) · ‹ › ไปรายการก่อนหน้า/ถัดไป
   ใช้กับตารางครู ตารางเรียน ตารางห้อง และหน้าจัดตาราง ทุกขนาดจอ */
function navGroups(){
  if(V.view==='class'){const g={};DB.classes.map(c=>c.id).sort(sortCls).forEach(c=>(g['ม.'+clsKey(c)[0]]??=[]).push([c,'ม.'+c,'']));return Object.entries(g);}
  if(V.view==='room'){const g={};DB.rooms.slice().sort((a,b)=>numSort(a.id,b.id)).forEach(r=>(g[/^\d{3}/.test(r.id)?'ห้อง '+r.id[0]+'xx':'สนาม / อาคารรวม']??=[]).push([r.id,r.id,r.note||'']));return Object.entries(g);}
  const g={};tSorted().forEach(t=>(g[tDept(t)||'อื่น ๆ']??=[]).push([t.uid,t.name,t.code]));const ds=depts();return ds.filter(d=>g[d]).map(d=>[d,g[d]]).concat(Object.entries(g).filter(([d])=>!ds.includes(d)));}
const navKey=()=>V.view==='class'?V.c:V.view==='room'?V.r:V.t;
function navGo(k){CB.open=false;if(V.view==='class')V.c=k;else if(V.view==='room')V.r=k;else{V.t=k;V.dept=V.view==='teacher'?tDept(TU(k)):'';V.place=null;if(V.view==='plan'){V.c=null;V.r=null;}}render();}
const CB={open:false,i:0};
const cbNow=()=>{const k=navKey();for(const [,a] of navGroups())for(const x of a)if(x[0]===k)return x[2]&&V.view!=='room'?x[2]+' '+x[1]:x[1];return'';};
function cbList(q){q=q.trim().toLowerCase().replace(/^ม\.?\s*(?=\d)/,'');const cur=navKey();let n=0;
  const h=navGroups().map(([l,a])=>{const hit=q&&l.toLowerCase().includes(q)&&!/\d/.test(q);const m=a.filter(x=>!q||hit||(x[1]+' '+x[2]).toLowerCase().includes(q));
    return m.length?`<div class="cb-g">${esc(l)}</div><div class="cb-r${V.view==='class'||V.view==='room'?' grid':''}">${m.map(x=>`<button type="button" role="option" id="cbo${n++}" data-cb="${esc(x[0])}" aria-selected="${x[0]===cur}">${V.view!=='room'&&x[2]?`<span class="code">${esc(x[2])}</span>`:''}${esc(x[1])}${V.view==='room'&&x[2]?` <small>${esc(x[2])}</small>`:''}</button>`).join('')}</div>`:'';}).join('');
  return h||'<div class="cb-g">ไม่พบ ลองพิมพ์สั้นลง</div>';}
function cbShow(q){const L=$('#cbList');if(!L)return;CB.open=true;CB.i=q?0:-1;L.innerHTML=cbList(q);L.hidden=false;$('#cbIn').setAttribute('aria-expanded','true');cbMark();
  if(!q){const c=L.querySelector('[aria-selected="true"]');if(c)L.scrollTop=c.offsetTop-90;}else L.scrollTop=0;}
function cbHide(){const L=$('#cbList');CB.open=false;if(!L)return;L.hidden=true;$('#cbIn').value=cbNow();$('#cbIn').setAttribute('aria-expanded','false');}
function cbMark(){const o=[...document.querySelectorAll('#cbList [data-cb]')];o.forEach((x,i)=>x.classList.toggle('hot',i===CB.i));if(o[CB.i]){o[CB.i].scrollIntoView({block:'nearest'});$('#cbIn').setAttribute('aria-activedescendant',o[CB.i].id);}else $('#cbIn').removeAttribute('aria-activedescendant');}
{const _rp=renderPicker;renderPicker=function(){const keep=CB.open&&CB.view===V.view&&document.querySelector('#picker .navrow'),typed=keep&&$('#cbIn').value;_rp();CB.view=V.view;
  if(![...TVIEWS,'plan'].includes(V.view)||(V.view==='plan'&&V.one)){CB.open=false;return;}
  const q=document.querySelector('#picker .qscope');if(!q)return;const lab=V.view==='class'?'พิมพ์ชั้น เช่น 2/5':V.view==='room'?'พิมพ์ห้องหรือสถานที่':'พิมพ์ชื่อครูหรือรหัส';
  q.outerHTML=`<div class="navrow"><button type="button" data-nav="-1" aria-label="ก่อนหน้า">‹</button><div class="cb"><svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="11" cy="11" r="7"/><path d="m20 20-3.5-3.5"/></svg><input id="cbIn" type="text" inputmode="search" enterkeyhint="search" autocomplete="off" role="combobox" aria-expanded="false" aria-controls="cbList" aria-label="${lab}" placeholder="${lab}" value="${esc(cbNow())}"><div id="cbList" class="cb-list" role="listbox" hidden></div></div><button type="button" data-nav="1" aria-label="ถัดไป">›</button></div>`;
  /* มีคนอื่นบันทึกระหว่างที่กำลังพิมพ์: คงคำที่พิมพ์ไว้ */
  if(keep){const i=$('#cbIn');i.focus();i.value=typed;cbShow(typed);}};}
document.addEventListener('focusin',e=>{if(e.target.id==='cbIn'&&!CB.open){e.target.value='';cbShow('');}});
document.addEventListener('input',e=>{if(e.target.id==='cbIn')cbShow(e.target.value);});
document.addEventListener('keydown',e=>{if(e.target.id!=='cbIn')return;const o=[...document.querySelectorAll('#cbList [data-cb]')];
  if(e.key==='Escape'){cbHide();e.target.blur();}
  else if(e.key==='ArrowDown'||e.key==='ArrowUp'){e.preventDefault();CB.i=Math.max(0,Math.min(o.length-1,CB.i+(e.key==='ArrowDown'?1:-1)));cbMark();}
  else if(e.key==='Enter'){e.preventDefault();const x=o[CB.i];if(x)navGo(x.dataset.cb);}});
document.addEventListener('pointerdown',e=>{if(CB.open&&!e.target.closest('.cb'))cbHide();});
document.addEventListener('focusout',e=>{if(e.target.id==='cbIn')setTimeout(()=>{const a=document.activeElement;if(CB.open&&!(a&&a.closest&&a.closest('.cb')))cbHide();},150);});
document.addEventListener('mousedown',e=>{if(e.target.closest('#cbList'))e.preventDefault();});
document.addEventListener('click',e=>{const c=e.target.closest('[data-cb]');if(c)return navGo(c.dataset.cb);
  const b=e.target.closest('[data-nav]');if(!b)return;const all=navGroups().flatMap(g=>g[1].map(x=>x[0])),n=all.length;if(n)navGo(all[(all.indexOf(navKey())+ +b.dataset.nav+n)%n]);});
AFTER.push(()=>{document.body.classList.toggle('ro',!canEdit());
  if(TVIEWS.includes(V.view)){const sh=document.querySelector('#view .sheet');if(sh&&sh.querySelector('table.tt')){sh.classList.add('vpane');
    if(PHONE.matches){sh.querySelector('.tt-wrap').insertAdjacentHTML('afterend','');
      const sm=sh.querySelector('.sum');if(sm){const d=document.createElement('details');d.className='fold';d.innerHTML='<summary>สรุปรายวิชาและจำนวนคาบ</summary>';sm.before(d);d.append(sm);}}}}
  /* ช่องแคบ: ตัดคำนำหน้า ครู / ม. / ห้อง ออก (ดูเต็มได้เมื่อแตะ) */
  if(PHONE.matches)document.querySelectorAll('#view :is(.planpane,.vpane) .lz:not(.act-t) :is(span,i)').forEach(x=>{x.textContent=x.textContent.replace(/^(ครู(?!ต่าง)|ม\.|ห้อง )/,'');});});
/* บัญชีดูอย่างเดียว: แตะคาบ = ดูรายละเอียด (ไม่เปิดฟอร์มแก้ไข) */
document.body.insertAdjacentHTML('beforeend','<dialog id="dlgLz"><div class="dlg lzd"><div class="dlg-head"><h3 id="lzT"></h3><button type="button" class="x" data-lzx aria-label="ปิด">×</button></div><dl id="lzB"></dl></div></dialog>');
function lzOpen(L){const act=L.type==='act',ts=L.tids.map(u=>TU(u)).filter(Boolean),more=ts.length>6;
  $('#lzT').textContent=act?L.act:`${L.code} ${subjTitle(L.code)||''}`;
  $('#lzB').innerHTML=[['เวลา',`วัน${DAYS[L.d]} คาบ ${L.p+1} (${TIMES[L.p]})`],['ชั้น',L.cls?'ม.'+L.cls:''],['ห้องเรียน',L.room+(isAway(L)?' (ย้ายจากห้องประจำ '+homeRoom(L.cls)+')':'')],['ครู',ts.slice(0,6).map(t=>t.name).join(', ')+(more?` และอีก ${ts.length-6} คน`:'')]].filter(x=>x[1]).map(([k,v])=>`<dt>${k}</dt><dd>${esc(v)}</dd>`).join('');
  $('#dlgLz').showModal();}
$('#dlgLz').addEventListener('click',e=>{if(e.target.id==='dlgLz'||e.target.closest('[data-lzx]'))$('#dlgLz').close();});
const roTap=e=>{if(canEdit()||![...TVIEWS,'plan'].includes(V.view))return;if(e.type==='keydown'&&e.key!=='Enter'&&e.key!==' ')return;
  const c=e.target.closest('.lz'),td=e.target.closest('td.cell');if(!c&&!td)return;e.stopImmediatePropagation();e.preventDefault();const L=c&&LB(c.dataset.lid);if(L)lzOpen(L);};
$('#view').addEventListener('click',roTap,true);$('#view').addEventListener('keydown',roTap,true);

/* ข้อความในช่องตาราง: ชื่อครูอยู่บรรทัดเดียว กิจกรรมตัดระหว่างคำ ย่อให้พอดีช่อง */
{let rz;const fitGrid=()=>{document.querySelectorAll('#view table.tt .lz :is(b,span,i):not(.with),#view table.tt .rulez').forEach(x=>{if(!x.children.length||x.dataset.t)OFF.fitCell(x);});document.querySelectorAll('#view :is(.planpane,.vpane) table.tt').forEach(t=>{if(t.offsetWidth){t.classList.remove('full');t.querySelectorAll('td.tight').forEach(d=>d.classList.remove('tight'));t.querySelectorAll('.lz .with').forEach(x=>x.style.fontSize='');OFF.even(t,'.lz :is(b,span,i),.rulez');t.classList.add('full');}});};
AFTER.push(fitGrid);if(document.fonts&&document.fonts.ready)document.fonts.ready.then(fitGrid);addEventListener('resize',()=>{clearTimeout(rz);rz=setTimeout(fitGrid,150);});}

/* ปุ่มซ่อน/แสดงเมนู */
document.querySelector('.bar-actions').insertAdjacentHTML('afterbegin','<button type="button" class="btn sm" id="menuTgl"><span class="ico">☰</span><span></span></button>');
{const b=document.getElementById('menuTgl'),set=(h,r)=>{document.body.classList.toggle('nomenu',h);b.lastElementChild.textContent=h?'แสดงเมนู':'ย่อเมนู';b.setAttribute('aria-pressed',h);try{localStorage.setItem('wr-nomenu',h?'1':'0');}catch(e){}if(r)render();};
let h=false;try{h=localStorage.getItem('wr-nomenu')==='1';}catch(e){}set(h);b.onclick=()=>set(!document.body.classList.contains('nomenu'),1);}
