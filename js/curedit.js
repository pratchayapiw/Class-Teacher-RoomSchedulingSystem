/* ---------- แก้ไขโครงสร้างหลักสูตร / แผนการเรียน (ตั้งค่าระบบ → หลักสูตร) ----------
   เก็บใน settings.curriculum (ติดไปทุกภาคเรียน) · ถ้ายังไม่แก้ ใช้ค่าจากไฟล์หลักสูตร */
const SUFNAME={'':'ทุกห้อง',Sci1:'วิทย์ (ห้อง 1)',Sci2:'วิทย์ (ห้อง 2)',Math:'คำนวณ (Math)',Com:'คอม (Com)',Eng:'อังกฤษ (Eng)',Chi:'จีน (Chi)',Jap:'ญี่ปุ่น (Jap)',Phy:'พลศึกษา (Phy)',Soc:'ไทย-สังคม (Soc)'};
const curKeys=()=>Object.keys(curData()||{}).sort((a,b)=>a.localeCompare(b,'th',{numeric:true}));
function curEdit(fn){return mutate(()=>{const S=settings();if(!S.curriculum)S.curriculum=JSON.parse(JSON.stringify(CURRICULUM));return fn(S.curriculum);});}
function cureditHTML(){const C=curData()||{},ks=curKeys();V.ck=V.ck&&C[V.ck]?V.ck:ks[0];V.cterm=V.cterm||curTerm();const P=C[V.ck]||{t1:[],t2:[]},L=P[V.cterm]||[],sum=L.reduce((a,r)=>a+(+r[2]||0),0);
  const lbl=k=>{const [lv,suf]=k.split('|');return`ม.${lv} · ${SUFNAME[suf]||suf}`;};
  return`<div class="sheet"><div class="sheet-head"><div><h2>โครงสร้างหลักสูตร / แผนการเรียน</h2><div class="meta">${settings().curriculum?'แก้ไขแล้ว (ใช้ข้อมูลที่แก้)':'ใช้ค่าจากไฟล์โครงสร้างหลักสูตร 2569–2571'} · ใช้ตรวจความสอดคล้องในหน้าตรวจสอบ · ห้อง 4/3Com ใช้แผน "ม.4 · คอม" · วิทย์ห้อง 1 และห้อง 2 แยกแผนกัน</div></div>
    ${settings().curriculum?'<button class="btn sm ghost" data-cur="reset">คืนค่าจากไฟล์หลักสูตร</button>':''}</div>
    <div class="row"><div class="field"><label for="curK">ระดับชั้น / แผนการเรียน</label><select class="sel" id="curK">${ks.map(k=>`<option value="${esc(k)}" ${k===V.ck?'selected':''}>${esc(lbl(k))} — ${esc(C[k].title||'')}</option>`).join('')}</select></div>
      <div class="field"><label for="curTitle">ชื่อแผน</label><input id="curTitle" value="${esc(P.title||'')}"></div>
      <div class="seg2">${[['t1','ภาคเรียนที่ 1'],['t2','ภาคเรียนที่ 2']].map(([k,l])=>`<button data-cterm="${k}" aria-selected="${k===V.cterm}">${l}</button>`).join('')}</div></div>
    <div class="tt-wrap" style="border:0"><table class="dt"><thead><tr><th style="width:140px">รหัสวิชา</th><th>ชื่อวิชา</th><th class="num" style="width:110px">คาบ/สัปดาห์</th><th></th></tr></thead><tbody>
      ${L.map((r,i)=>`<tr><td><input data-cr="${i}" data-cfi="0" value="${esc(r[0])}" aria-label="รหัสวิชา"></td><td><input data-cr="${i}" data-cfi="1" value="${esc(r[1])}" aria-label="ชื่อวิชา"></td><td><input data-cr="${i}" data-cfi="2" type="number" min="0" max="12" value="${esc(r[2])}" aria-label="คาบ"></td><td class="act"><button class="btn sm ghost" data-cdel="${i}" aria-label="ลบ ${esc(r[0])}">✕</button></td></tr>`).join('')}
    </tbody><tfoot><tr><th colspan="2">รวม (ไม่รวมกิจกรรมพัฒนาผู้เรียน)</th><th class="num">${sum}</th><th></th></tr></tfoot></table></div>
    <div class="row"><button class="btn primary sm" data-cur="addrow">+ เพิ่มวิชา</button><span class="spacer"></span>
      <input id="curNewLv" placeholder="ระดับ เช่น 5" style="width:110px"><select class="sel" id="curNewSuf">${Object.entries(SUFNAME).map(([k,v])=>`<option value="${k}">${v}</option>`).join('')}</select><button class="btn sm" data-cur="addplan">+ เพิ่มแผนการเรียน</button>
      <button class="btn sm ghost" data-cur="delplan">ลบแผนนี้</button></div></div>`;}
document.addEventListener('change',e=>{if(!inTab('cur'))return;const el=e.target;
  if(el.id==='curK'){V.ck=el.value;return render();}
  if(el.id==='curTitle')return curEdit(C=>{C[V.ck].title=el.value.trim();return'บันทึกชื่อแผนแล้ว';});
  if(el.dataset.cr!=null){const i=+el.dataset.cr,f=+el.dataset.cfi;curEdit(C=>{const r=C[V.ck][V.cterm][i];r[f]=f===2?(+el.value||0):el.value.trim();return'บันทึกหลักสูตรแล้ว';});}});
document.addEventListener('click',e=>{if(!inTab('cur'))return;const b=e.target.closest('button');if(!b)return;const D=b.dataset;
  if(D.cterm){V.cterm=D.cterm;return render();}
  if(D.cdel){const i=+D.cdel,r=(curData()[V.ck][V.cterm]||[])[i];return askDel(`ลบ ${r[0]} ${r[1]} ออกจากหลักสูตร?`,'วิชานี้จะไม่ถูกตรวจในหน้าตรวจสอบอีก',()=>curEdit(C=>{C[V.ck][V.cterm].splice(i,1);return'ลบวิชาแล้ว';}));}
  if(D.cur==='addrow')return curEdit(C=>{(C[V.ck][V.cterm]??=[]).push(['','วิชาใหม่',2]);return'เพิ่มวิชาแล้ว · ใส่รหัสและจำนวนคาบ';});
  if(D.cur==='addplan'){const lv=+($('#curNewLv').value||0),suf=$('#curNewSuf').value;if(!(lv>=1&&lv<=6)){toast('ใส่ระดับชั้น 1–6');return;}const k=lv+'|'+(lv<=3?'':suf);
    if(curData()[k]){V.ck=k;return render();}return curEdit(C=>{C[k]={title:SUFNAME[lv<=3?'':suf]||suf,t1:[],t2:[]};V.ck=k;return`เพิ่มแผน ม.${lv} แล้ว`;});}
  if(D.cur==='delplan')return askDel(`ลบแผน ${V.ck}?`,'วิชาทั้งหมดของแผนนี้จะถูกลบ',()=>curEdit(C=>{delete C[V.ck];V.ck=null;return'ลบแผนแล้ว';}));
  if(D.cur==='reset')return askDel('คืนค่าหลักสูตรจากไฟล์?','สิ่งที่แก้ไว้ทั้งหมดจะหายไป',()=>mutate(()=>{delete settings().curriculum;return'คืนค่าหลักสูตรจากไฟล์แล้ว';}));});
