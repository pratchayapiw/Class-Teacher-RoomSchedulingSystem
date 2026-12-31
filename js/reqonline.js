/* ---------- แบบสำรวจออนไลน์ → ถาดวิชา (รายวิชาที่สอน) ของภาคเรียนที่เปิดอยู่ ----------
   ถ้าภาคเรียนที่เปิดอยู่มีแบบสำรวจออนไลน์ ระบบใช้ข้อมูลล่าสุดนั้นแทนไฟล์ Excel ทันที (อัปเดตเมื่อเปิดหน้า/กดโหลดใหม่)
   + เลือกได้ว่าหน้าแบบสำรวจจะเปิดภาคเรียนไหน */
const RQO={rows:null,at:'',loading:false};
const svTermId=()=>String(typeof TERM_SEL!=='undefined'?TERM_SEL:'').replace(/^sim-/,'');
async function rqoLoad(){if(RQO.loading||typeof SB==='undefined'||!SB)return;RQO.loading=true;
  const {data,error}=await SB.from('subject_survey').select('teacher_code,data,updated_at').eq('term',svTermId());RQO.loading=false;
  if(error||!data||!data.length){RQO.rows=[];return;}RQO.rows=data.filter(r=>r.teacher_code[0]!=='_');RQO.at=data.reduce((a,r)=>r.updated_at>a?r.updated_at:a,'');RQO.cache=null;render();}
function rqoReq(){if(RQO.cache)return RQO.cache;const t={};
  RQO.rows.forEach(r=>{(r.data.subj||[]).forEach(x=>{if(!x.code)return;const co=String(x.co||'').split(/[,\s]+/).filter(Boolean);
    parseCls(x.cls).forEach(c=>(t[r.teacher_code]??=[]).push({code:x.code,name:x.name||'',cls:c,per:+x.per||0,co,room:x.room||''}));});});
  return RQO.cache={src:`แบบสำรวจออนไลน์ ${termShort(svTermId())}`,at:RQO.at,online:true,t,un:[]};}
{const _r=reqData;reqData=function(){if(RQO.rows&&RQO.rows.length)return rqoReq();return _r();};}
AFTER.push(()=>{if(RQO.rows===null&&!RQO.loading&&typeof CL!=='undefined'&&CL.on)rqoLoad();});
/* survey page: choose which term to open */
{const _s=surveyHTML;surveyHTML=function(){const h=_s();const cur=svTermId(),def=SV_CFG.surveyTerm||SVT;const opts=[...new Set([SV.defTerm||SVT,cur])];
  if(opts.length<2)return h;const sel=`<label class="termpick">ภาคเรียนของแบบสำรวจ <select class="sel sm" id="svTermSel">${opts.map(t=>`<option value="${t}" ${t===SVT?'selected':''}>${esc(termLabel(t))}</option>`).join('')}</select></label>`;
  return h.replace('<div class="stats">',sel+'<div class="stats">');};}
SV.defTerm=SVT;
document.addEventListener('change',e=>{if(e.target.id!=='svTermSel')return;SVT=e.target.value;SV_LS='wr-survey-'+SVT;SV.rows={};SV.loaded=false;SV.key='';render();});
