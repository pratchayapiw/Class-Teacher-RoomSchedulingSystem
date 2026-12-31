/* ---------- ซ่อมเสริม: ช่องไหนไม่มีครูดูแล · ครูที่ปรึกษาของห้องนั้นว่างไหม (หน้าตรวจสอบ) ----------
   ช่องซ่อมเสริมมาจากเงื่อนไขประจำของชั้น · ครูดูแล = คาบกิจกรรม "ซ่อมเสริม ม.x/y" ในตารางสอน
   คาบวิชาที่ฝ่ายวิชาการอนุมัติให้ลงในช่องซ่อมเสริม (L.appr) นับว่าใช้ช่องนั้นแล้ว */
const remCls=a=>{const m=String(a||'').match(/ม\.\s*(\d\/\d+\w*)/);return m?m[1]:'';};
function remedialSlots(){const out=[];const S=settings();
  DB.classes.map(c=>c.id).sort(sortCls).forEach(c=>{
    for(let d=0;d<5;d++)for(let p=0;p<NP;p++){const r=appRule('class',c,d,p);if(!r||!/ซ่อมเสริม/.test(r))continue;
      const Ls=IDX[d][p];const sup=Ls.filter(L=>L.type==='act'&&/^ซ่อมเสริม/.test(L.act)&&remCls(L.act)===c);
      const subj=Ls.filter(L=>L.type==='subj'&&inClass(L,c));
      const adv=((typeof CLASS_ADVISORS!=='undefined'&&CLASS_ADVISORS[c])||[]).map(a=>{const t=a.id&&TU('t'+a.id);const busy=t?Ls.filter(L=>L.tids.includes(t.uid)):[];
        const ru=t?appRule('teacher',t.uid,d,p):'';return{t,n:a.n,free:t&&!busy.length&&!ru,why:busy.length?busy.map(L=>L.type==='act'?L.act:L.code+' ม.'+L.cls).join(', '):ru||''};});
      out.push({c,d,p,sup,subj,adv});}});
  return out;}
function remedialHTML(){const R=remedialSlots();if(!R.length)return'';
  const gap=R.filter(x=>!x.sup.length&&!x.subj.length),appr=R.filter(x=>x.subj.length),ok=R.filter(x=>x.sup.length&&!x.subj.length);
  const advTxt=x=>x.adv.length?x.adv.map(a=>a.t?`${esc(tShort(a.t))} <span class="tag ${a.free?'ok':'k-miss'}">${a.free?'ว่าง':'ไม่ว่าง: '+esc(a.why)}</span>`:`ครู${esc(a.n||'')} <span class="note">(ไม่พบในระบบ)</span>`).join(' · '):'<span class="note">ยังไม่ได้ตั้งครูที่ปรึกษา</span>';
  const byC={};gap.forEach(x=>(byC[x.c]??=[]).push(x));
  return`<div class="sheet"><div class="sheet-head"><div><h2>ซ่อมเสริม · ครูดูแล</h2><div class="meta">ช่องซ่อมเสริมทั้งหมด ${R.length} ช่อง · มีครูดูแล ${ok.length} · <b>ไม่มีครูดูแล ${gap.length}</b> · เรียนวิชาปกติ (วิชาการอนุมัติ) ${appr.length}</div></div></div>
    ${gap.length?`<table class="dt"><thead><tr><th style="width:90px">ชั้น</th><th style="width:220px">ช่องที่ไม่มีครูดูแล</th><th>ครูที่ปรึกษา · ว่างไหม (ดูทีละช่อง)</th></tr></thead><tbody>
      ${Object.entries(byC).map(([c,xs])=>xs.map((x,i)=>`<tr>${i?'':`<td rowspan="${xs.length}"><b>ม.${esc(c)}</b></td>`}<td>วัน${DAYS[x.d]} คาบ ${x.p+1}</td><td>${advTxt(x)}</td></tr>`).join('')).join('')}</tbody></table>`:'<div class="warn ok"><span>ทุกช่องซ่อมเสริมมีครูดูแลแล้ว</span></div>'}
    ${appr.length?`<details><summary><b>ช่องซ่อมเสริมที่เรียนวิชาปกติ (วิชาการอนุมัติ) ${appr.length} ช่อง</b></summary><ul class="hlist">${appr.map(x=>`<li>ม.${esc(x.c)} วัน${DAYS[x.d]} คาบ ${x.p+1}: ${x.subj.map(L=>esc(L.code+' '+L.tids.map(u=>tShort(TU(u))).join(', '))).join(' / ')}</li>`).join('')}</ul></details>`:''}
    <div class="note">เพิ่มครูดูแล: จัดตาราง → เลือกครู → เพิ่มวิชา → กิจกรรม "ซ่อมเสริม ม.x/y" ในช่องนั้น</div></div>`;}
{const _c=checkHTML;checkHTML=function(){return _c()+remedialHTML();};}
