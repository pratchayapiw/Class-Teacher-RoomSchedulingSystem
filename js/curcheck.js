/* ---------- ตรวจตารางตามโครงสร้างหลักสูตร ----------
   ต่อชั้นเรียน: วิชาครบ/ขาด/เกินตามหลักสูตร · วิชานอกหลักสูตร
   ต่อคาบ: ครูตรงกับแบบสำรวจไหม · ห้องมีในระบบไหม · ห้องเหมาะกับวิชาไหม · ห้องตรงกับคาบอื่นของวิชาเดียวกันไหม */
const VENUE=/โดม|สนาม|สน\.|โรงยิม|อเนก/;
/* ระดับชั้นที่ยังใช้รหัสวิชาเดิม (ไม่ตรวจกับโครงสร้างใหม่) ต่อปีการศึกษา · ม.6 ปี 2570 ยังใช้รหัสของปี 2569 */
const CUR_OLD={'2569':[6],'2570':[6]};
const curYear=()=>(String(typeof TERM_SEL!=='undefined'?TERM_SEL:'').match(/(\d{4})-\d$/)||[])[1]||'';
const curOldLv=()=>((settings().curOld||CUR_OLD)[curYear()]||[]);
const curTerm=()=>{const m=String(typeof TERM_SEL!=='undefined'?TERM_SEL:'').match(/-(\d)$/);return m&&m[1]==='1'?'t1':'t2';};
function curKey(c){const m=String(c).match(/^(\d)\/(\d+)(\D*)$/);if(!m)return null;const lv=+m[1];let suf=m[3];
  if(lv<=3)return suf?null:lv+'|';
  if(!suf)return null;            /* 4/2, 5/3 … are base groups of split classes */
  if(suf==='Sci')suf=+m[2]===1?'Sci1':'Sci2';
  return lv+'|'+suf;}
function curExpect(c){if(typeof CURRICULUM==='undefined')return null;if(curOldLv().includes(+String(c)[0]))return null;const k=curKey(c),C=k&&CURRICULUM[k];if(!C)return null;
  const m={};(C[curTerm()]||[]).forEach(([code,name,per])=>m[code]={name,per});return{title:C.title,m};}
function curIssues(){const out=[];if(typeof CURRICULUM==='undefined')return out;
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
function curHTML(){if(typeof CURRICULUM==='undefined')return'';const term=curTerm()==='t1'?'ภาคเรียนที่ 1':'ภาคเรียนที่ 2';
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
{const _si=schoolIssues;schoolIssues=function(){return[..._si(),...curIssues()];};}
{const _ch=checkHTML;checkHTML=function(){return _ch()+curHTML();};}
document.getElementById('view').addEventListener('click',e=>{const b=e.target.closest('[data-go-c]');if(!b)return;e.stopPropagation();V.view='class';V.c=b.dataset.goC;render();},true);
