'use strict';
const $=s=>document.querySelector(s);
const esc=v=>String(v??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const pad=w=>String(w).padStart(2,'0');
const path=w=>'#/w'+pad(w);
const key=w=>'med.final.w'+pad(w);
const oldKey='med.final.w04.worksheet';
let catalog, week=0, data, state, tab='slides', seq=0, filter='all', article=0, book=0, sourcePage=0;
const cache=new Map(), memory=new Map();
const blank=()=>({slide:0,done:{},answers:{},tab:'slides',book:0,sourcePage:0,article:0});
const clamp=(n,len)=>Math.max(0,Math.min(len-1,Number.isInteger(n)?n:0));
// The first edition of week 2 stored zero-based positions in a 54-image excerpt list.
const weekTwoEdition='2026-09-22-full';
function restoreSlidePositions(k, record){
 if(k!==key(2)||!record||record.slideEdition===weekTwoEdition)return record;
 const pages=weekInfo(2).previousSlidePages;
 const done={};
 for(const [index,seen] of Object.entries(record.done||{})){
  if(seen&&pages[index])done[pages[index]-1]=true;
 }
 return {...record,slideEdition:weekTwoEdition,slide:(pages[record.slide]||1)-1,done};
}
function read(k){
 let record;
 try{record=JSON.parse(localStorage.getItem(k)||'null')??memory.get(k)??null}
 catch{record=memory.get(k)??null}
 return restoreSlidePositions(k,record);
}
function write(k,v){if(k===key(2))v={...v,slideEdition:weekTwoEdition};memory.set(k,v);try{localStorage.setItem(k,JSON.stringify(v))}catch{notice('이 브라우저에서 저장할 수 없습니다. 진도를 내보내 주세요.')}}
function persist(){if(week&&state)write(key(week),state)}
function notice(msg){const t=$('#status');t.textContent=msg;t.style.display='block';clearTimeout(notice.timer);notice.timer=setTimeout(()=>t.style.display='none',3300)}
const fileName=n=>catalog.files[n]||'수업 자료';
const src=(n,p)=>esc(fileName(n))+' · PDF '+p+'쪽';
const weekInfo=w=>catalog.weeks.find(m=>m.w===w);
function doneCount(w){const s=read(key(w));return Object.keys(s?.done||{}).filter(k=>s.done[k]&&Number(k)>=0&&Number(k)<weekInfo(w).slides).length}
function chrome(){
 const list=catalog.weeks,i=list.findIndex(m=>m.w===week);
 $('#weekSelect').innerHTML='<option value="">주차 목차</option>'+list.map(m=>`<option value="${m.w}" ${week===m.w?'selected':''}>${m.w}주차 · ${esc(m.title)}</option>`).join('')+(location.hash==='#/audit'?'<option selected>자료 검수표</option>':'');
 for(const [id,d] of [['prevW',-1],['nextW',1]]){
  const a=$('#'+id),m=i<0?(d===1?list[0]:null):list[i+d];
  if(m){a.href=path(m.w);a.title=m.w+'주차 '+m.title;a.removeAttribute('aria-disabled')}else{a.removeAttribute('href');a.setAttribute('aria-disabled','true')}}
 $('#rail').innerHTML='<a class="sideHome" href="#/">전체 주차 목차</a><div class="railTitle">기말 시험범위</div>'+list.map(m=>`<a class="sideItem ${week===m.w?'current':''}" href="${path(m.w)}" ${week===m.w?'aria-current="page"':''}><span>${pad(m.w)}</span><div>${esc(m.title)}${doneCount(m.w)?'<small> · '+doneCount(m.w)+'/'+m.slides+'</small>':''}</div></a>`).join('')+'<div class="subnav"><a href="#/audit" class="sideHome">자료 검수표</a></div>';
}
function home(){
 const list=catalog.weeks,total=list.reduce((a,m)=>a+m.slides,0),done=list.reduce((a,m)=>a+doneCount(m.w),0);
 $('#main').innerHTML=`<section class="hero"><div><div class="eyebrow">의과학연구 2–2</div><h1>기말 학습실</h1><p>강의안과 섭노를 함께 읽고, 논문의 근거와 기출로 복습하세요.</p></div><div class="heroProgress"><small style="color:inherit">읽은 화면</small><b>${done}<small style="font-size:.45em;color:inherit"> / ${total}</small></b><progress value="${done}" max="${total}" aria-label="전체 읽기 진도"></progress></div></section><div class="sectionHead"><h2>주차별 목차</h2><a class="button" href="#/audit">자료 검수표</a></div><div class="homeList">${list.map(m=>`<a class="weekCard" href="${path(m.w)}"><span class="num">${pad(m.w)}</span><div><strong>${esc(m.title)}</strong><small>${esc(m.brief)}</small><small>강의안 ${m.slides} · 기출 ${m.exams} · 읽음 ${doneCount(m.w)}</small></div><span class="arrow">↗</span></a>`).join('')}</div>`;
}
async function route(){
 leaveReader();
 const token=++seq,hash=location.hash||'#/',match=/^#\/w(\d{2})\/?$/.exec(hash);
 week=match?Number(match[1]):0;data=null;state=null;
 if(!weekInfo(week)){week=0;chrome();document.title='기말 학습실 · 의과학연구 2–2';if(hash==='#/audit')audit();else if(hash==='#/'||hash==='#')home();else $('#main').innerHTML='<h1>주차 주소를 확인해 주세요</h1><a class="button" href="#/">전체 목차</a>';window.scrollTo(0,0);return}
 chrome();$('#main').innerHTML='<p>강의 자료를 여는 중입니다.</p>';window.scrollTo(0,0);
 try{
  if(!cache.has(week)){const res=await fetch('data/w'+pad(week)+'.json');if(!res.ok)throw Error();const obj=await res.json();cache.set(obj.meta.w,obj)}
  if(token!==seq)return;data=cache.get(week);state=Object.assign(blank(),read(key(week))||{});tab=state.tab;filter='all';article=clamp(state.article,data.articles.length);book=clamp(state.book,data.books.length);sourcePage=clamp(state.sourcePage,data.books[book].pages.length);state.slide=clamp(state.slide,data.slides.length);document.title=week+'주차 '+data.meta.title+' · 기말 학습실';weekView()
 }catch{if(token===seq)$('#main').innerHTML='<h2>주차 자료를 열 수 없습니다.</h2><button data-action="retry">다시 불러오기</button>'}
}
function questionProgress(w){
 const values=Object.values(read(key(w))?.answers||{});
 let answered=values.filter(a=>a.grade==='right'||a.grade==='wrong').length;
 let missed=values.filter(a=>a.missed||a.grade==='wrong').length;
 if(w===4){const old=Object.values(read(oldKey)?.answers||{});answered+=old.filter(a=>a.graded||a.done).length;missed+=old.filter(a=>(a.graded||a.done)&&a.ok===false).length}
 return '채점 '+answered+' · 오답 '+missed;
}
function updateQuestionCount(){const el=$('#questionCount');if(el&&week)el.textContent=questionProgress(week)}
window.addEventListener('message',e=>{if(e.origin===location.origin&&e.source===document.querySelector('iframe')?.contentWindow&&e.data?.type==='worksheet-progress')updateQuestionCount()});
function weekView(){
 leaveReader();
 const m=data.meta,nav=[['slides','개념 학습'],['books','섭노·정리'],['papers','논문'],['quiz','기출·퀴즈'],...(week===4?[['original','기존 학습지·도식']]:[])];if(!nav.some(x=>x[0]===tab))tab='slides';
 $('#main').innerHTML=`<div class="weekhead"><div class="eyebrow">의과학연구 2–2 / ${pad(week)}주차</div><h1>${esc(m.title)}</h1><p class="muted">${esc(m.brief)} · <span id="readCount">읽음 ${doneCount(week)} / ${m.slides}</span> · <span id="questionCount">${questionProgress(week)}</span></p></div><nav class="tabs" aria-label="학습 영역">${nav.map(([v,t])=>`<button data-tab="${v}" class="${tab===v?'on':''}" aria-pressed="${tab===v}">${t}</button>`).join('')}</nav><div id="view"></div><p class="mobile-progress"><a class="button" href="#/audit">자료 검수표</a></p>`;section();if(tab!=='slides')window.scrollTo({top:0,behavior:'instant'});
}
function section(){if(tab==='slides')slides();else if(tab==='books')books();else if(week===4&&['papers','original','quiz'].includes(tab))legacy();else if(tab==='papers')papers();else questions()}
function legacy(){const v={papers:'papers',quiz:'quiz',original:'slides'}[tab];$('#view').innerHTML=`${tab==='papers'?studentPaperNotes(data.books)+paperPractice('w04'):''}<iframe title="4주차 기존 인터랙티브 학습지" src="w04.html?view=${v}${tab==='original'?'&page='+(state.slide+1):''}"></iframe>`}
function img(url,alt,cl=''){return url?`<img class="${cl}" src="${esc(url)}" alt="${esc(alt)}" data-zoom="${esc(url)}" loading="lazy" decoding="async">`:''}
let pageImages, stickySizes, scrollFrame=0;
let lectureRows=[];
function leaveReader(){
 pageImages?.disconnect();stickySizes?.disconnect();
 cancelAnimationFrame(scrollFrame);scrollFrame=0;lectureRows=[];
}
function readingInset(){
 return $('.bar').offsetHeight+($('.tabs')?.offsetHeight||0)+($('#readerJump')?.offsetHeight||0)+10;
}
function jumpToPage(i, offset=0){
 const row=lectureRows[i];if(!row)return;
 const y=row.getBoundingClientRect().top+window.scrollY-readingInset()+offset;
 window.scrollTo({top:y,behavior:'instant'});
}
function rememberReading(){
 if(!lectureRows.length||!week||tab!=='slides')return;
 const inset=readingInset();
 let lo=0,hi=lectureRows.length-1;
 while(lo<hi){
  const mid=Math.ceil((lo+hi)/2);
  if(lectureRows[mid].getBoundingClientRect().top<=inset+2)lo=mid;else hi=mid-1;
 }
 const offset=Math.max(0,Math.round(inset-lectureRows[lo].getBoundingClientRect().top));
 if(state.slide===lo&&state.readerOffset===offset)return;
 state.slide=lo;state.readerOffset=offset;$('#slideSel').value=String(lo);persist();
}
window.addEventListener('scroll',()=>{
 if(!lectureRows.length||scrollFrame)return;
 scrollFrame=requestAnimationFrame(()=>{scrollFrame=0;rememberReading()});
},{passive:true});
window.addEventListener('pagehide',rememberReading);
function oddsTable(){
 return '<table class="odds"><caption>약 복용 여부별 조절률과 오즈비</caption><thead><tr><th>비교 범위</th><th>약 없이</th><th>약 복용</th><th>오즈비</th></tr></thead><tbody><tr><th>A층 (가)</th><td>10%</td><td>50%</td><td>9</td></tr><tr><th>B층 (나)</th><td>50%</td><td>90%</td><td>9</td></tr><tr><th>전체</th><td>30%</td><td>70%</td><td>≈ 5.4</td></tr></tbody></table><details><summary>오즈로 계산해 보기</summary><p>A층은 (0.50/0.50) ÷ (0.10/0.90) = 9, B층은 (0.90/0.10) ÷ (0.50/0.50) = 9입니다. 전체는 (0.70/0.30) ÷ (0.30/0.70) = 49/9 ≈ 5.44입니다. 세 행 모두 조절률 차이는 40%p입니다.</p></details>';
}
function sourceNotes(s){
 const sub=s.w4sub?'<section><strong>섭노 해설</strong><p>'+esc(s.w4sub)+'</p></section>':'';
 const preview=s.notePreview?'<section><strong>섭노 발췌</strong><p>'+esc(s.notePreview)+'</p></section>':'';
 const highlight=s.highlight?'<section><strong>강의안에서 짚은 내용</strong><p>'+esc(s.highlight)+'</p></section>':'';
 const notes=s.notes.map(n=>'<details><summary>'+src(n.file,n.p)+'</summary>'+(n.text?'<p class="preserve">'+esc(n.text)+'</p>':'')+img(n.img,'강조·필기 포함 원본','noteimg')+'</details>').join('');
 return sub+preview+highlight+(notes?'<section><strong>연결된 섭노</strong>'+notes+'</section>':'');
}
function slideRow(s,i){
 const [width,height]=s.dimensions;
 const label='화면 '+(i+1)+' · PDF '+s.p+'쪽';
 const credit=src(s.file,s.p);
 const pdf=data.lecturePdf?' · <a class="source-download" href="'+esc(data.lecturePdf)+'" download="'+esc(fileName(s.file))+'">원본 PDF 저장</a>':'';
 let ai='';
 if(s.reviewMemo){
  let visual='';
  if(week===13&&s.p===84)visual=oddsTable();
  if(week===4&&[4,5,6,8,9,19,21].includes(s.p))visual=window.worksheetSketch(s.p);
  ai='<section class="checkedMemo"><small>[AI 보충]</small><p>'+esc(s.reviewMemo)+'</p>'+visual+'<span class="src">'+credit+'</span></section>';
 }
 const quote=s.sourceQuote?'<section><small>강의안 원문 발췌</small><p class="sourceQuote">'+esc(s.sourceQuote)+'</p></section>':'';
 return '<article class="reader lectureRow" data-row="'+i+'" id="slide-'+(i+1)+'" aria-label="'+label+'"><figure class="sheet"><img width="'+width+'" height="'+height+'" data-slide-src="'+esc(s.img)+'" data-zoom="'+esc(s.img)+'" decoding="async" alt="'+esc(label+' · '+s.title)+'"><figcaption>'+credit+pdf+'</figcaption></figure><div class="sheetText"><span class="over">'+label+'</span><h3>'+esc(s.title)+'</h3>'+(s.scope?'<small>'+esc(s.scope)+'</small>':'')+ai+quote+sourceNotes(s)+(s.text?'<details class="lectureText"'+(!ai&&!quote&&!s.w4sub&&!s.notePreview&&!s.highlight?' open':'')+'><summary>강의안 텍스트</summary><p class="preserve">'+esc(s.text)+'</p></details>':'')+'<div class="tools"><button data-action="done" data-index="'+i+'" aria-pressed="'+!!state.done[i]+'">'+(state.done[i]?'✓ 읽음':'읽음 표시')+'</button>'+(week===4?'<button data-tab="original" data-origin-index="'+i+'">원래 해설·도식</button>':'')+'</div></div></article>';
}
function slides(){
 const i=state.slide, offset=Number.isFinite(state.readerOffset)?Math.max(0,state.readerOffset):0;
 $('#view').innerHTML='<div id="readerJump"><label for="slideSel">쪽 이동</label><select id="slideSel" aria-label="강의안 페이지">'+data.slides.map((s,j)=>'<option value="'+j+'" '+(j===i?'selected':'')+'>'+(j+1)+'. '+esc(s.title)+'</option>').join('')+'</select></div>'+data.slides.map(slideRow).join('');
 lectureRows=Array.from(document.querySelectorAll('.lectureRow'));
 const updateSticky=()=>{
  document.documentElement.style.setProperty('--bar-height',$('.bar').offsetHeight+'px');
  document.documentElement.style.setProperty('--tab-height',$('.tabs').offsetHeight+'px');
 };
 updateSticky();stickySizes=new ResizeObserver(updateSticky);stickySizes.observe($('.bar'));stickySizes.observe($('.tabs'));
 if(i||offset)jumpToPage(i,offset);
 pageImages=new IntersectionObserver((entries,observer)=>{
  for(const entry of entries)if(entry.isIntersecting){
   const el=entry.target;el.src=el.dataset.slideSrc;observer.unobserve(el);
  }
 },{rootMargin:'800px 0px'});
 for(const el of document.querySelectorAll('img[data-slide-src]'))pageImages.observe(el);
 if(week===4)window.worksheetInk($('#view'));
}
function books(){
 const b=data.books[book],p=b.pages[sourcePage];$('#view').innerHTML=`<section class="sourcebook"><label>원본 선택 <select id="bookSel">${data.books.map((v,j)=>`<option value="${j}" ${book===j?'selected':''}>${esc(v.label)} · ${esc(v.title)}</option>`).join('')}</select></label><div class="switch"><button data-book-step="-1" ${sourcePage===0?'disabled':''}>← 이전</button><select id="sourceSel" aria-label="섭노 원본 페이지">${b.pages.map((v,j)=>`<option value="${j}" ${sourcePage===j?'selected':''}>PDF ${v.p}쪽 · ${esc(v.title)}</option>`).join('')}</select><button data-book-step="1" ${sourcePage===b.pages.length-1?'disabled':''}>다음 →</button></div><figure>${img(p.img,b.title+' PDF '+p.p+'쪽','sourcepage')}<figcaption>${src(b.id,p.p)} · 필기와 강조 표시를 포함한 원본</figcaption></figure></section>`;
}
function paperField(a,k){
 if(a.ko[k])return '<p>'+esc(a.ko[k])+'</p><small>'+(a.editorial?'원문·수업 자료 대조 해설':'논문정리 수록 해설')+'</small>';
 if(a.sections[k])return '<blockquote>'+esc(a.sections[k].t)+'…</blockquote><small>논문 PDF '+a.sections[k].p+'쪽 · 원문 발췌</small>';
 if(k==='intro')return '<p>'+esc(a.lectureTitle||a.title)+'</p>';
 const t=a.note?.[k];if(t)return '<p>'+esc(t)+'</p>';
 return k==='d'?'<p>아래 수업 원자료에서 대상과 설계가 허용하는 해석 범위를 확인하세요.</p>':'<p>아래 원문의 수치·그림과 수업 자료를 함께 읽으세요.</p>';
}
function sourcesGrid(ref){return '<div class="evidence">'+ref.map(p=>`<figure>${img(p.img,(p.file!==undefined?fileName(p.file):'원본 논문')+' PDF '+p.p+'쪽')}<figcaption>${p.file!==undefined?src(p.file,p.p):'논문 PDF '+p.p+'쪽 · '+esc(p.tags.join(', '))}</figcaption></figure>`).join('')+'</div>'}
const PAPER_EXAMPLES = {
  "75": {title:"복합 결과와 개별 결과",source:"DIGIT-HF, Table 2 (PDF 6쪽)",url:"https://www.nejm.org/doi/full/10.1056/NEJMoa2415471",prompt:"표에서 사망 또는 심부전 악화로 인한 첫 입원은 39.5% 대 44.1%, HR 0.82(95% CI 0.69–0.98)였다. 두 군의 관찰 비율 차이를 %p로 쓰고, 이 결과로 사망 단독도 감소했다고 결론 내릴 수 있는지 설명하시오.",answer:"디지톡신군이 위약군보다 4.6%p 낮았다. 제시된 HR과 신뢰구간은 복합 결과에 대한 것이므로 사망 단독 감소를 뜻하지 않는다. 사망 단독 효과 추정값과 신뢰구간을 따로 확인해야 한다.",rubric:["4.6%p 및 방향","복합 결과","사망 단독 별도 근거"]},
  "76": {title:"발생률비와 위험비",source:"Boyce 등, Table 2 (PDF 8쪽)",url:"https://www.nejm.org/doi/full/10.1056/NEJMoa2501628",prompt:"임상 말라리아 발생률이 처리 포대기군 0.73건, 대조군 2.14건(각 100인주당)일 때 발생률비를 구하시오. 이를 ‘말라리아에 한 번이라도 걸린 아이의 비율이 66% 낮았다’고 해석해도 되는지 이유와 함께 쓰시오.",answer:"0.73÷2.14≈0.34이다. 발생률은 관찰시간을 분모, 발생한 사건을 분자로 삼으므로 같은 아이의 반복 사건이 반영될 수 있다. 따라서 66%는 상대적 발생률 감소이지, 한 번 이상 걸린 아이의 비율 감소로 단정할 수 없다.",rubric:["0.34","사건 수/인주","반복 사건과 사람당 위험 구별"]},
  "49": {title:"대조군의 분모",source:"가습기 관련 폐손상 역학조사, Tables 1–2 (PDF 3쪽)",url:"",prompt:"연구진은 확진자 중 참여한 18명과 연령·성별을 맞춘 대조군 121명을 비교했다. 이 139명을 분모로 폐손상 위험을 추정할 수 있는지, 노출과 연관성을 나타낼 적절한 지표는 무엇인지 설명하시오.",answer:"할 수 없다. 결과(폐손상) 여부로 먼저 환자와 대조군을 뽑았으므로 그 구성비는 모집단 위험이 아니다. 양 군의 이전 노출 오즈를 비교하는 오즈비를 사용하며, 분석에서는 매칭 설계를 고려한다.",rubric:["결과로 먼저 선정","18/139를 위험으로 해석 불가","오즈비"]},
  "94": {title:"전체 효과와 하위군",source:"RECOVERY, Figure 2 (PDF 7쪽)",url:"https://pmc.ncbi.nlm.nih.gov/articles/PMC7383595/",prompt:"전체 28일 사망률은 덱사메타손군 22.9%, 일반 치료군 25.7%였다. 그림에서 배정 시점 호흡 보조 수준에 따라 효과 양상이 어떻게 달랐는지 쓰고, 전체 사망 결과를 모든 하위군에 그대로 적용하면 안 되는 이유를 설명하시오.",answer:"침습적 기계환기군 및 산소만 투여받던 군에서는 사망률이 낮았지만, 호흡 보조가 없던 군에서는 감소가 입증되지 않았다. 전체 평균 효과는 모든 하위군이 같은 효과를 보였다는 뜻이 아니며, 군별 추정치·신뢰구간과 상호작용 근거를 본다.",rubric:["기계환기·산소군","호흡 보조 없음: 감소 미입증","전체 효과 ≠ 하위군 효과"]},
  "98": {title:"이득과 위해를 동시에 읽기",source:"WHI 호르몬 병용 시험, 질환별 HR 및 절대 발생 차이",url:"https://jamanetwork.com/journals/jama/fullarticle/195120",prompt:"병용요법군의 뇌졸중 HR은 1.41(명목 95% CI 1.07–1.85), 고관절 골절 HR은 0.66(0.45–0.98)이었다. 두 결과의 방향을 각각 설명하고, 41%와 34%를 단순히 빼서 순위해(이득과 위해를 합쳐 판단한 값)를 구할 수 없는 이유를 쓰시오.",answer:"위약군 대비 뇌졸중의 추정 순간위험은 높았고 고관절 골절은 낮았다. 두 수치는 결과별 상대 지표이며 사건의 기저 발생률과 임상적 무게가 다르므로 빼면 순위해가 되지 않는다. 절대 사건 차이와 결과별 중요도 등을 함께 살핀다.",rubric:["뇌졸중 증가·골절 감소","서로 다른 결과의 상대 지표","절대 차이/임상 중요도"]},
  "159": {title:"I²와 효과 크기",source:"Higgins 등, Figure 2 (PDF 2쪽)",url:"",prompt:"그림처럼 연구별 효과와 신뢰구간을 제시한 숲그림에서 I²가 크게 나타났다. I²가 뜻하는 바를 쓰고, 이를 ‘환자의 대부분에서 치료 효과가 다르다’고 해석할 수 없는 이유를 설명하시오.",answer:"I²는 연구별 효과 추정값의 전체 변동 가운데 표본오차만으로 설명되기 어려운 이질성의 비중을 추정한 값이다. 환자별 치료 반응을 세는 지표도, 통합 효과 크기를 나타내는 지표도 아니다. 개별 연구의 대상·방법 차이와 효과 추정 구간을 함께 본다.",rubric:["연구 간 이질성","표본오차와 구별","환자 비율이나 통합 효과가 아님"]},
  "90": {title:"관찰 발생률과 보정 HR",source:"Hwangbo 등, Table 및 Figure 1 (Figure 1은 PDF 4쪽)",url:"https://jamanetwork.com/journals/jamaoncology/fullarticle/2683640",prompt:"당뇨병 발생률은 암 발생 후 관찰시간에서 1,000인년당 17.4건, 암 발생 전 또는 암이 발생하지 않은 관찰시간에서는 7.5건이었다. 두 발생률의 단순 비를 구하고, 보정 HR 1.35와 다른 이유 및 인과 해석의 한계를 쓰시오.",answer:"17.4÷7.5≈2.32이다. 이 값은 사건 수/인년의 단순 비다. HR 1.35는 시간 경과와 공변량을 반영한 모형에서 얻은 두 집단의 순간위험 비이므로 직접 대체할 수 없다. 관찰연구라 잔여 교란이나 진단 빈도 차이 등이 남아 인과를 확정할 수 없다.",rubric:["약 2.32","단순 인년 발생률비 ≠ 보정 HR","잔여 교란 또는 진단 기회 차이"]}
  ,"w04": {title:"ROC의 한 점과 AUC 구별",source:"Bewick 등, Tables 2–3 및 5",url:"https://pmc.ncbi.nlm.nih.gov/articles/PMC1065080/",prompt:"젖산 기준치 >1.5에서 사건군 126명 중 81명, 비사건군 1,265명 중 591명이 양성이다. 이때 ROC 좌표(가로축, 세로축)를 구하고, Table 5의 AUC 0.640과 무엇이 다른지 한 문장으로 설명하시오.",answer:"가로축은 위양성률 591÷1265≈0.467, 세로축은 민감도 81÷126≈0.643이므로 (0.467, 0.643)이다. 이 점은 기준치 하나에서의 결과이고 AUC 0.640은 가능한 기준치 전체를 따라 그린 ROC 곡선 아래 면적이다.",rubric:["가로축 위양성률 0.467","세로축 민감도 0.643","단일 기준치 점과 곡선 전체 면적 구별"]}
};

function paperPractice(key){
 const e=PAPER_EXAMPLES[key];if(!e)return '';
 return '<section class="auditbox" id="paperPractice"><h3>[족보 스타일 예제] '+esc(e.title)+'</h3>'+
 '<p class="src">23학번 기말 복원 문항의 형식을 참고해 만든 새 예제 · '+(e.url?'<a href="'+esc(e.url)+'" target="_blank" rel="noopener noreferrer">'+esc(e.source)+'</a>':esc(e.source))+'</p>'+
 '<p>'+esc(e.prompt)+'</p><details><summary>모범답안·채점 포인트 보기</summary><p>'+esc(e.answer)+'</p>'+
 '<ul>'+e.rubric.map(r=>'<li>'+esc(r)+'</li>').join('')+'</ul></details></section>';
}
function paperPracticeNav(articles){
 const links=articles.flatMap((a,j)=>PAPER_EXAMPLES[a.id]?['<button type="button" data-paper-practice="'+j+'">'+esc(PAPER_EXAMPLES[a.id].title)+'</button>']:[]);
 return links.length?'<div class="tools" aria-label="이 주차 논문 연습문제"><span>예제 바로가기</span>'+links.join('')+'</div>':'';
}
function studentPaperNotes(books){
 const condensed=books.filter(b=>b.label==='논문정리');
 const notes=condensed.length?condensed:books.filter(b=>b.label==='섭노'&&!/수업자료|강의안/.test(b.title));
 const label=condensed.length?'동기 논문 정리본':'동기 섭노 원본';
 if(!notes.length)return '<p class="src">확인된 동기 정리본이 없습니다.</p>';
 const count=notes.reduce((sum,b)=>sum+b.pages.length,0);
 return '<details class="auditbox"><summary>'+label+' 전체 · '+count+'쪽 펼치기</summary>'+
  '<p class="src">'+(condensed.length?'동기들이 만든 원본 그대로':'별도 동기 논문 정리본이 확인되지 않아 해당 주차 섭노 원본을 제공합니다')+' · 클릭하면 확대됩니다.</p>'+
  notes.map(b=>'<section class="sourcebook"><h3>'+esc(b.title)+'</h3>'+
   b.pages.map(p=>'<figure>'+img(p.img,b.title+' · PDF '+p.p+'쪽','sourcepage')+
    '<figcaption>'+label+' · PDF '+p.p+'쪽 / '+b.pages.length+'쪽</figcaption></figure>').join('')+'</section>').join('')+'</details>';
}
const paperAdditions={"75":["박출률이 낮은 심부전 환자에게 기존 치료에 디지톡신 또는 위약을 더한 무작위시험이다.","사망 또는 심부전 악화로 첫 입원한 복합 사건은 39.5% 대 44.1%였다(HR 0.82, 95% CI 0.69–0.98).","복합 결과가 감소했다고 사망과 입원이 각각 감소했다고 쓸 수는 없다. HR 0.82도 18%p 감소가 아니다.","https://www.nejm.org/doi/full/10.1056/NEJMoa2415471"],"94":["입원 COVID-19 환자에서 덱사메타손과 통상치료를 무작위로 비교해 28일 사망을 평가했다.","28일 사망은 22.9% 대 25.7%였다. 연령 보정 비율비는 0.83(95% CI 0.75–0.93)이었다.","전체 결과와 산소·환기 지원 여부별 결과는 다르다. ‘한 하위군에서만 유의’하다는 사실만으로 하위군 효과 차이를 결론내리지 않는다.","https://www.nejm.org/doi/10.1056/NEJMoa2021436"]};
const paperReadingTips={"46":"STROBE는 보고 지침이다. 체크리스트를 채웠다고 편향이 없거나 연구 질이 높아지는 건 아니다.","48":"이 자료는 새 증후군의 양상을 묘사하는 데 강하지만, 비교군이 없으므로 노출의 상대위험을 계산할 수 없다.","49":"환자–대조군 연구에서는 환자 수와 대조군 수를 연구자가 정한다. 모집 인원으로 발생 위험을 산출하지 않는다.","51":"국가 단위의 초콜릿 소비와 수상자 수가 함께 움직여도 개인이 초콜릿을 먹으면 인지 기능이 오른다고 결론 낼 수 없다.","53":"금연 연령별 생존곡선을 볼 때 기저 위험과 당시 영국 남성 의사 집단이라는 적용 범위를 확인한다.","62":"사례 보고는 이상 신호를 포착하기 좋지만, 노출된 임신 전체를 모르므로 발생률을 계산할 수 없다.","68":"A군 p<0.05, B군 p>0.05가 주어져도 A와 B의 효과 차이는 직접 검정해야 한다.","72":"일차 평가변수가 유의하지 않으면 이차 결과가 사전 지정됐는지, 다중검정을 조정했는지 확인한다.","77":"p=0.03의 의미를 귀무가설과 모형을 명시해 한 문장으로 써 보고, 가설이 참일 확률이라는 설명과 구별한다.","95":"심실 조기수축이 줄었다는 대리지표와 실제 사망이 늘었다는 환자 결과가 충돌한다. 결론은 후자를 우선한다.","98":"골절 이득과 심혈관 위해를 서로 다른 결과로 적고, 절대 발생률과 추적 기간이 같을 때만 절대 차이를 비교한다.","101":"사건이 적을 때 이득 때문에 일찍 멈추면 처음 관찰한 효과 크기가 과장될 수 있다.","109":"배정 은폐는 등록 전에 다음 군을 못 알게 하는 것, 눈가림은 배정 뒤 실제 처치를 모르게 하는 것이다.","116":"유병률이 높은 결과에서는 OR이 PR보다 1에서 더 멀 수 있다. 1.8을 곧바로 ‘유병률 1.8배’라고 쓰지 않는다.","118":"통합 결과는 전체 평균 효과다. 하위군 간 효과 차이는 신뢰구간의 겹침만 보지 말고 상호작용을 읽는다.","157":"‘차이를 못 찾음’과 ‘의미 있는 차이가 없음을 보임’을 신뢰구간 폭으로 구분한다.","159":"I²가 낮아도 임상적 차이가 없다는 뜻은 아니고, 높아도 통합 효과가 자동으로 무효는 아니다.","160":"깔때기 그림이 비대칭이라고 곧바로 출판 편향이 입증되지는 않는다. 작은 연구의 대상·설계 차이도 살핀다."};
function paperStudySupplement(a,w){
 if(![5,6,9].includes(w))return '';
 const special=paperAdditions[a.id], tip=paperReadingTips[a.id];
 const rows=[['연구 개요',special?.[0]??a.ko?.intro],['Discussion · 해석과 한계',special?.[2]??a.ko?.d],['핵심 결과·근거',special?.[1]??a.ko?.r],['시험에서 구분할 점',tip]];
 return '<section class="auditbox"><h3>[AI 보충] 논문 정리</h3>'+
 rows.filter(([,v])=>v).map(([k,v])=>'<h4>'+k+'</h4><p>'+esc(v)+'</p>').join('')+
 (special?'<p class="src"><a href="'+esc(special[3])+'" target="_blank" rel="noopener noreferrer">원문 출처</a></p>':'<p class="src">근거: 아래 논문 원문 및 수업 자료. 확인되지 않은 수치는 추가하지 않았습니다.</p>')+'</section>';
}
function paperQuick(a){
 const malaria=a.title==='Permethrin-Treated Baby Wraps for the Prevention of Malaria';
 const what=malaria?'우간다에서 모자 400쌍을 무작위로 나눠, 퍼메트린 처리 아기 포대기와 대조 포대기를 24주간 비교했다.':a.ko?.intro;
 const result=malaria?'임상 말라리아 발생률은 100인주당 처리군 0.73건, 대조군 2.14건이었다(발생률비 0.34, 95% 신뢰구간 0.23–0.51).':a.ko?.r;
 const why=malaria?'같은 아이가 여러 번 걸릴 수 있어, 이 결과는 걸린 아이의 비율이 아니라 관찰시간당 사건 수의 비교다.':a.ko?.d;
 return '<section class="auditbox" aria-label="논문 한눈 요약"><h3>논문 한눈 요약</h3>'+
  (what?'<p><strong>무엇을 연구했나</strong> · '+esc(what)+'</p>':'')+
  (result?'<p><strong>'+(malaria?'핵심 결과':'결과·표에서 볼 점')+'</strong> · '+esc(result)+'</p>':'')+
  (why?'<p><strong>해석할 때</strong> · '+esc(why)+'</p>':'')+
  (malaria?'<p class="src"><a href="https://www.nejm.org/doi/full/10.1056/NEJMoa2501628" target="_blank" rel="noopener noreferrer">NEJM 원문 · 표 2</a></p>':'')+'</section>';
}
function papers(){
 const arr=data.articles,a=arr[article];if(!a){$('#view').innerHTML=studentPaperNotes(data.books)+'<p>수업에서 다룬 논문의 출처를 확인 중입니다.</p>';return}
 const ref=a.pages.filter(p=>p.tags.length),highlight=a.evidence;
 $('#view').innerHTML=`${studentPaperNotes(data.books)}${paperPracticeNav(arr)}<div class="switch"><button data-paper-step="-1" ${article===0?'disabled':''}>← 앞 논문</button><select id="paperSel" aria-label="논문 선택">${arr.map((v,j)=>`<option value="${j}" ${article===j?'selected':''}>${j+1} / ${arr.length} · ${esc(v.title)}</option>`).join('')}</select><button data-paper-step="1" ${article===arr.length-1?'disabled':''}>다음 논문 →</button></div><article class="paper">${[5,6,9].includes(week)?paperStudySupplement(a,week):paperQuick(a)}<div class="paperTop"><figure>${img(a.cover,a.title+' · 원본 PDF 첫 페이지','paperPage')}<figcaption>원본 PDF 1쪽 전체 · 클릭하여 확대</figcaption><div class="tools"><button data-action="copy">이미지 복사</button><a class="button" href="${esc(a.cover)}" download="${esc(a.title.replace(/[^\w가-힣 -]/g,'').slice(0,90))}.png">PNG 저장</a></div></figure><div><span class="over">연구 소개</span><h2>${esc(a.title)}</h2>${paperField(a,'intro')}<p class="src">${esc(a.file)}</p><p class="src">${esc(a.source)}</p></div></div>${paperPractice(a.id)}<section><h3>Discussion · 해석과 한계</h3>${paperField(a,'d')}</section><section><h3>Results · 관찰값과 근거</h3>${paperField(a,'r')}<p class="src">쪽 표시는 PDF 파일 첫 장부터 센 번호입니다. 저널 인쇄 쪽번호는 원본 이미지의 머리말·꼬리말에서 확인할 수 있습니다.</p><h3>수업에서 짚은 원자료</h3>${sourcesGrid(highlight)}${ref.length?`<details open><summary>원문 표·그림이 있는 페이지 (${ref.length})</summary>${sourcesGrid(ref)}</details>`:''}<details><summary>논문 원문 전체 · ${a.pages.length}쪽</summary><select id="origSel" aria-label="원문 PDF 쪽">${a.pages.map(p=>`<option value="${p.p-1}">PDF ${p.p}쪽</option>`).join('')}</select><div id="origPage">${img(a.pages[0].img,'논문 PDF 1쪽','sourcepage')}</div></details></section></article>${data.missing?.length?`<details class="auditbox"><summary>원본 PDF 미확인 문헌 (${data.missing.length})</summary><ul>${data.missing.map(x=>'<li>'+esc(x)+'</li>').join('')}</ul></details>`:''}`;
}
function qcard(q){
 const ans=state.answers[q.id]||{},grade=ans.grade,graded=['right','wrong','review'].includes(grade),val=ans.value??'';
 let field='';
 if(q.type==='mc')field=`<fieldset class="answers"><legend>선지 선택</legend>${[1,2,3,4,5].slice(0,q.choices||5).map((n,i)=>`<label><input type="radio" name="${q.id}" data-draft="${q.id}" value="${n}" ${String(val)===String(n)?'checked':''}>${q.id[0]==='l'?String.fromCharCode(65+i):'①②③④⑤'[i]}</label>`).join('')}</fieldset>`;
 else if(q.type==='num')field=`<label>${q.id==='s13'?'군당 인원':'숫자 답안'} <input type="number" step="any" data-draft="${q.id}" value="${esc(val)}"></label>`;
 else field=`<label>내 풀이<textarea data-draft="${q.id}">${esc(val)}</textarea></label>`;
 return `<article class="qcard" id="q-${q.id}"><div class="src">${esc(q.source)}${q.partial?' · 부분 복원':''}</div><h3>${esc(q.label)}</h3>${q.shared?`<p class="quoted">${esc(q.shared)}</p>`:''}<p class="prompt">${esc(q.text)}</p>${img(q.img,q.label+' 원본 자료','examImg')}${field}<div class="tools"><button class="action" data-grade="${q.id}">${q.type==='hold'?'풀이 저장':q.type==='self'?'자가채점 기준 보기':'채점'}</button></div>${graded?`<div class="feedback ${grade==='wrong'?'bad':''}"><b>${{right:'정답',wrong:'다시 풀 문제',review:'자가채점'}[grade]}</b><p>${q.type==='mc'?'기준 선지 '+(q.id[0]==='l'?String.fromCharCode(64+Number(q.answer)):q.answer+'번'):esc(q.answer)}</p>${q.explanation?'<p>'+esc(q.explanation)+'</p>':''}${img(q.explainImg,'원본 풀이·복원 근거','examImg')}${q.type==='self'?`<div class="tools"><button data-self="right" data-id="${q.id}">맞았어요</button><button data-self="wrong" data-id="${q.id}">다시 풀기 표시</button></div>`:''}</div>`:grade==='hold'?'<p class="feedback">풀이를 저장했습니다. 정답 근거 또는 발문이 불완전해 판정을 보류합니다.</p>':''}</article>`;
}
function questions(){
 let qs=[...data.exam,...data.quiz];const wrong=qs.filter(q=>(state.answers[q.id]?.missed||state.answers[q.id]?.grade==='wrong'));
 if(filter==='wrong')qs=wrong;else if(filter==='exam')qs=data.exam;else if(filter==='quiz')qs=data.quiz;
 $('#view').innerHTML=`<div class="tools">${[['all','전체'],['exam','23학번 기출'],['quiz','강의안·AI 퀴즈'],['wrong','오답 '+wrong.length]].map(([id,t])=>`<button data-filter="${id}" class="${id===filter?'on':''}">${t}</button>`).join('')}</div>${filter==='wrong'&&wrong.length?'<p><button data-action="retryWrong">해설을 가리고 오답 다시 풀기</button></p>':''}<div id="qlist">${qs.length?qs.map(qcard).join(''):'<p class="panel">저장된 오답이 없습니다.</p>'}</div>`;
}
function qById(id){return [...data.exam,...data.quiz].find(q=>q.id===id)}
function grade(id){
 const q=qById(id),a=state.answers[id]||{};
 if(!String(a.value??'').trim()){notice('답안을 먼저 입력해 주세요.');return}
 a.grade=q.type==='hold'?'hold':q.type==='self'?'review':Number(a.value)===Number(q.answer)?'right':'wrong';if(a.grade==='wrong')a.missed=true;if(a.grade==='right')a.missed=false;state.answers[id]=a;persist();refreshQ(id);
}
function refreshQ(id){updateQuestionCount();const node=document.getElementById('q-'+id);if(filter==='wrong')questions();else if(node)node.outerHTML=qcard(qById(id));const btn=document.querySelector('[data-filter="wrong"]');if(btn)btn.textContent='오답 '+Object.values(state.answers).filter(a=>a.missed||a.grade==='wrong').length}
function noteAudit(d){
 const noteList=d.slides.flatMap((s,i)=>s.notes.length?[`<li><button data-audit-slide="${i}" data-week="${d.meta.w}">${i+1}. ${esc(s.title)}</button><small> ${s.notes.map(n=>src(n.file,n.p)).join(' · ')}</small></li>`]:[]);
 return `<details><summary>슬라이드별 섭노 대응 · ${noteList.length}개 화면</summary><ol class="audit-items">${noteList.join('')}</ol></details><details><summary>파일별 섭노·수업 자료 항목</summary>${d.books.map((b,idx)=>`<details><summary>${esc(b.title)} · ${b.pages.length}쪽</summary><ol class="audit-items">${b.pages.map((p,j)=>`<li><button data-audit-book="${idx}" data-page="${j}" data-week="${d.meta.w}">PDF ${p.p}쪽 · ${esc(p.title.trim()||'원본 페이지')}</button></li>`).join('')}</ol></details>`).join('')}</details>`;
}
function audit(){
 const all=catalog.weeks;
 $('#main').innerHTML=`<div class="weekhead"><span class="eyebrow">의과학연구 2–2</span><h1>자료 검수표</h1><p><a class="button" href="review/audit-974.html">최신 강의안 974쪽 검수표</a></p><p><a class="button" href="review/report.html">쪽별 설명 대조 및 실행 결과</a></p><p>원본 PDF 쪽수, 화면에 열리는 자료, 복원 상태를 구분했습니다.</p></div><div class="auditbox"><h2>포함</h2><div class="auditScroll"><table><thead><tr><th>주차</th><th>강의안 원본 / 화면</th><th>섭노 원본 쪽</th><th>기출 수록 (부분 포함)</th><th>논문 카드</th><th>논문정리 쪽</th></tr></thead><tbody>${all.map(m=>`<tr><td><a href="${path(m.w)}">${m.w}주차</a></td><td>${m.original||'미확인'} / ${m.slides}</td><td>${m.notes}</td><td>${m.exams} (${m.partial})</td><td>${m.papers}</td><td>${m.summary}</td></tr>`).join('')}</tbody></table></div><p>2주차는 9월 22일자 원본 강의안 전체를 PDF 순서로 수록했습니다. 섭노 개수의 단위는 원본 페이지입니다. 강조·예시·손글씨는 ‘섭노·정리’에서 원래 위치와 색으로 확인할 수 있습니다. 기출은 발문 전체가 사라진 문항을 제외하고 셌습니다.</p></div><div class="auditbox"><h2>주차별 원본 대조</h2><p>항목을 열면 파일명, 섭노 쪽과 연결된 강의 화면, 기출 번호와 논문별 표·그림 위치를 볼 수 있습니다.</p>${all.map(m=>`<details data-audit="${m.w}"><summary>${m.w}주차 · ${esc(m.title)}</summary><div></div></details>`).join('')}</div><div class="auditbox"><h2>출처 미확인</h2><p>9주차 재시 객관 13번은 이중차분법 기출 원문만 확인되며 강의 쪽은 미확인입니다. WHI 관련 3문항은 8·9주차에 함께 수록했습니다. ‘(1)’ 대신 사용자가 선택한 직전 최종본을 4주차의 기준으로 삼았습니다. 전체 제작 명세와 FILE_MAP 원본은 확인되지 않았습니다.</p><p>섭노 표지의 ‘4주차’와 본문의 일부 번호 차이는 원문에 남겨 두고, 삽입된 슬라이드 그림과 대조해 해설을 연결했습니다. 13주차 섭노는 ‘25학번 서브노트 보충’ 파일을 사용했습니다.</p><p>다음 문헌은 강의안·섭노 인용 위치만 확인되어 개별 카드 수에서 제외했습니다.</p><ul>${all.flatMap(m=>(m.missing||[]).map(x=>'<li>'+m.w+'주차 · '+esc(x)+'</li>')).join('')}</ul><p>8주차 CONSORT 2025는 수업 합본의 흐름도·체크리스트와 대조하고 같은 DOI의 BMJ 발행처 PDF로 첫 페이지를 확보했습니다. 강의 중 언급 여부가 확인되지 않은 폴더 내 참고문헌은 논문 수에서 제외했습니다.</p></div><div class="auditbox"><h2>미복원</h2><p>23학번 기말 2·4·5·6·10·11·13·17·18·19·22·31·32·38·43·47·48·54·59·60·64·66번은 번호가 없거나 발문을 복원할 수 없습니다. 일부 선지·수치만 빠진 문항은 해당 주차에 원본 표기를 남겼습니다. 정답 근거가 불충분한 문항에는 자동 점수를 부여하지 않습니다.</p></div><div class="auditbox"><h2>범위 밖 및 통합 근거</h2><p>7주차 독립 강의 원본이나 다른 범위를 명시한 공식 공지를 찾지 못해 독립 페이지를 두지 않았습니다. 11주차 섭노·논문정리는 10주차 강의안 후반과 이어집니다. 12주차는 원본 146쪽을 모두 싣고 수업이 진행된 1–80쪽과 이후 보충을 구분했습니다. 13주차의 전년도 14주차 논문정리는 보충 출처를 표시했습니다.</p><p>기말 33–50번 중 복원된 국어·영어 논문 문장 문항은 제공된 주차 강의안과 대응되지 않아 범위 밖으로 분류했습니다.</p></div>`;
}
document.addEventListener('toggle',async e=>{
 const node=e.target;if(!node.matches?.('details[data-audit]')||!node.open||node.dataset.loaded)return;
 try{const w=+node.dataset.audit,d=cache.get(w)||await (await fetch('data/w'+pad(w)+'.json')).json();cache.set(w,d);const p=d.articles;
 node.querySelector('div').innerHTML=`<p><b>강의안</b> ${[...new Set(d.slides.map(s=>fileName(s.file)))].map(esc).join(' · ')}</p><p><b>섭노·논문정리</b><br>${d.books.map(b=>esc(b.title)+' ('+b.pages.length+'쪽)').join('<br>')}</p>${noteAudit(d)}<p><b>기출</b> ${d.exam.map(q=>esc(q.label)+(q.partial?' [부분]':'')).join(', ')}</p><p><b>표·그림과 출처</b></p>${w===4?'<p>Bewick Fig. 1·3 및 Tables 1–6, Aminsharifi Fig. 1·Tables 2–3, Monaghan Tables 2–3. 상세 비교는 논문 탭에 있습니다.</p>':p.map(a=>`<p>${esc(a.title)}<br><span class="src">${esc(a.source)}<br>${a.pages.filter(x=>x.tags.length).map(x=>'PDF '+x.p+'쪽 '+esc(x.tags.join(', '))).join(' · ')||'원문 전체 보기와 수업 자료에서 대조'}</span></p>`).join('')}`;node.dataset.loaded='yes'
 }catch{node.querySelector('div').textContent='자료를 불러오지 못했습니다.'}
},true);
function dialog(title,html){$('#modalTitle').textContent=title;$('#modalBody').innerHTML=html;if(!$('#modal').open)$('#modal').showModal()}
function progress(){
 dialog('진도 관리',`<p>이 주소에서 읽은 화면, 선택한 주차별 탭, 작성한 답안과 오답을 저장합니다. 예전 4주차 HTML의 기록은 원래 주소에 남습니다.</p><div class="tools"><button data-action="export">진도 JSON 내보내기</button><label class="button">진도 JSON 가져오기<input type="file" id="importFile" accept="application/json,.json" hidden></label></div><p id="importMsg" role="status"></p><details><summary>내 컴퓨터에서 실행</summary>${location.pathname.startsWith('/final/')?'<p><a class="button" href="../med-final-offline.zip" download>오프라인 사이트 ZIP 저장</a></p>':''}<p>수정본의 index.html이 있는 폴더에서 <code>python -m http.server 3001 --bind 127.0.0.1</code>을 실행한 뒤 브라우저에서 <code>http://127.0.0.1:3001/</code>을 엽니다. 진도는 위의 JSON 파일로 옮길 수 있습니다.</p></details>`);
}
const allowedKeys=()=>[...catalog.weeks.map(m=>key(m.w)),oldKey];
function downloadState(){
 const entries=Object.fromEntries(allowedKeys().map(k=>[k,read(k)]).filter(([,v])=>v));const blob=new Blob([JSON.stringify({format:'med-final-progress',version:1,entries},null,2)],{type:'application/json'}),url=URL.createObjectURL(blob),a=document.createElement('a');a.href=url;a.download='의과연_기말_진도.json';a.click();setTimeout(()=>URL.revokeObjectURL(url),3000)
}
const object=v=>v!==null&&typeof v==='object'&&!Array.isArray(v);
async function importState(file){
 const msg=$('#importMsg');if(!file)return;
 try{
  if(file.size>5e6)throw Error();const j=JSON.parse(await file.text()),keys=allowedKeys();if(j.format!=='med-final-progress'||j.version!==1||!object(j.entries)||!Object.keys(j.entries).length)throw Error();
  for(const [k,s] of Object.entries(j.entries)){
   if(!keys.includes(k)||!object(s)||!object(s.answers)||Object.keys(s.answers).some(id=>!(/^[\w-]{1,65}$/.test(id))||['__proto__','prototype','constructor'].includes(id))||JSON.stringify(s).match(/"(?:__proto__|constructor|prototype)"\s*:/))throw Error();
   if(k!==oldKey){if(!object(s.done)||!Number.isInteger(s.slide)||Object.keys(s.done).some(x=>!/^\d+$/.test(x)||typeof s.done[x]!=='boolean')||Object.values(s.answers).some(a=>!object(a)||!['string','number'].includes(typeof a.value)||a.grade&&!['right','wrong','hold','review'].includes(a.grade)))throw Error()}
   else if(!object(s.folds)||!['A','B','C','D','E'].includes(s.tab))throw Error();
  }
  if(!confirm('파일에 들어 있는 주차의 현재 기록을 가져온 기록으로 바꿀까요?'))return;
  for(const [k,v] of Object.entries(j.entries))write(k,restoreSlidePositions(k,v));
  $('#modal').close();await route();notice('진도와 답안을 복원했습니다.')
 }catch{msg.textContent='학습실에서 내보낸 유효한 진도 JSON 파일을 선택해 주세요.'}
}
function setSlide(i){state.slide=clamp(i,data.slides.length);state.readerOffset=0;persist();jumpToPage(state.slide)}
function setBook(i,p){book=clamp(i,data.books.length);sourcePage=clamp(p,data.books[book].pages.length);Object.assign(state,{book,sourcePage});persist();books()}
function setPaper(i){article=clamp(i,data.articles.length);state.article=article;persist();papers();window.scrollTo({top:0,behavior:"instant"})}
document.addEventListener('click',async e=>{
 const t=e.target.closest('button,a,img[data-zoom]');if(!t)return;
 if(t.hasAttribute('data-audit-slide')||t.hasAttribute('data-audit-book')){const w=+t.dataset.week,st=Object.assign(blank(),read(key(w))||{});if(t.hasAttribute('data-audit-slide')){st.slide=+t.dataset.auditSlide;st.readerOffset=0;st.tab='slides'}else{st.tab='books';st.book=+t.dataset.auditBook;st.sourcePage=+t.dataset.page}write(key(w),st);location.hash=path(w);return}
 if(t.id==='closeModal'){$('#modal').close();return}
 if(t.id==='progressBtn'){progress();return}
 if(t.dataset.zoom){dialog(t.alt,imgForDialog(t.dataset.zoom,t.alt));return}
 if(t.dataset.tab){if(tab==='slides')rememberReading();if(t.hasAttribute('data-origin-index')){state.slide=+t.dataset.originIndex;state.readerOffset=0;}tab=t.dataset.tab;state.tab=tab;persist();weekView();return}
 
 if(t.hasAttribute('data-book-step')){setBook(book,sourcePage+Number(t.dataset.bookStep));return}
 if(t.hasAttribute('data-paper-practice')){setPaper(Number(t.dataset.paperPractice));document.getElementById('paperPractice')?.scrollIntoView({block:'start'});return}
 if(t.hasAttribute('data-paper-step')){setPaper(article+Number(t.dataset.paperStep));return}
 if(t.dataset.filter){filter=t.dataset.filter;questions();return}
 if(t.dataset.grade){grade(t.dataset.grade);return}
 if(t.dataset.self){state.answers[t.dataset.id].grade=t.dataset.self;state.answers[t.dataset.id].missed=t.dataset.self==='wrong';persist();refreshQ(t.dataset.id);return}
 switch(t.dataset.action){
  case 'retryWrong':for(const a of Object.values(state.answers)){if(a.missed||a.grade==='wrong'){a.missed=true;a.value='';delete a.grade}}persist();questions();break;
  case 'retry':route();break;
  case 'done':{const i=Number(t.dataset.index);if(state.done[i])delete state.done[i];else state.done[i]=true;persist();chrome();$('#readCount').textContent='읽음 '+doneCount(week)+' / '+data.slides.length;t.setAttribute('aria-pressed',!!state.done[i]);t.textContent=state.done[i]?'✓ 읽음':'읽음 표시';break}
  case 'export':downloadState();break;
  case 'copy':try{const blob=fetch(data.articles[article].cover).then(async r=>{if(!r.ok)throw Error();return r.blob()});await navigator.clipboard.write([new ClipboardItem({'image/png':blob})]);notice('PNG 이미지를 복사했습니다.')}catch{notice('브라우저에서 복사를 허용하지 않습니다. PNG 저장을 이용하세요.')}break;
 }
});
function imgForDialog(url,alt){return `<img id="zoomImage" src="${esc(url)}" alt="${esc(alt)}" title="클릭하여 실제 크기 전환" tabindex="0">`}
$('#modalBody').addEventListener('click',e=>{if(e.target.id==='zoomImage')e.target.classList.toggle('full')});
$('#modal').addEventListener('click',e=>{if(e.target===$('#modal'))$('#modal').close()});
document.addEventListener('input',e=>{const t=e.target;if(!t.dataset.draft||!state)return;const id=t.dataset.draft,a=state.answers[id]||{};if(a.grade){delete a.grade;t.closest('.qcard').querySelector('.feedback')?.remove()}a.value=t.value;state.answers[id]=a;persist()});
document.addEventListener('change',e=>{const t=e.target;switch(t.id){case 'weekSelect':location.hash=t.value?path(+t.value):'#/';break;case 'slideSel':setSlide(+t.value);break;case 'sourceSel':setBook(book,+t.value);break;case 'bookSel':setBook(+t.value,0);break;case 'paperSel':setPaper(+t.value);break;case 'origSel':{const p=data.articles[article].pages[+t.value];$('#origPage').innerHTML=img(p.img,'원문 PDF '+p.p+'쪽','sourcepage');break}case 'importFile':importState(t.files[0]);break}});
window.addEventListener('hashchange',route);
(async()=>{try{const res=await fetch('data/catalog.json');if(!res.ok)throw Error();catalog=await res.json();await route()}catch{$('#main').textContent='학습 자료를 열 수 없습니다. 사이트 폴더를 로컬 서버로 실행해 주세요.'}})();

window.showPaperZoom=(url,title)=>{if(week===4&&url.startsWith("data:image/png;base64,"))dialog(title,imgForDialog(url,title))};
