/* ---------- ตั้งค่าระบบ: one place for school info, standing rules, personal conditions, positions and data files ---------- */
const STABS=[['general','ทั่วไป'],['users','ผู้ใช้และสิทธิ์'],['rules','เงื่อนไขประจำ'],['person','เงื่อนไขรายบุคคล'],['positions','ตำแหน่ง'],['meet','ประชุม / หัวหน้าระดับ'],['cur','หลักสูตร / แผนการเรียน'],['subroom','ห้องเรียนรายวิชา'],['req','รายวิชาที่สอน (ไฟล์สำรวจ)'],['adv','ครูที่ปรึกษา']];
const inTab=k=>(V.view==='setup'&&(V.sx||'general')===k)||(V.view==='data'&&V.dtab===k);
function personHTML(){if(!TU(V.pt))V.pt=V.t||tSorted()[0]?.uid;const t=TU(V.pt);if(!t)return'';const c=tcon(t.uid),off=new Set(c.off||[]);
  let g=`<table class="pgrid"><thead><tr><th></th>${TIMES.map((x,i)=>`<th>${i+1}<span>${x}</span></th>`).join('')}</tr></thead><tbody>`;
  for(let d=0;d<5;d++){g+=`<tr><th>${DAYS[d]}</th>`;for(let p=0;p<NP;p++){const i=d*NP+p,ru=appRule('teacher',t.uid,d,p);g+=`<td><button data-poff="${i}" aria-pressed="${off.has(i)}" title="${ru?'กิจกรรมประจำ: '+esc(ru):''}">${off.has(i)?'ไม่สะดวก':ru?esc(ru):''}</button></td>`;}g+='</tr>';}
  g+='</tbody></table>';
  return`<div class="sheet"><div class="sheet-head"><div><h2>เงื่อนไขรายบุคคล</h2><div class="meta">แตะช่องเวลาที่ครูไม่สะดวก ระบบจะไม่ให้วางคาบในช่องนั้น (ทั้งแตะวางเองและจัดอัตโนมัติ) · ใช้ได้ทุกภาคเรียน</div></div></div>
    <div class="qscope">${searchBox('พิมพ์ชื่อหรือรหัสครู')}${deptBar()}${teacherChipsByDept('data-pt',u=>u===t.uid)}</div>
    <h3 style="margin:8px 0 0">${esc(t.code)} ${esc(t.name)} <span class="note">· ${esc(posOf(t))}</span></h3>${g}
    <div class="row"><div class="field"><label for="ptMax">สอนไม่เกิน (คาบ/วัน)</label><select class="sel" id="ptMax"><option value="">ตามค่ากลาง (${settings().maxDay})</option>${[3,4,5,6,7,8].map(n=>`<option ${c.maxDay===n?'selected':''}>${n}</option>`).join('')}</select></div>
      <button class="btn sm ghost" data-poff-clear="1" ${off.size?'':'disabled'}>ล้างช่องไม่สะดวกของครูคนนี้</button></div></div>`;}
function reqHTML(){const R=reqData(),T=Object.entries(R.t||{}),n=T.reduce((a,[,x])=>a+x.length,0);
  return`<div class="sheet"><div class="sheet-head"><div><h2>รายวิชาที่สอน (ไฟล์สำรวจ)</h2><div class="meta">ใช้เป็นรายการ "วิชาที่ต้องจัด" ในเมนูจัดตาราง เมื่อแตะชื่อครู ชั้น หรือห้อง · แต่ละภาคเรียนนำเข้าไฟล์ของภาคเรียนนั้น</div></div>
      <label class="btn primary sm"><input type="file" id="reqFile" accept=".xlsx,.xls" hidden>นำเข้าไฟล์สำรวจ (.xlsx)</label></div>
    <div class="tiles"><div class="tile"><span>ไฟล์ที่ใช้</span><b style="font-size:15px">${esc(R.src||'–')}</b><small>${R.at?new Date(R.at).toLocaleString('th-TH'):'ข้อมูลตั้งต้น'}</small></div>
      <div class="tile"><span>ครูที่จับคู่ได้</span><b>${T.length}</b><small>${n} รายการ (วิชา × ห้อง)</small></div><div class="tile"><span>ชื่อที่ไม่พบในระบบ</span><b>${(R.un||[]).length}</b><small>${(R.un||[]).map(esc).join(', ')||'–'}</small></div></div>
    ${(R.un||[]).length?`<div class="note">ชื่อที่ไม่พบอาจเป็นครูใหม่หรือสะกดต่างกัน เลือกครูที่ตรงกันเพื่อจับคู่:</div>${R.un.map(nm=>`<div class="row"><span>${esc(nm)}</span><select class="sel sm" data-req-alias="${esc(nm)}"><option value="">— เลือกครู —</option>${tSorted().map(t=>`<option value="${t.code}">${esc(t.code+' '+t.name)}</option>`).join('')}</select></div>`).join('')}`:''}
    <div class="tt-wrap" style="border:0"><table class="dt"><thead><tr><th>ครู</th><th>รายวิชา · ห้อง · คาบ/สัปดาห์</th><th class="num">รวม</th></tr></thead><tbody>
    ${T.map(([code,items])=>{const t=DB.teachers.find(x=>x.code===code);const by={};items.forEach(i=>{(by[i.code]??={n:i.per,cls:[]}).cls.push(i.cls);});
      return`<tr><td>${esc(code)} ${esc(t?tShort(t):'')}</td><td>${Object.entries(by).map(([c,v])=>`<b>${esc(c)}</b> ${esc(v.cls.join(', '))} (${v.n})`).join(' · ')}</td><td class="num">${items.reduce((a,i)=>a+i.per,0)}</td></tr>`;}).join('')}</tbody></table></div></div>`;}
function advHTML(){const A=typeof CLASS_ADVISORS!=='undefined'?CLASS_ADVISORS:{};const ks=Object.keys(A).sort(sortCls);
  return`<div class="sheet"><div class="sheet-head"><div><h2>ครูที่ปรึกษา</h2><div class="meta">จากไฟล์ View_xClassAdvisor.xls · ใช้กับเงื่อนไขประจำที่ติ๊ก "ครูที่ปรึกษาระดับนั้น" (เช่น บำเพ็ญประโยชน์) และแสดงในตารางเรียน</div></div></div>
    <div class="advgrid">${ks.map(c=>`<div><b>ม.${esc(c)}</b><span>${A[c].map(a=>{const t=a.id&&TU('t'+a.id);return esc(t?tShort(t):'ครู'+a.n+' (ไม่พบในระบบ)');}).join(', ')}</span></div>`).join('')}</div></div>`;}
function setupHTML(){const k=V.sx||'general';
  if(k==='general')return settingsHTML()+`<div class="sheet"><div class="sheet-head"><div><h2>ค่ากลางการจัดตาราง</h2><div class="meta">พักกลางวันตั้งได้ที่แท็บ "เงื่อนไขประจำ"</div></div></div>
    <div class="row"><div class="field"><label for="sgMax">ครูสอนไม่เกิน (คาบ/วัน)</label><select class="sel" id="sgMax">${[4,5,6,7,8].map(n=>`<option ${settings().maxDay===n?'selected':''}>${n}</option>`).join('')}</select></div>
    <div class="field"><label for="sgCon">สอนติดกันไม่เกิน (คาบ)</label><select class="sel" id="sgCon">${[2,3,4,5,6].map(n=>`<option ${settings().maxConsec===n?'selected':''}>${n}</option>`).join('')}</select></div></div></div>`;
  if(k==='rules')return rulesHTML();if(k==='person')return personHTML();if(k==='positions')return positionsHTML();if(k==='users')return usersHTML();if(k==='meet')return meetHTML();if(k==='cur')return cureditHTML();if(k==='subroom')return subroomHTML();if(k==='req')return reqHTML();if(k==='adv')return advHTML()+(typeof promoHTML==='function'?promoHTML():'');return'';}
{const _rp=renderPicker;renderPicker=function(){if(V.view!=='setup')return _rp();$('#picker').innerHTML='<div class="subtabs">'+STABS.map(([k,l])=>`<button class="chip" data-sx="${k}" aria-pressed="${k===(V.sx||'general')}">${l}</button>`).join('')+'</div>';};}
{const _rv=renderView;renderView=function(){if(V.view!=='setup')return _rv();$('#view').innerHTML=setupHTML();};}
TITLES.setup='ตั้งค่าระบบ';
document.getElementById('picker').addEventListener('click',e=>{const b=e.target.closest('[data-sx]');if(!b)return;V.sx=b.dataset.sx;render();});
document.getElementById('view').addEventListener('click',e=>{if(!inTab('person'))return;const b=e.target.closest('button');if(!b)return;
  if(b.dataset.pt){V.pt=b.dataset.pt;return render();}
  if(b.dataset.poff!=null){const t=TU(V.pt),i=+b.dataset.poff;return mutate(()=>{const c=tcon(t.uid),s=new Set(c.off||[]);s.has(i)?s.delete(i):s.add(i);c.off=[...s].sort((a,b)=>a-b);return`${s.has(i)?'ตั้ง':'ยกเลิก'}ช่องไม่สะดวกของ${tShort(t)} วัน${DAYS[Math.floor(i/NP)]} คาบ ${i%NP+1}`;});}
  if(b.dataset.poffClear){const t=TU(V.pt);return askDel(`ล้างช่องไม่สะดวกของ${tShort(t)}?`,'ช่องที่ตั้งไว้ทั้งหมดของครูคนนี้จะถูกลบ',()=>mutate(()=>{tcon(t.uid).off=[];return'ล้างแล้ว';}));}});
document.addEventListener('change',async e=>{const t=e.target;
  if(t.id==='ptMax'){const u=V.pt;return mutate(()=>{tcon(u).maxDay=t.value?+t.value:null;return'บันทึกแล้ว';});}
  if(t.id==='sgMax')return mutate(()=>{settings().maxDay=+t.value;return'บันทึกแล้ว';});
  if(t.id==='sgCon')return mutate(()=>{settings().maxConsec=+t.value;return'บันทึกแล้ว';});
  if(t.dataset.reqAlias){const nm=t.dataset.reqAlias,code=t.value;if(!code)return;return mutate(()=>{const R=DB.req||reqData();R.alias={...(R.alias||{}),[nm]:code};const raw=R.raw||(typeof SURVEY_RAW!=='undefined'?SURVEY_RAW:[]);Object.assign(R,reqMatch(raw,R.alias));DB.req=R;return`จับคู่ ${nm} แล้ว`;});}
  if(t.id==='reqFile'&&t.files[0]){const f=t.files[0];try{await loadXLSX();}catch(err){toast('โหลดเครื่องมืออ่าน Excel ไม่สำเร็จ');return;}
    let raw;try{raw=reqParse(XLSX,XLSX.read(await f.arrayBuffer(),{type:'array'}));}catch(err){toast('อ่านไฟล์ไม่ได้');return;}
    if(!raw.length){toast('ไม่พบรายวิชาในไฟล์ ตรวจรูปแบบคอลัมน์: ที่ | ชื่อ | รหัสวิชา | รายวิชา | ห้อง | จำนวนคาบ');return;}
    mutate(()=>{const alias=(DB.req&&DB.req.alias)||{};DB.req={src:f.name,at:new Date().toISOString(),raw,alias,...reqMatch(raw,alias)};return`นำเข้า ${f.name} แล้ว · ครู ${Object.keys(DB.req.t).length} คน`;});}});
