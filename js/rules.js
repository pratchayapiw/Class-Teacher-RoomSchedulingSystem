/* ---------- standing rules (เงื่อนไขประจำ): activities on fixed days/periods that carry over to every term ---------- */
const RDAYS=['จันทร์','อังคาร','พุธ','พฤหัสบดี','ศุกร์'];
const psTxt=ps=>{const a=[...(ps||[])].sort((x,y)=>x-y).map(p=>p+1);if(!a.length)return'';const out=[];let s=a[0],e=a[0];
  for(let i=1;i<=a.length;i++){if(a[i]===e+1){e=a[i];continue;}out.push(s===e?`${s}`:`${s}-${e}`);s=e=a[i];}return out.join(',');};
const psParse=t=>{const out=new Set();String(t||'').split(/[,\s]+/).forEach(x=>{const m=x.match(/^(\d+)(?:-(\d+))?$/);if(!m)return;const a=+m[1],b=+(m[2]||m[1]);for(let p=a;p<=b;p++)if(p>=1&&p<=NP)out.add(p-1);});return[...out].sort((a,b)=>a-b);};
function rulesHTML(){const S=settings(),R=S.rules||[],popt=v=>Array.from({length:NP},(_,i)=>`<option value="${i}" ${i===v?'selected':''}>คาบ ${i+1}</option>`).join('');
  const rows=R.map((r,i)=>`<tr data-ri="${i}">
    <td><select class="sel" data-rf="d">${RDAYS.map((d,k)=>`<option value="${k}" ${k===r.d?'selected':''}>${d}</option>`).join('')}</select></td>
    <td><input data-rf="ps" value="${esc(psTxt(r.ps))}" placeholder="7 หรือ 1-2" style="width:80px"></td>
    <td><input data-rf="label" value="${esc(r.label)}" placeholder="ชื่อกิจกรรม"></td>
    <td class="lvs">${[1,2,3,4,5,6].map(l=>`<label><input type="checkbox" data-rlv="${l}" ${(r.lv||[]).includes(l)?'checked':''}>ม.${l}</label>`).join('')}</td>
    <td class="ctr"><input type="checkbox" data-rf="cls" ${r.cls?'checked':''} aria-label="แสดงในตารางเรียน"></td>
    <td class="ctr"><input type="checkbox" data-rf="adv" ${r.adv?'checked':''} aria-label="ครูที่ปรึกษาระดับนั้น"></td>
    <td><select class="sel" data-rf="grp" aria-label="ครูที่เข้าประชุม">${[['','—'],['admin','ผู้บริหาร'],...(typeof GRP_DEF!=='undefined'?GRP_DEF.map(g=>[g.id,g.label]):[])].map(([v,l])=>`<option value="${v}" ${(r.admin?'admin':(r.grp||''))===v?'selected':''}>${l}</option>`).join('')}</select></td>
    <td class="act"><button class="btn sm ghost" data-rmv="${i}" ${i?'':'disabled'} title="เลื่อนขึ้น">↑</button><button class="btn sm ghost" data-rdel="${i}" aria-label="ลบ">×</button></td></tr>`).join('');
  const adm=DB.teachers.filter(t=>t.admin);
  return`<div class="sheet"><div class="sheet-head"><div><h2>เงื่อนไขประจำ</h2><div class="meta">ใช้ทุกภาคเรียน (ติดไปกับภาคเรียนใหม่อัตโนมัติ) · แสดงในตารางเรียน ตารางสอน และตอนพิมพ์ · ระบบจัดตารางอัตโนมัติจะไม่วางคาบเรียนทับ · ถ้าช่องเดียวกันมีหลายเงื่อนไข ใช้รายการที่อยู่บนก่อน</div></div></div>
    <div class="row"><div class="field"><label for="rlL">พักกลางวัน ม.1–ม.3</label><select class="sel" id="rlL">${popt(S.lunch.lower)}</select></div>
      <div class="field"><label for="rlU">พักกลางวัน ม.4–ม.6</label><select class="sel" id="rlU">${popt(S.lunch.upper)}</select></div>
      <div class="note">คาบโฮมรูม (08.20–08.50) แสดงในตารางสอนและตารางเรียนทุกตาราง</div></div>
    <div class="tt-wrap" style="border:0"><table class="dt rules"><thead><tr><th>วัน</th><th>คาบ</th><th>กิจกรรม</th><th>ระดับชั้น</th><th>ในตารางเรียน</th><th>ครูที่ปรึกษา<br>ระดับนั้น</th><th>ครูกลุ่มประชุม</th><th></th></tr></thead><tbody>${rows||'<tr><td colspan="8" class="note">ยังไม่มีเงื่อนไข</td></tr>'}</tbody></table></div>
    <div class="row"><button class="btn primary sm" data-radd="1">+ เพิ่มเงื่อนไข</button><button class="btn sm ghost" data-rreset="1">คืนค่าเริ่มต้นของโรงเรียน</button></div></div>
  <div class="sheet"><div class="sheet-head"><div><h2>ผู้บริหาร <span class="code">${adm.length} คน</span></h2><div class="meta">${adm.map(t=>esc(tShort(t))+' ('+esc(posOf(t))+')').join(' · ')||'ยังไม่มี'} · ตั้งค่าได้ที่แท็บ "ตำแหน่ง"</div></div><button class="btn sm" data-dtab-go="positions">ไปที่ตำแหน่ง ›</button></div></div>`;}
{const _dh=dataHTML;dataHTML=function(){return V.dtab==='rules'?rulesHTML():_dh();};}
{const _r=rulesHTML;rulesHTML=function(){return _r()+(typeof promoHTML==='function'?promoHTML():'');};}
const rEdit=fn=>mutate(()=>{const S=settings();S.rules=S.rules||[];return fn(S);});
document.addEventListener('change',e=>{if(!inTab('rules'))return;const t=e.target,tr=t.closest('tr[data-ri]');
  if(t.id==='rlL')return rEdit(S=>{S.lunch={...S.lunch,lower:+t.value};return'บันทึกคาบพัก ม.ต้นแล้ว';});
  if(t.id==='rlU')return rEdit(S=>{S.lunch={...S.lunch,upper:+t.value};return'บันทึกคาบพัก ม.ปลายแล้ว';});
  if(!tr)return;const i=+tr.dataset.ri;
  if(t.dataset.rlv)return rEdit(S=>{const r=S.rules[i],l=+t.dataset.rlv,s=new Set(r.lv||[]);t.checked?s.add(l):s.delete(l);r.lv=[...s].sort();return'บันทึกเงื่อนไขแล้ว';});
  const f=t.dataset.rf;if(!f)return;
  rEdit(S=>{const r=S.rules[i];
    if(f==='d')r.d=+t.value;else if(f==='ps'){const ps=psParse(t.value);if(!ps.length){toast('ใส่คาบเป็นตัวเลข เช่น 7 หรือ 1-2');return false;}r.ps=ps;}
    else if(f==='grp'){r.admin=t.value==='admin';if(!r.admin)delete r.admin;if(t.value&&t.value!=='admin')r.grp=t.value;else delete r.grp;}
    else if(f==='label'){if(!t.value.trim()){toast('ใส่ชื่อกิจกรรม');return false;}r.label=t.value.trim();}else r[f]=t.checked;return'บันทึกเงื่อนไขแล้ว';});});
document.addEventListener('click',e=>{if(!inTab('rules'))return;const b=e.target.closest('button');if(!b||!b.closest('#view'))return;const D=b.dataset;
  if(D.radd)return rEdit(S=>{S.rules.push({id:'r'+Date.now().toString(36),d:0,ps:[7],label:'กิจกรรมใหม่',lv:[],cls:true});return'เพิ่มเงื่อนไขแล้ว';});
  if(D.rmv)return rEdit(S=>{const i=+D.rmv;[S.rules[i-1],S.rules[i]]=[S.rules[i],S.rules[i-1]];return'เลื่อนลำดับแล้ว';});
  if(D.rdel){const i=+D.rdel,r=settings().rules[i];return askDel(`ลบเงื่อนไข "${r.label}" วัน${RDAYS[r.d]} คาบ ${psTxt(r.ps)}?`,'เงื่อนไขนี้จะไม่แสดงในตารางอีก',()=>rEdit(S=>{S.rules.splice(i,1);return'ลบเงื่อนไขแล้ว';}));}
  if(D.rreset)return askDel('คืนค่าเงื่อนไขเริ่มต้น?','เงื่อนไขที่แก้ไว้ทั้งหมดจะถูกแทนด้วยค่าเริ่มต้นของโรงเรียน',()=>rEdit(S=>{S.rules=JSON.parse(JSON.stringify(OFF.DEFAULT_RULES));return'คืนค่าเงื่อนไขเริ่มต้นแล้ว';}));
  if(D.dtabGo){V.dtab=D.dtabGo;V.sx=D.dtabGo;return render();}
  if(D.adm){const t=TU(D.adm);if(t)mutate(()=>{settings().adminTouched=true;t.admin=!t.admin;return`${t.admin?'เพิ่ม':'เอา'}${tShort(t)}${t.admin?'เป็น':'ออกจาก'}ผู้บริหารแล้ว`;});}});
