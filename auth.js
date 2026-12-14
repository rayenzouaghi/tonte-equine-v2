/* Intro, sign up and log in screens */
const A={name:'',phone:'',password:'',ref:'',errors:{},show:false,busy:false};
const clearAuth=()=>Object.assign(A,{password:'',errors:{},show:false,busy:false});

function welcomeView(){
  const stamps=[0,1,2,3,4].map(i=>`<i class="${i<3?'on':''}">${ic('shoe')}</i>`).join('')+'<i class="gift">−50%</i>';
  return `<section class="hero">
    <div><h1>${t('welcome')}</h1><p>${t('intro')}</p>
      <div class="cta"><a class="btn primary" href="#signup">${t('signup')}</a><a class="btn" href="#login">${t('login')}</a></div></div>
    <div class="hero-pic">${horseSVG({parts:['neck','shoulder','body'],coat:COATS.bay})}</div>
  </section>
  <section class="features">
    <article><div class="art pks">${PK.map((p,i)=>`<span><small>${t('p'+i)}</small><b>${p.price}</b><small>${t('cur')}</small></span>`).join('')}</div><h2>${t('f1')}</h2><p>${t('f1b')}</p></article>
    <article><div class="art mini">${stamps}</div><h2>${t('f2')}</h2><p>${t('f2b')}</p></article>
    <article><div class="art trio">${['bay','grey','black'].map(c=>horseSVG({coat:COATS[c]})).join('')}</div><h2>${t('f3')}</h2><p>${t('f3b')}</p></article>
  </section>`;
}

function authField(k,label,type,extra='',hint=''){
  const err=A.errors[k];
  return `<div class="af"><label for="a-${k}">${label}</label>
    <div class="ctl">${k==='phone'?'<span class="prefix" dir="ltr">+216</span>':''}
    <input id="a-${k}" name="${k}" type="${type}" value="${esc(A[k])}" data-auth="${k}" ${extra} ${err?'aria-invalid="true"':''} aria-describedby="m-${k}">
    ${k==='password'?`<button type="button" class="peek" data-a="peek" aria-label="${t('showPw')}" aria-pressed="${A.show}">${ic(A.show?'eyeoff':'eye')}</button>`:''}</div>
    <small id="m-${k}" class="${err?'err':''}">${err?t(err):hint}</small></div>`;
}

function authView(mode){
  const up=mode==='signup';
  return `<section class="auth">
    <div class="auth-side"><div>${horseSVG({parts:up?['neck','shoulder']:['neck','body'],coat:COATS.chestnut})}</div><p>${t('welcome')}</p></div>
    <form class="auth-form" data-form="${mode}" novalidate>
      <h1>${t(up?'signup':'login')}</h1>
      ${up?authField('name',t('name'),'text','autocomplete="name"'):''}
      ${authField('phone',t('phone'),'tel','inputmode="numeric" autocomplete="tel-national" dir="ltr"')}
      ${authField('password',t('password'),A.show?'text':'password',`autocomplete="${up?'new-password':'current-password'}" dir="ltr"`,up?t('pwHint'):'')}
      ${up?authField('ref',`${t('ref')} <em>(${t('optional')})</em>`,'text','dir="ltr" autocomplete="off"'):''}
      ${A.errors.form?`<div class="form-err" role="alert">${t(A.errors.form)}</div>`:''}
      <button class="btn primary wide" type="submit" ${A.busy?'disabled':''}>${t(up?'signup':'login')}</button>
      <p class="switch">${t(up?'haveAcc':'noAcc')} <a href="#${up?'login':'signup'}">${t(up?'login':'signup')}</a></p>
    </form></section>`;
}

async function submitAuth(mode){
  const up=mode==='signup';
  A.errors={};
  if(up&&!A.name.trim())A.errors.name='eName';
  if(digits(A.phone).length!==8)A.errors.phone='ePhone';
  if(up?A.password.length<8:!A.password)A.errors.password='ePw';
  if(Object.keys(A.errors).length){render();document.querySelector('[aria-invalid]')?.focus();return}
  A.busy=true;render();
  try{
    await (up?api.signup(A):api.login(A));
    Object.assign(A,{name:'',phone:'',password:'',ref:'',errors:{},busy:false});
    await reload();
    go(D.user.role==='barber'?'barber':D.horses.length?'book':'horses');
  }catch(e){
    A.busy=false;
    const map={phoneTaken:['phone','eTaken'],badRef:['ref','used'],badLogin:['form','eLogin'],storage:['form','eStore']};
    const [field,msg]=map[e.message]||['form','eAny'];A.errors[field]=msg;render();
  }
}
