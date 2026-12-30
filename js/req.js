/* ---------- รายวิชาที่สอนจากไฟล์สำรวจ (xlsx) → what each teacher still has to place ----------
   sheet per department · columns: ที่ | ชื่อ | รหัสวิชา | รายวิชา | ห้อง | จำนวนคาบ (total for all the rooms listed) */
const REQ_SRC_TERM='2569-2';
function reqCls(v){const out=[];if(v==null||v==='')return out;
  if(v instanceof Date){out.push(`${v.getUTCDate()}/${v.getUTCMonth()+1}`);return out;}
  if(typeof v==='number'){if(v>30000){const d=new Date(Math.round((v-25569)*864e5));out.push(`${d.getUTCDate()}/${d.getUTCMonth()+1}`);}return out;}
  let s=String(v).replace(/\(.*?\)/g,' ').replace(/ม\.?\s*/g,' ').replace(/ห้อง\s*/g,'/').replace(/(\d)\s*\/\s*/g,'$1/').replace(/\s*-\s*/g,'-').trim();
  let lv=null;
  s.split(/[,\s]+/).filter(Boolean).forEach(tok=>{let m=tok.match(/^(\d)\/(\d+)-(?:(\d)\/)?(\d+)$/);
    if(m){lv=m[1];for(let i=+m[2];i<=+m[4];i++)out.push(`${lv}/${i}`);return;}
    m=tok.match(/^(\d)\/(\d+)([A-Za-z]*)$/);if(m){lv=m[1];out.push(`${lv}/${m[2]}${m[3]}`);return;}
    m=tok.match(/^\/?(\d+)$/);if(m&&lv){out.push(`${lv}/${m[1]}`);return;}
    m=tok.match(/^(\d)$/);if(m&&!lv)lv=m[1];});
  return[...new Set(out)];}
const thNum=s=>String(s).replace(/[๐-๙]/g,c=>'๐๑๒๓๔๕๖๗๘๙'.indexOf(c));
/* rows of one workbook → [{dept,name,items:[{code,name,cls:[base],per}]}] */
function reqParse(XL,wb){const out=[];
  wb.SheetNames.forEach(sn=>{const ws=wb.Sheets[sn];if(!ws||/การตอบ|response/i.test(sn))return;if(wb.Workbook&&wb.Workbook.Sheets){const m=wb.Workbook.Sheets.find(x=>x.name===sn);if(m&&m.Hidden)return;}
    const rows=XL.utils.sheet_to_json(ws,{header:1,raw:true,defval:null});let cur=null;
    rows.forEach((r,i)=>{if(i===0)return;const no=r[0],nm=r[1];
      if((typeof no==='number'||/^\s*[0-9๐-๙]+\s*$/.test(String(no??'')))&&typeof nm==='string'&&nm.trim()){cur={dept:sn,name:nm.replace(/[\s\u00a0]+/g,' ').trim(),items:[]};out.push(cur);}
      if(!cur)return;const code=String(r[2]||'').trim();if(!/^[ก-ฮ]\d{5}$/.test(code))return;
      const cls=reqCls(r[4]),tot=+thNum(r[5]||0)||0;if(!cls.length||!tot)return;
      const per=Math.max(1,Math.round(tot/cls.length));cur.items.push({code,name:String(r[3]||'').replace(/\s+/g,' ').trim(),cls,per});});});
  return out.filter(t=>t.items.length);}
/* match survey names to teachers in the system */
function reqMatch(raw,alias){alias=alias||{};const norm=s=>String(s||'').replace(/^(ว่าที่\s*)?(ร\.ต\.|ร้อยตรี)?\s*(หญิง)?\s*/,'').replace(/^(นางสาว|นาย|นาง|ครู)/,'').replace(/\s+/g,' ').trim();
  const T=DB.teachers.map(t=>({t,full:norm(t.name),first:norm(t.name).split(' ')[0]}));const map={},un=[];
  raw.forEach(r=>{const n=norm(r.name),f=n.split(' ')[0];const al=alias[r.name]&&T.find(x=>x.t.code===alias[r.name]);const hit=al||T.find(x=>x.full===n)||T.find(x=>x.first===f&&n.split(' ')[1]&&x.full.split(' ')[1]&&x.full.split(' ')[1].slice(0,3)===n.split(' ')[1].slice(0,3))||(T.filter(x=>x.first===f).length===1?T.find(x=>x.first===f):null)||(()=>{const sn=n.split(' ').slice(1).join(' ');const c=sn?T.filter(x=>x.full.split(' ').slice(1).join(' ')===sn):[];return c.length===1?c[0]:null;})();
    if(!hit){un.push(r.name);return;}const a=(map[hit.t.code]??=[]);r.items.forEach(it=>it.cls.forEach(c=>a.push({code:it.code,cls:c,per:it.per,name:it.name})));});
  return{t:map,un};}
function reqData(){if(!DB.req&&typeof SURVEY_RAW!=='undefined'&&TERM_SEL===REQ_SRC_TERM&&DB.teachers.length>5){const m=reqMatch(SURVEY_RAW);DB.req={src:'สำรวจรายวิชาที่สอน_ภาคเรียนที่_2_2569.xlsx',at:'',raw:SURVEY_RAW,alias:{},...m};}
  return DB.req||{t:{},un:[]};}
/* one class id in this system for a survey class (4/5 → 4/5Chi when the code is already taught there) */
function reqResolve(code,base){if(DB.classes.some(c=>c.id===base))return base;const ids=DB.classes.filter(c=>baseCls(c.id)===base).map(c=>c.id);if(!ids.length)return base;
  const used=DB.lessons.find(L=>L.code===code&&ids.includes(L.cls));if(used)return used.cls;const sh=(typeof SHARE!=='undefined'&&SHARE)||{};return ids.find(c=>!sh[c])||ids[0];}
/* items with how many periods are already in the timetable */
function reqItems(mode,key){const R=reqData(),out=[];
  const push=(t,it)=>{const cls=reqResolve(it.code,it.cls);const placed=DB.lessons.filter(L=>L.type==='subj'&&L.code===it.code&&L.tids.includes(t.uid)&&(L.cls===cls||baseCls(L.cls)===it.cls)).length;
    const co=(it.co||[]).map(c=>(DB.teachers.find(x=>x.code===c)||{}).uid).filter(Boolean);
    out.push({id:`R|${t.uid}|${it.code}|${cls}`,code:it.code,name:it.name,cls,room:it.room||(DB.classes.find(c=>c.id===cls)||{}).room||'',tids:[t.uid,...co],per:it.per,placed,n:it.per-placed,req:true});};
  Object.entries(R.t).forEach(([code,items])=>{const t=DB.teachers.find(x=>x.code===code);if(!t)return;
    items.forEach(it=>{const cls=reqResolve(it.code,it.cls);
      if(mode==='teacher'&&t.uid!==key)return;if(mode==='class'&&cls!==key)return;
      if(mode==='room'&&((DB.classes.find(c=>c.id===cls)||{}).room||'')!==key)return;push(t,it);});});
  return out.sort((a,b)=>numSort(a.code,b.code)||sortCls(a.cls,b.cls));}
