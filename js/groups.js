/* ---------- กลุ่มประชุมประจำ (ประชุมวิชาการ · ประชุมหัวหน้าระดับ) และหัวหน้าระดับชั้น ----------
   members are stored on the teacher: t.grps=['acad','lvh'], t.duty='นายทะเบียน' (optional job title in that meeting)
   level heads: settings.lvHead={1:'0326',…} (teacher codes); a level head is always a member of 'lvh' */
const GRP_DEF=[
  {id:'acad',label:'ประชุมวิชาการ',who:'รองผู้อำนวยการฝ่ายวิชาการ เลขานุการฝ่ายบริหารวิชาการ นายทะเบียน หัวหน้างานวัดผล หัวหน้ากลุ่มสาระทั้ง 8 กลุ่มสาระ งานแนะแนว และงานเทคโนโลยี',
   duties:['รองผู้อำนวยการฝ่ายวิชาการ','เลขานุการฝ่ายบริหารวิชาการ','นายทะเบียน','หัวหน้างานวัดผล','หัวหน้ากลุ่มสาระการเรียนรู้','หัวหน้างานแนะแนว','หัวหน้างานเทคโนโลยี']},
  {id:'lvh',label:'ประชุมหัวหน้าระดับ',who:'หัวหน้าระดับชั้น ม.1–ม.6 (และผู้ช่วยที่เพิ่มเอง)',duties:[]}];
const LVHEAD_DEFAULT={1:'0326',2:'',3:'0402',4:'0309',5:'0310',6:'0406'};
const inGrp=(t,g)=>!!t&&(t.grps||[]).includes(g);
function grpSet(t,g,on){const s=new Set(t.grps||[]);on?s.add(g):s.delete(g);t.grps=[...s];if(!t.grps.length)delete t.grps;}
/* first run per data set: members of ประชุมวิชาการ from the meeting periods already in the timetable, level heads from the school list */
function grpSeed(s){const n=(DB.teachers||[]).length;if(!n)return;
  s.lvHead??={...LVHEAD_DEFAULT};
  Object.values(s.lvHead).forEach(c=>{const t=c&&DB.teachers.find(x=>x.code===c);if(t&&!inGrp(t,'lvh'))grpSet(t,'lvh',true);});
  if((s.grpSeeded||0)>=n)return;   /* re-seed (adding only) when a larger teacher list arrives, e.g. the whole school after a department file */
  DB.lessons.forEach(L=>{if(L.type==='act'&&/ประชุม\s*วิชาการ/.test(L.act||''))L.tids.forEach(u=>{const t=DB.teachers.find(x=>x.uid===u);if(t)grpSet(t,'acad',true);});});
  s.grpSeeded=n;}
const lvHeadOf=t=>{const L=settings().lvHead||{};return Object.keys(L).filter(l=>L[l]&&L[l]===t.code).map(Number);};
const grpRules=g=>(settings().rules||[]).filter(r=>r.grp===g);
const rWhen=r=>`วัน${RDAYS[r.d]} คาบ ${psTxt(r.ps)}`;
function tOpts(sel,skip){return tSorted().filter(t=>!skip||!skip(t)).map(t=>`<option value="${t.uid}" ${t.uid===sel?'selected':''}>${esc(t.name)}${tDept(t)?' · '+esc(tDept(t)):''}</option>`).join('');}
function meetHTML(){const S=settings(),L=S.lvHead||{};
  const lvRows=[1,2,3,4,5,6].map(l=>{const t=L[l]&&DB.teachers.find(x=>x.code===L[l]);
    return`<tr><th>ม.${l}</th><td><select class="sel" data-lvh="${l}" aria-label="หัวหน้าระดับชั้น ม.${l}"><option value="">— ยังไม่ได้เลือก —</option>${tOpts(t&&t.uid)}</select></td><td class="note">${t?esc(posOf(t)):'<span class="warn">ยังไม่ได้กำหนด</span>'}</td></tr>`;}).join('');
  const box=G=>{const mem=tSorted().filter(t=>inGrp(t,G.id)),R=grpRules(G.id);
    const dutyCell=t=>G.duties.length?`<select class="sel" data-gduty="${t.uid}" aria-label="หน้าที่ของ ${esc(t.name)}"><option value="">— หน้าที่ —</option>${G.duties.map(d=>`<option ${t.duty===d?'selected':''}>${esc(d)}</option>`).join('')}</select>`
      :(lvHeadOf(t).length?'หัวหน้าระดับ ม.'+lvHeadOf(t).join(', ม.'):'<span class="note">ผู้เข้าประชุมเพิ่ม</span>');
    const rows=mem.map(t=>`<tr><td class="code">${esc(t.code)}</td><td>${esc(t.name)}</td><td class="note">${esc(tDept(t)||'')}</td><td>${dutyCell(t)}</td><td class="act"><button class="btn sm ghost" data-gdel="${G.id}|${t.uid}" ${G.id==='lvh'&&lvHeadOf(t).length?'disabled title="เปลี่ยนหัวหน้าระดับด้านบนแทน"':''} aria-label="เอา ${esc(t.name)} ออก">✕</button></td></tr>`).join('');
    let check='';if(G.id==='acad'){const heads=mem.filter(t=>t.duty==='หัวหน้ากลุ่มสาระการเรียนรู้'),hd=new Set(heads.map(tDept)),miss=depts().filter(d=>!hd.has(d));
      const noDuty=mem.filter(t=>!t.duty).length;
      check=`<div class="note">หัวหน้ากลุ่มสาระ ${heads.length}/8${miss.length?` · ยังไม่ได้ระบุ: ${miss.map(esc).join(', ')}`:''}${noDuty?` · ยังไม่ได้เลือกหน้าที่ ${noDuty} คน`:''}</div>`;}
    return`<div class="sheet"><div class="sheet-head"><div><h2>${esc(G.label)} <span class="code">${mem.length} คน</span></h2>
      <div class="meta">${R.length?R.map(rWhen).join(' · '):'<span class="warn">ยังไม่มีเงื่อนไขประจำของกลุ่มนี้</span>'} · ${esc(G.who)} · ช่องนี้จะแสดงในตารางสอนของผู้เข้าประชุมและระบบจะไม่ลงคาบสอนทับ</div>${check}</div>
      <button class="btn sm" data-dtab-go2="rules">แก้วัน/คาบ ›</button></div>
      <table class="dt"><tbody>${rows||'<tr><td class="note">ยังไม่มีผู้เข้าประชุม</td></tr>'}</tbody></table>
      <div class="row"><select class="sel" id="gadd_${G.id}" aria-label="เลือกครูที่จะเพิ่มใน${esc(G.label)}"><option value="">— เลือกครู —</option>${tOpts('',t=>inGrp(t,G.id))}</select><button class="btn primary sm" data-gadd="${G.id}">+ เพิ่มผู้เข้าประชุม</button></div></div>`;};
  return`<div class="sheet"><div class="sheet-head"><div><h2>หัวหน้าระดับชั้น</h2><div class="meta">หัวหน้าระดับเข้า "ประชุมหัวหน้าระดับ" อัตโนมัติ · ติดไปกับภาคเรียนใหม่</div></div></div>
    <table class="dt lvh"><tbody>${lvRows}</tbody></table></div>${GRP_DEF.map(box).join('')}`;}
document.addEventListener('change',e=>{if(!inTab('meet'))return;const el=e.target;
  if(el.dataset.lvh){const l=el.dataset.lvh,t=TU(el.value);mutate(()=>{const S=settings(),L=S.lvHead||(S.lvHead={}),old=L[l]&&DB.teachers.find(x=>x.code===L[l]);
      L[l]=t?t.code:'';if(old&&!lvHeadOf(old).length)grpSet(old,'lvh',false);if(t)grpSet(t,'lvh',true);
      return t?`ตั้ง${tShort(t)}เป็นหัวหน้าระดับ ม.${l}แล้ว`:`ล้างหัวหน้าระดับ ม.${l}แล้ว`;});return;}
  if(el.dataset.gduty){const t=TU(el.dataset.gduty);if(t)mutate(()=>{if(el.value)t.duty=el.value;else delete t.duty;return`บันทึกหน้าที่ของ${tShort(t)}แล้ว`;});}});
document.addEventListener('click',e=>{if(!inTab('meet'))return;const b=e.target.closest('button');if(!b)return;const D=b.dataset;
  if(D.dtabGo2){V.sx=D.dtabGo2;V.dtab=D.dtabGo2;return render();}
  if(D.gadd){const G=GRP_DEF.find(g=>g.id===D.gadd),t=TU(($('#gadd_'+D.gadd)||{}).value);if(!t){toast('เลือกครูก่อน');return;}
    return mutate(()=>{grpSet(t,G.id,true);return`เพิ่ม${tShort(t)}ใน${G.label}แล้ว`;});}
  if(D.gdel){const [g,u]=D.gdel.split('|'),G=GRP_DEF.find(x=>x.id===g),t=TU(u);if(!t)return;
    askDel(`เอา${tShort(t)}ออกจาก${G.label}?`,'ช่องประชุมจะไม่แสดงในตารางสอนของครูคนนี้อีก',()=>mutate(()=>{grpSet(t,g,false);if(g==='acad')delete t.duty;return`เอา${tShort(t)}ออกจาก${G.label}แล้ว`;}));}});
