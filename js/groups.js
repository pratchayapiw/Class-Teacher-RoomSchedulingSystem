/* ---------- กลุ่มประชุมประจำ (ประชุมวิชาการ · ประชุมหัวหน้าระดับ) และหัวหน้าระดับชั้น ----------
   members are stored on the teacher: t.grps=['acad','lvh'], t.duty='นายทะเบียน' (optional job title in that meeting)
   level heads: settings.lvHead={1:'0326',…} (teacher codes); a level head is always a member of 'lvh' */
const GRP_DEF=[
  {id:'acad',label:'ประชุมวิชาการ',who:'รองผู้อำนวยการฝ่ายวิชาการ เลขานุการฝ่ายบริหารวิชาการ นายทะเบียน หัวหน้างานวัดผล หัวหน้ากลุ่มสาระทั้ง 8 กลุ่มสาระ งานแนะแนว และงานเทคโนโลยี',
   duties:['รองผู้อำนวยการฝ่ายวิชาการ','ผู้ช่วยผู้อำนวยการฝ่ายบริหารวิชาการ (หัวหน้าวิชาการ)','เลขานุการฝ่ายบริหารวิชาการ','นายทะเบียน','หัวหน้างานวัดและประเมินผลการศึกษา','หัวหน้ากลุ่มสาระการเรียนรู้','หัวหน้างานแนะแนว','หัวหน้างานเทคโนโลยี']},
  {id:'lvh',label:'ประชุมหัวหน้าระดับ',who:'หัวหน้าระดับชั้น ม.1–ม.6 และผู้ช่วยผู้อำนวยการฝ่ายกิจการนักเรียน (ตามคำสั่ง 2/2569)',duties:['ผู้ช่วยผู้อำนวยการฝ่ายกิจการนักเรียน','ผู้ช่วยหัวหน้าระดับ']}];
/* from the teaching order 2/2569 (กิจกรรมประชุมหัวหน้าระดับ) + the head of ม.1 named by the user (ครูคณัฐนันท์) */
const ACAD_DUTY={'0401':['ผู้ช่วยผู้อำนวยการฝ่ายบริหารวิชาการ (หัวหน้าวิชาการ)','ผู้ช่วยผู้อำนวยการ'],'0506':['เลขานุการฝ่ายบริหารวิชาการ'],'0301':['นายทะเบียน',null],'0403':['หัวหน้างานวัดและประเมินผลการศึกษา'],'0303':['หัวหน้ากลุ่มสาระการเรียนรู้','หัวหน้ากลุ่มสาระการเรียนรู้'],'0905':['หัวหน้ากลุ่มสาระการเรียนรู้','หัวหน้ากลุ่มสาระการเรียนรู้']};
const LVHEAD_DEFAULT={1:'0703',2:'0507',3:'0402',4:'0309',5:'0909',6:'0913'},LVH_EXTRA={'0323':'ผู้ช่วยผู้อำนวยการฝ่ายกิจการนักเรียน'};
const inGrp=(t,g)=>!!t&&(t.grps||[]).includes(g);
function grpSet(t,g,on){const s=new Set(t.grps||[]);on?s.add(g):s.delete(g);t.grps=[...s];if(!t.grps.length)delete t.grps;}
/* first run per data set: members of ประชุมวิชาการ from the meeting periods already in the timetable, level heads from the school list */
function grpSeed(s){const n=(DB.teachers||[]).length;if(!n)return;
  if((s.lvHeadV||0)<3){const old=Object.values(s.lvHead||{});s.lvHead={...LVHEAD_DEFAULT};s.lvHeadV=3;
    old.forEach(c=>{const t=c&&DB.teachers.find(x=>x.code===c);if(t&&!lvHeadOf(t).length&&!LVH_EXTRA[c])grpSet(t,'lvh',false);});
}
  /* extra members are added once per data set (they can be removed later and stay removed) */
  /* หน้าที่ในประชุมวิชาการ + ตำแหน่ง ตามที่ผู้ใช้แจ้ง (31 ธ.ค. 2569) · ทำครั้งเดียวต่อชุดข้อมูล */
  if((s.acadDutyV||0)<1){Object.entries(ACAD_DUTY).forEach(([c,[duty,pos]])=>{const t=DB.teachers.find(x=>x.code===c);if(!t)return;grpSet(t,'acad',true);t.duty=duty;if(pos)t.pos=pos;else if(pos===null)delete t.pos;});
    DB.teachers.forEach(t=>{if(t.duty==='หัวหน้างานวัดผล')t.duty='หัวหน้างานวัดและประเมินผลการศึกษา';});s.acadDutyV=1;}
  s.lvhX??=[];Object.entries(LVH_EXTRA).forEach(([c,d])=>{const t=DB.teachers.find(x=>x.code===c);if(t&&!s.lvhX.includes(c)){grpSet(t,'lvh',true);t.dutyL??=d;s.lvhX.push(c);}});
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
    const dk=G.id==='lvh'?'dutyL':'duty';
    const dutyCell=t=>G.id==='lvh'&&lvHeadOf(t).length?'หัวหน้าระดับ ม.'+lvHeadOf(t).join(', ม.'):`<select class="sel" data-gduty="${G.id}|${t.uid}" aria-label="หน้าที่ของ ${esc(t.name)}"><option value="">— หน้าที่ —</option>${G.duties.map(d=>`<option ${t[dk]===d?'selected':''}>${esc(d)}</option>`).join('')}</select>`;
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
  if(el.dataset.gduty){const [g,u]=el.dataset.gduty.split('|'),k=g==='lvh'?'dutyL':'duty',t=TU(u);if(t)mutate(()=>{if(el.value)t[k]=el.value;else delete t[k];return`บันทึกหน้าที่ของ${tShort(t)}แล้ว`;});}});
document.addEventListener('click',e=>{if(!inTab('meet'))return;const b=e.target.closest('button');if(!b)return;const D=b.dataset;
  if(D.dtabGo2){V.sx=D.dtabGo2;V.dtab=D.dtabGo2;return render();}
  if(D.gadd){const G=GRP_DEF.find(g=>g.id===D.gadd),t=TU(($('#gadd_'+D.gadd)||{}).value);if(!t){toast('เลือกครูก่อน');return;}
    return mutate(()=>{grpSet(t,G.id,true);return`เพิ่ม${tShort(t)}ใน${G.label}แล้ว`;});}
  if(D.gdel){const [g,u]=D.gdel.split('|'),G=GRP_DEF.find(x=>x.id===g),t=TU(u);if(!t)return;
    askDel(`เอา${tShort(t)}ออกจาก${G.label}?`,'ช่องประชุมจะไม่แสดงในตารางสอนของครูคนนี้อีก',()=>mutate(()=>{grpSet(t,g,false);delete t[g==='lvh'?'dutyL':'duty'];return`เอา${tShort(t)}ออกจาก${G.label}แล้ว`;}));}});
/* ---------- คาบที่ชนกับกิจกรรมประจำ/ประชุม → ย้ายออกไปไว้นอกตาราง (ถาดรอวาง) ---------- */
const nmAct=x=>String(x||'').replace(/ผู้|\s|ม\.\d(\/\d+)?/g,'');
function ruleClashes(){const out=[];
  DB.lessons.forEach(L=>{let why='',who=[];
    for(const u of L.tids){const r=appRule('teacher',u,L.d,L.p);if(r&&!(L.type==='act'&&(nmAct(L.act).includes(nmAct(r))||nmAct(r).includes(nmAct(L.act))))){who.push(u);why=why||`${tShort(TU(u))}: ${r}`;}}
    if(L.cls&&L.type==='subj'&&!L.appr){const r=appRule('class',L.cls,L.d,L.p);if(r){why=`ม.${L.cls}: ${r}`;who=[...L.tids];}}
    /* a subject moves as a whole (the class moves with it); a shared activity only lets the clashing teachers go */
    if(why)out.push({L,why,who,split:L.type==='act'&&who.length<L.tids.length});});
  return out;}
function unplaceClashes(){const list=ruleClashes();if(!list.length){toast('ไม่มีคาบที่ชนกับกิจกรรมประจำ');return;}
  const R=typeof reqData==='function'?reqData():{t:{}};
  const inReq=L=>L.type==='subj'&&L.tids.some(u=>{const t=TU(u);return t&&(R.t[t.code]||[]).some(it=>it.code===L.code&&(it.cls===L.cls||it.cls===baseCls(L.cls)));});
  const by={};list.forEach(({why})=>{const k=why.split(': ')[1];by[k]=(by[k]||0)+1;});
  ask(`ย้ายคาบที่ชนออกไปไว้นอกตาราง ${list.length} คาบ?`,`ทับ ${Object.entries(by).map(([k,n])=>k+' '+n+' คาบ').join(' · ')} — คาบเหล่านี้จะไปรอในถาด "รอวาง" ของเมนูจัดตาราง แล้วค่อยแตะวางในช่องที่ว่าง (กดเลิกทำได้)`,()=>mutate(()=>{
    const ids=new Set(list.filter(x=>!x.split).map(x=>x.L.id));
    const toPend=(L,tids)=>{const same=pend().find(P=>(P.act||'')===(L.type==='act'?L.act:'')&&P.code===(L.code||'')&&P.cls===(L.cls||'')&&P.room===(L.room||'')&&P.tids.join()===tids.join());
      if(same)same.n++;else pend().push({id:uid('P'),code:L.code||'',...(L.type==='act'?{act:L.act}:{}),cls:L.cls||'',room:L.room||'',tids:[...tids],n:1,dbl:false,from:'clash'});};
    list.forEach(({L,who,split})=>{if(split){L.tids=L.tids.filter(u=>!who.includes(u));toPend(L,who);return;}
      if(!inReq(L))toPend(L,L.tids);});   /* subjects in the survey are already counted by the survey tray */
    DB.lessons=DB.lessons.filter(L=>!ids.has(L.id));
    return`ย้าย ${list.length} คาบที่ชนออกไปไว้ในถาดรอวางแล้ว${list.some(x=>x.split)?' (กิจกรรมที่สอนหลายคน ย้ายเฉพาะครูที่ชน)':''}`;}),'ย้ายออก');}
document.addEventListener('click',e=>{if(e.target.closest('[data-unclash]')){e.stopImmediatePropagation();unplaceClashes();}},true);
/* ---------- การเลื่อนชั้นปีการศึกษาใหม่ ----------
   ม.ต้น (ม.1–3): เลือกครูที่ปรึกษาใหม่ทุกปี · ม.ปลาย (ม.4–6): ครูที่ปรึกษาและแผนการเรียนเลื่อนขึ้นตามรุ่น (4/3Com → 5/3Com → 6/3Com) */
function promoCfg(){const S=settings();S.promo??={lowerNew:true,upperFollow:true};return S.promo;}
/* next year's class id for a class this year ('' = graduates / new cohort decides) */
function promoteCls(c){const m=String(c).match(/^(\d)\/(\d+)(.*)$/);if(!m)return'';const lv=+m[1];
  if(lv>=6||lv===3)return'';return`${lv+1}/${m[2]}${lv>=4?m[3]:''}`;}
function advNextYear(){const A=typeof CLASS_ADVISORS!=='undefined'?CLASS_ADVISORS:{},P=promoCfg(),out={},freed=[];
  Object.keys(A).forEach(c=>{const lv=+c[0];
    if(lv>=4&&lv<=5&&P.upperFollow)out[promoteCls(c)]=A[c];
    else if(lv===6)freed.push(...A[c]);});
  return{adv:out,freed};}
function promoHTML(){const P=promoCfg(),N=advNextYear();const ks=Object.keys(N.adv).sort(sortCls);
  const nm=a=>{const t=a.id&&TU('t'+a.id);return esc(t?tShort(t):'ครู'+a.n);};
  return`<div class="sheet"><div class="sheet-head"><div><h2>การเลื่อนชั้นปีการศึกษาใหม่</h2><div class="meta">ใช้ตอนเปิดภาคเรียนที่ 1 ของปีใหม่ และกับเงื่อนไขที่ติ๊ก "ครูที่ปรึกษาระดับนั้น" (เช่น บำเพ็ญประโยชน์)</div></div></div>
    <label class="chk"><input type="checkbox" data-promo="lowerNew" ${P.lowerNew?'checked':''}> ม.ต้น (ม.1–ม.3) เลือกครูที่ปรึกษาใหม่ทุกปี</label>
    <label class="chk"><input type="checkbox" data-promo="upperFollow" ${P.upperFollow?'checked':''}> ม.ปลาย (ม.4–ม.6) ครูที่ปรึกษาและแผนการเรียนเลื่อนขึ้นตามรุ่น (เช่น 4/3Com → 5/3Com → 6/3Com)</label>
    ${ks.length?`<h3 class="dh">ครูที่ปรึกษาปีการศึกษาหน้า (ตามเงื่อนไข)</h3><div class="advgrid">${ks.map(c=>`<div><b>ม.${esc(c)}</b><span>${N.adv[c].map(nm).join(', ')}</span></div>`).join('')}</div>
    <div class="note">ม.1–ม.3 และ ม.4 รุ่นใหม่: เลือกครูที่ปรึกษาใหม่ · ครูที่ปรึกษา ม.6 ปัจจุบันว่างหลังนักเรียนจบ: ${N.freed.map(nm).join(', ')||'—'}</div>`:''}</div>`;}
document.addEventListener('change',e=>{const k=e.target.dataset&&e.target.dataset.promo;if(!k)return;mutate(()=>{promoCfg()[k]=e.target.checked;return'บันทึกเงื่อนไขการเลื่อนชั้นแล้ว';});});
