/* ---------- คำสั่งการจัดการเรียนการสอน จากตารางสอนที่จัดแล้ว ----------
   ใช้หน้าเดียวกับคำสั่งจากแบบสำรวจ (แบบสำรวจ → คำสั่งการสอน) เลือกที่มาได้ · PDF ตามต้นฉบับ 2/2569 และระเบียบงานสารบรรณ (TH Sarabun PSK เลขไทย) */
const ordSrc=()=>V.ordSrc||(SVT===svTermId()&&DB.lessons.length?'tt':'sv');
const ORD_ACT=[[/ชุมนุม/,'กิจกรรมชุมนุม',0],[/ลูกเสือ/,'กิจกรรมลูกเสือ-เนตรนารี',0],[/สาธารณ/,'กิจกรรมเพื่อสังคมและสาธารณะฯ',1],[/บำเพ็ญ/,'กิจกรรมบำเพ็ญประโยชน์/ประชุมระดับ',0],[/ค้นคว้า|Ind/,'กิจกรรมค้นคว้าอิสระ',1],[/ซ่อมเสริม/,'กิจกรรมซ่อมเสริม',1],[/ONET/,'กิจกรรมติว ONET',1],[/หัวหน้าระดับ/,'กิจกรรมประชุมหัวหน้าระดับ',0],[/บริหาร/,'ประชุมฝ่ายบริหาร',0],[/วิชาการ/,'กิจกรรมส่งเสริมวิชาการ',0]];
function ordItems(t){const Ls=DB.lessons.filter(L=>L.tids.includes(t.uid)),by={},acts={},nat=/^ENG/i.test(t.name);let nS=0,nA=0;
  const nm=c=>(subjTitle(c)||c).replace(/ · .*$/,'').replace(/^แนะแนว.*/,'แนะแนว').replace(/\s+/g,' ').trim();
  const addA=(a,c)=>{const m=ORD_ACT.find(x=>x[0].test(a)),k=m?m[1]:a.replace(/\s*\(.*?\)/,'').trim(),q=acts[k]??={n:0,c:new Set(),i:m?ORD_ACT.indexOf(m):99};q.n++;nA++;if(c&&(!m||m[2]))q.c.add(c);};
  Ls.forEach(L=>{if(L.type==='act')return addA(L.act,(L.act.match(/ม\.\s*(\d(?:\/\d+)?)/)||[])[1]);if(L.code==='Ind.Study')return addA('Ind',baseCls(L.cls)||L.cls);
    const c=baseCls(L.cls)||L.cls,k=nat?c[0]:L.code,q=by[k]??={name:nat?'ภาษาอังกฤษ':nm(L.code),n:0,c:new Set()};q.n++;nS++;q.c.add(nat?c[0]:c);});
  /* ช่องประจำ (ประชุม ฯลฯ) ที่ยังไม่ได้ลงเป็นคาบ */
  for(let d=0;d<5;d++)for(let p=0;p<NP;p++){if(Ls.some(L=>L.d===d&&L.p===p))continue;const r=appRule('teacher',t.uid,d,p);if(r)addA(r,'');}
  const lvl=s=>[...s].sort().map(x=>/\//.test(x)?null:'ม.'+x).filter(Boolean).join(', '),cls=s=>{const a=[...s].filter(x=>/\//.test(x)).sort(sortCls);return[a.length?fmtCls(a).replace(/(\d)\/(\d+)-\1\/(\d+)/g,'$1/$2-$3'):'',lvl(s)].filter(Boolean).join(', ');};
  const it=[...Object.values(by).sort((a,b)=>b.n-a.n),...Object.entries(acts).sort((a,b)=>a[1].i-b[1].i).map(([k,q])=>({name:k,...q}))].map(q=>[[q.name,cls(q.c)].filter(Boolean).join(' '),q.n]);
  return{_items:it,_subj:nS,_total:nS+nA,dept:tDept(t),name:t.name};}
{const _o=svOrderData;svOrderData=function(){const O=_o();if(ordSrc()!=='tt')return{...O,pairs:d=>[...(d.subj||[]).filter(s=>s.code||s.name).map(s=>[`${s.name||s.code} ${fmtCls(parseCls(s.cls))}`,svSubjTotal(s)]),...(d.act||[]).filter(a=>a.name).map(a=>[`${a.name}${a.cls?' '+a.cls:''}`,+a.n||0])]};
  const ts=tSorted().map(t=>({t:{code:t.code,name:t.name,dept:tDept(t)},d:ordItems(t)})).filter(x=>x.d._total);
  return{...O,secs:ORDER_SECTIONS.map(([title,ds])=>({title,list:ts.filter(x=>ds.includes(x.t.dept))})).filter(s=>s.list.length),itemLines:d=>d._items.map(([a,n])=>`${a} ${n} คาบ`),pairs:d=>d._items};};}
function ordWarn(){if(ordSrc()!=='tt')return'';const p=pend().reduce((a,P)=>a+P.n,0),R=DB.teachers.reduce((a,t)=>a+reqItems('teacher',t.uid).filter(x=>x.n>0).reduce((b,x)=>b+x.n,0),0),w=[];
  if(C.list.length)w.push(`มีคาบชน ${C.list.length} จุด`);if(p+R)w.push(`ยังมีคาบในถาดที่ไม่ได้ลงตาราง ${p+R} คาบ จะไม่อยู่ในคำสั่ง`);return w.length?`<div class="warn bad"><span><b>ตารางยังไม่สมบูรณ์</b></span>${w.map(x=>`<span>${esc(x)}</span>`).join('')}</div>`:'';}
function ordOptHTML(){const s=ordSrc(),seg=(k,o,v)=>`<div class="seg2">${o.map(([x,l])=>`<button type="button" data-ord="${k}" data-v="${x}" aria-selected="${x===v}">${l}</button>`).join('')}</div>`;
  return`<div class="row ordopt"><label>ข้อมูลจาก</label>${seg('src',[['tt','ตารางสอนที่จัดแล้ว'],['sv','แบบสำรวจ']],s)}<label>ลายมือชื่อผู้มีอำนาจลงนาม</label>${seg('sig',[['1','แสดง'],['','ไม่แสดง (ลงนามจริง)']],canEdit()&&V.ordSig||'')}</div>${ordWarn()}`;}
function ordSet(src){V.ordSrc=src;if(src==='tt'&&SVT!==svTermId()){SVT=svTermId();SV_LS='wr-survey-'+SVT;SV.rows={};SV.loaded=false;SV.key='';}render();}
function ordOpen(){V.view='survey';V.svtab='order';SV.open='';SV.edit=null;ordSet('tt');scrollTo(0,0);}
document.addEventListener('click',e=>{const b=e.target.closest('[data-ord]');if(!b)return;if(b.dataset.ord==='src')return ordSet(b.dataset.v);if(b.dataset.v&&!canEdit()){toast('เข้าสู่ระบบด้วยบัญชีที่มีสิทธิ์แก้ไขก่อน จึงแสดงลายมือชื่อในคำสั่งได้');return;}V.ordSig=b.dataset.v;render();});
async function ordPDF(){const O=svOrderData();if(!O.secs.length){toast('ยังไม่มีข้อมูลสำหรับทำคำสั่ง');return;}toast('กำลังสร้างคำสั่ง…');const sig=!!V.ordSig&&canEdit();
  try{const r=await PDFX.order({no:O.no,year:SVT.split('-')[0],term:termLabel(SVT),committee:O.committee,eff:O.eff,signed:O.signed,director:O.director,secs:O.secs.map(s=>({title:s.title,list:s.list.map(({t,d})=>({name:O.dispName(t),items:O.pairs(d),total:svTotals(d).total}))}))},{sig});
    PDFX.done(r.blob,`คำสั่งการจัดการเรียนการสอน_${termShort(SVT).replace('/','-')}${sig?'':'_รอลงนาม'}.pdf`);}
  catch(e){console.error(e);toast(e.message||'สร้าง PDF ไม่สำเร็จ');}}
