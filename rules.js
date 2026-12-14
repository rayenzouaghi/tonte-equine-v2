/* Business rules: change packages, prices and opening hours here.
   Your backend must apply the same rules; never trust a price sent by the browser. */
const PK=[
  {price:80, sv:[1,1,0,0,0], freeVisit:false}, /* Tonte + Pansage */
  {price:90, sv:[1,1,1,0,0], freeVisit:false}, /* + Huile sabots */
  {price:100,sv:[1,1,1,1,1], freeVisit:true}   /* + Douche + Huile poil + Déplacement offert */
];
const SV=['clipper','brush','hoofOil','bath','hairOil'];
const PARTS=['head','neck','shoulder','body','hind','legs'];
const FEE=[0,10,20,35];                 /* travel fee by distance */
const COATS={bay:'#96603a',chestnut:'#b5713f',black:'#4b4743',grey:'#c6c4bf',dun:'#c4a06b'};
const HOURS=[8,9,10,11,12,13,14,15,16,17];
const CLOSING=18;
const DEPOSIT=10;
const STAMPS_FOR_REWARD=5;              /* the next clip is half price */

const pad=n=>String(n).padStart(2,'0');
const iso=d=>`${d.getFullYear()}-${pad(d.getMonth()+1)}-${pad(d.getDate())}`;
const addDays=(n,from)=>{const d=from?new Date(from+'T12:00'):new Date();d.setDate(d.getDate()+n);return iso(d)};
const hh=h=>pad(h)+':00';
const digits=s=>String(s||'').replace(/\D/g,'').replace(/^216(?=\d{8})/,'');
const slotsNeeded=(pkg,count)=>Math.max(1,count);
const isTaken=(busy,date,h)=>busy.some(b=>b.date===date&&h>=b.h&&h<b.h+b.n);
const isPast=(date,h)=>date<addDays(0)||(date===addDays(0)&&h<=new Date().getHours());
const canStart=(busy,date,h,n)=>!isPast(date,h)&&h+n<=CLOSING&&[...Array(n).keys()].every(i=>!isTaken(busy,date,h+i));

function quote({pkg,count,visit,rewardReady}){
  const p=PK[pkg].price, c=Math.max(1,count), base=p*c;
  const reward=rewardReady?p/2:0;
  const extraHorses=Math.max(0,c-1);
  const multiPct=Math.min(0.5, extraHorses*0.10);
  const multi=(base-reward)*multiPct;
  const freeVisit=!!PK[pkg].freeVisit;
  const travel=freeVisit?0:FEE[visit];
  const total=base-reward-multi+travel;
  return {base,reward,multi,multiPct:Math.round(multiPct*100),visit:travel,freeVisit,total,dep:Math.min(DEPOSIT,total)};
}
