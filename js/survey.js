/* ---------- online subject survey → next-term timetable & teaching order ---------- */
const SV_CFG=window.APP_CONFIG||{};
let SVT=SV_CFG.surveyTerm||(()=>{const [y,s]=String(SV_CFG.termId||'2569-2').split('-').map(Number);return s===2?`${y+1}-1`:`${y}-2`;})();
const termLabel=id=>{const sim=String(id).startsWith('sim-'),[y,s]=String(id).replace(/^sim-/,'').split('-');return`ภาคเรียนที่ ${s} ปีการศึกษา ${y}${sim?' (จำลอง)':''}`;};
const termShort=id=>{const [y,s]=String(id).replace(/^sim-/,'').split('-');return`${s}/${y}`;};
const SV_Q=new URLSearchParams(location.search),SV_LINK=SV_Q.get('survey')||'',SV_LINKDEPT=SV_Q.get('dept')||'';
const SV={key:'',rows:{},loaded:false,loading:false,err:'',open:'',edit:null,addNew:false};
let SV_LS='wr-survey-'+SVT;
const SV_ACTS=['กิจกรรมชุมนุม','กิจกรรมลูกเสือ-เนตรนารี','กิจกรรมเพื่อสังคมและสาธารณประโยชน์','กิจกรรมบำเพ็ญประโยชน์/ประชุมระดับ','กิจกรรมค้นคว้าอิสระ','กิจกรรมซ่อมเสริม','กิจกรรมติว O-NET','กิจกรรมส่งเสริมวิชาการ'];
const SV_STAT={draft:['กำลังกรอก','wait'],sent:['ส่งแล้ว','info'],ok:['หัวหน้าตรวจแล้ว','ok']};
const SV_COMMITTEE='นายธัชวรรธน์ เจริญภิรมย์บวร|ผู้อำนวยการ|ประธานกรรมการ\nนางสาวชิราภรณ์ อ่อนสลวย|รองผู้อำนวยการ|รองประธานกรรมการ\nนางสาวภูริชญา อินทรพรรณ|รองผู้อำนวยการ|รองประธานกรรมการ\nนายจิรัตน์ แพ่งศรี|รองผู้อำนวยการ|รองประธานกรรมการ\nว่าที่ ร.ต.หญิง สายสมร บุญยม|ครู|กรรมการ\nนายกฤษณ์ สอนดี|ครู|กรรมการ\nนายฉลอง คุณประทุม|ครู|กรรมการ\nนางสาวสุทธารัตน์ เลื่อมใส|ครู|กรรมการ\nนางสาวพรรณิดา อุทธา|รองผู้อำนวยการ|กรรมการและเลขานุการ\nนางเหมือนฝัน เสนีวงศ์ ณ อยุธยา|ครู|กรรมการและผู้ช่วยเลขานุการ';
const ORDER_SECTIONS=[['ภาษาไทย',['ภาษาไทย']],['คณิตศาสตร์',['คณิตศาสตร์']],['วิทยาศาสตร์และเทคโนโลยี',['วิทยาศาสตร์','คอมพิวเตอร์']],['สังคมศึกษา ศาสนาและวัฒนธรรม',['สังคมศึกษาฯ']],['สุขศึกษาและพลศึกษา',['สุขศึกษาและพลศึกษา']],['ศิลปะ',['ศิลปะ']],['การงานอาชีพ',['การงานอาชีพ']],['ภาษาต่างประเทศ',['ภาษาต่างประเทศ']],['แนะแนว',['แนะแนว']]];

const SV_PLAN=[['ต้นเดือน ก.พ.','สำรวจรายวิชาที่สอน','หัวหน้ากลุ่มสาระ / ครู'],['กลางเดือน ก.พ.','จัดคาบสอนตามแผนการเรียน ม.ปลาย','งานหลักสูตร / หัวหน้ากลุ่มสาระ'],['ภายในปลายเดือน ก.พ.','ประชุมกลุ่มสาระ แบ่งวิชา จัดตารางสอน และส่งแบบสำรวจ','หัวหน้ากลุ่มสาระ'],['7 วัน','ตรวจว่าครบทุกห้องและภาระงานเป็นธรรม','กลุ่มบริหารวิชาการ'],['7 วัน','จัดตารางในระบบ แล้วออกคำสั่ง','งานจัดตารางสอน'],['7 วัน','ผู้อำนวยการ / รองผู้อำนวยการ ลงนาม','ผู้บริหาร'],['7 วัน','ประกาศตารางสอนและคำสั่ง','กลุ่มบริหารวิชาการ']];
function svPlanHTML(){return`<div class="plan">${SV_PLAN.map((p,i)=>`<div class="plan-s"><span class="plan-n">${i+1}</span><div><b>${esc(p[1])}</b><small>${esc(p[0])} · ${esc(p[2])}</small></div></div>`).join('')}</div>`;}
/* --- classes text ⇄ list --- */
function parseCls(txt){const out=[];let lv=null;
  String(txt||'').replace(/ม\.\s*/g,'').replace(/\s*[-–]\s*/g,'-').split(/[,\s]+/).map(s=>s.trim()).filter(Boolean).forEach(tok=>{
    let m=tok.match(/^(\d)\/(\d+)-(?:(\d)\/)?(\d+)$/);if(m){lv=m[1];for(let i=+m[2];i<=+m[4];i++)out.push(`${lv}/${i}`);return;}
    m=tok.match(/^(\d)\/(\S+)$/);if(m){lv=m[1];out.push(`${m[1]}/${m[2]}`);return;}
    m=tok.match(/^(\d+)$/);if(m&&lv)out.push(`${lv}/${m[1]}`);});
  return[...new Set(out)];}
function fmtCls(list){if(!list.length)return'';const by={};const odd=[];
  list.forEach(c=>{const m=String(c).match(/^(\d)\/(\d+)$/);if(m)(by[m[1]]??=[]).push(+m[2]);else odd.push(c);});
  const parts=Object.keys(by).sort().map(l=>{const a=[...new Set(by[l])].sort((x,y)=>x-y);
    const consec=a.length>2&&a.every((v,i)=>i===0||v===a[i-1]+1);
    return consec?`ม.${l}/${a[0]}-${l}/${a[a.length-1]}`:`ม.${l}/${a.join(',')}`;});
  return[...parts,...odd.map(c=>'ม.'+c)].join(' ');}
const resolveCls=c=>{if(DB.classes.some(x=>x.id===c))return c;const m=DB.classes.filter(x=>baseCls(x.id)===c);return m.length===1?m[0].id:c;};
const svSubjTotal=s=>parseCls(s.cls).length*(+s.per||0);
function svTotals(d){if(d&&d._total!=null)return{subj:d._subj,act:d._total-d._subj,total:d._total};const subj=(d.subj||[]).reduce((a,s)=>a+svSubjTotal(s),0),act=(d.act||[]).reduce((a,x)=>a+(+x.n||0),0);return{subj,act,total:subj+act};}

/* --- data --- */
/* สิทธิ์แก้แบบสำรวจ: ผู้ดูแลระบบ/ฝ่ายวิชาการ ทุกกลุ่มสาระ · หัวหน้ากลุ่มสาระ เฉพาะกลุ่มสาระตัวเอง */
function svCan(dept,code){if(canEdit())return true;return typeof CL!=='undefined'&&CL.role==='dept'&&!!CL.dept&&code!=='_meta'&&dept===CL.dept;}
const svSB=()=>{try{return SB||null;}catch(e){return null;}};
async function svLoad(force){if(SV.loading||(SV.loaded&&!force))return;SV.loading=true;
  const sb=svSB();
  if(sb){const {data,error}=await sb.from('subject_survey').select('*').eq('term',SVT);
    if(error){SV.err=error.message;}else{SV.rows={};data.forEach(r=>{if(r.teacher_code==='_meta'){SV.rows._meta=r.data.req||{};return;}SV.rows[r.teacher_code]={...r.data,dept:r.dept||r.data.dept,status:r.status,updated_at:r.updated_at,by:r.updated_by_email};});SV.err='';}}
  else{try{SV.rows=JSON.parse(localStorage.getItem(SV_LS)||'{}');}catch(e){SV.rows={};}}
  SV.loaded=true;SV.loading=false;render();}
async function svSave(code,d){
  const sb=svSB(),row={term:SVT,teacher_code:code,dept:d.dept||'',data:{name:d.name,dept:d.dept,subj:d.subj,act:d.act,req:d.req},status:d.status||'draft',updated_at:new Date().toISOString()};
  if(sb&&SV_LINK&&!svCan(d.dept,code)){if(code==='_meta')return false;row.updated_by_email='ลิงก์หัวหน้ากลุ่มสาระ'+(SV_LINKDEPT?' '+SV_LINKDEPT:'');
    const {error}=await sb.rpc('sv_save',{p_key:SV_LINK,p_row:{...row,by:row.updated_by_email}});
    if(error){toast('บันทึกไม่สำเร็จ: '+error.message);return false;}}
  else if(sb){if(!svCan(d.dept,code)){toast(CL.role==='dept'?'บัญชีนี้แก้ไขได้เฉพาะครูกลุ่มสาระ'+CL.dept:'เข้าสู่ระบบด้วยบัญชีผู้แก้ไข หรือเปิดจากลิงก์แบบสำรวจที่ได้รับ จึงจะบันทึกได้');return false;}
    row.updated_by_email=CL.user?.email||null;const {error}=await sb.from('subject_survey').upsert(row);
    if(error){toast('บันทึกไม่สำเร็จ: '+error.message);return false;}}
  if(code==='_meta')SV.rows._meta=row.data.req||{};else SV.rows[code]={...row.data,status:row.status,updated_at:row.updated_at,by:row.updated_by_email};
  if(!sb)try{localStorage.setItem(SV_LS,JSON.stringify(SV.rows));}catch(e){}
  return true;}
async function svDelete(code){const sb=svSB();
  const dd=(SV.rows[code]||{}).dept;if(sb&&SV_LINK&&!svCan(dd,code)){const {error}=await sb.rpc('sv_del',{p_key:SV_LINK,p_term:SVT,p_code:code});if(error){toast(error.message);return;}}
  else if(sb){if(!svCan(dd,code)){toast('ไม่มีสิทธิ์ลบแบบสำรวจของครูคนนี้');return;}const {error}=await sb.from('subject_survey').delete().eq('term',SVT).eq('teacher_code',code);if(error){toast(error.message);return;}}
  delete SV.rows[code];if(!sb)try{localStorage.setItem(SV_LS,JSON.stringify(SV.rows));}catch(e){}}
function svTeachers(){const m={};
  DB.teachers.forEach(t=>m[t.code]={code:t.code,name:t.name,dept:tDept(t)});
  Object.entries(SV.rows).forEach(([c,d])=>{if(c[0]==='_')return;m[c]={code:c,name:d.name||m[c]?.name||c,dept:d.dept||m[c]?.dept||''};});
  return Object.values(m).sort((a,b)=>a.code.localeCompare(b.code,undefined,{numeric:true}));}
function svDepts(){const s=new Set(svTeachers().map(t=>t.dept).filter(Boolean));return DEPT_ORDER.filter(d=>s.has(d)).concat([...s].filter(d=>!DEPT_ORDER.includes(d)));}
function svPrefill(code){const t=DB.teachers.find(x=>x.code===code);if(!t)return null;
  const Ls=DB.lessons.filter(L=>L.tids.includes(t.uid)),subj={},act={};
  Ls.forEach(L=>{if(L.type==='subj'){if(L.code==='Ind.Study')return;const g=(subj[L.code]??={cls:new Set(),n:0,co:new Set()});g.cls.add(baseCls(L.cls)||L.cls);g.n++;L.tids.filter(u=>u!==t.uid).forEach(u=>g.co.add(tShort(TU(u))));}
    else{const nm=L.act.replace(/\s+ม\.\s*\S+.*$/,'').trim();const g=(act[nm]??={n:0,cls:new Set()});g.n++;const c=actCls(L.act);if(c)g.cls.add(c);}});
  return{subj:Object.entries(subj).map(([code,g])=>({code,name:(typeof SUBJECT_NAMES!=='undefined'&&SUBJECT_NAMES[code])||'',cls:fmtCls([...g.cls]),per:Math.round(g.n/Math.max(1,g.cls.size)),co:[...g.co].join(', '),dbl:false})),
    act:Object.entries(act).map(([name,g])=>({name,cls:fmtCls([...g.cls]),n:g.n}))};}

/* --- view --- */
function svPickerHTML(){return'<div class="subtabs">'+[['fill','กรอกแบบสำรวจรายบุคคล'],['dept','สรุประดับกลุ่มสาระ'],['order','คำสั่งการสอน'],['build','สร้างตารางภาคเรียนใหม่']].filter(x=>!SV_LINK||['fill','dept'].includes(x[0])).map(([k,l])=>`<button class="chip" data-svtab="${k}" aria-pressed="${k===(V.svtab||'fill')}">${l}</button>`).join('')+'</div>'+(['fill','dept'].includes(V.svtab||'fill')?svDeptBar():'');}
function svDeptBar(){const ds=svDepts();return`<div class="chips deptbar"><span class="lvl">กลุ่มสาระ</span><button class="chip" data-svdept="" aria-pressed="${!V.svdept}">ทั้งหมด</button>${ds.map(d=>{const ts=svTeachers().filter(t=>t.dept===d),n=ts.filter(t=>['sent','ok'].includes(SV.rows[t.code]?.status)).length;return`<button class="chip" data-svdept="${esc(d)}" aria-pressed="${V.svdept===d}">${esc(d)} <span class="code">${n}/${ts.length}</span></button>`;}).join('')}</div>`;}
function surveyHTML(){if(!SV.loaded){svLoad();return'<div class="sheet"><p class="note">กำลังโหลดแบบสำรวจ…</p></div>';}
  const tab=V.svtab||'fill';
  const head=`<div class="sheet"><div class="sheet-head"><div><h2>สำรวจรายวิชาที่สอน ${esc(termLabel(SVT))}</h2><div class="meta">หัวหน้ากลุ่มสาระกรอกรายวิชาของครูแต่ละคนออนไลน์ ข้อมูลใช้สร้างตารางสอนภาคเรียนใหม่และร่างคำสั่งการสอนได้ทันที${svSB()?'':' · ยังไม่ได้เชื่อมฐานข้อมูล ข้อมูลจะเก็บในเครื่องนี้'}</div></div>
    <div class="stats"><span><b>${Object.entries(SV.rows).filter(([c,r])=>c[0]!=='_'&&['sent','ok'].includes(r.status)).length}</b>ส่งแล้ว</span><span><b>${svTeachers().length}</b>ครูทั้งหมด</span></div></div>${SV_LINK?'':svLinkBoxHTML()}${svPlanHTML()}${SV.err?`<div class="warn bad"><span>${esc(SV.err)}</span></div>`:''}</div>`;
  if(tab==='cur'&&typeof svCurHTML==='function')return head+svCurHTML();
  if(tab==='dept')return head+svDeptHTML();
  if(tab==='order')return head+svOrderHTML();
  if(tab==='build')return head+svBuildHTML();
  return head+(SV.open?svEditHTML():'')+svListHTML();}
function svListHTML(){const ts=svTeachers().filter(t=>!V.svdept||t.dept===V.svdept);
  return(typeof CL!=='undefined'&&CL.role==='dept'?`<div class="warn ok"><span>บัญชีหัวหน้ากลุ่มสาระ${esc(CL.dept||' (ยังไม่ระบุกลุ่มสาระ แจ้งผู้ดูแลระบบ)')}</span><span>กรอกและแก้ไขได้เฉพาะครูในกลุ่มสาระนี้ · กลุ่มสาระอื่นดูได้อย่างเดียว</span></div>`:'')+`<div class="sheet"><div class="sheet-head"><div><h2>รายชื่อครู${V.svdept?' · '+esc(V.svdept):''}</h2><div class="meta">แตะ "กรอก" เพื่อเปิดแบบสำรวจของครูแต่ละคน</div></div><button class="btn sm" data-sv="addnew">+ เพิ่มครูใหม่ / อัตราว่าง</button></div>
    ${SV.addNew?`<div class="addrow"><div class="field"><label for="svNewName">ชื่อ-สกุล หรือ "อัตราว่าง (วิชาเอก…)"</label><input id="svNewName" style="width:280px"></div><div class="field"><label for="svNewDept">กลุ่มสาระ</label><select class="sel" id="svNewDept">${(svDepts().length?svDepts():DEPT_ORDER).map(d=>`<option ${d===V.svdept?'selected':''}>${esc(d)}</option>`).join('')}</select></div><button class="btn primary" data-sv="addgo">เพิ่ม</button></div>`:''}
    <div class="tt-wrap" style="border:0"><table class="dt"><thead><tr><th>รหัส</th><th>ชื่อ-สกุล</th><th>กลุ่มสาระ</th><th class="num">คาบสอน</th><th class="num">กิจกรรม</th><th class="num">รวม</th><th>สถานะ</th><th></th></tr></thead><tbody>
    ${ts.map(t=>{const d=SV.rows[t.code],T=d?svTotals(d):null,st=d?SV_STAT[d.status||'draft']:null;
      return`<tr><td>${esc(t.code)}</td><td>${esc(t.name)}</td><td class="note">${esc(t.dept)}</td><td class="num">${T?T.subj:'–'}</td><td class="num">${T?T.act:'–'}</td><td class="num"><b>${T?T.total:'–'}</b></td><td>${st?`<span class="pill ${st[1]}">${st[0]}</span>`:'<span class="pill bad">ยังไม่กรอก</span>'}</td><td class="act"><button class="btn sm${SV.open===t.code?' primary':''}" data-svopen="${esc(t.code)}">${d?'แก้ไข':'กรอก'}</button></td></tr>`;}).join('')||'<tr><td colspan="8" class="note">ยังไม่มีรายชื่อครู</td></tr>'}</tbody></table></div></div>`;}
function svEditHTML(){const e=SV.edit;if(!e)return'';const T=svTotals(e),off=new Set(e.req?.off||[]);
  const subjRows=e.subj.map((s,i)=>{const n=parseCls(s.cls).length;return`<tr>
    <td><input data-svf="subj.${i}.code" list="dlSvCode" value="${esc(s.code)}" placeholder="อ21101" style="width:92px"></td>
    <td><input data-svf="subj.${i}.name" value="${esc(s.name)}" placeholder="ชื่อรายวิชา"></td>
    <td><input data-svf="subj.${i}.cls" value="${esc(s.cls)}" placeholder="ม.1/1-1/8"><div class="note">${n?`${n} ห้อง: ${esc(parseCls(s.cls).join(' '))}`:'<span style="color:var(--danger)">ระบุชั้น/ห้อง</span>'}</div></td>
    <td><input data-svf="subj.${i}.room" list="dlRoom" value="${esc(s.room||'')}" placeholder="${esc(tableRoom(s.code,parseCls(s.cls)[0]||'')||'ห้องประจำ')}" style="width:110px"></td>
    <td><input data-svf="subj.${i}.per" type="number" min="0" max="10" value="${esc(s.per)}" style="width:60px"></td>
    <td class="num"><b>${svSubjTotal(s)}</b></td>
    <td><input data-svf="subj.${i}.co" value="${esc(s.co||'')}" placeholder="ENG1 / ชื่อครู" style="width:120px"></td>
    <td style="text-align:center"><input type="checkbox" data-svf="subj.${i}.dbl" ${s.dbl?'checked':''} aria-label="คาบคู่"></td>
    <td class="act"><button class="btn sm ghost" data-svdel="subj.${i}" aria-label="ลบแถว">×</button></td></tr>`;}).join('');
  const actRows=e.act.map((a,i)=>`<tr><td><input data-svf="act.${i}.name" list="dlSvAct" value="${esc(a.name)}"></td><td><input data-svf="act.${i}.cls" value="${esc(a.cls||'')}" placeholder="ถ้ามี"></td><td><input data-svf="act.${i}.n" type="number" min="0" max="10" value="${esc(a.n)}" style="width:60px"></td><td class="act"><button class="btn sm ghost" data-svdel="act.${i}" aria-label="ลบแถว">×</button></td></tr>`).join('');
  return`<div class="sheet sv-edit"><div class="sheet-head"><div><h2><span class="code">${esc(SV.open)}</span>${esc(e.name)}</h2><div class="meta">${esc(e.dept||'')} · ${esc(termLabel(SVT))}${e.by?` · บันทึกล่าสุดโดย ${esc(e.by)}`:''}</div></div>
      <div class="stats"><span><b>${T.subj}</b>คาบสอน</span><span><b>${T.act}</b>กิจกรรม</span><span><b>${T.total}</b>รวม</span></div></div>
    <datalist id="dlSvCode">${Object.entries(typeof SUBJECT_NAMES!=='undefined'?SUBJECT_NAMES:{}).map(([c,n])=>`<option value="${esc(c)}">${esc(n)}</option>`).join('')}</datalist>
    <datalist id="dlSvAct">${SV_ACTS.map(a=>`<option value="${esc(a)}">`).join('')}</datalist>
    <div class="step"><h3>ส่วนที่ 1 รายวิชาที่สอน</h3>
    <div class="tt-wrap" style="border:0"><table class="dt sv-t"><thead><tr><th>รหัสวิชา</th><th>ชื่อรายวิชา</th><th>ชั้น</th><th>ห้องเรียน</th><th>คาบ/ห้อง</th><th class="num">รวม</th><th>ผู้สอนร่วม</th><th>คาบคู่</th><th></th></tr></thead><tbody>${subjRows||'<tr><td colspan="9" class="note">ยังไม่มีรายวิชา</td></tr>'}</tbody></table></div>
    <div class="row"><button class="btn sm" data-sv="addsubj">+ เพิ่มรายวิชา</button>${DB.teachers.some(t=>t.code===SV.open)?'<button class="btn sm" data-sv="prefill">ใช้รายวิชาภาคเรียนปัจจุบันเป็นตั้งต้น</button>':''}<span class="note">เขียนชั้นได้หลายแบบ เช่น ม.4/1-4/6 · ม.3/1,3,5,7 · ม.5/5Eng · <b>ห้องเรียน</b> เว้นว่าง = ใช้ห้องที่แสดงเป็นตัวจาง ใส่เมื่อใช้ห้องอื่น</span></div></div>
    <div class="step"><h3>ส่วนที่ 2 กิจกรรมและงานสอนอื่น</h3>
    <div class="tt-wrap" style="border:0"><table class="dt sv-t"><thead><tr><th>กิจกรรม</th><th>ชั้น/ห้อง</th><th>คาบ</th><th></th></tr></thead><tbody>${actRows||'<tr><td colspan="4" class="note">ยังไม่มีกิจกรรม</td></tr>'}</tbody></table></div>
    <div class="row"><button class="btn sm" data-sv="addact">+ เพิ่มกิจกรรม</button></div></div>
    <div class="step"><h3>ส่วนที่ 3 ความต้องการในการจัดตาราง</h3><div class="note">แตะช่องเวลาที่ครูไม่สะดวก ระบบจัดตารางอัตโนมัติจะเว้นช่องนี้ไว้</div>
      <div class="slots"><table class="sg"><thead><tr><th></th>${TIMES.map((_,p)=>`<th>${p+1}</th>`).join('')}</tr></thead><tbody>${[0,1,2,3,4].map(d=>`<tr><th>${DAYS[d].slice(0,d===3?3:2)}</th>${TIMES.map((_,p)=>{const i=d*NP+p;return`<td><button type="button" data-svoff="${i}" aria-pressed="${off.has(i)}">${off.has(i)?'ไม่ว่าง':''}</button></td>`;}).join('')}</tr>`).join('')}</tbody></table></div>
      <div class="field"><label for="svNote">หมายเหตุ เช่น ขอห้องปฏิบัติการ ห้องพิเศษ</label><input id="svNote" data-svf="req.note" value="${esc(e.req?.note||'')}"></div></div>
    <div class="dlg-actions"><div class="field" style="flex-direction:row;align-items:center;gap:8px"><label for="svStatus">สถานะ</label><select class="sel" id="svStatus" data-svf="status">${Object.entries(SV_STAT).map(([k,[l]])=>`<option value="${k}" ${k===(e.status||'draft')?'selected':''}>${l}</option>`).join('')}</select></div>
      <span class="spacer"></span>${SV.rows[SV.open]?'<button class="btn danger sm" data-sv="del">ลบแบบสำรวจนี้</button>':''}<button class="btn ghost" data-sv="close">ปิด</button><button class="btn primary" data-sv="save">บันทึก</button></div></div>`;}
function svDeptHTML(){const ts=svTeachers().filter(t=>!V.svdept||t.dept===V.svdept);const rows=ts.map(t=>({t,d:SV.rows[t.code]})).filter(x=>x.d);
  const pairs={};rows.forEach(({t,d})=>(d.subj||[]).forEach(s=>parseCls(s.cls).forEach(c=>{(pairs[s.code+'|'+c]??=[]).push({t,s});})));
  const dup=Object.entries(pairs).filter(([k,xs])=>xs.length>1&&!xs.every(x=>xs.some(y=>y!==x&&(x.s.co||'').length))).map(([k,xs])=>{const [code,c]=k.split('|');return`${code} ม.${c}: ${xs.map(x=>x.t.name).join(' / ')}`;});
  const perCls={};rows.forEach(({d})=>(d.subj||[]).forEach(s=>parseCls(s.cls).forEach(c=>{perCls[c]=(perCls[c]||0)+(+s.per||0);})));
  const allCls=[...new Set(DB.classes.map(c=>baseCls(c.id)||c.id))].sort(sortCls);
  const sum=rows.reduce((a,{d})=>a+svTotals(d).total,0);
  return`<div class="sheet"><div class="sheet-head"><div><h2>สรุปภาระงานสอน${V.svdept?' · '+esc(V.svdept):' · ทุกกลุ่มสาระ'}</h2><div class="meta">กรอกแล้ว ${rows.length} จาก ${ts.length} คน · เฉลี่ย ${(sum/Math.max(1,rows.length)).toFixed(1)} คาบ/คน</div></div></div>
    <div class="tt-wrap" style="border:0"><table class="dt"><thead><tr><th>ชื่อ-สกุล</th><th class="num">คาบสอน</th><th class="num">กิจกรรม</th><th class="num">รวม</th><th>สถานะ</th></tr></thead><tbody>
    ${ts.map(t=>{const d=SV.rows[t.code],T=d?svTotals(d):null,st=d?SV_STAT[d.status||'draft']:null;return`<tr class="click" data-svopen="${esc(t.code)}"><td>${esc(t.name)}</td><td class="num">${T?T.subj:'–'}</td><td class="num">${T?T.act:'–'}</td><td class="num"><b>${T?T.total:'–'}</b></td><td>${st?`<span class="pill ${st[1]}">${st[0]}</span>`:'<span class="pill bad">ยังไม่กรอก</span>'}</td></tr>`;}).join('')}</tbody></table></div>
    ${dup.length?`<div class="warn bad"><span><b>รายวิชาที่ซ้ำกันในห้องเดียวกัน</b> (ถ้าเป็นการสอนร่วม ให้ระบุผู้สอนร่วมในแบบสำรวจ)</span>${dup.map(x=>`<span>⚠ ${esc(x)}</span>`).join('')}</div>`:'<div class="warn good"><span>ไม่มีรายวิชาซ้ำในห้องเดียวกัน</span></div>'}</div>
    <div class="sheet"><div class="sheet-head"><div><h2>คาบเรียนต่อห้อง${V.svdept?' · '+esc(V.svdept):''}</h2><div class="meta">รวมคาบที่ครูในกลุ่มสาระนี้สอนแต่ละห้อง · ห้องที่เป็นขีด (–) ยังไม่มีครูในกลุ่มสาระนี้สอน</div></div></div>
    <div class="clsgrid">${allCls.map(c=>`<span class="${perCls[c]?'':'none'}"><b>ม.${esc(c)}</b>${perCls[c]||'–'}</span>`).join('')}</div></div>`;}

/* --- order (คำสั่ง) --- */
function svOrderData(){const meta=SV.rows._meta||{};const ts=svTeachers();
  const secs=ORDER_SECTIONS.map(([title,ds])=>({title,list:ts.filter(t=>ds.includes(t.dept)&&SV.rows[t.code]).map(t=>({t,d:SV.rows[t.code]}))})).filter(s=>s.list.length);
  const itemLines=d=>[...(d.subj||[]).filter(s=>s.code||s.name).map(s=>`${s.name||s.code} ${fmtCls(parseCls(s.cls))} ${svSubjTotal(s)} คาบ`),...(d.act||[]).filter(a=>a.name).map(a=>`${a.name}${a.cls?' '+a.cls:''} ${+a.n||0} คาบ`)];
  return{meta,secs,itemLines,committee:(meta.committee||SV_COMMITTEE).split('\n').map(l=>l.split('|').map(x=>x.trim())).filter(x=>x[0]),
    no:meta.no||'',eff:meta.eff||'',signed:meta.signed||'',director:meta.director||'นายธัชวรรธน์ เจริญภิรมย์บวร',
    dispName:t=>/^ENG(\d)/.test(t.name)?'ครูต่างชาติ '+t.name.match(/^ENG(\d)/)[1]:t.name};}
function svOrderHTML(){const O=svOrderData(),n=O.secs.reduce((a,s)=>a+s.list.length,0);
  let doc=`<div class="ordoc"><div class="od-c"><img src="img/garuda.png" alt="" class="od-g"></div><p class="od-c od-b">คำสั่งโรงเรียนวรราชาทินัดดามาตุวิทยา</p><p class="od-c od-b">ที่ ${esc(O.no||'........')}/${esc(SVT.split('-')[0])}</p>
    <p class="od-c od-b">เรื่อง แต่งตั้งข้าราชการครูและบุคลากรทางการศึกษาฝ่ายมัธยม<br>ปฏิบัติหน้าที่จัดการเรียนการสอน ${esc(termLabel(SVT))}</p><p class="od-c">………………………………………………</p>
    <p class="od-i">ด้วยโรงเรียนวรราชาทินัดดามาตุวิทยา จัดการเรียนการสอนตามหลักสูตรแกนกลางการศึกษาขั้นพื้นฐาน พุทธศักราช 2551 (ฉบับปรับปรุง พ.ศ. 2560) เพื่อให้การจัดการเรียนการสอนของโรงเรียนวรราชาทินัดดามาตุวิทยา ${esc(termLabel(SVT))} ดำเนินไปด้วยความเรียบร้อย อาศัยอำนาจตามความในมาตรา 27 แห่งพระราชบัญญัติระเบียบข้าราชการครูและบุคลากรทางการศึกษา พ.ศ. 2547 ลงวันที่ 23 ธันวาคม 2547 จึงแต่งตั้งข้าราชการครูและบุคลากรทางการศึกษาปฏิบัติหน้าที่จัดการเรียนการสอน ดังต่อไปนี้</p>
    <p class="od-h">1. คณะกรรมการอำนวยการ</p>${O.committee.map((c,i)=>`<p class="od-cm"><span>1.${i+1}</span><span>${esc(c[0])}</span><span>${esc(c[1]||'')}</span><span>${esc(c[2]||'')}</span></p>`).join('')}
    <p class="od-i">หน้าที่ ให้คำปรึกษา คำแนะนำ ข้อเสนอแนะ เพื่อให้การจัดการเรียนการสอนเป็นไปด้วยความเรียบร้อย</p>
    <p class="od-h">2. ข้าราชการครูและบุคลากรทางการศึกษาปฏิบัติหน้าที่จัดการเรียนการสอน</p>`;
  O.secs.forEach((s,si)=>{doc+=`<p class="od-h2">2.${si+1} ${s.title==='แนะแนว'?'งานแนะแนว':'กลุ่มสาระการเรียนรู้'+esc(s.title)}</p>`;
    s.list.forEach(({t,d},i)=>{const L=O.itemLines(d);doc+=`<div class="od-t"><p><span class="od-n">${i+1}. ${esc(O.dispName(t))}</span> ${esc(L[0]||'')}</p>${L.slice(1).map(x=>`<p class="od-it">${esc(x)}</p>`).join('')}<p class="od-it od-b">รวม ${svTotals(d).total} คาบ</p></div>`;});});
  doc+=`<p class="od-i">ขอให้ข้าราชการครูและบุคลากรทางการศึกษาที่ได้รับการแต่งตั้งตามคำสั่งนี้ ปฏิบัติหน้าที่จัดการเรียนการสอนตามที่ได้รับมอบหมายให้มีประสิทธิภาพและประสิทธิผล เพื่อให้เกิดประโยชน์สูงสุดต่อนักเรียนและสถานศึกษาต่อไป</p>
    <p class="od-i">ทั้งนี้ ตั้งแต่วันที่ ${esc(O.eff||'........................')} เป็นต้นไป</p><p class="od-s">สั่ง ณ วันที่ ${esc(O.signed||'........................')}</p>
    <p class="od-sig">(${esc(O.director)})<br>ผู้อำนวยการโรงเรียนวรราชาทินัดดามาตุวิทยา</p></div>`;
  return`<div class="sheet"><div class="sheet-head"><div><h2>คำสั่งการจัดการเรียนการสอน ${esc(termLabel(SVT))}</h2><div class="meta">ครู ${n} คน · รูปแบบตามต้นฉบับคำสั่ง 2/2569</div></div>
      <div class="row"><button class="btn primary sm" data-sv="printorder">สร้าง PDF</button><button class="btn sm" data-sv="docx">ดาวน์โหลด Word</button></div></div>${typeof ordOptHTML==='function'?ordOptHTML():''}
    <div class="form-grid"><div class="field"><label for="svNo">เลขที่คำสั่ง</label><input id="svNo" data-svm="no" value="${esc(O.no)}" placeholder="เช่น 123"></div>
      <div class="field"><label for="svEff">มีผลตั้งแต่วันที่</label><input id="svEff" data-svm="eff" value="${esc(O.eff)}" placeholder="16 พฤษภาคม 2570"></div>
      <div class="field"><label for="svSigned">สั่ง ณ วันที่</label><input id="svSigned" data-svm="signed" value="${esc(O.signed)}" placeholder="1 พฤษภาคม พ.ศ. 2570"></div>
      <div class="field"><label for="svDir">ผู้ลงนาม</label><input id="svDir" data-svm="director" value="${esc(O.director)}"></div></div>
    <details class="bulk"><summary>แก้ไขคณะกรรมการอำนวยการ</summary><div class="note">บรรทัดละ 1 คน: ชื่อ-สกุล | ตำแหน่ง | หน้าที่</div><textarea class="ta" id="svCom" data-svm="committee">${esc((O.meta.committee||SV_COMMITTEE))}</textarea></details>
    <div class="ord-preview">${doc}</div></div>`;}
function svOrderDocParts(){const O=svOrderData();const out=[];
  O.secs.forEach((s,si)=>{out.push({h:`2.${si+1} ${s.title==='แนะแนว'?'งานแนะแนว':'กลุ่มสาระการเรียนรู้'+s.title}`});
    s.list.forEach(({t,d},i)=>out.push({n:`${i+1}. ${O.dispName(t)}`,items:O.pairs?O.pairs(d):O.itemLines(d).map(x=>[x,'']),total:svTotals(d).total}));});
  return{O,out};}
function loadDocxLib(){return window.docx?Promise.resolve():new Promise((ok,no)=>{const s=document.createElement('script');s.src='https://cdn.jsdelivr.net/npm/docx@8.5.0/build/index.umd.js';s.onload=ok;s.onerror=no;document.head.appendChild(s);});}
async function svDownloadDocx(){if(IS_ARTIFACT){toast('ดาวน์โหลดได้ในเวอร์ชันเว็บไซต์ (GitHub Pages)');return;}
  try{await loadDocxLib();}catch(e){toast('โหลดเครื่องมือสร้าง Word ไม่สำเร็จ');return;}
  const D=window.docx,{O,out}=svOrderDocParts(),F='TH SarabunPSK',font={ascii:F,hAnsi:F,cs:F,eastAsia:F};
  let img=null;try{img=await (await fetch('img/garuda.png')).arrayBuffer();}catch(e){}
  const R=(t,b)=>new D.TextRun({text:PDFX.thDig(t),font,size:32,sizeComplexScript:32,bold:b,boldComplexScript:b});
  const P=(t,o={})=>new D.Paragraph({children:(Array.isArray(t)?t:[t]).map(x=>typeof x==='string'?R(x,o.b):x),alignment:o.c?D.AlignmentType.CENTER:o.j?D.AlignmentType.THAI_DISTRIBUTE:D.AlignmentType.LEFT,indent:o.ind,spacing:{before:o.before||0,after:o.after||0},tabStops:o.tabs,keepNext:o.keep});
  const IND=1418,yr=SVT.split('-')[0];const kids=[];
  if(img)kids.push(new D.Paragraph({alignment:D.AlignmentType.CENTER,children:[new D.ImageRun({data:img,transformation:{width:104,height:113}})]}));
  kids.push(P('คำสั่งโรงเรียนวรราชาทินัดดามาตุวิทยา',{c:1,b:1}),P(`ที่  ${O.no||'..........'}/${yr}`,{c:1,b:1}),P('เรื่อง  แต่งตั้งข้าราชการครูและบุคลากรทางการศึกษาฝ่ายมัธยม',{c:1,b:1}),P(`ปฏิบัติหน้าที่จัดการเรียนการสอน ${termLabel(SVT)}`,{c:1,b:1}),P('……………………………………………………………………',{c:1,after:120}));
  kids.push(P(`ด้วยโรงเรียนวรราชาทินัดดามาตุวิทยา จัดการเรียนการสอนตามหลักสูตรแกนกลางการศึกษาขั้นพื้นฐาน พุทธศักราช 2551 (ฉบับปรับปรุง พ.ศ. 2560) เพื่อให้การจัดการเรียนการสอนของโรงเรียนวรราชาทินัดดามาตุวิทยา ${termLabel(SVT)} ดำเนินไปด้วยความเรียบร้อย อาศัยอำนาจตามความในมาตรา 27 แห่งพระราชบัญญัติระเบียบข้าราชการครูและบุคลากรทางการศึกษา พ.ศ. 2547 ลงวันที่ 23 ธันวาคม 2547 จึงแต่งตั้งข้าราชการครูและบุคลากรทางการศึกษาปฏิบัติหน้าที่จัดการเรียนการสอน ดังต่อไปนี้`,{ind:{firstLine:IND},j:1,after:120}));
  kids.push(P('1. คณะกรรมการอำนวยการ',{b:1}));
  const tabs=[200,850,4150,6050].map(p=>({type:D.TabStopType.LEFT,position:p}));
  O.committee.forEach((c,i)=>kids.push(P([R(`\t1.${i+1}`),R(`\t${c[0]}`),R(`\t${c[1]||''}`),R(`\t${c[2]||''}`)],{tabs})));
  kids.push(P('หน้าที่  ให้คำปรึกษา คำแนะนำ ข้อเสนอแนะ เพื่อให้การจัดการเรียนการสอนเป็นไปด้วยความเรียบร้อย',{ind:{firstLine:IND},before:60,after:120,j:1}));
  kids.push(P('2. ข้าราชการครูและบุคลากรทางการศึกษาปฏิบัติหน้าที่จัดการเรียนการสอน',{b:1,after:60}));
  out.forEach(x=>{if(x.h){kids.push(P(x.h,{b:1,ind:{left:100},before:120,after:60,keep:1}));return;}
    /* 3 คอลัมน์ตามต้นฉบับ: ชื่อครู | รายการสอน | จำนวน คาบ */
    const tb=[{type:D.TabStopType.LEFT,position:3640},{type:D.TabStopType.RIGHT,position:8480},{type:D.TabStopType.LEFT,position:8580}],ln=(a,b,n,o={})=>P([R(a,o.b),R('\t'+b,o.b),R('\t'+n,o.b),R('\tคาบ',o.b)],{tabs:tb,ind:{left:200},...o});
    x.items.forEach(([a,n],i)=>kids.push(ln(i?'':x.n,a,n,{keep:1})));
    kids.push(ln('','          รวม',x.total,{b:1,after:80}));});
  kids.push(P('ขอให้ข้าราชการครูและบุคลากรทางการศึกษาที่ได้รับการแต่งตั้งตามคำสั่งนี้ ปฏิบัติหน้าที่จัดการเรียนการสอนตามที่ได้รับมอบหมายให้มีประสิทธิภาพและประสิทธิผล เพื่อให้เกิดประโยชน์สูงสุดต่อนักเรียนและสถานศึกษาต่อไป',{ind:{firstLine:IND},before:200,j:1,keep:1}));
  kids.push(P(`ทั้งนี้  ตั้งแต่วันที่ ${O.eff||'........................'} เป็นต้นไป`,{ind:{firstLine:IND},before:120,keep:1}),P(`สั่ง  ณ  วันที่ ${O.signed||'........................'}`,{ind:{left:3600},before:120,keep:1}),P('',{before:600,keep:1}),P(`(${O.director})`,{ind:{left:4000},keep:1}),P('ผู้อำนวยการโรงเรียนวรราชาทินัดดามาตุวิทยา',{ind:{left:3400}}));
  const doc=new D.Document({styles:{default:{document:{run:{font:F,size:32}}}},sections:[{properties:{page:{size:{width:11906,height:16838},margin:{top:850,bottom:1134,left:1701,right:1134,header:850},pageNumbers:{start:1,formatType:D.NumberFormat.THAI_NUMBERS}},titlePage:true},headers:{default:new D.Header({children:[new D.Paragraph({alignment:D.AlignmentType.CENTER,children:[new D.TextRun({children:[D.PageNumber.CURRENT],font,size:32,sizeComplexScript:32})]}),P('')]}),first:new D.Header({children:[]})},children:kids}]});
  const blob=await D.Packer.toBlob(doc);downloadBlob(`คำสั่งการจัดการเรียนการสอน_${termShort(SVT).replace('/','-')}.docx`,blob);toast('ดาวน์โหลดไฟล์ Word แล้ว');}
function svPrintOrder(){return ordPDF();}

/* --- build next-term timetable --- */
function svBuildHTML(){const sent=Object.entries(SV.rows).filter(([c,d])=>c[0]!=='_'&&d.subj);
  const nSubj=sent.reduce((a,[,d])=>a+(d.subj||[]).reduce((b,s)=>b+svSubjTotal(s),0),0);
  const onNew=(typeof TERM!=='undefined'&&TERM===SVT);
  return`<div class="sheet"><div class="sheet-head"><div><h2>สร้างตารางสอน ${esc(termLabel(SVT))} จากผลสำรวจ</h2><div class="meta">ระบบนำรายวิชาจากแบบสำรวจไปเป็น "ภาระงานที่ยังไม่ลงตาราง" ของภาคเรียนใหม่ แล้วให้ไปกดจัดตารางอัตโนมัติ</div></div></div>
    <div class="tiles"><div class="tile"><span>แบบสำรวจที่มีข้อมูล</span><b>${sent.length}</b><small>คน</small></div><div class="tile"><span>คาบสอนที่ต้องจัด</span><b>${nSubj}</b><small>คาบ/สัปดาห์</small></div><div class="tile"><span>ภาคเรียนที่เปิดอยู่</span><b style="font-size:16px">${esc(termLabel(typeof TERM!=='undefined'?TERM:''))}</b><small>${onNew?'ภาคเรียนใหม่':'ภาคเรียนปัจจุบัน'}</small></div></div>
    <div class="note">ขั้นตอน: 1) กดปุ่มด้านล่าง ระบบจะสร้างตารางภาคเรียนใหม่ (คาบกิจกรรมประจำของโรงเรียน เช่น ชุมนุม ลูกเสือ ประชุม คัดลอกจากภาคเรียนปัจจุบันเป็นตั้งต้น) และสลับไปที่ภาคเรียนใหม่ 2) ไปที่เมนู "จัดตารางอัตโนมัติ" เลือกครูทั้งหมด แล้วเลือก "จัดเฉพาะภาระงานที่ยังไม่ลงตาราง" 3) ตรวจและแก้ไขตาราง</div>
    <div class="row"><button class="btn primary" data-sv="build" ${sent.length&&!onNew?'':'disabled'}>สร้างตาราง ${esc(termShort(SVT))} และเปิดภาคเรียนใหม่</button>${onNew?'<span class="note">ตอนนี้เปิดภาคเรียนใหม่อยู่แล้ว ถ้าต้องการสร้างใหม่ ให้สลับกลับไปภาคเรียนปัจจุบันก่อน</span>':''}</div></div>`;}
function svBuildDB(){const S=JSON.parse(JSON.stringify(settings()));S.term=termLabel(SVT);
  const teachers=[],pending=[],tcons={},lessons=[],byName={};
  svTeachers().forEach(t=>{const d=SV.rows[t.code];if(!d)return;const u='t'+t.code;teachers.push({uid:u,code:t.code,name:d.name||t.name,dept:d.dept||t.dept,...(({admin,grps,duty,dutyL,pos})=>({...(admin?{admin:true}:{}),...(grps?{grps:[...grps]}:{}),...(duty?{duty}:{}),...(dutyL?{dutyL}:{}),...(pos?{pos}:{})}))(DB.teachers.find(x=>x.code===t.code)||{})});byName[(d.name||t.name)]=u;byName[tShort({name:d.name||t.name})]=u;if((d.req?.off||[]).length)tcons[u]={off:[...d.req.off],maxDay:null};});
  const findCo=s=>String(s||'').split(/[,/+]/).map(x=>x.trim()).filter(Boolean).map(x=>byName[x]||teachers.find(t=>t.name.includes(x.replace(/^ครู/,'')))?.uid).filter(Boolean);
  const pmap={};
  teachers.forEach(t=>{const d=SV.rows[t.code];(d.subj||[]).forEach(s=>{if(!s.code)return;parseCls(s.cls).forEach(c=>{const cls=resolveCls(c),k=s.code+'|'+cls;
      if(pmap[k]&&pmap[k].tids.some(u=>findCo(s.co).includes(u)||findCo(SV.rows[TU(u)?.code]?.subj?.find(x=>x.code===s.code)?.co).includes(t.uid))){if(!pmap[k].tids.includes(t.uid))pmap[k].tids.push(t.uid);return;}
      const P={id:uid('P'),code:s.code,cls,room:lessonRoom(s.code,cls,s.room),tids:[t.uid],n:+s.per||0,dbl:!!s.dbl};
      findCo(s.co).forEach(u=>{if(!P.tids.includes(u))P.tids.push(u);});if(P.n>0){pmap[k]=P;pending.push(P);}});});});
  const keep=/ชุมนุม|ลูกเสือ|ประชุม|PLC|บำเพ็ญ|สาธารณ/;
  DB.lessons.filter(L=>L.type==='act'&&keep.test(L.act)).forEach(L=>{const tids=L.tids.filter(u=>teachers.some(t=>t.uid===u));if(tids.length)lessons.push({...L,id:uid(),tids});});
  const nd=finishDB({teachers,lessons,subjects:JSON.parse(JSON.stringify(DB.subjects)),classes:JSON.parse(JSON.stringify(DB.classes)),rooms:JSON.parse(JSON.stringify(DB.rooms))});
  nd.pending=pending;nd.tcons=tcons;nd.settings=S;nd.source={table:'subject_survey',term:SVT,imported_at:new Date().toISOString()};
  pending.forEach(p=>{if(!nd.subjects.some(s=>s.code===p.code))nd.subjects.push({code:p.code,name:(typeof SUBJECT_NAMES!=='undefined'&&SUBJECT_NAMES[p.code])||''});});
  return nd;}

function svLinkBoxHTML(){return`<div class="svlink-box"><b>ลิงก์ให้หัวหน้ากลุ่มสาระกรอกข้อมูล</b><span class="note">เปิดลิงก์แล้วกรอกได้ทันทีโดยไม่ต้องเข้าสู่ระบบ เห็นเฉพาะหน้าแบบสำรวจ</span>
  <div class="row"><select class="sel" id="svLinkDept"><option value="">ทุกกลุ่มสาระ</option>${svDepts().map(d=>`<option value="${esc(d)}">${esc(d)}</option>`).join('')}</select>
  <button class="btn sm primary" data-sv="link">คัดลอกลิงก์</button><button class="btn sm ghost" data-sv="linkreset" title="ลิงก์เดิมจะใช้ไม่ได้">สร้างลิงก์ใหม่ (ยกเลิกลิงก์เดิม)</button></div></div>`;}
async function svGetKey(reset){if(SV.key&&!reset)return SV.key;const sb=svSB();
  if(!sb){toast('ยังไม่ได้เชื่อมฐานข้อมูล');return'';}
  if(!canEdit()||!CL.user){toast('เข้าสู่ระบบด้วยบัญชีผู้แก้ไขก่อน จึงจะสร้างลิงก์ได้');return'';}
  const {data,error}=await sb.rpc(reset?'sv_key_reset':'sv_key',{p_term:SVT});if(error){toast(error.message);return'';}SV.key=data;return data;}
async function svCopyLink(reset){const k=await svGetKey(reset);if(!k)return;const dp=($('#svLinkDept')||{}).value||'';
  const u=location.origin+location.pathname+'?survey='+k+(dp?'&dept='+encodeURIComponent(dp):'');
  (navigator.clipboard?navigator.clipboard.writeText(u):Promise.reject()).then(()=>toast(`คัดลอกลิงก์${dp?' '+dp:''}แล้ว ส่งให้หัวหน้ากลุ่มสาระทาง LINE ได้เลย`),()=>prompt('คัดลอกลิงก์นี้',u));}

/* link mode: page shows only the survey */
if(SV_LINK){V.view='survey';V.svtab='fill';if(SV_LINKDEPT)V.svdept=SV_LINKDEPT;document.body.classList.add('svlink');}

/* --- events --- */
document.addEventListener('click',async e=>{if(V.view!=='survey')return;const b=e.target.closest('button,[data-svopen]');if(!b||!b.closest('#picker,#view'))return;const D=b.dataset;
  if(D.svtab){V.svtab=D.svtab;return render();}
  if(D.svdept!==undefined){V.svdept=D.svdept;return render();}
  if(D.svopen){const code=D.svopen,t=svTeachers().find(x=>x.code===code),d=SV.rows[code];
    SV.open=code;SV.edit=JSON.parse(JSON.stringify(d||{name:t?.name||code,dept:t?.dept||'',subj:[],act:SV_ACTS.slice(0,1).map(a=>({name:a,cls:'',n:1})),req:{off:[],note:''},status:'draft'}));
    SV.edit.subj??=[];SV.edit.act??=[];SV.edit.req??={off:[],note:''};SV.edit.name??=t?.name;SV.edit.dept??=t?.dept;
    V.svtab='fill';render();window.scrollTo({top:0,behavior:'smooth'});return;}
  if(D.svdel){const [k,i]=D.svdel.split('.');return askDel('ลบแถวนี้?','แถวนี้จะถูกนำออกจากแบบสำรวจ (ยังไม่บันทึกจนกว่าจะกดบันทึก)',()=>{SV.edit[k].splice(+i,1);render();});}
  if(D.svoff!==undefined){const i=+D.svoff,s=new Set(SV.edit.req.off||[]);s.has(i)?s.delete(i):s.add(i);SV.edit.req.off=[...s].sort((a,b)=>a-b);return render();}
  const a=D.sv;if(!a)return;
  if(a==='addsubj'){SV.edit.subj.push({code:'',name:'',cls:'',per:2,co:'',dbl:false});return render();}
  if(a==='addact'){SV.edit.act.push({name:'',cls:'',n:1});return render();}
  if(a==='prefill'){const p=svPrefill(SV.open);if(p){SV.edit.subj=p.subj;SV.edit.act=p.act;toast('ใส่รายวิชาของภาคเรียนปัจจุบันแล้ว อย่าลืมเปลี่ยนรหัสวิชาเป็นของภาคเรียนใหม่');}return render();}
  if(a==='close'){SV.open='';SV.edit=null;return render();}
  if(a==='save'){const bad=SV.edit.subj.filter(s=>(s.code||s.name)&&!parseCls(s.cls).length);if(bad.length){toast('มีรายวิชาที่ยังไม่ระบุชั้น/ห้อง');return;}
    if(await svSave(SV.open,SV.edit)){toast('บันทึกแบบสำรวจแล้ว');SV.open='';SV.edit=null;render();}return;}
  if(a==='del'){const code=SV.open;askDel('ลบแบบสำรวจนี้?','ข้อมูลที่กรอกของครูคนนี้จะถูกลบ',async()=>{await svDelete(code);SV.open='';SV.edit=null;render();toast('ลบแล้ว');});return;}
  if(a==='addnew'){SV.addNew=!SV.addNew;return render();}
  if(a==='addgo'){const nm=$('#svNewName').value.trim(),dp=$('#svNewDept').value;if(!nm){toast('ใส่ชื่อก่อน');return;}
    const code='N'+Date.now().toString(36).slice(-5);SV.addNew=false;if(await svSave(code,{name:nm,dept:dp,subj:[],act:[],req:{off:[],note:''},status:'draft'}))render();return;}
  if(a==='link')return svCopyLink(false);
  if(a==='linkreset'){ask('สร้างลิงก์ใหม่?','ลิงก์ที่ส่งไปก่อนหน้าจะกรอกไม่ได้อีก',()=>svCopyLink(true));return;}
  if(a==='docx')return svDownloadDocx();
  if(a==='printorder')return svPrintOrder();
  if(a==='build'){const nd=svBuildDB();ask(`สร้างตาราง ${termShort(SVT)}?`,`ระบบจะสร้างภาคเรียนใหม่ มีครู ${nd.teachers.length} คน ภาระงานรอจัด ${nd.pending.reduce((x,p)=>x+p.n,0)} คาบ แล้วสลับไปที่ภาคเรียนใหม่ ตารางของภาคเรียนปัจจุบันยังอยู่ครบ`,()=>{
      try{localStorage.setItem('wr-ftt-'+SVT+'-v2',JSON.stringify({db:nd,v:{...V,view:'auto'}}));localStorage.setItem('wr-term',SVT);localStorage.setItem('wr-term-new',SVT);}catch(err){toast('บันทึกในเครื่องไม่ได้');return;}
      location.reload();});return;}
});
document.addEventListener('change',async e=>{if(V.view!=='survey')return;const t=e.target;
  if(t.dataset.svf&&SV.edit){const path=t.dataset.svf.split('.');let o=SV.edit;for(let i=0;i<path.length-1;i++)o=o[path[i]];const k=path[path.length-1];
    o[k]=t.type==='checkbox'?t.checked:t.type==='number'?(+t.value||0):t.value;
    if(k==='room')o[k]=roomName(o[k]);
    if(k==='code'&&path[0]==='subj'&&!o.name&&typeof SUBJECT_NAMES!=='undefined'&&SUBJECT_NAMES[o.code])o.name=SUBJECT_NAMES[o.code];
    return render();}
  if(t.dataset.svm){const m=JSON.parse(JSON.stringify(SV.rows._meta||{}));m[t.dataset.svm]=t.value;
    if(await svSave('_meta',{name:'_meta',dept:'',subj:null,act:null,req:m,status:'meta'}))render();}
});


/* --- term switcher --- */
AFTER.push(()=>{const sel=document.getElementById('termSel');if(!sel)return;
  let extra=[];try{extra=[localStorage.getItem('wr-term-new')||''];}catch(e){}
  let built=[];try{built=[SVT,'sim-2570-1'].filter(id=>{try{const o=JSON.parse(localStorage.getItem('wr-ftt-'+id+'-v2')||'null');return o&&o.db&&o.db.teachers&&o.db.teachers.length;}catch(e){return false;}});}catch(e){}
  const ids=[...new Set([TERM_DEF,TERM_SEL,...built,...extra].filter(Boolean))].sort();
  const html=ids.map(id=>`<option value="${esc(id)}" ${id===TERM_SEL?'selected':''}>${esc(termLabel(id))}${id===TERM_DEF?' (ปัจจุบัน)':''}</option>`).join('');
  if(sel.dataset.h!==html){sel.innerHTML=html;sel.dataset.h=html;}});
document.addEventListener('change',e=>{if(e.target.id!=='termSel')return;try{localStorage.setItem('wr-term',e.target.value);}catch(err){}location.reload();});
setTimeout(()=>{try{if(localStorage.getItem('wr-term-new')===TERM_SEL&&TERM_SEL!==TERM_DEF&&!sessionStorage.getItem('wr-term-toast')){sessionStorage.setItem('wr-term-toast','1');toast(`เปิด${termLabel(TERM_SEL)}แล้ว · ไปที่ "จัดตารางอัตโนมัติ" เพื่อจัดคาบจากผลสำรวจ`);}}catch(e){}},600);
