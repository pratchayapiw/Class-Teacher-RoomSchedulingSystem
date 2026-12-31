/* ---------- ผู้ใช้และสิทธิ์ (ตั้งค่าระบบ → ผู้ใช้และสิทธิ์) · ผู้ดูแลระบบเท่านั้น ----------
   บัญชีจริงอยู่ใน Supabase Auth · ตาราง editors เก็บอีเมล + บทบาท + กลุ่มสาระ */
const ROLES=[['admin','ผู้ดูแลระบบ','ทุกอย่าง รวมถึงเพิ่ม/ลบผู้ใช้'],['academic','ฝ่ายวิชาการ','จัดและแก้ตารางทั้งโรงเรียน แบบสำรวจทุกกลุ่มสาระ สร้างลิงก์แบบสำรวจ'],['dept','หัวหน้ากลุ่มสาระ','กรอก/แก้แบบสำรวจรายวิชาเฉพาะครูในกลุ่มสาระของตัวเอง · ดูตารางได้'],['exec','ผู้บริหาร','ดูทุกอย่าง อนุมัติตารางก่อนเผยแพร่'],['viewer','ดูอย่างเดียว','ดูตารางและประวัติ ไม่แก้ไข']];
const roleLabel=r=>(ROLES.find(x=>x[0]===r)||[,r||'-'])[1];
const US={rows:null,acc:{},loading:false,err:'',add:false};
async function usLoad(){if(US.loading||typeof SB==='undefined'||!SB)return;US.loading=true;US.err='';
  const [a,b]=await Promise.all([SB.from('editors').select('*').order('role').order('email'),SB.rpc('admin_users')]);
  US.loading=false;if(a.error){US.err=a.error.message;}else US.rows=a.data;US.acc={};(b.data||[]).forEach(r=>US.acc[r.email]=r);render();}
function usDepts(){return(typeof svDepts==='function'&&svDepts().length?svDepts():DEPT_ORDER);}
function usersHTML(){
  if(typeof CL==='undefined'||!CL.on)return`<div class="sheet"><h2>ผู้ใช้และสิทธิ์</h2><div class="note">ต้องเชื่อมต่อฐานข้อมูลออนไลน์ก่อน</div></div>`;
  if(CL.role!=='admin')return`<div class="sheet"><h2>ผู้ใช้และสิทธิ์</h2><div class="warn"><span>เฉพาะผู้ดูแลระบบ</span><span>บัญชีของคุณ: ${esc(CL.user?CL.user.email+' · '+roleLabel(CL.role):'ยังไม่เข้าสู่ระบบ')}</span></div></div>`;
  if(!US.rows&&!US.loading){usLoad();}
  const rows=US.rows||[],cnt=r=>rows.filter(x=>x.role===r).length;
  const st=e=>{const a=US.acc[e];return!a||!a.has_account?'<span class="tag k-miss">ยังไม่สร้างบัญชี</span>':!a.confirmed?'<span class="tag k-over">รอยืนยันอีเมล</span>':`<span class="tag ok">ใช้งานได้</span>${a.last_sign_in?`<div class="note">เข้าล่าสุด ${new Date(a.last_sign_in).toLocaleDateString('th-TH')}</div>`:''}`;};
  const tOpts=sel=>`<option value="">–</option>`+DB.teachers.slice().sort((a,b)=>a.code.localeCompare(b.code,undefined,{numeric:true})).map(t=>`<option value="${esc(t.code)}" ${t.code===sel?'selected':''}>${esc(t.code+' '+t.name)}</option>`).join('');
  const dOpts=sel=>`<option value="">–</option>`+usDepts().map(d=>`<option ${d===sel?'selected':''}>${esc(d)}</option>`).join('');
  const rOpts=sel=>ROLES.map(([k,l])=>`<option value="${k}" ${k===sel?'selected':''}>${l}</option>`).join('');
  const missing=usDepts().filter(d=>!rows.some(r=>r.role==='dept'&&r.dept===d));
  return`<div class="sheet"><div class="sheet-head"><div><h2>ผู้ใช้และสิทธิ์</h2><div class="meta">${rows.length} บัญชี · ${ROLES.map(([k,l])=>cnt(k)?`${l} ${cnt(k)}`:'').filter(Boolean).join(' · ')}</div></div>
      <button class="btn primary sm" data-us="add">+ เพิ่มผู้ใช้</button></div>
    ${US.err?`<div class="warn bad"><span>${esc(US.err)}</span></div>`:''}
    ${missing.length?`<div class="warn"><span>กลุ่มสาระที่ยังไม่มีบัญชีหัวหน้ากลุ่มสาระ</span><span>${missing.map(esc).join(' · ')}</span></div>`:''}
    ${US.add?`<div class="addrow"><div class="field"><label for="usEmail">อีเมล</label><input id="usEmail" type="email" style="width:240px" placeholder="name@wnm.ac.th"></div>
      <div class="field"><label for="usT">ครู (ถ้ามี)</label><select class="sel" id="usT">${tOpts('')}</select></div>
      <div class="field"><label for="usRole">บทบาท</label><select class="sel" id="usRole">${rOpts('dept')}</select></div>
      <div class="field"><label for="usDept">กลุ่มสาระ</label><select class="sel" id="usDept">${dOpts('')}</select></div>
      <button class="btn primary" data-us="addgo">บันทึก</button><button class="btn ghost" data-us="addx">ยกเลิก</button></div>`:''}
    <div class="tt-wrap" style="border:0"><table class="dt"><thead><tr><th>อีเมล</th><th>ครู</th><th>บทบาท</th><th>กลุ่มสาระ</th><th>สถานะบัญชี</th><th></th></tr></thead><tbody>
    ${US.loading&&!US.rows?'<tr><td colspan="6" class="note">กำลังโหลด…</td></tr>':rows.map(r=>`<tr><td>${esc(r.email)}${CL.user&&r.email===String(CL.user.email).toLowerCase()?' <span class="tag">ฉัน</span>':''}</td>
      <td><select class="sel" data-uf="teacher_code" data-ue="${esc(r.email)}" aria-label="ครู">${tOpts(r.teacher_code||'')}</select></td>
      <td><select class="sel" data-uf="role" data-ue="${esc(r.email)}" aria-label="บทบาท">${rOpts(r.role)}</select></td>
      <td><select class="sel" data-uf="dept" data-ue="${esc(r.email)}" aria-label="กลุ่มสาระ" ${r.role==='dept'?'':'disabled'}>${dOpts(r.dept||'')}</select></td>
      <td>${st(r.email)}</td><td class="act"><button class="btn sm ghost" data-udel="${esc(r.email)}" aria-label="ลบ ${esc(r.email)}">✕</button></td></tr>`).join('')}
    </tbody></table></div></div>
  <div class="sheet"><h2>บทบาทและสิทธิ์</h2><table class="dt"><tbody>${ROLES.map(([k,l,d])=>`<tr><th style="width:160px">${l}</th><td>${d}</td></tr>`).join('')}</tbody></table>
    <h3>ขั้นตอนให้หัวหน้ากลุ่มสาระเข้าใช้งาน</h3><ol class="note" style="line-height:1.9"><li>ผู้ดูแลระบบเพิ่มอีเมลของหัวหน้ากลุ่มสาระที่นี่ เลือกบทบาท "หัวหน้ากลุ่มสาระ" และกลุ่มสาระ</li>
    <li>หัวหน้ากลุ่มสาระเปิดเว็บ กดปุ่มบัญชีมุมขวาบน → "สร้างบัญชีครั้งแรก" ด้วยอีเมลเดียวกัน แล้วตั้งรหัสผ่านเอง</li>
    <li>ถ้าระบบส่งอีเมลยืนยัน ให้กดลิงก์ในอีเมลก่อน สถานะในตารางนี้จะเปลี่ยนเป็น "ใช้งานได้"</li>
    <li>เข้าเมนูแบบสำรวจรายวิชา จะเห็นกลุ่มสาระของตัวเองและแก้ไขได้ทันที · ลืมรหัสผ่านกด "ลืมรหัสผ่าน?" ได้เอง</li></ol>
    <div class="note">ลิงก์แบบสำรวจแบบเดิม (ไม่ต้องมีบัญชี) ยังใช้ได้ · ถ้าจะให้ใช้แต่บัญชี ให้กด "สร้างลิงก์ใหม่" ในหน้าแบบสำรวจเพื่อยกเลิกลิงก์เก่า</div></div>`;}
async function usSet(email,patch,msg){const {error}=await SB.from('editors').update(patch).eq('email',email);
  if(error){toast('บันทึกไม่สำเร็จ: '+error.message);}else toast(msg||'บันทึกแล้ว');await usLoad();}
document.addEventListener('change',e=>{if(!inTab('users'))return;const el=e.target;
  if(el.id==='usT'){const t=DB.teachers.find(x=>x.code===el.value);if(t&&$('#usDept')){const d=tDept(t);if(usDepts().includes(d))$('#usDept').value=d;}return;}
  if(!el.dataset.uf)return;const f=el.dataset.uf,em=el.dataset.ue,r=(US.rows||[]).find(x=>x.email===em);if(!r)return;
  const patch={[f]:el.value||null};
  if(f==='teacher_code'){const t=DB.teachers.find(x=>x.code===el.value);patch.name=t?t.name:null;if(t&&r.role==='dept'&&!r.dept)patch.dept=tDept(t);}
  if(f==='role'&&el.value!=='dept')patch.dept=null;
  if(f==='role'&&r.role==='admin'&&em===String(CL.user.email).toLowerCase()){el.value=r.role;return askDel('ลดสิทธิ์ผู้ดูแลระบบของตัวเอง?','คุณจะเข้าหน้านี้ไม่ได้อีก',()=>usSet(em,patch,'เปลี่ยนบทบาทแล้ว').then(()=>setUser(CL.user)));}
  usSet(em,patch,f==='role'?'เปลี่ยนบทบาทเป็น '+roleLabel(el.value):'บันทึกแล้ว');});
document.addEventListener('click',e=>{if(!inTab('users'))return;const b=e.target.closest('button');if(!b)return;const D=b.dataset;
  if(D.us==='add'){US.add=true;return render();}
  if(D.us==='addx'){US.add=false;return render();}
  if(D.us==='addgo'){const email=$('#usEmail').value.trim().toLowerCase(),role=$('#usRole').value,dept=$('#usDept').value||null,tc=$('#usT').value||null;
    if(!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email)){toast('ใส่อีเมลให้ถูกต้อง');return;}
    if(role==='dept'&&!dept){toast('หัวหน้ากลุ่มสาระต้องเลือกกลุ่มสาระ');return;}
    if((US.rows||[]).some(r=>r.email===email)){toast('มีอีเมลนี้แล้ว');return;}
    const t=DB.teachers.find(x=>x.code===tc);
    SB.from('editors').insert({email,role,dept:role==='dept'?dept:null,teacher_code:tc,name:t?t.name:null}).then(({error})=>{if(error){toast('เพิ่มไม่สำเร็จ: '+error.message);return;}US.add=false;toast('เพิ่มผู้ใช้แล้ว · แจ้งให้สร้างบัญชีด้วยอีเมลนี้');usLoad();});return;}
  if(D.udel){const em=D.udel;return askDel(`ลบสิทธิ์ของ ${em}?`,'บัญชีจะยังเข้าสู่ระบบได้ แต่ดูได้อย่างเดียว',async()=>{const {error}=await SB.from('editors').delete().eq('email',em);if(error){toast('ลบไม่สำเร็จ: '+error.message);return;}toast('ลบสิทธิ์แล้ว');usLoad();});}});
