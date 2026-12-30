/* ---------- ตำแหน่งในโรงเรียน (school positions) ---------- */
const POS_ADMIN=['ผู้อำนวยการ','รองผู้อำนวยการ','ผู้ช่วยผู้อำนวยการ'];
const POS_DEFAULT=[...POS_ADMIN,'หัวหน้ากลุ่มสาระการเรียนรู้','ครู','ครูผู้ช่วย','พนักงานราชการ','ครูอัตราจ้าง','ครูต่างชาติ'];
function posList(){const S=settings();if(!Array.isArray(S.positions)||!S.positions.length)S.positions=[...POS_DEFAULT];return S.positions;}
function posOf(t){if(!t)return'';if(t.pos)return t.pos;if(t.admin)return'ผู้ช่วยผู้อำนวยการ';if(/^ENG/i.test(t.name))return'ครูต่างชาติ';return'ครู';}
const isAdminPos=p=>POS_ADMIN.includes(p)||/ผู้อำนวยการ/.test(p||'');
function positionsHTML(){const P=posList(),ds=depts(),cnt={};DB.teachers.forEach(t=>{const p=posOf(t);cnt[p]=(cnt[p]||0)+1;});
  const sel=t=>`<select class="sel" data-pos="${t.uid}" aria-label="ตำแหน่งของ ${esc(t.name)}">${[...new Set([...P,posOf(t)])].map(p=>`<option ${p===posOf(t)?'selected':''}>${esc(p)}</option>`).join('')}</select>`;
  const rows=d=>tSorted().filter(t=>!ds.length||tDept(t)===d).map(t=>`<tr data-q="${tq(t)}" class="qrow"><td class="code">${esc(t.code)}</td><td>${esc(t.name)}</td><td>${sel(t)}</td><td class="note">${advisedBy(t.code).length?'ครูที่ปรึกษา ม.'+esc(advisedBy(t.code).join(', ม.')):''}</td></tr>`).join('');
  return`<div class="sheet"><div class="sheet-head"><div><h2>ตำแหน่งในโรงเรียน</h2><div class="meta">ใช้กับเงื่อนไขประจำ (ผู้อำนวยการ รองผู้อำนวยการ ผู้ช่วยผู้อำนวยการ = ผู้บริหาร เข้าประชุมผู้บริหาร) แสดงในตารางสอน และใช้ช่องลงนามตอนพิมพ์ · ครูที่ปรึกษาดึงจากข้อมูลครูที่ปรึกษา</div></div>
      <div class="stats">${P.filter(p=>cnt[p]).map(p=>`<span><b>${cnt[p]}</b>${esc(p)}</span>`).join('')}</div></div>
    <div class="qscope">${searchBox('พิมพ์ชื่อหรือรหัสครู')}
      ${ds.length?ds.map(d=>`<div class="qg"><h3 class="dh" style="--dot:${DEPT_DOT[d]||'var(--muted)'}">${esc(d)}</h3><table class="dt pos"><tbody>${rows(d)}</tbody></table></div>`).join(''):`<table class="dt pos"><tbody>${rows('')}</tbody></table>`}</div></div>
  <div class="sheet"><div class="sheet-head"><div><h2>รายการตำแหน่ง</h2><div class="meta">เพิ่มหรือแก้ชื่อตำแหน่งได้ บรรทัดละ 1 ตำแหน่ง</div></div></div>
    <textarea class="ta" id="posTa" rows="6">${esc(P.join('\n'))}</textarea><div class="row"><button class="btn primary sm" id="posSave">บันทึกรายการตำแหน่ง</button></div>
    <div class="form-grid">${['director','deputy','head'].map(k=>`<div class="field"><label for="ps_${k}">${{director:'ชื่อผู้อำนวยการ (ช่องลงนาม)',deputy:'ชื่อรองผู้อำนวยการกลุ่มบริหารวิชาการ',head:'ชื่อหัวหน้ากลุ่มสาระ (ช่องลงนาม)'}[k]}</label><input id="ps_${k}" data-set="${k}" value="${esc(settings()[k]||'')}" placeholder="ชื่อ-นามสกุล"></div>`).join('')}</div></div>`;}
{const _dh=dataHTML;dataHTML=function(){return V.dtab==='positions'?positionsHTML():_dh();};}
document.addEventListener('change',e=>{const s=e.target.closest('[data-pos]');if(!s)return;const t=TU(s.dataset.pos);if(!t)return;
  mutate(()=>{settings().adminTouched=true;t.pos=s.value;t.admin=isAdminPos(s.value);return`ตั้งตำแหน่ง${tShort(t)}เป็น${s.value}แล้ว`;});});
document.addEventListener('click',e=>{if(e.target.id!=='posSave')return;const list=[...new Set($('#posTa').value.split('\n').map(x=>x.trim()).filter(Boolean))];
  if(!list.length){toast('ต้องมีอย่างน้อย 1 ตำแหน่ง');return;}mutate(()=>{settings().positions=list;return'บันทึกรายการตำแหน่งแล้ว';});});
/* rows inside the position table follow the search box too */
AFTER.push(()=>document.querySelectorAll('.qscope').forEach(sc=>{const inp=sc.querySelector('.pk-q');if(!inp)return;const q=inp.value.trim().toLowerCase();
  sc.querySelectorAll('tr.qrow').forEach(r=>{r.hidden=!!q&&!r.dataset.q.includes(q);});sc.querySelectorAll('.qg').forEach(g=>{if(g.querySelector('tr.qrow'))g.hidden=!!q&&!g.querySelector('tr.qrow:not([hidden])');});}));
document.addEventListener('input',e=>{if(!e.target.classList.contains('pk-q'))return;const sc=e.target.closest('.qscope');if(!sc||!sc.querySelector('tr.qrow'))return;const q=e.target.value.trim().toLowerCase();
  sc.querySelectorAll('tr.qrow').forEach(r=>{r.hidden=!!q&&!r.dataset.q.includes(q);});sc.querySelectorAll('.qg').forEach(g=>{g.hidden=!!q&&!g.querySelector('tr.qrow:not([hidden])');});});
