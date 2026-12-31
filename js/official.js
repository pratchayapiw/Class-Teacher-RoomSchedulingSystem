/* ---------- official timetable layout (shared by the app and find.html) ----------
   A4 portrait · 2 timetables per page (teachers paired within the same department)
   · summary under each table (code · subject · periods) · scanned signatures.
   M = {teachers, lessons, classes, rooms, school, term, lunch:{lower,upper}, NP, TIMES,
        subjName(code), kind(L), sig:bool, edition}                                   */
const OFF=(()=>{
  const e=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
  const DAYN=['จันทร์','อังคาร','พุธ','พฤหัสฯ','ศุกร์'];
  const isNat=c=>/^(ENG|Ind)/i.test(String(c||''));
  const baseCls=c=>(String(c).match(/^(\d+\/\d+)/)||[])[1]||'';
  const actCls=a=>(String(a).match(/ม\.\s?(\d+\/\d+)/)||[])[1]||'';
  const clsKey=c=>{const m=String(c).match(/^(\d+)\/(\d+)(.*)$/);return m?[+m[1],+m[2],m[3]]:[99,99,String(c)];};
  const sortCls=(a,b)=>{const x=clsKey(a),y=clsKey(b);return x[0]-y[0]||x[1]-y[1]||String(x[2]).localeCompare(String(y[2]));};
  function short(t){if(!t)return'?';const n=t.name.replace(/^ว่าที่\s*/,'').replace(/^(ร\.ต\.|ร\.ท\.|ร\.อ\.|ร้อยตรี|จ\.ส\.อ\.)\s*(หญิง)?/,'');
    return/^(นางสาว|นาย|นาง)/.test(n)?'ครู'+n.replace(/^(นางสาว|นาย|นาง)(ครู)?/,'').split(' ')[0]:n.split(' ')[0];}
  const TU=(M,u)=>M.teachers.find(t=>t.uid===u);
  /* standing school rules (editable in จัดการข้อมูล → เงื่อนไขประจำ). d: 0=Mon … p: 0-based period.
     lv: levels (1–6) · cls: show in those classes' timetables · adv: show for advisors of those levels · admin: show for admin teachers · grp: show for members of that meeting group (teacher.grps)
     the first rule that matches a slot wins, so put the more specific rule first */
  const DEFAULT_RULES=[
    {id:'r1',d:0,ps:[6],label:'จิตสาธารณะ',lv:[1],cls:true},
    {id:'r2',d:2,ps:[6],label:'จิตสาธารณะ',lv:[2],cls:true},
    {id:'r3',d:3,ps:[6],label:'จิตสาธารณะ',lv:[3],cls:true},
    {id:'r4',d:0,ps:[7],label:'ซ่อมเสริม',lv:[1,2,3],cls:true},
    {id:'r5',d:1,ps:[6],label:'ซ่อมเสริม',lv:[1,2,3],cls:true},
    {id:'r6',d:2,ps:[7],label:'ซ่อมเสริม',lv:[1,2,3],cls:true},
    {id:'r7',d:4,ps:[7],label:'ซ่อมเสริม',lv:[1,2,3],cls:true},
    {id:'r8',d:3,ps:[7],label:'ลูกเสือ',lv:[1,2,3],cls:true},
    {id:'r9',d:0,ps:[7],label:'บำเพ็ญประโยชน์',lv:[6],cls:true,adv:true},
    {id:'r10',d:1,ps:[6],label:'บำเพ็ญประโยชน์',lv:[5],cls:true,adv:true},
    {id:'r11',d:2,ps:[7],label:'บำเพ็ญประโยชน์',lv:[4],cls:true,adv:true},
    {id:'r12',d:0,ps:[0,1],label:'ประชุมผู้บริหาร',lv:[],admin:true},
    {id:'r13',d:1,ps:[0,1],label:'ประชุมวิชาการ',lv:[],grp:'acad'},
    {id:'r14',d:4,ps:[6,7],label:'ประชุมหัวหน้าระดับ',lv:[],grp:'lvh'}];
  const lvOf=c=>clsKey(c)[0];
  /* label of the standing rule that applies to this timetable at (d,p), or '' */
  /* กิจกรรมที่เป็นของระดับชั้นเดียว แสดงระดับชั้นต่อท้าย เช่น บำเพ็ญประโยชน์ ม.5 */
  const lab=r=>!r?'':(r.lv||[]).length===1&&(r.cls||r.adv)&&!/ม\.\s*\d/.test(r.label)?r.label+' ม.'+r.lv[0]:r.label;
  function ruleAt(M,it,d,p){const R=M.rules||[];if(!R.length)return'';
    if(it.ctx==='class'){const lv=lvOf(it.key);const r=R.find(r=>r.cls&&r.d===d&&(r.ps||[]).includes(p)&&(r.lv||[]).includes(lv));return lab(r);}
    if(it.ctx==='teacher'){const t=TU(M,it.key);if(!t)return'';const adv=M.advLv?M.advLv(t):new Set();
      const r=R.find(r=>r.d===d&&(r.ps||[]).includes(p)&&((r.admin&&t.admin)||(r.grp&&(t.grps||[]).includes(r.grp))||(r.adv&&(r.lv||[]).some(l=>adv.has(l)))));return lab(r);}
    return'';}
  /* split classes (4/5Chi + 4/5Jap, 5/6Math + 5/6Phy …): the smaller track only records its own subjects;
     every other period it studies with the main track, so it inherits those lessons */
  function shareMap(lessons){const cnt={},own={};
    lessons.forEach(L=>{if(L.type!=='subj'||!L.cls)return;const k=L.d+'|'+L.p;(own[L.cls]??=new Set()).add(k);});
    Object.keys(own).forEach(c=>cnt[c]=own[c].size);
    const groups={};Object.keys(own).forEach(c=>{const b=baseCls(c);if(b&&b!==c)(groups[b]??=[]).push(c);});
    const out={};Object.values(groups).forEach(cs=>{if(cs.length<2)return;const major=cs.slice().sort((a,b)=>cnt[b]-cnt[a])[0];
      cs.forEach(c=>{if(c!==major&&cnt[c]<cnt[major]*0.6)out[c]={major,own:own[c]};});});
    return out;}
  function inCls(L,c,share){if(L.type!=='subj')return!!actCls(L.act)&&actCls(L.act)===baseCls(c);
    if(L.cls===c||(L.cls&&L.cls!==c&&L.cls===baseCls(c)))return true;const S=share&&share[c];return!!S&&L.cls===S.major&&!S.own.has(L.d+'|'+L.p);}
  function filter(it,M){return it.ctx==='teacher'?L=>L.tids.includes(it.key)
    :it.ctx==='class'?L=>inCls(L,it.key,M&&M.share)
    :L=>L.type==='subj'&&L.room===it.key;}
  function title(M,it){const tail=` ${M.term} ${M.school}`;
    if(it.ctx==='teacher'){const t=TU(M,it.key);return`ตารางสอน ${t.code} ${t.name}${tail}`;}
    if(it.ctx==='class'){const c=M.classes.find(x=>x.id===it.key);return`ตารางเรียน ชั้น ม. ${it.key}${c&&c.room?` ห้องเรียนประจำ ${c.room}`:''}${tail}`;}
    const r=M.rooms.find(x=>x.id===it.key);return`ตารางการใช้ห้อง ${it.key}${r&&r.note?` ห้องของ ${r.note}`:''}${tail}`;}
  function cell(M,it,L){if(L.type==='act')return[L.act];
    const code=isNat(L.code)?L.code:L.code,who=L.tids.map(u=>short(TU(M,u))).join(' + ');
    if(it.ctx==='teacher'){const co=L.tids.filter(u=>u!==it.key).map(u=>short(TU(M,u)));return[code,L.cls,L.room,...(co.length?['ร่วม '+co.join(', ')]:[])];}
    if(it.ctx==='class')return[code,who,L.room];
    return[code,who,L.cls];}
  /* summary: one row per subject code */
  function summary(M,it){const Ls=M.lessons.filter(filter(it,M)),by={};let act=0,is=0,teach=0;
    Ls.forEach(L=>{if(L.type==='act'){/^ค้นคว้า/.test(L.act)?is++:act++;return;}
      if(L.code==='Ind.Study'){is++;return;}teach++;
      const g=(by[L.code]??={code:L.code,n:0,cls:new Set(),who:new Set()});g.n++;if(L.cls)g.cls.add(L.cls);L.tids.forEach(u=>{if(u!==it.key)g.who.add(short(TU(M,u)));});});
    const rows=Object.values(by).sort((a,b)=>a.code.localeCompare(b.code,'th'));
    return{rows,teach,act,is};}
  function sumHTML(M,it){const {rows,teach,act,is}=summary(M,it);if(!rows.length&&!act&&!is)return'';
    const third=it.ctx==='class'?'ครูผู้สอน':'ชั้น';
    const tr=g=>`<tr><td class="c">${e(g.code)}</td><td class="n">${e(M.subjName(g.code)||'')}</td><td class="ofx">${(it.ctx==='class'?[...g.who]:[...g.cls].sort(sortCls)).map((x,i,a)=>`<span class="nb">${e(x)}${i<a.length-1?',':''}</span>`).join(' ')}</td><td class="k">${g.n}</td></tr>`;
    const head=`<tr><th>รหัส</th><th>ชื่อวิชา</th><th>${third}</th><th>คาบ</th></tr>`;
    const half=rows.length>4?Math.ceil(rows.length/2):rows.length;
    const tabs=[rows.slice(0,half),rows.slice(half)].filter(a=>a.length).map(a=>`<table class="ofsum">${head}${a.map(tr).join('')}</table>`).join('');
    const tot=[`${it.ctx==='class'?'คาบเรียน':it.ctx==='room'?'คาบที่ใช้ห้อง':'คาบสอน'} <b>${teach}</b>`];
    if(it.ctx!=='room'){if(act)tot.push(`กิจกรรม <b>${act}</b>`);if(is)tot.push(`ค้นคว้าอิสระ <b>${is}</b>`);if(it.ctx==='teacher')tot.push(`รวม <b>${teach+act+is}</b> คาบ/สัปดาห์`);}
    return`<div class="ofsw">${tabs}</div><div class="oftot">${tot.join(' · ')}</div>`;}
  function sigHTML(M,opt){const im=(f,alt)=>opt.sig&&M.sig?`<img src="${f}?v=2" class="${f.includes('deputy')?'sd':'sr'}" alt="${alt}">`:'';
    return`<div class="ofs"><span>ลงชื่อ</span><i>${im('img/sig-deputy.png','ลายเซ็นรองผู้อำนวยการ')}</i><span>รองฯฝ่ายวิชาการ</span><span class="s2">ลงชื่อ</span><i>${im('img/sig-director.png','ลายเซ็นผู้อำนวยการ')}</i><span>ผู้อำนวยการ</span></div>`;}
  function block(M,it,opt){opt=opt||{};const f=filter(it,M),T=it.ctx==='teacher',NP=M.NP;
    const lunchP=it.ctx==='class'?(clsKey(it.key)[0]>=4?M.lunch.upper:M.lunch.lower):-1;
    let h=`<div class="ofb ctx-${it.ctx}${opt.col?'':' mono'}${opt.sum?'':' nosum'}"><div class="ofh"><img src="img/emblem.png" alt=""><div>${e(title(M,it)).replace(e(` ${M.term} ${M.school}`),` <span class="nb">${e(M.term)}</span> <span class="nb">${e(M.school)}</span>`)}</div></div>
      <div class="oftw"><table class="oft"><thead><tr><th class="c0">ชั่วโมงที่</th><th>โฮมรูม</th>${M.TIMES.map((_,i)=>`<th>${i+1}</th>`).join('')}${T?'<th>9</th>':''}</tr>
      <tr class="tm"><th class="c0">เวลา</th><th>08.20-08.50</th>${M.TIMES.map(t=>`<th>${t.replace('–','-')}</th>`).join('')}${T?'<th>15.30-16.20</th>':''}</tr></thead><tbody>`;
    for(let d=0;d<5;d++){h+=`<tr><th class="c0">${DAYN[d]}</th><td class="hm">${it.ctx==='room'?'':'โฮมรูม'}</td>`;
      for(let p=0;p<NP;p++){const Ls=M.lessons.filter(L=>f(L)&&L.d===d&&L.p===p);
        const ru=Ls.length||p===lunchP?'':ruleAt(M,it,d,p);
        h+=Ls.length?`<td>${Ls.map(L=>`<div class="oc ${M.kind(L)}">${cell(M,it,L).map(x=>`<span>${e(x)}</span>`).join('')}</div>`).join('')}</td>`:ru?`<td><div class="oc k-act rule"><span>${e(ru)}</span></div></td>`:`<td class="${p===lunchP?'lunch':''}">${p===lunchP?'พัก':''}</td>`;}
      if(T)h+='<td class="hm">PLC</td>';h+='</tr>';}
    h+=`</tbody></table></div>${!opt.sum?'':sumHTML(M,it)}${opt.sigline===false?'':sigHTML(M,opt)}</div>`;
    return h;}
  /* pair items on A4 pages; teachers only share a page with the same department */
  function groupKey(M,it){if(it.ctx==='teacher'){const t=TU(M,it.key);return t&&t.dept||'';}if(it.ctx==='class')return String(clsKey(it.key)[0]);return'';}
  function pages(M,its,opt){const out=[];let i=0;
    while(i<its.length){const a=its[i],b=its[i+1];
      if(b&&groupKey(M,a)===groupKey(M,b)){out.push(block(M,a,opt)+block(M,b,opt));i+=2;}
      else{out.push(block(M,a,opt));i++;}}
    return out;}
  /* ย่อหัวเรื่อง ชื่อครู และตารางที่มีคาบซ้อนกัน ให้พอดีหน้ากระดาษ */
  function fit(pa){pa.classList.add('fit');
    pa.querySelectorAll('.offpage .ofh div').forEach(d=>{let z=parseFloat(getComputedStyle(d).fontSize);const room=()=>d.scrollWidth>d.parentElement.clientWidth-4||d.scrollWidth>d.clientWidth+1;while(room()&&z>12)d.style.fontSize=(z-=.4)+'px';});
    pa.querySelectorAll('.offpage .ofb').forEach(b=>{let k=1;while(b.scrollHeight>b.clientHeight+1&&k>.5){k-=.04;b.style.setProperty('--k',k.toFixed(2));}
      b.querySelectorAll('.oc span').forEach(x=>{const w=x.closest('td').clientWidth-3;let z=parseFloat(getComputedStyle(x).fontSize);const r=document.createRange();r.selectNodeContents(x);
        if(getComputedStyle(x).whiteSpace!=='nowrap')return;const have=r.getBoundingClientRect().width;if(have>w){const q=w/have;if(q>.72)x.style.fontSize=(z*q)+'px';else{x.style.whiteSpace='normal';x.style.fontSize=(z*.8)+'px';}}});
      while(b.scrollHeight>b.clientHeight+1&&k>.4){k-=.04;b.style.setProperty('--k',k.toFixed(2));}});
    pa.classList.remove('fit');}
  /* ตัดข้อความเป็นคำ: คืนค่าเป็นบรรทัด แต่ละบรรทัดเป็นรายการคำที่แยกบรรทัดได้
     "ม.1" ขึ้นบรรทัดของตัวเองเสมอ · ซ่อมเสริมและชื่อครูไม่ถูกตัดกลาง · จิต/สาธารณะ แยกเมื่อช่องแคบ */
  const WORDS=['จิต','ซ่อมเสริม','กิจกรรม','สาธารณะ','บำเพ็ญ','ประโยชน์','ค้นคว้า','อิสระ','ประชุม','วิชาการ','ผู้บริหาร','บริหาร','หัวหน้า','ระดับ','ลูกเสือ','ชุมนุม','ส่งเสริม','ติว','ร่วม'];
  function words(t){return String(t).replace(/\((?:ห้อง )?([^)]*)\)/g,'$1').trim().split(/\s*(?=ม\.\s?\d)|(?=ประโยชน์)/).filter(Boolean).map(l=>{if(/^ม\./.test(l))return[l];const o=[];l.replace(/\s*\+\s*/g,' +|').replace(/,\s*/g,',|').split(/\||\s+(?!\+)/).filter(Boolean).forEach((k,n)=>{let r=k,f=true;
      while(r){const w=WORDS.find(w=>r.startsWith(w));if(!w){o.push({t:r,sp:f&&n>0});break;}o.push({t:w,sp:f&&n>0});r=r.slice(w.length);f=false;}});return o;}).map(l=>l.map(w=>typeof w==='string'?{t:w,sp:false}:w));}
  const join=l=>l.map((w,i)=>(i&&w.sp?' ':'')+w.t).join('');
  /* ปรับข้อความในช่องบนหน้าจอ: พอดีบรรทัดเดียวก่อน → ย่อเล็กน้อย → ขึ้นบรรทัดใหม่ระหว่างคำ → ย่อให้พอดี */
  function fitCell(x){const t=x.dataset.t??(x.dataset.t=x.textContent.trim());if(!t)return;const cs=getComputedStyle(x),w=x.clientWidth-parseFloat(cs.paddingLeft)-parseFloat(cs.paddingRight);if(w<8)return;
    x.style.whiteSpace='nowrap';x.style.fontSize='';const z=parseFloat(getComputedStyle(x).fontSize),r=document.createRange(),L=words(t);
    const set=ls=>{x.textContent='';ls.forEach((s,i)=>{if(i)x.append(document.createElement('br'));x.append(s);});r.selectNodeContents(x);return Math.max(0,...[...r.getClientRects()].map(q=>q.width));};
    let h=set(L.map(join));if(h>w&&w/h<.84&&L.some(l=>l.length>1))h=set(L.flatMap(l=>{const o=[];let c=[];l.forEach(k=>{const n=[...c,k];x.textContent=join(n);r.selectNodeContents(x);if(c.length&&r.getBoundingClientRect().width>w){o.push(join(c));c=[k];}else c=n;});o.push(join(c));return o;}));
    if(h>w)x.style.fontSize=(z*w/h*.985)+'px';}
  /* ทุกช่องสูงเท่ากันตาม --rowh · ช่องที่ข้อความสูงกว่า ย่อตัวอักษรเฉพาะช่องนั้น */
  function even(tb,sel){const pr=document.createElement('div');pr.style.cssText='position:absolute;visibility:hidden;width:1px;height:var(--rowh)';tb.parentElement.append(pr);const tb0=tb.style.position;tb.append(pr);const H=pr.getBoundingClientRect().height;pr.remove();if(!H)return;
    tb.querySelectorAll('tbody td').forEach(td=>{const xs=[...td.querySelectorAll(sel)];if(!xs.length)return;const cs=getComputedStyle(td),room=H-parseFloat(cs.paddingTop)-parseFloat(cs.paddingBottom)-1,kids=()=>{const q=[...td.children].filter(c=>!c.classList.contains('plus')).map(c=>c.getBoundingClientRect());return q.length?Math.max(...q.map(r=>r.bottom))-Math.min(...q.map(r=>r.top)):0;};
      for(let i=0;i<5;i++){const h=kids();if(h<=room)break;const k=Math.max(.6,room/h*.98);xs.forEach(x=>x.style.fontSize=(parseFloat(getComputedStyle(x).fontSize)*k)+'px');td.style.setProperty('--tight',1);td.classList.add('tight');}});}
  function fitScreen(el){el.querySelectorAll('.oft td .oc span').forEach(fitCell);el.querySelectorAll('table.oft').forEach(t=>even(t,'.oc span'));}
  return{cell,fit,words,join,fitCell,even,fitScreen,short,title,filter,summary,block,pages,sortCls,shareMap,inCls,ruleAt,DEFAULT_RULES,lvOf};
})();
