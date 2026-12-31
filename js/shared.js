/* ---------- shared helpers & settings ---------- */
window.AFTER=window.AFTER||[];
const IS_ARTIFACT=window.APP_ENV==='artifact';
function settings(){const s=DB.settings||(DB.settings={});
  s.school??='โรงเรียนวรราชาทินัดดามาตุวิทยา'; s.group??='กลุ่มสาระการเรียนรู้ภาษาต่างประเทศ'; s.term??='ภาคเรียนที่ 2 ปีการศึกษา 2569';
  s.appName??='ระบบจัดตารางสอน ตารางเรียน และตารางการใช้ห้อง'; s.division??='กลุ่มบริหารวิชาการ'; s.work??='งานจัดตารางสอน';
  s.head??=''; s.deputy??=''; s.director??='';
  s.lunch??={lower:3,upper:4}; s.maxDay??=6;
  if(!s.rules&&typeof OFF!=='undefined'){s.rules=JSON.parse(JSON.stringify(OFF.DEFAULT_RULES));s.rulesV=2;}
  if((s.rulesV||1)<2&&typeof OFF!=='undefined'){OFF.DEFAULT_RULES.filter(r=>r.grp&&!s.rules.some(x=>x.grp===r.grp)).forEach(r=>s.rules.push(JSON.parse(JSON.stringify(r))));s.rulesV=2;}
  if(typeof grpSeed==='function')grpSeed(s);
  if(!s.adminTouched&&!DB.teachers.some(t=>t.admin)){DB.lessons.forEach(L=>{if(L.type==='act'&&/ประชุม\s*(ผู้)?บริหาร/.test(L.act))L.tids.forEach(u=>{const t=DB.teachers.find(x=>x.uid===u);if(t)t.admin=true;});});} s.maxConsec??=4; s.spread??=true; s.avoidLast??=true; s.keep??=true;
  return s;}
{const base=render;let busy=false,again=false;render=function(){if(busy){again=true;return;}busy=true;try{base();}finally{busy=false;}if(again){again=false;render();}};}
const pend=()=>DB.pending||(DB.pending=[]);
const tcon=u=>{const c=DB.tcons||(DB.tcons={});return c[u]||(c[u]={off:[],maxDay:null});};
function downloadBlob(name,blob){const a=document.createElement('a');a.href=URL.createObjectURL(blob);a.download=name;document.body.appendChild(a);a.click();setTimeout(()=>{URL.revokeObjectURL(a.href);a.remove();},1500);}
const stamp=()=>{const t=new Date();return`${t.getFullYear()}${String(t.getMonth()+1).padStart(2,'0')}${String(t.getDate()).padStart(2,'0')}-${String(t.getHours()).padStart(2,'0')}${String(t.getMinutes()).padStart(2,'0')}`;};
