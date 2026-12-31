/* ---------- หน้าจอสะอาด: ลดข้อความ ตัดส่วนซ้ำ · มือถือดูทีละตาราง ---------- */
AFTER.push(()=>{document.body.dataset.view=V.view;document.body.dataset.pm=V.pm||'teacher';
  if(V.view!=='plan'||V.one)return;const first=document.querySelector('#view .planpane');if(!first||document.querySelector('#view .pmtabs'))return;
  first.insertAdjacentHTML('beforebegin',`<div class="pmtabs seg2" role="tablist">${[['teacher','ตารางสอน'],['class','ตารางเรียน ม.'+(V.c||'')],['room','ห้อง '+(V.r||'')]].map(([k,l])=>`<button data-pm="${k}" aria-selected="${k===(V.pm||'teacher')}">${esc(l)}</button>`).join('')}</div>`);});
document.addEventListener('click',e=>{const b=e.target.closest('[data-pm]');if(!b)return;V.pm=b.dataset.pm;document.body.dataset.pm=V.pm;
  document.querySelectorAll('.pmtabs [data-pm]').forEach(x=>x.setAttribute('aria-selected',x===b));});
/* แบบสำรวจ: พับกล่องลิงก์และขั้นตอนไว้ เปิดเมื่อต้องใช้ */
{const _l=svLinkBoxHTML;svLinkBoxHTML=function(){return`<details class="fold"><summary>ลิงก์ให้หัวหน้ากลุ่มสาระกรอก</summary>${_l()}</details>`;};}
{const _p=svPlanHTML;svPlanHTML=function(){return`<details class="fold"><summary>ขั้นตอนและกำหนดเวลา (${SV_PLAN.length} ขั้น)</summary>${_p()}</details>`;};}
