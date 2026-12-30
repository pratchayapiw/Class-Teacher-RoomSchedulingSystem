/* ---------- เมนูที่รวมแล้ว: "ดูตาราง" = ตารางครู/เรียน/ห้อง · ตั้งค่าระบบ รวมจัดการข้อมูล · จัดอัตโนมัติอยู่ในหน้าจัดตาราง ---------- */
const NAV_OF={teacher:'teacher',class:'teacher',room:'teacher',subject:'teacher',day:'free',data:'setup',survey:'setup',auto:'plan'};
AFTER.push(()=>{const nv=NAV_OF[V.view]||V.view;document.querySelectorAll('#nav button').forEach(b=>b.setAttribute('aria-current',b.dataset.view===nv));});
{const _rp=renderPicker;renderPicker=function(){_rp();if(['teacher','class','room'].includes(V.view))$('#picker').insertAdjacentHTML('afterbegin',`<div class="seg2 vtabs" role="tablist">${[['teacher','ตารางสอน (ครู)'],['class','ตารางเรียน (ชั้น)'],['room','ตารางการใช้ห้อง']].map(([k,l])=>`<button data-vt="${k}" aria-selected="${k===V.view}">${l}</button>`).join('')}</div>`);
  if(V.view==='setup')$('#picker .subtabs').insertAdjacentHTML('beforeend','<button class="chip" data-goview="data">ข้อมูลครู วิชา ชั้น ห้อง · สำรอง ›</button>');
  if(V.view==='data'){const st=$('#picker .subtabs');if(st)st.insertAdjacentHTML('afterbegin','<button class="chip" data-goview="setup">‹ ตั้งค่าระบบ</button>');}};}
document.getElementById('picker').addEventListener('click',e=>{const b=e.target.closest('[data-vt],[data-goview]');if(!b)return;if(b.dataset.vt)V.view=b.dataset.vt;else V.view=b.dataset.goview;render();});
/* auto-scheduling is reached from the จัดตาราง tray */
{const _th=trayHTML;trayHTML=function(t){return _th(t).replace('<button class="btn primary sm" data-as="open">+ เพิ่มวิชา</button>','<button class="btn primary sm" data-as="open">+ เพิ่มวิชา</button><button class="btn sm" data-go-view="auto" title="ให้ระบบจัดวิชาที่ค้างให้อัตโนมัติ">จัดอัตโนมัติ</button>');};}
