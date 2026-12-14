/* Booking, loyalty card, horses, barber board, and navigation */
let D=null;                       /* data of the signed-in user, from api.load() */
let lang='fr'; try{lang=localStorage.getItem('tonte-lang')||((navigator.language||'').startsWith('ar')?'ar':'fr')}catch(e){}
let route='welcome', boardDay=addDays(0), cancelAsk=null;
const blankBooking=()=>({horses:null,pkg:1,parts:['neck','shoulder','body'],sketch:'',erase:false,mane:false,visit:0,date:null,h:null,adding:false,nh:'',nb:'',nn:'',nc:'bay',nphoto:''});
let F=blankBooking();

const t=k=>T[lang][k];
const ic=k=>I[k];
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const money=n=>`${Math.round(n*10)/10} ${t('cur')}`;
const fmtDate=(d,o={weekday:'long',day:'numeric',month:'long'})=>new Intl.DateTimeFormat(lang==='ar'?'ar-TN':'fr-TN',o).format(new Date(d+'T12:00'));
const horseOf=id=>D.horses.find(x=>x.id===id);
const coatOf=b=>COATS[horseOf(b.horses[0])?.coat];
const clipLabel=b=>{
  const p=(b.parts||[]).map(k=>t(k));
  if(b.mane)p.push(t('mane'));
  return p.length?p.join(' + '):t('customClip');
};

const opt=(act,val,on,inner,extra='')=>`<button type="button" class="opt" data-a="${act}" data-v="${val}" aria-pressed="${on}" ${extra}>${inner}</button>`;
const field=(k,label)=>`<label class="f">${label}<input id="f-${k}" type="text" data-f="${k}" value="${esc(F[k])}"></label>`;
const avatar=h=>h.photo?`<img class="pic" src="${h.photo}" alt="">`:horseSVG({coat:COATS[h.coat]});
const coatPick=()=>`<div class="grid g5">${Object.keys(COATS).map(c=>opt('coat',c,F.nc===c,`<span style="display:block;width:100%;max-width:56px;height:24px;background:${COATS[c]};border:1px solid var(--ink)"></span>`,`aria-label="${c}"`)).join('')}</div>`;
const horseForm=()=>`<div style="margin-top:12px;border-top:1px solid var(--line);padding-top:12px">
 <div class="fields">${field('nh',t('hname'))}${field('nb',t('breed'))}${field('nn',t('notes'))}</div>
 <h3>${t('coat')}</h3>${coatPick()}
 <div style="display:flex;gap:8px;margin-top:10px;flex-wrap:wrap"><label class="btn">${ic('camera')}${t('photo')}${F.nphoto?' ✓':''}<input type="file" accept="image/*" data-photo="new"></label>
 <button type="button" class="btn primary" data-a="saveHorse">${ic('check')}${t('save')}</button></div></div>`;

/* ---------- booking ---------- */
function summary(){
  const pr=quote({pkg:F.pkg,count:F.horses.length,visit:F.visit,rewardReady:D.user.rewardReady});
  const hasClip=F.parts.length>0||!!F.sketch||F.mane;
  const why=!F.horses.length?t('pickHorse'):!hasClip?t('pickZone'):F.h===null?t('pickTime'):'';
  const row=(i,a,b,c='')=>`<li class="${c}"><i>${ic(i)}</i><span>${a}</span><b>${b}</b></li>`;
  const partsTxt=F.parts.map(k=>t(k)).join(', ')||(F.sketch?t('customClip'):'—');
  return {why,pr,html:`<ul class="rows">
  ${row('head',F.horses.map(id=>esc(horseOf(id)?.name)).join('، ')||'—','× '+F.horses.length)}
  ${row('clipper',t('p'+F.pkg)+' · '+partsTxt,money(pr.base))}
  ${row('cal',F.h===null?'—':fmtDate(F.date,{weekday:'short',day:'numeric',month:'short'}),F.h===null?'':`<bdi dir="ltr">${hh(F.h)}</bdi>`)}
  ${pr.reward?row('gift',t('loyal'),'−'+money(pr.reward),'minus'):''}
  ${pr.multi?row('horses',t('multi')(pr.multiPct),'−'+money(pr.multi),'minus'):''}
  ${row('truck',t('visit'),pr.freeVisit?t('free'):money(pr.visit),pr.freeVisit?'minus':'')}
  </ul><div class="total"><span>${t('total')}</span><span class="price">${money(pr.total)}</span></div>
  <ul class="rows">${row('cash',t('deposit'),money(pr.dep))}${row('check',t('rest'),money(pr.total-pr.dep))}</ul>
  <button class="btn primary wide" data-a="confirm" ${why?'disabled':''}>${why||t('confirm')}</button>`};
}
function bookView(){
  const mine=D.horses, days=[...Array(7).keys()].map(i=>addDays(i));
  if(F.horses===null)F.horses=mine.slice(0,1).map(h=>h.id);
  F.horses=F.horses.filter(id=>mine.some(h=>h.id===id));
  const n=slotsNeeded(F.pkg,F.horses.length);
  if(!F.date)F.date=days.find(d=>HOURS.some(h=>canStart(D.busy,d,h,n)))||days[0];
  if(F.h!==null&&!canStart(D.busy,F.date,F.h,n))F.h=null;
  const s=summary(), head=(i,k)=>`<h2><b>${i}</b>${t(k)}</h2>`, coat=COATS[horseOf(F.horses[0])?.coat];
  return `<div class="cols"><div class="panel">
  <section class="step">${head(1,'horse')}
   <div class="grid auto">${mine.map(h=>opt('horse',h.id,F.horses.includes(h.id),`${avatar(h)}<span class="name">${esc(h.name)}</span>`)).join('')}
   ${opt('adding','',F.adding,`<span class="big" style="padding-block:14px">${ic('plus')}</span><span class="name">${t('add')}</span>`)}</div>
   ${F.adding?horseForm():''}
  </section>
  <section class="step">${head(2,'pack')}<div class="grid g3">${PK.map((p,i)=>opt('pkg',i,F.pkg===i,`
    <span class="name">${t('p'+i)}</span>
    <span class="price">${p.price}<small>${t('cur')}</small></span>
    <span class="services">${SV.map((k,j)=>`<span class="${p.sv[j]?'':'off'}" title="${t('s'+j)}">${ic(k)}</span>`).join('')}</span>
    <ul class="pkg-list">
      ${SV.map((k,j)=>`<li class="${p.sv[j]?'inc':'exc'}">${t('s'+j)}</li>`).join('')}
      ${p.freeVisit?`<li class="inc" style="color:var(--tan)">+ ${t('freeTransport')}</li>`:''}
    </ul>`)).join('')}</div></section>
  <section class="step">${head(3,'clip')}
   <p class="sub" style="margin:0 0 10px">${t('drawHint')}</p>
   <div class="clip-editor">
    <div>
     <div class="canvas-wrap">
      ${horseSVG({parts:F.parts,mane:F.mane,coat})}
      <canvas id="clipCanvas" width="390" height="300"></canvas>
     </div>
     <div class="draw-bar">
      <button type="button" class="btn" data-a="modeDraw" aria-pressed="${!F.erase}">${t('brushDraw')}</button>
      <button type="button" class="btn" data-a="modeErase" aria-pressed="${F.erase}">${t('brushErase')}</button>
      <button type="button" class="btn" data-a="clearDraw">${ic('x')}${t('clearDraw')}</button>
     </div>
    </div>
    <div>
     <div class="legend"><span><i style="background:var(--brand)"></i>${t('toClip')}</span><span><i style="background:${coat||'var(--hide)'}"></i>${t('keep')}</span></div>
     <div class="grid g6">${PARTS.map(p=>opt('part',p,F.parts.includes(p),`<span class="name">${t(p)}</span>`)).join('')}</div>
     <button class="toggle" data-a="mane" aria-pressed="${F.mane}"><i>${ic('scissors')}</i><span>${t('mane')}</span><span class="box">${F.mane?'✓':''}</span></button>
    </div>
   </div>
  </section>
  <section class="step">${head(4,'place')}<div class="grid g4">${FEE.map((f,i)=>opt('visit',i,F.visit===i,`<span class="big">${ic(i?'truck':'stable')}</span><span class="name">${t('v'+i)}</span><span class="sub">${PK[F.pkg].freeVisit&&i>0?`<s>${money(f)}</s> ${t('free')}`:(f?'+ '+money(f):money(0))}</span>`)).join('')}</div></section>
  <section class="step">${head(5,'time')}
   <div class="days">${days.map(d=>`<button class="day" data-a="date" data-v="${d}" aria-pressed="${F.date===d}"><span>${fmtDate(d,{weekday:'short'})}</span><b>${+d.slice(8)}</b><span>${fmtDate(d,{month:'short'})}</span></button>`).join('')}</div>
   <div class="slots">${HOURS.map(h=>{
     if(!isPast(F.date,h)&&isTaken(D.busy,F.date,h)){const w=D.waits.some(w=>w.date===F.date&&w.h===h);return `<button class="slot full ${w?'waiting':''}" data-a="wait" data-v="${h}" aria-label="${t('waitList')} ${hh(h)}"><s>${hh(h)}</s>${ic('bell')}</button>`}
     return `<button class="slot" data-a="hour" data-v="${h}" aria-pressed="${F.h===h}" ${canStart(D.busy,F.date,h,n)?'':'disabled'}>${hh(h)}</button>`}).join('')}</div>
  </section></div>
  <aside class="slip">${s.html}</aside></div>
  <div class="mbar"><span class="price">${money(s.pr.total)}</span><button class="btn primary" data-a="confirm" ${s.why?'disabled':''}>${s.why||t('confirm')}</button></div>`;
}

/* ---------- interactive drawing canvas on horse ---------- */
function setupCanvas(){
  const cv=document.getElementById('clipCanvas');
  if(!cv)return;
  const ctx=cv.getContext('2d');
  const clipPath=new Path2D(H_BODY);

  if(F.sketch){
    const img=new Image();
    img.onload=()=>{ctx.clearRect(0,0,390,300);ctx.drawImage(img,0,0,390,300)};
    img.src=F.sketch;
  }

  let drawing=false, lastX=0, lastY=0;
  const pos=e=>{
    const r=cv.getBoundingClientRect();
    return [(e.clientX-r.left)*(390/r.width), (e.clientY-r.top)*(300/r.height)];
  };
  const stroke=(x1,y1,x2,y2)=>{
    ctx.save();
    ctx.clip(clipPath);
    ctx.lineCap='round';
    ctx.lineJoin='round';
    ctx.lineWidth=F.erase?24:18;
    if(F.erase){
      ctx.globalCompositeOperation='destination-out';
      ctx.strokeStyle='rgba(0,0,0,1)';
    }else{
      ctx.globalCompositeOperation='source-over';
      ctx.strokeStyle=getComputedStyle(document.documentElement).getPropertyValue('--brand').trim()||'#243447';
    }
    ctx.beginPath();
    ctx.moveTo(x1,y1);
    ctx.lineTo(x2,y2);
    ctx.stroke();
    ctx.restore();
  };

  cv.onpointerdown=e=>{
    e.preventDefault();
    cv.setPointerCapture(e.pointerId);
    drawing=true;
    [lastX,lastY]=pos(e);
    stroke(lastX,lastY,lastX+0.1,lastY+0.1);
  };
  cv.onpointermove=e=>{
    if(!drawing)return;
    const [x,y]=pos(e);
    stroke(lastX,lastY,x,y);
    [lastX,lastY]=[x,y];
  };
  const end=()=>{
    if(!drawing)return;
    drawing=false;
    F.sketch=cv.toDataURL('image/png');
    render();
  };
  cv.onpointerup=end;
  cv.onpointercancel=end;
}

/* ---------- loyalty card and my appointments ---------- */
const beforeAfter=(b,edit)=>{
  if(!edit&&!b.before&&!b.after)return '';
  return `<div class="ba">${['before','after'].map(k=>{
    const pic=b[k]?`<img class="pic" src="${b[k]}" alt="${t(k)}">`:'', input=`<input type="file" accept="image/*" data-photo="${k}:${b.id}">`;
    if(!edit)return pic?`<figure>${pic}<figcaption>${t(k)}</figcaption></figure>`:'';
    return pic?`<figure>${pic}<figcaption>${t(k)}</figcaption><label style="position:absolute;inset:0;cursor:pointer" aria-label="${t(k)}">${input}</label></figure>`:`<label class="btn">${ic('camera')}${t(k)}${input}</label>`;
  }).join('')}</div>`};
const cancelBtn=b=>`<button class="btn danger" data-a="cancel" data-v="${b.id}">${ic('x')}${cancelAsk===b.id?t('sure'):t('cancel')}</button>`;
const details=b=>`<div class="meta"><span>${ic('head')}${b.horses.map(id=>esc(horseOf(id)?.name)).join('، ')}</span><span>${ic('clipper')}${t('p'+b.pkg)} · ${clipLabel(b)}</span><span>${ic(b.visit?'truck':'stable')}${t('v'+b.visit)}</span><span>${ic('cash')}${money(b.total)}</span></div>`;
function cardView(){
  const u=D.user;
  const list=[...D.bookings].sort((a,b)=>(a.status==='booked'?0:1)-(b.status==='booked'?0:1)||a.date.localeCompare(b.date)||a.h-b.h);
  return `${D.waits.filter(w=>w.freed&&!isPast(w.date,w.h)).map(w=>`<div class="note">${ic('bell')}<span>${t('slotFree')}: ${fmtDate(w.date)} <bdi dir="ltr">${hh(w.h)}</bdi></span><button class="btn primary" data-a="take" data-v="${w.id}">${t('bookThis')}</button></div>`).join('')}
  <div class="two"><div class="loyalty"><header><span>${esc(u.name)}</span><bdi dir="ltr">${u.phone}</bdi></header>
   <div class="stamps">${[0,1,2,3,4].map(i=>`<div class="stamp ${i<u.stamps?'on':''}">${ic('shoe')}</div>`).join('')}<div class="stamp gift">−50%</div></div>
   <header style="margin:18px 0 0;align-items:center"><span style="display:flex;gap:8px;align-items:center">${ic('gift')}${t('share')}</span><button class="btn" data-a="copy" data-v="${u.ref}"><bdi dir="ltr">${u.ref}</bdi>${ic('copy')}</button></header></div>
  <div><h3>${t('mine')}</h3><div class="panel">${list.length?list.map(b=>`<div class="item">${horseSVG({parts:b.parts,sketch:b.sketch,mane:b.mane,coat:coatOf(b)})}
   <div><div class="meta"><span class="when">${fmtDate(b.date,{weekday:'short',day:'numeric',month:'short'})} · <bdi dir="ltr">${hh(b.h)}</bdi></span><span class="tag ${b.status}">${t(b.status)}</span></div>${details(b)}${beforeAfter(b)}</div>
   <div class="actions">${b.status==='booked'?cancelBtn(b):''}</div></div>`).join(''):`<div class="empty">${ic('cal')}${t('none')}<br><a class="btn primary" href="#book" style="margin-top:12px">${t('book')}</a></div>`}</div></div></div>`;
}

/* ---------- horses ---------- */
function horsesView(){
  return `${D.horses.length?'':`<div class="note">${ic('head')}<span>${t('first')}</span></div>`}
  <div class="grid" style="grid-template-columns:repeat(auto-fill,minmax(min(240px,100%),1fr));gap:16px;align-items:start">${D.horses.map(h=>`<article class="panel">
   <div style="padding:14px;border-bottom:1px solid var(--line)">${avatar(h)}</div>
   <div style="padding:14px"><h3 style="display:flex;gap:10px;align-items:center"><span style="width:14px;height:14px;background:${COATS[h.coat]};border:1px solid var(--ink)"></span>${esc(h.name)}</h3>
   <div class="sub">${esc(h.breed)||'—'}</div>${h.notes?`<div class="sub">${esc(h.notes)}</div>`:''}
   ${(h.lastParts?.length||h.lastSketch)?`<div style="display:flex;gap:10px;align-items:center;margin-top:10px;border-top:1px solid var(--line);padding-top:10px"><div style="width:80px">${horseSVG({parts:h.lastParts,sketch:h.lastSketch,coat:COATS[h.coat]})}</div><span class="sub">${t('last')}<br><b style="color:var(--ink)">${(h.lastParts||[]).map(k=>t(k)).join(', ')||t('customClip')}</b></span></div>`:''}
   <div style="display:flex;gap:8px;margin-top:10px;flex-wrap:wrap"><button class="btn primary" data-a="bookHorse" data-v="${h.id}">${ic('cal')}${t('bookThis')}</button><label class="btn">${ic('camera')}${t('photo')}<input type="file" accept="image/*" data-photo="h:${h.id}"></label></div></div></article>`).join('')}
   <article class="panel" style="padding:14px"><h3>${ic('plus')} ${t('add')}</h3>${horseForm()}</article></div>`;
}

/* ---------- barber ---------- */
const wa=(phone,text)=>`https://wa.me/216${phone}?text=${encodeURIComponent(text)}`;
function barberView(){
  const list=D.bookings.filter(b=>b.date===boardDay&&b.status!=='cancelled').sort((a,b)=>a.h-b.h);
  const waits=D.waits.filter(w=>w.date>=addDays(0));
  const stat=(i,v,l)=>`<div><i>${ic(i)}</i><span><b>${v}</b><span class="sub">${l}</span></span></div>`;
  return `<div class="datebar"><button class="btn" data-a="day" data-v="-1" aria-label="-1">${ic('prev')}</button><span>${fmtDate(boardDay)}</span><button class="btn" data-a="day" data-v="1" aria-label="+1">${ic('next')}</button></div>
  <div class="stats">${stat('cal',list.length,t('appts'))}${stat('head',list.reduce((a,b)=>a+b.horses.length,0),t('nh'))}${stat('cash',money(list.reduce((a,b)=>a+b.total,0)),t('income'))}</div>
  <div class="panel board">${list.length?list.map(b=>{const o=D.clients[b.userId]||{name:'',phone:''};return `<div class="item"><div class="hour">${hh(b.h)}</div>
   ${horseSVG({parts:b.parts,sketch:b.sketch,mane:b.mane,coat:coatOf(b)})}
   <div><div class="meta"><span class="when">${esc(o.name)}</span><bdi dir="ltr">${o.phone}</bdi><span class="tag ${b.status}">${t(b.status)}</span></div>${details(b)}${beforeAfter(b,true)}</div>
   <div class="actions">${b.status==='booked'?`<button class="btn primary" data-a="attend" data-v="${b.id}">${ic('check')}${t('attend')}</button><a class="btn" target="_blank" rel="noopener" href="${wa(o.phone,t('msg')(o.name,fmtDate(b.date),hh(b.h)))}">${ic('wa')}${t('remind')}</a>${cancelBtn(b)}`:''}</div></div>`}).join(''):`<div class="empty">${ic('cal')}${t('none')}</div>`}</div>
  ${waits.length?`<h3 style="margin-top:20px">${t('waitList')}</h3><div class="panel">${waits.map(w=>{const o=D.clients[w.userId]||{name:'',phone:''};return `<div class="note" style="margin:0;border-width:0 0 1px">${ic('bell')}<span><b>${esc(o.name)}</b> · ${fmtDate(w.date)} <bdi dir="ltr">${hh(w.h)}</bdi></span>${w.freed?`<a class="btn" target="_blank" rel="noopener" href="${wa(o.phone,t('freeMsg')(o.name,fmtDate(w.date),hh(w.h)))}">${ic('wa')}${t('remind')}</a>`:''}</div>`}).join('')}</div>`:''}`;
}

/* ---------- navigation ---------- */
const PUBLIC=['welcome','signup','login'];
const allowed=r=>!D?(PUBLIC.includes(r)?r:['book','card','horses','barber'].includes(r)?'login':'welcome')
  :D.user.role==='barber'?'barber':['book','card','horses'].includes(r)?r:D.horses.length?'book':'horses';
function go(r){if(location.hash==='#'+r)onRoute();else location.hash=r}
function onRoute(){
  const next=allowed(location.hash.slice(1));
  if(next!==route){clearAuth();cancelAsk=null}
  route=next;
  if(location.hash.slice(1)!==next)try{history.replaceState(null,'','#'+next)}catch(e){}
  render();scrollTo(0,0);
}
async function reload(){D=await api.load()}

function header(){
  const brand=`<a class="brand" href="#${D?(D.user.role==='barber'?'barber':'book'):'welcome'}"><span class="mark">${ic('head')}</span>${t('brand')}</a>`;
  const langs=`<div class="lang"><button data-a="lang" data-v="ar" aria-pressed="${lang==='ar'}" lang="ar">ع</button><button data-a="lang" data-v="fr" aria-pressed="${lang==='fr'}" lang="fr">FR</button></div>`;
  if(!D)return `${brand}<div class="side">${route==='welcome'?`<a class="btn" href="#login">${t('login')}</a>`:''}${langs}</div>`;
  const tabs=D.user.role==='barber'?[['barber','clipper']]:[['book','cal'],['card','card'],['horses','head']];
  return `${brand}<nav style="--tabs:${tabs.length}">${tabs.map(([v,i])=>`<a href="#${v}" ${route===v?'aria-current="page"':''}><i>${ic(i)}</i>${t(v)}</a>`).join('')}</nav>
   <div class="side"><span class="who">${esc(D.user.name)}</span><button class="btn" data-a="logout" aria-label="${t('logout')}">${ic('logout')}<span>${t('logout')}</span></button>${langs}</div>`;
}
function render(){
  const y=scrollY, el=document.activeElement, id=el?.id, da=el?.dataset?.a, dv=el?.dataset?.v;
  document.documentElement.lang=lang;document.documentElement.dir=lang==='ar'?'rtl':'ltr';
  document.getElementById('top').innerHTML=header();
  document.getElementById('app').innerHTML=route==='welcome'?welcomeView():PUBLIC.includes(route)?authView(route)
    :({book:bookView,card:cardView,horses:horsesView,barber:barberView})[route]();
  if(route==='book')setupCanvas();
  if(id){const n=document.getElementById(id);if(n){n.focus({preventScroll:true});const v=n.value;n.value='';n.value=v}}
  else if(da)document.querySelector(`[data-a="${da}"]${dv===undefined?'':`[data-v="${dv}"]`}`)?.focus({preventScroll:true});
  scrollTo(0,y);
}
let tt;function toast(m){const e=document.getElementById('toast');e.textContent=m;e.hidden=false;clearTimeout(tt);tt=setTimeout(()=>e.hidden=true,3500)}
const ERR={waitDup:'waitDup',slotTaken:'eSlot',storage:'eStore'};
/* run a server action, refresh the data, redraw */
async function act(fn){
  try{const out=await fn();await reload();render();return out??true}
  catch(e){if(e.message==='auth'){await reload();go('login')}else{await reload();render();toast(t(ERR[e.message]||'eAny'))}return false}
}

let sending=false;
const ACT={
  lang:v=>{lang=v;try{localStorage.setItem('tonte-lang',v)}catch(e){}render()},
  peek:()=>{A.show=!A.show;render()},
  logout:async()=>{await api.logout();D=null;F=blankBooking();boardDay=addDays(0);go('welcome')},
  horse:v=>{F.horses=F.horses.includes(v)?F.horses.filter(x=>x!==v):[...F.horses,v];render()},
  adding:()=>{F.adding=!F.adding;render()},
  coat:v=>{F.nc=v;render()},
  saveHorse:async()=>{
    if(!F.nh.trim())return toast(t('eHorse'));
    const h=await act(()=>api.addHorse({name:F.nh,breed:F.nb,notes:F.nn,coat:F.nc,photo:F.nphoto}));
    if(!h)return;
    if(route==='book')F.horses=[...F.horses,h.id];else F.horses=null;
    Object.assign(F,{adding:false,nh:'',nb:'',nn:'',nphoto:''});render();
  },
  pkg:v=>{F.pkg=+v;render()},
  part:v=>{F.parts=F.parts.includes(v)?F.parts.filter(x=>x!==v):[...F.parts,v];render()},
  modeDraw:()=>{F.erase=false;render()},
  modeErase:()=>{F.erase=true;render()},
  clearDraw:()=>{F.sketch='';render()},
  mane:()=>{F.mane=!F.mane;render()},
  visit:v=>{F.visit=+v;render()},date:v=>{F.date=v;F.h=null;render()},hour:v=>{F.h=+v;render()},
  wait:async v=>{if(await act(()=>api.joinWaitlist({date:F.date,h:+v})))toast(t('waitAdd'))},
  take:v=>{const w=D.waits.find(x=>x.id===v);Object.assign(F,{date:w.date,h:w.h,pkg:0,horses:D.horses.slice(0,1).map(h=>h.id)});go('book')},
  confirm:async()=>{
    if(sending||summary().why)return;sending=true;
    const out=await act(()=>api.book({horses:F.horses,pkg:F.pkg,parts:F.parts,sketch:F.sketch,mane:F.mane,visit:F.visit,date:F.date,h:F.h}));
    sending=false;if(!out)return;
    F.h=null;go('card');toast(t('okBook'));
  },
  cancel:v=>{if(cancelAsk!==v){cancelAsk=v;return render()}cancelAsk=null;act(()=>api.cancel(v))},
  attend:v=>act(()=>api.attend(v)),
  day:v=>{boardDay=addDays(+v,boardDay);cancelAsk=null;render()},
  bookHorse:v=>{const h=horseOf(v);F.horses=[h.id];if(h.lastParts?.length)F.parts=[...h.lastParts];if(h.lastSketch)F.sketch=h.lastSketch;go('book')},
  copy:v=>{(navigator.clipboard?navigator.clipboard.writeText(v):Promise.reject()).then(()=>toast(t('copied'))).catch(()=>toast(v))}
};
document.addEventListener('click',e=>{const b=e.target.closest('[data-a]');if(b&&!b.disabled)ACT[b.dataset.a](b.dataset.v)});
document.addEventListener('input',e=>{const {f,auth}=e.target.dataset;if(f)F[f]=e.target.value;if(auth){A[auth]=e.target.value;
  if(A.errors[auth]){delete A.errors[auth];e.target.removeAttribute('aria-invalid');const m=document.getElementById('m-'+auth);m.className='';m.textContent=auth==='password'&&route==='signup'?t('pwHint'):''}}});
document.addEventListener('submit',e=>{e.preventDefault();if(e.target.dataset.form&&!A.busy)submitAuth(e.target.dataset.form)});
document.addEventListener('change',e=>{
  const el=e.target,p=el.dataset.photo;if(!p||!el.files[0])return;
  const r=new FileReader();r.onload=()=>{const img=new Image();img.onload=()=>{
    const k=Math.min(1,480/Math.max(img.width,img.height)),c=document.createElement('canvas');c.width=img.width*k;c.height=img.height*k;c.getContext('2d').drawImage(img,0,0,c.width,c.height);
    const url=c.toDataURL('image/jpeg',.75);
    if(p==='new'){F.nphoto=url;return render()}
    const [a,id]=p.split(':');act(()=>a==='h'?api.setHorsePhoto(id,url):api.setBookingPhoto(id,a,url));
  };img.src=r.result};r.readAsDataURL(el.files[0]);
});
addEventListener('hashchange',onRoute);
reload().then(onRoute);
