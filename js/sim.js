/* ---------- โหมดจำลองภาคเรียนใหม่: ทดลองสำรวจ → จัดตาราง โดยไม่แตะข้อมูลจริง (เก็บในเครื่องนี้เท่านั้น ไม่บันทึกออนไลน์) ---------- */
const IS_SIM=String(TERM_SEL).startsWith('sim-');
const SIM_ID='sim-2570-1';
/* term 2 → term 1 codes: อ23102 → อ23101, ภาษาอังกฤษ 6 → ภาษาอังกฤษ 5 */
const toT1=c=>{const m=String(c).match(/^([ก-ฮ]\d{3})(\d\d)$/);if(!m)return c;const n=+m[2];return m[1]+String(n%2===0?n-1:n).padStart(2,'0');};
const nameT1=n=>{const m=String(n||'').match(/^(.*?)(\d+)\s*$/);return m&&+m[2]%2===0?m[1]+(+m[2]-1):n||'';};
/* what each teacher teaches in the real timetable, as survey items (co-teachers kept) */
function reqFromReal(conv){const t={},nat=u=>/^ENG/i.test((TU(u)||{}).name||'');
  DB.lessons.forEach(L=>{if(L.type!=='subj')return;const main=L.tids.find(u=>!nat(u))||L.tids[0];const T=TU(main);if(!T)return;
    const code=conv?toT1(L.code):L.code,a=(t[T.code]??=[]);let it=a.find(x=>x.code===code&&x.cls===L.cls);
    if(!it){it={code,cls:L.cls,per:0,room:L.room,name:conv?nameT1(subjTitle(L.code)):subjTitle(L.code),co:L.tids.filter(u=>u!==main).map(u=>TU(u).code)};a.push(it);}it.per++;});
  return{t,un:[]};}
function simFromReal(mode){const conv=true,label='ภาคเรียนที่ 1 ปีการศึกษา 2570 (จำลองจากตารางจริง 2/2569)';
  const S=JSON.parse(JSON.stringify(settings()));S.term=label;const req=reqFromReal(conv);
  const subjects=JSON.parse(JSON.stringify(DB.subjects)).map(s=>({...s}));
  DB.subjects.forEach(s=>{const c=toT1(s.code);if(c!==s.code&&!subjects.some(x=>x.code===c))subjects.push({code:c,name:nameT1(s.name)});});
  const acts=DB.lessons.filter(L=>L.type==='act').map(L=>({...L,id:uid()}));
  const subj=mode==='copy'?DB.lessons.filter(L=>L.type==='subj').map(L=>({...L,id:uid(),code:toT1(L.code)})):[];
  const nd=finishDB({teachers:JSON.parse(JSON.stringify(DB.teachers)),lessons:[...acts,...subj],subjects,classes:JSON.parse(JSON.stringify(DB.classes)),rooms:JSON.parse(JSON.stringify(DB.rooms))});
  nd.settings=S;nd.tcons=JSON.parse(JSON.stringify(DB.tcons||{}));nd.req={src:'ตารางจริง ภาคเรียนที่ 2/2569',at:new Date().toISOString(),...req};nd.source={table:'simulation',term:label,from:'2569-2',mode};
  try{localStorage.setItem('wr-ftt-'+SIM_ID+'-v2',JSON.stringify({db:nd,v:{...V,view:mode==='copy'?'plan':'plan',tray:'teacher',place:null}}));localStorage.setItem('wr-term',SIM_ID);}catch(e){toast('บันทึกในเครื่องไม่ได้');return;}
  location.reload();}
function simStart(raw,src,label){const keep=/ชุมนุม|ลูกเสือ|ประชุม|PLC|บำเพ็ญ|สาธารณ|ติว|ซ่อมเสริม/;
  const S=JSON.parse(JSON.stringify(settings()));S.term=label;
  const subjects=JSON.parse(JSON.stringify(DB.subjects));const addS=(code,name)=>{const x=subjects.find(y=>y.code===code);if(!x)subjects.push({code,name:name||''});else if(!x.name&&name)x.name=name;};
  raw.forEach(t=>t.items.forEach(it=>addS(it.code,it.name)));
  const lessons=DB.lessons.filter(L=>L.type==='act'&&keep.test(L.act)).map(L=>({...L,id:uid()}));
  const nd=finishDB({teachers:JSON.parse(JSON.stringify(DB.teachers)),lessons,subjects,classes:JSON.parse(JSON.stringify(DB.classes)),rooms:JSON.parse(JSON.stringify(DB.rooms))});
  nd.settings=S;nd.tcons=JSON.parse(JSON.stringify(DB.tcons||{}));nd.req={src,at:new Date().toISOString(),raw,alias:{},...reqMatch(raw,{})};nd.source={table:'simulation',term:label};
  const first=DB.teachers.find(t=>nd.req.t[t.code]);
  try{localStorage.setItem('wr-ftt-'+SIM_ID+'-v2',JSON.stringify({db:nd,v:{...V,view:'plan',t:first?first.uid:V.t,tray:'teacher',place:null,dept:'ภาษาต่างประเทศ'}}));localStorage.setItem('wr-term',SIM_ID);}catch(e){toast('บันทึกในเครื่องไม่ได้');return;}
  location.reload();}
function simExit(){try{localStorage.setItem('wr-term',TERM_DEF);}catch(e){}location.reload();}
function simReset(){try{localStorage.removeItem('wr-ftt-'+SIM_ID+'-v2');localStorage.setItem('wr-term',TERM_DEF);}catch(e){}location.reload();}
/* the banner while simulating */
if(IS_SIM){document.body.classList.add('sim');$('.main').insertAdjacentHTML('afterbegin',`<div class="simbar"><b>โหมดจำลอง</b><span>${esc((DB.settings&&DB.settings.term)||'ภาคเรียนที่ 1 ปีการศึกษา 2570 (จำลอง)')} · ข้อมูลอยู่ในเครื่องนี้เท่านั้น ไม่บันทึกออนไลน์ ไม่กระทบตารางจริง</span><span class="spacer"></span><button class="btn sm" id="simExit">กลับภาคเรียนจริง</button><button class="btn sm ghost" id="simReset">ล้างการจำลอง</button></div>`);
  $('#simExit').onclick=simExit;$('#simReset').onclick=()=>askDel('ล้างการจำลอง?','ตารางที่ทดลองจัดในโหมดจำลองจะหายทั้งหมด',simReset);}
/* start button: ตั้งค่าระบบ → รายวิชาที่สอน */
{const _rh=reqHTML;reqHTML=function(){return`<div class="simbox real"><div><b>จำลองภาคเรียนที่ 1/2570 จากตารางจริง 2/2569 (ทั้งโรงเรียน)</b><span>ดึงวิชา กิจกรรม และประชุมจากตารางจริง ${DB.lessons.filter(L=>L.type==='subj').length} คาบเรียน · ${DB.lessons.filter(L=>L.type==='act').length} คาบกิจกรรม/ประชุม · รหัสวิชาเปลี่ยนเป็นภาคเรียนที่ 1 อัตโนมัติ (เช่น อ23102 → อ23101) · ครูร่วมสอนติดไปด้วย</span></div>
    <div class="row"><button class="btn primary sm" data-simreal="empty" ${IS_SIM?'disabled':''}>กิจกรรม/ประชุมลงตาราง · วิชารอจัด</button><button class="btn sm" data-simreal="copy" ${IS_SIM?'disabled':''}>คัดลอกทั้งตาราง แล้วปรับแก้</button></div></div>
  <div class="simbox"><div><b>จำลองภาคเรียนที่ 1 ปีการศึกษา 2570 · กลุ่มสาระการเรียนรู้ภาษาต่างประเทศ</b><span>ใช้ผลสำรวจจำลองของครู 15 คน เปิดตารางว่างพร้อมกิจกรรมประจำ แล้ววางวิชาในเมนูจัดตาราง · ไม่กระทบข้อมูลจริง</span></div>
    <div class="row"><button class="btn primary sm" id="simGo" ${IS_SIM?'disabled':''}>${IS_SIM?'อยู่ในโหมดจำลองแล้ว':'เริ่มจำลอง (ภาษาต่างประเทศ)'}</button><a class="btn sm" href="samples/${encodeURIComponent('สำรวจรายวิชาที่สอน_1-2570_ภาษาต่างประเทศ_จำลอง.xlsx')}" download>ดาวน์โหลดไฟล์สำรวจจำลอง (.xlsx)</a></div></div>`+_rh();};}
document.addEventListener('click',e=>{if(e.target.id!=='simGo'||IS_SIM)return;if(typeof SIM_FL_2570==='undefined')return;
  ask('เริ่มจำลองภาคเรียนที่ 1/2570?','ระบบจะเปิดภาคเรียนจำลองในเครื่องนี้ (ตารางว่าง + กิจกรรมประจำ + วิชาจากผลสำรวจจำลองของกลุ่มสาระภาษาต่างประเทศ) แล้วพาไปที่เมนูจัดตาราง · ตารางจริงไม่เปลี่ยน',()=>simStart(JSON.parse(JSON.stringify(SIM_FL_2570)),'สำรวจรายวิชาที่สอน_1-2570_ภาษาต่างประเทศ_จำลอง.xlsx','ภาคเรียนที่ 1 ปีการศึกษา 2570 (จำลอง)'),'เริ่มจำลอง');});
document.addEventListener('click',e=>{const b=e.target.closest('[data-simreal]');if(!b||IS_SIM)return;const m=b.dataset.simreal;
  ask(m==='copy'?'คัดลอกตารางจริงทั้งหมดไปจำลอง?':'ดึงวิชา กิจกรรม ประชุม จากตารางจริงไปจำลอง?',m==='copy'?'ภาคเรียนจำลองจะมีทุกคาบเหมือนตาราง 2/2569 (รหัสวิชาเป็นภาคเรียนที่ 1) ให้ย้ายหรือแก้ต่อได้':'กิจกรรมและประชุมทุกรายการลงตารางที่วันและคาบเดิม · รายวิชาทั้งหมดขึ้นในถาด "วิชาที่ต้องจัด" ให้แตะวางใหม่ · ตารางจริงไม่เปลี่ยน',()=>simFromReal(m),'เริ่มจำลอง');});
