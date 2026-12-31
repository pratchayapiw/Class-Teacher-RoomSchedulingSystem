/* ---------- จัดตาราง: โหมดจอเดียวแบบ TRWIN ----------
   ซ้าย = รายชื่อครู (คาบที่ลงแล้ว/คาบทั้งหมด) · กลาง = ตารางสอนครู + ตารางเรียน + ตารางใช้ห้อง · ขวา = ถาดวิชาที่ยังไม่ลง
   ไม่ต้องเลื่อนหน้าจอ · ปุ่มลัด ↑ ↓ เปลี่ยนครู · Esc ยกเลิกการวาง · F11 เต็มจอของเบราว์เซอร์ */
/* ใช้ได้เฉพาะจอกว้าง 1200 พิกเซลขึ้นไป จอเล็กกว่านั้นใช้มุมมองปกติเสมอ */
const OW=matchMedia('(min-width:1200px)');
try{V.oneWant=localStorage.getItem('wr-one')==='1';}catch(e){}
V.one=V.oneWant&&OW.matches;OW.addEventListener('change',()=>{V.one=V.oneWant&&OW.matches;render();});
function oneLeftN(uid){let n=0;try{n+=(typeof reqItems==='function'?reqItems('teacher',uid):[]).reduce((a,x)=>a+Math.max(0,x.n),0);}catch(e){}return n+pend().filter(P=>P.n>0&&P.tids.includes(uid)).reduce((a,P)=>a+P.n,0);}
function oneStat(t){const placed=DB.lessons.filter(L=>L.type==='subj'&&L.tids.includes(t.uid)).length,left=oneLeftN(t.uid);return{placed,left,total:placed+left};}
function oneList(){const q=(V.oneq||'').trim().toLowerCase();
  let ts=tSorted().filter(t=>!V.dept||tDept(t)===V.dept);if(q)ts=ts.filter(t=>(t.code+' '+t.name).toLowerCase().includes(q));
  if(V.oneLeft)ts=ts.filter(t=>oneLeftN(t.uid)>0);return ts;}
function oneHTML(h){const t=TU(V.t);const i1=h.indexOf('<div class="sheet planpane"');const head=h.slice(0,i1),panes=h.slice(i1);
  const tray=t?trayHTML(t):'',rt=tray?head.replace(tray,''):head;
  const parts=panes.split(/(?=<div class="sheet planpane")/);
  const depts=[...new Set(DB.teachers.map(tDept).filter(Boolean))];const ds=DEPT_ORDER.filter(d=>depts.includes(d)).concat(depts.filter(d=>!DEPT_ORDER.includes(d)));
  const ts=oneList();
  const list=`<div class="one-list"><div class="one-lh"><input type="search" id="oneQ" placeholder="ค้นหาครู/รหัส" value="${esc(V.oneq||'')}" aria-label="ค้นหาครู">
      <select class="sel sm" id="oneDept" aria-label="กลุ่มสาระ"><option value="">ทุกกลุ่มสาระ</option>${ds.map(d=>`<option ${d===V.dept?'selected':''}>${esc(d)}</option>`).join('')}</select>
      <label class="one-chk"><input type="checkbox" id="oneLeft" ${V.oneLeft?'checked':''}> เฉพาะที่ยังลงไม่ครบ</label></div>
    <div class="one-ul" role="listbox" aria-label="รายชื่อครู">${ts.map(x=>{const s=oneStat(x);return`<button role="option" class="one-li${x.uid===V.t?' on':''}${s.left?'':' done'}" data-one-t="${esc(x.uid)}" aria-selected="${x.uid===V.t}"><span class="code">${esc(x.code)}</span><span class="nm">${esc(tShort?tShort(x):x.name)}</span><span class="ct">${s.placed}/${s.total}</span></button>`;}).join('')||'<div class="note">ไม่พบครู</div>'}</div>
    <div class="one-foot note">${ts.length} คน · ↑ ↓ เปลี่ยนครู · Esc ยกเลิก</div></div>`;
  return`<div class="one">${list}<div class="one-mid">${rt}${parts[0]||''}<div class="one-cr">${parts[1]||''}${parts[2]||''}</div></div><div class="one-tray">${tray||'<div class="note">เลือกครูทางซ้าย</div>'}</div></div>`;}
function oneApply(){document.body.classList.toggle('onescreen',V.view==='plan'&&!!V.one);}
{const _rv=renderView;renderView=function(){if(!OW.matches)V.one=false;_rv();if(V.view==='plan'&&V.one){const v=$('#view');v.innerHTML=oneHTML(v.innerHTML);}oneApply();
  if(V.view==='plan'&&OW.matches){const b=$('#view .rtbar');if(b&&!b.querySelector('[data-one-toggle]'))b.insertAdjacentHTML('beforeend',`<button class="btn sm" data-one-toggle>${V.one?'กลับมุมมองปกติ':'โหมดจอเดียว (แบบ TRWIN)'}</button>`);}};}
AFTER.push(()=>{if(!(V.view==='plan'&&V.one))return;const el=document.querySelector('.one-li.on');if(el)el.scrollIntoView({block:'nearest'});
  if(V.oneFocus){const q=$('#oneQ');if(q){q.focus();q.setSelectionRange(q.value.length,q.value.length);}V.oneFocus=false;}});
document.addEventListener('click',e=>{const b=e.target.closest('[data-one-toggle],[data-one-t]');if(!b)return;
  if(b.dataset.oneT){V.t=b.dataset.oneT;V.place=null;V.c=null;V.r=null;return render();}
  V.one=V.oneWant=!V.one;try{localStorage.setItem('wr-one',V.one?'1':'0');}catch(e){}render();});
document.addEventListener('input',e=>{if(e.target.id==='oneQ'){V.oneq=e.target.value;V.oneFocus=true;render();}});
document.addEventListener('change',e=>{if(e.target.id==='oneDept'){V.dept=e.target.value;render();}if(e.target.id==='oneLeft'){V.oneLeft=e.target.checked;render();}});
document.addEventListener('keydown',e=>{if(!(V.view==='plan'&&V.one))return;const tag=(e.target.tagName||'').toLowerCase();
  if(e.key==='Escape'&&V.place){V.place=null;render();return;}
  if(['input','select','textarea'].includes(tag)&&e.target.id!=='oneQ')return;if(document.querySelector('dialog[open]'))return;
  if(e.key!=='ArrowDown'&&e.key!=='ArrowUp')return;const ts=oneList();if(!ts.length)return;e.preventDefault();
  let i=ts.findIndex(x=>x.uid===V.t);i=e.key==='ArrowDown'?Math.min(ts.length-1,i+1):Math.max(0,i-1);V.t=ts[i].uid;V.place=null;V.c=null;V.r=null;render();});
