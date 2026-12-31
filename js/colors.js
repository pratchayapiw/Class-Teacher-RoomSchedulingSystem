/* ---------- สีแยกตามรายวิชา: ในตารางแต่ละตาราง แต่ละวิชาได้สีของตัวเอง (กิจกรรม/ประชุมเป็นสีเทา) ---------- */
const SUBJ_PAL=[['#fde2d6','#9a3b1f'],['#dbe8fb','#1f4f9a'],['#d8f1e4','#1d6b45'],['#fbe7b5','#7a5306'],['#efdcf7','#6b2f8a'],['#d5f0f2','#11636b'],
  ['#fbd9e6','#962a55'],['#e6ecc9','#4f5d14'],['#e2e0fb','#3d3696'],['#fde0c2','#8a4705'],['#d9eadf','#2f5d3d'],['#f3dad5','#7d3328']];
const colorBy=()=>settings().colorBy||'subject';
function paintSubjects(){if(colorBy()!=='subject'){document.body.classList.remove('bysubj');return;}document.body.classList.add('bysubj');
  document.querySelectorAll('#view .tt-wrap').forEach(w=>{const chips=[...w.querySelectorAll('.lz[data-lid]')],codes=[];
    chips.forEach(c=>{const L=LB(c.dataset.lid);if(L&&L.type==='subj'&&!codes.includes(L.code))codes.push(L.code);});codes.sort(numSort);
    chips.forEach(c=>{const L=LB(c.dataset.lid);if(!L||L.type!=='subj')return;const [bg,ink]=SUBJ_PAL[codes.indexOf(L.code)%SUBJ_PAL.length];c.style.background=bg;c.style.color=ink;c.style.borderLeftColor=ink;});
    let lg=w.nextElementSibling;if(!lg||!lg.classList.contains('slegend')){lg=document.createElement('div');lg.className='slegend';w.after(lg);}
    lg.innerHTML=codes.map((c,i)=>{const [bg,ink]=SUBJ_PAL[i%SUBJ_PAL.length];return`<span style="background:${bg};color:${ink};border-left-color:${ink}"><b>${esc(c)}</b> ${esc((subjTitle(c)||'').replace(/ · .*$/,''))}</span>`;}).join('')+(codes.length?'<button type="button" class="lnk" data-colorby="group">ใช้สีตามกลุ่มสาระแทน</button>':'');});}
AFTER.push(paintSubjects);
document.addEventListener('click',e=>{const b=e.target.closest('[data-colorby]');if(!b)return;const v=b.dataset.colorby;try{settings().colorBy=v;persist();}catch(err){}render();});
/* the old subject-group legend at the bottom offers the way back */
AFTER.push(()=>{const lg=document.querySelector('.main > .legend');if(!lg)return;let t=lg.querySelector('[data-colorby]');if(!t){lg.insertAdjacentHTML('beforeend','<button type="button" class="lnk" data-colorby="subject">ใช้สีแยกตามรายวิชา</button>');}});
