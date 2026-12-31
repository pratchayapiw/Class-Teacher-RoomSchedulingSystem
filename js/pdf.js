/* ---------- สร้างไฟล์ PDF เอง (ตาราง + คำสั่ง) ----------
   ไม่ใช้การพิมพ์ของเบราว์เซอร์ จึงได้ขนาดกระดาษ ขอบ และข้อความเหมือนกันทุกเครื่อง รวมถึง iPhone
   ขนาด: 'a5' A5 แนวนอน 1 ตาราง/หน้า · 'a4x2' A4 แนวตั้ง 2 ตาราง/หน้า · 'a4sum' A4 แนวนอน พร้อมสรุปท้ายตาราง
   opt.sig = แสดงลายมือชื่อ · false = เว้นไว้ลงนามจริง · opt.col = สีแยกกลุ่มสาระ */
const PDFX=(()=>{
  const V_='1';let libs=null;const files={};
  const script=s=>new Promise((ok,no)=>{const e=document.createElement('script');e.src=s;e.onload=ok;e.onerror=()=>no(new Error('โหลดเครื่องมือสร้าง PDF ไม่สำเร็จ'));document.head.appendChild(e);});
  const lib=()=>libs??=Promise.all([script('vendor/pdf-lib.min.js?v='+V_),script('vendor/fontkit.umd.min.js?v='+V_)]).catch(e=>{libs=null;throw e;});
  const bytes=f=>files[f]??=fetch(f).then(r=>{if(!r.ok)throw new Error('โหลด '+f+' ไม่สำเร็จ');return r.arrayBuffer();}).catch(e=>{delete files[f];throw e;});
  /* ตำแหน่งสระบน–ล่างและวรรณยุกต์ของฟอนต์ TH Sarabun (กฎเดียวกับ HarfBuzz) */
  const SD={'\u0E48':'\uF70A','\u0E49':'\uF70B','\u0E4A':'\uF70C','\u0E4B':'\uF70D','\u0E4C':'\uF70E','\u0E38':'\uF718','\u0E39':'\uF719','\u0E3A':'\uF71A'},
    SDL={'\u0E48':'\uF705','\u0E49':'\uF706','\u0E4A':'\uF707','\u0E4B':'\uF708','\u0E4C':'\uF709'},
    SL={'\u0E48':'\uF713','\u0E49':'\uF714','\u0E4A':'\uF715','\u0E4B':'\uF716','\u0E4C':'\uF717','\u0E31':'\uF710','\u0E34':'\uF701','\u0E35':'\uF702','\u0E36':'\uF703','\u0E37':'\uF704','\u0E47':'\uF712','\u0E4D':'\uF711'};
  const memo=new Map();
  function thai(s){s=String(s??'');if(memo.has(s))return memo.get(s);
    const t=s.replace(/[\u00A0\u2009]/g,' ').replace(/([\u0E48-\u0E4B]?)\u0E33/g,'\u0E4D$1\u0E32');let o='',a=0,b=0,bi=-1;
    for(const c of t){const n=c.charCodeAt(0);
      if(n>=0x0E01&&n<=0x0E2E){a=/[ปฝฟฬ]/.test(c)?1:0;b=/[ญฐ]/.test(c)?1:/[ฎฏ]/.test(c)?2:0;bi=o.length;o+=c;}
      else if(n===0x0E31||(n>=0x0E34&&n<=0x0E37)||n===0x0E47||n===0x0E4D||n===0x0E4E){if(a===1){o+=SL[c]||c;a=2;}else{o+=c;a=3;}}
      else if(n>=0x0E38&&n<=0x0E3A){if(b===1){o=o.slice(0,bi)+(o[bi]==='ญ'?'\uF70F':'\uF700')+o.slice(bi+1);o+=c;}else o+=b===2?SD[c]:c;}
      else if(n>=0x0E48&&n<=0x0E4C){if(a===0)o+=SD[c];else if(a===1)o+=SDL[c];else if(a===2)o+=SL[c];else o+=c;a=3;}
      else{o+=c;a=3;b=0;}}
    if(memo.size>6000)memo.clear();memo.set(s,o);return o;}
  const thDig=s=>String(s).replace(/\d/g,d=>'๐๑๒๓๔๕๖๗๘๙'[d]);
  async function open(){await lib();const P=window.PDFLib,doc=await P.PDFDocument.create();doc.registerFontkit(window.fontkit);
    const [r,b]=await Promise.all([bytes('fonts/THSarabunNew.ttf'),bytes('fonts/THSarabunNew-Bold.ttf')]);
    const F={r:await doc.embedFont(r,{subset:false}),b:await doc.embedFont(b,{subset:false})};
    const img=async f=>doc.embedPng(await bytes(f));
    const K=P.rgb(0,0,0);let pg=null,H=0;
    const D={P,doc,F,img,page(w,h){pg=doc.addPage([w,h]);H=h;return pg;},
      w:(t,z,bold)=>F[bold?'b':'r'].widthOfTextAtSize(thai(t),z),
      /* y วัดจากขอบบนของหน้า ถึงเส้นฐานตัวอักษร */
      t(t,x,y,z,o={}){const f=F[o.b?'b':'r'],s=thai(t),w=f.widthOfTextAtSize(s,z);pg.drawText(s,{x:o.c?x-w/2:o.r?x-w:x,y:H-y,size:z,font:f,color:o.k||K});return w;},
      fit(t,max,z,o={}){let q=z;const w=D.w(t,z,o.b);if(w>max)q=z*max/w;return Math.max(q,4);},
      line(x1,y1,x2,y2,th=.7,o={}){pg.drawLine({start:{x:x1,y:H-y1},end:{x:x2,y:H-y2},thickness:th,color:o.k||K});},
      box(x,y,w,h,o){pg.drawRectangle({x,y:H-y-h,width:w,height:h,...o});},
      pic(im,x,y,w,h){pg.drawImage(im,{x,y:H-y-h,width:w,height:h});},rgb:h=>P.rgb(...[1,3,5].map(i=>parseInt(h.slice(i,i+2),16)/255))};
    return D;}
  /* ตัดคำกิจกรรมเป็นบรรทัดตามแบบตารางของโรงเรียน */
  const BRK=['กิจกรรม','สาธารณะ','จิต','บำเพ็ญ','ประโยชน์','ประชุม','วิชาการ','ผู้บริหาร','บริหาร','หัวหน้า','ระดับ','ค้นคว้า','อิสระ','ซ่อมเสริม','ลูกเสือ','ชุมนุม','ติว','ONET','ส่งเสริม'];
  let seg=null;try{seg=new Intl.Segmenter('th',{granularity:'word'});}catch(e){}
  function words(t){const out=[];t.replace(/\((ห้อง )?([^)]*)\)/g,'$2').split(/\s+/).filter(Boolean).forEach(tok=>{let r=tok;
      while(r){const k=BRK.find(b=>r.startsWith(b));if(k){out.push([k,r.length===tok.length]);r=r.slice(k.length);}
        else if(seg&&/[ก-๙]/.test(r)&&r.length>9){[...seg.segment(r)].forEach((s,i)=>out.push([s.segment,i===0&&r.length===tok.length]));r='';}else{out.push([r,r.length===tok.length]);r='';}}});
    return out;}
  function wrap(D,t,max,z){const L=[];let cur='';words(t).forEach(([w,sp])=>{const n=cur?cur+(sp?' ':'')+w:w;if(cur&&D.w(n,z)>max){L.push(cur);cur=w;}else cur=n;});if(cur)L.push(cur);return L;}
  /* ข้อความที่ต้องย่อมากเกินไป ให้ขึ้นบรรทัดใหม่ตรง + , หรือช่องว่างแทน */
  function split(D,t,max,z){t=String(t);if(D.w(t,z)<=max)return[t];const ps=t.replace(/\s*\+\s*/g,' +|').replace(/,\s*/g,',|').replace(/ (?!\+)/g,'|').split('|').filter(Boolean);if(ps.length<2)return[t];const L=[];let c='';ps.forEach(q=>{const n=c?c+' '+q:q;if(c&&D.w(n,z)>max){L.push(c);c=q;}else c=n;});L.push(c);return L;}
  const COL={'k-th':'#fbe4da','k-ma':'#e1e9f7','k-sc':'#dcf0e8','k-so':'#e5efdc','k-pe':'#fde9d1','k-ar':'#f5e0f0','k-ca':'#efe9d6','k-gu':'#e8ecdd','k-en1':'#fbe1e4','k-en2':'#e9e3f4','k-nat':'#f6ecc9','k-zh':'#fde5cc','k-ja':'#f8e0ea','k-act':'#efefec','k-is':'#dcefea'};
  const DAYN=['จันทร์','อังคาร','พุธ','พฤหัสฯ','ศุกร์'],num=(a,b)=>String(a).localeCompare(String(b),'th',{numeric:true});
  /* ตารางหนึ่งตารางในกรอบ x,y,w,h */
  function table(D,M,it,R,A,opt){const {x,y,w,h}=R,T=it.ctx==='teacher',f=OFF.filter(it,M),NP=M.NP,big=opt.sum;
    const mx=big?34:28,tx=x+mx,tw=w-mx*2,eh=big?46:40,ew=eh*355/400;
    const top=y+(big?18:12);D.pic(A.emblem,tx+4,top,ew,eh);
    const ti=OFF.title(M,it),tz=D.fit(ti,tw-ew-16,big?20:17,{b:1});D.t(ti,tx+ew+10+(tw-ew-10)/2,top+eh-9,tz,{b:1,c:1});
    const sigH=big?44:46,ty=top+eh+3;
    /* สรุปท้ายตาราง */
    let S=null,sh=0,sz=12.5,rh=0;if(big){S=sumRows(M,it);const rows=Math.max(1,Math.ceil(S.rows.length/2));rh=Math.min(17,Math.max(11.5,150/(rows+1)));sz=rh*.74;sh=(rows+1)*rh+24;}
    const hh=big?22:21,h2=big?18:16.5,bh=y+h-sigH-sh-(big?10:6)-(ty+hh+h2),n=1+NP+(T?1:0),dw=big?64:54,cw=(tw-dw)/n,by=ty+hh+h2;
    const lunchP=it.ctx==='class'?(OFF.lvOf(it.key)>=4?M.lunch.upper:M.lunch.lower):-1;
    /* เนื้อหาแต่ละช่อง */
    const zMax=big?16:14.5,pad=2.4,inner=cw-pad*2,cells=[],need=[];
    for(let d=0;d<5;d++){let mxL=3;for(let p=0;p<NP;p++){const Ls=M.lessons.filter(L=>f(L)&&L.d===d&&L.p===p);let g=[];
        if(Ls.length)Ls.forEach(L=>{g.push({k:M.kind(L),l:L.type==='act'?wrap(D,L.act,inner,zMax*.96):OFF.cell(M,it,L).filter(Boolean)});});
        else if(p===lunchP)g=[{l:['พัก']}];else{const ru=OFF.ruleAt(M,it,d,p);if(ru)g=[{k:'k-act',l:wrap(D,ru,inner,zMax*.96)}];}
        g.forEach(q=>{q.l=q.l.flatMap(t=>split(D,t,inner,zMax*.72));});
        const c=g.reduce((a,q)=>a+q.l.length,0);mxL=Math.max(mxL,c);(cells[d]??=[])[p]=g;}need[d]=mxL;}
    /* แถวที่มีหลายบรรทัดสูงกว่า · ขนาดตัวอักษรเท่ากันทั้งตาราง ช่องที่ยาวจริงย่อเฉพาะบรรทัดนั้น */
    const tot=need.reduce((a,b)=>a+b,0),rhs=need.map(q=>bh*q/tot),lh=1.04;
    let z=zMax;need.forEach((q,d)=>{z=Math.min(z,(rhs[d]-4)/(q*lh));});
    {let m=z;cells.flat().forEach(g=>g.forEach(q=>q.l.forEach(t=>{m=Math.min(m,D.fit(t,inner,z));})));z=Math.max(m,z*.8);}
    const cols=[tx,tx+dw];for(let i=1;i<=n;i++)cols.push(tx+dw+cw*i);const mid=i=>(cols[i]+cols[i+1])/2;
    if(opt.col)cells.forEach((r,d)=>{let yy=by+rhs.slice(0,d).reduce((a,b)=>a+b,0);r.forEach((g,p)=>{if(!g.length||!g[0].k||!COL[g[0].k])return;D.box(cols[p+2],yy,cw,rhs[d],{color:D.rgb(COL[g[0].k])});});});
    D.t('ชั่วโมงที่',mid(0),ty+hh-5,D.fit('ชั่วโมงที่',dw-6,14,{b:1}),{b:1,c:1});D.t('เวลา',mid(0),by-4.5,13.5,{b:1,c:1});
    const heads=['โฮมรูม',...M.TIMES.map((_,i)=>String(i+1)),...(T?['9']:[])],times=['08.20-08.50',...M.TIMES.map(t=>t.replace('–','-')),...(T?['15.30-16.20']:[])];
    const tzt=Math.min(...times.map(t=>D.fit(t,cw-4,big?12:11)));
    heads.forEach((t,i)=>{D.t(t,mid(i+1),ty+hh-5,D.fit(t,cw-6,14,{b:1}),{b:1,c:1});D.t(times[i],mid(i+1),by-4.8,tzt,{c:1});});
    let yy=by;for(let d=0;d<5;d++){const r=rhs[d];D.t(DAYN[d],mid(0),yy+r/2+5,D.fit(DAYN[d],dw-6,big?17:15.5,{b:1}),{b:1,c:1});
      const one=(t,i)=>D.t(t,mid(i),yy+r/2+z*.3,Math.min(z,D.fit(t,inner,z)),{c:1});
      if(it.ctx!=='room')one('โฮมรูม',1);if(T)one('PLC',n);
      for(let p=0;p<NP;p++){const nl=cells[d][p].reduce((a,g)=>a+g.l.length,0);let ly=yy+(r-nl*z*lh)/2+z*.8;cells[d][p].forEach(g=>g.l.forEach(t=>{D.t(t,mid(p+2),ly,D.fit(t,inner,z),{c:1});ly+=z*lh;}));}
      yy+=r;}
    /* เส้นตาราง */
    const bot=by+bh,g=.75;[ty,ty+hh].forEach(q=>D.line(tx,q,tx+tw,q,g));yy=by;for(let d=0;d<=5;d++){D.line(tx,yy,tx+tw,yy,g);yy+=rhs[d]||0;}cols.forEach(q=>D.line(q,ty,q,bot,g));
    if(big)drawSum(D,S,tx,bot+7,tw,rh,sz,it);
    sign(D,A,x+w/2,bot+sh+(big?26:27),big?17:15.5,opt);}
  /* รายชื่อชั้นที่ยาว ย่อเป็นช่วง เช่น 6/1-6, 4/3-6 */
  function clsList(set){const a=[...set].sort(num);if(a.length<4)return a;const g={},etc=[];a.forEach(c=>{const m=/^(\d)\/(\d+)/.exec(c);m?(g[m[1]]??=new Set()).add(+m[2]):etc.push(c);});
    return Object.entries(g).map(([v,q])=>{const n=[...q].sort((x,y)=>x-y),o=[];n.forEach(k=>{const l=o[o.length-1];l&&k===l[1]+1?l[1]=k:o.push([k,k]);});return v+'/'+o.map(([x,y])=>x===y?x:y===x+1?x+','+y:x+'-'+y).join(',');}).concat(etc);}
  function sumRows(M,it){const s=OFF.summary(M,it);const nm=c=>(M.subjName(c)||'').replace(/ · (เพิ่มเติม|พื้นฐาน) · ม\.\d$/,'');
    const rows=s.rows.map(g=>[g.code,nm(g.code),(it.ctx==='class'?[...g.who]:it.ctx==='room'?clsList(g.cls).concat([...g.who]):clsList(g.cls)).join(', '),g.n]);
    if(it.ctx==='teacher'){const a={};M.lessons.filter(OFF.filter(it,M)).forEach(L=>{if(L.type!=='act')return;const k=L.act.replace(/\s*\(.*?\)/,'').replace(/\s*ม\.\s*\d.*$/,'').trim(),c=(L.act.match(/ม\.\s*\d(\/\d+\w*)?/)||[''])[0];const q=a[k]??={n:0,c:new Set()};q.n++;if(c)q.c.add(c.replace(/\s+/g,''));});
      Object.entries(a).forEach(([k,q])=>rows.push(['กิจกรรม',k,[...q.c].join(', '),q.n]));}
    const t=s.teach+(it.ctx==='room'?0:s.act+s.is);return{rows,teach:s.teach,other:s.act+s.is,total:t};}
  function drawSum(D,S,x,y,w,rh,z,it){const half=Math.max(1,Math.ceil(S.rows.length/2)),gap=10,two=S.rows.length>1,W=two?(w-gap)/2:w,ch=it.ctx==='class'?'ครูผู้สอน':it.ctx==='room'?'ชั้น / ครูผู้สอน':'ชั้น';
    const c=[0,W*.15,W*.56,W*.9,W];
    [S.rows.slice(0,half),S.rows.slice(half)].forEach((rows,k)=>{if(!rows.length)return;const X=x+k*(W+gap);
      [['รหัสวิชา','ชื่อวิชา',ch,'คาบ'],...rows].forEach((r,i)=>{const Y=y+i*rh;D.line(X,Y,X+W,Y,.5);r.forEach((t,j)=>{t=String(t);const m=c[j+1]-c[j]-7,q=D.fit(t,m,z,{b:!i});
          j===3||!i?D.t(t,X+(c[j]+c[j+1])/2,Y+rh*.74,q,{c:1,b:!i}):D.t(t,X+c[j]+3.5,Y+rh*.74,q);});});
      const Y=y+(rows.length+1)*rh;D.line(X,Y,X+W,Y,.5);c.forEach(q=>D.line(X+q,y,X+q,Y,.5));});
    const txt=it.ctx==='teacher'?`คาบสอน ${S.teach} · กิจกรรม ${S.other} · รวม ${S.total} คาบ/สัปดาห์`:it.ctx==='class'?`คาบเรียน ${S.total} คาบ/สัปดาห์`:`ใช้ห้อง ${S.teach} คาบ/สัปดาห์`;
    D.t(txt,x+w,y+(half+1)*rh+15,14,{b:1,r:1});}
  function sign(D,A,cx,y,z,opt){const dw=112,a='ลงชื่อ',b='รองฯฝ่ายวิชาการ',c='ผู้อำนวยการ',W=[D.w(a,z),D.w(b,z),D.w(c,z)],all=W[0]*2+W[1]+W[2]+dw*2+10;let x=cx-all/2;
    const dots=X=>{const n=Math.floor(dw/D.w('.',z));D.t('.'.repeat(n),X+dw/2,y,z,{c:1});};
    D.t(a,x,y,z);x+=W[0];dots(x);if(opt.sig)D.pic(A.sd,x+dw*.46-15,y-18.5,30,19.6);x+=dw;D.t(b,x,y,z);x+=W[1]+10;D.t(a,x,y,z);x+=W[0];dots(x);if(opt.sig)D.pic(A.sr,x+dw*.46-20.8,y-22,41.6,34.1);x+=dw;D.t(c,x,y,z);}
  const PX={a5:[595.28,419.53],a4x2:[595.28,841.89],a4sum:[841.89,595.28]};
  const LBL={teacher:'ตารางสอน',class:'ตารางเรียน',room:'ตารางการใช้ห้อง'};
  const natNo=t=>t.replace(/ฯ$/,'');
  const lvl=t=>'ชั้นมัธยมศึกษาปีที่ '+t;
  /* กลุ่มและชื่อที่ใช้ในสารบัญ */
  function info(M,it){if(it.ctx==='teacher'){const t=M.teachers.find(t=>t.uid===it.key)||{},d=t.dept||'ไม่ระบุ';return{g:d,gl:d==='แนะแนว'?'งานแนะแนว':d==='ครูต่างชาติ'?d:'กลุ่มสาระการเรียนรู้'+natNo(d),n:/^ENG\d/.test(t.name||'')?'ครูต่างชาติ '+t.name:t.name||it.key,c:t.code||''};}
    if(it.ctx==='class'){const v=OFF.lvOf(it.key),c=M.classes.find(c=>c.id===it.key);return{g:String(v),gl:lvl(v),n:'ม.'+it.key+(c&&c.room?'  ห้องประจำ '+c.room:''),c:''};}
    const m=/^(\d)\d\d$/.exec(it.key),r=M.rooms.find(r=>r.id===it.key);return{g:m?m[1]:'x',gl:m?`ห้อง ${m[1]}00–${m[1]}99`:'ห้องพิเศษและสถานที่',n:(m?'ห้อง ':'')+it.key+(r&&r.note?'  '+r.note:''),c:''};}
  /* แบ่งหน้า: A4 แนวตั้งวาง 2 ตาราง/หน้า และขึ้นหน้าใหม่เมื่อเปลี่ยนกลุ่ม */
  function plan(M,its,size){const pp=[];for(let i=0;i<its.length;i++){const a=its[i],b=its[i+1];if(size==='a4x2'&&b&&info(M,a).g===info(M,b).g){pp.push([a,b]);i++;}else pp.push([a]);}return pp;}
  const numAt=(D,w,h,t)=>D.t(String(t),w-26,h-13,14,{r:1});
  function cover(D,M,its,A,w,h,opt){D.page(w,h);const k=LBL[its[0].ctx],gs=[...new Set(its.map(i=>info(M,i).gl))],y=h*.18,e=Math.min(120,h*.24);D.pic(A.emblem,w/2-e*.44,y,e*.8875,e);let Y=y+e+h*.1;
    D.t('เล่ม'+k,w/2,Y,40,{c:1,b:1});Y+=34;D.t(M.term,w/2,Y,24,{c:1,b:1});Y+=30;if(gs.length===1){D.t(gs[0],w/2,Y,D.fit(gs[0],w-80,24,{b:1}),{c:1,b:1});Y+=30;}
    D.t(M.school,w/2,h-46,22,{c:1,b:1});}
  /* สารบัญ: กลุ่มสาระ → ชื่อครู → หน้า · แตะชื่อในไฟล์แล้วไปยังหน้านั้นได้ */
  function tocRows(M,pp,st){const R=[];let g=null;pp.forEach((pg,i)=>pg.forEach(it=>{const f=info(M,it);if(f.g!==g){R.push({h:1,t:f.gl,p:st+i,i});g=f.g;}R.push({t:f.n,c:f.c,p:st+i,i});}));return R;}
  function toc(D,M,its,R,w,h){const land=w>h,cols=land?2:1,mx=land?34:62,top=land?70:104,lh=land?17.5:19,z=land?14.5:16,bot=h-(land?26:52),per=Math.floor((bot-top)/lh),gap=30,cw=(w-mx*2-gap*(cols-1))/cols,links=[],k={teacher:['กลุ่มสาระ / ชื่อครู'],class:['ระดับชั้น / ห้อง'],room:['กลุ่มห้อง / ห้อง']}[its[0].ctx][0];
    let pg=null,col=cols,row=per;const next=()=>{col++;row=0;if(col>=cols){col=0;pg=D.page(w,h);D.t('สารบัญ',w/2,land?30:52,land?22:26,{c:1,b:1});}const x=mx+col*(cw+gap),y=top-lh*.9;D.t(k,x,y,z,{b:1});D.t('หน้า',x+cw,y,z,{b:1,r:1});D.line(x,y+5,x+cw,y+5,.6);};
    R.forEach((r,i)=>{if(row>=per||(r.h&&row>=per-1))next();const x=mx+col*(cw+gap),y=top+row*lh+lh*.6,ix=r.h?0:18,cx=r.c?(land?35:39):0,no=String(r.p),nw=D.w(no,z,r.h);
      if(r.c)D.t(r.c,x+ix,y,z);const q=D.fit(r.t,cw-ix-cx-nw-20,z,{b:r.h}),tw=D.t(r.t,x+ix+cx,y,q,{b:r.h}),a=x+ix+cx+tw+4,b=x+cw-nw-4,dw=D.w('.',z);if(b-a>dw*3){const n=Math.floor((b-a)/dw/1.6);let X=b-dw;for(let j=0;j<n;j++){D.t('.',X,y,z);X-=dw*1.6;}}
      D.t(no,x+cw,y,z,{r:1,b:r.h});links.push({pg,i:r.i,r:[x,h-y-5,x+cw,h-y+lh-5]});row++;});return links;}
  async function tables(M,its,opt,tick){const D=await open(),A={emblem:await D.img('img/emblem.png'),sd:await D.img('img/sig-deputy.png'),sr:await D.img('img/sig-director.png')},[w,h]=PX[opt.size]||PX.a5,o={...opt,sum:opt.size==='a4sum'},pp=plan(M,its,opt.size),st=Math.max(1,+opt.start||1),pages=[];let links=[];
    if(opt.book){cover(D,M,its,A,w,h,opt);links=toc(D,M,its,tocRows(M,pp,st),w,h);}
    for(let i=0;i<pp.length;i++){pages.push(D.page(w,h));const [a,b]=pp[i];
      if(opt.size==='a4x2'){table(D,M,a,{x:0,y:0,w,h:h/2},A,o);D.line(20,h/2,w-20,h/2,.5);if(b)table(D,M,b,{x:0,y:h/2,w,h:h/2},A,o);}else table(D,M,a,{x:0,y:0,w,h},A,o);
      if(opt.num)numAt(D,w,h,st+i);
      if(i%8===7){tick&&tick(i+1,pp.length);await new Promise(r=>setTimeout(r));}}
    links.forEach(l=>l.pg.node.addAnnot(D.doc.context.register(D.doc.context.obj({Type:'Annot',Subtype:'Link',Rect:l.r,Border:[0,0,0],Dest:[pages[l.i].ref,'Fit']}))));
    D.doc.setTitle((opt.book?'เล่ม':'')+LBL[its[0].ctx]+' '+M.term);return new Blob([await D.doc.save()],{type:'application/pdf'});}
  /* ---------- คำสั่ง: A4 แนวตั้ง 16 pt เลขไทย ตามต้นฉบับ ----------
     O = {no,year,term,committee:[[ชื่อ,ตำแหน่ง,หน้าที่]],secs:[{title,list:[{name,items:[[ข้อความ,คาบ]],total}]}],eff,signed,director} */
  async function order(O,opt){const D=await open(),G=await D.img('img/garuda.png'),sr=opt.sig?await D.img('img/sig-director.png'):null;const W=595.28,H=841.89,L=79,R=W-62,E=W-46,Z=16,LH=19.2,BOT=H-52;let y=0,n=0;const q=thDig;
    const np=()=>{D.page(W,H);n++;y=62;if(n>1){D.t(q(n),W/2,42,Z,{c:1});y=72;}};
    const room=k=>{if(y+k>BOT)np();};
    const seg_=t=>{if(!seg)return t.split(/(\s+)/);const a=[];for(const s of seg.segment(t)){if(/^[ๆฯ.,)”/]/.test(s.segment)&&a.length)a[a.length-1]+=s.segment;else a.push(s.segment);}return a;};
    const para=(t,ind=0,b)=>{const max=R-L,ls=[];let c='',w0=max-ind;seg_(q(t)).forEach(s=>{if(c&&D.w((c+s).trimEnd(),Z,b)>w0){ls.push([c.trimEnd(),w0]);c=s.trimStart();w0=max;}else c+=s;});ls.push([c,0]);
      ls.forEach(([s,w1],i)=>{room(LH);const x=L+(i?0:ind);const sp=s.split(' ');const ex=w1&&sp.length>1?(w1-D.w(s,Z,b))/(sp.length-1):0;
        if(ex>0&&ex<14){let X=x;sp.forEach(k=>{D.t(k,X,y,Z,{b});X+=D.w(k,Z,b)+D.w(' ',Z,b)+ex;});}else D.t(s,x,y,Z,{b});y+=LH;});};
    np();D.pic(G,W/2-39,30,78,85.3);y=138;const cen=t=>{D.t(q(t),W/2,y,Z,{c:1,b:1});y+=LH;};
    cen('คำสั่งโรงเรียนวรราชาทินัดดามาตุวิทยา');cen(`ที่ ${O.no||'            '}/${O.year}`);cen('เรื่อง  แต่งตั้งข้าราชการครูและบุคลากรทางการศึกษาฝ่ายมัธยม');cen('ปฏิบัติหน้าที่จัดการเรียนการสอน');cen(O.term);D.t('.'.repeat(80),W/2,y-4,Z,{c:1});y+=LH*.9;
    para(`ด้วยโรงเรียนวรราชาทินัดดามาตุวิทยา จัดการเรียนการสอนตามหลักสูตรแกนกลางการศึกษาขั้นพื้นฐาน พุทธศักราช 2551 (ฉบับปรับปรุง พ.ศ. 2560) เพื่อให้การจัดการเรียนการสอนของโรงเรียนวรราชาทินัดดามาตุวิทยา ${O.term} ดำเนินไปด้วยความเรียบร้อย อาศัยอำนาจตามความในมาตรา 27 แห่งพระราชบัญญัติระเบียบข้าราชการครูและบุคลากรทางการศึกษา พ.ศ. 2547 ลงวันที่ 23 ธันวาคม 2547 จึงแต่งตั้งข้าราชการครูและบุคลากรทางการศึกษาปฏิบัติหน้าที่จัดการเรียนการสอน ดังต่อไปนี้`,72);y+=6;
    D.t(q('1. คณะกรรมการอำนวยการ'),L,y,Z,{b:1});y+=LH;
    O.committee.forEach((c,i)=>{room(LH);D.t(q(`1.${i+1}`),L+10,y,Z);D.t(c[0],L+47,y,D.fit(c[0],166,Z));D.t(c[1]||'',L+218,y,D.fit(c[1]||'',88,Z));D.t(c[2]||'',L+312,y,D.fit(c[2]||'',E-L-312,Z));y+=LH;});
    room(LH);D.t('หน้าที่',L+36,y,Z,{b:1});const p0=D.w('หน้าที่',Z,1)+36+8,du='ให้คำปรึกษา คำแนะนำ ข้อเสนอแนะ เพื่อให้การจัดการเรียนการสอนเป็นไปด้วยความเรียบร้อย';para(du,p0);y+=8;
    room(LH*4);{const t2=q('2. ข้าราชการครูและบุคลากรทางการศึกษาปฏิบัติหน้าที่จัดการเรียนการสอน');D.t(t2,L,y,D.fit(t2,E-L,Z,{b:1}),{b:1});};y+=LH;
    const IX=L+194,NX=E-31,CX=E-25;
    O.secs.forEach((s,si)=>{room((3+(s.list[0]?s.list[0].items.length:0))*LH);y+=si&&y>80?6:0;D.t(q(`2.${si+1} ${s.title==='แนะแนว'?'งานแนะแนว':'กลุ่มสาระการเรียนรู้'+s.title}`),L+12,y,Z,{b:1});y+=LH;
      s.list.forEach((t,ti)=>{const k=t.items.length+1;room(Math.min(k,30)*LH);const nm=q(`${ti+1}. ${t.name}`);D.t(nm,L+16,y,D.fit(nm,IX-L-22,Z));
        t.items.forEach(([a,c])=>{room(LH);const s1=q(a);D.t(s1,IX,y,D.fit(s1,NX-IX-19,Z));D.t(q(c),NX,y,Z,{r:1});D.t('คาบ',CX,y,Z);y+=LH;});
        room(LH);D.t('รวม',IX+60,y,Z,{b:1});D.t(q(t.total),NX,y,Z,{r:1,b:1});D.t('คาบ',CX,y,Z,{b:1});y+=LH+4;});});
    room(LH*11);y+=4;para('ขอให้ข้าราชการครูและบุคลากรทางการศึกษาที่ได้รับการแต่งตั้งตามคำสั่งนี้ ปฏิบัติหน้าที่จัดการเรียนการสอนตามที่ได้รับมอบหมายให้มีประสิทธิภาพและประสิทธิผล เพื่อให้เกิดประโยชน์สูงสุดต่อนักเรียนและสถานศึกษาต่อไป',72);y+=4;
    D.t(q(`ทั้งนี้  ตั้งแต่วันที่ ${O.eff||'........................................'} เป็นต้นไป`),L+72,y,Z);y+=LH+4;D.t(q(`สั่ง  ณ  วันที่ ${O.signed||'........................................'}`),L+144,y,Z);y+=LH*3.4;
    const cx=L+300;if(sr)D.pic(sr,cx-32,y-LH-44,64,52.5);D.t(`(${O.director})`,cx,y,Z,{c:1});y+=LH;D.t('ผู้อำนวยการโรงเรียนวรราชาทินัดดามาตุวิทยา',cx,y,Z,{c:1});
    D.doc.setTitle('คำสั่งการจัดการเรียนการสอน '+O.term);return{blob:new Blob([await D.doc.save()],{type:'application/pdf'}),pages:n};}
  /* ---------- หน้าต่างไฟล์พร้อมแล้ว ---------- */
  let url='';function done(blob,name){if(url)URL.revokeObjectURL(url);url=URL.createObjectURL(blob);let d=document.getElementById('dlgPdf');
    if(!d){document.body.insertAdjacentHTML('beforeend','<dialog id="dlgPdf"></dialog>');d=document.getElementById('dlgPdf');d.addEventListener('click',e=>{if(e.target===d||e.target.closest('[data-px]'))d.close();});}
    const file=(()=>{try{return new File([blob],name,{type:'application/pdf'});}catch(e){return null;}})(),share=file&&navigator.canShare&&navigator.canShare({files:[file]})&&matchMedia('(pointer:coarse)').matches;
    d.innerHTML=`<div class="pdfd"><div class="pdfh"><b>ไฟล์ PDF พร้อมแล้ว</b><button type="button" data-px aria-label="ปิด">×</button></div><p></p>${share?'<button type="button" class="pdfb pri" data-ps>แชร์ / พิมพ์ / บันทึก</button>':''}<a class="pdfb${share?'':' pri'}" target="_blank" rel="noopener" href="${url}">เปิดเพื่อดูและพิมพ์</a><a class="pdfb" href="${url}" download="${name}">ดาวน์โหลด</a><small>ตอนพิมพ์ เลือก "ขนาดจริง" หรือ 100% เพื่อให้ได้ขนาดกระดาษถูกต้อง</small></div>`;
    d.querySelector('p').textContent=name+' · '+(blob.size/1024/1024<1?Math.round(blob.size/1024)+' KB':(blob.size/1024/1024).toFixed(1)+' MB');
    const s=d.querySelector('[data-ps]');if(s)s.onclick=()=>navigator.share({files:[file]}).catch(()=>{});if(d.open)d.close();d.showModal();}
  return{tables,plan,info,order,done,thai,thDig};
})();
