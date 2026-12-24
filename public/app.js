// 방문자 화면에서 난 오류를 관리자 화면의 '최근 오류'로 보낸다 (페이지당 3개까지)
(function(){let sent=0;
  const report=(msg,src,line)=>{if(sent>=3||!msg)return;sent++;
    try{fetch("/api/errors",{method:"POST",keepalive:true,headers:{"content-type":"application/json"},body:JSON.stringify({msg:String(msg).slice(0,300),src:String(src||"").replace(location.origin,"").slice(0,120),line:line||0,path:location.pathname+location.hash})}).catch(()=>{})}catch(e){}};
  window.addEventListener("error",e=>{if(e.filename&&!e.filename.startsWith(location.origin))return;report(e.message,e.filename,e.lineno)});
  window.addEventListener("unhandledrejection",e=>{const r=e.reason;report(r&&r.message||String(r),r&&r.stack&&r.stack.split("\n")[1],0)});
})();
{
const CATS=["한식", "중식", "일식", "양식", "분식", "아시안", "고기", "패스트푸드", "해산물", "해장", "야식·술안주", "건강식", "디저트·카페"];
const ALG={egg:"계란",milk:"우유",buckwheat:"메밀",peanut:"땅콩",nut:"견과류",soy:"대두",wheat:"밀",crustacean:"새우·게",fish:"생선",shellfish:"조개·굴",squid:"오징어·문어",pork:"돼지고기",beef:"쇠고기",chicken:"닭고기",tomato:"토마토"};
const DIS={cilantro:"고수",cucumber:"오이",mushroom:"버섯",offal:"내장·순대",raw:"날것(회·육회)"};
const MOODS={soup:"국물",spicy:"매운",light:"가볍게",hearty:"든든하게",rice:"밥",noodle:"면",sweet:"달달하게"};

const COLS=["#d7261e","#ffc21a","#1b1512","#f06a3c","#fff2c2","#8a1a14"];
const TXT={"#d7261e":"#fff","#ffc21a":"#1b1512","#1b1512":"#ffc21a","#f06a3c":"#1b1512","#fff2c2":"#1b1512","#8a1a14":"#fff"};
const KEY="todays-menu-v1";
let st={free:[],cats:[],moods:[],alg:[],dis:[],strict:false,side:false,snack:false,skip:true,hist:[],mine:[]};
try{Object.assign(st,JSON.parse(localStorage.getItem(KEY)||"{}"))}catch(e){}
if(!Array.isArray(st.alg))st.alg=[];
if(!Array.isArray(st.dis))st.dis=[];
if(!st.hist.length){const d=Date.now(),D=864e5;st.hist=[{n:"김치찌개",t:d-D},{n:"짜장면",t:d-2*D},{n:"샐러드",t:d-5*D}];st.sample=true}
const save=()=>{try{localStorage.setItem(KEY,JSON.stringify(st))}catch(e){}};
const esc=s=>String(s).replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
const $=id=>document.getElementById(id);
const cl=c=>Array.isArray(c)?c:[c];
st.mine=st.mine.map(m=>({n:m.n,c:cl(m.c)}));
let MENUS=[],loaded=false;
const all=()=>MENUS.concat(st.mine.map(m=>({n:m.n,c:m.c,t:[],a:[],s:[],d:[],k:"meal",p:[],mine:true})));
// 오늘 패스한 메뉴: '이거 말고 다시'로 뺀 메뉴는 그날 하루 후보에서 빠진다
const today=()=>new Date().toDateString();
if(!st.pass||st.pass.d!==today()||!Array.isArray(st.pass.n))st.pass={d:today(),n:[]};
const passed=()=>{if(st.pass.d!==today())st.pass={d:today(),n:[]};return st.pass.n};
const recent=()=>{const lim=Date.now()-3*864e5;return new Set(st.hist.filter(h=>h.t>lim).map(h=>h.n))};
const KIND={meal:"식사",side:"곁들이·안주",snack:"간식·디저트"};
const kindOk=m=>{const k=m.k||"meal";return k==="meal"||(k==="side"&&(st.side||st.cats.includes("야식·술안주")))||(k==="snack"&&(st.snack||st.cats.includes("디저트·카페")))};
const safe=m=>!(st.alg.length&&(st.strict?m.a.concat(m.s):m.a).some(x=>st.alg.includes(x)))&&!(st.dis.length&&m.d.some(x=>st.dis.includes(x)));
function pairs(m){return (m.p||[]).map(n=>MENUS.find(x=>x.n===n)).filter(x=>x&&safe(x)).map(x=>x.n)}
function pool(){
  const r=st.skip?recent():new Set(),pset=new Set(passed());
  let p=all().filter(m=>(!st.cats.length||m.c.some(c=>st.cats.includes(c)))&&!r.has(m.n)&&!pset.has(m.n)&&kindOk(m)&&safe(m));
  if(st.moods.length){const q=p.filter(m=>m.mine||st.moods.every(x=>m.t.includes(x)));p=q}
  return p;
}
let items=[],angle=0,spinning=false,current=null;
const cv=$("wheel"),cx=cv.getContext("2d");
function draw(){drawWheel(cx,items,angle,loaded?"조건에 맞는 메뉴가 없어요":"메뉴를 불러오는 중…")}
function drawWheel(cx,items,angle,msg){
  const S=1000,R=480,c=S/2;cx.clearRect(0,0,S,S);
  const n=items.length;
  if(!n){cx.fillStyle=getComputedStyle(document.body).backgroundColor;cx.beginPath();cx.arc(c,c,R,0,7);cx.fill();cx.strokeStyle="#d7261e";cx.lineWidth=10;cx.stroke();
    cx.fillStyle="#d7261e";cx.font="44px 'Black Han Sans'";cx.textAlign="center";cx.fillText(msg,c,c-180);return}
  const a=Math.PI*2/n;
  for(let i=0;i<n;i++){
    const s=angle+i*a-Math.PI/2,col=COLS[i%COLS.length===0&&i===n-1&&n%COLS.length===1?1:i%COLS.length];
    cx.beginPath();cx.moveTo(c,c);cx.arc(c,c,R,s,s+a);cx.closePath();cx.fillStyle=col;cx.fill();
    cx.strokeStyle="#fff";cx.lineWidth=3;cx.stroke();
    const mid=s+a/2,flip=Math.cos(mid)<0;
    cx.save();cx.translate(c,c);cx.rotate(flip?mid+Math.PI:mid);cx.fillStyle=TXT[col];cx.textAlign=flip?"left":"right";cx.textBaseline="middle";
    const fs=Math.max(22,Math.min(46,a*R*0.55));cx.font=fs+"px 'Black Han Sans',sans-serif";
    let t=items[i].n;while(cx.measureText(t).width>R*0.56&&t.length>2)t=t.slice(0,-1);
    if(t!==items[i].n)t+="…";cx.fillText(t,flip?-(R-70):R-70,2);cx.restore();
  }
  cx.beginPath();cx.arc(c,c,R,0,7);cx.lineWidth=14;cx.strokeStyle="#1b1512";cx.stroke();
  for(let i=0;i<n;i++){const s=angle+i*a-Math.PI/2;cx.beginPath();cx.arc(c+Math.cos(s)*(R-2),c+Math.sin(s)*(R-2),7,0,7);cx.fillStyle="#ffc21a";cx.fill()}
}
function renderPassed(total){
  const l=passed(),el=$("passed");el.hidden=!l.length;if(!l.length){el.innerHTML="";return}
  el.innerHTML=`<b style="font-weight:400">오늘 패스:</b>`+l.map((n,i)=>`<span><s>${esc(n)}</s><button data-i="${i}" aria-label="${esc(n)} 다시 후보에 넣기">✕</button></span>`).join("")+(l.length>1||!total?`<button class="linkbtn" data-all="1">${total?"전부 되살리기":"패스한 메뉴 다시 넣기"}</button>`:"");
}
function refresh(){
  if(spinning)return;
  items=pool();
  if(items.length>24){const sh=items.slice();for(let i=sh.length-1;i>0;i--){const j=Math.floor(Math.random()*(i+1));[sh[i],sh[j]]=[sh[j],sh[i]]}items=sh.slice(0,24)}
  const total=pool().length;
  $("count").textContent=!loaded?"":total?`후보 ${total}개${total>24?" 중 24개를 골라 올렸어요. 돌릴 때마다 바뀌어요":""}`:passed().length?"후보를 전부 패스했어요. 패스한 메뉴를 다시 넣어 볼까요?":"종류나 기분을 조금 풀어 주세요";
  renderPassed(total);
  $("spin").disabled=!total;draw();renderPick();
}
const CATE={"한식":"🍚","중식":"🥡","일식":"🍱","양식":"🍝","분식":"🍢","아시안":"🍜","고기":"🥩","패스트푸드":"🍔","해산물":"🦐","해장":"🍲","야식·술안주":"🍻","건강식":"🥗","디저트·카페":"🍰"};
const dishOf=m=>m.e||CATE[m.c&&m.c[0]]||"🍽️";
function hero(m){const h=$("hero");if(!m){h.hidden=true;return}
  $("dish").textContent=dishOf(m);h.hidden=false;h.classList.remove("go");void h.offsetWidth;h.classList.add("go")}
function show(m,lead){
  hero(m);
  current=m;$("pick").textContent=m?m.n:"?";
  $("lead").textContent=lead||(m?"오늘의 메뉴는":"오늘 점심은 이거다");
  $("tags").innerHTML=m?m.c.concat(m.t.map(x=>MOODS[x]).filter(Boolean)).concat(m.mine?["내 메뉴"]:[]).concat(m.k&&m.k!=="meal"?[KIND[m.k]]:[]).map(x=>`<span class="tag">${esc(x)}</span>`).join("")+(pairs(m).length?`<span class="pair">짝꿍 추천: <b>${esc(pairs(m).join(" 또는 "))}</b> 곁들이면 완벽해요</span>`:"")+(m.d.length?`<span class="warn">들어갈 수 있는 것: ${esc(m.d.map(x=>DIS[x]).join(", "))}</span>`:"")+(m.a.length?`<span class="warn">주재료 알레르기: ${esc(m.a.map(x=>ALG[x]).join(", "))}</span>`:"")+(m.s.length?`<span class="warn soft">양념에 들었거나 가게에 따라 들어갈 수 있음: ${esc(m.s.map(x=>ALG[x]).join(", "))}</span>`:"")+(!m.mine?`<span class="warn caution">${m.a.length||m.s.length||m.d.length?(m.v?"운영자가 확인한 정보예요. 그래도 가게마다 다를 수 있으니 알레르기가 있다면 주문 전에 확인하세요. ":"메뉴 이름으로 추정한 정보예요. 알레르기가 있다면 주문 전에 식당에 꼭 확인하세요. "):""}<button type="button" class="rep" id="report">틀린 정보 알려주기</button></span>`:""):"";
  $("eat").disabled=!m;$("share").disabled=!m;
}
function spin(){
  if(spinning)return;
  if(pool().length>24)refresh();
  if(!items.length)return;
  spinning=true;$("spin").disabled=true;
  const n=items.length,a=Math.PI*2/n,win=Math.floor(Math.random()*n);
  const reduce=matchMedia("(prefers-reduced-motion:reduce)").matches;
  const target=-(win*a+a/2)+(Math.random()-.5)*a*.7;
  const base=angle-(angle%(Math.PI*2));
  const end=base+Math.PI*2*(reduce?1:6)+((target%(Math.PI*2))+Math.PI*2)%(Math.PI*2);
  const start=angle,dur=reduce?300:3800,t0=performance.now();
  $("pick").textContent="두구두구…";$("tags").innerHTML="";hero(null);
  const step=now=>{const k=Math.min(1,(now-t0)/dur),e=1-(1-k)**4;angle=start+(end-start)*e;draw();
    if(k<1)requestAnimationFrame(step);else{angle%=Math.PI*2;spinning=false;$("spin").disabled=false;show(items[win])}};
  requestAnimationFrame(step);
}
function chips(el,list,sel){el.innerHTML=list.map(([k,v])=>`<button class="chip" data-k="${esc(k)}" aria-pressed="${st[sel].includes(k)}">${esc(v)}</button>`).join("")}
function renderFilters(){
  chips($("cats"),CATS.map(c=>[c,c]),"cats");
  chips($("moods"),Object.entries(MOODS),"moods");
  chips($("algs"),Object.entries(ALG),"alg");
  $("strict").setAttribute("aria-pressed",!!st.strict);
  $("strict").textContent=st.strict?"깐깐 모드 켜짐: 양념 속까지 샅샅이 뒤지는 중":"깐깐 모드: 젓갈 한 방울도 못 지나가요";
  chips($("diss"),Object.entries(DIS),"dis");
  $("skip").setAttribute("aria-pressed",st.skip);
  $("wside").setAttribute("aria-pressed",!!st.side);$("wsnack").setAttribute("aria-pressed",!!st.snack);
}
function ago(t){const d=Math.floor((new Date().setHours(0,0,0,0)-new Date(t).setHours(0,0,0,0))/864e5);return d<=0?"오늘":d===1?"어제":d+"일 전"}
function renderHist(){
  const h=st.hist.slice().sort((x,y)=>y.t-x.t).slice(0,8);
  $("hist").innerHTML=h.length?h.map(x=>`<li><span>${esc(x.n)}</span><time>${ago(x.t)}</time><button data-t="${x.t}" data-n="${esc(x.n)}" aria-label="${esc(x.n)} 기록 지우기">✕</button></li>`).join("")+(st.sample?`<li class="empty" style="background:none;padding:2px 0">예시 기록이에요. 첫 메뉴를 기록하면 사라져요.</li>`:""):`<li class="empty">아직 기록이 없어요</li>`;
}
function renderMine(){
  $("mine").innerHTML=st.mine.length?st.mine.map((m,i)=>`<span>${esc(m.n)} · ${esc(m.c.join(", "))}<button data-i="${i}" aria-label="${esc(m.n)} 삭제">✕</button></span>`).join(""):`<span class="empty" style="background:none;padding:0">단골집 메뉴를 넣어 두면 돌림판에 같이 올라가요.</span>`;
}
function toggle(arr,k){const i=st[arr].indexOf(k);i<0?st[arr].push(k):st[arr].splice(i,1)}
$("cats").addEventListener("click",e=>{const b=e.target.closest(".chip");if(!b)return;toggle("cats",b.dataset.k);save();renderFilters();refresh()});
$("moods").addEventListener("click",e=>{const b=e.target.closest(".chip");if(!b)return;toggle("moods",b.dataset.k);save();renderFilters();refresh()});
$("diss").addEventListener("click",e=>{const b=e.target.closest(".chip");if(!b)return;toggle("dis",b.dataset.k);save();renderFilters();refresh()});
$("wside").addEventListener("click",()=>{st.side=!st.side;save();renderFilters();refresh()});
$("wsnack").addEventListener("click",()=>{st.snack=!st.snack;save();renderFilters();refresh()});
$("strict").addEventListener("click",()=>{st.strict=!st.strict;save();renderFilters();refresh()});
$("algs").addEventListener("click",e=>{const b=e.target.closest(".chip");if(!b)return;toggle("alg",b.dataset.k);save();renderFilters();refresh()});
$("skip").addEventListener("click",()=>{st.skip=!st.skip;save();renderFilters();refresh()});
$("spin").addEventListener("click",spin);
$("again").addEventListener("click",()=>{if(spinning)return;
  if(current&&!passed().includes(current.n)){st.pass.n.push(current.n);save()}
  refresh();if(pool().length)spin();else show(null,"후보가 없어요")});
$("passed").addEventListener("click",e=>{const b=e.target.closest("button");if(!b||spinning)return;
  if(b.dataset.all)st.pass.n=[];else st.pass.n.splice(+b.dataset.i,1);save();refresh()});
$("hcat").innerHTML+=CATS.map(c=>`<option>${esc(c)}</option>`).join("");
function renderPick(){
  const c=$("hcat").value,cur=$("hmenu").value;
  const names=[...new Set(all().filter(m=>!c||m.c.includes(c)).map(m=>m.n))].sort((a,b)=>a.localeCompare(b,"ko"));
  $("hmenu").innerHTML=`<option value="">${names.length?"먹은 메뉴를 고르세요":"메뉴가 없어요"}</option>`+names.map(n=>`<option${n===cur?" selected":""}>${esc(n)}</option>`).join("");
}
$("hcat").addEventListener("change",renderPick);
$("hform").addEventListener("submit",e=>{e.preventDefault();const n=$("hmenu").value;if(!n){$("hmenu").focus();return}
  if(st.sample){st.hist=[];delete st.sample}
  const k=+$("hday").value,d=new Date();
  const t=k===0?Date.now():(d.setDate(d.getDate()-k),d.setHours(12,0,0,0),d.getTime());
  st.hist.push({n,t});st.hist=st.hist.slice(-30);save();renderHist();refresh();
  $("hmenu").value="";toast(`'${n}' ${k===0?"오늘":k===1?"어제":k+"일 전"} 먹은 걸로 기록했어요`)});
$("hist").addEventListener("click",e=>{const b=e.target.closest("button[data-t]");if(!b)return;
  const i=st.hist.findIndex(h=>String(h.t)===b.dataset.t&&h.n===b.dataset.n);if(i<0)return;
  st.hist.splice(i,1);save();renderHist();refresh()});
$("eat").addEventListener("click",()=>{if(!current)return;if(st.sample){st.hist=[];delete st.sample}
  st.hist.push({n:current.n,t:Date.now()});st.hist=st.hist.slice(-30);save();renderHist();
  $("lead").textContent="맛있게 드세요!";$("eat").disabled=true;refresh()});
let addSel=["한식"];
const renderAdd=()=>{$("addc").innerHTML=CATS.map(c=>`<button type="button" class="chip" data-k="${esc(c)}" aria-pressed="${addSel.includes(c)}">${esc(c)}</button>`).join("")};
renderAdd();
$("addc").addEventListener("click",e=>{const b=e.target.closest(".chip");if(!b)return;const k=b.dataset.k,i=addSel.indexOf(k);if(i<0)addSel.push(k);else if(addSel.length>1)addSel.splice(i,1);renderAdd()});
$("addf").addEventListener("submit",e=>{e.preventDefault();const n=$("addn").value.trim();if(!n)return;
  if(!st.mine.some(m=>m.n===n)&&!MENUS.some(b=>b.n===n))st.mine.push({n,c:addSel.slice()});
  $("addn").value="";save();renderMine();refresh();needFont([n]).then(()=>{if(!spinning)draw()})});
$("mine").addEventListener("click",e=>{const b=e.target.closest("button[data-i]");if(!b)return;st.mine.splice(+b.dataset.i,1);save();renderMine();refresh()});
renderFilters();renderHist();renderMine();show(null);refresh();
/* ---------- 메뉴 관리 ---------- */
let canEdit=false,src="loading",PW="",aCats=[],aLimit=150,editing=null,eC=[],eT=[],eA=[],eS=[],eD=[],eK="meal",eV=false,lastDel=null,toastT=0;
const PAGE=150;
$("aalg").innerHTML+=Object.entries(ALG).map(([k,v])=>`<option value="${k}">${esc(v)} 포함</option>`).join("")+Object.entries(DIS).map(([k,v])=>`<option value="${k}">${esc(v)} 들어감</option>`).join("");
$("atag").innerHTML+=Object.entries(MOODS).map(([k,v])=>`<option value="${k}">${esc(v)}</option>`).join("");
// 관리자 화면은 /admin 주소에서만 따로 열린다 (예전 #admin 주소는 옮겨 준다)
const ADMIN=location.pathname.replace(/\/+$/,"")==="/admin";
if(!ADMIN&&location.hash==="#admin")location.replace("/admin");
document.body.classList.toggle("adm",ADMIN);
function route(){const v=ADMIN?"admin":location.hash==="#free"?"free":"play";
  for(const k of ["admin","free","play"])$(k).hidden=v!==k;
  for(const k of ["free","play"])$("t"+k).setAttribute("aria-current",v===k?"page":"false");
  if(v==="admin")renderAdmin();else if(v==="free")renderFree();else draw()}
window.addEventListener("hashchange",route);
function setStatus(t,warn){const e=$("astatus");e.textContent=t;e.className="status"+(warn?" warn":"")}
function statusText(){
  if(src==="loading")return setStatus("메뉴를 불러오는 중이에요…");
  if(src==="file")return setStatus("저장소에 연결하지 못해 기본 메뉴를 보여 주고 있어요. 지금은 편집할 수 없어요.",true);
  setStatus(canEdit?"여기서 고친 내용은 모든 사람의 돌림판에 바로 반영돼요.":"보기 전용이에요. 메뉴를 고치려면 관리자 비밀번호로 로그인하세요.");
}
function aFiltered(){
  const q=$("aq").value.trim().toLowerCase(),tg=$("atag").value,al=$("aalg").value,kd=$("akind").value,vr=$("aver").value;
  let l=MENUS.filter(m=>(!q||m.n.toLowerCase().includes(q))&&(!aCats.length||m.c.some(c=>aCats.includes(c)))&&(!tg||m.t.includes(tg))&&(!al||m.a.includes(al)||m.s.includes(al)||m.d.includes(al))&&(!vr||(vr==="yes")===!!m.v)&&(!kd||(m.k||"meal")===kd));
  const byName=(a,b)=>a.n.localeCompare(b.n,"ko");
  l.sort($("asort").value==="name"?byName:(a,b)=>(CATS.indexOf(a.c[0])-CATS.indexOf(b.c[0]))||byName(a,b));
  return l;
}
function renderAdmin(){
  const cnt={};MENUS.forEach(m=>m.c.forEach(c=>cnt[c]=(cnt[c]||0)+1));
  $("acats").innerHTML=CATS.map(c=>`<button class="chip" data-k="${esc(c)}" aria-pressed="${aCats.includes(c)}">${esc(c)}<b>${cnt[c]||0}</b></button>`).join("");
  const l=aFiltered(),shown=l.slice(0,aLimit);
  $("acount").textContent=`전체 ${MENUS.length}개 중 ${l.length}개${l.length>shown.length?`, ${shown.length}개 표시`:""}`;
  $("abody").innerHTML=shown.length?shown.map(m=>`<tr><td class="nm" data-l="메뉴">${m.e?`<span aria-hidden="true">${esc(m.e)}</span> `:""}${esc(m.n)}${m.v?` <span class="tag lt" title="정보 확인됨">✓ 확인</span>`:""}${m.k&&m.k!=="meal"?` <span class="tag lt">${esc(KIND[m.k])}</span>`:""}${m.p&&m.p.length?`<br><small>짝꿍: ${esc(m.p.join(", "))}</small>`:""}</td><td data-l="종류">${m.c.map(c=>`<span class="tag">${esc(c)}</span>`).join("")}</td><td data-l="특징">${m.t.map(t=>`<span class="tag lt">${esc(MOODS[t]||t)}</span>`).join("")}</td><td data-l="알레르기·싫은 재료" class="al">${m.a.length?`<span class="mainal">${esc(m.a.map(x=>ALG[x]).join(", "))}</span>`:""}${m.s.length?`<br>양념: ${esc(m.s.map(x=>ALG[x]).join(", "))}`:""}${m.d.length?`<br><b>${esc(m.d.map(x=>DIS[x]).join(", "))}</b>`:""}</td><td class="ed"><button data-id="${esc(m.id)}" ${canEdit?"":"disabled"}>편집</button></td></tr>`).join(""):`<tr><td colspan="5" class="empty">조건에 맞는 메뉴가 없어요.</td></tr>`;
  $("amore").hidden=l.length<=shown.length;
  $("anew").disabled=!canEdit;$("aout").hidden=!canEdit;$("alogin").hidden=canEdit||src!=="api";statusText();
  if(canEdit&&!inqLoaded&&typeof loadInq==="function"){inqLoaded=true;loadInq()}
  if(!canEdit){INQ=[];inqLoaded=false}
  if(typeof renderInq==="function")renderInq();
  if(canEdit&&!logLoaded&&typeof loadLog==="function"){logLoaded=true;loadLog()}
  if(!canEdit){LOGS=[];logLoaded=false}
  if(typeof renderLog==="function")renderLog();
  if(canEdit&&!bkLoaded&&typeof loadBk==="function"){bkLoaded=true;loadBk()}
  if(canEdit&&!errLoaded&&typeof loadErr==="function"){errLoaded=true;loadErr()}
  if(!canEdit){BKS=[];bkLoaded=false;ERRS=[];errLoaded=false;ME=""}
  if(typeof renderBk==="function"){renderBk();renderErr();$("awho").textContent=canEdit&&ME?` · ${ME}`:""}
}
$("aq").addEventListener("input",()=>{aLimit=PAGE;renderAdmin()});
$("atag").addEventListener("change",()=>{aLimit=PAGE;renderAdmin()});
$("akind").addEventListener("change",()=>{aLimit=PAGE;renderAdmin()});
$("aver").addEventListener("change",()=>{aLimit=PAGE;renderAdmin()});
$("asort").addEventListener("change",renderAdmin);
$("aalg").addEventListener("change",()=>{aLimit=PAGE;renderAdmin()});
$("amore").addEventListener("click",()=>{aLimit+=PAGE;renderAdmin()});
$("acats").addEventListener("click",e=>{const b=e.target.closest(".chip");if(!b)return;const k=b.dataset.k,i=aCats.indexOf(k);i<0?aCats.push(k):aCats.splice(i,1);aLimit=PAGE;renderAdmin()});
function eChips(){
  $("ev").setAttribute("aria-pressed",eV);
  $("ek").innerHTML=Object.entries(KIND).map(([k,v])=>`<button type="button" class="chip" data-k="${k}" aria-pressed="${eK===k}">${esc(v)}</button>`).join("");
  $("ec").innerHTML=CATS.map(c=>`<button type="button" class="chip" data-k="${esc(c)}" aria-pressed="${eC.includes(c)}">${esc(c)}</button>`).join("");
  $("ed").innerHTML=Object.entries(DIS).map(([k,v])=>`<button type="button" class="chip" data-k="${k}" aria-pressed="${eD.includes(k)}">${esc(v)}</button>`).join("");
  $("es").innerHTML=Object.entries(ALG).map(([k,v])=>`<button type="button" class="chip" data-k="${k}" aria-pressed="${eS.includes(k)}">${esc(v)}</button>`).join("");
  $("ea").innerHTML=Object.entries(ALG).map(([k,v])=>`<button type="button" class="chip" data-k="${k}" aria-pressed="${eA.includes(k)}">${esc(v)}</button>`).join("");
  $("et").innerHTML=Object.entries(MOODS).map(([k,v])=>`<button type="button" class="chip" data-k="${k}" aria-pressed="${eT.includes(k)}">${esc(v)}</button>`).join("");
}
function openEd(m){
  editing=m||null;$("dlt").textContent=m?"메뉴 편집":"새 메뉴 추가";$("en").value=m?m.n:"";
  eC=m?m.c.slice():aCats.slice(0,1);eT=m?m.t.slice():[];eA=m?m.a.slice():[];eS=m?m.s.slice():[];eD=m?m.d.slice():[];eK=m&&m.k||"meal";eV=!!(m&&m.v);$("ee").value=m&&m.e||"";$("ep").value=m&&m.p?m.p.join(", "):"";$("eerr").textContent="";$("edel").hidden=!m;$("esave").disabled=false;eChips();
  const d=$("dlg");if(d.showModal)d.showModal();else d.setAttribute("open","");$("en").focus();
}
const closeEd=()=>{const d=$("dlg");if(d.close)d.close();else d.removeAttribute("open")};
$("ec").addEventListener("click",e=>{const b=e.target.closest(".chip");if(!b)return;const k=b.dataset.k,i=eC.indexOf(k);i<0?eC.push(k):eC.splice(i,1);eChips()});
$("ek").addEventListener("click",e=>{const b=e.target.closest(".chip");if(!b)return;eK=b.dataset.k;eChips()});
$("ev").addEventListener("click",()=>{eV=!eV;eChips()});
$("et").addEventListener("click",e=>{const b=e.target.closest(".chip");if(!b)return;const k=b.dataset.k,i=eT.indexOf(k);i<0?eT.push(k):eT.splice(i,1);eChips()});
$("ed").addEventListener("click",e=>{const b=e.target.closest(".chip");if(!b)return;const k=b.dataset.k,i=eD.indexOf(k);i<0?eD.push(k):eD.splice(i,1);eChips()});
$("es").addEventListener("click",e=>{const b=e.target.closest(".chip");if(!b)return;const k=b.dataset.k,i=eS.indexOf(k);i<0?eS.push(k):eS.splice(i,1);eChips()});
$("ea").addEventListener("click",e=>{const b=e.target.closest(".chip");if(!b)return;const k=b.dataset.k,i=eA.indexOf(k);i<0?eA.push(k):eA.splice(i,1);eChips()});
$("abody").addEventListener("click",e=>{const b=e.target.closest("button[data-id]");if(!b||!canEdit)return;openEd(MENUS.find(m=>m.id===b.dataset.id))});
$("anew").addEventListener("click",()=>canEdit&&openEd(null));
$("ecancel").addEventListener("click",closeEd);
function toast(msg,undo){if(undo!=="free")freeUndo=null;$("tmsg").textContent=msg;$("tundo").hidden=!undo;$("toast").hidden=false;clearTimeout(toastT);toastT=setTimeout(()=>{$("toast").hidden=true;lastDel=null;freeUndo=null},undo?8000:3500)}
$("ef").addEventListener("submit",async e=>{e.preventDefault();
  const n=$("en").value.trim().replace(/\s+/g," ");
  if(!n)return $("eerr").textContent="메뉴 이름을 적어 주세요.";
  if(!eC.length)return $("eerr").textContent="종류를 하나 이상 골라 주세요.";
  if(MENUS.some(m=>m.n===n&&(!editing||m.id!==editing.id)))return $("eerr").textContent="같은 이름의 메뉴가 이미 있어요.";
  const id=editing?editing.id:"u"+Date.now().toString(36)+Math.random().toString(36).slice(2,6);
  const data={n,c:CATS.filter(c=>eC.includes(c)),t:Object.keys(MOODS).filter(k=>eT.includes(k)),a:Object.keys(ALG).filter(k=>eA.includes(k)),s:Object.keys(ALG).filter(k=>eS.includes(k)&&!eA.includes(k)),d:Object.keys(DIS).filter(k=>eD.includes(k)),e:$("ee").value.trim(),v:eV,k:eK,p:eK==="meal"?[...new Set($("ep").value.split(/[,，]/).map(x=>x.trim().replace(/\s+/g," ")).filter(x=>x&&x.length<=30&&x!==n))].slice(0,5):[]};
  $("esave").disabled=true;
  try{await api("POST",{id,...data});closeEd();toast(editing?`'${n}' 메뉴를 고쳤어요`:`'${n}' 메뉴를 추가했어요`)}
  catch(err){$("eerr").textContent=err.message||"저장하지 못했어요. 다시 시도해 주세요.";$("esave").disabled=false}
});
$("edel").addEventListener("click",async()=>{if(!editing)return;const m=editing;
  try{await api("DELETE",{id:m.id});closeEd();lastDel={id:m.id,data:{n:m.n,c:m.c,t:m.t,a:m.a,s:m.s,d:m.d,k:m.k,p:m.p,v:!!m.v,e:m.e}};toast(`'${m.n}' 메뉴를 지웠어요`,true)}
  catch(err){$("eerr").textContent="지우지 못했어요. 다시 시도해 주세요."}
});
$("tundo").addEventListener("click",async()=>{if(freeUndo){const f=freeUndo;freeUndo=null;$("toast").hidden=true;f();return}
  if(!lastDel)return;const d=lastDel;lastDel=null;$("toast").hidden=true;
  try{await api("POST",{id:d.id,...d.data});toast(`'${d.data.n}' 메뉴를 되살렸어요`)}catch(err){toast("되돌리지 못했어요")}});
function clean(id,d){
  if(!d||typeof d.n!=="string"||!d.n.trim())return null;
  return {id,n:d.n.trim().slice(0,30),c:Array.isArray(d.c)?CATS.filter(c=>d.c.includes(c)):[],t:Array.isArray(d.t)?Object.keys(MOODS).filter(k=>d.t.includes(k)):[],a:Array.isArray(d.a)?Object.keys(ALG).filter(k=>d.a.includes(k)):[],s:Array.isArray(d.s)?Object.keys(ALG).filter(k=>d.s.includes(k)):[],d:Array.isArray(d.d)?Object.keys(DIS).filter(k=>d.d.includes(k)):[],e:typeof d.e==="string"?d.e.slice(0,16):"",v:d.v===true,k:KIND[d.k]?d.k:"meal",p:Array.isArray(d.p)?d.p.filter(x=>typeof x==="string").slice(0,5):[]};
}
// 빈 돌림판: 사용자가 직접 채우는 돌림판
const fcx=$("fwheel").getContext("2d");
let fangle=0,fspinning=false,fwin=null,freeUndo=null;
if(!Array.isArray(st.free))st.free=[];
st.free=st.free.filter(x=>typeof x==="string"&&x.trim()).map(x=>x.trim().slice(0,20)).slice(0,40);
const fItems=()=>st.free.map(n=>({n}));
function drawFree(){drawWheel(fcx,fItems(),fangle,"아래에 넣고 싶은 걸 적어 주세요")}
function renderFree(){
  $("flist").innerHTML=st.free.length?st.free.map((n,i)=>`<span>${esc(n)}<button data-i="${i}" aria-label="${esc(n)} 빼기">✕</button></span>`).join(""):`<span class="empty" style="background:none;padding:0">아직 비어 있어요.</span>`;
  const n=st.free.length;
  $("fcount").textContent=n>=2?`${n}개가 올라가 있어요`:n===1?"하나 더 넣으면 돌릴 수 있어요":"두 개 이상 넣으면 돌릴 수 있어요";
  $("fspin").disabled=fspinning||n<2;$("fclear").disabled=fspinning||!n;$("fshare").disabled=n<2;
  $("fout").disabled=fspinning||fwin===null||n<3;
  if(!fspinning)drawFree();
}
function setFree(list,msg){
  const prev=st.free.slice();st.free=list;fwin=null;$("fpick").textContent="?";fStamp(false);$("flead").textContent="무엇이든 넣고 돌려 보세요";
  save();renderFree();needFont(st.free).then(()=>{if(!fspinning)drawFree()});
  if(msg){freeUndo=()=>{st.free=prev;fwin=null;save();renderFree()};toast(msg,"free")}
}
function fStamp(on){const s=$("fstamp");s.hidden=!on;s.classList.remove("go");if(on){void s.offsetWidth;s.classList.add("go")}}
function spinFree(){
  const list=fItems();if(fspinning||list.length<2)return;
  fspinning=true;renderFree();
  const n=list.length,a=Math.PI*2/n,win=Math.floor(Math.random()*n);
  const reduce=matchMedia("(prefers-reduced-motion:reduce)").matches;
  const target=-(win*a+a/2)+(Math.random()-.5)*a*.7;
  const base=fangle-(fangle%(Math.PI*2));
  const end=base+Math.PI*2*(reduce?1:6)+((target%(Math.PI*2))+Math.PI*2)%(Math.PI*2);
  const start=fangle,dur=reduce?300:3800,t0=performance.now();
  $("fpick").textContent="두구두구…";fStamp(false);
  const step=now=>{const k=Math.min(1,(now-t0)/dur),e=1-(1-k)**4;fangle=start+(end-start)*e;drawWheel(fcx,list,fangle,"");
    if(k<1)requestAnimationFrame(step);else{fangle%=Math.PI*2;fspinning=false;fwin=win;fStamp(true);$("flead").textContent="당첨!";$("fpick").textContent=list[win].n;renderFree()}};
  requestAnimationFrame(step);
}
function addFree(text){
  const add=text.split(/[,，\n]/).map(x=>x.trim().replace(/\s+/g," ").slice(0,20)).filter(Boolean);
  const next=st.free.slice();let dup=0;
  for(const x of add){if(next.includes(x)){dup++;continue}if(next.length>=40)break;next.push(x)}
  if(next.length===st.free.length){toast(dup?"이미 들어 있어요":"40개까지만 넣을 수 있어요");return}
  setFree(next);
  if(next.length===40&&add.length-dup>next.length-st.free.length)toast("40개까지만 넣을 수 있어요");
}
$("fspin").addEventListener("click",spinFree);
$("fform").addEventListener("submit",e=>{e.preventDefault();const v=$("fn").value;if(!v.trim())return;$("fn").value="";addFree(v);$("fn").focus()});
$("flist").addEventListener("click",e=>{const b=e.target.closest("button[data-i]");if(!b||fspinning)return;const l=st.free.slice();l.splice(+b.dataset.i,1);setFree(l)});
$("fclear").addEventListener("click",()=>{if(fspinning)return;setFree([],"돌림판을 비웠어요")});
$("fout").addEventListener("click",()=>{if(fwin===null||fspinning)return;const l=st.free.slice();const gone=l.splice(fwin,1)[0];setFree(l);$("flead").textContent=`'${gone}' 빼고 다시!`;spinFree()});
$("fshare").addEventListener("click",async()=>{if(st.free.length<2)return;
  const url=location.origin+"/?wheel="+encodeURIComponent(st.free.join("\n"))+"#free";
  const text=fwin!==null&&st.free[fwin]?`돌림판 결과는 ${st.free[fwin]}! 같이 돌려 볼래요?`:"내가 만든 돌림판, 같이 돌려 볼래요?";
  if(navigator.share){try{await navigator.share({title:"오늘의 메뉴는?",text,url});return}catch(e){if(e&&e.name==="AbortError")return}}
  try{await copyText(text+" "+url);toast("돌림판 링크를 복사했어요. 카톡에 붙여 넣으세요")}
  catch(e){toast("복사하지 못했어요. 주소: "+url)}
});
(function openSharedWheel(){
  let w=null;try{w=new URLSearchParams(location.search).get("wheel")}catch(e){}
  if(w===null)return;
  const l=[...new Set(w.split("\n").map(x=>x.trim().replace(/\s+/g," ").slice(0,20)).filter(Boolean))].slice(0,40);
  try{history.replaceState(null,"",location.pathname+"#free")}catch(e){}
  if(l.length<2)return;
  if(l.join("\n")===st.free.join("\n"))return;
  // 링크만 열어서는 아무것도 바뀌지 않게, 내용을 보여 주고 직접 불러오게 한다
  $("fsharedl").innerHTML=l.map(n=>`<span style="padding:4px 12px">${esc(n)}</span>`).join("");
  $("fshared").hidden=false;
  $("fsno").onclick=()=>{$("fshared").hidden=true};
  $("fsload").onclick=()=>{$("fshared").hidden=true;setFree(l,st.free.length?"받은 돌림판을 불러왔어요. 원래 목록은 되돌리기로 살릴 수 있어요":"");$("flead").textContent="받은 돌림판이에요"};
})();
needFont(st.free).then(()=>{if(!fspinning)drawFree()});
// 문의
const QTYPES={menu:"메뉴 추가 요청",info:"정보가 틀렸어요",bug:"오류 신고",etc:"기타"};
let qType="etc",INQ=[],inqLoaded=false;
function qChips(){$("qtypes").innerHTML=Object.entries(QTYPES).map(([k,v])=>`<button type="button" class="chip" role="radio" data-k="${k}" aria-checked="${qType===k}">${esc(v)}</button>`).join("");$("qmenuf").hidden=qType!=="info"}
function openQ(type,menu){qType=type||"etc";qChips();$("qmenu").value=menu||"";$("qerr").textContent="";$("qsend").disabled=false;
  if(menu)$("qtext").placeholder=`예: ${menu}에 버섯이 들어가요`;else $("qtext").placeholder="자유롭게 적어 주세요";
  $("qcnt").textContent=`${$("qtext").value.length} / 1000`;
  const d=$("qdlg");if(d.showModal)d.showModal();else d.setAttribute("open","");$("qtext").focus()}
const closeQ=()=>{const d=$("qdlg");if(d.close)d.close();else d.removeAttribute("open")};
$("qopen").addEventListener("click",()=>openQ("etc"));
$("tags").addEventListener("click",e=>{if(e.target.closest("#report")&&current)openQ("info",current.n)});
$("qcancel").addEventListener("click",closeQ);
$("qtypes").addEventListener("click",e=>{const b=e.target.closest(".chip");if(!b)return;qType=b.dataset.k;qChips()});
$("qtext").addEventListener("input",()=>{$("qcnt").textContent=`${$("qtext").value.length} / 1000`});
$("qf").addEventListener("submit",async e=>{e.preventDefault();
  const text=$("qtext").value.trim();if(!text){$("qerr").textContent="내용을 적어 주세요.";return}
  $("qsend").disabled=true;$("qerr").textContent="";
  try{const r=await fetch("/api/inquiry",{method:"POST",headers:{"content-type":"application/json"},body:JSON.stringify({type:qType,text,contact:$("qcontact").value.trim(),menu:qType==="info"?$("qmenu").value.trim():"",website:$("qweb").value})});
    const j=await r.json().catch(()=>({}));
    if(!r.ok)throw new Error(j.error||"보내지 못했어요. 잠시 뒤 다시 시도해 주세요.");
    $("qtext").value="";$("qcontact").value="";closeQ();toast("보내 주셔서 고마워요! 꼼꼼히 읽어 볼게요")}
  catch(err){$("qerr").textContent=err.message||"보내지 못했어요. 잠시 뒤 다시 시도해 주세요.";$("qsend").disabled=false}
});
async function inqApi(method,body){
  const r=await fetch("/api/inquiry",{method,headers:{"content-type":"application/json","x-admin-token":PW},body:body?JSON.stringify(body):undefined});
  const j=await r.json().catch(()=>({}));
  if(!r.ok)throw new Error(j.error||"문의함을 불러오지 못했어요.");
  INQ=Array.isArray(j.items)?j.items:[];inqLoaded=true;renderInq();
}
function qDate(t){const d=new Date(t);return `${d.getMonth()+1}월 ${d.getDate()}일 ${String(d.getHours()).padStart(2,"0")}:${String(d.getMinutes()).padStart(2,"0")}`}
function renderInq(){
  $("inbox").hidden=!canEdit;
  const un=INQ.filter(q=>!q.read).length;
  $("qunread").textContent=un?`${un}`:"";
  document.title=canEdit&&un?`(${un}) 관리자 · 오늘의 메뉴는`:ADMIN?"관리자 · 오늘의 메뉴는":document.title;
  $("qallread").disabled=!un;
  $("qlist").innerHTML=!inqLoaded?`<li class="empty">불러오는 중…</li>`:INQ.length?INQ.map(q=>`<li class="${q.read?"":"new"}"><div class="qhead"><span class="tag">${esc(QTYPES[q.type]||"기타")}</span>${q.menu?`<b>${esc(q.menu)}</b>`:""}<time>${qDate(q.t)}</time>${q.read?"":"<span>새 문의</span>"}</div><p class="qtext">${esc(q.text)}</p>${q.contact?`<p class="qhead">연락처: ${esc(q.contact)}</p>`:""}<div class="qacts"><button data-q="${esc(q.id)}" data-a="read">${q.read?"안 읽음으로":"읽음"}</button><button class="del" data-q="${esc(q.id)}" data-a="del">삭제</button></div></li>`).join(""):`<li class="empty">아직 받은 문의가 없어요.</li>`;
}
function loadInq(){inqApi("GET").catch(err=>{inqLoaded=true;INQ=[];renderInq();$("qlist").innerHTML=`<li class="empty">${esc(err.message)}</li>`})}
$("qreload").addEventListener("click",loadInq);
$("qallread").addEventListener("click",()=>inqApi("POST",{action:"read",ids:INQ.filter(q=>!q.read).map(q=>q.id)}).catch(err=>toast(err.message)));
$("qlist").addEventListener("click",e=>{const b=e.target.closest("button[data-q]");if(!b)return;const q=INQ.find(x=>x.id===b.dataset.q);if(!q)return;
  if(b.dataset.a==="read")inqApi("POST",{action:"read",id:q.id,read:!q.read}).catch(err=>toast(err.message));
  else inqApi("DELETE",{id:q.id}).then(()=>toast("문의를 지웠어요")).catch(err=>toast(err.message))});
// 변경 기록
const OPS={add:"추가",edit:"수정",delete:"삭제",restore:"되돌림"};
const FL={n:"이름",c:"종류",k:"구분",t:"특징",a:"주재료 알레르기",s:"양념 알레르기",d:"싫은 재료",p:"짝꿍",v:"정보 확인",e:"그림"};
OPS.bulk="전체 교체";
let LOGS=[],logLoaded=false,logLimit=30,logArm=null;
function lab(f,v){if(f==="e")return v||"없음";if(f==="v")return v?"확인함":"확인 안 함";if(v==null)return "없음";if(f==="n")return v;if(f==="k")return KIND[v]||v;
  const map=f==="t"?MOODS:f==="a"||f==="s"?ALG:f==="d"?DIS:null;const a=Array.isArray(v)?v:[];return a.map(x=>map?map[x]||x:x).join(", ")||"없음"}
function diffOf(e){
  if(e.op==="bulk")return [`메뉴 ${e.count||0}개로 통째로 바꿨어요. 바꾸기 직전 상태는 백업 칸에 있어요.`];
  if(!e.before)return [`새로 추가: ${lab("c",e.after&&e.after.c)}`];
  if(!e.after)return ["메뉴를 지웠어요"];
  const norm=v=>JSON.stringify(Array.isArray(v)?v.slice().sort():v??null);
  const d=Object.keys(FL).filter(f=>norm(e.before[f])!==norm(e.after[f])).map(f=>`${FL[f]}: ${lab(f,e.before[f])} → ${lab(f,e.after[f])}`);
  return d.length?d:["바뀐 내용 없음"];
}
async function logApi(method,body){
  const r=await fetch("/api/history",{method,headers:{"content-type":"application/json","x-admin-token":PW},body:body?JSON.stringify(body):undefined});
  const j=await r.json().catch(()=>({}));
  if(!r.ok)throw new Error(j.error||"변경 기록을 불러오지 못했어요.");
  LOGS=Array.isArray(j.items)?j.items:[];logLoaded=true;if(j.menus)setMenus(j.menus);renderLog();return j;
}
function loadLog(){logApi("GET").catch(err=>{logLoaded=true;LOGS=[];renderLog();$("llist").innerHTML=`<li class="empty">${esc(err.message)}</li>`})}
function renderLog(){
  $("logbox").hidden=!canEdit;
  const shown=LOGS.slice(0,logLimit);
  $("llist").innerHTML=!logLoaded?`<li class="empty">불러오는 중…</li>`:shown.length?shown.map(e=>`<li><div class="qhead"><span class="op ${esc(e.op)}">${esc(OPS[e.op]||e.op)}</span><b>${esc(e.n)}</b><time>${qDate(e.t)}</time>${e.by?`<span>${esc(e.by)}</span>`:""}</div><p class="ldiff">${diffOf(e).map(x=>`<span>${esc(x)}</span>`).join("")}</p>${e.op==="bulk"?"":`<div class="qacts"><button data-h="${esc(e.h)}">`}${e.op==="bulk"?"":logArm===e.h?"정말 되돌릴까요? 한 번 더 누르세요":e.before?"이 변경 전으로 되돌리기":"이 추가 취소하기"}${e.op==="bulk"?"":"</button></div>"}</li>`).join(""):`<li class="empty">아직 바뀐 내용이 없어요. 기본 메뉴 그대로예요.</li>`;
  $("lmore").hidden=LOGS.length<=shown.length;
}
$("lreload").addEventListener("click",loadLog);
$("lmore").addEventListener("click",()=>{logLimit+=30;renderLog()});
$("llist").addEventListener("click",e=>{const b=e.target.closest("button[data-h]");if(!b)return;const h=b.dataset.h;
  if(logArm!==h){logArm=h;renderLog();setTimeout(()=>{if(logArm===h){logArm=null;renderLog()}},5000);return}
  logArm=null;b.disabled=true;const en=LOGS.find(x=>x.h===h);
  logApi("POST",{h}).then(()=>toast(`'${en?en.n:"메뉴"}'을(를) 되돌렸어요`)).catch(err=>{toast(err.message);renderLog()})});
$("aexport").addEventListener("click",()=>{
  const d=new Date(),ymd=`${d.getFullYear()}${String(d.getMonth()+1).padStart(2,"0")}${String(d.getDate()).padStart(2,"0")}`;
  const blob=new Blob([JSON.stringify(MENUS,null,1)],{type:"application/json"});
  const a=document.createElement("a");a.href=URL.createObjectURL(blob);a.download=`todays-menu-${ymd}.json`;document.body.appendChild(a);a.click();
  setTimeout(()=>{URL.revokeObjectURL(a.href);a.remove()},1000);toast(`메뉴 ${MENUS.length}개를 내려받았어요`)});
// 백업
let ME="",BKS=[],bkLoaded=false,bkArm=null;
async function bkApi(method,body,q){
  const r=await fetch("/api/backup"+(q||""),{method,headers:{"content-type":"application/json","x-admin-token":PW},body:body?JSON.stringify(body):undefined});
  const j=await r.json().catch(()=>({}));
  if(!r.ok)throw new Error(j.error||"백업을 불러오지 못했어요.");
  if(j.backups)BKS=j.backups;bkLoaded=true;if(j.menus)setMenus(j.menus);if(j.items){LOGS=j.items;renderLog()}renderBk();return j;
}
function loadBk(){bkApi("GET",null,"?list=1").catch(err=>{bkLoaded=true;BKS=[];renderBk();$("bklist").innerHTML=`<li class="empty">${esc(err.message)}</li>`})}
function renderBk(){
  $("bkbox").hidden=!canEdit;
  $("bklist").innerHTML=!bkLoaded?`<li class="empty">불러오는 중…</li>`:BKS.length?BKS.map(b=>`<li><div class="qhead"><b>${esc(b.label)}</b><time>${qDate(b.t)}</time><span>메뉴 ${b.n}개</span>${b.by?`<span>${esc(b.by)}</span>`:""}</div><div class="qacts" style="margin-top:6px"><button data-b="${esc(b.label)}">${bkArm===b.label?"정말 이 백업으로 바꿀까요? 한 번 더 누르세요":"이 백업으로 되돌리기"}</button></div></li>`).join(""):`<li class="empty">아직 백업이 없어요. 메뉴를 한 번이라도 고치면 다음 새벽부터 쌓여요.</li>`;
}
$("bknow").addEventListener("click",()=>bkApi("POST",{action:"now"}).then(()=>toast("지금 상태를 백업했어요")).catch(err=>toast(err.message)));
$("bklist").addEventListener("click",e=>{const b=e.target.closest("button[data-b]");if(!b)return;const l=b.dataset.b;
  if(bkArm!==l){bkArm=l;renderBk();setTimeout(()=>{if(bkArm===l){bkArm=null;renderBk()}},5000);return}
  bkArm=null;b.disabled=true;bkApi("POST",{action:"restore",label:l}).then(()=>toast(`'${l}' 백업으로 되돌렸어요`)).catch(err=>{toast(err.message);renderBk()})});
$("bkimport").addEventListener("click",()=>$("bkfile").click());
$("bkfile").addEventListener("change",async()=>{const f=$("bkfile").files[0];$("bkfile").value="";if(!f)return;
  let list;try{list=JSON.parse(await f.text())}catch(e){return toast("JSON 파일을 읽지 못했어요")}
  if(!Array.isArray(list))return toast("메뉴 목록(배열) 모양의 JSON이 아니에요");
  bkArm="__import";renderBk();toast(`메뉴 ${list.length}개로 전체를 바꿔요. 지금 상태는 자동으로 백업돼요`);
  bkApi("POST",{action:"import",menus:list}).then(()=>{bkArm=null;toast(`메뉴 ${list.length}개로 바꿨어요`)}).catch(err=>{bkArm=null;renderBk();toast(err.message)})});
// 최근 오류
let ERRS=[],errLoaded=false;
async function errApi(method){
  const r=await fetch("/api/errors",{method,headers:{"x-admin-token":PW}});
  const j=await r.json().catch(()=>({}));
  if(!r.ok)throw new Error(j.error||"오류 기록을 불러오지 못했어요.");
  ERRS=j.items||[];errLoaded=true;renderErr();
}
function loadErr(){errApi("GET").catch(err=>{errLoaded=true;ERRS=[];renderErr();$("errlist").innerHTML=`<li class="empty">${esc(err.message)}</li>`})}
function renderErr(){
  $("errbox").hidden=!canEdit;$("errcnt").textContent=ERRS.length?String(ERRS.length):"";
  $("errlist").innerHTML=!errLoaded?`<li class="empty">불러오는 중…</li>`:ERRS.length?ERRS.map(x=>`<li><div class="qhead"><time>${qDate(x.t)}</time><span>${esc(x.ua)}</span><span>${esc(x.path||"/")}</span></div><p class="qtext">${esc(x.msg)}</p>${x.src?`<p class="qhead">${esc(x.src)}${x.line?":"+x.line:""}</p>`:""}</li>`).join(""):`<li class="empty">최근 오류가 없어요. 👍</li>`;
}
$("errreload").addEventListener("click",loadErr);
$("errclear").addEventListener("click",()=>errApi("DELETE").then(()=>toast("오류 기록을 비웠어요")).catch(err=>toast(err.message)));
let sharedDone=false;
function openShared(){
  if(sharedDone)return;sharedDone=true;
  let n="";try{n=(new URLSearchParams(location.search).get("menu")||"").trim().slice(0,30)}catch(e){}
  if(!n)return;
  const m=all().find(x=>x.n===n);
  if(m)show(m,"친구가 고른 오늘의 메뉴는");
  try{history.replaceState(null,"",location.pathname+location.hash)}catch(e){}
}
function copyText(t){
  if(navigator.clipboard&&navigator.clipboard.writeText)return navigator.clipboard.writeText(t);
  return new Promise((ok,no)=>{const a=document.createElement("textarea");a.value=t;a.style.position="fixed";a.style.opacity="0";document.body.appendChild(a);a.select();
    try{document.execCommand("copy")?ok():no()}catch(e){no(e)}a.remove()});
}
$("share").addEventListener("click",async()=>{if(!current)return;
  const url=location.origin+"/?menu="+encodeURIComponent(current.n);
  const text=`오늘의 메뉴는 ${current.n}! 돌림판이 골라 줬어요.`;
  if(navigator.share){try{await navigator.share({title:"오늘의 메뉴는?",text,url});return}catch(e){if(e&&e.name==="AbortError")return}}
  try{await copyText(text+" "+url);toast("공유 링크를 복사했어요. 카톡에 붙여 넣으세요")}
  catch(e){toast("복사하지 못했어요. 주소: "+url)}
});
function setMenus(list){MENUS=(Array.isArray(list)?list:[]).map(d=>clean(String(d.id||""),d)).filter(m=>m&&m.id);loaded=true;
  needFont(all().map(m=>m.n)).then(()=>{if(!spinning)draw()});
  if(!spinning)refresh();if(!$("admin").hidden)renderAdmin();else statusText();openShared()}
async function api(method,body){
  const r=await fetch("/api/menus",{method,headers:{"content-type":"application/json","x-admin-token":PW},body:JSON.stringify(body)});
  const j=await r.json().catch(()=>({}));
  if(r.status===401){canEdit=false;PW="";try{sessionStorage.removeItem("tm-tok")}catch(e){}renderAdmin();throw new Error("로그인이 풀렸어요. 다시 로그인해 주세요.")}
  if(!r.ok)throw new Error(j.error||"저장하지 못했어요. 다시 시도해 주세요.");
  setMenus(j.menus);if(canEdit)loadLog();return j;
}
async function login(pw){
  const r=await fetch("/api/login",{method:"POST",headers:{"x-admin-password":pw}});
  const k=r.ok?await r.clone().json().catch(()=>({})):{};
  if(r.ok&&k.token){PW=k.token;ME=k.user||"";canEdit=true;try{sessionStorage.setItem("tm-tok",k.token)}catch(e){}return true}
  const j=await r.json().catch(()=>({}));
  return j.error||(r.status===401?"비밀번호가 맞지 않아요.":"로그인하지 못했어요. 잠시 뒤 다시 시도해 주세요.");
}
$("alogin").addEventListener("submit",async e=>{e.preventDefault();const pw=$("apw").value;if(!pw)return;
  $("aerr").textContent="";const ok=await login(pw).catch(()=>"로그인하지 못했어요.");
  if(ok===true){$("apw").value="";renderAdmin();toast("관리자로 로그인했어요")}else $("aerr").textContent=ok});
$("aout").addEventListener("click",()=>{PW="";canEdit=false;try{sessionStorage.removeItem("tm-tok")}catch(e){}renderAdmin()});
(async()=>{
  try{const r=await fetch(ADMIN?"/api/menus?fresh="+Date.now():"/api/menus",{cache:"no-store"});if(!r.ok)throw 0;const j=await r.json();src="api";setMenus(j.menus)}
  catch(e){try{const r=await fetch("menus.json");src="file";setMenus(await r.json())}catch(e2){src="file";setMenus([])}}
  // 예전 방식으로 저장된 비밀번호는 지우고, 저장된 토큰이 아직 유효한지만 확인한다
  let tok="";try{sessionStorage.removeItem("tm-pw");tok=sessionStorage.getItem("tm-tok")||""}catch(e){}
  if(tok&&src==="api"){const me=await fetch("/api/login",{method:"POST",headers:{"x-admin-token":tok}}).then(r=>r.ok?r.json():null).catch(()=>null);const ok=!!me;if(ok){ME=me.user||"";PW=tok;canEdit=true;if(!$("admin").hidden)renderAdmin()}else{try{sessionStorage.removeItem("tm-tok")}catch(e){}}}
})();
route();

/* 한글 웹폰트는 글자 묶음별로 나눠 내려받는다. 돌림판(canvas)은 늦게 온 글자를 다시 그리지 않으므로
   메뉴 이름에 쓰인 글자를 모두 미리 불러오고, 새 글자 묶음이 도착할 때마다 다시 그린다. */
function needFont(names){
  if(!document.fonts||!document.fonts.load)return Promise.resolve();
  const t=[...new Set(names.join("")+"조건에맞는메뉴가없어요불러오는중…")].join("");
  return document.fonts.load("46px 'Black Han Sans'",t).catch(()=>{});
}
if(document.fonts){document.fonts.ready.then(()=>{if(!spinning)draw()});
  document.fonts.addEventListener&&document.fonts.addEventListener("loadingdone",()=>{if(!spinning)draw()})}
}
