/* ---------- แบบสำรวจออนไลน์ ↔ หลักสูตร (สด) ----------
   อ่านแบบสำรวจรายวิชาที่บันทึกล่าสุดในระบบออนไลน์ แล้วเทียบกับโครงสร้างหลักสูตรของปีการศึกษานั้นทันที
   (ไม่ต้องรอไฟล์ Excel) · ระดับชั้นที่ยังใช้รหัสเดิมไม่ตรวจ */
const PFX_DEPT={'ท':'ภาษาไทย','ค':'คณิตศาสตร์','ว':'วิทยาศาสตร์','ส':'สังคมศึกษาฯ','พ':'สุขศึกษาและพลศึกษา','ศ':'ศิลปะ','ง':'การงานอาชีพ','อ':'ภาษาต่างประเทศ','จ':'ภาษาต่างประเทศ','ญ':'ภาษาต่างประเทศ','ฝ':'ภาษาต่างประเทศ','I':'ภาษาต่างประเทศ','ก':'แนะแนว'};
function svCurRun(){const [y,s]=String(SVT).split('-'),term=s==='1'?'t1':'t2',old=((settings().curOld||CUR_OLD)[y]||[]),CD=curData()||{};
  const act={},tdept={};
  Object.entries(SV.rows).forEach(([code,r])=>{if(code[0]==='_')return;tdept[code]=r.dept||'';
    (r.subj||[]).forEach(x=>{if(!x.code)return;parseCls(x.cls).forEach(c=>{const a=((act[c]??={})[x.code]??={per:0,ts:[],name:x.name||''});a.per=Math.max(a.per,+x.per||0);a.ts.push({code,name:r.name||code,per:+x.per||0});});});});
  const out=[],classes=Object.keys(act).sort(sortCls);let checked=0,skipOld=new Set(),skipBase=new Set();
  classes.forEach(c=>{const lv=+String(c)[0];if(old.includes(lv)){skipOld.add(lv);return;}const k=curKey(c);if(!k||!CD[k]){skipBase.add(c);return;}checked++;
    const exp={};(CD[k][term]||[]).forEach(([code,name,per])=>exp[code]={name,per});const A=act[c];
    Object.entries(exp).forEach(([code,e])=>{const a=A[code];const dept=PFX_DEPT[code[0]]||'';
      if(!a)out.push({c,code,name:e.name,cur:e.per,sv:0,ts:[],dept,sev:'orange',kind:'ยังไม่มีครูสอน'});
      else if(a.per!==e.per)out.push({c,code,name:e.name,cur:e.per,sv:a.per,ts:a.ts,dept:tdept[a.ts[0].code]||dept,sev:'orange',kind:'จำนวนคาบไม่ตรงหลักสูตร'});
      else out.push({c,code,name:e.name,cur:e.per,sv:a.per,ts:a.ts,dept:tdept[a.ts[0].code]||dept,sev:'ok',kind:'ตรง'});});
    Object.entries(A).forEach(([code,a])=>{if(exp[code])return;const near=Object.keys(exp).find(x=>x.slice(0,4)===code.slice(0,4)&&!A[x]);
      out.push({c,code,name:a.name,cur:0,sv:a.per,ts:a.ts,dept:tdept[a.ts[0].code]||PFX_DEPT[code[0]]||'',sev:'yellow',kind:near?`ไม่อยู่ในหลักสูตร · อาจเป็น ${near}`:'ไม่อยู่ในหลักสูตรของชั้นนี้'});});});
  return{out,checked,skipOld:[...skipOld],skipBase:[...skipBase],y,term};}
function svCurHTML(){const R=svCurRun();let L=R.out.filter(x=>!V.svdept||x.dept===V.svdept);const all=L;if(!V.svcurAll)L=L.filter(x=>x.sev!=='ok');
  const n=k=>all.filter(x=>x.kind===k||x.kind.startsWith(k)).length;
  const last=Object.entries(SV.rows).filter(([c])=>c[0]!=='_').map(([,r])=>r).sort((a,b)=>String(b.updated_at).localeCompare(String(a.updated_at)))[0];
  const by={};L.forEach(x=>(by[x.c]??=[]).push(x));
  return`<div class="sheet"><div class="sheet-head"><div><h2>เทียบหลักสูตร${V.svdept?' · '+esc(V.svdept):''}</h2>
      <div class="meta">ยึดหลักสูตรเป็นหลัก · ใช้แบบสำรวจออนไลน์ล่าสุด${last?` (บันทึกล่าสุด ${new Date(last.updated_at).toLocaleString('th-TH',{dateStyle:'short',timeStyle:'short'})} · ${esc(last.by||'')})`:''} · อัปเดตทันทีเมื่อมีผู้บันทึก · ตรวจ ${R.checked} ห้อง ภาคเรียนที่ ${R.term==='t1'?1:2}/${R.y}${R.skipOld.length?` · ม.${R.skipOld.join(', ม.')} ใช้รหัสเดิม ไม่ตรวจ`:''}</div></div>
      <button class="btn sm ghost" data-svcur="reload">โหลดแบบสำรวจล่าสุด</button></div>
    <div class="kpis"><div class="kpi bad"><b>${n('ยังไม่มีครูสอน')}</b><span>วิชาในหลักสูตรที่ยังไม่มีครูสอน</span></div><div class="kpi wait"><b>${n('จำนวนคาบไม่ตรง')}</b><span>จำนวนคาบไม่ตรงหลักสูตร</span></div><div class="kpi info"><b>${n('ไม่อยู่ในหลักสูตร')}</b><span>รหัสที่ไม่อยู่ในหลักสูตรของชั้น</span></div><div class="kpi ok"><b>${n('ตรง')}</b><span>ตรงหลักสูตร</span></div></div>
    <label class="one-chk"><input type="checkbox" id="svcurAll" ${V.svcurAll?'checked':''}> แสดงรายวิชาที่ตรงแล้วด้วย</label>
    ${L.length?`<table class="dt"><thead><tr><th style="width:80px">ชั้น</th><th style="width:90px">รหัส</th><th>ชื่อวิชา</th><th class="num">หลักสูตร</th><th class="num">แบบสำรวจ</th><th>ครูผู้สอน (แบบสำรวจ)</th><th>ผลตรวจ</th></tr></thead><tbody>
      ${Object.entries(by).map(([c,xs])=>xs.map((x,i)=>`<tr>${i?'':`<td rowspan="${xs.length}"><b>ม.${esc(c)}</b></td>`}<td class="code">${esc(x.code)}</td><td>${esc(x.name||'')}</td><td class="num">${x.cur||'–'}</td><td class="num">${x.sv||'–'}</td><td>${x.ts.map(t=>esc(t.code+' '+(typeof tShort==='function'&&TU('t'+t.code)?tShort(TU('t'+t.code)):t.name))+(x.ts.length>1?` (${t.per})`:'')).join(', ')||'<span class="note">–</span>'}</td><td><span class="tag ${x.sev==='orange'?'k-miss':x.sev==='yellow'?'k-over':'ok'}">${esc(x.kind)}</span></td></tr>`).join('')).join('')}</tbody></table>`:'<div class="warn ok"><span>ไม่พบจุดที่ไม่ตรงหลักสูตร</span></div>'}
    <div class="note">ถ้าหลักสูตรผิด แก้ได้ที่ ตั้งค่าระบบ → หลักสูตร / แผนการเรียน · ถ้าแบบสำรวจผิด ให้หัวหน้ากลุ่มสาระแก้ในแท็บ "กรอกแบบสำรวจรายบุคคล"</div></div>`;}
{const _p=svPickerHTML;svPickerHTML=function(){let h=_p();h=h.replace('</div>',`<button class="chip" data-svtab="cur" aria-pressed="${V.svtab==='cur'}">เทียบหลักสูตร</button></div>`);
  if(V.svtab==='cur'&&!h.includes('deptbar'))h+=svDeptBar();return h;};}
document.addEventListener('change',e=>{if(e.target.id==='svcurAll'){V.svcurAll=e.target.checked;render();}});
document.addEventListener('click',e=>{const b=e.target.closest('[data-svcur]');if(!b)return;SV.loaded=false;svLoad(true);});
