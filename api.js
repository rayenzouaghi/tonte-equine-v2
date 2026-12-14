/* =====================================================================
   BACKEND GOES HERE.
   The screens only talk to the server through the `api` object below.
   Today each function reads and writes this browser's storage.
   Replace the body of each one with a fetch() to your server and keep
   the same inputs, outputs and error codes. See README.md.
   ===================================================================== */
const api=(()=>{
  const KEY='tonte-v2';
  const uid=()=>Math.random().toString(36).slice(2,10);
  const empty=()=>({users:[],horses:[],bookings:[],waits:[],session:null});
  let db; try{db=JSON.parse(localStorage.getItem(KEY))}catch(e){} db=db&&db.users?db:empty();
  const save=()=>{try{localStorage.setItem(KEY,JSON.stringify(db))}catch(e){throw new Error('storage')}};
  const fail=code=>{throw new Error(code)};
  async function hash(text){
    if(window.crypto?.subtle){const b=await crypto.subtle.digest('SHA-256',new TextEncoder().encode(text));return [...new Uint8Array(b)].map(x=>x.toString(16).padStart(2,'0')).join('')}
    let n=5381;for(const c of text)n=(n*33^c.charCodeAt(0))>>>0;return String(n);
  }
  const current=()=>db.users.find(u=>u.id===db.session);
  const need=()=>current()||fail('auth');
  const barber=()=>{const u=need();if(u.role!=='barber')fail('forbidden');return u};
  const publicUser=u=>u&&{id:u.id,name:u.name,phone:u.phone,role:u.role,stamps:u.stamps,ref:u.ref};
  const newCode=()=>{let c;do c='CH-'+Math.floor(1000+Math.random()*9000);while(db.users.some(u=>u.ref===c));return c};
  const active=()=>db.bookings.filter(b=>b.status!=='cancelled');
  const rewardReady=u=>u.stamps>=STAMPS_FOR_REWARD&&!db.bookings.some(b=>b.userId===u.id&&b.reward&&b.status==='booked');

  /* Test account for the barber page. DELETE when your server handles roles. */
  async function ensureBarber(){
    if(db.users.some(u=>u.role==='barber'))return;
    db.users.push({id:'barber',name:'Tondeur',phone:'99999999',pass:await hash('barber123'),role:'barber',stamps:0,ref:'CH-0000'});save();
  }

  return {
    async signup({name,phone,password,ref}){
      await ensureBarber();
      phone=digits(phone);
      if(db.users.some(u=>u.phone===phone))fail('phoneTaken');
      let referredBy=null;
      if(ref&&ref.trim()){const f=db.users.find(u=>u.role==='client'&&u.ref===ref.trim().toUpperCase());if(!f)fail('badRef');referredBy=f.id}
      const u={id:uid(),name:name.trim(),phone,pass:await hash(password),role:'client',stamps:0,ref:newCode(),referredBy};
      db.users.push(u);db.session=u.id;save();return publicUser(u);
    },
    async login({phone,password}){
      await ensureBarber();
      const u=db.users.find(x=>x.phone===digits(phone));
      if(!u||u.pass!==await hash(password))fail('badLogin');
      db.session=u.id;save();return publicUser(u);
    },
    async logout(){db.session=null;save()},

    /* everything the signed-in user is allowed to see */
    async load(){
      const u=current();if(!u)return null;
      const all=u.role==='barber', mine=x=>all||x.userId===u.id;
      return {
        user:{...publicUser(u),rewardReady:rewardReady(u)},
        horses:db.horses.filter(mine),
        bookings:db.bookings.filter(mine),
        waits:db.waits.filter(mine),
        busy:active().map(({date,h,n})=>({date,h,n})),      /* no names, only occupied hours */
        clients:Object.fromEntries(db.users.filter(x=>all||x.id===u.id).map(x=>[x.id,{name:x.name,phone:x.phone}]))
      };
    },

    async addHorse({name,breed,notes,coat,photo}){
      const u=need();
      const horse={id:uid(),userId:u.id,name:name.trim(),breed:breed.trim(),notes:notes.trim(),coat,photo,lastParts:[],lastSketch:''};
      db.horses.push(horse);save();return horse;
    },
    async setHorsePhoto(id,photo){const u=need(),h=db.horses.find(x=>x.id===id&&x.userId===u.id)||fail('forbidden');h.photo=photo;save()},

    async book({horses,pkg,parts,sketch,mane,visit,date,h}){
      const u=need();
      if(!horses.length||horses.some(id=>!db.horses.some(x=>x.id===id&&x.userId===u.id)))fail('forbidden');
      const n=slotsNeeded(pkg,horses.length),ready=rewardReady(u);
      if(!canStart(active(),date,h,n))fail('slotTaken');
      const q=quote({pkg,count:horses.length,visit,rewardReady:ready});
      db.bookings.push({
        id:uid(),userId:u.id,date,h,n,horses:[...horses],pkg,
        parts:[...(parts||[])],sketch:sketch||'',mane:!!mane,visit,
        total:q.total,deposit:q.dep,status:'booked',reward:ready,before:'',after:''
      });
      db.waits=db.waits.filter(w=>!(w.userId===u.id&&w.date===date&&w.h===h));
      save();return {made:1,skipped:0};
    },
    async cancel(id){
      const u=need(),b=db.bookings.find(x=>x.id===id&&(u.role==='barber'||x.userId===u.id))||fail('forbidden');
      b.status='cancelled';
      db.waits.forEach(w=>{if(w.date===b.date&&!isTaken(active(),w.date,w.h))w.freed=true});
      save();
    },
    async joinWaitlist({date,h}){
      const u=need();
      if(db.waits.some(w=>w.userId===u.id&&w.date===date&&w.h===h))fail('waitDup');
      db.waits.push({id:uid(),userId:u.id,date,h,freed:false});save();
    },

    /* barber only */
    async attend(id){
      barber();
      const b=db.bookings.find(x=>x.id===id&&x.status==='booked')||fail('forbidden'),o=db.users.find(x=>x.id===b.userId);
      b.status='done';
      o.stamps=b.reward?Math.max(0,o.stamps-STAMPS_FOR_REWARD)+b.horses.length-1:o.stamps+b.horses.length;
      if(o.referredBy&&!o.refPaid){const f=db.users.find(x=>x.id===o.referredBy);o.stamps++;if(f)f.stamps++;o.refPaid=true}
      b.horses.forEach(hid=>{
        const horse=db.horses.find(x=>x.id===hid);
        if(horse){horse.lastParts=[...(b.parts||[])];horse.lastSketch=b.sketch||''}
      });
      save();
    },
    async setBookingPhoto(id,kind,photo){barber();const b=db.bookings.find(x=>x.id===id)||fail('forbidden');b[kind==='after'?'after':'before']=photo;save()}
  };
})();
