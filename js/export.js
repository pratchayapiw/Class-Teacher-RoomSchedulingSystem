/* ---------- print & download ---------- */
document.body.insertAdjacentHTML('beforeend',`<div id="printArea" aria-hidden="true"></div>
<dialog id="dlgExp" class="wide"><div class="dlg">
  <div class="dlg-head"><div><h3>พิมพ์ / ดาวน์โหลด</h3><div class="sub">ตารางเดี่ยว ทั้งกลุ่มสาระ หรือทั้งเล่ม</div></div><button type="button" class="x" data-exp="close" aria-label="ปิด">×</button></div>
  <div class="field"><span class="lbl">รายงาน</span><div class="opts" id="expKind"></div></div>
  <div class="field" id="expModeF"><span class="lbl">พิมพ์</span><div class="opts" id="expMode"></div></div>
  <div class="field" id="expGrpF"><select class="sel" id="expGrp" aria-label="เลือกกลุ่ม"></select></div>
  <div class="field" id="expQF"><input id="expQ" type="search" autocomplete="off" placeholder="พิมพ์ชื่อหรือรหัส"><div class="tpick" id="expPick"></div></div>
  <div class="field" id="expSizeF"><span class="lbl">ขนาดกระดาษ</span><div class="opts" id="expFmt"><button type="button" class="opt" data-exf="a5"><b>A5 แนวนอน</b><small>ครึ่ง A4 · 1 ตาราง/หน้า</small></button><button type="button" class="opt" data-exf="a4x2"><b>A4 แนวตั้ง</b><small>2 ตาราง/หน้า ตัดครึ่งได้</small></button><button type="button" class="opt" data-exf="a4sum"><b>A4 แนวนอน</b><small>มีสรุปท้ายตาราง</small></button></div></div>
  <div class="field" id="expSigF"><span class="lbl">ลายมือชื่อผู้มีอำนาจลงนาม</span><div class="opts" id="expSigO"><button type="button" class="opt" data-exg="1">แสดง</button><button type="button" class="opt" data-exg="">ไม่แสดง (ลงนามจริง)</button></div></div>
  <div class="row" id="expColRow"><label class="check" id="expBookL"><input type="checkbox" id="expBook"> ทำเป็นเล่ม มีปกและสารบัญ</label><label class="check"><input type="checkbox" id="expNum"> ใส่หมายเลขหน้า</label><label class="check" id="expStartL">เริ่มหน้า <input type="number" id="expStart" min="1" max="999" value="1"></label><label class="check"><input type="checkbox" id="expCol"> พิมพ์สีแยกกลุ่มสาระ</label></div>
  <div class="note" id="expNote"></div>
  <div class="dlg-actions"><button type="button" class="btn" data-exp="json">สำรองข้อมูล (.json)</button><span class="spacer"></span><button type="button" class="btn" data-exp="xlsx">ดาวน์โหลด Excel</button><button type="button" class="btn" data-exp="order">คำสั่งการสอน ›</button><button type="button" class="btn primary" data-exp="print">สร้าง PDF</button></div>
</div></dialog>`);
$('.bar-actions').insertAdjacentHTML('afterbegin','<button class="btn sm" id="btnExp" type="button"><span class="ico">⎙</span>พิมพ์ / ดาวน์โหลด</button>');

let EX={scope:'sel',kind:'teacher',mode:'one',one:'',grp:'',q:'',book:true,num:true,pick:new Set(),fmt:(()=>{try{const f=localStorage.getItem('wr-printsize');return['a5','a4x2','a4sum'].includes(f)?f:'a5';}catch(e){return'a5';}})(),sig:(()=>{try{return localStorage.getItem('wr-printsig')!=='0';}catch(e){return true;}})()};
const GRIDV=['teacher','class','room'];
function curItem(){if(V.view==='teacher')return{ctx:'teacher',key:V.t};if(V.view==='class')return{ctx:'class',key:V.c};if(V.view==='room')return{ctx:'room',key:V.r};return null;}
function itemTitle(it){if(it.ctx==='teacher'){const t=TU(it.key);return`ตารางสอน ${t.code} ${t.name}`;}
  if(it.ctx==='class'){const c=DB.classes.find(x=>x.id===it.key);const ad=advisorsOf(it.key);return`ตารางเรียน ชั้นมัธยมศึกษาปีที่ ${it.key}${c&&c.room?` · ห้องประจำ ${c.room}`:''}${ad.length?` · ครูที่ปรึกษา ${ad.join(', ')}`:''}`;}
  const r=DB.rooms.find(x=>x.id===it.key);return`ตารางการใช้ห้อง ${it.key}${r&&r.note?` · ${r.note}`:''}`;}
function itemFilter(it){return it.ctx==='teacher'?L=>L.tids.includes(it.key):it.ctx==='class'?L=>inClass(L,it.key):L=>L.type==='subj'&&L.room===it.key;}
function cellLines(it,L){const who=L.tids.filter(u=>u!==it.key).map(u=>tShort(TU(u))).join(' + ');
  if(L.type==='act')return[L.act];
  if(it.ctx==='teacher')return[codeLabel(L.code),'ม.'+L.cls,'ห้อง '+L.room,...(who?['ร่วม '+who]:[])];
  if(it.ctx==='class')return[codeLabel(L.code),L.tids.map(u=>tShort(TU(u))).join(' + '),'ห้อง '+L.room];
  return[codeLabel(L.code),'ม.'+L.cls,L.tids.map(u=>tShort(TU(u))).join(' + ')];}
function tByDept(){const o=d=>{const i=DEPT_ORDER.indexOf(d);return i<0?99:i;};return tSorted().slice().sort((a,b)=>o(tDept(a))-o(tDept(b)));}
const EXK={teacher:'teachers',class:'classes',room:'rooms'};
function expGroups(){const M=offModel(),G=[];itemsFor(EXK[EX.kind]).forEach(it=>{const f=PDFX.info(M,it);let g=G.find(x=>x.g===f.g);if(!g)G.push(g={g:f.g,l:f.gl,its:[]});g.its.push(it);});return G;}
const expName=it=>it.ctx==='teacher'?TU(it.key).code+' '+TU(it.key).name:it.ctx==='class'?'ม.'+it.key:'ห้อง '+it.key;
function itemsFor(scope){
  if(scope==='sel'){if(!EXK[EX.kind])return[];const all=itemsFor(EXK[EX.kind]);return EX.mode==='all'?all:EX.mode==='one'?all.filter(i=>i.key===EX.one):EX.mode==='pick'?all.filter(i=>EX.pick.has(i.key)):(expGroups().find(g=>g.g===EX.grp)||{its:[]}).its;}
  if(scope==='cur'){const c=curItem();return c&&c.key?[c]:[];}
  if(scope==='teachers')return tByDept().map(t=>({ctx:'teacher',key:t.uid}));
  if(scope==='classes')return DB.classes.map(c=>c.id).sort(sortCls).map(k=>({ctx:'class',key:k}));
  if(scope==='rooms')return DB.rooms.map(r=>r.id).sort(numSort).map(k=>({ctx:'room',key:k}));
  if(scope==='pickT')return tByDept().filter(t=>EX.pick.has(t.uid)).map(t=>({ctx:'teacher',key:t.uid}));
  if(scope==='pickC')return DB.classes.map(c=>c.id).sort(sortCls).filter(k=>EX.pick.has(k)).map(k=>({ctx:'class',key:k}));
  return[];}

/* --- print --- */
function pageHead(title,group){const S=settings();return`<header class="ph"><div class="ph-l"><b>${esc(S.school)}</b><span>${esc(group||S.group)}</span></div><div class="ph-t">${esc(title)}</div><div class="ph-r">${esc(S.term)}</div></header>`;}
function signBlock(roles){return`<div class="psig">${roles.map(([role,name])=>`<div><div class="ln">ลงชื่อ ....................................................</div><div>( ${esc(name||'....................................................')} )</div><div class="rl">${esc(role)}</div></div>`).join('')}</div>`;}
function pageHTML(it,opt){const S=settings(),f=itemFilter(it);
  let g=`<table class="pg"><thead><tr><th class="c0">วัน</th><th class="ch">โฮมรูม<small>08.20–08.50</small></th>${TIMES.map((t,i)=>`<th>คาบ ${i+1}<small>${t}</small></th>`).join('')}<th class="ch">คาบ 9<small>15.30–16.20</small></th></tr></thead><tbody>`;
  for(let d=0;d<5;d++){g+=`<tr><th class="c0">${DAYS[d]}</th><td class="ch mut">โฮมรูม</td>`;
    for(let p=0;p<NP;p++){const Ls=DB.lessons.filter(L=>f(L)&&L.d===d&&L.p===p);
      g+=`<td>${Ls.map(L=>`<div class="pe ${kind(L)}">${cellLines(it,L).map((x,i)=>i?`<span>${esc(x)}</span>`:`<b>${esc(x)}</b>`).join('')}</div>`).join('')}</td>`;}
    g+='<td class="ch mut">PLC</td></tr>';}
  g+='</tbody></table>';
  let sum='';
  if(opt.sum){const {s,tiles}=sumData(it.ctx,it.key),rows=Object.values(s.bySubj).sort((a,b)=>numSort(a.code,b.code)||sortCls(a.cls,b.cls));
    sum=`<div class="psum"><table class="pt1"><tr>${tiles.map(t=>`<th>${esc(t[0])}</th>`).join('')}</tr><tr>${tiles.map(t=>`<td>${t[1]}</td>`).join('')}</tr></table>
      ${rows.length?`<table class="pt2"><tr><th>รหัสวิชา</th><th>รายวิชา</th><th>${it.ctx==='class'?'ครูผู้สอน':'ชั้น'}</th><th>${it.ctx==='room'?'ครูผู้สอน':'ห้อง'}</th><th>คาบ</th></tr>${rows.map(r=>`<tr><td>${esc(codeLabel(r.code))}</td><td>${esc(subjTitle(r.code))}</td><td>${esc(it.ctx==='class'?[...r.tids].map(u=>tShort(TU(u))).join(' + '):r.cls)}</td><td>${esc(it.ctx==='room'?[...r.tids].map(u=>tShort(TU(u))).join(' + '):[...r.rooms].join(', '))}</td><td>${r.n}</td></tr>`).join('')}</table>`:''}</div>`;}
  const roles=[];if(it.ctx==='teacher')roles.push(['ครูผู้สอน',TU(it.key).name]);
  roles.push(['หัวหน้ากลุ่มสาระฯ',S.head],['รองผู้อำนวยการกลุ่มบริหารวิชาการ',S.deputy],['ผู้อำนวยการ'+S.school,S.director]);
  const tg=it.ctx==='teacher'&&tDept(TU(it.key))?'กลุ่มสาระการเรียนรู้'+tDept(TU(it.key)).replace(/ฯ$/,''):'';
  return pageHead(itemTitle(it),tg)+g+sum+(opt.sig?signBlock(roles):'');}

/* --- official layout (js/official.js): A4 portrait, 2 per page, same department --- */
function offTerm(){const [y,t]=String(typeof TERM_SEL!=='undefined'?TERM_SEL:'').replace(/^sim-/,'').split('-');return y&&t?`ภาคเรียนที่ ${t}/${y}`:settings().term;}
function offModel(){const S=settings();
  return{teachers:DB.teachers,lessons:DB.lessons,classes:DB.classes,rooms:DB.rooms,school:S.school,term:offTerm(),lunch:S.lunch||{lower:3,upper:4},NP,TIMES,
    subjName:c=>(subjTitle(c)||(/^ก\d/.test(c)?'แนะแนว':'')).replace(/\s*\(ใหม่[^)]*\)/,''),kind,sig:true,share:SHARE,rules:S.rules||[],advLv:t=>new Set(advisedBy(t.code).map(OFF.lvOf))};}
/* standing rule (กิจกรรมประจำ) that applies to a class / teacher at (d,p) */
var RULEMEMO={},RULEM=null;
function appRule(ctx,key,d,p){const k=ctx+'|'+key+'|'+d+'|'+p;if(k in RULEMEMO)return RULEMEMO[k];if(!RULEM)RULEM=offModel();return RULEMEMO[k]=OFF.ruleAt(RULEM,{ctx,key},d,p);}
function offPages(its,opt){return OFF.pages(offModel(),its,opt);}
function summaryPages(){const keep=V.sumtab,out=[];
  ['teachers','classes','rooms'].forEach(k=>{V.sumtab=k;const T=sumTable(),tot=T.head.map((_,i)=>T.sum.includes(i)?T.rows.reduce((a,r)=>a+((r.skip||[]).includes(i)?0:(+r.cells[i]||0)),0):'');tot[0]='รวม';
    out.push(pageHead(T.title)+`<table class="pt2 wide"><tr>${T.head.map(h=>`<th>${esc(h)}</th>`).join('')}</tr>${T.rows.map(r=>`<tr>${r.cells.map(c=>`<td>${esc(c)}</td>`).join('')}</tr>`).join('')}<tr class="tot">${tot.map(c=>`<td>${esc(c)}</td>`).join('')}</tr></table>`);});
  V.sumtab=keep;return out;}
const PDFLBL={a5:'A5',a4x2:'A4_2ตาราง',a4sum:'A4_มีสรุป'};
async function tablePDF(its,opt){toast(`กำลังสร้าง PDF ${its.length} ตาราง…`);
  try{const b=await PDFX.tables(offModel(),its,opt,(i,n)=>toast(`กำลังสร้าง PDF ${i}/${n}…`));const k=(opt.book?'เล่ม':'')+{teacher:'ตารางสอน',class:'ตารางเรียน',room:'ตารางการใช้ห้อง'}[its[0].ctx],one=its.length===1?'_'+(its[0].ctx==='teacher'?TU(its[0].key).code:its[0].key.replace('/','-')):EX.mode==='grp'?'_'+PDFX.info(offModel(),its[0]).gl.replace('กลุ่มสาระการเรียนรู้','').replace('ชั้นมัธยมศึกษาปีที่ ','ม.').replace(/\s+/g,'_').replace('–','-'):'';
    PDFX.done(b,`${k}${one}_${String(TERM_SEL).replace(/^sim-/,'').split('-').reverse().join('-')}_${PDFLBL[opt.size]}${opt.sig?'':'_รอลงนาม'}.pdf`);}
  catch(e){console.error(e);toast(e.message||'สร้าง PDF ไม่สำเร็จ ตรวจสอบอินเทอร์เน็ตแล้วลองใหม่');}}
function doPrint(pages,cls){if(IS_ARTIFACT){toast('การพิมพ์ใช้ได้ในเวอร์ชันเว็บไซต์ (GitHub Pages)');return;}
  $('#printArea').innerHTML=pages.map(p=>`<section class="${cls==='off'?'offpage':'pp'}">${p}</section>`).join('');
  const ims=[...$('#printArea').querySelectorAll('img')];
  Promise.all([document.fonts?Promise.all([document.fonts.load('16px THSarabunDoc'),document.fonts.load('bold 16px THSarabunDoc')]).catch(()=>1):1,...ims.map(im=>im.complete?1:new Promise(r=>{im.onload=im.onerror=r;}))]).then(()=>setTimeout(()=>{if(cls==='off')OFF.fit($('#printArea'));window.print();},60));}
window.addEventListener('afterprint',()=>{$('#printArea').innerHTML='';});

/* --- excel --- */
function loadXLSX(){return window.XLSX?Promise.resolve():new Promise((ok,no)=>{const s=document.createElement('script');s.src='https://cdnjs.cloudflare.com/ajax/libs/xlsx/0.18.5/xlsx.full.min.js';s.onload=ok;s.onerror=()=>no(new Error('load'));document.head.appendChild(s);});}
function sheetRows(it,opt){const S=settings(),f=itemFilter(it);
  const rows=[[`${S.school} · ${S.group}`],[`${itemTitle(it)} · ${S.term}`],[],['วัน','โฮมรูม 08.20–08.50',...TIMES.map((t,i)=>`คาบ ${i+1} (${t})`),'คาบ 9 (15.30–16.20)']];
  for(let d=0;d<5;d++)rows.push([DAYS[d],'โฮมรูม',...TIMES.map((_,p)=>DB.lessons.filter(L=>f(L)&&L.d===d&&L.p===p).map(L=>cellLines(it,L).join(' · ')).join(' | ')),'PLC']);
  if(opt.sum){const {s,tiles}=sumData(it.ctx,it.key);rows.push([],['สรุป'],tiles.map(t=>t[0]),tiles.map(t=>t[1]),[],['รหัสวิชา','รายวิชา','ชั้น','ครูผู้สอน','ห้อง','คาบ/สัปดาห์']);
    Object.values(s.bySubj).sort((a,b)=>numSort(a.code,b.code)||sortCls(a.cls,b.cls)).forEach(g=>rows.push([codeLabel(g.code),subjTitle(g.code),g.cls,[...g.tids].map(u=>tShort(TU(u))).join(' + '),[...g.rooms].join(', '),g.n]));
    Object.entries(s.byAct).forEach(([a,g])=>rows.push([a,g.k==='is'?'ค้นคว้าอิสระ':'กิจกรรม','','','',g.n]));}
  return rows;}
function addSheet(wb,rows,name,used,grid){const ws=XLSX.utils.aoa_to_sheet(rows);
  if(grid){ws['!cols']=[{wch:10},{wch:12},...TIMES.map(()=>({wch:24})),{wch:12}];ws['!merges']=[{s:{r:0,c:0},e:{r:0,c:10}},{s:{r:1,c:0},e:{r:1,c:10}}];}
  else ws['!cols']=rows[1]?rows[1].map((_,i)=>({wch:i===1?30:14})):[];
  let n=String(name).replace(/[\\\/\?\*\[\]:]/g,'-').slice(0,31)||'Sheet',b=n,k=2;while(used.has(n)){n=(b.slice(0,28)+'-'+k++);}used.add(n);
  XLSX.utils.book_append_sheet(wb,ws,n);}
function sheetName(it){if(it.ctx==='teacher'){const t=TU(it.key);return`${t.code} ${tShort(t)}`;}return(it.ctx==='class'?'ม.':'ห้อง ')+it.key;}
async function doXLSX(scope,opt){
  if(IS_ARTIFACT){toast('การดาวน์โหลดใช้ได้ในเวอร์ชันเว็บไซต์ (GitHub Pages) · ใช้ปุ่มคัดลอกไปวางใน Excel แทนได้');return;}
  try{await loadXLSX();}catch(e){toast('โหลดเครื่องมือ Excel ไม่สำเร็จ ตรวจสอบอินเทอร์เน็ต');return;}
  const wb=XLSX.utils.book_new(),used=new Set();
  if(scope==='summary'||(scope==='cur'&&V.view==='load')){const keep=V.sumtab;
    [['teachers','สรุปรายคน'],['classes','สรุปรายชั้น'],['rooms','สรุปรายห้อง']].forEach(([k,nm])=>{V.sumtab=k;const T=sumTable();addSheet(wb,[[T.title+' · '+settings().term],T.head,...T.rows.map(r=>r.cells)],nm,used,false);});V.sumtab=keep;}
  else{const its=itemsFor(scope);if(!its.length){toast('ยังไม่ได้เลือกตาราง');return;}its.forEach(it=>addSheet(wb,sheetRows(it,opt),sheetName(it),used,true));}
  const lbl={cur:'',teachers:'ครูทุกคน',classes:'ทุกชั้น',rooms:'ทุกห้อง',summary:'สรุปข้อมูล',sel:{teacher:'สอน',class:'เรียน',room:'การใช้ห้อง'}[EX.kind]}[scope];
  const S1=scope==='sel'?itemsFor('sel'):[],one=S1.length===1&&S1[0];
  const buf=XLSX.write(wb,{bookType:'xlsx',type:'array'});
  downloadBlob(`ตาราง-${one?sheetName(one).replace(/[\\\/]/g,'-'):lbl||'ข้อมูล'}-${stamp()}.xlsx`,new Blob([buf],{type:'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'}));toast('ดาวน์โหลดไฟล์ Excel แล้ว');}
function downloadJSON(){if(IS_ARTIFACT){toast('การดาวน์โหลดใช้ได้ในเวอร์ชันเว็บไซต์ · ใช้ "คัดลอกข้อมูลทั้งหมด" แทนได้');return;}
  downloadBlob(`timetable-backup-${stamp()}.json`,new Blob([JSON.stringify(DB)],{type:'application/json'}));toast('ดาวน์โหลดไฟล์สำรองแล้ว');}

/* --- dialog --- */
const GENV=()=>!['teacher','class','room','plan','load'].includes(V.view);
function renderExp(){const kinds=[['teacher','ตารางสอน'],['class','ตารางเรียน'],['room','ตารางการใช้ห้อง'],['summary','สรุปภาระงาน'],...(GENV()?[['page','หน้าจอนี้']]:[])],grid=!!EXK[EX.kind];
  if(!kinds.some(k=>k[0]===EX.kind))EX.kind='teacher';
  const btn=(a,k,l,on)=>`<button type="button" class="opt" data-${a}="${k}" aria-pressed="${on}">${esc(l)}</button>`;
  $('#expKind').innerHTML=kinds.map(([k,l])=>btn('exi',k,l,k===EX.kind)).join('');
  const w={teacher:['ครูคนเดียว','ทั้งกลุ่มสาระ','ครูทุกคน','เลือกหลายคน'],class:['ห้องเดียว','ทั้งระดับชั้น','ทุกชั้น','เลือกหลายห้อง'],room:['ห้องเดียว','กลุ่มห้อง','ทุกห้อง','เลือกหลายห้อง']}[EX.kind]||[];
  $('#expMode').innerHTML=['one','grp','all','pick'].map((m,i)=>btn('exm',m,w[i]||'',m===EX.mode)).join('');
  $('#expModeF').hidden=$('#expSizeF').hidden=$('#expSigF').hidden=$('#expColRow').hidden=!grid;
  $('#expGrpF').hidden=!(grid&&EX.mode==='grp');$('#expQF').hidden=!(grid&&(EX.mode==='one'||EX.mode==='pick'));
  if(!$('#expGrpF').hidden){const G=expGroups();if(!G.some(g=>g.g===EX.grp))EX.grp=G[0]?G[0].g:'';$('#expGrp').innerHTML=G.map(g=>`<option value="${esc(g.g)}" ${g.g===EX.grp?'selected':''}>${esc(g.l)} (${g.its.length})</option>`).join('');}
  if(!$('#expQF').hidden)renderExpPick();
  document.querySelectorAll('#expSigO [data-exg]').forEach(b=>b.setAttribute('aria-pressed',!!b.dataset.exg===EX.sig));
  document.querySelectorAll('#expFmt [data-exf]').forEach(b=>b.setAttribute('aria-pressed',b.dataset.exf===EX.fmt));
  $('#expBookL').hidden=EX.mode==='one';$('#expBook').checked=EX.book;$('#expNum').checked=EX.num;$('#expStartL').hidden=!EX.num;
  $('#dlgExp [data-exp="print"]').textContent=grid?'สร้าง PDF':'พิมพ์';$('#dlgExp [data-exp="xlsx"]').disabled=EX.kind==='page';expNote();}
function expNote(){const its=itemsFor('sel');$('#expNote').textContent=EXK[EX.kind]?(its.length?`${its.length} ตาราง · ${PDFX.plan(offModel(),its,EX.fmt).length} หน้า${EX.book&&EX.mode!=='one'?' + ปกและสารบัญ':''}`:'ยังไม่ได้เลือกตาราง'):'';}
function renderExpPick(){const q=EX.q.trim().toLowerCase().replace(/^ม\.?\s*/,''),all=itemsFor(EXK[EX.kind]),one=EX.mode==='one',sel=i=>one?i.key===EX.one:EX.pick.has(i.key);
  const hit=q?all.filter(i=>expName(i).toLowerCase().includes(q)):all,show=q||!one?hit.slice(0,one?8:200):all.filter(sel);
  $('#expPick').innerHTML=(show.map(i=>`<button type="button" data-exk="${esc(i.key)}" aria-pressed="${sel(i)}">${esc(expName(i))}</button>`).join(''))||(q?'<span class="note">ไม่พบ</span>':'');}
$('#btnExp').onclick=()=>{const v=typeof PANE!=='undefined'&&V.view==='plan'&&PANE||V.view;EX.pick.clear();EX.q=$('#expQ').value='';EX.kind=EXK[v]?v:v==='load'?'summary':GENV()?'page':'teacher';EX.mode='one';EX.one={teacher:V.t,class:V.c,room:V.r}[EX.kind]||'';renderExp();$('#dlgExp').showModal();};
$('#expQ').addEventListener('input',e=>{EX.q=e.target.value;renderExpPick();});
$('#dlgExp').addEventListener('change',e=>{const i=e.target.id;if(i==='expGrp')EX.grp=e.target.value;else if(i==='expBook')EX.book=e.target.checked;else if(i==='expNum')EX.num=e.target.checked;else return;renderExp();});
$('#dlgExp').addEventListener('click',e=>{const b=e.target.closest('button');if(!b)return;const D=b.dataset;
  if(D.exi){EX.kind=D.exi;EX.pick.clear();EX.q=$('#expQ').value='';EX.one={teacher:V.t,class:V.c,room:V.r}[EX.kind]||'';return renderExp();}
  if(D.exm){EX.mode=D.exm;EX.q=$('#expQ').value='';return renderExp();}
  if(D.exf){EX.fmt=D.exf;try{localStorage.setItem('wr-printsize',D.exf);}catch(e){}return renderExp();}
  if(D.exg!==undefined){EX.sig=!!D.exg;try{localStorage.setItem('wr-printsig',EX.sig?'1':'0');}catch(e){}return renderExp();}
  if(D.exp==='order'){$('#dlgExp').close();return ordOpen();}
  if(D.exk){if(EX.mode==='one'){EX.one=D.exk;EX.q=$('#expQ').value='';}else EX.pick.has(D.exk)?EX.pick.delete(D.exk):EX.pick.add(D.exk);renderExpPick();return expNote();}
  const opt={sum:true,sig:EX.sig,col:$('#expCol').checked,size:EX.fmt,book:EX.book&&EX.mode!=='one',num:EX.num,start:EX.num?+$('#expStart').value||1:1};
  if(D.exp==='close')return $('#dlgExp').close();
  if(D.exp==='json')return downloadJSON();
  if(D.exp==='xlsx')return doXLSX(EX.kind==='summary'?'summary':'sel',opt);
  if(D.exp==='print'){
    if(EXK[EX.kind]){const its=itemsFor('sel');if(!its.length){toast('ยังไม่ได้เลือกตาราง');return;}$('#dlgExp').close();return tablePDF(its,opt);}
    const pages=EX.kind==='summary'?summaryPages():[pageHead(TITLES[V.view])+`<div class="pgen">${$('#view').innerHTML}</div>`];
    $('#dlgExp').close();doPrint(pages);}
});

/* --- settings (data tab) --- */
function settingsHTML(){const S=settings(),f=(k,l,ph)=>`<div class="field"><label for="st_${k}">${l}</label><input id="st_${k}" data-set="${k}" value="${esc(S[k])}" placeholder="${esc(ph||'')}"></div>`;
  return`<div class="sheet"><div class="sheet-head"><div><h2>ข้อมูลระบบและเอกสาร</h2><div class="meta">ชื่อเว็บ โรงเรียน ฝ่าย และงาน แสดงที่หัวเว็บของทุกคน · ใช้เป็นหัวกระดาษและช่องลงนามเมื่อพิมพ์</div></div></div>
    <div class="form-grid">${f('appName','ชื่อเว็บ / ชื่อระบบ')}${f('school','ชื่อโรงเรียน')}${f('division','ฝ่าย / กลุ่มบริหาร','เช่น กลุ่มบริหารวิชาการ')}${f('work','งาน','เช่น งานจัดตารางสอน')}${f('group','กลุ่มสาระการเรียนรู้')}${f('term','ภาคเรียน / ปีการศึกษา')}${f('head','หัวหน้ากลุ่มสาระฯ','ชื่อ-นามสกุล')}${f('deputy','รองผู้อำนวยการกลุ่มบริหารวิชาการ','ชื่อ-นามสกุล')}${f('director','ผู้อำนวยการโรงเรียน','ชื่อ-นามสกุล')}</div></div>`;}
$('#view').addEventListener('change',e=>{const t=e.target;if(!t.dataset.set)return;const k=t.dataset.set,v=t.value.trim();if(settings()[k]===v)return;mutate(()=>{settings()[k]=v;return'บันทึกการตั้งค่าแล้ว';});});
$('#view').addEventListener('click',e=>{if(e.target.closest('#bkDl'))downloadJSON();});
