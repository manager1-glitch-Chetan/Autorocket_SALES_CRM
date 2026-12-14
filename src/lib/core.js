/* =====================================================================
   AutoRocket CRM — core engine (data, AI agent, sequences, scheduler,
   automations, platform / login). UI-free: React views read `S` / `UI`
   and call these functions; every mutation ends with save() + render().
   ===================================================================== */
/* eslint-disable */

/* ---- bridge to React: render() just notifies the store ---- */
let __listeners = new Set();
let __toasts = [];
let __modal = null;
export function subscribe(fn) { __listeners.add(fn); return () => __listeners.delete(fn); }
function __emit() { __listeners.forEach((f) => f()); }
export const getToasts = () => __toasts;
export const getModal = () => __modal;
/** open a React modal: openModal('orderForm', {oid}) */
export function openModal(type, props = {}) { __modal = { type, props, key: Date.now() + Math.random() }; __emit(); }
export function closeModal() { __modal = null; __emit(); }
/** legacy-style generic dialog: modal(title, html, okLabel, onOk, opts) */
function modal(title, html, ok, cb, opts) { openModal('html', { title, html, ok, cb, opts: opts || {} }); return null; }

const M=60e3,H=36e5,D=864e5;
const $=s=>document.querySelector(s);
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const uid=p=>p+'-'+Math.random().toString(36).slice(2,8);
const money=n=>'₹'+Math.round(Number(n||0)).toLocaleString('en-IN');
const pad=n=>String(n).padStart(2,'0');
const hm=t=>{const d=new Date(t);return pad(d.getHours())+':'+pad(d.getMinutes())};
const dayKey=t=>{const d=new Date(t);return d.getFullYear()+'-'+pad(d.getMonth()+1)+'-'+pad(d.getDate())};
const sod=t=>{const d=new Date(t);d.setHours(0,0,0,0);return d.getTime()};
const MON=['Jan','Feb','Mar','Apr','May','Jun','Jul','Aug','Sep','Oct','Nov','Dec'];
const DOW=['Sun','Mon','Tue','Wed','Thu','Fri','Sat'];
const dShort=t=>{const d=new Date(t);return d.getDate()+' '+MON[d.getMonth()]};
function relDay(t){const diff=Math.round((sod(t)-sod(Date.now()))/D);if(diff===0)return'Today';if(diff===-1)return'Yesterday';if(diff===1)return'Tomorrow';return dShort(t)}
const listTime=t=>sod(t)===sod(Date.now())?hm(t):relDay(t);
const whenLabel=t=>relDay(t)+', '+hm(t);
const toLocalInput=t=>{const d=new Date(t);return`${d.getFullYear()}-${pad(d.getMonth()+1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`};
const AVC=['#2563EB','#0E8FB0','#D98A00','#6E52D6','#C2477A','#16A06A','#E2512F','#4B5D8A'];
const avColor=s=>AVC[[...s].reduce((a,c)=>a+c.charCodeAt(0),0)%AVC.length];
const initials=n=>n.split(' ').map(x=>x[0]).slice(0,2).join('').toUpperCase();
const rnd=i=>{const x=Math.sin(i*99.13+7.7)*10000;return x-Math.floor(x)};
const LOGO=`<svg viewBox="0 0 64 64" aria-hidden="true"><rect width="64" height="64" rx="15" fill="#2563EB"/><path d="M32 11 L40.5 31 H23.5 Z" fill="#fff"/><path d="M23.5 31 H40.5 L39 44 H25 Z" fill="#9DB9F6"/><path d="M23.6 34 L16 46 L25 42 Z M40.4 34 L48 46 L39 42 Z" fill="#9DB9F6" opacity=".85"/><ellipse cx="32" cy="49.5" rx="4.6" ry="5.6" fill="#FFD166"/></svg>`;
const ico={
 dash:'<path d="M3 13h8V3H3zM13 21h8V11h-8zM3 21h8v-6H3zM13 3v6h8V3z"/>',
 inbox:'<path d="M21 12a8.5 8.5 0 0 1-12.6 7.4L3 21l1.6-5.2A8.5 8.5 0 1 1 21 12z"/>',
 users:'<circle cx="9" cy="8" r="3.5"/><path d="M2.5 20c.6-3.6 3.3-5.5 6.5-5.5s5.9 1.9 6.5 5.5M16 4.6a3.5 3.5 0 0 1 0 6.8M18 14.8c2 .6 3.2 2.4 3.5 5.2"/>',
 target:'<circle cx="12" cy="12" r="9"/><circle cx="12" cy="12" r="5"/><circle cx="12" cy="12" r="1.5"/>',
 cal:'<rect x="3" y="4.5" width="18" height="16.5" rx="2"/><path d="M3 9.5h18M8 2.5v4M16 2.5v4"/>',
 cart:'<circle cx="9" cy="20" r="1.5"/><circle cx="18" cy="20" r="1.5"/><path d="M2 3h3l2.6 12.2a1.5 1.5 0 0 0 1.5 1.3h8.6a1.5 1.5 0 0 0 1.5-1.2L21 7.5H6"/>',
 mega:'<path d="M3 10v4a1 1 0 0 0 1 1h3l6 4V5L7 9H4a1 1 0 0 0-1 1zM17 8.5a5 5 0 0 1 0 7"/>',
 clock:'<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3.5 2"/>',
 bot:'<rect x="4" y="7" width="16" height="12" rx="3"/><path d="M12 3v4M9 12.5v1M15 12.5v1M9.5 16h5"/>',
 chart:'<path d="M4 20V10M10 20V4M16 20v-7M22 20H2"/>',
 gear:'<circle cx="12" cy="12" r="3"/><path d="M12 2v3M12 19v3M4.2 4.2l2.1 2.1M17.7 17.7l2.1 2.1M2 12h3M19 12h3M4.2 19.8l2.1-2.1M17.7 6.3l2.1-2.1"/>',
 send:'<path d="M3.4 20.4 21 12 3.4 3.6 3.4 10.2 15 12 3.4 13.8z" fill="currentColor" stroke="none"/>',
 plus:'<path d="M12 5v14M5 12h14"/>',menu:'<path d="M3 6h18M3 12h18M3 18h18"/>',back:'<path d="M15 18l-6-6 6-6"/>',fwd:'<path d="M9 18l6-6-6-6"/>',
 info:'<circle cx="12" cy="12" r="9"/><path d="M12 11v6M12 7.5v.5"/>',x:'<path d="M6 6l12 12M18 6 6 18"/>',
 moon:'<path d="M21 12.8A9 9 0 1 1 11.2 3a7 7 0 0 0 9.8 9.8z"/>',play:'<path d="M7 4v16l13-8z"/>',
 upload:'<path d="M12 16V4M7 9l5-5 5 5M4 16v3a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-3"/>',search:'<circle cx="11" cy="11" r="7"/><path d="m20 20-3.5-3.5"/>',
 trash:'<path d="M4 7h16M9 7V4h6v3M6 7l1 13h10l1-13"/>',copy:'<rect x="8" y="8" width="12" height="12" rx="2"/><path d="M16 8V5a1 1 0 0 0-1-1H5a1 1 0 0 0-1 1v10a1 1 0 0 0 1 1h3"/>',
 form:'<rect x="4" y="3" width="16" height="18" rx="2"/><path d="M8 8h8M8 12h8M8 16h5"/>',check:'<path d="M5 12.5l4.5 4.5L19 7"/>',retry:'<path d="M4 12a8 8 0 0 1 14-5.3L20 9M20 4v5h-5M20 12a8 8 0 0 1-14 5.3L4 15M4 20v-5h5"/>'
};
const KEY='autorocket-crm-v3';
let S=null,CUR_KEY=null,MODE='auth';
const UI={view:'dashboard',active:'c1',filter:'all',q:'',asCustomer:false,agentTab:'overview',side:false,profile:false,mobileChat:false,suggest:{},typing:{},leadView:'temp',orderView:'board',testMsgs:[],fuTab:'due',schedTab:'calendar',calMonth:sod(Date.now()),calSel:dayKey(Date.now()),campTab:'campaigns',range:30,cq:''};
function save(){if(!S||!CUR_KEY)return;try{localStorage.setItem(CUR_KEY,JSON.stringify(S))}catch(e){}}
const byId=id=>S.contacts.find(c=>c.id===id);
const tplByName=n=>S.templates.find(t=>t.name===n);
const seqById=id=>S.sequences.find(s=>s.id===id);
function toast(h){if(S&&S.notifs){S.notifs.unshift({t:Date.now(),h});if(S.notifs.length>40)S.notifs.length=40}const t=document.createElement('div');t.className='toast';t.innerHTML=h;$('#toasts').appendChild(t);setTimeout(()=>t.remove(),3800)}
const STAGES=[['new','New','var(--brand)'],['interested','Interested','var(--violet)'],['negotiation','Negotiation','var(--warm)'],['won','Won','var(--ok)'],['lost','Lost','var(--muted)']];
const TEMPS=[['hot','Hot','var(--hot)'],['warm','Warm','var(--warm)'],['cold','Cold','var(--cold)']];
const stageName=s=>(STAGES.find(x=>x[0]===s)||[0,s])[1];
const tempName=t=>(TEMPS.find(x=>x[0]===t)||[0,t])[1];
const OSTAT=[['new','New'],['confirmed','Confirmed'],['processing','Processing'],['dispatched','Dispatched'],['delivered','Delivered'],['cancelled','Cancelled']];
const lastMsg=c=>c.msgs[c.msgs.length-1];
const lastIn=c=>{let t=0;for(let i=c.msgs.length-1;i>=0;i--)if(c.msgs[i].dir==='in'){t=c.msgs[i].t;break}(S.calls||[]).forEach(x=>{if(x.cid===c.id&&!['no_answer','busy','voicemail'].includes(x.outcome)&&x.at>t)t=x.at});return t||Date.now()};
function orderCalc(o){const sub=o.items.reduce((a,i)=>a+i.q*i.p,0);const disc=o.discType==='%'?sub*(+o.disc||0)/100:(+o.disc||0);const after=Math.max(0,sub-disc+(+o.charge||0));const gst=o.gst?after*.18:0;return{sub,disc,charge:+o.charge||0,gst,total:Math.round(after+gst)}}
const orderTotal=o=>orderCalc(o).total;
function addTL(c,x,w){c.timeline.push({t:Date.now(),x,w:w?1:0})}
const TYPES={whatsapp:'WhatsApp message',call:'Phone call',visit:'Showroom visit',payment:'Payment collection',demo:'Product demo'};
const TYPEIC={whatsapp:'💬',call:'📞',visit:'🏬',payment:'💳',demo:'🚗'};
function computeTemp(c){
  if(c.tempMode==='manual')return c.temp;
  if(c.stage==='lost')return'cold';
  const sc=S.scoring;const idle=(Date.now()-lastIn(c))/D;const eff=c.score-Math.floor(idle/sc.decay)*sc.decayPts;
  return eff>=sc.hot?'hot':eff>=sc.warm?'warm':'cold';
}
function refreshTemps(silent){S.contacts.forEach(c=>{const t=computeTemp(c);if(t!==c.temp){if(!silent)addTL(c,`AI: ${tempName(c.temp)} → ${tempName(t)}`,t==='hot');c.temp=t}})}
const STOP=new Set('ka ki ke hai hain kya me mai main mujhe aap aapka ko se ye wo to bhi and the is a an of for to in on it what how please batao bata do kar karo hoga hogi kitna kitne kitni ji hi hello bhai sir madam'.split(' '));
const tok=s=>s.toLowerCase().replace(/[^a-z0-9₹\u0900-\u097F ]/g,' ').split(/\s+/).filter(w=>w.length>1&&!STOP.has(w));
function retrieve(q,k=2){
  const qt=tok(q);if(!qt.length)return[];const out=[];
  S.docs.forEach(d=>d.chunks.forEach((ch,i)=>{const ct=tok(ch);let sc=0;qt.forEach(w=>{if(ct.some(x=>x===w||(w.length>3&&x.startsWith(w.slice(0,4)))))sc++});if(sc)out.push({doc:d.name,i,text:ch,score:sc/qt.length})}));
  S.faqs.forEach(f=>{const ct=tok(f.q+' '+f.a);let sc=0;qt.forEach(w=>{if(ct.includes(w))sc++});if(sc)out.push({doc:'FAQ',text:f.a,score:sc/qt.length+.05})});
  return out.sort((a,b)=>b.score-a.score).slice(0,k);
}
function matchProducts(t){const l=t.toLowerCase();const found=[];S.products.forEach(p=>{let best=0;p.kw.forEach(k=>{if(l.includes(k))best=Math.max(best,k.length)});if(best)found.push({p,best})});return found.sort((a,b)=>b.best-a.best).map(x=>x.p)}
const matchProduct=t=>matchProducts(t)[0]||null;
const has=(t,arr)=>arr.some(w=>new RegExp('(^|[^a-z])'+w+'([^a-z]|$)','i').test(t));
function detectIntent(t,c){
  const l=t.toLowerCase();
  if(c&&c.pendingOrder&&has(l,['yes','haan','han','ha','ok','okay','confirm','confirmed','done','theek','thik','kar do','pakka']))return'ORDER_CONFIRMED';
  if(has(l,['complaint','problem','kharab','refund','fraud','settle nahi','pareshan','worst','bekar']))return'COMPLAINT';
  if(has(l,['talk to','call me','call karo','manager','human','insaan','agent','baat karni']))return'HUMAN_REQUIRED';
  if(has(l,['not interested','nahi chahiye','no thanks','abhi nahi','mat bhejo','stop']))return'NOT_INTERESTED';
  if(has(l,['discount','kam karo','kam me','less','offer do','best price','negotiable'])||/\d[\d,]*\s*(me|mein|rs|₹)?\s*(kar|de)\s*(doge|denge|do)/.test(l)||/₹?\s?\d{4,6}\s*(me|mein)\b/.test(l))return'NEGOTIATION';
  if(has(l,['order','lena hai','le lunga','le lungi','book','buy','kharidna','purchase','karwana hai','book karo']))return'ORDER_INTENT';
  if(has(l,['kal batata','kal bataunga','kal bataungi','decide karke','soch ke','sochke','baad me','later','next week','kal decide']))return'FOLLOW_UP';
  if(has(l,['price','rate','cost','kitne','kitna','kitni','premium','charges','₹','rupees','fees']))return'PRICE_INQUIRY';
  if(has(l,['hi','hello','hey','namaste','namaskar','good morning','hii'])&&tok(t).length<=1)return'GREETING';
  if(matchProduct(t))return'PRODUCT_INQUIRY';
  return'QUESTION';
}
const isHi=t=>/[\u0900-\u097F]/.test(t)||has(t,['kya','hai','mujhe','chahiye','kitna','kitne','batao','karna','kar','aap','hoga','nahi','haan','theek','kal','lena','ka','ki','ke','me','kaise','karein','kab','kahan','milega','maine','aapka','dekha','bhejiye','bhejo','hoon','karo','mera','meri','bhara','batayein','batao']);
function aiRespond(c,text){
  const A=S.agent,hi=isHi(text),first=(c.name||'').split(' ')[0],ji=hi?first+' ji':first;
  let intent=detectIntent(text,c);const prods=matchProducts(text);const prod=prods[0]||null;const hits=retrieve(text);
  if(!prod&&has(text,['bike','scooter','scooty','truck','health','life','home loan','tyre','tyres'])&&['PRICE_INQUIRY','PRODUCT_INQUIRY','ORDER_INTENT','QUESTION'].includes(intent))intent='OUT_OF_SCOPE';
  let reply='',stage=c.stage,order_intent=false,fu=null,human=false,conf=.9,product=prod?prod.name:null,reason='';
  let score=Math.max(0,Math.min(99,c.score+(S.scoring.pts[intent]||0)));
  switch(intent){
    case'GREETING':reply=hi?`Namaste ${ji}! Main ${A.name} hoon, ${A.business} se. Insurance, accessories ya detailing — bataiye kis cheez me madad karun?`:`Hello ${first}! I'm ${A.name} from ${A.business}. How can I help you today — insurance, accessories or detailing?`;conf=.95;break;
    case'PRICE_INQUIRY':case'PRODUCT_INQUIRY':{
      const lt=text.toLowerCase();
      if(prod&&intent==='PRODUCT_INQUIRY'&&hits.length&&hits[0].score>=.5&&has(text,['warranty','guarantee','time','din','installation','colour','colours','color','kaise','kab','process','fitting'])){reply=(hi?`${ji}, `:'')+hits[0].text;reason='Answered from knowledge base'}
      else if(prod&&(/zero|combo/.test(lt)&&/compre|creta|suv|premium|insurance|policy/.test(lt)||prod.id==='p3'&&/premium|creta|policy/.test(lt))){reply=hi?`${ji}, Comprehensive + Zero Dep combo SUV ke liye ₹21,900/year hai (₹18,500 + ₹3,400). Isme parts par depreciation nahi katta. Kya main order request bana doon?`:`${first}, the Comprehensive + Zero Dep combo for SUVs is ₹21,900/year. Shall I create an order request?`;product='Comprehensive + Zero Dep combo';score=Math.max(score,80);reason='Combo price from price list'}
      else if(prods.length>1){const tot=prods.reduce((a,p)=>a+p.price,0);reply=(hi?`${ji}, `:`${first}, `)+prods.map(p=>`${p.name} ${money(p.price)}`).join(' + ')+(hi?` — total ${money(tot)}. Order bana doon?`:` — total ${money(tot)}. Shall I create the order?`);product=prods.map(p=>p.name).join(' + ');reason='Multiple products matched'}
      else if(prod){reply=hi?`${ji}, ${prod.name} ${money(prod.price)} ${prod.unit} hai. ${prod.desc} Aur kuch jaanna hai ya order karna chahenge?`:`${first}, ${prod.name} is ${money(prod.price)} ${prod.unit}. ${prod.desc} Would you like more details or to place an order?`;reason='Product matched in catalogue'}
      else if(hits.length&&hits[0].score>=.34){reply=(hi?`${ji}, `:'')+hits[0].text;reason='Answered from knowledge base'}
      else{reply=hi?`${ji}, aap kis product ka price jaanna chahte hain? Hamare paas car insurance, dashcam, seat covers aur ceramic coating hai.`:`${first}, which product would you like the price for? We have car insurance, dashcams, seat covers and ceramic coating.`;conf=.6}
      break;}
    case'ORDER_INTENT':{
      let list=prods.length?prods:(c.interest?matchProducts(c.interest):[]);if(!list.length)list=[S.products[0]];
      const qm=text.match(/(\d{1,2})\s*(car|cars|gaadi|pcs|piece|set|nos|qty|unit)/i);const q=qm?Math.min(20,+qm[1]):1;
      c.pendingOrder={items:list.map(p=>({pid:p.id,n:p.name,q,p:p.price}))};order_intent=true;product=list.map(p=>p.name).join(' + ');
      const tot=list.reduce((a,p)=>a+p.price*q,0);const lines=list.map(p=>`• ${p.name} × ${q} — ${money(p.price*q)}`).join('\n');
      reply=hi?`Badhiya ${ji}! Aapka order:\n${lines}\nTotal ${money(tot)}. Kya main isko confirm kar doon? (Haan / Nahi)`:`Great ${first}! Your order:\n${lines}\nTotal ${money(tot)}. Shall I confirm it? (Yes / No)`;
      reason='Buying intent — asking confirmation before creating order';break;}
    case'ORDER_CONFIRMED':{
      const id='ORD-'+(S.orderSeq++);
      const o={id,cid:c.id,items:c.pendingOrder.items,status:'new',source:'WhatsApp AI',created:Date.now(),pay:'Pending',method:'UPI',paid:0,disc:0,discType:'₹',charge:0,gst:false,date:'',address:'',notes:''};S.orders.unshift(o);c.pendingOrder=null;
      score=Math.max(score,95);stage='won';product=o.items.map(i=>i.n).join(' + ');reply=hi?`Order confirm ho gaya ${ji}! 🎉 Order ID ${id}, total ${money(orderTotal(o))}. Payment UPI, card ya showroom par cash se kar sakte hain. Shukriya!`:`Your order is confirmed ${first}! 🎉 Order ID ${id}, total ${money(orderTotal(o))}. You can pay by UPI, card or cash. Thank you!`;
      addTL(c,`Order ${id} created by AI`);triggerSeq('order_confirmed',c,{order_id:id,amount:money(orderTotal(o))});if(c.id!=='test')toast(`<b>New order</b> ${id} from ${esc(c.name)}`);reason='Customer confirmed pending order';break;}
    case'NEGOTIATION':human=!!A.cannot.discounts;stage='negotiation';
      reply=hi?`${ji}, price list ke hisaab se rate fixed hai aur discount sirf branch manager approve kar sakte hain. Main aapki request unhe forward kar rahi hoon.`:`${first}, our prices are fixed and only the branch manager can approve a discount. I'm forwarding your request.`;reason='Discount request — AI not allowed to change price';break;
    case'FOLLOW_UP':{const due=sod(Date.now())+D+10*H;fu=due;
      if(c.fuMode==='auto')S.followups.push(newFu({cid:c.id,due,text:hi?`Hi ${ji}, kal aapne ${c.interest||'hamare products'} ke baare me poocha tha. Kya aapne decide kiya? 🙂`:`Hi ${first}, just checking in about ${c.interest||'our products'}. Have you decided?`,status:'scheduled',source:'AI · customer asked for time'}));
      else S.followups.push(newFu({cid:c.id,due,text:'Customer asked for time — fill follow-up',status:'todo',source:'AI · customer asked for time',mode:'manual',priority:'Medium'}));
      reply=hi?`Bilkul ${ji}, koi jaldi nahi. Main kal subah 10 baje aapko reminder bhej dungi. 🙂`:`Sure ${first}, take your time. I'll remind you tomorrow at 10 AM. 🙂`;addTL(c,'Follow-up set for tomorrow 10:00',1);reason='Customer asked for time';break;}
    case'NOT_INTERESTED':stage='lost';S.followups.forEach(f=>{if(f.cid===c.id&&['scheduled','todo'].includes(f.status))f.status='cancelled'});
      reply=hi?`Koi baat nahi ${ji}. Jab bhi zarurat ho, bas message kar dijiye. 🙏`:`No problem ${first}. Message us anytime. 🙏`;reason='Pending follow-ups cancelled';break;
    case'OUT_OF_SCOPE':conf=.4;reply=hi?`${ji}, ye abhi hamari list me nahi hai — hum car insurance, dashcam, seat covers aur ceramic coating dete hain. Main team se confirm karke batati hoon.`:`${first}, that isn't in our current range. I'll check with the team for you.`;reason='Not in knowledge base — not inventing an answer';break;
    case'COMPLAINT':case'HUMAN_REQUIRED':human=true;
      reply=intent==='COMPLAINT'?(hi?`${ji}, maaf kijiye aapko pareshani hui. Main aapka case team ko de rahi hoon, ${ownerName().split(' ')[0]} ji aapse turant baat karenge.`:`I'm sorry for the trouble, ${first}. Passing this to our team now.`):(hi?`Zaroor ${ji}, main aapko team se connect kar rahi hoon.`:`Of course ${first}, connecting you to our team now.`);reason=intent==='COMPLAINT'?'Complaint detected':'Customer asked for a person';break;
    default:
      if(hits.length&&hits[0].score>=.3){reply=(hi?`${ji}, `:'')+hits[0].text;conf=Math.min(.95,.5+hits[0].score/2);reason='Answered from knowledge base'}
      else{conf=.35;human=true;reply=hi?`${ji}, is baare me mere paas confirmed jaankari nahi hai. Main team se confirm karke aapko batati hoon.`:`${first}, I don't have confirmed information on that. Let me check with the team.`;reason='No knowledge found — not inventing an answer'}
  }
  if(conf*100<A.threshold)human=true;
  if(stage==='new'&&score>=35&&!['NOT_INTERESTED','GREETING'].includes(intent))stage='interested';
  const tmp=Object.assign({},c,{score,stage,msgs:c.msgs.concat([{dir:'in',t:Date.now()}])});const temp=computeTemp(tmp);
  return{reply,intent,lead_temperature:temp.toUpperCase(),lead_stage:stage.toUpperCase(),lead_score:score,product,order_intent,followup_required:!!fu,followup_at:fu?whenLabel(fu):null,human_required:human,confidence:+conf.toFixed(2),sources:hits.map(h=>h.doc).filter((v,i,a)=>a.indexOf(v)===i),reason,_stage:stage,_temp:temp};
}
function applyDecision(c,d){
  const prev=c.stage,pt=c.temp;c.score=d.lead_score;c.stage=d._stage;if(c.stage==='interested'&&c.score>=75)c.stage='qualified';if(d.product&&!['GREETING','QUESTION'].includes(d.intent))c.interest=d.product;
  if(c.tempMode==='auto')c.temp=d._temp;
  if(prev!==c.stage){addTL(c,`Stage: ${stageName(prev)} → ${stageName(c.stage)}`);if(c.stage==='interested'&&prev==='new')triggerSeq('lead_interested',c,{})}
  if(pt!==c.temp){addTL(c,`AI: ${tempName(pt)} → ${tempName(c.temp)} (score ${c.score})`,c.temp==='hot');if(c.temp==='hot'){toast(`<b>Hot lead</b> ${esc(c.name)} — score ${c.score}`);triggerSeq('lead_hot',c,{})}if(c.temp==='cold')triggerSeq('lead_cold',c,{})}
  if(d.human_required&&c.mode!=='human'){c.mode='human';c.assigned=ownerName();addTL(c,'Handed to team: '+d.reason,1);toast(`<b>Team needed</b> ${esc(c.name)} — ${esc(d.reason)}`);
    S.followups.push(newFu({cid:c.id,due:Date.now()+30*M,text:d.reason,status:'todo',source:'AI · handover',mode:'manual',type:'call',priority:'High'}))}
  c.lastDecision=d;
}
const FIELDS=[['name','First name'],['full_name','Full name'],['interest','Product interest'],['business','Business name'],['order_id','Last order ID'],['amount','Last order amount'],['phone','Phone number']];
function valueFor(f,c,extra){
  extra=extra||{};if(!f)return'';if(f.startsWith('custom:'))return f.slice(7);
  const lastO=c?S.orders.find(o=>o.cid===c.id):null;
  switch(f){case'name':return c?c.name.split(' ')[0]:'Customer';case'full_name':return c?c.name:'Customer Name';case'interest':return(c&&c.interest)||'hamare products';case'business':return S.agent.business;
    case'order_id':return extra.order_id||(lastO?lastO.id:'ORD-1024');case'amount':return extra.amount||(lastO?money(orderTotal(lastO)):'₹21,900');case'phone':return c?c.phone:'';}
  return'';
}
const tplVars=body=>[...new Set((body.match(/{{(\d+)}}/g)||[]).map(x=>+x.replace(/\D/g,'')))].sort((a,b)=>a-b);
function fillTpl(t,map,c,extra){return t.body.replace(/{{(\d+)}}/g,(m,n)=>valueFor((map||t.map||{})[n]||'name',c,extra)||m)}
function fillText(t,c,v){return t.replace(/{{name}}/g,c.name.split(' ')[0]+' ji').replace(/{{interest}}/g,c.interest||'hamare products').replace(/{{order_id}}/g,v.order_id||'').replace(/{{amount}}/g,v.amount||'')}
function stepText(st,c,v){const t=st.tpl&&tplByName(st.tpl);return t?fillTpl(t,t.map,c,v):fillText(st.text,c,v)}
function newFu(o){return Object.assign({id:uid('f'),status:'scheduled',source:'Manual',mode:'auto',type:'whatsapp',caller:'',priority:'Medium',assignee:'',notes:'',tpl:'',outcome:''},o)}
const TRIG={lead_interested:'Customer becomes Interested',lead_hot:'AI marks lead Hot',lead_cold:'AI marks lead Cold',order_confirmed:'Order confirmed',order_delivered:'Order delivered',renewal_due:'Policy renewal due',no_reply_3d:'No reply for 3 days'};
function triggerSeq(trig,c,vars){
  if(c.id==='test')return;
  if(c.fuMode==='manual'){if(trig==='order_confirmed')S.followups.push(newFu({cid:c.id,due:Date.now()+H,text:'Send order confirmation & payment details',status:'todo',source:'Order confirmed · manual mode',mode:'manual',type:'payment',priority:'High'}));return}
  let seqs=S.sequences.filter(s=>s.active&&s.trigger===trig);
  if(trig==='lead_interested'&&c.fuSeq){const own=seqById(c.fuSeq);if(own&&own.active)seqs=[own]}
  seqs.forEach(s=>{if(trig!=='order_confirmed'&&c.seqStarted.includes(s.id))return;startSeq(s,c,vars)});
}
function startSeq(s,c,vars){
  let base=Date.now();s.runs++;if(!c.seqStarted.includes(s.id))c.seqStarted.push(s.id);
  s.steps.forEach(st=>{if(st.unit==='min')base+=st.wait*M;else if(st.unit==='hour')base+=st.wait*H;else{base=sod(base)+st.wait*D;const[h,mi]=(st.time||'10:00').split(':');base+=(+h)*H+(+mi)*M}
    S.followups.push(newFu(st.channel==='call'?{cid:c.id,due:Math.max(base,Date.now()+M),text:'AI call: '+fillText(st.text||'check interest',c,vars||{}),type:'call',caller:'ai',source:'Sequence: '+s.name}:{cid:c.id,due:Math.max(base,Date.now()+M),text:stepText(st,c,vars||{}),tpl:st.tpl||'',source:'Sequence: '+s.name}))});
  addTL(c,`Auto follow-up started: ${s.name} (${s.steps.length} messages)`);
}
function setFuMode(c,mode){
  if(c.fuMode===mode)return;c.fuMode=mode;
  if(mode==='manual'){let n=0;S.followups.forEach(f=>{if(f.cid===c.id&&f.status==='scheduled'&&f.mode==='auto'&&f.source.startsWith('Sequence')){f.status='cancelled';n++}});addTL(c,'Follow-up set to Manual');toast(`${esc(c.name.split(' ')[0])}: <b>Manual</b> follow-up${n?` · ${n} auto message${n>1?'s':''} stopped`:''}`)}
  else{if(!c.fuSeq)c.fuSeq=S.settings.defaultSeq;addTL(c,'Follow-up set to Auto');toast(`${esc(c.name.split(' ')[0])}: <b>Auto</b> follow-up via ${esc((seqById(c.fuSeq)||{}).name||'sequence')}`)}
}
function audienceList(a){if(!a)return[];switch(a.type){case'all':return S.contacts.filter(c=>c.stage!=='lost');case'stage':return S.contacts.filter(c=>c.stage===a.value);case'temp':return S.contacts.filter(c=>c.temp===a.value&&c.stage!=='lost');case'tag':return S.contacts.filter(c=>c.tags.includes(a.value));case'contacts':return S.contacts.filter(c=>(a.value||[]).includes(c.id));default:return[]}}
function audLabel(a){if(!a)return'—';switch(a.type){case'all':return'All active contacts';case'stage':return'Stage: '+stageName(a.value);case'temp':return tempName(a.value)+' leads';case'tag':return'Tag: '+a.value;case'contacts':return(a.value||[]).length+' selected contacts';case'event':return'Customer who triggers the event'}return''}
const allTags=()=>[...new Set(S.contacts.flatMap(c=>c.tags))];
function runsOn(s,day){if(!s.active&&s.repeat!=='once')return false;const d=new Date(day);
  switch(s.repeat){case'once':return s.date===dayKey(day);case'daily':return sod(day)>=sod(Date.now())-D*40;case'weekly':return(s.days||[]).includes(d.getDay());case'monthly':return d.getDate()===+s.mday;default:return false}}
function nextRun(s){if(!s.active||s.repeat==='event')return null;const[h,mi]=(s.time||'10:00').split(':').map(Number);
  for(let i=0;i<62;i++){const day=sod(Date.now())+i*D;if(runsOn(s,day)){const t=day+h*H+mi*M;if(t>Date.now())return t}}return null}
function repeatLabel(s){switch(s.repeat){case'once':return'Once on '+dShort(new Date(s.date).getTime())+' at '+s.time;case'daily':return'Every day at '+s.time;case'weekly':return'Every '+(s.days||[]).map(d=>DOW[d]).join(', ')+' at '+s.time;case'monthly':return'Every month on day '+s.mday+' at '+s.time;case'event':return'When '+(TRIG[s.event]||s.event).toLowerCase()+(s.delay?` · after ${s.delay} day${s.delay>1?'s':''}`:' · instantly')}return''}
function runSchedule(s){const t=tplByName(s.tpl);const list=audienceList(s.aud);if(!t||!list.length){toast('No contacts match this audience yet.');return}
  list.forEach(c=>S.followups.push(newFu({cid:c.id,due:Date.now()-1,text:fillTpl(t,s.map,c),tpl:t.name,source:'Schedule: '+s.name})));
  s.sentCount+=list.length;s.lastRun=Date.now();save();processDue();toast(`<b>${esc(s.name)}</b> queued for ${list.length} contacts`)}
function pushMsg(c,dir,text,meta){const msg={id:uid('m'),dir,text,t:Date.now(),status:dir==='in'?'':'sent',meta:meta||null};c.msgs.push(msg);
  if(dir!=='in'){setTimeout(()=>{msg.status='delivered';save();refreshChat()},900);setTimeout(()=>{msg.status='read';save();refreshChat()},2600)}return msg}
function customerSays(c,text){
  pushMsg(c,'in',text);if(UI.active!==c.id||UI.view!=='inbox')c.unread++;save();render();
  if(c.mode==='human'||!S.agent.live)return;
  UI.typing[c.id]=true;refreshChat();
  setTimeout(()=>{UI.typing[c.id]=false;const d=aiRespond(c,text);
    if(c.mode==='hybrid'){UI.suggest[c.id]=d;applyDecision(c,Object.assign({},d,{human_required:false}));c.lastDecision=d}
    else{pushMsg(c,'ai',d.reply,{intent:d.intent,score:d.lead_score,temp:d._temp,product:d.product,sources:d.sources,conf:d.confidence});applyDecision(c,d)}
    save();render()},900+Math.random()*600);
}
function processDue(manual){if(!S||MODE!=='client')return;
  const dueCalls=S.followups.filter(f=>f.status==='scheduled'&&f.type==='call'&&f.caller==='ai'&&f.due<=Date.now());
  dueCalls.forEach(f=>{const c=byId(f.cid);if(!c||LIVE[c.id])return;f.status='calling';startBgCall(c,{fid:f.id,purpose:f.text.replace(/^AI call: /,''),attempt:f.attempt||1})});
  if(dueCalls.length){save();toast(`<b>${dueCalls.length} AI call${dueCalls.length>1?'s':''}</b> started from follow-ups`)}
  const due=S.followups.filter(f=>f.status==='scheduled'&&f.type==='whatsapp'&&f.due<=Date.now());
  if(!due.length){if(manual&&!dueCalls.length)toast('No messages or calls are due right now.');if(dueCalls.length)render();return}
  due.forEach((f,i)=>{f.status='queued';setTimeout(()=>{f.status='sending';render()},400+i*200);
    setTimeout(()=>{if(!S)return;const c=byId(f.cid);if(!c||rnd(f.id.length+i+Date.now()%7)<.04){f.status='failed';f.error='Recipient not on WhatsApp (131026)';save();render();return}
      f.status='sent';pushMsg(c,'out',f.text,{intent:'SCHEDULED',source:f.source});setTimeout(()=>{f.status='delivered';save();render()},900);save();render()},900+i*200)});
  render();toast(`<b>Scheduler</b> queued ${due.length} message${due.length>1?'s':''}`);
}
const NAV=[['g','Workspace'],['dashboard','Dashboard','dash'],['inbox','Inbox','inbox'],['contacts','Contacts','users'],['leads','Leads','target'],['followups','Follow-ups','cal'],['orders','Orders','cart'],
  ['g','Automation'],['scheduler','Scheduler','clock'],['calls','AI Calling','phone'],['campaigns','Campaigns & templates','mega'],['g','Marketing'],['pages','Landing pages','layout'],['social','Social posts & leads','share'],['g','Intelligence'],['agent','AI Agent','bot'],['analytics','Analytics','chart'],['settings','Settings','gear']];
const TITLES={pages:['Landing pages','Build pages with AI and drag & drop — every form fill becomes a lead'],pageEditor:['Page editor','Drag blocks, edit text, publish and share'],social:['Social posts & leads','Post to Instagram, Facebook and WhatsApp — AI turns interest into leads'],calls:['AI Calling','AI calls customers, records every call and books the next step'],contact:['Contact','Everything about this customer in one place'],dashboard:['Dashboard','Everything happening on WhatsApp today'],inbox:['Inbox','WhatsApp conversations — AI and team replies'],contacts:['Contacts','Every person who messaged you, scored by AI'],leads:['Leads','Hot, warm and cold leads — set by AI from each chat'],followups:['Follow-ups','Auto messages from campaigns and manual tasks for your team'],orders:['Orders','Orders from WhatsApp and your team'],scheduler:['Scheduler','When each message goes out, and to whom'],campaigns:['Campaigns & templates','Broadcasts and WhatsApp message templates'],agent:['AI Agent','Who your AI is, what it knows and how it decides'],analytics:['Analytics','How conversations turn into revenue'],settings:['Settings','WhatsApp number, team and defaults']};
function counts(){const eod=sod(Date.now())+D;return{unread:S.contacts.reduce((a,c)=>a+c.unread,0),dueFu:S.followups.filter(f=>['scheduled','todo'].includes(f.status)&&f.due<eod).length,newO:S.orders.filter(o=>o.status==='new').length,hot:S.contacts.filter(c=>c.temp==='hot'&&!['won','lost'].includes(c.stage)).length,todo:S.followups.filter(f=>f.status==='todo').length,callsQ:S.dialer.queue.filter(q=>['waiting','retry'].includes(q.status)).length+S.followups.filter(f=>f.status==='scheduled'&&f.type==='call'&&f.caller==='ai').length,callsToday:S.calls.filter(x=>x.at>=sod(Date.now())).length}}
const last=n=>{const out=[];for(let i=n-1;i>=0;i--)out.push(sod(Date.now())-i*D);return out};
const VIEWS={};
function filteredChats(){let list=[...S.contacts].sort((a,b)=>(lastMsg(b)?.t||0)-(lastMsg(a)?.t||0));const f=UI.filter;
  if(f==='unread')list=list.filter(c=>c.unread);else if(['hot','warm','cold'].includes(f))list=list.filter(c=>c.temp===f);else if(f==='mine')list=list.filter(c=>c.assignee===meName());else if(f==='unassigned')list=list.filter(c=>!c.assignee);else if(f==='open')list=list.filter(c=>c.cstatus!=='resolved');else if(f==='resolved')list=list.filter(c=>c.cstatus==='resolved');else if(f==='human')list=list.filter(c=>c.mode==='human');else if(f==='social')list=list.filter(c=>c.channel&&c.channel!=='whatsapp'||['Instagram','Facebook','Landing page','Instagram DM','Facebook Ads'].includes(c.source));
  if(UI.q){const q=UI.q.toLowerCase();list=list.filter(c=>c.name.toLowerCase().includes(q)||c.phone.includes(q)||c.msgs.some(m=>m.text.toLowerCase().includes(q)))}return list}
function dayEvents(day){const k=dayKey(day);const ev=[];
  S.followups.filter(f=>dayKey(f.due)===k&&f.status!=='cancelled').forEach(f=>ev.push({t:f.due,k:f.type==='whatsapp'?'fu':'tk',label:(byId(f.cid)||{name:'?'}).name.split(' ')[0],sub:f.source,f}));
  S.campaigns.filter(c=>dayKey(c.at)===k).forEach(c=>ev.push({t:c.at,k:'cp',label:c.name,sub:'Campaign · '+audLabel(c.aud),c}));
  S.schedules.filter(s=>s.repeat!=='event'&&runsOn(s,sod(day))&&s.active).forEach(s=>{const[h,mi]=(s.time||'10:00').split(':');ev.push({t:sod(day)+h*H+mi*M,k:'sc',label:s.name,sub:'Schedule · '+audLabel(s.aud),s})});
  return ev.sort((a,b)=>a.t-b.t)}
const PRESETS=[['consultant','Helpful consultant','Asks one question at a time, recommends the right plan.'],['closer','Sales closer','Short replies, nudges toward the order every time.'],['support','Calm support','Patient and detailed, hands over early.']];
const contactOpts=sel=>S.contacts.map(c=>`<option value="${c.id}" ${c.id===sel?'selected':''}>${esc(c.name)} · ${tempName(c.temp)}</option>`).join('');
const tplOpts=(sel,none)=>(none?`<option value="">${none}</option>`:'')+['Marketing','Utility','Authentication'].map(cat=>{const l=S.templates.filter(t=>t.cat===cat);return l.length?`<optgroup label="${cat}">${l.map(t=>`<option value="${esc(t.name)}" ${t.name===sel?'selected':''}>${esc(t.name)}${t.status!=='approved'?' ('+(t.status==='review'?'in review':t.status)+')':''}</option>`).join('')}</optgroup>`:''}).join('');
function readMap(ov,prefix){const m={};ov.querySelectorAll(`[data-map][data-p="${prefix}"]`).forEach(s=>{const n=s.dataset.map;m[n]=s.value==='custom'?'custom:'+(ov.querySelector(`[data-mapc="${n}"][data-p="${prefix}"]`).value||''):s.value});return m}
function chunkText(t){const clean=t.replace(/\s+/g,' ').trim();const sents=clean.match(/[^.!?\n]+[.!?]?/g)||[clean];const out=[];let cur='';sents.forEach(s=>{if((cur+s).length>380&&cur){out.push(cur.trim());cur=''}cur+=s+' '});if(cur.trim())out.push(cur.trim());return out.slice(0,200)}
function loadScript(src){return new Promise((res,rej)=>{const s=document.createElement('script');s.src=src;s.onload=res;s.onerror=rej;document.head.appendChild(s)})}
async function extract(file){const ext=file.name.split('.').pop().toLowerCase();
  if(['txt','csv','md','json'].includes(ext))return await file.text();
  if(ext==='pdf'){if(!window.pdfjsLib){await loadScript('https://cdnjs.cloudflare.com/ajax/libs/pdf.js/2.16.105/pdf.min.js');window.pdfjsLib.GlobalWorkerOptions.workerSrc='https://cdnjs.cloudflare.com/ajax/libs/pdf.js/2.16.105/pdf.worker.min.js'}
    const pdf=await window.pdfjsLib.getDocument({data:await file.arrayBuffer()}).promise;let t='';for(let i=1;i<=Math.min(pdf.numPages,60);i++){const pg=await pdf.getPage(i);const c=await pg.getTextContent();t+=c.items.map(x=>x.str).join(' ')+'\n'}return t}
  if(ext==='xlsx'||ext==='xls'){if(!window.XLSX)await loadScript('https://cdnjs.cloudflare.com/ajax/libs/xlsx/0.18.5/xlsx.full.min.js');const wb=window.XLSX.read(await file.arrayBuffer());return wb.SheetNames.map(n=>window.XLSX.utils.sheet_to_csv(wb.Sheets[n]).split('\n').filter(Boolean).map(r=>r.replace(/,/g,', ')+'.').join('\n')).join('\n')}
  if(ext==='docx'){if(!window.mammoth)await loadScript('https://cdnjs.cloudflare.com/ajax/libs/mammoth/1.6.0/mammoth.browser.min.js');return(await window.mammoth.extractRawText({arrayBuffer:await file.arrayBuffer()})).value}
  throw new Error('Unsupported file type')}
async function ingest(files){for(const file of files){const ext=file.name.split('.').pop().toLowerCase();const d={id:uid('d'),name:file.name,type:ext==='xls'?'xlsx':ext,size:file.size>1e6?(file.size/1e6).toFixed(1)+' MB':Math.max(1,Math.round(file.size/1e3))+' KB',at:Date.now(),status:'processing',step:0,chunks:[]};
  S.docs.unshift(d);render();
  try{const text=await extract(file);d.step=1;render();await new Promise(r=>setTimeout(r,400));d.chunks=chunkText(text);d.step=2;render();await new Promise(r=>setTimeout(r,400));if(!d.chunks.length)throw new Error('No readable text — scanned PDFs need OCR on the server');d.status='indexed';d.step=3;toast(`<b>${esc(file.name)}</b> indexed · ${d.chunks.length} chunks`)}
  catch(err){S.docs=S.docs.filter(x=>x!==d);toast(`Could not read ${esc(file.name)}: ${esc(err.message||'try a text-based file')}`)}save();render()}}
Object.assign(ico,{phone:'<path d="M5 4h4l2 5-2.5 1.5a11 11 0 0 0 5 5L15 13l5 2v4a2 2 0 0 1-2 2A16 16 0 0 1 3 6a2 2 0 0 1 2-2"/>',bell:'<path d="M6 8a6 6 0 1 1 12 0c0 7 3 9 3 9H3s3-2 3-9M10.3 21a1.9 1.9 0 0 0 3.4 0"/>',dl:'<path d="M12 4v12M7 11l5 5 5-5M4 20h16"/>',user:'<circle cx="12" cy="8" r="4"/><path d="M4 21c1-4.5 4.4-7 8-7s7 2.5 8 7"/>'});
const LIVE={};
const OUTC={interested:['Wants to buy','ok',30],callback:['Call back later','warm',5],info:['Wants details on WhatsApp','brand',10],negotiation:['Asked for discount','violet',15],not_interested:['Not interested','muted',-50],no_answer:['No answer','danger',-3],busy:['Busy','warm',-2],voicemail:['Voicemail','muted',-2]};
const CONNECTED=o=>!['no_answer','busy','voicemail'].includes(o);
const fmtDur=s=>s?`${Math.floor(s/60)}:${pad(s%60)}`:'0:00';
const VOICES=[['Riya','Female · Hindi + English · warm'],['Ananya','Female · English · crisp'],['Arjun','Male · Hindi · confident'],['Kabir','Male · Hinglish · friendly']];
const SOURCES=['WhatsApp','Facebook Ads','Instagram','Google Ads','Website','Walk-in','Referral','AI call','Import','Manual'];
const INTEG=[['WhatsApp Cloud API','Send and receive WhatsApp messages and templates',true],['Exotel voice','Phone numbers, call recording and transcripts for AI calls',true],['Razorpay','Payment links in orders and payment reminders',true],['Facebook Lead Ads','Leads from Facebook and Instagram ads land in Contacts',true],['Google Sheets','Two-way sync of contacts and orders',false],['Website form','Embed a form; leads arrive with source Website',false],['Zoho Books','Push confirmed orders as invoices',false],['Google Calendar','Showroom visits and team calls as events',false]];
function fuLabel(f){return f.type==='call'&&f.caller==='ai'?'🤖 AI call':TYPEIC[f.type]+' '+TYPES[f.type]}
function cbOptions(){const T=sod(Date.now());const dm=((1-new Date().getDay())+7)%7||7;return[['kal shaam 6 baje','tomorrow at 6 PM',T+D+18*H],['parso subah 11 baje','the day after tomorrow at 11 AM',T+2*D+11*H],['2 ghante baad','in 2 hours',Date.now()+2*H],['Monday ko 10 baje','on Monday at 10 AM',T+dm*D+10*H]]}
function pickOutcome(c){const r=Math.random();if(r<.16)return'no_answer';if(r<.21)return'busy';if(r<.24)return'voicemail';
  const w=c.temp==='hot'?{interested:45,callback:20,info:15,negotiation:12,not_interested:8}:c.temp==='warm'?{interested:18,callback:30,info:32,negotiation:8,not_interested:12}:{interested:6,callback:22,info:30,negotiation:4,not_interested:38};
  let x=Math.random()*100;for(const k in w){x-=w[k];if(x<=0)return k}return'info'}
function buildCall(c,outcome,o){o=o||{};const A=S.agent,first=c.name.split(' ')[0],p=matchProduct(c.interest||'')||S.products[0];const at=o.at||Date.now();
  const cb=cbOptions()[o.cb??Math.floor(Math.random()*4)];const att=o.attempt||1,mx=S.dialer.settings.maxAttempts,retry=S.dialer.settings.retryMins;const disc=Math.round(p.price*.85/100)*100;const what=c.interest||p.name;
  const L=[];const ai=t=>L.push({who:'ai',text:t}),cu=t=>L.push({who:'cust',text:t});
  if(outcome==='voicemail')ai(`Namaste ${first} ji, main ${A.name} bol rahi hoon ${A.business} se. Aapko ${what} ki details WhatsApp par bhej rahi hoon. Dhanyavaad!`);
  else if(CONNECTED(outcome)){
    ai(`Namaste ${first} ji, main ${A.name} bol rahi hoon ${A.business} se.${S.voice.rules.consent?' Ye call quality ke liye record ho rahi hai.':''} Kya abhi 2 minute baat ho sakti hai?`);
    cu(outcome==='callback'?'Haan boliye, jaldi.':'Haan ji, boliye.');
    ai(`Aapne ${what} ke baare me poocha tha. ${p.name} ${money(p.price)} ${p.unit} hai — ${p.desc}`);
    if(outcome==='interested'){cu('Haan mujhe lena hai. Payment kaise karna hoga?');ai(`Main abhi aapke WhatsApp par order details aur UPI link bhej rahi hoon. ${p.name}, total ${money(p.price)}. Confirm kar doon?`);cu('Haan, confirm kar do.');ai('Dhanyavaad! Order ban gaya hai, link 2 minute me WhatsApp par aa jayega.')}
    if(outcome==='callback'){cu(`Abhi main gaadi chala raha hoon, ${cb[0]} call karna.`);ai(`Bilkul ${first} ji, main ${cb[0]} call karungi. Dhanyavaad!`)}
    if(outcome==='info'){cu('Mujhe detail me WhatsApp par bhej do, family se baat karke bataunga.');ai('Zaroor, main brochure aur price abhi WhatsApp kar rahi hoon. 2 din baad ek baar call karke pooch loon?');cu('Haan theek hai.')}
    if(outcome==='negotiation'){cu(`Price thoda zyada hai. ${money(disc)} me ho jayega?`);ai('Price list ke hisaab se rate fixed hai, lekin main aapki request manager ko de rahi hoon — woh aaj hi aapse baat karenge.');cu('Ok, dekhte hain.')}
    if(outcome==='not_interested'){cu('Nahi ji, abhi zarurat nahi hai. Maine kahin aur se le liya.');ai(`Koi baat nahi ${first} ji. Future me zarurat ho to WhatsApp kar dijiye. Dhanyavaad!`)}
  }
  let ts=3;L.forEach(l=>{l.t=ts;ts+=Math.max(4,Math.round(l.text.length/13))});const dur=L.length?ts:0;
  const T0=sod(Date.now());
  const R={interested:[`${first} confirmed ${p.name} (${money(p.price)}) on the call and asked how to pay. Order created; UPI link sent on WhatsApp.`,'positive',{product:p.name,budget:money(p.price),objection:'None',decision:'Ready to buy'},{type:'whatsapp',due:T0+D+11*H,reason:'Payment pending — WhatsApp reminder tomorrow 11 AM'}],
    callback:[`${first} was busy (driving) and asked for a call back ${cb[1]}. Still interested in ${what}.`,'neutral',{product:p.name,objection:'Busy at the time',best_time:cb[1]},{type:'call',due:cb[2],reason:`Customer asked to call back ${cb[1]}`}],
    info:[`${first} is considering ${p.name}. Wants details on WhatsApp and will decide after talking to family. No price objection.`,'positive',{product:p.name,objection:'Needs family approval',decision:'Considering'},{type:'call',due:T0+2*D+11*H,reason:'Gave 2 days to discuss with family — AI calls again'}],
    negotiation:[`${first} likes ${p.name} but asked for ${money(disc)} (about 15% off). AI did not promise a discount; manager should call today.`,'neutral',{product:p.name,budget:money(disc),objection:'Price'},{type:'team',due:Date.now()+2*H,reason:'Discount needs manager approval — team call in 2 hours'}],
    not_interested:[`${first} is not interested — already bought elsewhere. Follow-ups stopped.`,'negative',{product:p.name,objection:'Bought elsewhere'},null],
    no_answer:[`Call not answered (attempt ${att} of ${mx}).`,'neutral',{},att<mx?{type:'call',due:Date.now()+retry*M,reason:`No answer — retry in ${retry>=60?retry/60+' hours':retry+' minutes'} (attempt ${att+1} of ${mx})`}:{type:'whatsapp',due:Date.now()+M,reason:`No answer after ${mx} attempts — WhatsApp sent instead`}],
    busy:[`Line was busy (attempt ${att}).`,'neutral',{},{type:'call',due:Date.now()+60*M,reason:'Line busy — retry in 1 hour'}],
    voicemail:['Reached voicemail. Left a short message and sent details on WhatsApp.','neutral',{},{type:'call',due:T0+D+18*H,reason:'Voicemail — evening calls connect better, retry tomorrow 6 PM'}]}[outcome];
  return{id:uid('call'),cid:c.id,dir:'out',agent:'AI',at,dur,outcome,purpose:o.purpose||`Follow up on ${what}`,transcript:L,summary:R[0],sentiment:R[1],extracted:R[2],next:R[3],attempt:att,pid:p.id};
}
const inWindow=()=>{const h=hm(Date.now());return h>=S.dialer.settings.from&&h<S.dialer.settings.to};
const recentCall=(c,days)=>S.calls.some(x=>x.cid===c.id&&x.at>Date.now()-days*D);
const RULES=[['hotNoReply','Hot leads not called in 3 days',c=>c.temp==='hot'&&!['won','lost'].includes(c.stage)&&!recentCall(c,3)],['newLead','New leads quiet for over an hour',c=>c.stage==='new'&&Date.now()-lastIn(c)>H],['renewal','Customers tagged Renewal',c=>c.tags.includes('Renewal')&&c.stage!=='lost'&&!recentCall(c,7)],['overdue','Leads with overdue follow-ups',c=>S.followups.some(f=>f.cid===c.id&&['scheduled','todo'].includes(f.status)&&f.due<Date.now())],['cold','Cold leads to re-engage',c=>c.temp==='cold'&&c.stage!=='lost'&&!recentCall(c,30)]];
function addToDialer(ids,reason){let n=0;ids.forEach(cid=>{if(S.dialer.queue.some(q=>q.cid===cid&&['waiting','calling','retry'].includes(q.status)))return;S.dialer.queue.unshift({id:uid('q'),cid,reason,attempts:0,status:'waiting',nextTry:0});n++});return n}
function fillFromRules(){let n=0;RULES.forEach(([k,l,fn])=>{if(S.dialer.settings.rules[k])n+=addToDialer(S.contacts.filter(fn).map(c=>c.id),l)});save();return n}
function dialerTick(){if(!S||MODE!=='client')return;const d=S.dialer;if(!d||!d.running)return;if(d.settings.hours&&!inWindow())return;
  if(d.settings.autoFill)fillFromRules();let slots=d.settings.concurrency-Object.keys(LIVE).length;if(slots<=0)return;let started=0;
  const ready=d.queue.filter(q=>['waiting','retry'].includes(q.status)&&q.nextTry<=Date.now()).reverse();
  for(const q of ready){if(slots<=0)break;const c=byId(q.cid);if(!c){q.status='skipped';q.note='Contact removed';continue}if(LIVE[c.id])continue;
    if(c.dnd&&S.voice.rules.dnd){q.status='skipped';q.note='Number on DND';started++;continue}
    q.status='calling';q.attempts++;slots--;started++;
    startBgCall(c,{purpose:q.reason,attempt:q.attempts,viaDialer:true,onEnd:call=>{q.last=call.outcome;q.callId=call.id;
      if(['no_answer','busy'].includes(call.outcome)&&q.attempts<d.settings.maxAttempts){q.status='retry';q.nextTry=Date.now()+(call.outcome==='busy'?60:d.settings.retryMins)*M}else q.status='done';
      if(!d.queue.some(x=>['waiting','calling'].includes(x.status))&&!d.settings.autoFill)toast('<b>Dialer</b> finished the queue');save()}})}
  if(started){save();render()}}
function openContact(id){UI.view='contact';UI.contactId=id;UI.side=false;UI.cTab='activity';render();const v=$('#view');if(v)v.scrollTop=0}
let rr=0;
function newContact(o){const own=S.settings.assign==='owner'||!S.team.length?ownerName():S.team[(rr++)%S.team.length].n;const c=Object.assign({id:uid('c'),channel:'whatsapp',handle:'',name:'',phone:'',email:'',city:'Raipur',lang:'Hinglish',source:'Manual',owner:own,dnd:false,stage:'new',score:10,temp:'cold',tempMode:'auto',fuMode:S.settings.fuDefault,fuSeq:S.settings.fuDefault==='auto'?S.settings.defaultSeq:'',seqStarted:[],interest:'',budget:'',mode:'ai',unread:0,notes:'',assigned:'Riya (AI)',tags:[],summary:'',timeline:[{t:Date.now(),x:'Contact created'}],msgs:[],pendingOrder:null,lastDecision:null},o);S.contacts.push(c);return c}
const CSVH=['name','phone','city','source','interest','stage','temperature','score','owner','tags'];
function toCSV(list){const q=v=>{v=String(v??'');return /[",\n]/.test(v)?'"'+v.replace(/"/g,'""')+'"':v};return[CSVH.join(',')].concat(list.map(c=>[c.name,c.phone,c.city,c.source,c.interest,c.stage,c.temp,c.score,c.owner,c.tags.join('; ')].map(q).join(','))).join('\n')}
function parseCSV(t){const rows=[];let cur=[''],q=false;for(let i=0;i<t.length;i++){const ch=t[i];if(q){if(ch==='"'){if(t[i+1]==='"'){cur[cur.length-1]+='"';i++}else q=false}else cur[cur.length-1]+=ch}else if(ch==='"')q=true;else if(ch===',')cur.push('');else if(ch==='\n'||ch==='\r'){if(ch==='\r'&&t[i+1]==='\n')i++;rows.push(cur);cur=['']}else cur[cur.length-1]+=ch}if(cur.length>1||cur[0])rows.push(cur);return rows.filter(r=>r.some(x=>x.trim()))}
const _anaBase=VIEWS.analytics;
const _setBase=VIEWS.settings;
Object.assign(ico,{layout:'<rect x="3" y="3" width="18" height="18" rx="2"/><path d="M3 9h18M9 21V9"/>',share:'<circle cx="18" cy="5" r="3"/><circle cx="6" cy="12" r="3"/><circle cx="18" cy="19" r="3"/><path d="M8.6 13.5l6.8 4M15.4 6.5l-6.8 4"/>',spark:'<path d="M12 3l1.8 5.2L19 10l-5.2 1.8L12 17l-1.8-5.2L5 10l5.2-1.8zM19 16l.8 2.2L22 19l-2.2.8L19 22l-.8-2.2L16 19l2.2-.8z"/>'});
SOURCES.push('Instagram DM','Facebook','Landing page','LinkedIn','YouTube');
const PLAT={instagram:['Instagram','IG','linear-gradient(45deg,#F58529,#DD2A7B,#8134AF)'],facebook:['Facebook','f','#1877F2'],whatsapp:['WhatsApp Status','WA','#25D366'],linkedin:['LinkedIn','in','#0A66C2'],google:['Google Business','G','#EA4335'],youtube:['YouTube Shorts','▶','#E62117']};
const SRCMAP={instagram:'Instagram',facebook:'Facebook',whatsapp:'WhatsApp',linkedin:'LinkedIn',google:'Google Ads',youtube:'YouTube'};
const pick=a=>a[Math.floor(Math.random()*a.length)];
function shade(hex,amt){const n=parseInt(hex.replace('#',''),16);let r=n>>16,g=n>>8&255,b=n&255;const f=1+amt/100;r=Math.max(0,Math.min(255,Math.round(r*f)));g=Math.max(0,Math.min(255,Math.round(g*f)));b=Math.max(0,Math.min(255,Math.round(b*f)));return'#'+[r,g,b].map(x=>x.toString(16).padStart(2,'0')).join('')}
const chBadge=c=>c.channel==='instagram'?'<span class="chn" style="background:linear-gradient(45deg,#F58529,#DD2A7B)" title="Instagram">IG</span>':c.channel==='facebook'?'<span class="chn" style="background:#1877F2" title="Messenger">FB</span>':'';
const chLabel=c=>c.channel==='instagram'?'Instagram DM · @'+esc(c.handle||c.name):c.channel==='facebook'?'Messenger · '+esc(c.name):esc(c.phone);
const BLOCKS=[['hero','Hero banner','🏁'],['features','Features','✨'],['offer','Offer & price','🏷️'],['form','Lead form','📝'],['countdown','Countdown','⏳'],['testimonial','Reviews','⭐'],['faq','FAQ','❓'],['cta','WhatsApp button','💬'],['image','Image','🖼️'],['text','Text','🔤']];
const BLOCKNAME=Object.fromEntries(BLOCKS.map(b=>[b[0],b[1]]));
const LISTKEYS={features:['icon','title','text'],testimonial:['quote','name','meta'],faq:['q','a']};
const SCHEMA={hero:[['badge','Badge','text'],['title','Headline','area'],['sub','Sub-headline','area'],['btn','Button text','text'],['action','Button opens','sel',[['form','Lead form'],['whatsapp','WhatsApp chat']]],['btn2','WhatsApp button (optional)','text'],['emoji','Icon (emoji)','text'],['img','Image','img'],['bg','Background','sel',[['brand','Brand colour'],['light','Light']]]],
  features:[['title','Heading','text'],['items','One per line — icon | title | text','list']],
  offer:[['title','Heading','text'],['price','Offer price','text'],['old','Old price','text'],['note','Note','text'],['points','What they get (one per line)','lines'],['btn','Button text','text']],
  form:[['title','Heading','text'],['sub','Sub-text','text'],['fields','Fields','fields'],['btn','Button text','text'],['thanks','Thank-you message','area']],
  countdown:[['title','Heading','text'],['days','Ends in (days)','num']],
  testimonial:[['title','Heading','text'],['items','One per line — quote | name | detail','list']],
  faq:[['title','Heading','text'],['items','One per line — question | answer','list']],
  cta:[['title','Heading','text'],['sub','Sub-text','text'],['btn','Button text','text']],
  image:[['img','Image','img'],['caption','Caption','text']],text:[['title','Heading','text'],['body','Text','area']]};
const SW=['#2563EB','#0E8FB0','#16A06A','#D98A00','#E2512F','#6E52D6','#C2477A','#14181F'];
const FEAT={Insurance:[['🔧','Cashless at 40+ garages','Raipur ke top garages me bina payment repair.'],['⚡','Policy in 30 minutes','Documents WhatsApp karo, policy turant.'],['📞','Claim help 24×7','Surveyor 24 ghante me visit karta hai.']],
  Accessories:[['🛠️','Free installation','45 minute me fitting — showroom ya ghar par.'],['✅','1-year warranty','Replacement warranty included.'],['🚚','Free pickup','10 km tak free pickup & drop.']],
  Detailing:[['💎','3-year gloss','9H ceramic protection with yearly check.'],['🧼','Expert team','Trained detailers, premium products.'],['🚚','Free pickup','10 km tak free pickup & drop.']]};
function heads(p,disc,o,i){const hi=o.lang!=='English';const H=hi?[`${p.name} — ab sirf ${money(disc)}`,`Is ${o.offer||'season'} apni gaadi ko dijiye ${p.name}`,`${p.name}: Raipur ka best price, aaj hi book karein`]:[`${p.name} for just ${money(disc)}`,`Treat your car to ${p.name} this ${o.offer||'season'}`,`${p.name} — Raipur's best price, book today`];return H[i%3]}
function aiPageBlocks(o){const p=S.products.find(x=>x.id===o.pid)||S.products[0];const hi=o.lang!=='English';const disc=o.discount?Math.round(p.price*(1-o.discount/100)/10)*10:p.price;const B=S.agent.business;
  const icon={Insurance:'🛡️',Accessories:'📷',Detailing:'✨'}[p.cat]||'🚗';const tpl=o.template==='ai'?(o.discount?'offer':'launch'):o.template;const wa=o.goal==='whatsapp';
  const feats=(FEAT[p.cat]||FEAT.Accessories).map(([icon,title,text])=>({icon,title,text}));
  const hero={type:'hero',badge:o.offer||'Limited offer',title:tpl==='event'?(hi?`Free car check-up camp — ${o.offer||'is weekend'}`:`Free car check-up camp — ${o.offer||'this weekend'}`):heads(p,disc,o,0),sub:tpl==='event'?(hi?`${B}, GE Road Raipur. 25-point check-up, free car wash, aur ${p.name} par special price.`:`${B}, GE Road Raipur. 25-point check-up, free wash and a special price on ${p.name}.`):(hi?`${p.desc} ${B}, Raipur. Aaj hi book karein.`:`${p.desc} From ${B}, Raipur.`),btn:wa?(hi?'WhatsApp par baat karein':'Chat on WhatsApp'):tpl==='event'?(hi?'Slot book karein':'Book a slot'):(hi?'Offer claim karein':'Claim offer'),action:wa?'whatsapp':'form',btn2:wa?'':(hi?'WhatsApp karein':'WhatsApp us'),emoji:tpl==='event'?'🛠️':icon,bg:'brand'};
  const offer={type:'offer',title:hi?'Aapka offer':'Your offer',price:money(disc),old:o.discount?money(p.price):'',note:o.offer?o.offer+(hi?' — limited slots':' — limited slots'):'',points:[p.desc,hi?'Free pickup 10 km tak':'Free pickup within 10 km',hi?'UPI / card / cash — jaise chahein':'Pay by UPI, card or cash'],btn:hi?'Abhi book karein':'Book now'};
  const form={type:'form',title:tpl==='event'?(hi?'Apna slot book karein':'Book your slot'):(hi?'Call back paayein':'Get a call back'),sub:hi?'Naam aur WhatsApp number dijiye — 5 minute me reply.':'Leave your name and WhatsApp number — reply in 5 minutes.',fields:{name:true,phone:true,city:true,car:tpl!=='launch'},btn:tpl==='event'?(hi?'Slot confirm karein':'Confirm slot'):(hi?'Offer bhejo':'Send me the offer'),thanks:hi?'Shukriya! Hum aapko WhatsApp par turant message kar rahe hain.':'Thank you! We are messaging you on WhatsApp right now.'};
  const tst={type:'testimonial',title:hi?'Raipur ke customers kehte hain':'What Raipur customers say',items:[{quote:hi?'Bahut fast service, price bhi sahi tha.':'Very quick service and an honest price.',name:'Rahul V.',meta:'Creta owner'},{quote:hi?'WhatsApp par hi sab ho gaya, showroom jaana bhi nahi pada.':'Everything happened on WhatsApp — no showroom visit needed.',name:'Sneha G.',meta:'i20 owner'}]};
  const faq={type:'faq',title:hi?'Aksar pooche jaane wale sawal':'Common questions',items:S.faqs.slice(0,3).map(f=>({q:f.q,a:f.a}))};
  const cta={type:'cta',title:hi?'Koi sawal hai?':'Have a question?',sub:hi?`${S.agent.name} WhatsApp par 1 minute me reply karti hai.`:`${S.agent.name} replies on WhatsApp in a minute.`,btn:hi?'WhatsApp par poochein':'Ask on WhatsApp'};
  const cd={type:'countdown',title:hi?'Offer khatam hone me':'Offer ends in',days:7};
  const feat={type:'features',title:tpl==='event'?(hi?'Camp me kya milega':'What you get at the camp'):(hi?'Kyun choose karein':'Why choose us'),items:tpl==='event'?[{icon:'🔍',title:'25-point check-up',text:hi?'Brakes, battery, AC, tyres — sab check.':'Brakes, battery, AC and tyres.'},{icon:'🧽',title:hi?'Free car wash':'Free car wash',text:hi?'Har registration par.':'With every booking.'},{icon:'🎁',title:hi?'Special price':'Special price',text:`${p.name} ${money(disc)}`}]:feats};
  const list=tpl==='offer'?[hero,offer,cd,feat,form,tst,faq,cta]:tpl==='event'?[hero,feat,cd,form,faq,cta]:tpl==='launch'?[hero,feat,tst,wa?cta:form,faq]:[hero,feat,form];
  return list.map(b=>Object.assign({id:uid('b')},JSON.parse(JSON.stringify(b))))}
function newBlock(t,pg){const p=S.products.find(x=>x.id===pg.pid)||S.products[0];
  const d={hero:{badge:'New',title:p.name,sub:p.desc,btn:'Get offer',action:'form',btn2:'WhatsApp us',emoji:'🚗',bg:'brand'},features:{title:'Why choose us',items:(FEAT[p.cat]||FEAT.Accessories).map(([icon,title,text])=>({icon,title,text}))},offer:{title:'Special price',price:money(p.price),old:'',note:'Limited period',points:[p.desc],btn:'Claim offer'},form:{title:'Get a call back',sub:'Share your details — we reply on WhatsApp.',fields:{name:true,phone:true,city:true},btn:'Send',thanks:'Thank you! We will WhatsApp you in a few minutes.'},countdown:{title:'Offer ends in',days:7},testimonial:{title:'What customers say',items:[{quote:'Quick service and honest price.',name:'Rahul V.',meta:'Raipur'}]},faq:{title:'Questions',items:S.faqs.slice(0,3).map(f=>({q:f.q,a:f.a}))},cta:{title:'Have a question?',sub:'Chat with us on WhatsApp — reply in minutes.',btn:'Chat on WhatsApp'},image:{img:'',caption:''},text:{title:'About us',body:`${S.agent.business} — ${S.agent.sells}.`}}[t];
  return Object.assign({id:uid('b'),type:t},JSON.parse(JSON.stringify(d)))}
function aiCaption(pg,plat,v){const h=pg.blocks.find(b=>b.type==='hero')||{};const off=pg.blocks.find(b=>b.type==='offer');const url='autorocket.site/'+pg.slug;const tag='#Raipur #Chhattisgarh #CarCare #'+(pg.name.split(' ')[0]||'Offer').replace(/\W/g,'');const head=h.title||pg.name,price=off?off.price:'';
  const V=[`🔥 ${head}!\n${h.sub||''}\n\n👉 Comment "PRICE" ya DM karein — details turant milengi.`,`${h.badge?'⚡ '+h.badge+' — ':''}${head}${price?' · sirf '+price:''} 🚗\nRaipur me limited slots. Comment "INTERESTED" karein!`,`Aapki gaadi ke liye best deal 👇\n${head}\n✅ ${S.agent.business}, GE Road Raipur`];const t=V[v%3];
  return{instagram:t+`\n\nLink in bio 🔗\n${tag}`,facebook:t+`\n\nBook here: ${url}`,whatsapp:`${head}${price?' — '+price:''}\n👉 ${url}`,linkedin:`${S.agent.business} is running "${pg.name}" for car owners in Raipur. ${h.sub||''}\n\nDetails: ${url}`,google:`${head}. ${h.sub||''} Call or WhatsApp us today.`,youtube:`${head} 🚗 ${url} ${tag}`}[plat]}
const curPage=()=>S&&S.pages?S.pages.find(p=>p.id===UI.editPage):null;
const refreshCanvas=()=>{const pg=curPage(),f=$('#lpFrame');if(pg&&f)f.innerHTML=canvasHTML(pg)};
const refreshInsp=()=>{const pg=curPage(),i=$('#lpInsp');if(pg&&i)i.innerHTML=inspectorHTML(pg)};
const LPT=[['ai','Create with AI','✨','Describe the offer — AI writes and designs the page'],['offer','Festival offer','🪔','Discount, countdown, lead form'],['launch','Product page','🚀','Features, reviews, WhatsApp button'],['event','Event / camp','🗓️','Date, slots and registration form'],['blank','Blank page','➕','Drag blocks in yourself']];
function captureLead(o){const pg=S.pages.find(x=>x.id===o.pageId);const R=S.capture;const ph=(o.phone||'').replace(/\D/g,'');
  let c=S.contacts.find(x=>(ph.length>=10&&x.phone.replace(/\D/g,'').slice(-10)===ph.slice(-10))||(o.handle&&x.handle===o.handle));const isNew=!c;
  if(!c){c=newContact({name:o.name,phone:o.phone||'',handle:o.handle||'',city:o.city||'Raipur',channel:o.channel||'whatsapp',source:o.source,score:30,interest:pg?((S.products.find(p=>p.id===pg.pid)||{}).name||''):'',tags:pg?['Campaign: '+pg.name]:[],fuMode:R.followup,fuSeq:R.followup==='auto'?R.seq:''});addTL(c,`New lead from ${o.source}${pg?' · '+pg.name:''}`)}
  if(o.ev){o.ev.cid=c.id;o.ev.status='lead';if(o.kind==='comment'||o.kind==='dm')o.ev.reply=R.publicReply}
  if(pg&&isNew)pg.stats.leads++;if(o.kind==='wa'&&pg)pg.stats.wa++;
  if(R.autoDm)customerSays(c,o.text);else{pushMsg(c,'in',o.text);c.unread++}
  if(o.kind==='form'&&R.aiCall&&c.phone&&!S.followups.some(f=>f.cid===c.id&&f.type==='call'&&['scheduled','todo'].includes(f.status)))S.followups.push(newFu({cid:c.id,due:Date.now()+R.callDelay*M,text:`AI call: new lead from ${pg?pg.name:'landing page'} — qualify and close`,type:'call',caller:c.fuMode==='manual'?'team':'ai',mode:c.fuMode==='manual'?'manual':'auto',status:c.fuMode==='manual'?'todo':'scheduled',source:'Lead capture rule'}));
  save();render();if(isNew)toast(`<b>New lead</b> ${esc(c.name)} · ${esc(o.source)}${pg?' · '+esc(pg.name):''}`);return c}
const isHot=t=>S.capture.keywords.split(',').map(x=>x.trim().toLowerCase()).filter(Boolean).some(k=>t.toLowerCase().includes(k))||/\?$/.test(t.trim());
function readImg(file,cb){if(!file)return;const r=new FileReader();r.onload=()=>{const img=new Image();img.onload=()=>{const sc=Math.min(1,1200/Math.max(img.width,img.height));const cv=document.createElement('canvas');cv.width=Math.round(img.width*sc);cv.height=Math.round(img.height*sc);cv.getContext('2d').drawImage(img,0,0,cv.width,cv.height);cb(cv.toDataURL('image/jpeg',.82))};img.onerror=()=>toast('Could not read this image');img.src=r.result};r.readAsDataURL(file)}
const _anaB2=VIEWS.analytics;
function lpTool(t){const pg=curPage();if(!pg)return;const i=pg.blocks.findIndex(x=>x.id===UI.blk);if(i<0)return;
  if(t==='up'&&i>0)[pg.blocks[i-1],pg.blocks[i]]=[pg.blocks[i],pg.blocks[i-1]];
  if(t==='down'&&i<pg.blocks.length-1)[pg.blocks[i+1],pg.blocks[i]]=[pg.blocks[i],pg.blocks[i+1]];
  if(t==='dup'){const c=JSON.parse(JSON.stringify(pg.blocks[i]));c.id=uid('b');pg.blocks.splice(i+1,0,c);UI.blk=c.id}
  if(t==='del'){pg.blocks.splice(i,1);UI.blk=null}save()}
const lpWraps=()=>[...document.querySelectorAll('#lpFrame .lp-wrap')];
function dropIndex(y){const ws=lpWraps();for(let i=0;i<ws.length;i++){const r=ws[i].getBoundingClientRect();if(y<r.top+r.height/2)return i}return ws.length}
function clearDrop(){lpWraps().forEach(w=>w.classList.remove('drop-before'));const f=$('#lpFrame');if(f)f.classList.remove('drop-end')}
setInterval(()=>{if(!document.hidden&&S&&MODE==='client'&&S.capture&&S.capture.live&&Math.random()<.45)socialTick()},25000);
const VOICE={muted:false,ctx:null,ring:null,list:[]};
const hasTTS=()=>'speechSynthesis' in window&&typeof SpeechSynthesisUtterance!=='undefined';
function loadVoices(){try{VOICE.list=speechSynthesis.getVoices()||[]}catch(e){VOICE.list=[]}}
if(hasTTS()){loadVoices();try{speechSynthesis.addEventListener('voiceschanged',loadVoices)}catch(e){}}
const VPRO={Riya:{g:'f',pitch:1.08},Ananya:{g:'f',pitch:1.18},Arjun:{g:'m',pitch:.9},Kabir:{g:'m',pitch:1.02}};
function pickVoice(g,avoid){const L=VOICE.list.length?VOICE.list:(loadVoices(),VOICE.list);const ind=L.filter(v=>/en[-_]IN|hi[-_]IN/i.test(v.lang));const pool=ind.length?ind:L.filter(v=>/^en/i.test(v.lang));
  const fem=/heera|veena|female|neerja|swara|kalpana|priya|aditi|raveena|lekha|zira|samantha|susan|kajal|india.*(f)/i,mal=/ravi|rishi|male|prabhat|hemant|madhur|david|mark|daniel|alex/i;const re=g==='f'?fem:mal;
  return pool.find(v=>re.test(v.name)&&v!==avoid)||pool.find(v=>v!==avoid)||pool[0]||null}
function speak(text,who,quiet){return new Promise(res=>{const est=Math.min(3400,900+text.length*24)/(VOICE.rateMul||1);if(!VOICE.list.length)loadVoices();if(quiet||VOICE.muted||!hasTTS()||!VOICE.list.length){setTimeout(res,est);return}
  const prof=VPRO[(S&&S.voice&&S.voice.voice)||'Riya']||VPRO.Riya;const aiV=pickVoice(prof.g);const cuV=pickVoice(prof.g==='f'?'m':'f',aiV);
  const u=new SpeechSynthesisUtterance(text.replace(/₹\s?/g,'rupees ').replace(/[\u{1F300}-\u{1FAFF}\u2600-\u27BF]/gu,'').replace(/\//g,' '));const v=who==='ai'?aiV:cuV;if(v){u.voice=v;u.lang=v.lang}else u.lang='en-IN';
  u.rate=(VOICE.rateMul||1)*((S&&S.voice&&S.voice.speed)||100)/100*(who==='ai'?1:1.06);u.pitch=who==='ai'?prof.pitch:(prof.g==='f'?.8:1.25);
  let done=false,started=false;const fin=()=>{if(!done){done=true;clearTimeout(t);res()}};const t=setTimeout(fin,text.length*140+4000);u.onstart=()=>{started=true};setTimeout(()=>{if(!started){try{speechSynthesis.cancel()}catch(e){}setTimeout(fin,Math.max(0,est-2500))}},2500);u.onend=fin;u.onerror=fin;try{speechSynthesis.speak(u)}catch(e){fin()}})}
function audioCtx(){try{if(!VOICE.ctx)VOICE.ctx=new(window.AudioContext||window.webkitAudioContext)();if(VOICE.ctx.state==='suspended')VOICE.ctx.resume();return VOICE.ctx}catch(e){return null}}
function ringStart(){if(VOICE.muted)return;const C=audioCtx();if(!C)return;try{const g=C.createGain();g.gain.value=0;g.connect(C.destination);const o1=C.createOscillator(),o2=C.createOscillator();o1.frequency.value=400;o2.frequency.value=450;o1.connect(g);o2.connect(g);o1.start();o2.start();const t0=C.currentTime+.05;for(let i=0;i<6;i++){const b=t0+i*3;[[0,.4],[.6,1]].forEach(([a,z])=>{g.gain.setValueAtTime(.07,b+a);g.gain.setValueAtTime(0,b+z)})}VOICE.ring={o1,o2,g}}catch(e){}}
function ringStop(){const r=VOICE.ring;if(r){try{r.o1.stop();r.o2.stop();r.g.disconnect()}catch(e){}VOICE.ring=null}}
function beep(n){if(VOICE.muted)return;const C=audioCtx();if(!C)return;try{const g=C.createGain();g.connect(C.destination);const o=C.createOscillator();o.frequency.value=620;o.connect(g);g.gain.value=0;const t=C.currentTime+.02;for(let i=0;i<(n||3);i++){g.gain.setValueAtTime(.06,t+i*.32);g.gain.setValueAtTime(0,t+i*.32+.18)}o.start();o.stop(t+(n||3)*.32+.1)}catch(e){}}
function stopVoice(){ringStop();try{if(hasTTS())speechSynthesis.cancel()}catch(e){}}
let SAMPLE=null;
const aiOn=()=>!!SAMPLE;
const aiErr=e=>({not_granted:'You declined AI access for this page.',rate_limited:'AI is busy — wait a minute and try again.',cancelled:'Stopped.'}[e&&e.code]||'AI could not finish this time.');
function cleanSVG(t){const m=String(t||'').match(/<svg[\s\S]*<\/svg>/i);if(!m)return null;try{const doc=new DOMParser().parseFromString(m[0],'image/svg+xml');const svg=doc.documentElement;if(!svg||svg.nodeName.toLowerCase()!=='svg'||doc.getElementsByTagName('parsererror').length)return null;
  svg.querySelectorAll('script,foreignObject,iframe,image,a,style[src]').forEach(n=>n.remove());svg.querySelectorAll('*').forEach(n=>[...n.attributes].forEach(a=>{if(/^on/i.test(a.name)||(/href$/i.test(a.name)&&!/^#/.test(a.value)))n.removeAttribute(a.name)}));
  if(!svg.getAttribute('xmlns'))svg.setAttribute('xmlns','http://www.w3.org/2000/svg');return new XMLSerializer().serializeToString(svg)}catch(e){return null}}
const svgURL=s=>'data:image/svg+xml;charset=utf-8,'+encodeURIComponent(s).replace(/'/g,'%27').replace(/\(/g,'%28').replace(/\)/g,'%29');
const SIZES={square:[1080,1080,'Square post 1:1'],story:[1080,1920,'Story 9:16'],banner:[1600,900,'Banner 16:9']};
const STYLES={illustration:'Flat vector illustration with soft gradients and depth',poster:'Bold advertising poster, high contrast, dramatic lighting with gradients',minimal:'Minimal, clean, lots of space, 2-3 colours',festive:'Festive Indian celebration look — warm golds, glow, sparkles, diyas or lights where it fits'};
const BLOCK_SPEC=`Block types and fields:
hero {badge,title,sub,btn,btn2,action:"form"|"whatsapp",emoji}
features {title,items:[{icon(emoji),title,text}]} 3-4 items
offer {title,price,old,note,points:[3-4 strings],btn}
countdown {title,days}
form {title,sub,fields:{name:true,phone:true,city:bool,car:bool,message:bool},btn,thanks}
testimonial {title,items:[{quote,name,meta}]} 2-3 items
faq {title,items:[{q,a}]} 3-4 items
cta {title,sub,btn}
text {title,body}`;
function normBlocks(arr,pg){const ok=Object.keys(SCHEMA);return(Array.isArray(arr)?arr:[]).filter(b=>b&&ok.includes(b.type)&&b.type!=='image').slice(0,12).map(b=>{const base=newBlock(b.type,pg);const out=Object.assign(base,b,{id:b.id&&String(b.id).startsWith('b-')?b.id:uid('b'),type:b.type});
  if(out.type==='form'){out.fields=Object.assign({name:true,city:false},out.fields||{},{phone:true})}['items','points'].forEach(k=>{if(k in base&&!Array.isArray(out[k]))out[k]=base[k]});return out})}
async function aiWritePage(o){const p=S.products.find(x=>x.id===o.pid)||S.products[0];const A=S.agent;
  const q=`You are a conversion copywriter and landing page designer for Indian small businesses.
Business: ${A.business}. Sells: ${A.sells}. Customers: ${A.customers}.
Product: ${p.name}. Price ₹${p.price} ${p.unit}. ${p.desc}
Offer: ${o.offer||'none'}. Discount: ${o.discount||0}%. Goal: ${o.goal==='whatsapp'?'start WhatsApp chats':'collect leads with a form'}. Language: ${o.lang} (Hinglish = Hindi written in Latin letters mixed with English).
Owner's brief: ${o.brief||'(none)'}
FAQs you may use: ${S.faqs.map(f=>f.q+' — '+f.a).join(' | ')}
Think about who buys this, their main worry, and the one reason to act now. Then return ONLY JSON (no markdown):
{"name": short page name, "color": a hex brand colour that suits the brief, "imagePrompt": one vivid sentence describing a hero illustration (no text in it), "blocks": [...]}
${BLOCK_SPEC}
Use 6-8 blocks in a persuasive order, starting with hero. Prices must use the real price${o.discount?` (offer price ₹${Math.round(p.price*(1-o.discount/100)/10)*10}, old price ₹${p.price})`:''}; never invent other discounts. Headlines under 9 words.`;
  const r=await SAMPLE.json(q,{modelTier:'default'});if(!r||!Array.isArray(r.blocks))throw{code:'bad_json'};return r}
async function aiEditPage(pg,instr){const slim=pg.blocks.map(b=>{const c=Object.assign({},b);if(c.img)c.img='[image kept]';return c});
  const q=`You edit landing pages for ${S.agent.business} (${S.agent.sells}). Product on this page: ${(S.products.find(x=>x.id===pg.pid)||{}).name}.
Current page blocks (JSON): ${JSON.stringify(slim)}
Owner's instruction: "${instr}"
Apply the instruction. Keep each block's "id" when you keep a block; omit "id" for new blocks. Keep "[image kept]" values unchanged. Use the owner's language style.
${BLOCK_SPEC}
Return ONLY JSON: {"blocks":[...], "summary":"one short line of what you changed"}`;
  const r=await SAMPLE.json(q,{modelTier:'default'});if(!r||!Array.isArray(r.blocks))throw{code:'bad_json'};
  const imgs=Object.fromEntries(pg.blocks.filter(b=>b.img).map(b=>[b.id,b.img]));const nb=normBlocks(r.blocks,pg).map(b=>{if(b.img==='[image kept]')b.img=imgs[b.id]||'';return b});return{blocks:nb,summary:r.summary||'Page updated'}}
function localEdit(pg,instr){const t=instr.toLowerCase();const h=pg.blocks.find(b=>b.type==='hero');let did=[];
  if(/urgent|jaldi|fast|limited|aaj/.test(t)&&h){h.badge='Sirf aaj tak ⏰';h.title=h.title.replace(/^(⚡ )?/,'⚡ ');did.push('made the hero urgent')}
  if(/faq|sawal|question/.test(t)){pg.blocks.push(newBlock('faq',pg));did.push('added FAQ')}
  if(/review|testimonial/.test(t)){pg.blocks.splice(2,0,newBlock('testimonial',pg));did.push('added reviews')}
  if(/short|chhota|chota|kam/.test(t)){pg.blocks=pg.blocks.filter(b=>['hero','offer','form','cta'].includes(b.type));did.push('kept only key blocks')}
  if(/whatsapp/.test(t)&&!pg.blocks.some(b=>b.type==='cta')){pg.blocks.push(newBlock('cta',pg));did.push('added WhatsApp button')}
  if(/diwali|festive|festival/.test(t)&&h){h.badge='Diwali offer 🪔';pg.theme.color='#D98A00';did.push('festive colours')}
  return did.length?did.join(', '):null}
async function aiCaptions(pg,plats){const h=pg.blocks.find(b=>b.type==='hero')||{};const off=pg.blocks.find(b=>b.type==='offer');
  const q=`Write social media captions for ${S.agent.business} (${S.agent.customers}). Campaign: "${pg.name}". Headline: ${h.title||''}. ${h.sub||''} ${off?'Offer price '+off.price+(off.old?' (was '+off.old+')':''):''} Link: autorocket.site/${pg.slug}
Write in Hinglish. Each caption must ask people to comment "PRICE" or DM (this is how leads are captured). Platforms: ${plats.join(', ')}.
Instagram: 2-4 short lines, emojis, then 6-8 local hashtags (#Raipur etc). Facebook: 3-5 lines with the link. WhatsApp Status: 1-2 lines with link. LinkedIn: professional, no hashtags spam. Google Business: plain, 2 lines. YouTube Shorts: 1 line + 3 hashtags.
Return ONLY JSON: {${plats.map(p=>`"${p}":"..."`).join(',')}}`;return await SAMPLE.json(q,{modelTier:'quick',cache:false})}
const PKEY='autorocket-platform-v1';
const hash=s=>{let h1=0xdeadbeef,h2=0x41c6ce57;for(let i=0,ch;i<s.length;i++){ch=s.charCodeAt(i);h1=Math.imul(h1^ch,2654435761);h2=Math.imul(h2^ch,1597334677)}h1=Math.imul(h1^(h1>>>16),2246822507)^Math.imul(h2^(h2>>>13),3266489909);h2=Math.imul(h2^(h2>>>16),2246822507)^Math.imul(h1^(h1>>>13),3266489909);return(4294967296*(2097151&h2)+(h1>>>0)).toString(36)};
const PH=p=>hash('ar$'+p);
let P=null;
const MODS=[['ai','AI agent & inbox'],['campaigns','Campaigns & scheduler'],['calls','AI calling'],['marketing','Landing pages & social'],['analytics','Analytics']];
const INDUSTRIES=['Automobile','Jewellery','Fitness','Education','Food','Healthcare','Real estate','Retail','Salon & beauty','Travel','Other'];
function savePlatform(){try{localStorage.setItem(PKEY,JSON.stringify(P))}catch(e){}}
function loadPlatform(){try{const r=localStorage.getItem(PKEY);P=r?JSON.parse(r):null}catch(e){P=null}if(!P||P.v!==1)P=seedPlatform();savePlatform()}
const tenantById=id=>P&&P.tenants.find(t=>t.id===id);
const curTenant=()=>P&&P.session&&P.session.tid?tenantById(P.session.tid):null;
const planOf=t=>P.plans.find(p=>p.id===t.plan)||P.plans[0];
const daysLeft=t=>Math.ceil((t.expires-Date.now())/D);
function logAudit(x,who){P.audit.unshift({t:Date.now(),who:who||'Super admin',x});if(P.audit.length>200)P.audit.length=200;savePlatform()}
const genPass=()=>{const w=['rocket','lead','sale','star','gold','swift','prime','cloud'];return pick(w)+Math.floor(1000+Math.random()*9000)};
function emptyWorkspace(t){const now=Date.now();Object.assign(S.agent,{business:t.business,sells:`${t.industry||'Our'} products and services`,customers:'Customers in '+t.city});S.team=[{n:t.owner,r:'Owner',on:true}];
  ['orders','followups','calls','engage','posts','pages','campaigns','schedules','notifs'].forEach(k=>S[k]=[]);S.dialer.queue=[];S.orderSeq=1001;S.contacts=[];
  const c=newContact({name:'Demo Customer',phone:'+91 90000 00000',city:t.city,source:'WhatsApp',owner:t.owner,tags:['Sample'],score:30});
  c.msgs=[{id:uid('m'),dir:'in',text:'Hi, aapke products ke baare me jaanna hai',t:now-20*M,status:''},{id:uid('m'),dir:'ai',text:`Namaste! Main ${S.agent.name} hoon, ${t.business} se. Bataiye, main aapki kya madad kar sakti hoon?`,t:now-19*M,status:'read',meta:{intent:'GREETING',score:30,conf:.95}}];
  c.timeline=[{t:now-20*M,x:'Sample chat — try “Test as customer” in Inbox'}];S.sampleCatalogue=true}
function openTenant(t,imp){CUR_KEY=t.id==='t1'?KEY:KEY+':'+t.id;let d=null;try{const r=localStorage.getItem(CUR_KEY);d=r?JSON.parse(r):null}catch(e){}
  if(!d||d.v!==3){S=seed();S.calls=seedCalls();Object.assign(S,seedMarketing());if(!t.sample)emptyWorkspace(t)}else S=d;
  if(!S.calls)S.calls=seedCalls();if(!S.pages)Object.assign(S,seedMarketing());if(!S.media)S.media=[];S.agent.business=t.business;
  for(const k in LIVE)delete LIVE[k];Object.assign(UI,{view:'dashboard',active:(S.contacts[0]||{}).id,profile:false,side:false,mobileChat:false,sel:[],contactId:null,editPage:null,umenu:false,notifOpen:false});
  MODE='client';P.session=Object.assign({},P.session||{},{role:'client',tid:t.id,imp:!!imp,at:Date.now()});if(!imp)t.lastLogin=Date.now();savePlatform();refreshTemps(true);save();render()}
function logout(){if(S)save();for(const k in LIVE)delete LIVE[k];try{speechSynthesis.cancel()}catch(e){}
  
  P.session=null;savePlatform();S=null;CUR_KEY=null;MODE='auth';render()}
function bootPlatform(){loadPlatform();setupPWA();const s=P.session;if(s&&s.temp&&!sessionStorageOK()){P.session=null}
  const t=s&&s.tid&&tenantById(s.tid);if(s&&s.role==='admin'){P.session=null;savePlatform();MODE='auth';render()}else if(s&&s.role==='client'&&t&&t.status!=='suspended')openTenant(t,s.imp);else{P.session=null;MODE='auth';render()}}
function sessionStorageOK(){try{return sessionStorage.getItem('ar-live')==='1'}catch(e){return false}}
function doLogin(){const e=$('#lg-e').value.trim().toLowerCase(),p=$('#lg-p').value,err=$('#lg-err');const keep=$('#lg-r').checked;
  const fail=m=>{err.textContent=m;const f=$('#loginForm');f.classList.remove('shake');void f.offsetWidth;f.classList.add('shake')};
  if(Date.now()<(P.lockUntil||0))return fail(`Too many attempts. Try again in ${Math.ceil((P.lockUntil-Date.now())/1000)} seconds.`);
  if(!e||!p)return fail('Enter your login ID and password.');
  const ad=null;const t=P.tenants.find(x=>x.email.toLowerCase()===e);
  if(window.ensureStaff)ensureStaff();const sf=(P.staff||[]).find(x=>x.email.toLowerCase()===e);if(sf&&sf.pass===PH(p)){const st=tenantById(sf.tid);if(!st||st.status==='suspended')return fail('This account is paused.');P.fails=0;try{sessionStorage.setItem('ar-live','1')}catch(x){}P.session={role:'client',tid:st.id,staff:sf.name,temp:!keep};logAudit(sf.name+' (sales) signed in',sf.name);openTenant(st,false);return}
  const ok=(ad&&ad.pass===PH(p))||(t&&t.pass===PH(p));
  if(!ok){P.fails=(P.fails||0)+1;if(P.fails>=5){P.lockUntil=Date.now()+30000;P.fails=0}savePlatform();return fail('Login ID or password is not correct.')}
  P.fails=0;try{sessionStorage.setItem('ar-live','1')}catch(x){}
  
  if(t.status==='suspended')return fail(`This account is paused. Please contact ${P.settings.brand} support on ${P.settings.support}.`);
  if(t.status==='trial'&&daysLeft(t)<0)return fail('Your free trial has ended. Contact support to choose a plan.');
  P.session={role:'client',tid:t.id,temp:!keep};logAudit(`${t.business} signed in`,t.owner);openTenant(t,false)}
const AV={};
const ATITLE={overview:['Overview','Your SaaS business at a glance'],clients:['Clients','Every business using your CRM'],plans:['Plans','Prices, limits and features'],billing:['Billing','Invoices and payments'],usage:['Usage','How much each client is using'],audit:['Audit log','Who did what, and when'],psettings:['Platform settings','Branding, support and security']};
const ANAV=[['overview','Overview','dash'],['clients','Clients','users'],['plans','Plans','layout'],['billing','Billing','cart'],['usage','Usage','chart'],['audit','Audit log','clock'],['psettings','Settings','gear']];
const mrr=()=>P.tenants.filter(t=>t.status==='active').reduce((a,t)=>a+planOf(t).price,0);
const MODMAP={calls:'calls',pages:'marketing',social:'marketing',campaigns:'campaigns',scheduler:'campaigns',analytics:'analytics',agent:'ai'};
const _setB3=VIEWS.settings;
const _dashB=VIEWS.dashboard;
let INSTALL=null;
let DL=null;
const PAUSE_IC='<svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><rect x="6" y="5" width="4" height="14" rx="1"/><rect x="14" y="5" width="4" height="14" rx="1"/></svg>';
const money2=n=>'₹'+(+n||0).toLocaleString('en-IN',{minimumFractionDigits:2,maximumFractionDigits:2});
const dLong=t=>{const d=new Date(t);return`${d.getDate()} ${MON[d.getMonth()]} ${d.getFullYear()}`};
const daysSince=t=>Math.floor((Date.now()-(t||0))/D);
function inWords(n){n=Math.round(n);if(!n)return'Zero';const a=['','One','Two','Three','Four','Five','Six','Seven','Eight','Nine','Ten','Eleven','Twelve','Thirteen','Fourteen','Fifteen','Sixteen','Seventeen','Eighteen','Nineteen'],b=['','','Twenty','Thirty','Forty','Fifty','Sixty','Seventy','Eighty','Ninety'];
  const two=x=>x<20?a[x]:b[Math.floor(x/10)]+(x%10?' '+a[x%10]:'');const three=x=>(x>=100?a[Math.floor(x/100)]+' Hundred'+(x%100?' ':''):'')+(x%100?two(x%100):'');const o=[];const cr=Math.floor(n/1e7);n%=1e7;const l=Math.floor(n/1e5);n%=1e5;const th=Math.floor(n/1e3);n%=1e3;
  if(cr)o.push(three(cr)+' Crore');if(l)o.push(two(l)+' Lakh');if(th)o.push(two(th)+' Thousand');if(n)o.push(three(n));return o.join(' ')}
function calcInv(items,discount){const sub=items.reduce((a,i)=>a+(+i.qty||0)*(+i.rate||0),0);const disc=Math.min(sub,+discount||0);const tax=(sub-disc)*(P.billing.gst/100);const cg=Math.round(tax/2*100)/100;return{subtotal:sub,discount:disc,cgst:cg,sgst:cg,total:Math.round(sub-disc+cg*2)}}
function migrateBilling(){if(!P)return;P.company=P.company||{name:'',gstin:'',address:'',email:'billing@autorocket.in',phone:'+91 98765 00000',upi:'autorocket@hdfcbank',bank:'HDFC Bank · A/c 50200012345678 · IFSC HDFC0001234',prefix:'AR/26-27/',next:1045,terms:'Payment due within 7 days of the invoice date. Service may be paused if payment is more than 7 days late.'};
  P.billing=P.billing||{auto:true,advanceDays:5,dueDays:7,graceDays:7,autoSuspend:true,aiRate:199,minRate:3,gst:18};
  P.tenants.forEach(t=>{const mine=P.invoices.filter(i=>i.tid===t.id&&!i.items).sort((a,b)=>b.date-a.date);let k=0;mine.forEach(i=>{const pl=planOf(t);const open=i.status!=='paid';i.no=P.company.prefix+(P.company.next++);i.items=[{desc:`${pl.name} plan — monthly subscription`,qty:1,rate:i.amount}];Object.assign(i,calcInv(i.items,0));
    if(open){i.from=t.expires;i.to=t.expires+30*D;i.date=i.from-5*D;i.due=i.from}else{i.to=t.expires-k*30*D;i.from=i.to-30*D;i.date=i.from-3*D;i.due=i.date+P.billing.dueDays*D;i.paidAt=i.date+2*D;i.method='UPI';k++}i.auto=true})});savePlatform()}
function makeInvoice(t,o){o=o||{};const B=P.billing,pl=planOf(t),now=Date.now();const from=o.from||Math.max(t.expires,now);const items=o.items||[{desc:`${pl.name} plan — ${dShort(from)} to ${dShort(from+30*D)}`,qty:1,rate:pl.price}];
  if(!o.items){const u=t.usage;if(u.ai>pl.ai)items.push({desc:`Extra AI replies (per 1,000 above ${pl.ai.toLocaleString('en-IN')})`,qty:Math.ceil((u.ai-pl.ai)/1000),rate:B.aiRate});if(u.mins>pl.mins)items.push({desc:`Extra AI call minutes (above ${pl.mins})`,qty:u.mins-pl.mins,rate:B.minRate})}
  const inv=Object.assign({id:uid('inv'),no:P.company.prefix+(P.company.next++),tid:t.id,date:now,from,to:from+30*D,due:now+B.dueDays*D,items,status:'due',auto:!!o.auto,notes:o.notes||'',reminders:0},calcInv(items,o.discount));P.invoices.unshift(inv);return inv}
function runBilling(manual){migrateBilling();const B=P.billing,now=Date.now();let made=0,over=0,susp=0;
  if(B.auto||manual)P.tenants.forEach(t=>{if(t.status==='suspended')return;const open=P.invoices.some(i=>i.tid===t.id&&['due','overdue'].includes(i.status));const covered=P.invoices.some(i=>i.tid===t.id&&i.status!=='void'&&i.to>t.expires+D);
    if(!open&&!covered&&t.expires-now<=B.advanceDays*D){makeInvoice(t,{auto:true,from:t.expires});made++}});
  P.invoices.forEach(i=>{if(i.status==='due'&&i.due<now){i.status='overdue';over++}if(i.status==='overdue'&&B.autoSuspend&&now-i.due>B.graceDays*D){const t=tenantById(i.tid);if(t&&t.status!=='suspended'){t.status='suspended';susp++;logAudit(`Auto-suspended ${t.business} — ${i.no} unpaid for ${B.graceDays}+ days`,'System')}}});
  P.lastBilling=now;if(made)logAudit(`Auto-billing created ${made} invoice${made>1?'s':''}`,'System');savePlatform();return{made,over,susp}}
function markPaid(inv,method,ref){inv.status='paid';inv.paidAt=Date.now();inv.method=method||'UPI';inv.ref=ref||'';const t=tenantById(inv.tid);if(t){if(inv.to>t.expires)t.expires=inv.to;if(t.status!=='active')t.status='active'}logAudit(`Payment received ${money(inv.total)} for ${inv.no}${t?' — '+t.business:''}`);savePlatform()}
const INV_ST={paid:'Paid',due:'Due',overdue:'Overdue',void:'Void'};
const INV_CSS=`.inv-doc{background:#fff;color:#1A1F2B;font-family:'Hanken Grotesk','Segoe UI',Arial,sans-serif;font-size:13.5px;line-height:1.5;padding:36px 40px;border-radius:14px;max-width:820px;margin:0 auto;box-shadow:0 1px 3px rgba(0,0,0,.08)}
.inv-top{display:flex;justify-content:space-between;gap:20px;align-items:flex-start;padding-bottom:20px;border-bottom:3px solid #2563EB;flex-wrap:wrap}.inv-brand{display:flex;gap:12px}.inv-brand svg{width:46px;height:46px;flex:none}.inv-brand b{display:block;font-size:16px}.inv-brand span{display:block;color:#5F6778;font-size:12px}
.inv-title{text-align:right}.inv-title h2{margin:0;font-size:22px;letter-spacing:.08em;color:#2563EB;font-family:'Outfit',Arial,sans-serif}.inv-st{display:inline-block;margin-top:6px;font-weight:800;font-size:12px;padding:3px 12px;border-radius:20px;letter-spacing:.06em;text-transform:uppercase}
.inv-st.paid{background:#DDF5EA;color:#108055}.inv-st.due{background:#E8EFFD;color:#1D4ED8}.inv-st.overdue{background:#FBE3E3;color:#C02F2F}.inv-st.void{background:#EEF0F4;color:#6B7280}
.inv-meta{display:flex;justify-content:space-between;gap:24px;padding:20px 0;flex-wrap:wrap}.inv-meta span{display:block;font-size:11px;font-weight:700;color:#7A8296;text-transform:uppercase;letter-spacing:.06em}.inv-meta p{margin:4px 0 0;color:#3B4252}.inv-meta b{font-size:15px}
.inv-kv{display:grid;grid-template-columns:auto auto;gap:6px 22px;text-align:right}.inv-kv div b{font-size:13.5px}
.inv-items{width:100%;border-collapse:collapse;margin:6px 0 16px}.inv-items th{background:#F3F6FC;text-align:left;font-size:11px;text-transform:uppercase;letter-spacing:.05em;color:#5F6778;padding:10px 12px}.inv-items td{padding:11px 12px;border-bottom:1px solid #E7EBF3}.inv-items .r{text-align:right}
.inv-sum{display:flex;justify-content:space-between;gap:24px;flex-wrap:wrap}.inv-words{max-width:360px}.inv-words span{display:block;font-size:11px;font-weight:700;color:#7A8296;text-transform:uppercase;letter-spacing:.06em}.inv-words b{font-size:13.5px}.inv-words p{color:#5F6778}
.inv-tot{min-width:270px}.inv-tot div{display:flex;justify-content:space-between;padding:5px 0}.inv-tot span{color:#5F6778}.inv-tot .grand{border-top:2px solid #1A1F2B;margin-top:6px;padding-top:10px;font-size:18px}.inv-tot .grand span{color:#1A1F2B;font-weight:700}.inv-tot .paid-row{color:#108055;font-weight:700}.inv-tot .paid-row span{color:#108055}
.inv-pay{display:grid;grid-template-columns:1fr 1.6fr;gap:12px;background:#F7F9FD;border:1px dashed #C9D3E6;border-radius:12px;padding:14px 16px;margin-top:22px}.inv-pay span{display:block;font-size:11px;font-weight:700;color:#7A8296;text-transform:uppercase}
.inv-terms{color:#5F6778;font-size:12px;margin:16px 0 0}.inv-foot{color:#9AA1B2;font-size:11px;text-align:center;margin:22px 0 0}
@media(max-width:640px){.inv-doc{padding:20px 16px}.inv-kv{text-align:left}.inv-title{text-align:left}.inv-pay{grid-template-columns:1fr}.inv-items th:nth-child(3),.inv-items td:nth-child(3){display:none}}
@media print{body{background:#fff}.inv-doc{box-shadow:none;padding:0}}`;
const invoiceFile=inv=>`<!DOCTYPE html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>${esc(inv.no)}</title><style>body{margin:0;padding:24px;background:#EEF2F8}${INV_CSS}</style></head><body>${invoiceHTML(inv)}</body></html>`;
const invWA=inv=>{const t=tenantById(inv.tid)||{};return`https://wa.me/${(t.phone||'').replace(/\D/g,'')}?text=${encodeURIComponent(`Namaste ${t.owner||''} ji, ${P.company.name} ka invoice ${inv.no} — ${money(inv.total)} (period ${dShort(inv.from)}–${dShort(inv.to)}). Due date: ${dLong(inv.due)}.\nUPI: ${P.company.upi}\nThank you! 🙏`)}`};
function printInvoice(inv){try{const f=document.createElement('iframe');f.style.cssText='position:fixed;right:0;bottom:0;width:0;height:0;border:0';document.body.appendChild(f);const d=f.contentWindow.document;d.open();d.write(invoiceFile(inv));d.close();setTimeout(()=>{try{f.contentWindow.focus();f.contentWindow.print()}catch(e){toast('Printing is blocked here — use Download, then print')}setTimeout(()=>f.remove(),2000)},300)}catch(e){toast('Printing is blocked here — use Download, then print')}}
let BILL_RAN=false;
ATITLE.client=['Client','Profile, subscription, invoices and activity'];
ATITLE.billing=['Billing & invoices','Auto-generated GST invoices and payments'];
ATITLE.plans=['Plans & pricing','What each plan includes'];
const ANAV2=[['g','Main'],['overview','Overview','dash'],['clients','Clients','users'],['g','Revenue'],['billing','Billing & invoices','cart'],['plans','Plans & pricing','layout'],['g','System'],['usage','Usage','chart'],['audit','Audit log','clock'],['psettings','Settings','gear']];
const greet=()=>{const h=new Date().getHours();return h<12?'Good morning':h<17?'Good afternoon':'Good evening'};
const _dashH=VIEWS.dashboard;
Object.assign(ico,{zap:'<path d="M13 2 4 14h7l-1 8 9-12h-7z"/>',chev:'<path d="M15 18l-6-6 6-6"/>',grid:'<rect x="3" y="3" width="7" height="7" rx="1.5"/><rect x="14" y="3" width="7" height="7" rx="1.5"/><rect x="3" y="14" width="7" height="7" rx="1.5"/><rect x="14" y="14" width="7" height="7" rx="1.5"/>',link:'<path d="M10 14a4 4 0 0 0 5.7 0l3-3a4 4 0 0 0-5.7-5.7l-1 1M14 10a4 4 0 0 0-5.7 0l-3 3a4 4 0 0 0 5.7 5.7l1-1"/>',edit:'<path d="M4 20h4L19 9l-4-4L4 16zM14 6l4 4"/>'});
NAV.splice(NAV.findIndex(n=>n[0]==='scheduler')+1,0,['automations','Automations','zap']);
MODMAP.automations='campaigns';
TITLES.automations=['Automations','Trigger → condition → action workflows (simulated)'];
TITLES.settings=['Settings','Business, channels, team and preferences'];
TITLES.dashboard=['Dashboard','Overview of conversations, leads and revenue'];
STAGES.splice(0,STAGES.length,['new','New','var(--brand)'],['interested','Contacted','var(--cold)'],['qualified','Qualified','var(--violet)'],['negotiation','Proposal','var(--warm)'],['won','Won','var(--ok)'],['lost','Lost','var(--muted)']);
let UIP={};
try{UIP=JSON.parse(localStorage.getItem('ar-ui')||'{}')}catch(e){UIP={}}
UI.collapsed=!!UIP.collapsed;
UI.gclosed=UIP.gclosed||[];
const saveUIP=()=>{try{localStorage.setItem('ar-ui',JSON.stringify({collapsed:UI.collapsed,gclosed:UI.gclosed}))}catch(e){}};
const meName=()=>{if(salesMe())return salesMe();const t=curTenant();return(t&&t.owner)||(S&&S.team[0]||{}).n||'You'};
const nextFu=c=>S.followups.filter(f=>f.cid===c.id&&['scheduled','todo'].includes(f.status)).sort((a,b)=>a.due-b.due)[0];
const PRIO={High:'var(--danger)',Medium:'var(--warm)',Low:'var(--muted)'};
const fmtDT=t=>t?`${dShort(t)}, ${hm(t)}`:'—';
const WTRIG={lead_created:['New lead created','⚡'],message_in:['Incoming WhatsApp message','💬'],no_reply_30:['No customer reply for 30 minutes','⏱️'],order_status:['Order status changed','🛒'],followup_overdue:['Follow-up becomes overdue','⏰'],tag_added:['Tag added to contact','🏷️']};
const WFIELD={source:'Lead source',temp:'Temperature',stage:'Lead stage',intent:'Message intent',value:'Expected value (₹)',ostatus:'Order status',city:'City',tag:'Tag'};
const WOPS={is:'is',not:'is not',gt:'greater than',contains:'contains'};
const WACT={assign:['Assign salesperson','👤'],followup:['Create follow-up (minutes)','📅'],stage:['Update lead stage','🎯'],tag:['Add tag','🏷️'],notify:['Notify customer — template','📨'],team:['Alert team member','🔔'],reminder:['Create reminder','⏰']};
const WST={active:['Active','done'],draft:['Draft','cancelled'],paused:['Paused','todo'],error:['Error','failed']};
let AUTO_MUTE=false;
function wfCtxVal(f,ctx){const c=ctx.c||{};switch(f){case'intent':return ctx.intent||'';case'ostatus':return ctx.order?ctx.order.status:'';case'tag':return ctx.tag||(c.tags||[]).join(',');case'value':return c.value||0;default:return c[f]||''}}
function wfCond(k,ctx){const v=wfCtxVal(k.f,ctx);switch(k.op){case'is':return String(v).toLowerCase()===String(k.v).toLowerCase();case'not':return String(v).toLowerCase()!==String(k.v).toLowerCase();case'gt':return(+v||0)>(+k.v||0);case'contains':return String(v).toLowerCase().includes(String(k.v).toLowerCase())}return false}
function runWorkflow(w,ctx,dry){const c=ctx.c;const steps=[`Trigger: ${WTRIG[w.trigger][0]}${ctx.note?' — '+ctx.note:''}`];let status='success',error='';
  try{for(const k of w.conds){const ok=wfCond(k,ctx);steps.push(`Condition: ${WFIELD[k.f]} ${WOPS[k.op]} “${k.v}” — ${ok?'matched':'not matched'}`);if(!ok){status='skipped';break}}
    if(status==='success')for(const a of w.acts){switch(a.type){
      case'assign':{if(S.routing&&S.routing.on&&w.trigger==='lead_created'){steps.push('Assignment skipped — Lead auto-assign gives this lead to a sales person once the AI finds it interested');break}let who=a.val;if(who==='round'){const pool=S.team.filter(u=>u.on);const load=(pool.length?pool:S.team).map(u=>[u.n,S.contacts.filter(x=>x.assignee===u.n&&x.cstatus!=='resolved').length]).sort((x,y)=>x[1]-y[1]);who=(load[0]||[])[0]}if(!who||!S.team.some(u=>u.n===who))throw new Error(`Salesperson “${a.val}” is not in the team`);if(!dry&&c){c.assignee=who;addTL(c,`Assigned to ${who} by automation`)}steps.push(`Assigned to ${who}${a.val==='round'?' (round robin)':''}`);break}
      case'followup':{const m=+a.val||30;if(!dry&&c)S.followups.push(newFu({cid:c.id,due:Date.now()+m*M,text:`Follow up with ${c.name} — ${w.name}`,type:'call',caller:'team',mode:'manual',status:'scheduled',assignee:c.assignee||'',source:'Automation: '+w.name}));steps.push(`Created follow-up in ${m} minutes`);break}
      case'stage':{if(!STAGES.some(s=>s[0]===a.val))throw new Error(`Unknown stage “${a.val}”`);if(!dry&&c&&c.stage!==a.val&&!(c.stage!=='lost'&&STAGES.findIndex(s=>s[0]===c.stage)>STAGES.findIndex(s=>s[0]===a.val))){addTL(c,`Stage → ${stageName(a.val)} (automation)`);c.stage=a.val}steps.push(`Lead stage set to ${stageName(a.val)}`);break}
      case'tag':{if(!dry&&c&&!c.tags.includes(a.val))c.tags.push(a.val);steps.push(`Tag added: ${a.val}`);break}
      case'notify':{const tp=tplByName(a.val);if(!tp||tp.status!=='approved')throw new Error(`Template “${a.val}” not found or not approved`);if(!dry&&c)pushMsg(c,'out',fillTpl(tp,tp.map,c,ctx.order?{order_id:ctx.order.id,amount:money(orderTotal(ctx.order))}:{}),{intent:'SCHEDULED',source:'Automation: '+w.name});steps.push(`Sent template ${a.val} (simulated)`);break}
      case'team':{steps.push(`Alerted ${a.val||'team'} in app`);if(!dry)toast(`🔔 <b>${esc(w.name)}</b>${c?' · '+esc(c.name):''}`);break}
      case'reminder':{if(!dry&&c)S.followups.push(newFu({cid:c.id,due:Date.now()+5*M,text:a.val||'Reminder',status:'todo',mode:'manual',priority:'High',assignee:c.assignee||'',source:'Automation: '+w.name}));steps.push(`Reminder created for ${c&&c.assignee||'team'}`);break}}}}
  catch(e){status='failed';error=e.message;steps.push('Stopped: '+e.message)}
  const run={id:uid('run'),wid:w.id,t:Date.now(),status,target:c?c.name:'—',steps,error,test:!!dry};S.autoRuns.unshift(run);if(S.autoRuns.length>200)S.autoRuns.length=200;
  if(!dry){w.runs++;w.lastRun=Date.now();if(status==='failed'){w.status='error';toast(`⚠️ Automation <b>${esc(w.name)}</b> failed — ${esc(error)}`)}}save();return run}
function fireWF(trig,ctx){if(!S||!S.automations||AUTO_MUTE)return;S.automations.filter(w=>w.status==='active'&&w.trigger===trig).forEach(w=>runWorkflow(w,ctx,false))}
const _nc0=newContact;
newContact=function(o){const c=_nc0(o);if(S&&S._v6){if(c.cstatus===undefined)c.cstatus='open';if(c.assignee===undefined)c.assignee='';if(!c.priority)c.priority='Medium';if(c.value===undefined)c.value=(matchProduct(c.interest||'')||{price:0}).price;if(c.company===undefined)c.company='';setTimeout(()=>fireWF('lead_created',{c,note:'source '+c.source}),50)}return c};
const _cs0=customerSays;
customerSays=function(c,text){if(c.cstatus==='resolved'){c.cstatus='open';addTL(c,'Conversation reopened — new message')}_cs0(c,text);if(c.mode!=='human'&&S.agent.live)setTimeout(()=>{if(S&&c.lastDecision)fireWF('message_in',{c,intent:c.lastDecision.intent,note:'“'+text.slice(0,40)+'”'});if(UI.view==='automations')render()},1800)};
setInterval(()=>{if(!S||MODE!=='client'||!S._v6)return;const now=Date.now();S.contacts.forEach(c=>{const m=lastMsg(c);if(m&&m.dir==='in'&&now-m.t>30*M&&c._nr!==m.id&&c.cstatus!=='resolved'){c._nr=m.id;fireWF('no_reply_30',{c,note:'waiting since '+hm(m.t)})}});
  S.followups.forEach(f=>{if(['scheduled','todo'].includes(f.status)&&f.due<now&&!f._od){f._od=1;const c=byId(f.cid);if(c)fireWF('followup_overdue',{c,note:f.text.slice(0,40)})}})},60000);
function rangeDays(){const r=UI.drange||'30d';const now=Date.now();if(r==='today')return[sod(now),now];if(r==='7d')return[sod(now)-6*D,now];if(r==='custom'&&UI.dfrom&&UI.dto)return[new Date(UI.dfrom).getTime(),new Date(UI.dto).getTime()+D-1];return[sod(now)-29*D,now]}
function dashData(){const[a,b]=rangeDays();const H2=(S.hist||[]).filter(h=>h.d>=sod(a)&&h.d<=b);const live=S.contacts.filter(c=>c.msgs.some(m=>m.t>=a&&m.t<=b));const ord=S.orders.filter(o=>o.status!=='cancelled'&&o.created>=a&&o.created<=b);
  const sum=k=>H2.reduce((x,h)=>x+h[k],0);const leads=sum('leads')+S.contacts.filter(c=>(c.timeline[0]||{t:0}).t>=a).length;const qual=sum('qual')+S.contacts.filter(c=>c.stage==='qualified').length;const won=sum('won')+S.contacts.filter(c=>c.stage==='won'&&(lastMsg(c)||{t:0}).t>=a).length;
  return{H:H2,a,b,conv:sum('conv')+live.length,leads,qual,won,rev:sum('rev')+ord.reduce((x,o)=>x+orderTotal(o),0),rate:leads?won/leads*100:0}}
const EMOJIS=['🙏','😊','👍','🎉','🔥','✅','🚗','📞','📍','💳','⏰','❤️'];
const CHN={whatsapp:['WhatsApp Business','WA','#25D366'],facebook:['Facebook Page','f','#1877F2'],instagram:['Instagram','IG','linear-gradient(45deg,#F58529,#DD2A7B,#8134AF)']};
const CHST={connected:['Connected','done'],pending:['In review','todo'],action_needed:['Action needed','failed'],not_connected:['Not connected','cancelled']};
const tChan=t=>{if(!t.channels)t.channels={whatsapp:{status:'not_connected'},facebook:{status:'not_connected'},instagram:{status:'not_connected'}};return t.channels};
function syncAccounts(){const t=curTenant();if(!t||!S||!S.accounts)return;const ch=tChan(t);S.accounts.whatsapp=[ch.whatsapp.phone||'Not connected',ch.whatsapp.status==='connected'];S.accounts.facebook=[ch.facebook.pageName||'Not connected',ch.facebook.status==='connected'];S.accounts.instagram=[ch.instagram.handle?'@'+ch.instagram.handle:'Not connected',ch.instagram.status==='connected']}
const waPhone=()=>{const t=curTenant();const w=t&&tChan(t).whatsapp;return w&&w.status!=='not_connected'?w.phone:'WhatsApp not connected'};
ANAV2.splice(3,0,['channels','Channels & Meta','share']);
ATITLE.channels=['Channels & Meta','WhatsApp, Facebook and Instagram accounts for every client'];
const _avc=AV.client;
const _avb=AV.billing;
const SETS=[['business','Business profile','🏢'],['channels','Channels','📡'],['team','Team & roles','👥'],['ai','AI agent','🤖'],['notifications','Notifications','🔔'],['appearance','Appearance','🎨'],['plan','Plan & billing','💳'],['integrations','Integrations','🔌'],['data','Data & demo','🧪']];
function navList(){const t=curTenant();const off=v=>t&&MODMAP[v]&&t.modules&&t.modules[MODMAP[v]]===false;const L=NAV.filter(n=>n[0]==='g'||!off(n[0]));const L2=L.filter((n,i)=>n[0]!=='g'||(L[i+1]&&L[i+1][0]!=='g'));let g='';return L2.filter(n=>{if(n[0]==='g'){g=n[1];return true}return!UI.gclosed.includes(g)||UI.view===n[0]})}
function doSend(){const ta=$('#composer');if(!ta)return;const t=ta.value.trim();if(!t)return;const c=byId(UI.active);ta.value='';if(UI.noteMode&&!UI.asCustomer){c.msgs.push({id:uid('m'),dir:'note',text:t,t:Date.now(),by:meName()});addTL(c,'Internal note added');save();render();return}
  if(UI.asCustomer)customerSays(c,t);else{pushMsg(c,'out',t);if(c.mode==='ai'){c.mode='hybrid';toast('You replied — chat switched to <b>Hybrid</b> so AI won’t talk over you')}save();render()}}
function testSend(t){t=(t||'').trim();if(!t)return;
  UI.testCtx=UI.testCtx||{id:'test',name:'Test Customer',stage:'new',score:20,temp:'cold',tempMode:'auto',fuMode:'auto',seqStarted:[],interest:'',timeline:[],msgs:[],pendingOrder:null};
  UI.testMsgs.push({dir:'in',text:t});const snap=JSON.stringify(S);const ctx=UI.testCtx;ctx.msgs.push({dir:'in',t:Date.now(),text:t});
  const d=aiRespond(ctx,t);const pend=ctx.pendingOrder;S=JSON.parse(snap);ctx.pendingOrder=d.intent==='ORDER_CONFIRMED'?null:pend;ctx.score=d.lead_score;ctx.stage=d._stage;ctx.temp=d._temp;
  UI.testMsgs.push({dir:'ai',text:d.reply,d});render();setTimeout(()=>$('#testIn')&&$('#testIn').focus(),20)}
setInterval(()=>{if(!document.hidden)processDue(false)},30000);
try{const th=localStorage.getItem(KEY+'-theme');if(th)document.documentElement.dataset.theme=th}catch(e){}
/* =====================================================================
   Clean start (replaces the original demo seeds): no sample business,
   contacts, orders, logins or simulated activity.
   ===================================================================== */
function seed() {
  return { v: 3, _v6: true, _wf7: true, notifs: [], notifSeen: 0,
    dialer: { running: false, queue: [], log: [], settings: { from: '09:00', to: '21:00', hours: true, concurrency: 2, maxAttempts: 3, retryMins: 120, autoFill: false, rules: { hotNoReply: true, newLead: true, renewal: true, overdue: false, cold: false } } },
    voice: { voice: 'Riya', speed: 100, greeting: 'Namaste {{name}} ji, main Riya bol rahi hoon. Ye call quality ke liye record ho rahi hai.', goal: 'Qualify the lead',
      points: 'Confirm what the customer needs\nShare the price from the price list\nAsk when they want to buy\nOffer to send details on WhatsApp',
      objections: 'Price is high → explain the value, offer a manager call back\nBusy → ask for a good time and book a call back', maxMin: 5, rules: { consent: true, dnd: true, handover: true, noPrice: true, wa: true } },
    agent: { name: 'Riya', live: true, business: '', role: 'Sales Assistant', sells: 'Our products and services', customers: 'Our customers', preset: 'consultant', tone: ['Friendly', 'Professional'], langs: ['Hindi', 'English'],
      can: { answer: true, recommend: true, interest: true, orders: true, followups: true }, cannot: { prices: true, discounts: true, payment: true, complaints: true },
      threshold: 55, replyLen: 'short', blocked: '', behaviour: '' },
    scoring: { hot: 75, warm: 45, decay: 3, decayPts: 15, pts: { GREETING: 2, QUESTION: 5, PRODUCT_INQUIRY: 15, PRICE_INQUIRY: 20, ORDER_INTENT: 30, ORDER_CONFIRMED: 40, FOLLOW_UP: 5, NEGOTIATION: 15, NOT_INTERESTED: -50, COMPLAINT: -5, HUMAN_REQUIRED: 0, OUT_OF_SCOPE: 0 } },
    settings: { fuDefault: 'auto', defaultSeq: '' },
    products: [], docs: [], faqs: [], contacts: [], orders: [], followups: [], sequences: [], templates: [], schedules: [], campaigns: [], orderSeq: 1001,
    team: [], calls: [], media: [], hist: [], automations: [], autoRuns: [],
    biz: { name: '', industry: '', address: '', city: '', gstin: '', website: '', email: '', hours: ['10:00', '20:00'] },
    notifPrefs: { newLead: ['app', 'wa'], hot: ['app', 'wa'], payment: ['app', 'email'], daily: ['email'], handover: ['app'] },
    integ2: { _reports: [] }, sampleCatalogue: false, ...seedMarketing() };
}
function ownerName() { const o = S && (S.team || []).find((u) => u.r === 'Owner'); return (o && o.n) || 'Team'; }
function seedCalls() { return []; }
function seedMarketing() {
  return { pages: [], posts: [], engage: [],
    capture: { live: false, autoDm: true, leadOn: 'intent', keywords: 'price, interested, details, dm, kitna, kitne, book, chahiye, order, available', publicReply: 'Thank you! 🙏 Details aapko DM kar diye hain.', lowReply: 'Thank you 🙏', followup: 'auto', seq: '', aiCall: false, callDelay: 5 },
    accounts: { instagram: ['Not connected', false], facebook: ['Not connected', false], whatsapp: ['Not connected', false], linkedin: ['Not connected', false], google: ['Not connected', false], youtube: ['Not connected', false] } };
}
function seedPlatform() {
  const plans = [{ id: 'starter', name: 'Starter', price: 1999, users: 2, contacts: 1000, ai: 2000, mins: 100, pages: 2, modules: ['ai', 'campaigns'], color: '#0E8FB0' },
    { id: 'growth', name: 'Growth', price: 4999, users: 5, contacts: 10000, ai: 10000, mins: 500, pages: 10, modules: ['ai', 'campaigns', 'calls', 'marketing', 'analytics'], color: '#2563EB' },
    { id: 'pro', name: 'Pro', price: 9999, users: 15, contacts: 50000, ai: 50000, mins: 2000, pages: 50, modules: ['ai', 'campaigns', 'calls', 'marketing', 'analytics'], color: '#6E52D6' }];
  return { v: 1, admins: [], plans, tenants: [], invoices: [], audit: [], settings: { brand: 'AutoRocket', support: '', domain: '' }, session: null, fails: 0, lockUntil: 0 };
}
function migrateV6() { if (S) S._v6 = true; }
function migrateChannels() { if (!P || P.partner) return; P.partner = { status: 'not_set' }; P.tenants.forEach((t) => tChan(t)); savePlatform(); }
/* scheduled posts still go live; nothing else is invented */
function socialTick() {
  if (!S || MODE !== 'client') return null; const now = Date.now(); let ch = false;
  S.posts.forEach((p) => { if (p.status === 'scheduled' && p.at <= now) { p.status = 'published'; ch = true; toast(`<b>${PLAT[p.platform][0]}</b> post published`); } });
  if (ch) { save(); if (['social', 'dashboard'].includes(UI.view)) render(); }
  return null;
}
function socialBurst() { socialTick(); }


/* =====================================================================
   React bridge overrides
   ===================================================================== */
toast = function (h) {
  if (S && S.notifs) { S.notifs.unshift({ t: Date.now(), h }); if (S.notifs.length > 40) S.notifs.length = 40; }
  const id = uid('t'); __toasts = [...__toasts, { id, h }]; __emit();
  setTimeout(() => { __toasts = __toasts.filter((x) => x.id !== id); __emit(); }, 3800);
};
function render() {
  if (S && MODE === 'client') {
    try { migrateChannels(); migrateV6(); syncAccounts(); rState(); igState(); wfMigrate(); } catch (e) { console.error(e); }
    if (UI.view === 'calls' || UI.view === 'analytics') UI.view = 'dashboard';
    if (S.dialer) S.dialer.running = false;
    if (UI.view === 'settings' && !SET_KEEP.includes(UI.sset || 'business')) UI.sset = 'business';
    const me = salesMe();
    if (me) {
      if (!SALES_NAV.includes(UI.view) && UI.view !== 'contact') UI.view = 'dashboard';
      if (['mine', 'unassigned'].includes(UI.filter)) UI.filter = 'all';
    }
    setTimeout(wfWatch, 0);
  }
  __emit();
}
function refreshChat() { __emit(); }
function setupPWA() {}
async function saveFile(name, data) {
  try {
    const blob = data instanceof Blob ? data : new Blob([data], { type: /\.csv$/.test(name) ? 'text/csv' : /\.html?$/.test(name) ? 'text/html' : 'text/plain' });
    const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = name; document.body.appendChild(a); a.click(); a.remove();
    setTimeout(() => URL.revokeObjectURL(a.href), 4000); toast('Saved ' + esc(name)); return true;
  } catch (e) { toast('Could not save the file'); return false; }
}
function deleteContactNow(id) {
  S.contacts = S.contacts.filter((x) => x.id !== id); S.followups = S.followups.filter((f) => f.cid !== id); S.dialer.queue = S.dialer.queue.filter((q) => q.cid !== id);
  if (UI.active === id) UI.active = (S.contacts[0] || {}).id; UI.sel = (UI.sel || []).filter((x) => x !== id); if (UI.view === 'contact') UI.view = 'contacts';
  save(); render(); toast('Contact deleted');
}
function deleteContact(id) { const c = byId(id); if (!c) return; openModal('confirmDelete', { id }); }
function setMode(m) { MODE = m; }
function setUI(patch) { Object.assign(UI, patch); render(); }

/* =====================================================================
   PATCH 1 — AI calling switched off + lead-source integrations
   ===================================================================== */
const CALLING_ON = false;
{ const ni = NAV.findIndex((n) => n[0] === 'calls'); if (ni >= 0) NAV.splice(ni, 1);
  const mi = MODS.findIndex((m) => m[0] === 'calls'); if (mi >= 0) MODS.splice(mi, 1);
  for (let i = INTEG.length - 1; i >= 0; i--) if (/Exotel/i.test(INTEG[i][0])) INTEG.splice(i, 1); }
dialerTick = function () {};
function startBgCall(c, opts) { if (opts && opts.fid && S) { const f = S.followups.find((x) => x.id === opts.fid); if (f) f.status = 'cancelled'; } return null; }
function liveCall() { toast('AI calling is turned off'); }

const IG = [
  { k: 'website', n: 'Website', ic: '🌐', c: '#0EA5E9', src: 'Website', d: 'Every contact or enquiry form submission on your website becomes a lead.', f: [['url', 'Website URL', 'https://yourbusiness.in', 1], ['form', 'Form name', 'Contact us']] },
  { k: 'fbpage', n: 'Facebook Page', ic: '📘', c: '#1877F2', src: 'Facebook Page', d: 'Leads from Page messages, comments and Lead Ads forms.', f: [['page', 'Page name', 'AutoRocket Car Accessories', 1], ['pageId', 'Page ID', '1029384756']] },
  { k: 'instagram', n: 'Instagram', ic: '📸', c: '#E1306C', src: 'Instagram', d: 'Leads from DMs, comments and story replies.', f: [['handle', 'Instagram handle', '@yourbusiness', 1]] },
  { k: 'whatsapp', n: 'WhatsApp', ic: '💬', c: '#25D366', src: 'WhatsApp', d: 'Every new chat on your WhatsApp Business number becomes a lead.', f: [['number', 'WhatsApp Business number', '+91 98xxx xxxxx', 1], ['waba', 'WABA ID (optional)', '']] },
  { k: 'gads', n: 'Google Ads', ic: '📢', c: '#FBBC04', src: 'Google Ads', d: 'Leads from Google Ads lead form extensions, via webhook.', f: [['cid', 'Customer ID', '123-456-7890', 1]], hook: 1 },
  { k: 'youtube', n: 'YouTube', ic: '▶️', c: '#FF0000', src: 'YouTube', d: 'Viewers who ask about price or show interest in comments become leads.', f: [['channel', 'Channel URL', 'https://youtube.com/@yourbusiness', 1]] },
  { k: 'indiamart', n: 'IndiaMART', ic: '🏭', c: '#2E3192', src: 'IndiaMART', d: 'Automatically pulls buy-leads and enquiries from IndiaMART Lead Manager.', f: [['key', 'CRM API key', 'IndiaMART Lead Manager → CRM Integration', 1], ['mobile', 'Registered mobile', '+91 98xxx xxxxx']] },
  { k: 'linkedin', n: 'LinkedIn', ic: '💼', c: '#0A66C2', src: 'LinkedIn', d: 'LinkedIn Lead Gen Forms and company page enquiries.', f: [['page', 'Company page URL', 'https://linkedin.com/company/yourbusiness', 1], ['acct', 'Ad account ID (optional)', '']] },
  { k: 'justdial', n: 'JustDial', ic: '📞', c: '#FF6F00', src: 'JustDial', d: 'JustDial enquiries go straight to Contacts via webhook.', f: [['bid', 'JustDial Business ID', 'JD-xxxxxx', 1]], hook: 1 },
  { k: 'gsheet', n: 'Google Sheet', ic: '📊', c: '#0F9D58', src: 'Google Sheet', d: 'Download the template, fill it in the same format and upload it — every upload gets an import report.', f: [['link', 'Google Sheet link (optional)', 'https://docs.google.com/spreadsheets/d/…']] },
];
const IGK = (k) => IG.find((x) => x.k === k);
IG.forEach((x) => { if (!SOURCES.includes(x.src)) SOURCES.push(x.src); });
function igState() {
  if (!S) return null;
  if (!S.integ2) { S.integ2 = {}; IG.forEach((x) => (S.integ2[x.k] = { on: false, cfg: {}, last: 0 }));
  }
  IG.forEach((x) => { if (!S.integ2[x.k]) S.integ2[x.k] = { on: false, cfg: {}, last: 0 }; }); if (!S.integ2._reports) S.integ2._reports = []; return S.integ2;
}
const srcCount = (s) => S.contacts.filter((c) => c.source === s || (s === 'Facebook Page' && c.source === 'Facebook Ads')).length;
const hookUrl = (k) => `https://hooks.autorocket.in/${k}/${(curTenant() && curTenant().id) || 't1'}`;
function igSave(k, cfg) { const x = IGK(k); const s = S.integ2[k]; const req = x.f.find((f) => f[3] && !cfg[f[0]]); if (req) { toast(`${esc(req[1])} is required`); return false; }
  const wasOn = s.on; s.cfg = Object.assign({}, s.cfg, cfg); s.on = true; if (!wasOn) s.last = Date.now(); save(); render(); toast(`<b>${esc(x.n)}</b> ${wasOn ? 'updated' : 'connected'}`); return true; }
function igOff(k) { S.integ2[k].on = false; save(); render(); toast(`${esc(IGK(k).n)} disconnected`); }
function doSync(k, quiet) { if (!quiet) toast(`Leads from <b>${esc(IGK(k).n)}</b> arrive automatically once it is set up to send them.`); return 0; }
function igSyncAll() { let n = 0; IG.forEach((x) => { if (x.k !== 'gsheet') n += doSync(x.k, true); }); save(); render(); toast(n ? `<b>${n} new leads</b> across all platforms` : 'All synced — no new leads'); }
/* Google Sheet template + import report */
const TPL_COLS = [['Name', 'name', 1], ['Phone', 'phone', 1], ['Email', 'email'], ['City', 'city'], ['Source', 'source'], ['Interest', 'interest'], ['Budget', 'budget'], ['Tags', 'tags'], ['Notes', 'notes']];
const EX_PHONE = '+91 90000 00000';
const csvQ = (v) => { v = String(v ?? ''); return /[",\n]/.test(v) ? '"' + v.replace(/"/g, '""') + '"' : v; };
function tplCSV() { return [TPL_COLS.map((t) => t[0]).join(','), ['Example Name (delete this row)', EX_PHONE, 'name@email.com', 'Raipur', 'IndiaMART', 'Dashcam', '5000', 'vip; repeat', 'Call after 6 PM'].map(csvQ).join(',')].join('\n'); }
let XLSXlib = null;
function loadXLSX() { return XLSXlib ? Promise.resolve(XLSXlib) : new Promise((res, rej) => { if (window.XLSX) { XLSXlib = window.XLSX; return res(XLSXlib); } const s = document.createElement('script'); s.src = 'https://cdnjs.cloudflare.com/ajax/libs/xlsx/0.18.5/xlsx.full.min.js'; s.onload = () => { XLSXlib = window.XLSX; res(XLSXlib); }; s.onerror = () => rej(new Error('xlsx')); document.head.appendChild(s); }); }
async function readRows(file) { if (/\.xlsx?$/i.test(file.name)) { const X = await loadXLSX(); const wb = X.read(await file.arrayBuffer(), { type: 'array' }); const ws = wb.Sheets[wb.SheetNames[0]]; return X.utils.sheet_to_json(ws, { header: 1, defval: '', raw: false }).map((r) => r.map((v) => String(v))).filter((r) => r.some((v) => v.trim())); }
  return parseCSV(await file.text()); }
function runImport(rows, fname, defSrc) {
  const R = { at: Date.now(), file: fname || 'sheet.csv', total: 0, ok: 0, dup: 0, err: 0, rows: [], fmt: '' };
  const head = (rows[0] || []).map((h) => h.replace(/^﻿/, '').trim()); const want = TPL_COLS.map((t) => t[0]);
  const missing = want.filter((w) => !head.some((h) => h.toLowerCase() === w.toLowerCase())); const extra = head.filter((h) => h && !want.some((w) => w.toLowerCase() === h.toLowerCase()));
  if (missing.length || extra.length) { R.fmt = `Format does not match the template.${missing.length ? ' Missing: ' + missing.join(', ') + '.' : ''}${extra.length ? ' Extra: ' + extra.join(', ') + '.' : ''}`; R.total = Math.max(0, rows.length - 1); R.err = R.total; S.integ2._reports.unshift(R); save(); render(); return R; }
  const ix = {}; TPL_COLS.forEach(([l, k]) => (ix[k] = head.findIndex((h) => h.toLowerCase() === l.toLowerCase())));
  const seen = new Set(S.contacts.map((c) => c.phone.replace(/\D/g, '').slice(-10))); const inFile = new Set();
  rows.slice(1).forEach((r, i) => { const g = (k) => (r[ix[k]] || '').trim(); const rowNo = i + 2; const name = g('name'), phone = g('phone'); const d = phone.replace(/\D/g, '').slice(-10);
    if (phone === EX_PHONE || d === '9000000000') return; R.total++;
    const out = (st, why) => R.rows.push({ row: rowNo, name, phone, st, why });
    if (!name) { R.err++; return out('error', 'Name is empty'); }
    if (!phone) { R.err++; return out('error', 'Phone is empty'); }
    if (!/^[6-9]\d{9}$/.test(d)) { R.err++; return out('error', 'Invalid phone (needs a 10-digit mobile)'); }
    const em = g('email'); if (em && !/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(em)) { R.err++; return out('error', 'Invalid email'); }
    if (inFile.has(d)) { R.dup++; return out('dup', 'Appears twice in the sheet'); }
    if (seen.has(d)) { R.dup++; inFile.add(d); return out('dup', 'Already in Contacts'); }
    inFile.add(d); let src = g('source'); const sm = SOURCES.find((s) => s.toLowerCase() === src.toLowerCase()); const warn = src && !sm ? `Unknown source "${src}" — used ${defSrc}` : ''; src = sm || defSrc || 'Google Sheet';
    const c = newContact({ name, phone: '+91 ' + d.slice(0, 5) + ' ' + d.slice(5), email: em, city: g('city') || 'Raipur', source: src, interest: g('interest'), budget: g('budget'), notes: g('notes'), tags: g('tags') ? g('tags').split(/[;|]/).map((x) => x.trim()).filter(Boolean) : [] });
    try { addTL(c, 'Imported from Google Sheet (' + R.file + ')'); } catch (e) {}
    R.ok++; out('ok', warn || 'Imported'); });
  if (!R.total) R.fmt = 'No data rows found in the sheet.';
  S.integ2.gsheet.last = Date.now(); S.integ2._reports.unshift(R); if (S.integ2._reports.length > 20) S.integ2._reports.length = 20; save(); render(); return R;
}
function reportCSV(R) { return ['Row,Name,Phone,Status,Reason'].concat(R.rows.map((x) => [x.row, x.name, x.phone, x.st === 'ok' ? 'Imported' : x.st === 'dup' ? 'Duplicate' : 'Error', x.why].map(csvQ).join(','))).join('\n'); }

/* =====================================================================
   PATCH 2 — AI auto-chat → auto-assign sales person → Conversions
   ===================================================================== */
const DEF_MSG = 'Namaste {name} ji 🙏\nAapki enquiry humein mil gayi hai, dhanyavaad!\n\nAapke liye hamare Sales Person assign kiye gaye hain:\n👤 {sp_name}\n📞 {sp_phone}\n✉️ {sp_email}\n\nWo jald hi aapse contact karenge. Koi bhi sawaal ho to seedha unse baat kar sakte hain.\n— {business}';
const SALES_ROLES = ['Sales', 'Manager'];
const DEMO_CT = {};
function rState() { if (!S) return null;
  if (!S.routing) { S.routing = { on: true, greet: true, minScore: 50, msg: DEF_MSG, rr: 0 }; S.contacts.forEach((c) => { if (c.assignee && !c.spAt) c.spAt = (c.timeline[0] || {}).t || Date.now(); }); }
  S.team.forEach((u) => { if (u.phone === undefined) { const d = DEMO_CT[u.n] || ['', '']; u.phone = d[0]; u.email = d[1]; } if (u.leads === undefined) u.leads = SALES_ROLES.includes(u.r); });
  return S.routing; }
const sellers = () => S.team.filter((u) => u.leads);
const fillRouting = (t, c, u) => t.replace(/\{name\}/g, (c.name || '').split(' ')[0]).replace(/\{business\}/g, S.agent.business).replace(/\{sp_name\}/g, u.n).replace(/\{sp_phone\}/g, u.phone || '—').replace(/\{sp_email\}/g, u.email || '—').replace(/\{source\}/g, c.source || '').replace(/\{interest\}/g, c.interest || '');
const created = (c) => { if (!c || !c.timeline) return 0; const v = [(c.timeline[0] || {}).t, (c.msgs[0] || {}).t].filter((x) => x > 1e12); return v.length ? Math.min(...v) : Date.now(); };
const pct = (a, b) => (b ? Math.round((a / b) * 1000) / 10 : 0);
const minScore = () => (S.routing && S.routing.minScore) || 50;
const isInt = (c) => c.score >= minScore() || ['qualified', 'negotiation', 'won'].includes(c.stage) || c.temp === 'hot';
const okO = () => S.orders.filter((o) => o.status !== 'cancelled');
const isConv = (c) => c.stage === 'won' || okO().some((o) => o.cid === c.id);
const SIM = { yes: [(i) => `${i || 'Iska'} ka price kya hai?`, () => 'Theek hai, order karna hai'], no: [() => 'Bas dekh raha tha', () => 'Abhi nahi chahiye, thanks'] };
{ const _nc = newContact; newContact = function (o) { const c = _nc(o); const R = rState();
    if (R && R.on) setTimeout(() => { if (!c.spAt) c.assignee = ''; }, 300);
    if (R && R.on && R.greet && !(o && o._noGreet)) {
      setTimeout(() => { if (!S || !S.contacts.includes(c)) return; const A = S.agent; const first = (c.name || '').split(' ')[0];
        pushMsg(c, 'ai', `Namaste ${first} ji 🙏 Main ${A.name}, ${A.business} se. Aapne ${c.source} par ${c.interest || 'hamare products'} ke baare me enquiry ki thi — bataiye, main kaise madad karun?`, { intent: 'GREETING', score: c.score, source: 'Auto chat · new lead' });
        addTL(c, `AI started the chat (${c.source} lead)`); save(); render(); }, 1200);
      if (o && o._sim) { const path = Math.random() < 0.65 ? SIM.yes : SIM.no; path.forEach((f, i) => setTimeout(() => { if (S && S.contacts.includes(c) && S.agent.live) customerSays(c, f(c.interest)); }, 5000 + i * 6000)); } }
    return c; }; }
function assignSP(c, why) { const R = rState(); if (!R || !R.on || c.spAt) return; const L = sellers();
  const u = L.length ? L[R.rr++ % L.length] : S.team.find((x) => x.r === 'Owner') || S.team[0]; if (!u) return;
  c.assignee = u.n; c.owner = u.n; c.spAt = Date.now();
  addTL(c, `Interested — assigned to ${u.n} (${why})`, 1);
  pushMsg(c, 'ai', fillRouting(R.msg, c, u), { intent: 'ASSIGNED', score: c.score, source: 'Auto-assign' });
  try { S.followups.push(newFu({ cid: c.id, due: Date.now() + 30 * M, text: `New interested lead — call or WhatsApp ${c.name} (${c.source})`, status: 'todo', source: 'Auto-assign', mode: 'manual', type: 'whatsapp', priority: 'High', assignee: u.n })); } catch (e) {}
  toast(`<b>${esc(c.name)}</b> is interested → assigned to <b>${esc(u.n)}</b> · details sent to the customer`); }
{ const _ad = applyDecision; applyDecision = function (c, d) { _ad(c, d); try { if (!c.spAt && readyForSales(c, d)) assignSP(c, c.psConverted ? 'ready to buy' : 'AI score ' + c.score); } catch (e) {} }; }
const IGN = ['Website', 'Facebook Page', 'Instagram', 'WhatsApp', 'Google Ads', 'YouTube', 'IndiaMART', 'LinkedIn', 'JustDial'];
{ const _ns = newContact; newContact = function (o) { if (o && Array.isArray(o.tags) && o.tags.length === 1 && IGN.includes(o.tags[0])) o = Object.assign({ _sim: true }, o); return _ns(o); }; }
{ const ni = NAV.findIndex((n) => n[0] === 'orders'); NAV.splice(ni + 1, 0, ['conversions', 'Conversions', 'trophy']); }
TITLES.conversions = ['Conversions', 'Customers who bought, with platform, sales person and revenue'];
{ const ii = SETS.findIndex((x) => x[0] === 'integrations'); SETS.splice(ii, 0, ['routing', 'Lead auto-assign', '🎯']); }
function rtSave(v) { if (!/\{sp_name\}/.test(v)) { toast('The message must include {sp_name}'); return false; } S.routing.msg = v; save(); render(); toast('Message saved'); return true; }

/* =====================================================================
   PATCH 3 — platform badges, one Dashboard, Inbox filters, multi-platform campaigns
   ===================================================================== */
const SRCM = { WhatsApp: ['💬', '#25D366'], 'Facebook Ads': ['📘', '#1877F2'], 'Facebook Page': ['📘', '#1877F2'], Facebook: ['📘', '#1877F2'], Instagram: ['📸', '#E1306C'], 'Instagram DM': ['📸', '#E1306C'], 'Google Ads': ['📢', '#F4B400'], Website: ['🌐', '#0EA5E9'], 'Landing page': ['🧾', '#0EA5E9'], YouTube: ['▶️', '#FF0000'], IndiaMART: ['🏭', '#2E3192'], LinkedIn: ['💼', '#0A66C2'], JustDial: ['📞', '#FF6F00'], 'Google Sheet': ['📊', '#0F9D58'], Import: ['📥', '#64748B'], Manual: ['✍️', '#64748B'], 'Walk-in': ['🚶', '#8B5CF6'], Referral: ['🤝', '#D97706'], 'AI call': ['☎️', '#DC2626'] };
const agoS = (t) => { if (!t) return '—'; const m = Math.round((Date.now() - t) / 6e4); return m < 1 ? 'just now' : m < 60 ? m + ' min ago' : m < 1440 ? Math.round(m / 60) + ' h ago' : Math.round(m / 1440) + ' d ago'; };
const sources = (list) => [...new Set(list.map((c) => c.source || 'Unknown'))];
{ const ai = NAV.findIndex((n) => n[0] === 'analytics'); if (ai >= 0) NAV.splice(ai, 1); }
TITLES.dashboard = ['Dashboard', 'Leads, platforms, conversions, orders and team — in one place'];
rangeDays = function () { const r = UI.drange || '30d'; const now = Date.now(); if (r === 'today') return [sod(now), now]; if (r === '7d') return [sod(now) - 6 * D, now]; if (r === '90d') return [sod(now) - 89 * D, now];
  if (r === 'all') { const f = Math.min(now, ...S.contacts.map(created).filter(Boolean), ...S.orders.map((o) => o.created || now)); return [sod(f), now]; }
  if (r === 'custom' && UI.dfrom && UI.dto) return [new Date(UI.dfrom).getTime(), new Date(UI.dto).getTime() + D - 1]; return [sod(now) - 29 * D, now]; };
const INTENT = { GREETING: 'Greeting', PRICE_INQUIRY: 'Price enquiry', PRODUCT_INQUIRY: 'Product enquiry', QUESTION: 'Question', ORDER_INTENT: 'Wants to order', ORDER_CONFIRMED: 'Order confirmed', FOLLOW_UP: 'Follow up later', NEGOTIATION: 'Discount / negotiation', NOT_INTERESTED: 'Not interested', COMPLAINT: 'Complaint', HUMAN_REQUIRED: 'Needs team', OUT_OF_SCOPE: 'Out of scope' };
{ const _fc = filteredChats; filteredChats = function () { let l = _fc(); if (UI.isrc) l = l.filter((c) => c.source === UI.isrc); return l; }; }
function quickReplyList(c) { const u = S.team.find((x) => x.n === c.assignee); const f = (c.name || '').split(' ')[0];
  return [`Namaste ${f} ji, main aapki madad ke liye yahan hoon 🙏`, `${f} ji, price list abhi bhej raha hoon`, `Aapko 10 minute me call karta hoon`, `Showroom: ${(S.biz && S.biz.address) || 'GE Road'}, ${(S.biz && S.biz.city) || 'Raipur'}`, u ? `Aapke Sales Person ${u.n} hain — ${u.phone || ''}` : '', `Dhanyavaad ${f} ji! 😊`].filter(Boolean); }
const CH = [['whatsapp', 'WhatsApp'], ['facebook', 'Facebook Messenger'], ['instagram', 'Instagram DM'], ['sms', 'SMS'], ['email', 'Email']];
{ const _al = audienceList; audienceList = function (a) { let l = _al(a); if (a && a.src && a.src.length) l = l.filter((c) => a.src.includes(c.source)); return l; }; }
{ const _lb = audLabel; audLabel = function (a) { let t = _lb(a); if (a && a.src && a.src.length) t += ' · Platforms: ' + (a.src.length > 3 ? a.src.length + ' selected' : a.src.join(', ')); else if (a && a.type !== 'event') t += ' · All platforms';
    if (a && a.ch && a.ch.length) t += ' · via ' + a.ch.map((k) => (CH.find((x) => x[0] === k) || [0, k])[1]).join(', '); if (a && a.assign) t += ' · replies → ' + a.assign; return t; }; }

/* =====================================================================
   PATCH 4 — Sales person login (only their own leads)
   ===================================================================== */
const STAFF_DEF = [];
function ensureStaff() { if (!P) return; if (!P.staff) { P.staff = STAFF_DEF.map((x) => ({ email: x.email, pass: PH(x.pass), tid: x.tid, name: x.name })); savePlatform(); } }
const salesMe = () => (P && P.session && P.session.staff) || null;
const SALES_NAV = ['dashboard', 'inbox', 'leads', 'followups', 'orders', 'conversions'];
/** data scoped to the signed-in sales person (whole workspace for owners) */
function scoped() { const me = salesMe(); if (!me || !S) return null; const ids = new Set(S.contacts.filter((c) => c.assignee === me).map((c) => c.id));
  return { contacts: S.contacts.filter((c) => ids.has(c.id)), orders: S.orders.filter((o) => ids.has(o.cid)), followups: S.followups.filter((f) => ids.has(f.cid) || f.assignee === me), ids }; }
/** run fn with S.contacts/orders/followups swapped to the sales person's slice (like the original render) */
function withScope(fn) { const sc = scoped(); if (!sc) return fn(); const full = { c: S.contacts, o: S.orders, f: S.followups };
  S.contacts = sc.contacts; S.orders = sc.orders; S.followups = sc.followups; SCOPE_FULL = full;
  try { return fn(); } finally { S.contacts = full.c; S.orders = full.o; S.followups = full.f; SCOPE_FULL = null; } }
let SCOPE_FULL = null;
{ const _save = save; save = function () { if (SCOPE_FULL) { const cur = { c: S.contacts, o: S.orders, f: S.followups }; S.contacts = SCOPE_FULL.c; S.orders = SCOPE_FULL.o; S.followups = SCOPE_FULL.f; try { return _save.apply(this, arguments); } finally { S.contacts = cur.c; S.orders = cur.o; S.followups = cur.f; } } return _save.apply(this, arguments); }; }
{ const _nl = navList; navList = function () { const L = _nl(); if (!salesMe()) return L; const items = L.filter((n) => n[0] === 'g' || SALES_NAV.includes(n[0])).map((n) => (n[0] === 'leads' ? ['leads', 'My leads', n[2]] : n)); return items.filter((n, i) => n[0] !== 'g' || (items[i + 1] && items[i + 1][0] !== 'g')); }; }
{ const _nc = newContact; newContact = function (o) { const me = salesMe(); if (me) o = Object.assign({}, o, { assignee: me, owner: me, spAt: Date.now() }); const c = _nc(o);
    if (me) { addTL(c, 'Lead added by ' + me); setTimeout(() => { if (c.assignee !== me) { c.assignee = me; c.owner = me; save(); render(); } }, 450); } return c; }; }
function staffLoginFor(u) { const t = curTenant(); return (P && P.staff || []).find((x) => x.name === u.n && t && x.tid === t.id) || null; }
function staffSave(u, em, pw, remove) { ensureStaff(); const t = curTenant(); const ex = staffLoginFor(u);
  if (remove) { P.staff = P.staff.filter((x) => x !== ex); savePlatform(); render(); toast('Login removed'); return true; }
  em = (em || '').trim().toLowerCase();
  if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(em)) { toast('Enter a valid email'); return false; }
  if ((!ex && pw.length < 6) || (ex && pw && pw.length < 6)) { toast('Password must be at least 6 characters'); return false; }
  if (P.tenants.some((x) => x.email.toLowerCase() === em) || P.staff.some((x) => x !== ex && x.email === em)) { toast('This email is already used by another login'); return false; }
  if (ex) { ex.email = em; if (pw) ex.pass = PH(pw); } else P.staff.push({ email: em, pass: PH(pw), tid: t.id, name: u.n });
  u.email = em; savePlatform(); save(); render(); toast(`Login ${ex ? 'updated' : 'created'} for <b>${esc(u.n)}</b>`); return true; }

/* =====================================================================
   PATCH 5 — lead journey
   ===================================================================== */
function journey(c) { const m = c.msgs; const t0 = created(c);
  const ai = m.find((x) => x.dir === 'ai'); const rep = m.find((x) => x.dir === 'in'); const asg = m.find((x) => x.meta && x.meta.intent === 'ASSIGNED');
  const ord = S.orders.filter((o) => o.cid === c.id && o.status !== 'cancelled').sort((a, b) => a.created - b.created)[0];
  const intE = c.timeline.find((e) => /^Interested —/.test(e.x)); const notInt = m.some((x) => x.meta && x.meta.intent === 'NOT_INTERESTED') || m.some((x) => x.dir === 'in' && /nahi chahiye|not interested|no thanks|interest nahi/i.test(x.text || ''));
  const fu = S.followups.find((f) => f.cid === c.id && f.source === 'Auto-assign'); const byScore = S.routing && S.routing.when === 'score';
  const st = [
    { l: 'Lead received', d: `From ${c.source || 'unknown source'}`, ok: true, t: t0 },
    { l: 'AI started the chat', d: ai ? `${S.agent.name} sent the first message` : 'Waiting for the AI greeting', ok: !!ai, t: ai && ai.t },
    { l: 'Customer replied', d: rep ? `“${(rep.text || '').slice(0, 48)}${(rep.text || '').length > 48 ? '…' : ''}”` : 'Waiting for the customer', ok: !!rep, t: rep && rep.t },
    { l: byScore ? 'Qualified as interested' : 'Ready to buy (pre-sales converted)', d: byScore ? (isInt(c) || c.spAt ? `AI score ${c.score} (needs ${minScore()}+)` : notInt ? 'Customer said not interested — stays with AI' : `AI score ${c.score} of ${minScore()} needed`) : c.psConverted ? 'Customer agreed — AI closed the pre-sale' : c.spAt ? 'Assigned earlier' : notInt ? 'Customer said not interested — stays with AI' : `Interest ${c.score}/100 — AI is working to convert`, ok: !!(c.spAt || (byScore ? isInt(c) : c.psConverted)), t: intE ? intE.t : c.spAt, stop: notInt && !c.spAt },
    { l: 'Assigned to sales person', d: c.assignee ? `${c.assignee}${c.spAt ? '' : ' (manual)'}` : 'Not assigned yet', ok: !!c.assignee, t: c.spAt },
    { l: 'Enquiry confirmation sent', d: asg ? 'Customer received the sales person’s name, phone and email' : 'Sent when the lead is auto-assigned', ok: !!asg, t: asg && asg.t },
    { l: 'Follow-up task for sales', d: fu ? `${fu.assignee || c.assignee} · ${fu.status === 'done' ? 'done' : 'open'}` : 'Created on auto-assign', ok: !!fu, t: fu && fu.due - 30 * M },
    { l: 'Order placed', d: ord ? `${ord.id} · ${money(orderTotal(ord))}` : 'Sales person closes the order', ok: !!ord, t: ord && ord.created },
  ];
  const cur = st.findIndex((s) => !s.ok); return { st, cur, stopped: st[3].stop }; }
const leadStatus = (c) => { const { st, stopped } = journey(c); if (stopped) return 'Not interested — with AI'; if (st[7].ok) return 'Converted'; if (c.assignee) return 'Assigned to ' + c.assignee; if (st[3].ok) return 'Interested — assigning'; if (st[2].ok) return 'AI chatting'; if (st[1].ok) return 'Waiting for customer reply'; return 'New — waiting for AI'; };
/** start the live lead-flow test — returns the test contact */
function flowTestStart({ name, src, prod, beh, fix }) {
  if (fix) { S.routing.on = true; S.routing.greet = true; S.agent.live = true; }
  let ph; do { ph = '+91 9' + String(Math.floor(1e3 + Math.random() * 9e3)) + ' ' + String(Math.floor(1e4 + Math.random() * 9e4)); } while (S.contacts.some((x) => x.phone === ph));
  const c = newContact({ name: name || 'Test Lead', phone: ph, source: src, interest: prod, tags: ['Test lead'] }); save();
  const short = prod.split(' ').slice(0, 2).join(' ');
  const script = beh === 'no' ? ['Bas dekh raha tha', 'Abhi nahi chahiye, thanks'] : beh === 'obj' ? [`${short} ka price kya hai?`, 'Thoda mehenga hai', 'Haan, connect karo'] : [`${short} ka price kya hai?`, 'Theek hai, book kar do'];
  script.forEach((t, i) => setTimeout(() => { if (S && S.contacts.includes(c)) customerSays(c, t); }, 3500 + i * 4500));
  if (beh !== 'no') setTimeout(() => { if (S && S.contacts.includes(c) && !c.spAt) customerSays(c, 'Haan, aaj hi chahiye'); }, 3500 + script.length * 4500);
  return c; }

/* =====================================================================
   PATCH 6 — order origin (AI vs sales person)
   ===================================================================== */
function orderOrigin(o) { const c = byId(o.cid) || {}; const s = o.source || '';
  if (s === 'WhatsApp AI') return { ai: true, who: S.agent.name + ' (AI)', how: 'AI chat · ' + (c.channel === 'instagram' ? 'Instagram' : c.channel === 'facebook' ? 'Messenger' : 'WhatsApp') };
  if (s === 'AI call') return { ai: true, who: S.agent.name + ' (AI)', how: 'AI phone call' };
  if (/campaign/i.test(s)) return { ai: true, who: 'Campaign', how: s };
  const who = o.by || c.assignee || c.owner || 'Team'; return { ai: false, who, how: 'Manual order by sales' }; }

/* =====================================================================
   PATCH 7 — automations that really run + leaner settings
   ===================================================================== */
WTRIG.lead_assigned = ['Lead assigned to a sales person', '👤']; WTRIG.message_in = ['Incoming customer message', '💬']; WTRIG.lead_hot = ['Lead turns hot', '🔥'];
{ const _fw = fireWF; fireWF = function (trig, ctx) { if (trig === 'order_status' && ctx && ctx.order) ctx.order._st = ctx.order.status; return _fw(trig, ctx); }; }
let WF_BUSY = false;
function wfWatch() { if (!S || MODE !== 'client' || WF_BUSY || !S.automations) return; WF_BUSY = true;
  try { S.contacts.forEach((c) => { const tags = (c.tags || []).join('|');
      if (c._tg === undefined) c._tg = tags; else if (c._tg !== tags) { const old = c._tg.split('|'); c._tg = tags; (c.tags || []).filter((t) => t && !old.includes(t)).forEach((t) => fireWF('tag_added', { c, tag: t, note: 'tag “' + t + '”' })); }
      if (c._sp === undefined) c._sp = c.spAt || 0; else if (c.spAt && c._sp !== c.spAt) { c._sp = c.spAt; fireWF('lead_assigned', { c, note: 'to ' + (c.assignee || 'sales') }); }
      if (c._hot === undefined) c._hot = c.temp === 'hot'; else if (c.temp === 'hot' && !c._hot) { c._hot = true; fireWF('lead_hot', { c, note: 'score ' + c.score }); } else if (c.temp !== 'hot') c._hot = false; });
    S.orders.forEach((o) => { if (o._st === undefined) o._st = o.status; else if (o._st !== o.status) { const c = byId(o.cid); o._st = o.status; if (c) fireWF('order_status', { c, order: o, note: `${o.id} → ${o.status}` }); } });
  } finally { WF_BUSY = false; } }
setInterval(() => { if (!document.hidden) wfWatch(); }, 2000);
function wfMigrate() { if (!S || !S.automations || S._wf7) return; S._wf7 = true; const runs = S.autoRuns || [];
  S.automations.forEach((w) => { if (w.trigger === 'lead_created' && w.acts.some((a) => a.type === 'assign')) { w.acts = w.acts.filter((a) => a.type !== 'assign'); if (/assign/i.test(w.name)) { w.name = 'New lead → follow-up reminder'; w.desc = 'Every new lead gets a follow-up reminder within 30 minutes. Lead auto-assign hands it to a sales person once the AI finds it interested.'; } if (!w.acts.length) w.acts = [{ type: 'followup', val: '30' }]; }
    const mine = runs.filter((r) => r.wid === w.id && !r.test); w.runs = mine.length; w.lastRun = mine.length ? Math.max(...mine.map((r) => r.t)) : 0; });
  S.automations.forEach((w) => { if (w.status === 'error' && w.acts.some((a) => a.type === 'notify' && !(tplByName(a.val) && tplByName(a.val).status === 'approved'))) { w.acts = w.acts.map((a) => (a.type === 'notify' && !(tplByName(a.val) && tplByName(a.val).status === 'approved') ? { type: 'reminder', val: 'Send birthday wishes with this month’s offer' } : a)); w.desc = 'When a contact is tagged Birthday, the team gets a reminder to send wishes with an offer.'; w.status = 'active'; }
    if (w.trigger === 'message_in' && w.conds.some((k) => k.f === 'temp' && k.v === 'hot')) { w.trigger = 'lead_hot'; w.conds = w.conds.filter((k) => k.f !== 'temp'); w.desc = 'Alerts the manager when a lead from ads turns hot.'; } });
  if (!S.automations.some((w) => w.trigger === 'lead_assigned')) S.automations.push({ id: uid('w'), name: 'Lead assigned → alert sales person', desc: 'When a lead is auto-assigned, the sales person gets an in-app alert and a high-priority reminder to contact the customer.', status: 'active', trigger: 'lead_assigned', conds: [], acts: [{ type: 'team', val: 'Assigned sales person' }, { type: 'reminder', val: 'Call the customer — new interested lead' }], freq: 'realtime', runs: 0, lastRun: 0, created: Date.now() });
  S.contacts.forEach((c) => { c._tg = (c.tags || []).join('|'); c._sp = c.spAt || 0; c._hot = c.temp === 'hot'; }); S.orders.forEach((o) => (o._st = o.status)); save(); }
const SET_KEEP = ['business', 'team', 'routing', 'integrations', 'ai', 'data'];
for (let i = SETS.length - 1; i >= 0; i--) if (!SET_KEEP.includes(SETS[i][0])) SETS.splice(i, 1);
SETS.sort((a, b) => SET_KEEP.indexOf(a[0]) - SET_KEEP.indexOf(b[0]));
{ const dt = SETS.find((x) => x[0] === 'data'); if (dt) { dt[1] = 'Data & export'; dt[2] = '💾'; } }
TITLES.settings = ['Settings', 'Business profile, team, lead assignment and integrations'];

/* =====================================================================
   PATCH 8 — Pre-sales AI: talks, gauges interest, tries to convert, hands over
   ===================================================================== */
const SELL = { Insurance: 'Policy 30 minute me issue ho jaati hai aur 40+ Raipur garages me cashless repair milta hai.', Accessories: 'Installation free hai — 10 km tak ghar par fitting bhi ho jaati hai.', Detailing: '2 din me ho jaata hai, saath me 3 saal ki gloss warranty.' };
const QUAL = { Insurance: 'Aapki gaadi kaunsi hai aur current policy kab expire ho rahi hai?', Accessories: 'Aapki gaadi ka model kya hai, aur fitting kab tak karwana chahenge?', Detailing: 'Gaadi kitni purani hai, aur kab tak karwana chahenge?' };
const CAT = (t) => (/insurance|policy|bima/i.test(t) ? 'Insurance' : /accessor|samaan/i.test(t) ? 'Accessories' : /detail|coating|polish|wash/i.test(t) ? 'Detailing' : null);
const rx = (r, t) => r.test(t.toLowerCase());
const STRONG = /(le leta|le lunga|le lungi|lena hai|leni hai|book|order|kar do|karwa do|karwana hai|pakka|final|confirm|done|chahiye abhi|interested hoon|i want to buy|go ahead)/;
const WEAK = /^(haan|haa|ha|han|ji|ji haan|yes|yeah|ok|okay|theek|thik|theek hai|thik hai|sure|chalo|connect karo|haan ji)\b/;
const OBJ = /(mehenga|mehnga|mahenga|expensive|costly|zyada hai|jyada hai|kam karo|kam ho|kam kar|discount|budget nahi|budget kam|sasta|offer do|best price|last price)/;
const THINK = /(soch|baad me|baad mein|later|decide karke|decide karunga|ghar pe puch|wife se|family se|kal bata)/;
const GENERIC = (t) => /insurance|bima/i.test(t) && !/(creta|suv|nexon|harrier|hatchback|i20|swift|alto|wagonr|baleno|third party|tp |zero dep|zerodep|comprehensive)/i.test(t);
const clamp = (v) => Math.max(0, Math.min(99, Math.round(v)));
function readyForSales(c, d) { const R = S.routing || {}; if ((R.when || 'ready') === 'score') return c.score >= (R.minScore || 50) || ['qualified', 'negotiation', 'won'].includes(c.stage) || c.temp === 'hot';
  return !!c.psConverted || ['won'].includes(c.stage) || S.orders.some((o) => o.cid === c.id && o.status !== 'cancelled') || (d && d.intent === 'ORDER_CONFIRMED'); }
function presales(c, text, d) {
  if (['COMPLAINT', 'HUMAN_REQUIRED', 'OUT_OF_SCOPE'].includes(d.intent)) return d;
  const A = S.agent, first = (c.name || '').split(' ')[0].replace(/\(.*/, '').trim() || '', ji = first ? first + ' ji' : 'ji', l = text.toLowerCase().trim();
  const ps = c.ps || (c.ps = { step: 'new', ask: '', obj: 0, no: 0 });
  if (d.intent === 'ORDER_CONFIRMED') { c.psConverted = c.psConverted || Date.now(); d.lead_score = Math.max(d.lead_score, 95); d._stage = 'won'; d.human_required = false; return d; }
  const ctxP = (ps.pid && S.products.find((p) => p.id === ps.pid)) || null; let inText = GENERIC(text) ? null : matchProducts(text)[0] || null;
  if (inText && ctxP && ps.ask === 'qualify' && inText.cat !== ctxP.cat && !CAT(text)) inText = null;
  let prod = inText || (ps.pid && S.products.find((p) => p.id === ps.pid)) || (c.interest && matchProducts(c.interest)[0]) || null;
  if (prod) ps.pid = prod.id;
  const cat = CAT(text) || (prod && prod.cat) || null;
  let reply = '', intent = d.intent, delta = 0, stage = c.stage, ask = ''; const up = () => { if (['new', 'lost'].includes(stage)) stage = 'interested'; };
  const opts = (k) => S.products.filter((p) => p.cat === k).map((p) => `• ${p.name} — ${money(p.price)} ${p.unit}`).join('\n');
  const priceLine = (p) => `${p.name} ka price ${money(p.price)} ${p.unit} hai. ${p.desc} ${SELL[p.cat] || ''}`.trim();
  const isNo = d.intent === 'NOT_INTERESTED' || /(not interested|nahi chahiye|no thanks|zaroorat nahi|mat bhejo)/.test(l);
  const isObj = d.intent === 'NEGOTIATION' || rx(OBJ, l);
  const isThink = rx(THINK, l) || (d.intent === 'FOLLOW_UP' && !inText && ps.ask !== 'qualify' && !/expire|hai,|model|gaadi/.test(l));
  const strong = rx(STRONG, l) && !isNo; const weak = WEAK.test(l) && ps.ask === 'close';
  if (c.psConverted) { intent = d.intent; reply = (d.intent === 'PRICE_INQUIRY' && prod ? priceLine(prod) + '\n\n' : '') + `${c.assignee ? c.assignee.split(' ')[0] + ' ji' : 'Hamare sales expert'} aapse jald contact karenge 🙂 Tab tak koi bhi sawaal ho to yahin puchiye.`; delta = 1; stage = c.stage; }
  else if (isNo) { ps.no++; intent = 'NOT_INTERESTED'; delta = -35; ask = 'reason';
    reply = ps.no > 1 ? `Koi baat nahi ${ji} 🙏 Jab bhi zaroorat ho, bas "Hi" bhej dijiye — hum yahin hain.` : `Koi baat nahi ${ji} 🙏 Kya main jaan sakti hoon — price ki wajah se, ya abhi zaroorat nahi hai? Aapka feedback hamare liye important hai.`; }
  else if (strong || weak) { intent = 'ORDER_INTENT'; delta = 40; stage = 'negotiation'; ask = 'done';
    c.psConverted = Date.now(); c.pendingOrder = null; if (prod) c.interest = prod.name; if (!c.tags.includes('Pre-sales converted')) c.tags.push('Pre-sales converted'); addTL(c, `AI pre-sales: customer is ready to buy${prod ? ' — ' + prod.name : ''}`, 1);
    reply = `Badhiya ${ji}! 🎉 ${prod ? `${prod.name} (${money(prod.price)})` : 'Aapki requirement'} ke liye aapki booking request confirm ho gayi hai.\nHamare sales expert abhi aapse contact karke details aur payment finalize karenge.`; }
  else if (isObj) { ps.obj++; intent = 'NEGOTIATION'; delta = 6; stage = 'qualified'; ask = 'close'; ps.step = 'offer';
    const alt = prod && prod.cat === 'Insurance' && S.products.filter((p) => p.cat === prod.cat && /Comprehensive|Third Party/.test(p.name) && p.price < prod.price && p.id !== prod.id).sort((a, b) => b.price - a.price)[0];
    reply = ps.obj === 1 ? `Samajh sakti hoon ${ji}. ${prod ? `${prod.name} me aapko milta hai — ${prod.desc.replace(/\.$/, '')}. Long run me ye kaafi value deta hai.` : ''}${alt ? ` Budget kam ho to ${alt.name} sirf ${money(alt.price)} me bhi option hai.` : ''}\n\nBest price ke liye main aapko hamare sales expert se connect kar sakti hoon — wo aapke liye sabse accha offer check karenge. Connect karun?` : `Bilkul ${ji} — special pricing hamare sales expert hi approve kar sakte hain. Main unse aapki baat abhi karwa doon?`; }
  else if (ps.ask === 'qualify' && prod && !inText && !/(soch|decide|baad me|later)/.test(l)) { intent = 'QUESTION'; delta = 12; stage = 'qualified'; ask = 'close'; ps.step = 'qualified';
    reply = `Perfect ${ji} 👍 ${prod.name} aapke liye bilkul sahi rahega. ${SELL[prod.cat] || ''}\n\nMain aapki booking abhi confirm kar doon? Hamare sales expert baaki details aur payment me help karenge.`; }
  else if (isThink) { intent = 'FOLLOW_UP'; delta = -2; ask = 'close';
    reply = `Bilkul ${ji}, aaram se sochiye 🙂 ${prod ? prod.name + ' ke liye ' : ''}main kal aapko ek reminder bhej doon?\nAgar abhi koi sawaal hai — documents, installation ya payment — to zaroor puchiye.`;
    if (!S.followups.some((f) => f.cid === c.id && f.source === 'AI · pre-sales' && ['scheduled', 'todo'].includes(f.status))) S.followups.push(newFu({ cid: c.id, due: Date.now() + D, text: `Hi ${ji}, ${prod ? prod.name + ' ke baare me ' : ''}kya aapne decide kiya? Koi sawaal ho to batayein 🙂`, source: 'AI · pre-sales' })); }
  else if (d.intent === 'GREETING' && ps.step === 'new') { intent = 'GREETING'; delta = 2; ask = 'need'; reply = `Namaste ${ji}! 🙏 Main ${A.name}, ${A.business} se. Aapko kis cheez me madad chahiye — car insurance, accessories ya detailing?`; }
  else if (d.intent === 'PRICE_INQUIRY' || /kitna|kitne|price|rate|cost/.test(l)) { intent = 'PRICE_INQUIRY'; delta = 15; up(); ask = prod ? 'close' : 'need'; ps.step = 'priced';
    reply = prod ? `${priceLine(prod)}\n\nAapke liye booking kar doon? 😊` : cat ? `${cat} me ye options hain:\n${opts(cat)}\n\nAapko kaunsa chahiye?` : `Zaroor ${ji}! Kis cheez ka price chahiye — car insurance, dashcam, seat covers ya ceramic coating?`; }
  else if (inText || CAT(text)) { intent = 'PRODUCT_INQUIRY'; delta = 18; up(); const wasListed = ps.step === 'listed'; ps.step = 'pitched';
    if (inText && (ps.ask === 'qualify' || wasListed)) { ask = 'close'; stage = 'qualified'; reply = `${ji}, aapke liye ${inText.name} best rahega 👍 ${inText.desc} Price ${money(inText.price)} ${inText.unit}. ${SELL[inText.cat] || ''}\n\nBooking kar doon?`; }
    else if (inText) { ask = 'qualify'; reply = `Bilkul ${ji}! ${inText.name} — ${inText.desc} Price ${money(inText.price)} ${inText.unit}.\n\n${QUAL[inText.cat] || 'Kab tak chahiye aapko?'}`; }
    else { ask = 'need'; ps.step = 'listed'; reply = `Zaroor ${ji}! ${cat} me hamare paas ye hain:\n${opts(cat)}\n\nAapke liye kaunsa sahi rahega?`; } }
  else if (ps.ask === 'qualify' && prod) { intent = 'QUESTION'; delta = 12; stage = 'qualified'; ask = 'close'; ps.step = 'qualified';
    reply = `Perfect ${ji} 👍 ${prod.name} aapke liye bilkul sahi rahega. ${SELL[prod.cat] || ''}\n\nMain aapki booking abhi confirm kar doon? Hamare sales expert baaki details aur payment me help karenge.`; }
  else { const known = d.reply && !/confirmed (jaankari|information)|confirm karke/i.test(d.reply); delta = 4; intent = 'QUESTION';
    reply = (known ? d.reply : `Ye main team se confirm karke batati hoon ${ji}.`) + (prod ? `\n\nKya main ${prod.name} ke liye aapki booking kar doon?` : `\n\nAap kis cheez ke liye dekh rahe hain — insurance, accessories ya detailing?`); ask = prod ? 'close' : 'need'; }
  ps.ask = ask;
  const score = clamp((c.score || 10) + delta); const sc = intent === 'ORDER_INTENT' ? Math.max(score, 92) : score;
  const tmp = Object.assign({}, c, { score: sc, stage, msgs: c.msgs.concat([{ dir: 'in', t: Date.now() }]) });
  return Object.assign({}, d, { reply, intent, lead_score: sc, _temp: computeTemp(tmp), _stage: stage, product: prod ? prod.name : d.product, human_required: false, reason: intent === 'ORDER_INTENT' ? 'Pre-sales converted — handing to sales' : 'Pre-sales', confidence: 0.9 });
}
{ const _ar = aiRespond; aiRespond = function (c, text) { const d = _ar(c, text); try { return presales(c, text, d); } catch (e) { console.error(e); return d; } }; }
function newTestCustomer() { const tn = S.contacts.filter((c) => /^Test Customer/.test(c.name)).length + 1; let ph;
  do { ph = '+91 9' + String(Math.floor(1e3 + Math.random() * 9e3)) + ' ' + String(Math.floor(1e4 + Math.random() * 9e4)); } while (S.contacts.some((x) => x.phone === ph));
  const c = newContact({ name: 'Test Customer ' + tn, phone: ph, source: 'WhatsApp', interest: '', tags: ['Test lead'] }); c.mode = 'ai'; UI.active = c.id; UI.asCustomer = true; UI.filter = 'all'; UI.isrc = ''; save(); render(); toast('New test customer — type as the customer below'); }
Object.assign(ico, { trophy: '<path d="M8 21h8M12 17v4M7 4h10v5a5 5 0 0 1-10 0zM17 5h3v2a3 3 0 0 1-3 3M7 5H4v2a3 3 0 0 0 3 3"/>', dl: '<path d="M12 4v12M7 11l5 5 5-5M4 20h16"/>' });

/* ---- cloud (Supabase) hooks ---- */
let __saveHook = null, __logoutHook = null;
function setCloudHooks(h) { __saveHook = h.save || null; __logoutHook = h.logout || null; }
{ const _sv = save; save = function () { _sv(); if (__saveHook && S && P && P.session && P.session.cloud) { try { __saveHook(S); } catch (e) { console.error(e); } } }; }
{ const _lo = logout; logout = function () { const cl = P && P.session && P.session.cloud; _lo(); if (cl && __logoutHook) __logoutHook(); }; }
/* open a workspace that lives in Supabase. o = { wsId, business, owner, email, phone, city, industry, plan, status, expires, staff, data, sample } */
function openCloud(o) {
  if (!P) loadPlatform();
  const id = 'ws:' + o.wsId, plan = P.plans.find((p) => p.id === o.plan) || P.plans.find((p) => p.id === 'growth') || P.plans[0], now = Date.now();
  let t = tenantById(id);
  if (!t) { t = { id, pass: '', created: now, usage: { contacts: 0, ai: 0, mins: 0, pages: 0, users: 1 }, lastLogin: now, notes: '' }; P.tenants.push(t); }
  Object.assign(t, { business: o.business || 'My Business', owner: o.owner || '', email: o.email || '', phone: o.phone || '', city: o.city || '', industry: o.industry || '',
    plan: plan.id, status: o.status === 'trial' ? 'trial' : 'active', expires: o.expires || now + 365 * D, sample: !!o.sample, cloud: true,
    modules: Object.fromEntries(MODS.map(([m]) => [m, plan.modules.includes(m)])) });
  try { if (o.data) localStorage.setItem(KEY + ':' + id, JSON.stringify(o.data)); else if (o.fresh) localStorage.removeItem(KEY + ':' + id); } catch (e) {}
  P.session = { role: 'client', tid: id, cloud: true, ws: o.wsId, staff: o.staff || undefined };
  openTenant(t, false);
}
const isCloud = () => !!(P && P.session && P.session.cloud);

/* ---- clean start: a new workspace has no sample data ---- */
emptyWorkspace = function (t) {
  const biz = t.business || 'My Business', city = t.city || '', ind = t.industry || '';
  /* run the one-time upgrades on the template first, so they never add sample data later */
  try { migrateV6(); } catch (e) {} try { wfMigrate(); } catch (e) {}
  S._v6 = true; S._wf7 = true;
  ['contacts', 'orders', 'followups', 'calls', 'engage', 'posts', 'pages', 'campaigns', 'schedules', 'notifs', 'products', 'docs', 'faqs',
    'sequences', 'templates', 'automations', 'autoRuns', 'media', 'hist'].forEach((k) => { S[k] = []; });
  S.team = [{ n: t.owner || 'Owner', r: 'Owner', on: true, phone: t.phone || '', email: t.email || '', leads: false }];
  S.orderSeq = 1001; S.notifSeen = 0; S.sampleCatalogue = false;
  S.dialer = Object.assign({}, S.dialer, { running: false, queue: [], log: [] });
  S.biz = { name: biz, industry: ind, address: '', city, gstin: '', website: '', email: t.email || '', hours: ['10:00', '20:00'] };
  const an = (S.agent && S.agent.name) || 'Riya';
  Object.assign(S.agent, { business: biz, sells: ind ? `${ind} products and services` : 'Our products and services', customers: city ? 'Customers in ' + city : 'Our customers',
    behaviour: `You are ${an}, the sales assistant of ${biz}.\nUnderstand the customer's requirement, answer only from company knowledge, recommend suitable products, identify interested customers and help them place orders.\nAlways be polite and professional. Use Hinglish when the customer writes Hinglish, English when they write English.\nNever invent prices or promise discounts. If information is not in the knowledge base, say you will confirm with the team.\nBefore creating an order, repeat the products, quantity and total and ask the customer to confirm.\nHand over to a human for complaints, payment disputes or discount requests.` });
  if (S.voice) S.voice.greeting = `Namaste {{name}} ji, main ${an} bol rahi hoon ${biz} se. Ye call quality ke liye record ho rahi hai.`;
  S.settings = Object.assign({}, S.settings, { defaultSeq: '' });
  S.capture = Object.assign({}, S.capture, { live: false, seq: '' });
  if (S.accounts) for (const k in S.accounts) S.accounts[k] = ['Not connected', false];
  if (S.integ2) for (const k in S.integ2) { if (k === '_reports') S.integ2[k] = []; else S.integ2[k] = { on: false, cfg: {}, last: 0 }; }
  if (S.routing) S.routing.rr = 0;
};

/* ---- exports ---- */
export {
  __listeners, __toasts, __modal, __emit, modal, M, H, D, $, esc, uid, money, pad, hm, dayKey, sod, MON, DOW, dShort, relDay, listTime, whenLabel, toLocalInput, AVC, avColor, initials, rnd, LOGO, ico, KEY, S, CUR_KEY, MODE, UI, save, byId, tplByName, seqById, toast, STAGES, TEMPS, stageName, tempName, OSTAT, lastMsg, lastIn, orderCalc, orderTotal, addTL, TYPES, TYPEIC, computeTemp, refreshTemps, STOP, tok, retrieve, matchProducts, matchProduct, has, detectIntent, isHi, aiRespond, applyDecision, FIELDS, valueFor, tplVars, fillTpl, fillText, stepText, newFu, TRIG, triggerSeq, startSeq, setFuMode, audienceList, audLabel, allTags, runsOn, nextRun, repeatLabel, runSchedule, pushMsg, customerSays, processDue, NAV, TITLES, counts, last, VIEWS, filteredChats, dayEvents, PRESETS, contactOpts, tplOpts, readMap, chunkText, loadScript, extract, ingest, LIVE, OUTC, CONNECTED, fmtDur, VOICES, SOURCES, INTEG, fuLabel, cbOptions, pickOutcome, buildCall, inWindow, recentCall, RULES, addToDialer, fillFromRules, dialerTick, openContact, rr, newContact, CSVH, toCSV, parseCSV, _anaBase, _setBase, PLAT, SRCMAP, pick, shade, chBadge, chLabel, BLOCKS, BLOCKNAME, LISTKEYS, SCHEMA, SW, FEAT, heads, aiPageBlocks, newBlock, aiCaption, curPage, refreshCanvas, refreshInsp, LPT, captureLead, isHot, readImg, _anaB2, lpTool, lpWraps, dropIndex, clearDrop, VOICE, hasTTS, loadVoices, VPRO, pickVoice, speak, audioCtx, ringStart, ringStop, beep, stopVoice, SAMPLE, aiOn, aiErr, cleanSVG, svgURL, SIZES, STYLES, BLOCK_SPEC, normBlocks, aiWritePage, aiEditPage, localEdit, aiCaptions, PKEY, hash, PH, P, MODS, INDUSTRIES, savePlatform, loadPlatform, tenantById, curTenant, planOf, daysLeft, logAudit, genPass, emptyWorkspace, openTenant, logout, bootPlatform, sessionStorageOK, doLogin, AV, ATITLE, ANAV, mrr, MODMAP, _setB3, _dashB, INSTALL, DL, PAUSE_IC, money2, dLong, daysSince, inWords, calcInv, migrateBilling, makeInvoice, runBilling, markPaid, INV_ST, INV_CSS, invoiceFile, invWA, printInvoice, BILL_RAN, ANAV2, greet, _dashH, UIP, saveUIP, meName, nextFu, PRIO, fmtDT, WTRIG, WFIELD, WOPS, WACT, WST, AUTO_MUTE, wfCtxVal, wfCond, runWorkflow, fireWF, _nc0, _cs0, rangeDays, dashData, EMOJIS, CHN, CHST, tChan, syncAccounts, waPhone, _avc, _avb, SETS, navList, doSend, testSend, seed, ownerName, seedCalls, seedMarketing, seedPlatform, migrateV6, migrateChannels, socialTick, socialBurst, render, refreshChat, setupPWA, saveFile, deleteContactNow, deleteContact, setMode, setUI, CALLING_ON, startBgCall, liveCall, IG, IGK, igState, srcCount, hookUrl, igSave, igOff, doSync, igSyncAll, TPL_COLS, EX_PHONE, csvQ, tplCSV, XLSXlib, loadXLSX, readRows, runImport, reportCSV, DEF_MSG, SALES_ROLES, DEMO_CT, rState, sellers, fillRouting, created, pct, minScore, isInt, okO, isConv, SIM, assignSP, IGN, rtSave, SRCM, agoS, sources, INTENT, quickReplyList, CH, STAFF_DEF, ensureStaff, salesMe, SALES_NAV, scoped, withScope, SCOPE_FULL, staffLoginFor, staffSave, journey, leadStatus, flowTestStart, orderOrigin, WF_BUSY, wfWatch, wfMigrate, SET_KEEP, SELL, QUAL, CAT, rx, STRONG, WEAK, OBJ, THINK, GENERIC, clamp, readyForSales, presales, newTestCustomer, __saveHook, __logoutHook, setCloudHooks, openCloud, isCloud
};
