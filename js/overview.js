/* ---------- ระยะ 1: ภาพรวม · ตรวจสอบทั้งโรงเรียน · ค้นหากลาง · หาห้อง/ครูว่าง ---------- */
TITLES.home='ภาพรวม';TITLES.check='ตรวจสอบตารางทั้งโรงเรียน';TITLES.free='หาห้องว่าง / ครูว่าง';TITLES.subject='รายวิชา';

/* --- school-wide checks: each issue → {sev:'red'|'orange'|'yellow', kind, text, go} --- */
const SEV={red:['🔴','ต้องแก้'],orange:['🟠','ควรแก้'],yellow:['🟡','ตรวจดู']};
function schoolIssues(){const S=settings(),out=[],lv=c=>clsKey(c)[0]>=4?'upper':'lower';
  C.list.forEach(c=>out.push({sev:'red',kind:'ตารางชน',text:`วัน${DAYS[c.d]} คาบ ${c.p+1} · ${({teacher:'ครูสอนซ้อน',class:'ชั้นเรียนซ้อน',room:'ห้องถูกใช้ซ้อน'})[c.type]} ${c.type==='teacher'?tShort(TU(c.key)):c.key} · ${c.ids.map(id=>lLabel(LB(id))).join(' / ')}`,go:{lid:c.ids[0]}}));
  DB.lessons.forEach(L=>{if(L.type!=='subj')return;
    if(!L.room)out.push({sev:'orange',kind:'ไม่มีห้องเรียน',text:`${lLabel(L)} · วัน${DAYS[L.d]} คาบ ${L.p+1} · ${L.tids.map(u=>tShort(TU(u))).join(', ')}`,go:{lid:L.id}});
    if(L.cls&&L.p===S.lunch[lv(L.cls)])out.push({sev:'orange',kind:'สอนทับคาบพักกลางวัน',text:`${lLabel(L)} · วัน${DAYS[L.d]} คาบ ${L.p+1}`,go:{lid:L.id}});
    L.tids.forEach(u=>{if((tcon(u).off||[]).includes(L.d*NP+L.p))out.push({sev:'orange',kind:'ครูแจ้งไม่สะดวก',text:`${tShort(TU(u))} · ${lLabel(L)} · วัน${DAYS[L.d]} คาบ ${L.p+1}`,go:{lid:L.id}});});
    if(L.cls&&!L.appr){const r=appRule('class',L.cls,L.d,L.p);if(r)out.push({sev:'yellow',kind:'ทับกิจกรรมประจำ',text:`${lLabel(L)} · วัน${DAYS[L.d]} คาบ ${L.p+1} ทับ "${r}"`,go:{lid:L.id}});}});
  if(typeof ruleClashes==='function')ruleClashes().forEach(({L,why})=>{if(why.startsWith('ม.'))return;out.push({sev:'yellow',kind:'ทับประชุม/กิจกรรมของครู',text:`${L.type==='act'?L.act:lLabel(L)} · วัน${DAYS[L.d]} คาบ ${L.p+1} · ${why}`,go:{lid:L.id}});});
  DB.teachers.forEach(t=>{const md=tcon(t.uid).maxDay||S.maxDay;
    for(let d=0;d<5;d++){const ps=[];for(let p=0;p<NP;p++)if(IDX[d][p].some(L=>L.type==='subj'&&L.tids.includes(t.uid)))ps.push(p);
      if(ps.length>md)out.push({sev:'yellow',kind:'สอนเกินต่อวัน',text:`${tShort(t)} วัน${DAYS[d]} สอน ${ps.length} คาบ (กำหนด ${md})`,go:{t:t.uid}});
      let run=0,best=0;for(let p=0;p<NP;p++){run=ps.includes(p)?run+1:0;best=Math.max(best,run);}if(best>S.maxConsec)out.push({sev:'yellow',kind:'สอนติดกันเกิน',text:`${tShort(t)} วัน${DAYS[d]} สอนติดกัน ${best} คาบ (กำหนด ${S.maxConsec})`,go:{t:t.uid}});}});
  const R=reqData();Object.keys(R.t||{}).forEach(code=>{const t=DB.teachers.find(x=>x.code===code);if(!t)return;
    reqItems('teacher',t.uid).forEach(x=>{if(x.n>0)out.push({sev:'yellow',kind:'คาบไม่ครบตามไฟล์สำรวจ',text:`${tShort(t)} · ${x.code} ม.${x.cls} ลงแล้ว ${x.placed}/${x.per}`,go:{plan:t.uid}});
      else if(x.n<0)out.push({sev:'yellow',kind:'คาบเกินไฟล์สำรวจ',text:`${tShort(t)} · ${x.code} ม.${x.cls} ลงแล้ว ${x.placed}/${x.per}`,go:{plan:t.uid}});});});
  return out;}
function reqProgress(){const R=reqData();let need=0,got=0;Object.keys(R.t||{}).forEach(code=>{const t=DB.teachers.find(x=>x.code===code);if(!t)return;reqItems('teacher',t.uid).forEach(x=>{need+=x.per;got+=Math.min(x.placed,x.per);});});return need?{need,got,pct:Math.round(got/need*100)}:null;}
const goAttr=g=>g.c?`data-go-c="${esc(g.c)}"`:g.lid?`data-go-lid="${g.lid}"`:g.t?`data-go-t="${g.t}"`:g.plan?`data-go-plan="${g.plan}"`:'';

function homeHTML(){const I=schoolIssues(),cnt=s=>I.filter(x=>x.sev===s).length,pr=reqProgress(),subj=DB.lessons.filter(L=>L.type==='subj');
  const kinds={};I.forEach(x=>{const k=x.sev+'|'+x.kind;kinds[k]=(kinds[k]||0)+1;});
  const tile=(l,v,s)=>`<div class="htile"><span>${l}</span><b>${v}</b><small>${s||''}</small></div>`;
  return`<div class="hgrid">${tile('ครู',DB.teachers.filter(t=>DB.lessons.some(L=>L.tids.includes(t.uid))).length,'คนที่มีคาบในตาราง')}${tile('รายวิชา',new Set(subj.map(L=>L.code)).size,'รหัสวิชาที่เปิดสอน')}
    ${tile('ชั้นเรียน',DB.classes.length,'ห้อง')}${tile('ห้อง / สถานที่',DB.rooms.length,'แห่ง')}${tile('คาบเรียนในตาราง',subj.length,'คาบ/สัปดาห์')}
    <div class="htile big"><span>จัดตารางแล้วเทียบไฟล์สำรวจ</span><b>${pr?pr.pct+'%':'–'}</b><div class="pbar"><i style="width:${pr?pr.pct:0}%"></i></div><small>${pr?`${pr.got} จาก ${pr.need} คาบ`:'ยังไม่มีไฟล์สำรวจรายวิชา'}</small></div></div>
  <div class="sheet"><div class="sheet-head"><div><h2>สถานะตาราง</h2><div class="meta">${cnt('red')?'ยังมีตารางชน ต้องแก้ก่อนเผยแพร่':cnt('orange')?'ไม่มีตารางชน แต่มีรายการที่ควรแก้':'พร้อมเผยแพร่ ไม่มีตารางชนและรายการที่ต้องแก้'}</div></div>
      <button class="btn primary sm" data-go-view="check">เปิดหน้าตรวจสอบ ›</button></div>
    <div class="hstat">${['red','orange','yellow'].map(s=>`<div class="hs ${s}"><b>${cnt(s)}</b><span>${SEV[s][0]} ${SEV[s][1]}</span></div>`).join('')}</div>
    <ul class="hlist">${Object.entries(kinds).sort().map(([k,n])=>{const [s,kd]=k.split('|');return`<li>${SEV[s][0]} ${esc(kd)} <b>${n}</b></li>`;}).join('')||'<li>✓ ไม่พบปัญหา</li>'}</ul></div>
  <div class="hquick">${[['plan','จัดตาราง ›','เมนูหลัก · แตะวิชาแล้ววางในช่องสีเขียว'],['check','ตรวจสอบ','สรุปปัญหาทั้งโรงเรียน'],['free','หาห้อง/ครูว่าง','ตามวันและคาบ'],['teacher','ตารางครู','ดูและพิมพ์รายคน'],['setup','ตั้งค่าระบบ','เงื่อนไข ตำแหน่ง ไฟล์สำรวจ']].map(([v,l,s])=>`<button data-go-view="${v}"><b>${l}</b><span>${s}</span></button>`).join('')}
    <a href="find.html" target="_blank" rel="noopener"><b>หน้าครูหาตาราง ↗</b><span>ลิงก์สำหรับครูทุกคน</span></a></div>`;}

function checkHTML(){const I=schoolIssues(),RC=typeof ruleClashes==='function'?ruleClashes():[],f=V.cf||'all',sh=I.filter(x=>f==='all'||x.sev===f),by={};sh.forEach(x=>(by[x.sev+'|'+x.kind]??=[]).push(x));
  return`<div class="sheet"><div class="sheet-head"><div><h2>สรุปปัญหาทั้งโรงเรียน</h2><div class="meta">ตรวจทุกครั้งที่ตารางเปลี่ยน · แตะรายการเพื่อไปแก้ไข · ก่อนเผยแพร่ควรไม่มีรายการ 🔴</div></div>
      ${RC.length&&canEdit()?`<button class="btn primary sm" data-unclash="1">ย้ายคาบที่ชน ${RC.length} คาบออกไปไว้นอกตาราง</button>`:''}
      <div class="seg2">${[['all','ทั้งหมด '+I.length],...['red','orange','yellow'].map(s=>[s,SEV[s][0]+' '+I.filter(x=>x.sev===s).length])].map(([k,l])=>`<button data-cf="${k}" aria-selected="${k===f}">${l}</button>`).join('')}</div></div>
    ${Object.keys(by).length?Object.entries(by).sort().map(([k,xs])=>{const [s,kd]=k.split('|');return`<details class="cgrp ${s}" ${xs.length<=12?'open':''}><summary>${SEV[s][0]} <b>${esc(kd)}</b> <span class="code">${xs.length}</span></summary><ul>${xs.map(x=>`<li><button ${goAttr(x.go)}>${esc(x.text)}</button></li>`).join('')}</ul></details>`;}).join(''):'<div class="warn good"><span>✓ ไม่พบปัญหา ตารางพร้อมเผยแพร่</span></div>'}</div>`;}

/* --- free rooms / teachers at a day + period --- */
function freeHTML(){const d=V.fd??0,p=V.fp??0,Ls=IDX[d][p];
  const usedR=new Set(Ls.filter(L=>L.type==='subj').map(L=>L.room)),rooms=DB.rooms.map(r=>r.id).filter(r=>!usedR.has(r)).sort(numSort);
  const bld=r=>/^\d/.test(r)?'อาคาร '+r[0]:'สนาม / อาคารกีฬา / อื่น ๆ',rg={};rooms.forEach(r=>(rg[bld(r)]??=[]).push(r));
  const busy=new Set(Ls.flatMap(L=>L.tids));const free=tSorted().filter(t=>!busy.has(t.uid)&&!(tcon(t.uid).off||[]).includes(d*NP+p)&&!appRule('teacher',t.uid,d,p)),tg={};free.forEach(t=>(tg[tDept(t)||'อื่น ๆ']??=[]).push(t));
  return`<div class="sheet"><div class="sheet-head"><div><h2>วัน${DAYS[d]} คาบ ${p+1} <span class="note">${TIMES[p]}</span></h2><div class="meta">ห้องว่าง ${rooms.length} ห้อง · ครูว่าง ${free.length} คน (ไม่นับครูที่แจ้งไม่สะดวกหรือติดกิจกรรมประจำ)</div></div></div>
    <div class="two"><div><h3>ห้องว่าง</h3>${Object.entries(rg).map(([g,rs])=>`<div class="chips"><span class="lvl wide">${esc(g)}</span>${rs.map(r=>{const n=(DB.rooms.find(x=>x.id===r)||{}).note;return`<button class="chip" data-open-r="${esc(r)}" title="${esc(n||'')}">${esc(r)}${n?` <span class="code">${esc(n)}</span>`:''}</button>`;}).join('')}</div>`).join('')||'<p class="note">ไม่มีห้องว่าง</p>'}</div>
      <div><h3>ครูว่าง</h3>${DEPT_ORDER.concat(['อื่น ๆ']).filter(g=>tg[g]).map(g=>`<div class="chips"><span class="lvl wide" style="--dot:${DEPT_DOT[g]||'var(--muted)'}">${esc(g)}</span>${tg[g].map(t=>`<button class="chip" data-open-t="${t.uid}"><span class="code">${esc(t.code)}</span>${esc(tShort(t))}</button>`).join('')}</div>`).join('')||'<p class="note">ไม่มีครูว่าง</p>'}</div></div></div>`;}

/* --- subject page (from global search) --- */
function subjectHTML(){const c=V.subj,Ls=DB.lessons.filter(L=>L.type==='subj'&&L.code===c),by={};Ls.forEach(L=>{const g=(by[L.cls]??={n:0,t:new Set(),rooms:new Set(),slots:[]});g.n++;L.tids.forEach(u=>g.t.add(u));g.rooms.add(L.room);g.slots.push(`${DAYS[L.d].slice(0,2)}${L.p+1}`);});
  return`<div class="sheet"><div class="sheet-head"><div><h2><span class="code">${esc(c)}</span>${esc(subjTitle(c)||'')}</h2><div class="meta">${Ls.length} คาบ/สัปดาห์ · ${Object.keys(by).length} ห้อง · ครูผู้สอน ${[...new Set(Ls.flatMap(L=>L.tids))].map(u=>esc(tShort(TU(u)))).join(', ')||'–'}</div></div></div>
    <div class="tt-wrap" style="border:0"><table class="dt"><thead><tr><th>ชั้น</th><th>ครูผู้สอน</th><th>ห้อง</th><th>วัน/คาบ</th><th class="num">คาบ</th></tr></thead><tbody>
    ${Object.entries(by).sort((a,b)=>sortCls(a[0],b[0])).map(([cl,g])=>`<tr><td><button class="lnk" data-open-c="${esc(cl)}">ม.${esc(cl)}</button></td><td>${[...g.t].map(u=>`<button class="lnk" data-open-t="${u}">${esc(tShort(TU(u)))}</button>`).join(', ')}</td><td>${[...g.rooms].map(r=>`<button class="lnk" data-open-r="${esc(r)}">${esc(r)}</button>`).join(', ')}</td><td>${esc(g.slots.join(' · '))}</td><td class="num">${g.n}</td></tr>`).join('')||'<tr><td colspan="5" class="note">ยังไม่มีคาบของวิชานี้ในตาราง</td></tr>'}</tbody></table></div></div>`;}

{const _rp=renderPicker;renderPicker=function(){const pk=$('#picker');
  if(V.view==='free'){pk.innerHTML='<div class="chips"><span class="lvl">วัน</span>'+DAYS.map((d,i)=>`<button class="chip" data-fr-d="${i}" aria-pressed="${i===(V.fd??0)}">${d}</button>`).join('')+'</div><div class="chips"><span class="lvl">คาบ</span>'+TIMES.map((t,i)=>`<button class="chip" data-fr-p="${i}" aria-pressed="${i===(V.fp??0)}">${i+1} <span class="code">${t}</span></button>`).join('')+'</div>';return;}
  if(['home','check','subject'].includes(V.view)){pk.innerHTML='';return;}return _rp();};}
{const _rv=renderView;renderView=function(){const m=$('#view');if(V.view==='home')m.innerHTML=homeHTML();else if(V.view==='check')m.innerHTML=checkHTML();else if(V.view==='free')m.innerHTML=freeHTML();else if(V.view==='subject')m.innerHTML=subjectHTML();else _rv();};}
document.getElementById('picker').addEventListener('click',e=>{const b=e.target.closest('[data-fr-d],[data-fr-p]');if(!b)return;if(b.dataset.frD)V.fd=+b.dataset.frD;else V.fp=+b.dataset.frP;render();});
document.getElementById('view').addEventListener('click',e=>{const b=e.target.closest('[data-go-view],[data-go-lid],[data-go-t],[data-go-plan],[data-cf]');if(!b)return;const D=b.dataset;
  if(D.cf){V.cf=D.cf;return render();}
  if(D.goView){V.view=D.goView;return render();}
  if(D.goLid){const L=LB(D.goLid);if(!L)return;const t=L.tids[0];if(t){V.view='teacher';V.t=t;render();}openEditor({id:L.id});return;}
  if(D.goT){V.view='teacher';V.t=D.goT;return render();}
  if(D.goPlan){V.view='plan';V.t=D.goPlan;V.tray='teacher';V.place=null;return render();}});

/* --- global search in the top bar --- */
$('.bar').insertAdjacentHTML('afterbegin',`<div class="gsearch"><svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="11" cy="11" r="7"/><path d="m20 20-3.5-3.5"/></svg><input id="gq" type="search" autocomplete="off" placeholder="ค้นหาครู วิชา ชั้น ห้อง หรือรหัสวิชา" aria-label="ค้นหา"><div id="gres" class="gres" hidden></div></div>`);
function gsearch(q){q=q.trim().toLowerCase().replace(/^ม\.?\s*/,'').replace(/^ครู/,'');if(!q)return[];const R=[];
  tSorted().forEach(t=>{if((t.code+' '+t.name+' '+tShort(t)).toLowerCase().includes(q))R.push({k:'t',id:t.uid,l:`${t.code} ${t.name}`,s:[posOf(t),tDept(t)].filter(Boolean).join(' · ')});});
  DB.classes.map(c=>c.id).sort(sortCls).forEach(c=>{if(c.toLowerCase().includes(q))R.push({k:'c',id:c,l:'ม.'+c,s:'ห้องประจำ '+((DB.classes.find(x=>x.id===c)||{}).room||'–')});});
  DB.rooms.forEach(r=>{if((r.id+' '+(r.note||'')).toLowerCase().includes(q))R.push({k:'r',id:r.id,l:'ห้อง '+r.id,s:r.note||''});});
  const codes=new Set(DB.lessons.filter(L=>L.type==='subj').map(L=>L.code));[...codes].sort(numSort).forEach(c=>{const n=subjTitle(c)||'';if((c+' '+n).toLowerCase().includes(q))R.push({k:'s',id:c,l:c,s:n});});
  return R.slice(0,30);}
const GK={t:'ครู',c:'ชั้นเรียน',r:'ห้อง',s:'รายวิชา'};
function gRender(){const q=$('#gq').value,R=gsearch(q),box=$('#gres');if(!q.trim()){box.hidden=true;return;}
  box.innerHTML=R.length?R.map((r,i)=>`<button data-gk="${r.k}" data-gid="${esc(r.id)}" class="${i===0?'on':''}"><em>${GK[r.k]}</em><b>${esc(r.l)}</b><span>${esc(r.s)}</span></button>`).join(''):'<div class="note" style="padding:10px">ไม่พบ</div>';box.hidden=false;}
function gOpen(k,id){if(k==='t'){V.view='teacher';V.t=id;}else if(k==='c'){V.view='class';V.c=id;}else if(k==='r'){V.view='room';V.r=id;}else{V.view='subject';V.subj=id;}$('#gq').value='';$('#gres').hidden=true;render();}
$('#gq').addEventListener('input',gRender);$('#gq').addEventListener('focus',gRender);
$('#gq').addEventListener('keydown',e=>{const box=$('#gres'),bs=[...box.querySelectorAll('button')];let i=bs.findIndex(b=>b.classList.contains('on'));
  if(e.key==='ArrowDown'||e.key==='ArrowUp'){e.preventDefault();if(!bs.length)return;bs[i]&&bs[i].classList.remove('on');i=(i+(e.key==='ArrowDown'?1:-1)+bs.length)%bs.length;bs[i].classList.add('on');bs[i].scrollIntoView({block:'nearest'});}
  if(e.key==='Enter'){const b=bs[i>=0?i:0];if(b)gOpen(b.dataset.gk,b.dataset.gid);}if(e.key==='Escape'){box.hidden=true;e.target.blur();}});
$('#gres').addEventListener('mousedown',e=>{const b=e.target.closest('button');if(b){e.preventDefault();gOpen(b.dataset.gk,b.dataset.gid);}});
$('#gq').addEventListener('blur',()=>setTimeout(()=>{$('#gres').hidden=true;},150));
document.addEventListener('keydown',e=>{if(e.key==='/'&&!/INPUT|TEXTAREA|SELECT/.test(document.activeElement.tagName)){e.preventDefault();$('#gq').focus();}});
