/* ---------- ตรวจตารางตามโครงสร้างหลักสูตร ----------
   ต่อชั้นเรียน: วิชาครบ/ขาด/เกินตามหลักสูตร · วิชานอกหลักสูตร
   ต่อคาบ: ครูตรงกับแบบสำรวจไหม · ห้องมีในระบบไหม · ห้องเหมาะกับวิชาไหม · ห้องตรงกับคาบอื่นของวิชาเดียวกันไหม */
const VENUE=/โดม|สนาม|สน\.|โรงยิม|อเนก/;
/* หลักสูตรที่ใช้: แก้ได้ในตั้งค่าระบบ → หลักสูตร (เก็บใน settings.curriculum) ถ้ายังไม่แก้ใช้ค่าจากไฟล์ */
function curData(){const S=typeof DB!=='undefined'&&DB.settings;return(S&&S.curriculum)||(typeof CURRICULUM!=='undefined'?CURRICULUM:null);}
/* ระดับชั้นที่ยังใช้รหัสวิชาเดิม (ไม่ตรวจกับโครงสร้างใหม่) ต่อปีการศึกษา · ม.6 ปี 2570 ยังใช้รหัสของปี 2569 */
const CUR_OLD={'2569':[5,6],'2570':[6]};
const curYear=()=>(String(typeof TERM_SEL!=='undefined'?TERM_SEL:'').match(/(\d{4})-\d$/)||[])[1]||'';
const curOldLv=()=>((settings().curOld||CUR_OLD)[curYear()]||[]);
const curTerm=()=>{const m=String(typeof TERM_SEL!=='undefined'?TERM_SEL:'').match(/-(\d)$/);return m&&m[1]==='1'?'t1':'t2';};
function curKey(c){const m=String(c).match(/^(\d)\/(\d+)(\D*)$/);if(!m)return null;const lv=+m[1];let suf=m[3];
  if(lv<=3)return suf?null:lv+'|';
  if(!suf)return null;            /* 4/2, 5/3 … are base groups of split classes */
  if(suf==='Sci')suf=+m[2]===1?'Sci1':'Sci2';
  return lv+'|'+suf;}
function curExpect(c){if(!curData())return null;if(curOldLv().includes(+String(c)[0]))return null;const k=curKey(c),C=k&&curData()[k];if(!C)return null;
  const m={};(C[curTerm()]||[]).forEach(([code,name,per])=>m[code]={name,per});return{title:C.title,m};}
function curIssues(){const out=[];if(!curData())return out;
  const R=typeof reqData==='function'?reqData():{t:{}};
  DB.classes.forEach(cl=>{const E=curExpect(cl.id);if(!E)return;const got={};
    DB.lessons.forEach(L=>{if(L.type!=='subj'||!L.code||!inClass(L,cl.id))return;if(/^(ก|ENG|Ind)/i.test(L.code))return;got[L.code]=(got[L.code]||0)+1;});
    Object.entries(E.m).forEach(([code,{name,per}])=>{const n=got[code]||0;
      if(n<per)out.push({sev:'orange',kind:'คาบไม่ครบตามหลักสูตร',cls:cl.id,code,text:`ม.${cl.id} · ${code} ${name} · ลงแล้ว ${n}/${per} คาบ`,go:{c:cl.id}});
      else if(n>per)out.push({sev:'orange',kind:'ลงคาบเกินหลักสูตร',cls:cl.id,code,text:`ม.${cl.id} · ${code} ${name} · ลง ${n} คาบ หลักสูตร ${per} คาบ`,go:{c:cl.id}});});
    Object.keys(got).forEach(code=>{if(!E.m[code]&&!/^(ENG|Ind)/i.test(code))out.push({sev:'yellow',kind:'วิชาไม่อยู่ในหลักสูตรของแผนนี้',cls:cl.id,code,text:`ม.${cl.id} · ${code} ${subjTitle(code)||''} · ${got[code]} คาบ (แผน${E.title})`,go:{c:cl.id}});});});
  /* teacher ↔ subject (from the survey) and rooms */
  const roomOf={};DB.lessons.forEach(L=>{if(L.type!=='subj'||!L.room)return;const k=L.code+'|'+L.cls;(roomOf[k]??={})[L.room]=(roomOf[k][L.room]||0)+1;});
  const tmis={};
  DB.lessons.forEach(L=>{if(L.type!=='subj'||!L.code||/^(ENG|Ind)/i.test(L.code))return;const at=`ม.${L.cls} · ${L.code} · วัน${DAYS[L.d]} คาบ ${L.p+1}`;
    L.tids.forEach(u=>{const t=TU(u);if(!t)return;const mine=R.t[t.code];if(!mine||!mine.length)return;
      if(!mine.some(it=>(it.code===L.code||it.code.slice(0,5)===L.code.slice(0,5))&&(it.cls===L.cls||it.cls===baseCls(L.cls)||baseCls(it.cls)===baseCls(L.cls)))){
        const k=t.code+'|'+L.code+'|'+L.cls;(tmis[k]??={t,L,n:0}).n++;}});
    if(L.room&&!DB.rooms.some(r=>r.id===L.room))out.push({sev:'orange',kind:'ห้องไม่มีในระบบ',text:`${at} · ห้อง ${L.room}`,go:{lid:L.id}});
    if(L.room&&VENUE.test(L.room)&&!/^พ/.test(L.code))out.push({sev:'yellow',kind:'ห้องไม่เหมาะกับวิชา',text:`${at} · ใช้ ${L.room} (สถานที่สำหรับพลศึกษา)`,go:{lid:L.id}});
    const rs=roomOf[L.code+'|'+L.cls];if(L.room&&rs){const top=Object.entries(rs).sort((a,b)=>b[1]-a[1])[0];
      if(top[0]!==L.room&&top[1]>rs[L.room])out.push({sev:'yellow',kind:'ห้องต่างจากคาบอื่นของวิชาเดียวกัน',text:`${at} · ใช้ ${L.room} คาบอื่นใช้ ${top[0]}`,go:{lid:L.id}});}
    if(!L.room)return;});
  Object.values(tmis).forEach(({t,L,n})=>out.push({sev:'yellow',kind:'ครูไม่ตรงกับแบบสำรวจ',text:`${tShort(t)} · ${L.code} ${subjTitle(L.code)||''} ม.${L.cls} · ${n} คาบ (แบบสำรวจของครูไม่มีวิชา/ชั้นนี้)`,go:{lid:L.id}}));
  return out;}
/* per-class summary table for the check page */
function curHTML(){if(!curData())return'';const term=curTerm()==='t1'?'ภาคเรียนที่ 1':'ภาคเรียนที่ 2';
  const rows=DB.classes.filter(c=>curExpect(c.id)).sort((a,b)=>sortCls(a.id,b.id)).map(cl=>{const E=curExpect(cl.id),got={};
    DB.lessons.forEach(L=>{if(L.type==='subj'&&L.code&&!/^(ก|ENG|Ind)/i.test(L.code)&&inClass(L,cl.id))got[L.code]=(got[L.code]||0)+1;});
    const need=Object.values(E.m).reduce((a,x)=>a+x.per,0),have=Object.entries(got).filter(([k])=>E.m[k]).reduce((a,[k,n])=>a+Math.min(n,E.m[k].per),0);
    const miss=Object.entries(E.m).filter(([k,x])=>(got[k]||0)<x.per),over=Object.entries(E.m).filter(([k,x])=>(got[k]||0)>x.per),extra=Object.keys(got).filter(k=>!E.m[k]);
    const st=!miss.length&&!over.length&&!extra.length?'<span class="pill ok">ครบตามหลักสูตร</span>':'';
    return`<tr class="click" data-go-c="${esc(cl.id)}"><td><b>ม.${esc(cl.id)}</b><div class="note">${esc(E.title)}</div></td><td class="num">${have}/${need}</td>
      <td>${st}${miss.map(([k,x])=>`<span class="tag k-miss">${esc(k)} ${(got[k]||0)}/${x.per}</span>`).join('')}${over.map(([k,x])=>`<span class="tag k-over">${esc(k)} ${got[k]}/${x.per}</span>`).join('')}${extra.map(k=>`<span class="tag k-extra">${esc(k)} นอกหลักสูตร</span>`).join('')}</td></tr>`;}).join('');
  return`<div class="sheet"><div class="sheet-head"><div><h2>ตรวจคาบเรียนตามโครงสร้างหลักสูตร</h2><div class="meta">โครงสร้างหลักสูตรสถานศึกษา 2569–2571 · ${term} · ชั้นที่แยกแผน (เช่น 4/5Jap) นับวิชาที่เรียนรวมกับห้องหลักด้วย · ไม่รวมกิจกรรมพัฒนาผู้เรียน${curOldLv().length?` · ม.${curOldLv().join(', ม.')} ปีการศึกษา ${curYear()} ใช้รหัสวิชาเดิม จึงไม่ตรวจ`:''} · แตะแถวเพื่อเปิดตารางเรียน</div></div>
    <div class="note"><span class="tag k-miss">ขาด</span> <span class="tag k-over">เกิน</span> <span class="tag k-extra">นอกหลักสูตร</span></div></div>
    <div class="tt-wrap" style="border:0"><table class="dt curt"><thead><tr><th>ชั้น / แผน</th><th class="num">คาบที่ครบ</th><th>รายการ</th></tr></thead><tbody>${rows}</tbody></table></div></div>`;}
document.getElementById('view').addEventListener('click',e=>{const b=e.target.closest('[data-go-c]');if(!b)return;e.stopPropagation();V.view='class';V.c=b.dataset.goC;render();},true);
/* ================= ตรวจ 3 ขั้น: หลักสูตร → แบบสำรวจ → ตารางสอน/ตารางเรียน/ตารางใช้ห้อง =================
   จำนวนคาบยึดแบบสำรวจ (ตามตารางสอน) · ขั้น 1 คาบต่างจากหลักสูตรเป็นข้อมูลประกอบ ไม่นับเป็นข้อผิด */
const fam=c=>{c=String(c||'');const d=+c.slice(-1);return isNaN(d)?c:c.slice(0,5)+Math.ceil((d||10)/2);};   /* term-1/term-2 pair: …01/…02, …03/…04 */
const sameCls=(a,b)=>a===b||baseCls(a)===b||a===baseCls(b)||(baseCls(a)&&baseCls(a)===baseCls(b));
function svItems(){const R=typeof reqData==='function'?reqData():{t:{}},out=[];
  Object.entries(R.t||{}).forEach(([code,list])=>{const t=DB.teachers.find(x=>x.code===code);if(!t)return;
    list.forEach(it=>{if(!it.code||/^(ก|ENG|Ind)/i.test(it.code))return;const cls=typeof reqResolve==='function'?reqResolve(it.code,it.cls):it.cls;
      out.push({t,code:it.code,cls,raw:it.cls,per:+it.per||0,name:it.name||'',bad:!lvOk(it.code,cls)});});});
  return out;}
/* code level must match the class level: 21–23 → ม.1–3 · 31–33 → ม.4–6 · 30xxx = ม.ปลายทุกระดับ */
function lvOk(code,cls){const m=String(code).match(/^\S(\d)(\d)/),l=+String(cls)[0];if(!m||!l)return true;if(m[1]==='3'&&m[2]==='0')return l>=4;return(+m[1]===2&&+m[2]===l)||(+m[1]===3&&+m[2]+3===l);}
const svGood=()=>svItems().filter(x=>!x.bad);
function stage1(){const ALL=svItems(),S=ALL.filter(x=>!x.bad),out=[];if(!ALL.length||!curData())return{out,skip:!ALL.length};
  const badAgg={};ALL.filter(x=>x.bad).forEach(x=>{const k=x.t.code+'|'+x.code;(badAgg[k]??={x,cls:[]}).cls.push(x.cls);});
  Object.values(badAgg).forEach(({x,cls})=>out.push({sev:'orange',kind:'แบบสำรวจกรอกรหัสไม่ตรงระดับชั้น',text:`${tShort(x.t)} · ${x.code} กับ ม.${cls.join(', ')}`,go:{t:x.t.uid}}));
  const byCls={};S.forEach(x=>{const m=(byCls[x.cls]??={});m[x.code]=Math.max(m[x.code]||0,x.per);});
  DB.classes.forEach(cl=>{const E=curExpect(cl.id);if(!E)return;const b=baseCls(cl.id),mine={};
    Object.entries(byCls).forEach(([c,m])=>{if(c===cl.id||(b&&baseCls(c)===b)||c===b)Object.entries(m).forEach(([k,p])=>{if(c===cl.id||E.m[k])mine[k]=Math.max(mine[k]||0,p);});});
    Object.entries(E.m).forEach(([k,x])=>{const sv=mine[k]??Object.entries(mine).find(([kk])=>fam(kk)===fam(k)&&!E.m[kk])?.[1];
      if(sv==null)out.push({sev:'orange',kind:'วิชาในหลักสูตรที่แบบสำรวจยังไม่มีผู้สอน',text:`ม.${cl.id} · ${k} ${x.name} (${x.per} คาบ)`,go:{c:cl.id}});
      else if(mine[k]!=null&&mine[k]!==x.per)out.push({sev:'orange',kind:'จำนวนคาบในแบบสำรวจไม่ตรงหลักสูตร',text:`ม.${cl.id} · ${k} ${x.name} · แบบสำรวจ ${mine[k]} · หลักสูตร ${x.per}`,go:{c:cl.id}});});
    Object.entries(mine).forEach(([k,p])=>{if(!E.m[k]&&!Object.keys(E.m).some(kk=>fam(kk)===fam(k)&&mine[kk]==null))out.push({sev:'yellow',kind:'รหัสในแบบสำรวจไม่อยู่ในหลักสูตรของแผนนี้',text:`ม.${cl.id} · ${k} ${subjTitle(k)||''} (${p} คาบ)`,go:{c:cl.id}});
      else if(!E.m[k])out.push({sev:'yellow',kind:'รหัสในแบบสำรวจต่างจากหลักสูตร',text:`ม.${cl.id} · แบบสำรวจ ${k} · หลักสูตร ${Object.keys(E.m).find(kk=>fam(kk)===fam(k))} ${E.m[Object.keys(E.m).find(kk=>fam(kk)===fam(k))].name}`,go:{c:cl.id}});});});
  return{out};}
function stageT(){const out=[];if(!curData())return{out};
  curIssues().filter(x=>/หลักสูตร/.test(x.kind)).forEach(x=>out.push({...x,kind:'ตารางเรียน: '+x.kind}));
  const tAgg={},rAgg={};
  DB.lessons.forEach(L=>{if(L.type!=='subj'||!L.code||/^(ก|ENG|Ind)/i.test(L.code)||!L.cls)return;const E=curExpect(L.cls);if(!E||E.m[L.code])return;
    L.tids.forEach(u=>{const k=u+'|'+L.code+'|'+L.cls;(tAgg[k]??={u,L,n:0}).n++;});
    if(L.room){const k=L.room+'|'+L.code+'|'+L.cls;(rAgg[k]??={L,n:0}).n++;}});
  Object.values(tAgg).forEach(({u,L,n})=>out.push({sev:'yellow',kind:'ตารางสอน: สอนรหัสที่ไม่อยู่ในหลักสูตรของชั้นนั้น',text:`${tShort(TU(u))} · ${L.code} ${subjTitle(L.code)||''} ม.${L.cls} · ${n} คาบ`,go:{t:u}}));
  Object.values(rAgg).forEach(({L,n})=>out.push({sev:'yellow',kind:'ตารางใช้ห้อง: ใช้ห้องกับรหัสที่ไม่อยู่ในหลักสูตร',text:`ห้อง ${L.room} · ${L.code} ม.${L.cls} · ${n} คาบ`,go:{lid:L.id}}));
  return{out};}
function stage2(){const S=svGood(),out=[];if(!svItems().length)return{out,skip:true};
  const subj=DB.lessons.filter(L=>L.type==='subj'&&L.code&&!/^(ก|ENG|Ind)/i.test(L.code)),used=new Set();
  S.forEach(x=>{const mine=subj.filter(L=>L.tids.includes(x.t.uid)&&sameCls(L.cls,x.cls)&&!used.has(L.id+'|'+x.t.uid));let Ls=mine.filter(L=>L.code===x.code);if(Ls.length<x.per)Ls=Ls.concat(mine.filter(L=>L.code!==x.code&&fam(L.code)===fam(x.code)));Ls.forEach(L=>used.add(L.id+'|'+x.t.uid));
    const n=Ls.length;if(n<x.per)out.push({sev:'orange',kind:'แบบสำรวจมีแต่ยังลงตารางไม่ครบ',text:`${tShort(x.t)} · ${x.code} ม.${x.cls} · ลงแล้ว ${n}/${x.per} คาบ`,go:{plan:x.t.uid}});
    else if(n>x.per)out.push({sev:'orange',kind:'ลงตารางเกินแบบสำรวจ',text:`${tShort(x.t)} · ${x.code} ม.${x.cls} · ลง ${n} คาบ แบบสำรวจ ${x.per} คาบ`,go:{t:x.t.uid}});});
  const hasSv=new Set(S.map(x=>x.t.uid)),agg={};
  subj.forEach(L=>L.tids.forEach(u=>{if(!hasSv.has(u)||used.has(L.id+'|'+u))return;const k=u+'|'+L.code+'|'+L.cls;(agg[k]??={u,L,n:0}).n++;}));
  Object.values(agg).forEach(({u,L,n})=>out.push({sev:'yellow',kind:'ในตารางสอนแต่ไม่มีในแบบสำรวจของครู',text:`${tShort(TU(u))} · ${L.code} ${subjTitle(L.code)||''} ม.${L.cls} · ${n} คาบ`,go:{lid:L.id}}));
  return{out};}
function stage3(){const out=[],CT={teacher:'ครูสอนซ้อน (ตารางสอน)',class:'ชั้นเรียนซ้อน (ตารางเรียน)',room:'ห้องถูกใช้ซ้อน (ตารางใช้ห้อง)'};
  C.list.forEach(c=>out.push({sev:'red',kind:CT[c.type]||'ตารางชน',text:`วัน${DAYS[c.d]} คาบ ${c.p+1} · ${c.type==='teacher'?tShort(TU(c.key)):c.key}`,go:{lid:c.ids[0]}}));
  DB.lessons.forEach(L=>{if(L.type==='subj'&&!L.room&&!/^(ENG|Ind)/i.test(L.code||''))out.push({sev:'orange',kind:'คาบไม่มีห้องเรียน (ตารางใช้ห้อง)',text:`${L.code} ม.${L.cls} · วัน${DAYS[L.d]} คาบ ${L.p+1}`,go:{lid:L.id}});});
  curIssues().filter(x=>/^ห้อง/.test(x.kind)).forEach(x=>out.push({...x,kind:x.kind+' (ตารางใช้ห้อง)'}));
  /* ตารางเรียน: คาบรวมของชั้นเทียบแบบสำรวจ */
  const S=svGood();if(S.length){const want={};S.forEach(x=>{const m=(want[x.cls]??={});m[x.code]=Math.max(m[x.code]||0,x.per);});
    DB.classes.forEach(cl=>{const w=Object.values(want[cl.id]||{}).reduce((a,b)=>a+b,0);if(!w)return;
      const got=DB.lessons.filter(L=>L.type==='subj'&&L.code&&!/^(ก|ENG|Ind)/i.test(L.code)&&L.cls===cl.id).length;
      if(got!==w)out.push({sev:got<w?'orange':'yellow',kind:'คาบรวมในตารางเรียนไม่เท่าแบบสำรวจ',text:`ม.${cl.id} · ตารางเรียน ${got} คาบ · แบบสำรวจ ${w} คาบ`,go:{c:cl.id}});});}
  return{out};}
const SEV3={red:['🔴','ต้องแก้'],orange:['🟠','ควรแก้'],yellow:['🟡','ตรวจ'],info:['ℹ️','ข้อมูล']};
function stagedHTML(){const st=[['1','หลักสูตร ↔ แบบสำรวจ','ยึดโครงสร้างหลักสูตรเป็นหลัก: วิชาในหลักสูตรของแต่ละแผนมีผู้สอนในแบบสำรวจครบไหม รหัสและจำนวนคาบตรงหลักสูตรไหม',stage1()],
  ['2','หลักสูตร ↔ ตารางเรียน · ตารางสอน · ตารางใช้ห้อง','ทุกชั้นลงวิชาครบ ไม่ขาด ไม่เกินตามหลักสูตร · ครูและห้องใช้กับรหัสที่อยู่ในหลักสูตรของชั้นนั้น',stageT()],
  ['3','แบบสำรวจ ↔ ตารางสอน','ทุกรายการในแบบสำรวจลงตารางครบตามจำนวนคาบไหม และมีคาบในตารางที่ไม่อยู่ในแบบสำรวจไหม',stage2()],
  ['4','ตารางสอน ↔ ตารางเรียน ↔ ตารางใช้ห้อง','คาบชนของครู ชั้น ห้อง · คาบไม่มีห้อง · ห้องไม่เหมาะ · คาบรวมของแต่ละชั้นเทียบแบบสำรวจ',stage3()]];
  const src=(typeof reqData==='function'&&reqData().src)||'';
  const grp=list=>{const by={};list.forEach(x=>(by[x.sev+'|'+x.kind]??=[]).push(x));const ord={red:0,orange:1,yellow:2,info:3};
    return Object.entries(by).sort((a,b)=>ord[a[0].split('|')[0]]-ord[b[0].split('|')[0]]).map(([k,xs])=>{const [s,kd]=k.split('|');
      return`<details class="cgrp ${s==='info'?'yellow':s}" ${xs.length<=8?'open':''}><summary>${SEV3[s][0]} <b>${esc(kd)}</b> <span class="code">${xs.length}</span></summary><ul>${xs.map(x=>`<li><button ${goAttr(x.go||{})}>${esc(x.text)}</button></li>`).join('')}</ul></details>`;}).join('');};
  return`<div class="sheet"><div class="sheet-head"><div><h2>ตรวจความสอดคล้อง · ยึดหลักสูตรเป็นหลัก</h2><div class="meta">เรียงตามลำดับงาน: ไฟล์หลักสูตร → แบบสำรวจ${src?` (${esc(src)})`:''} → ตารางสอน · ตารางเรียน · ตารางใช้ห้อง · จุดที่ไม่ตรงหลักสูตรแจ้งเตือนทุกขั้น · แก้จากขั้นที่ 1 ก่อน</div></div></div>
    <div class="steps3">${st.map(([n,t,d,r])=>{const c=s=>r.out.filter(x=>x.sev===s).length;return`<a class="step3" href="#st${n}"><b>${n}</b><span>${esc(t)}</span><small>${r.skip?'ยังไม่มีแบบสำรวจของภาคเรียนนี้':r.out.filter(x=>x.sev!=='info').length?['red','orange','yellow'].map(s=>c(s)?SEV3[s][0]+' '+c(s):'').join(' '):'✓ ไม่พบจุดต่าง'}</small></a>`;}).join('<i>→</i>')}</div>${curOldLv().length?`<div class="note">ม.${curOldLv().join(', ม.')} ปีการศึกษา ${curYear()} ใช้รหัสวิชาเดิม ไม่ตรวจกับหลักสูตรใหม่</div>`:''}</div>
  ${st.map(([n,t,d,r])=>`<div class="sheet" id="st${n}"><div class="sheet-head"><div><h2><span class="code">ขั้น ${n}</span> ${esc(t)}</h2><div class="meta">${esc(d)}</div></div></div>
    ${r.skip?'<div class="note">ยังไม่มีแบบสำรวจของภาคเรียนนี้ (นำเข้าได้ที่ ตั้งค่าระบบ → รายวิชาที่สอน)</div>':r.out.length?grp(r.out):'<div class="warn good"><span>✓ ไม่พบจุดที่ไม่ตรงกัน</span></div>'}</div>`).join('')}`;}
/* the staged check replaces the curriculum table + issue list on the check page */
{const _ch=checkHTML;checkHTML=function(){return stagedHTML()+_ch();};}
