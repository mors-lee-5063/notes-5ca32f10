(()=>{
const BEWICK = [ {c:">0",d:126,s:1265},{c:">1",d:114,s:996},{c:">1.5",d:81,s:591},{c:">2",d:58,s:329},{c:">3",d:37,s:131},{c:">5",d:19,s:27},{c:">25",d:0,s:0} ];
const BEW_D = 126, BEW_S = 1265;
function trapAUC(pts){ const p = pts.slice().sort((a,b) => a[0]-b[0] || a[1]-b[1]); let A = 0; for(let i=1;i<p.length;i++) A += (p[i][0]-p[i-1][0])*(p[i][1]+p[i-1][1])/2; return A; }
const metricsSketch = {
 se:["민감도",0,2,"질병 있음 열에서 양성인 사람을 세자."],
 sp:["특이도",3,1,"질병 없음 열에서 음성인 사람을 세자."],
 ppv:["PPV",0,1,"양성 행에서 실제로 병이 있는 사람을 세자."],
 npv:["NPV",3,2,"음성 행에서 실제로 병이 없는 사람을 세자."]
};
const cellNames=["TP","FP","FN","TN"],cellNumbers=[81,591,45,674];
function txt(x,y,s,cls=""){return `<text x="${x}" y="${y}" class="${cls}" text-anchor="middle">${esc(s)}</text>`}
function svg(h,label,inside){return `<svg class="sk-svg" viewBox="0 0 300 ${h}" role="img" aria-label="${esc(label)}">${inside}</svg>`}
function sketchBox(controls,graph,memo,source,details){
 return `<div class="box ai sketch">${controls}<div class="sk-figure">${graph}</div><p class="sk-memo">${memo}</p><span class="src">${esc(source)}</span><details><summary>자세히 보기</summary><div class="sk-detail">${details}</div></details></div>`;
}
function choose(label,options,selected,kind){
 return `<div class="sk-select"><label>${label} <select data-sk="${kind}">${Object.entries(options).map(([v,s])=>`<option value="${v}" ${v===selected?"selected":""}>${esc(s)}</option>`).join("")}</select></label></div>`;
}
function metricFig(key){
 const [label,num,other]=metricsSketch[key], total=cellNumbers[num]+cellNumbers[other], pct=(100*cellNumbers[num]/total).toFixed(1);
 const cx=i=>137+(i%2)*99,cy=i=>70+Math.floor(i/2)*62;
 let g=txt(137,21,"사망")+txt(236,21,"생존")+txt(37,74,"검사 +")+txt(37,136,"검사 −");
 for(let i=0;i<4;i++)g+=`<rect x="${cx(i)-47}" y="${cy(i)-28}" width="94" height="56" rx="3" fill="${i===num||i===other?'#d6ede8':'#f0f2f0'}"/>`+txt(cx(i),cy(i)-4,cellNames[i])+txt(cx(i),cy(i)+17,cellNumbers[i],"num");
 const vertical=num%2===other%2;
 g+=`<g data-oval="${(cx(num)+cx(other))/2},${(cy(num)+cy(other))/2},${vertical?99:202},${vertical?130:67},#686868"></g><g data-oval="${cx(num)},${cy(num)},68,52,#414141"></g>`;
 g+=txt(54,205,label+" =","num")+txt(138,191,cellNumbers[num],"num")+txt(138,222,total,"num")+txt(233,205,"= "+pct+"%","num");
 g+='<path d="M105 198 H171" stroke="#273c37" stroke-width="2"/><g data-oval="138,216,66,27,#686868"></g>';
 return svg(238,`${label} 분자 ${cellNames[num]} ${cellNumbers[num]}명, 분모 ${total}명`,g);
}
function metricSketch(a,page){
 const key=({6:"sp",8:"ppv",9:"npv",10:"ppv"})[page]||"se";
 return sketchBox(choose("지표",Object.fromEntries(Object.entries(metricsSketch).map(([k,v])=>[k,v[0]])),key,"metric"),metricFig(key),metricsSketch[key][3]+"<br>큰 원은 분모, 작은 원은 그중 분자.","강의안 p.4~10 · Bewick Table 1. 젖산 >1.5 mmol/L, 사망을 질병 있음에 대응.",a.html);
}
function rocFig(i){
 const coords=BEWICK.map(r=>[r.s/BEW_S,r.d/BEW_D]), px=x=>64+x*190, py=y=>223-y*190;
 const points=coords.map(([x,y])=>`${px(x)},${py(y)}`).join(" ");
 const [x,y]=coords[i];let g="";
 for(const n of [0,0.5,1]){
  g+=`<path d="M64 ${py(n)} H254 M${px(n)} 33 V223" stroke="#cbdad4" fill="none"/>`+txt(px(n),245,n)+txt(40,py(n)+5,n);
 }
 g+=`<polygon points="64,223 254,223 ${points}" fill="#69b3a2" opacity=".38"/><path d="M64 33 V223 H254" stroke="#264b45" fill="none"/><path d="M64 223 L254 33" stroke="#667b77" stroke-dasharray="4 4"/><polyline class="roc-line" points="${points}" fill="none" stroke="#00665a" stroke-width="3.5"/><circle class="moving-point" cx="${px(x)}" cy="${py(y)}" r="7" fill="#b6421f" stroke="white" stroke-width="2"/>`;
 g+=txt(82,20,"민감도")+txt(164,269,"1 − 특이도")+txt(173,195,`AUC ${trapAUC(coords).toFixed(3)}`,"num");
 return svg(280,"젖산 기준치에 따른 ROC, 고정된 곡선 아래 면적",g);
}
function rocMemo(i){const r=BEWICK[i];return `젖산 ${esc(r.c)} mmol/L → 점 (${(r.s/BEW_S).toFixed(2)}, ${(r.d/BEW_D).toFixed(2)}).<br>점을 옮겨도 색칠한 면적은 그대로!`;}
function rocSketch(a,page){
 const i=page===18?3:2; const control=`<label class="sk-range">젖산 기준치 <output>${esc(BEWICK[i].c)} mmol/L</output><input data-sk="roc" type="range" min="0" max="6" step="1" value="${i}"></label>`;
 return sketchBox(control,rocFig(i),rocMemo(i),"강의안 p.17~21 · Bewick Table 4의 7개 점을 사다리꼴로 적분",a.html);
}
function vennFig(mode){
 const parallel=mode.startsWith("p"), tn=mode.endsWith("tn");
 const label=(parallel?"병렬":"직렬")+" "+(tn?"특이도":"민감도"), tone="#8fd3ba";
 const intersections=`<defs><clipPath id="venn-a"><circle cx="113" cy="99" r="58"/></clipPath></defs>`;
 const rect=`<rect x="8" y="22" width="284" height="152" rx="9" fill="${tn?tone:'#fff'}" stroke="#455c55"/>`;
 const color=tn?"#fff":tone;
 let area=parallel?`<g fill="${color}"><circle cx="113" cy="99" r="58"/><circle cx="184" cy="99" r="58"/></g>`:`<circle cx="184" cy="99" r="58" fill="${color}" clip-path="url(#venn-a)"/>`;
 const formula=parallel?(tn?"SpA × SpB":"1 − (1 − SeA)(1 − SeB)"):(tn?"1 − (1 − SpA)(1 − SpB)":"SeA × SeB");
 return svg(230,label+"에서 세는 영역",intersections+rect+area+`<g data-oval="113,99,116,116,#5b5b5b"></g><g data-oval="184,99,116,116,#5b5b5b"></g>`+txt(100,104,"A+")+txt(200,104,"B+")+txt(150,193,(tn?"비환자 중 TN":"환자 중 TP")+" = 색칠한 영역")+txt(150,220,formula,"num"));
}
const vennNotes={ptp:"환자 중 한 검사라도 양성이면 TP.",stp:"환자 중 두 검사가 모두 양성이면 TP.",ptn:"비환자 중 두 검사가 모두 음성이어야 TN.",stn:"비환자 중 하나라도 음성이면 TN."};
function parallelSketch(c){return sketchBox(choose("세는 영역",{ptp:"병렬 · 민감도",stp:"직렬 · 민감도",ptn:"병렬 · 특이도",stn:"직렬 · 특이도"},"ptp","venn"),vennFig("ptp"),vennNotes.ptp+"<br>곱셈식은 질병 상태별 조건부 독립을 가정해요.","섭노 p.11 · 병렬·직렬 조합식은 강의안 외",c.html);}
function ink(root){
 root.querySelectorAll("[data-oval]").forEach(g=>{
  const [x,y,w,h,stroke]=g.dataset.oval.split(",");
  const canvas=rough.svg(g.ownerSVGElement);
  g.replaceChildren(canvas.ellipse(+x,+y,+w,+h,{stroke,strokeWidth:1.65,roughness:0.65,bowing:0.5,seed:23,preserveVertices:true}));
 });
}
function updateSketch(e){
 const ctrl=e.target.closest("[data-sk]"); if(!ctrl)return;
 const box=ctrl.closest(".sketch"), graph=box.querySelector(".sk-figure"), memo=box.querySelector(".sk-memo"), val=ctrl.value;
 if(ctrl.dataset.sk==="metric"){graph.innerHTML=metricFig(val);memo.innerHTML=metricsSketch[val][3]+"<br>큰 원은 분모, 작은 원은 그중 분자.";}
 if(ctrl.dataset.sk==="venn"){graph.innerHTML=vennFig(val);memo.innerHTML=vennNotes[val]+"<br>곱셈식은 질병 상태별 조건부 독립을 가정해요.";}
 if(ctrl.dataset.sk==="roc"){graph.innerHTML=rocFig(+val);memo.innerHTML=rocMemo(+val);box.querySelector("output").textContent=BEWICK[val].c+" mmol/L";}
 ink(graph);
}
document.addEventListener("input",updateSketch);
window.worksheetSketch=(p)=>{
 const details={html:"민감도·특이도는 질병 상태, 예측도는 검사 결과로 분모를 정합니다. 같은 사람도 지표마다 분모에 포함되는지가 다릅니다."};
 let block=p>=4&&p<=10?metricSketch(details,p):p>=17&&p<=22?rocSketch({html:"이 그림의 면적은 Bewick Table 4의 일곱 점을 이은 사다리꼴 근사입니다. 원문에 보고된 젖산 AUC와 구분해 읽으세요."},p):"";
 if(p===5||p===6)block+="<details><summary>강의안 밖 · 병렬·직렬 조합</summary>"+parallelSketch({html:"독립 가정은 질병이 있는 사람 안에서, 그리고 질병이 없는 사람 안에서 각각 필요합니다. 같은 검사를 반복하면 조건부 의존이 생길 수 있습니다."})+"</details>";
 return block;
};window.worksheetInk=ink;})();