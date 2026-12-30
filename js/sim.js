/* ---------- โหมดจำลองภาคเรียนใหม่: ทดลองสำรวจ → จัดตาราง โดยไม่แตะข้อมูลจริง (เก็บในเครื่องนี้เท่านั้น ไม่บันทึกออนไลน์) ---------- */
const IS_SIM=String(TERM_SEL).startsWith('sim-');
const SIM_ID='sim-2570-1';
function simStart(raw,src,label){const keep=/ชุมนุม|ลูกเสือ|ประชุม|PLC|บำเพ็ญ|สาธารณ|ติว|ซ่อมเสริม/;
  const S=JSON.parse(JSON.stringify(settings()));S.term=label;
  const subjects=JSON.parse(JSON.stringify(DB.subjects));raw.forEach(t=>t.items.forEach(it=>{const s=subjects.find(x=>x.code===it.code);if(!s)subjects.push({code:it.code,name:it.name||''});else if(!s.name&&it.name)s.name=it.name;}));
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
{const _rh=reqHTML;reqHTML=function(){return`<div class="simbox"><div><b>จำลองภาคเรียนที่ 1 ปีการศึกษา 2570 · กลุ่มสาระการเรียนรู้ภาษาต่างประเทศ</b><span>ใช้ผลสำรวจจำลองของครู 15 คน (สร้างจากภาระงานจริง 2/2569 เปลี่ยนรหัสวิชาเป็นภาคเรียนที่ 1) เปิดตารางว่างพร้อมกิจกรรมประจำ แล้วลองจัดในเมนูจัดตาราง · ไม่กระทบข้อมูลจริง</span></div>
    <div class="row"><button class="btn primary sm" id="simGo" ${IS_SIM?'disabled':''}>${IS_SIM?'อยู่ในโหมดจำลองแล้ว':'เริ่มจำลอง'}</button><a class="btn sm" href="samples/${encodeURIComponent('สำรวจรายวิชาที่สอน_1-2570_ภาษาต่างประเทศ_จำลอง.xlsx')}" download>ดาวน์โหลดไฟล์สำรวจจำลอง (.xlsx)</a></div></div>`+_rh();};}
document.addEventListener('click',e=>{if(e.target.id!=='simGo'||IS_SIM)return;if(typeof SIM_FL_2570==='undefined')return;
  ask('เริ่มจำลองภาคเรียนที่ 1/2570?','ระบบจะเปิดภาคเรียนจำลองในเครื่องนี้ (ตารางว่าง + กิจกรรมประจำ + วิชาจากผลสำรวจจำลองของกลุ่มสาระภาษาต่างประเทศ) แล้วพาไปที่เมนูจัดตาราง · ตารางจริงไม่เปลี่ยน',()=>simStart(JSON.parse(JSON.stringify(SIM_FL_2570)),'สำรวจรายวิชาที่สอน_1-2570_ภาษาต่างประเทศ_จำลอง.xlsx','ภาคเรียนที่ 1 ปีการศึกษา 2570 (จำลอง)'),'เริ่มจำลอง');});
