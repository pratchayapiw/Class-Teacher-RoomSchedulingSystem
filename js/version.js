/* ---------- เวอร์ชันของระบบ · มีอะไรใหม่ · แจ้งเมื่อมีเวอร์ชันใหม่ขึ้นเว็บ ---------- */
const APP_VERSION='2.4.0',APP_BUILD='2026-12-31';
const CHANGELOG=[
  ['2.4.0','31 ธ.ค. 2569',['ประชุมวิชาการ วันอังคาร คาบ 1–2 และประชุมหัวหน้าระดับ วันศุกร์ คาบ 7–8 เป็นเงื่อนไขประจำ แสดงในตารางสอนของผู้เข้าประชุม และระบบไม่ลงคาบสอนทับ','ตั้งค่าระบบ → ประชุม / หัวหน้าระดับ: เลือกหัวหน้าระดับชั้น ม.1–ม.6 เพิ่ม/เอาผู้เข้าประชุมออก (ยืนยัน 2 ครั้ง) ระบุหน้าที่ เช่น นายทะเบียน หัวหน้างานวัดผล','เงื่อนไขประจำ: เลือกกลุ่มครูที่เข้าประชุมได้ (ผู้บริหาร · ประชุมวิชาการ · ประชุมหัวหน้าระดับ)']],
  ['2.3.3','30 ธ.ค. 2569',['ตารางสอน ตารางเรียน ตารางห้อง: สีแยกตามรายวิชา (แต่ละวิชาในตารางได้สีของตัวเอง มีคำอธิบายสีใต้ตาราง) · สลับกลับเป็นสีตามกลุ่มสาระได้']],
  ['2.3.2','30 ธ.ค. 2569',['เพิ่มคาบเร็วขึ้น: แตะชิปวิชาของครู (จากไฟล์สำรวจและวิชาที่สอนอยู่) เติมรหัส ชั้น และห้องให้ทันที','ห้องเรียนใช้ห้องประจำของชั้นเป็นค่าเริ่มต้น แก้ได้','ช่องวันและคาบย่อไว้ แตะเมื่ออยากเลือกหลายช่อง']],
  ['2.3.1','30 ธ.ค. 2569',['หน้าต่างเพิ่ม/แก้คาบดูง่ายขึ้น: แสดงเฉพาะครูที่เลือก ค้นหาเพื่อเพิ่มครูสอนร่วม และแนะนำครูกลุ่มสาระเดียวกันที่ว่าง (แทนรายชื่อครูทั้งหมด 86 คน)','ตารางเลือกวันและคาบ: ช่องที่ไม่ว่างเป็นลายเทา ไม่มีข้อความรก (ชี้เพื่อดูเหตุผล)']],
  ['2.3.0','30 ธ.ค. 2569',['จำลองภาคเรียน 1/2570 จากตารางจริง 2/2569 ทั้งโรงเรียน: ดึงวิชา กิจกรรม ประชุม (รหัสวิชาเปลี่ยนเป็นภาคเรียนที่ 1) เลือกได้ว่าวิชารอจัดใหม่ หรือคัดลอกทั้งตาราง']],
  ['2.3.0','30 ธ.ค. 2569',['เมนูกระชับ: รวมตารางครู/เรียน/ห้องเป็น "ดูตาราง" · จัดการข้อมูลอยู่ในตั้งค่าระบบ · จัดอัตโนมัติอยู่ในหน้าจัดตาราง · ตัดภาพรวมรายวันและลิงก์ซ้ำ','ตัวเลือกภาคเรียนแสดงเฉพาะภาคเรียนที่มีข้อมูล','จำลองภาคเรียนที่ 1/2570 จากตารางจริง 2/2569 ทั้งโรงเรียน: ดึงวิชา กิจกรรม ประชุม รหัสวิชาลด 1 เลข (ท21102 → ท21101) ครูร่วมสอนติดไปด้วย','2 แบบ: กิจกรรม/ประชุมลงตารางแล้วแตะวางวิชาใหม่ หรือคัดลอกทั้งตารางแล้วปรับแก้']],
  ['2.2.1','30 ธ.ค. 2569',['จัดตารางเป็นเมนูหลัก อยู่บนสุดของแถบซ้าย และเปิดเป็นหน้าแรก']],
  ['2.2.0','30 ธ.ค. 2569',['โหมดจำลองภาคเรียนใหม่: ทดลองสำรวจและจัดตารางภาคเรียนที่ 1/2570 กลุ่มสาระภาษาต่างประเทศ โดยไม่กระทบตารางจริง (ตั้งค่าระบบ → รายวิชาที่สอน → เริ่มจำลอง)','ไฟล์สำรวจรองรับชั้นที่มีสาย เช่น 4/5Chi 5/6Math']],
  ['2.1.0','30 ธ.ค. 2569',['ตั้งชื่อเว็บ โรงเรียน ฝ่าย และงานได้ (ตั้งค่าระบบ → ทั่วไป) แสดงที่หัวเว็บของทุกคน','ระบบอัปเดตเวอร์ชัน: แสดงเวอร์ชัน มีอะไรใหม่ และแจ้งเมื่อมีเวอร์ชันใหม่ให้กดโหลด']],
  ['2.0.0','30 ธ.ค. 2569',['หน้าภาพรวม ตรวจสอบทั้งโรงเรียน ค้นหากลาง หาห้อง/ครูว่าง','เมนูจัดตาราง: ตารางสอน ตารางเรียน ตารางห้องเชื่อมกัน แตะวิชาจากไฟล์สำรวจแล้ววางในช่องสีเขียว แก้ไขแบบเรียลไทม์','ตั้งค่าระบบ: เงื่อนไขประจำ เงื่อนไขรายบุคคล ตำแหน่ง รายวิชาที่สอน ครูที่ปรึกษา','นำเข้าจากโปรแกรม TRWIN · การลบต้องยืนยัน 2 ครั้ง','พิมพ์แบบประกาศ A4 แนวตั้ง 2 ตาราง/หน้า ลายเซ็นสแกน ฟอนต์ TH SarabunIT๙ · หน้าครูหาตาราง · ธีมมินิมอล']],
  ['1.5.0','ธ.ค. 2569',['ดึงตารางทั้งโรงเรียนจากฐานข้อมูล แยกตามกลุ่มสาระ','เทียบภาระงานตามคำสั่ง · ครูที่ปรึกษา · สำรวจรายวิชาออนไลน์ ร่างคำสั่ง Word','ฉบับสแกนลงนาม ธ.ค. 2569']],
  ['1.0.0','ต.ค. 2569',['ตารางครู ตารางเรียน ตารางห้อง ลากย้าย/สลับคาบ ครูร่วมสอน','สอนแทน แลกคาบ สรุปภาระงาน พิมพ์ Excel จัดตารางอัตโนมัติ บันทึกออนไลน์']]];
document.body.insertAdjacentHTML('beforeend',`<dialog id="dlgVer"><div class="dlg"><div class="dlg-head"><div><h3>มีอะไรใหม่</h3><div class="sub" id="verSub"></div></div><button type="button" class="x" data-ver="close" aria-label="ปิด">×</button></div><div id="verBody"></div></div></dialog>
<div class="upbar" id="upBar" hidden><span>มีเวอร์ชันใหม่ของระบบ <b id="upVer"></b></span><button class="btn sm" id="upGo">โหลดเวอร์ชันใหม่</button><button class="btn sm ghost" id="upLater">ภายหลัง</button></div>`);
function verBody(){return CHANGELOG.map(([v,d,xs],i)=>`<div class="verrow${i===0?' cur':''}"><b>เวอร์ชัน ${v}</b> <span class="note">${d}${i===0?' · ใช้อยู่':''}</span><ul>${xs.map(x=>`<li>${esc(x)}</li>`).join('')}</ul></div>`).join('');}
function openVer(){$('#verSub').textContent=`${settings().appName} · เวอร์ชัน ${APP_VERSION}`;$('#verBody').innerHTML=verBody();$('#dlgVer').showModal();}
$('#dlgVer').addEventListener('click',e=>{if(e.target.closest('[data-ver="close"]'))$('#dlgVer').close();});
$('#verChip').onclick=openVer;
/* header texts follow the shared settings */
AFTER.push(()=>{const S=settings(),dep=[S.division,S.work].filter(Boolean).join(' · ');
  const set=(id,v)=>{const el=document.getElementById(id);if(el&&el.textContent!==v)el.textContent=v;};
  set('brandName',S.appName);set('brandSchool',S.school);set('brandDept',dep);set('heroName',S.appName);set('heroSub',[S.school,dep].filter(Boolean).join(' · '));
  set('heroTerm',(typeof offTerm==='function'?offTerm():'')+(typeof IS_SIM!=='undefined'&&IS_SIM?' · จำลอง':''));set('verChip',`เวอร์ชัน ${APP_VERSION} · มีอะไรใหม่`);const t=`${S.appName} · ${S.school}`;if(document.title!==t)document.title=t;});
/* tell people once after an update */
setTimeout(()=>{let seen='';try{seen=localStorage.getItem('wr-ver')||'';localStorage.setItem('wr-ver',APP_VERSION);}catch(e){}
  if(seen&&seen!==APP_VERSION)toast(`อัปเดตเป็นเวอร์ชัน ${APP_VERSION} แล้ว · กด "มีอะไรใหม่" ที่แถบซ้ายเพื่อดูรายละเอียด`);},1800);
/* check for a newer version on the site (version.json is published with every update) */
let upSkip='';
async function checkUpdate(){if(IS_ARTIFACT||location.protocol==='file:')return;try{const r=await fetch('version.json?t='+Date.now(),{cache:'no-store'});if(!r.ok)return;const j=await r.json();
  if(j.version&&j.version!==APP_VERSION&&j.version!==upSkip){$('#upVer').textContent=j.version+(j.note?' · '+j.note:'');$('#upBar').hidden=false;}}catch(e){}}
$('#upGo').onclick=()=>{if(window.CL&&CL.dirty){toast('กำลังบันทึกข้อมูล รอสักครู่แล้วกดอีกครั้ง');return;}location.replace(location.pathname+'?v='+Date.now()+location.hash);};
$('#upLater').onclick=()=>{upSkip=$('#upVer').textContent.split(' ')[0];$('#upBar').hidden=true;};
setTimeout(checkUpdate,4000);setInterval(checkUpdate,5*60*1000);window.addEventListener('focus',()=>checkUpdate());
