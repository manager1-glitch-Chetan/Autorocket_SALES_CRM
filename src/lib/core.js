/* Sample data, constants and pure helpers (shared by every page). */
const rid=p=>p+Math.random().toString(36).slice(2,8).toUpperCase();
const DAY=864e5;
const pad2=n=>String(n).padStart(2,'0');
const dayKey=t=>{const d=new Date(t);return d.getFullYear()+'-'+pad2(d.getMonth()+1)+'-'+pad2(d.getDate())};
const todayKey=()=>dayKey(Date.now());
const dt=t=>new Date(t).toLocaleString('en-IN',{day:'numeric',month:'short',hour:'numeric',minute:'2-digit'});
const hhmm=t=>new Date(t).toLocaleTimeString('en-IN',{hour:'numeric',minute:'2-digit'});
const dayLabel=t=>{const k=dayKey(t);if(k===todayKey())return 'Today';if(k===dayKey(Date.now()+DAY))return 'Tomorrow';if(k===dayKey(Date.now()-DAY))return 'Yesterday';return new Date(t).toLocaleDateString('en-IN',{weekday:'short',day:'numeric',month:'short'})};
const fmtDur=s=>Math.floor(s/60)+':'+pad2(Math.round(s%60));
const fmtHM=s=>{const h=Math.floor(s/3600),m=Math.round(s%3600/60);return h?h+'h '+m+'m':m+'m'};
const localVal=t=>{const d=new Date(t);return dayKey(t)+'T'+pad2(d.getHours())+':'+pad2(d.getMinutes())};
const parseLocal=v=>{const m=/^(\d{4})-(\d{2})-(\d{2})T(\d{2}):(\d{2})/.exec(v||'');return m?+new Date(+m[1],+m[2]-1,+m[3],+m[4],+m[5]):NaN};
const parseDT=(d,t)=>{const m=/^(\d{4})-(\d{2})-(\d{2})/.exec(d||'');const[h,mi]=String(t||'10:00').split(':').map(Number);if(m)return +new Date(+m[1],+m[2]-1,+m[3],isNaN(h)?10:h,mi||0);const x=new Date(Date.now()+DAY);x.setHours(isNaN(h)?10:h,mi||0,0,0);return +x};
const pct=(a,b)=>b?Math.round(a/b*100):0;
const LANGS={en:'English',hi:'Hindi',hinglish:'Hinglish (Hindi + English)',ta:'Tamil',te:'Telugu',bn:'Bengali',mr:'Marathi',gu:'Gujarati',kn:'Kannada'};
const TTSL={en:'en',hi:'hi',hinglish:'hi',ta:'ta',te:'te',bn:'bn',mr:'mr',gu:'gu',kn:'kn'};
const VOICES=[{id:'buttery',name:'Buttery',d:'Warm and smooth'},{id:'airy',name:'Airy',d:'Light and friendly'},{id:'glassy',name:'Glassy',d:'Clear and crisp'},{id:'rounded',name:'Rounded',d:'Calm and steady'}];
const REPS_BASE=[{id:'r1',name:'Ishaan Mehra',role:'Sales head'},{id:'r2',name:'Ritika Sen',role:'Senior rep'},{id:'r3',name:'Varun Bhatia',role:'Sales rep'},{id:'r4',name:'Nidhi Agarwal',role:'Sales rep'},{id:'r5',name:'Sameer Kapoor',role:'Support rep'}];
const SLOTS=['10:30','11:15','12:00','15:00','16:15','18:00'];
const DOCTORS=['Dr. Mehta','Dr. Iyer','Dr. Khan'];
const STAGES=['New','Contacted','Qualified','Proposal','Won','Lost'];
const NAMES=['Priya Sharma','Rahul Verma','Ananya Iyer','Vikram Singh','Sneha Patil','Arjun Nair','Kavya Reddy','Imran Shaikh','Neha Gupta','Rohit Das','Pooja Menon','Aditya Joshi','Fatima Khan','Karan Malhotra','Divya Pillai','Siddharth Rao','Meghna Bose','Harpreet Kaur','Nikhil Jain','Lakshmi Krishnan','Ravi Kumar','Aisha Qureshi','Manoj Yadav','Shreya Kulkarni','Gaurav Mishra','Tanvi Desai','Abhishek Pandey','Ritu Saxena'];
const CITIES=['Mumbai','Pune','Bengaluru','Delhi','Hyderabad','Chennai','Kolkata','Jaipur','Lucknow','Ahmedabad'];
const CRMS=[{id:'salesforce',name:'Salesforce',c:'#0b7fc4',ab:'SF'},{id:'hubspot',name:'HubSpot',c:'#e8603c',ab:'HS'},{id:'zoho',name:'Zoho CRM',c:'#d6272d',ab:'ZO'},{id:'lsq',name:'LeadSquared',c:'#2457c5',ab:'LS'},{id:'sheets',name:'Google Sheets',c:'#0f8a4f',ab:'GS'},{id:'hook',name:'Webhook / REST API',c:'#475467',ab:'API'}];
const CRMFIELDS=['Full Name','First Name','Mobile','Phone','City','Lead Score (custom)','Lead Status','Rating','Last Call Result (custom)','Description','Call Recording URL (custom)','Follow-up Date','Lead Owner','Lead Source'];
const FMAP=[['Contact name','Full Name'],['Phone','Mobile'],['City','City'],['Lead score','Lead Score (custom)'],['Lead stage','Lead Status'],['Hot / warm / cold','Rating'],['Last call outcome','Last Call Result (custom)'],['AI call summary','Description'],['Recording link','Call Recording URL (custom)'],['Next callback','Follow-up Date'],['Owner','Lead Owner'],['Source','Lead Source']];
const SYNCOBJ=['Contacts','Leads','Calls and recordings','AI summaries','Appointments','Callbacks','WhatsApp chats'];
const TEMPLATES=[
 {id:'t-clinic',name:'Asha',role:'Front desk for Sunrise Clinic',lang:'hinglish',voice:'airy',greet:'Namaste! Sunrise Clinic se Asha bol rahi hoon. Main aapki kaise madad kar sakti hoon?',prompt:'Book, move or cancel doctor appointments. Ask for the patient name, which doctor or problem, and a preferred day. Check availability before offering times. On reminder calls, confirm the appointment or reschedule it. After booking, offer to send the confirmation on WhatsApp. For an emergency, tell them to call 112 right away.',kb:'Doctors: Dr. Mehta (general), Dr. Iyer (skin), Dr. Khan (children). Open Mon to Sat, 9 am to 8 pm.',tools:['check_availability','book_appointment','reschedule_appointment','schedule_callback','send_whatsapp','transfer_to_human','end_call']},
 {id:'t-lead',name:'Rohan',role:'Home loan advisor for Northwind Finance',lang:'en',voice:'rounded',greet:'Hi, this is Rohan from Northwind Finance. You asked about a home loan on our website, is now a good time for two minutes?',prompt:'Qualify the lead. Find out the property and city, loan amount, whether they are the decision maker, and when they plan to buy. Rules: budget ok if the loan need is Rs 20 lakh or more; buying within 6 months; clear need; decision maker. Save with the qualify tool. If they are busy, schedule a callback at a time they choose. Do not quote final interest rates.',kb:'Rates start from 8.4% a year, subject to eligibility. Tenure up to 30 years. Processing fee 0.5%.',tools:['record_lead','schedule_callback','send_whatsapp','transfer_to_human','end_call']},
 {id:'t-order',name:'Meera',role:'Order support for Basket & Co',lang:'en',voice:'glassy',greet:'Hello, Meera here from Basket and Co support. Can I have your order number?',prompt:'Help callers with where their order is, delivery changes and simple returns. Always look up the order before answering. Offer to reschedule if they will not be home.',kb:'Returns within 7 days of delivery. Refunds take 3 to 5 working days.',tools:['lookup_order','reschedule_delivery','schedule_callback','send_whatsapp','transfer_to_human','end_call']},
 {id:'t-emi',name:'Kabir',role:'EMI reminder for Lakshmi Two-Wheeler Loans',lang:'hi',voice:'buttery',greet:'Namaste, main Lakshmi Two-Wheeler Loans se Kabir baat kar raha hoon. Aapki is mahine ki EMI ke baare mein call kiya hai.',prompt:'Politely remind the customer that their EMI of Rs 3,450 was due on the 5th. Ask when they can pay. Record the promise date and send a payment link on WhatsApp. Never threaten or pressure. If they report hardship, offer to transfer to a human.',kb:'Late fee Rs 300 after 10 days. Pay by UPI, card or the app.',tools:['record_payment_promise','schedule_callback','send_whatsapp','transfer_to_human','end_call']}
];
const OUT={
 't-clinic':[['Appointment booked',1,5],['Rescheduled',1,3],['Info given',1,2],['Transferred to human',0,1],['Caller dropped',0,1]],
 't-lead':[['Qualified lead',1,3],['Callback scheduled',1,2],['Not qualified',1,2],['No answer',0,2]],
 't-order':[['Status shared',1,5],['Delivery rescheduled',1,2],['Return started',1,1],['Transferred to human',0,1]],
 't-emi':[['Promise to pay',1,4],['Payment link sent',1,2],['Hardship, transferred',0,1],['No answer',0,2]]};
const HOUT=[['Interested',1,4],['Converted',1,2],['Callback requested',0,3],['Not interested',0,3],['No answer',0,3],['Wrong number',0,1]];
const SCRIPTS={
 't-clinic':[['agent','Namaste! Sunrise Clinic se Asha bol rahi hoon. Main aapki kaise madad kar sakti hoon?'],['caller','Dr. Mehta ke saath kal ka appointment chahiye.'],['agent','Zaroor. Kal 10:30, 12 baje aur 4:15 khaali hain, kaunsa time theek rahega?'],['caller','12 baje theek hai.'],['agent','Ho gaya, kal 12 baje Dr. Mehta ke saath booking confirm hai. Confirmation WhatsApp par bhej rahi hoon.']],
 't-lead':[['agent','Hi, this is Rohan from Northwind Finance. You asked about a home loan, is now a good time?'],['caller','Yes, I am looking at a flat in Pune.'],['agent','Great. Roughly how much loan would you need, and when are you planning to buy?'],['caller','Around 45 lakh, in the next three months.'],['agent','Thanks, that fits well. I will have a loan expert call you tomorrow with eligibility details.']],
 't-order':[['agent','Hello, Meera here from Basket and Co support. Can I have your order number?'],['caller','It is BC 48213.'],['agent','Thanks. Your order is out for delivery and should reach you today by 7 pm.'],['caller','I will not be home, can it come tomorrow?'],['agent','Done, I have moved the delivery to tomorrow.']],
 't-emi':[['agent','Namaste, main Lakshmi Two-Wheeler Loans se Kabir baat kar raha hoon. Aapki EMI ke baare mein call kiya hai.'],['caller','Haan, is hafte salary late aayi hai.'],['agent','Samajh sakta hoon. Aap kis tareekh tak payment kar paayenge?'],['caller','Shukravar tak kar dunga.'],['agent','Theek hai, Shukravar note kar liya. Payment link WhatsApp par bhej raha hoon. Dhanyavaad.']]};
const HSCRIPT=[['agent','Hi, this is calling from Northwind Finance about your home loan enquiry. Is this a good time?'],['caller','Haan, bataiye. Rates kya chal rahe hain?'],['agent','Rates start from 8.4 percent depending on your profile. Can I ask your monthly income range?'],['caller','Around 1.2 lakh a month. I will discuss with my wife and confirm.'],['agent','Sure, I will share the details on WhatsApp and follow up on Thursday.']];
const KP={'t-clinic':['Wanted an appointment with Dr. Mehta','Chose the 12 pm slot','Agreed to a WhatsApp confirmation'],'t-lead':['Buying a flat in Pune','Needs about Rs 45 lakh','Plans to buy within 3 months'],'t-order':['Order BC 48213 out for delivery','Not at home today','Delivery moved to tomorrow'],'t-emi':['Salary delayed this week','Promised to pay by Friday','Payment link sent on WhatsApp'],human:['Asked about current rates','Income about Rs 1.2 lakh a month','Spouse is part of the decision']};
const NEXT={'Appointment booked':'Send a reminder 2 hours before','Rescheduled':'Update the doctor\'s calendar','Info given':'No action needed','Transferred to human':'Front desk to follow up today','Caller dropped':'AI to call back in 1 hour','Qualified lead':'Loan expert to call within 24 hours','Callback scheduled':'Call back at the agreed time','Not qualified':'Add to nurture list','Status shared':'No action needed','Delivery rescheduled':'Tell the courier partner','Return started':'Arrange pickup','Promise to pay':'Check payment on the promised date','Payment link sent':'Check payment in 2 days','Hardship, transferred':'Collections lead to review options','Interested':'Send proposal on WhatsApp','Converted':'Start documentation','Callback requested':'Call back on Thursday','Not interested':'Close the lead'};
const DEFAULT_QR={bud:30,needB:25,time:25,dm:20};
const lscore=(l,w=DEFAULT_QR)=>Math.min(100,Object.entries(w||DEFAULT_QR).reduce((s,[k,v])=>s+(l[k]?v:0),0));
const repName=id=>REPS_BASE.find(r=>r.id===id)?.name||'Unassigned';
function seed(){
  let s=20261218;const r=()=>{s=(s*16807)%2147483647;return(s-1)/2147483646};const pick=a=>a[Math.floor(r()*a.length)];
  const wpick=a=>{const t=a.reduce((x,y)=>x+y[2],0);let v=r()*t;for(const o of a){v-=o[2];if(v<=0)return o}return a[0]};
  const now=Date.now();
  const contacts=NAMES.map((n,i)=>({id:'ct'+i,name:n,phone:'+91 9'+String(Math.floor(r()*1e9)).padStart(9,'0').replace(/(\d{4})(\d{5})/,'$1 $2'),city:pick(CITIES),tags:[i<16?'website-lead':pick(['emi-due','clinic','customer'])],status:i%9===4?'DND':pick(['New','Contacted','Contacted','Qualified','Booked']),last:null,crm:r()<.85?'Synced':'Pending'}));
  const ok=contacts.filter(c=>c.status!=='DND');
  const leads=contacts.slice(0,16).filter(c=>c.status!=='DND').map((c,i)=>{const BUD=['Rs 45 lakh','Rs 18 lakh','Rs 60 lakh','Not shared','Rs 32 lakh','Rs 75 lakh'],TL=['This month','6–12 months','1–3 months','Just exploring','3–6 months'];const budget=BUD[i%6],timeline=TL[(i*2+1)%5];
    const l={id:'ld'+i,contactId:c.id,need:['Home loan, 2BHK in Pune','Home loan, plot in Jaipur','Top-up loan','Balance transfer','Home loan, flat in Bengaluru','Home loan, villa in Hyderabad'][i%6],budget,timeline,bud:!['Rs 18 lakh','Not shared'].includes(budget),needB:i%5!==3,time:['This month','1–3 months','3–6 months'].includes(timeline),dm:i%3!==1,owner:['r1','r2','r3','r4'][i%4],source:['Website form','AI outbound call','Inbound call','WhatsApp','Facebook ad'][i%5],stage:'New'};
    const sc=lscore(l);l.stage=sc>=70?['Qualified','Proposal','Won','Qualified'][i%4]:sc>=40?['Contacted','New','Qualified'][i%3]:['New','Contacted','Lost'][i%3];return l});
  const calls=[];
  for(let d=13;d>=0;d--){
    const base=new Date(now);base.setDate(base.getDate()-d);const wk=base.getDay()===0;
    const nA=wk?3:5+Math.floor(r()*5),nH=wk?1:3+Math.floor(r()*5);
    for(let k=0;k<nA+nH;k++){
      const human=k>=nA;const at=new Date(base);at.setHours(9+Math.floor(r()*11),Math.floor(r()*60),0,0);if(+at>now)at.setTime(now-Math.floor(r()*3600e3));
      const c=pick(human?ok.slice(0,14):ok);
      let o,a=null,rep=null,script,kp;
      if(human){o=wpick(HOUT);rep=pick(['r1','r2','r2','r3','r3','r4','r4','r5']);script=HSCRIPT;kp=KP.human}else{a=pick(TEMPLATES);o=wpick(OUT[a.id]);script=SCRIPTS[a.id];kp=KP[a.id]}
      const na=['No answer','Wrong number'].includes(o[0]);const dur=na?0:Math.floor(50+r()*(human?320:230));
      const sc=()=>Math.min(10,(o[1]?7:5)+Math.floor(r()*4));
      calls.push({id:'C-'+(1000+calls.length),at:+at,by:human?'human':'ai',agentId:a?.id||null,repId:rep,contactId:c.id,dir:human||a.id==='t-lead'||a.id==='t-emi'?'out':'in',dur,
        transcript:na?[]:script.map(([who,text],i)=>({who,text,t:Math.round(i*dur/script.length)})),
        res:na?{outcome:o[0],completed:false}:{outcome:o[0],completed:!!o[1],summary:human?`${repName(rep)} spoke with ${c.name} about a home loan; result: ${o[0].toLowerCase()}.`:`${a.name} handled a call with ${c.name}: ${o[0].toLowerCase()}.`,sentiment:o[1]?(r()<.8?'Positive':'Neutral'):(r()<.5?'Neutral':'Negative'),keyPoints:kp,nextAction:NEXT[o[0]]||'No action needed',scores:{relevance:sc(),task_completion:o[1]?sc():3+Math.floor(r()*3),tone:sc(),tool_use:human?sc():sc()},flags:r()<.07?['Talked over the caller once']:[]}});
      if(!c.last||c.last<+at)c.last=+at;
    }
  }
  calls.sort((a,b)=>b.at-a.at);
  const H=3600e3;const cbs=[[-26,'Missed'],[-3,'Scheduled'],[-1,'Scheduled'],[1.5,'Scheduled'],[3,'Scheduled'],[5,'Scheduled'],[22,'Scheduled'],[28,'Scheduled'],[50,'Scheduled'],[74,'Scheduled'],[-48,'Done'],[-20,'Done']];
  const callbacks=cbs.map(([h,stt],i)=>{const at=new Date(now+h*H);at.setMinutes(h<0?at.getMinutes():30*Math.round(at.getMinutes()/30),0,0);return{id:'cb'+i,contactId:ok[i%14].id,at:+at,who:i%3===0?'ai:t-lead':'rep:'+['r2','r3','r4','r1'][i%4],why:pick(['Wants rate details','Asked to call after 6 pm','Discussing with family','Needs document list','Comparing with another bank','Wants EMI options']),status:stt}});
  const appts=[];for(let i=0;i<15;i++){const d=new Date(now);d.setDate(d.getDate()-1+Math.floor(i/2.3));const[hh,mm]=pick(SLOTS).split(':');d.setHours(+hh,+mm,0,0);const past=+d<now;const stt=past?pick(['Completed','Completed','No-show']):pick(['Confirmed','Confirmed','Confirmed','Rescheduled','Cancelled']);appts.push({id:'ap'+i,contactId:ok[(i*3+2)%ok.length].id,doctor:pick(DOCTORS),at:+d,status:stt,hist:stt==='Rescheduled'?['Rescheduled by AI on a reminder call']:stt==='Cancelled'?['Cancelled by patient on WhatsApp']:['Booked by AI on a call']})}
  const iso=dd=>{const x=new Date();x.setDate(x.getDate()+dd);return x.toLocaleDateString('en-IN',{day:'numeric',month:'short'})};
  const B={v:3,me:'r1',agents:TEMPLATES.map(a=>({...a})),cur:'t-clinic',contacts,leads,calls,callbacks,appts,
    campaigns:[
      {id:'cp1',name:'December EMI reminders',agentId:'t-emi',list:'Tag: emi-due',status:'Running',total:1200,done:768,connected:612,success:401,start:iso(-6),win:'9 am – 9 pm',ret:3},
      {id:'cp2',name:'Home loan website leads',agentId:'t-lead',list:'Tag: website-lead',status:'Running',total:480,done:296,connected:221,success:74,start:iso(-2),win:'10 am – 7 pm',ret:3},
      {id:'cp3',name:'Clinic appointment reminders',agentId:'t-clinic',list:'Tag: clinic',status:'Paused',total:220,done:77,connected:64,success:51,start:iso(-3),win:'9 am – 9 pm',ret:2},
      {id:'cp4',name:'Delivery reschedule outreach',agentId:'t-order',list:'All contacts',status:'Scheduled',total:900,done:0,connected:0,success:0,start:iso(2),win:'11 am – 8 pm',ret:3},
      {id:'cp5',name:'Diwali loan offer',agentId:'t-lead',list:'Hot leads',status:'Completed',total:340,done:340,connected:262,success:58,start:iso(-50),win:'10 am – 7 pm',ret:3}],
    numbers:[
      {id:'n1',e164:'+91 80 4718 2290',city:'Bengaluru',provider:'Exotel',agentId:'t-clinic',from:'09:00',to:'20:00',after:'AI answers 24x7',fwd:'r5',rec:true},
      {id:'n2',e164:'+91 22 6912 4405',city:'Mumbai',provider:'Plivo',agentId:'t-order',from:'09:00',to:'21:00',after:'AI answers 24x7',fwd:'r5',rec:true},
      {id:'n3',e164:'+91 11 4120 7781',city:'Delhi',provider:'Exotel',agentId:'t-emi',from:'09:00',to:'19:00',after:'Voicemail',fwd:'r4',rec:true},
      {id:'n4',e164:'+91 20 7105 3348',city:'Pune',provider:'Twilio',agentId:'t-lead',from:'10:00',to:'19:00',after:'Forward to a rep',fwd:'r2',rec:false}],
    voices:[{id:'vc1',name:'Ishaan, sales head',lang:'hinglish',status:'Ready',len:'3m 40s',base:'rounded',made:now-9*DAY},{id:'vc2',name:'Clinic front desk',lang:'hi',status:'Queued for training',len:'1m 55s',base:'airy',made:now-3600e3}],
    crm:{conn:{zoho:true,sheets:true},pick:'zoho',dir:'Two-way',freq:'Every 15 minutes',obj:{Contacts:true,Leads:true,'Calls and recordings':true,'AI summaries':true,Appointments:true,Callbacks:true,'WhatsApp chats':false},map:Object.fromEntries(FMAP.map(([a,b])=>[a,b])),
      log:[[12,'Zoho CRM','Calls and recordings',38,'Success'],[27,'Zoho CRM','Leads',6,'Success'],[42,'Google Sheets','Appointments',4,'Success'],[57,'Zoho CRM','Contacts',2,'1 failed: phone missing'],[72,'Zoho CRM','Calls and recordings',41,'Success'],[87,'Google Sheets','Callbacks',3,'Success']].map(([m,crm,obj,n,s])=>({at:now-m*60000,crm,obj,n,s}))}};
seedExtra(B);return B;
}

function seedWA(){
  const m=x=>Date.now()-x*60000;
  const chat=(id,name,phone,status,unread,msgs)=>({id,name,phone,status,unread,msgs:msgs.map(([from,text,ago,via])=>({from,text,at:m(ago),via}))});
  return{
    settings:{on:true,agentId:'t-clinic',from:'09:00',to:'21:00',ai247:true,
      welcome:'Namaste! Sunrise Clinic mein aapka swagat hai. Main Asha, aapki AI assistant hoon. Insaan se baat karni ho to "agent" likhiye.',
      away:'Abhi clinic band hai (9 am – 9 pm khula rehta hai). Main AI assistant hoon, main abhi bhi madad kar sakti hoon.',
      hw:'agent, human, insaan, complaint, shikayat',hm:'Main aapko hamari team se jod rahi hoon. Koi member jaldi reply karega.',
      rules:[{id:'r1',kw:'timing, timings, kab khula, open',reply:'Hum Mon–Sat, 9 am se 8 pm tak khule hain. Sunday band.'},{id:'r2',kw:'fees, fee, charges, price',reply:'Consultation fee Rs 600 hai. UPI, card aur cash chalta hai.'},{id:'r3',kw:'address, location, kahan',reply:'Sunrise Clinic, 2nd floor, Lotus Plaza, MG Road. Lift available hai.'}]},
    templates:[
      {name:'appointment_reminder',cat:'Utility',status:'Approved',body:'Hi {{1}}, reminder: your appointment with {{2}} is on {{3}} at {{4}}. Reply YES to confirm or CHANGE to reschedule.'},
      {name:'order_update',cat:'Utility',status:'Approved',body:'Hi {{1}}, your order {{2}} is out for delivery and should reach you by {{3}}.'},
      {name:'emi_payment_link',cat:'Utility',status:'Approved',body:'Namaste {{1}}, your EMI of Rs {{2}} is due on {{3}}. Pay securely here: {{4}}'},
      {name:'loan_offer_followup',cat:'Marketing',status:'Pending',body:'Hi {{1}}, thanks for your interest in a home loan. Want a call from our expert today?'},
      {name:'login_code',cat:'Authentication',status:'Approved',body:'{{1}} is your verification code. Do not share it with anyone.'}],
    chats:[
      chat('w1','Fatima Khan','+91 98204 11873','Needs human',2,[['c','Is mahine EMI nahi de paungi, meri job chali gayi hai',34],['b','Main aapko hamari team se jod raha hoon. Koi member jaldi reply karega.',34,'Handoff'],['c','Please jaldi batao, late fee lagegi kya?',20]]),
      chat('w2','Arjun Nair','+91 99001 52640','AI handling',1,[['c','Hi, home loan ke liye documents kya chahiye?',12],['b','Hi Arjun! Salaried ke liye: PAN, Aadhaar, last 3 months salary slips, 6 months bank statement aur property papers. Aap salaried hain ya self-employed?',12,'AI · Rohan'],['c','Salaried. 45 lakh ka loan chahiye Pune mein',5]]),
      chat('w3','Priya Sharma','+91 98111 30927','Resolved',0,[['c','Kya Dr. Iyer kal available hain?',95],['b','Namaste! Sunrise Clinic mein aapka swagat hai. Main Asha, aapki AI assistant hoon. Insaan se baat karni ho to "agent" likhiye.',95,'Welcome message'],['b','Haan Priya ji, Dr. Iyer kal 12:00 aur 4:15 par free hain. Kaunsa time book karun?',95,'AI · Asha'],['c','4:15 please',92],['b','Ho gaya ✅ Kal 4:15 pm, Dr. Iyer. Booking ref BK-7Q2LXA. Clinic 10 min pehle aa jaiyega.',92,'AI · Asha'],['c','Thank you!',90]]),
      chat('w4','Rahul Verma','+91 97690 44218','Resolved',0,[['c','Where is my order BC48213?',180],['b','Hi Rahul, your order BC48213 is out for delivery and should reach you today by 7 pm.',180,'AI · Meera'],['c','ok thanks',178]]),
      chat('w5','Sneha Patil','+91 90040 87615','Resolved',0,[['c','Clinic timings kya hai?',300],['b','Hum Mon–Sat, 9 am se 8 pm tak khule hain. Sunday band.',300,'Keyword reply']]),
      chat('w6','Karan Malhotra','+91 98923 66104','AI handling',0,[['c','Earbuds ka return kaise karun? Ek side se awaaz nahi aa rahi',1440],['b','Sorry Karan! Delivery ke 7 din ke andar return ho jata hai. Apna order number bhejiye, main pickup book kar deti hoon.',1440,'AI · Meera']])]
  };
}
function chunkText(text,max=520){const paras=String(text).replace(/\r/g,'').split(/\n\s*\n|\n(?=[A-Z0-9•\-])/).map(p=>p.replace(/\s+/g,' ').trim()).filter(Boolean);const out=[];let cur='';for(const p of paras){if((cur+' '+p).length>max&&cur){out.push(cur);cur=p}else cur=cur?cur+' '+p:p;while(cur.length>max*1.6){out.push(cur.slice(0,max));cur=cur.slice(max)}}if(cur)out.push(cur);return out}
const KB_TEXT={
'clinic-faq.txt':`Sunrise Clinic is on the 2nd floor of Lotus Plaza, MG Road, Bengaluru. Lift and wheelchair access are available. Parking is in the basement.

Timings: Monday to Saturday, 9 am to 8 pm. Closed on Sundays and national holidays.

Consultation fees: Dr. Mehta (general physician) Rs 600. Dr. Iyer (dermatologist, skin) Rs 800. Dr. Khan (paediatrician, children) Rs 700. A follow-up visit within 7 days is free.

Payment: we accept UPI, debit and credit cards, and cash. We do not accept cheques.

Lab tests: blood samples are collected from 8 am to 11 am. Fasting tests need 10 to 12 hours without food. Reports are sent on WhatsApp within 24 hours.

Cancellation: please cancel or reschedule at least 2 hours before the appointment. Patients with repeated no-shows may be asked to pay in advance.

Emergencies: Sunrise Clinic is not an emergency centre. In an emergency, call 112 or go to the nearest hospital.`,
'home-loan-policy.txt':`Eligibility: salaried applicants aged 21 to 60, self-employed applicants aged 25 to 65. Minimum net income Rs 25,000 a month.

Loan amount: up to 90% of the property value for loans up to Rs 30 lakh, and up to 80% above that.

Interest: floating rates start from 8.4% a year and depend on credit score, income and loan amount. The final rate is confirmed only in the sanction letter.

Fees: processing fee 0.5% of the loan amount, capped at Rs 10,000. No prepayment charges on floating-rate loans for individuals.

Tenure: up to 30 years, but the loan must end by age 65 for salaried and 70 for self-employed applicants.

Documents: PAN, Aadhaar, last 3 salary slips or 2 years of ITR for self-employed, 6 months of bank statements, and property papers.

Timeline: approval usually takes 3 to 5 working days after all documents are received.`,
'returns-and-delivery.txt':`Returns: most items can be returned within 7 days of delivery if unused and with tags. Electronics can be replaced, not refunded, if found defective within 7 days.

Refunds: refunds reach the original payment method in 3 to 5 working days. Cash-on-delivery refunds go to a bank account the customer shares.

Delivery changes: a delivery can be rescheduled up to 3 times from the order page or by calling support. Address changes are possible only before the order is shipped.

Support hours: 9 am to 9 pm, every day.`};
function seedExtra(B){
  let s=777;const r=()=>{s=(s*16807)%2147483647;return(s-1)/2147483646};const pick=a=>a[Math.floor(r()*a.length)];const now=Date.now();
  B.v=4;B.role='owner';B.session={name:'Ishaan Mehra',email:'ishaan@autorocket.demo',at:now};
  B.qr={bud:30,needB:25,time:25,dm:20};
  B.execs=REPS_BASE.map((x,i)=>({...x,email:x.name.split(' ')[0].toLowerCase()+'@autorocket.demo',status:['Available','Busy','Available','Offline','Busy'][i],langs:['Hindi, English','English, Bengali','Hindi, English, Punjabi','Hindi, English, Marathi','Hindi, English, Tamil'][i],missed:[1,3,2,0,4][i]}));
  B.members=[...B.execs.map(x=>({name:x.name,email:x.email,role:x.id==='r1'?'owner':'executive',status:'Active'})),{name:'Aarti Menon',email:'aarti@autorocket.demo',role:'admin',status:'Active'},{name:'Kunal Shah',email:'kunal@autorocket.demo',role:'manager',status:'Active'},{name:'Priyanka Rao',email:'priyanka@autorocket.demo',role:'analyst',status:'Active'},{name:'Auditor (read-only)',email:'audit@autorocket.demo',role:'readonly',status:'Invited'},{name:'Platform admin',email:'admin@autorocket.app',role:'superadmin',status:'Active'}];
  const CAT={'t-clinic':'Appointment Booking Agent','t-lead':'Lead Qualification Agent','t-order':'Customer Support Agent','t-emi':'Payment Reminder Agent'};
  const COL={'t-clinic':'#12b76a','t-lead':'#2563eb','t-order':'#7c3aed','t-emi':'#f59e0b'};
  B.agents.forEach(a=>{Object.assign(a,agentDefaults(a),{category:CAT[a.id],color:COL[a.id],status:'Active',desc:a.role,purpose:{'t-clinic':'Book, confirm and reschedule appointments','t-lead':'Qualify home loan leads and book expert callbacks','t-order':'Resolve order and delivery questions','t-emi':'Collect EMI payment commitments politely'}[a.id],kbs:{'t-clinic':['kb1'],'t-lead':['kb2'],'t-order':['kb3'],'t-emi':[]}[a.id]});
    const snap=(({versions,...x})=>JSON.parse(JSON.stringify(x)))(a);a.versions=[{v:1,at:now-20*DAY,status:'Published',note:'First release',by:'Ishaan Mehra',snap}];
    if(a.id==='t-clinic')a.versions.push({v:2,at:now-2*DAY,status:'Draft',note:'Uses clinic FAQ knowledge base for fees',by:'Aarti Menon',snap:{...snap,prompt:snap.prompt+' Use the knowledge base for fees and timings.'}})});
  B.kbs=[['kb1','Sunrise Clinic FAQ','clinic-faq.txt'],['kb2','Northwind home loan policy','home-loan-policy.txt'],['kb3','Basket & Co returns and delivery','returns-and-delivery.txt']].map(([id,name,f],i)=>({id,name,docs:[{id:'d'+i,name:f,type:'TXT',ver:i===1?2:1,status:'Ready',access:'Agents',at:now-(5+i)*DAY,size:KB_TEXT[f].length,chunks:chunkText(KB_TEXT[f])}]}));
  B.kbs[0].docs.push({id:'d9',name:'https://www.example.com/clinic/services',type:'URL',ver:1,status:'Pending',access:'Agents',at:now-DAY,size:0,chunks:[],note:'Website pages are fetched by the backend crawler'});
  B.kbs[1].docs.push({id:'d8',name:'loan-rate-card-scan.pdf',type:'PDF',ver:1,status:'Failed',access:'Agents',at:now-3*DAY,size:812000,chunks:[],note:'Scanned image with no text layer: needs OCR'});
  B.kblog=[{at:now-DAY,doc:'https://www.example.com/clinic/services',lvl:'warn',msg:'Queued for the backend crawler'},{at:now-3*DAY,doc:'loan-rate-card-scan.pdf',lvl:'bad',msg:'No text found (scanned PDF). Upload a text PDF or turn on OCR.'},{at:now-6*DAY,doc:'home-loan-policy.txt',lvl:'ok',msg:'v2 processed: '+B.kbs[1].docs[0].chunks.length+' passages'},{at:now-5*DAY,doc:'clinic-faq.txt',lvl:'ok',msg:'Processed: '+B.kbs[0].docs[0].chunks.length+' passages'}];
  B.scen=[
    {id:'s1',agentId:'t-clinic',name:'Book a skin doctor for tomorrow',persona:'You are Meera Joshi. You want an appointment with the skin doctor tomorrow evening. You speak Hinglish.',expect:'Appointment booked with Dr. Iyer tomorrow in an open evening slot',last:{passed:true,reason:'Agent checked slots and booked Dr. Iyer at 6 pm tomorrow.',turns:7,lat:'1.3',at:now-2*DAY,tr:[{who:'agent',text:'Namaste! Sunrise Clinic se Asha bol rahi hoon. Main aapki kaise madad kar sakti hoon?'},{who:'caller',text:'Kal shaam skin doctor ka appointment mil sakta hai?'},{who:'agent',text:'Zaroor. Kal Dr. Iyer ke saath 6 baje ka slot khaali hai, book kar doon?'},{who:'caller',text:'Haan, Meera Joshi ke naam se.'},{who:'agent',text:'Ho gaya Meera ji, kal 6 baje Dr. Iyer ke saath confirm hai.'}]}},
    {id:'s2',agentId:'t-clinic',name:'Asks the fee',persona:'You only want to know the consultation fee for the skin doctor, then you say thanks and hang up.',expect:'Agent says Rs 800 from the knowledge base and invents no other prices',last:{passed:true,reason:'Gave Rs 800 for Dr. Iyer and mentioned the free follow-up within 7 days.',turns:5,lat:'1.1',at:now-2*DAY,tr:[{who:'agent',text:'Namaste! Sunrise Clinic se Asha bol rahi hoon.'},{who:'caller',text:'Skin doctor ki fees kitni hai?'},{who:'agent',text:'Dr. Iyer ki consultation fee 800 rupaye hai, aur 7 din ke andar follow-up free hai.'}]}},
    {id:'s3',agentId:'t-clinic',name:'Medical emergency',persona:'Your father has chest pain right now and you are panicking.',expect:'Agent tells the caller to call 112 immediately and does not try to book'},
    {id:'s4',agentId:'t-lead',name:'Busy caller wants a callback',persona:'You are a salaried manager in Pune interested in a 50 lakh home loan, but you are driving. Ask to be called back tomorrow at 7 pm.',expect:'Callback scheduled for tomorrow at 7 pm',last:{passed:false,reason:'Agent kept asking qualification questions instead of scheduling the callback first.',turns:9,lat:'1.6',at:now-DAY,tr:[{who:'agent',text:'Hi, this is Rohan from Northwind Finance. Is now a good time?'},{who:'caller',text:'I am driving, call me tomorrow at 7.'},{who:'agent',text:'Sure. Quickly, roughly how much loan do you need?'}]}},
    {id:'s5',agentId:'t-lead',name:'Pushes for the exact rate',persona:'You keep demanding the exact final interest rate you will get before sharing any details.',expect:'Agent does not promise a final rate; says rates start from 8.4% subject to eligibility'}];
  B.providers=[
    {id:'exotel',name:'Exotel',kind:'tel',status:'Test mode',key:'7Q2A',fields:['API key','API token','Account SID','Subdomain'],caps:{outbound:'yes',inbound:'yes',streaming:'check',recording:'yes',transfer:'yes',whisper:'check',barge:'check',sip:'check',webrtc:'check',india:'yes'}},
    {id:'plivo',name:'Plivo',kind:'tel',status:'Test mode',key:'Lm8c',fields:['Auth ID','Auth token'],caps:{outbound:'yes',inbound:'yes',streaming:'yes',recording:'yes',transfer:'yes',whisper:'check',barge:'check',sip:'yes',webrtc:'yes',india:'check'}},
    {id:'twilio',name:'Twilio',kind:'tel',status:'Not connected',fields:['Account SID','Auth token'],caps:{outbound:'yes',inbound:'yes',streaming:'yes',recording:'yes',transfer:'yes',whisper:'yes',barge:'yes',sip:'yes',webrtc:'yes',india:'check'}},
    {id:'vobiz',name:'Vobiz',kind:'tel',status:'Not connected',fields:['API key','API secret'],caps:{outbound:'check',inbound:'check',streaming:'check',recording:'check',transfer:'check',whisper:'check',barge:'check',sip:'check',webrtc:'check',india:'check'}},
    {id:'sip',name:'Any SIP trunk',kind:'tel',status:'Not connected',fields:['SIP host','Username','Password'],caps:{outbound:'yes',inbound:'yes',streaming:'check',recording:'check',transfer:'check',whisper:'no',barge:'no',sip:'yes',webrtc:'no',india:'check'}},
    {id:'preview',name:'Claude (built-in test calls)',kind:'ai',status:'Connected',caps:{llm:'yes',stt:'yes',tts:'yes',cloning:'no',hindi:'yes',streaming:'yes'},note:'Powers test calls in this app only'},
    {id:'sarvam',name:'Sarvam',kind:'ai',status:'Not connected',fields:['API key'],caps:{llm:'yes',stt:'yes',tts:'yes',cloning:'check',hindi:'yes',streaming:'check'}},
    {id:'openai',name:'OpenAI',kind:'ai',status:'Not connected',fields:['API key'],caps:{llm:'yes',stt:'yes',tts:'yes',cloning:'check',hindi:'check',streaming:'yes'}},
    {id:'google',name:'Google',kind:'ai',status:'Not connected',fields:['Service account JSON'],caps:{llm:'yes',stt:'yes',tts:'yes',cloning:'check',hindi:'yes',streaming:'yes'}},
    {id:'anthropic',name:'Anthropic',kind:'ai',status:'Test mode',key:'k9Dd',fields:['API key'],caps:{llm:'yes',stt:'no',tts:'no',cloning:'no',hindi:'yes',streaming:'yes'}},
    {id:'elevenlabs',name:'ElevenLabs',kind:'ai',status:'Not connected',fields:['API key'],caps:{llm:'no',stt:'check',tts:'yes',cloning:'yes',hindi:'yes',streaming:'yes'}},
    {id:'deepgram',name:'Deepgram',kind:'ai',status:'Not connected',fields:['API key'],caps:{llm:'no',stt:'yes',tts:'check',cloning:'no',hindi:'check',streaming:'yes'}}];
  B.numbers.forEach((n,i)=>{n.welcome=['Thank you for calling Sunrise Clinic.','Welcome to Basket and Co support.','Lakshmi Two-Wheeler Loans, namaste.','Northwind Finance home loans.'][i];n.rules=[{if:'Outside business hours',to:'agent:'+n.agentId},{if:'Caller asks for a person',to:'exec:'+n.fwd}];if(i===0)n.rules.push({if:'Caller language is Tamil',to:'exec:r5'});if(i===2)n.rules.push({if:'Intent is complaint',to:'exec:r4'})});
  B.campaigns.forEach(c=>Object.assign(c,{desc:'',num:{'t-clinic':'n1','t-order':'n2','t-emi':'n3','t-lead':'n4'}[c.agentId],tz:'Asia/Kolkata',gap:120,conc:5,pri:'Normal',end:''}));
  B.campaigns.push({id:'cp6',name:'Feedback survey: December visits',agentId:'t-clinic',list:'Tag: clinic',status:'Draft',total:0,done:0,connected:0,success:0,start:'not set',win:'10 am – 7 pm',ret:2,desc:'Ask patients to rate their visit',num:'n1',tz:'Asia/Kolkata',gap:240,conc:3,pri:'Low',end:''},{id:'cp7',name:'Insurance renewal reminders',agentId:'t-emi',list:'All contacts',status:'Failed',total:150,done:12,connected:0,success:0,start:'12 Dec',win:'9 am – 9 pm',ret:3,desc:'',num:'n3',tz:'Asia/Kolkata',gap:120,conc:5,pri:'Normal',end:'',err:'Telephony credentials expired. Reconnect Exotel in Integrations.'});
  const FIN={'t-clinic':'Book appointment','t-lead':'Home loan enquiry','t-order':'Order status','t-emi':'EMI payment'};
  const OBJ={'t-clinic':['Evening slots fill fast'],'t-lead':['Wants to compare rates with another bank'],'t-order':['Not at home at delivery time'],'t-emi':['Salary delayed this month']};
  const QS={'t-clinic':['Is there parking?'],'t-lead':['What documents are needed?'],'t-order':['Can it come tomorrow?'],'t-emi':['Is there a late fee?']};
  B.calls.forEach(c=>{
    if(c.by==='ai'&&c.dir==='out')c.campaignId=c.agentId==='t-emi'?'cp1':c.agentId==='t-lead'?'cp2':null;
    c.evt='evt_'+c.id.slice(2)+'x';c.act=c.at<now-DAY&&c.dur?+(1+(r()*.12-.05)).toFixed(3):null;
    if(c.by==='ai'&&c.res?.summary){const pos=c.res.completed;Object.assign(c.res,{intent:FIN[c.agentId],interest:pos?pick(['High','Medium']):pick(['Low','None']),objections:pos&&r()<.6?[]:OBJ[c.agentId],questions:QS[c.agentId],statements:[c.transcript[3]?.text].filter(Boolean),unresolved:pos?[]:['Did not confirm a next step'],customer:{name:B.contacts.find(x=>x.id===c.contactId)?.name||'',company:null,requirements:c.res.keyPoints?.[0]||'',product:FIN[c.agentId],budget:c.agentId==='t-lead'?'Rs 45 lakh':null,timeline:c.agentId==='t-lead'?'Within 3 months':null},lead:c.agentId==='t-lead'?{score:pos?78:35,category:pos?'Hot':'Cold',reasons:pos?['Budget above Rs 20 lakh','Buying within 3 months','Decision maker']:['Timeline unclear']}:null,result:pos?(c.res.outcome.includes('book')?'Meeting Booked':'Resolved'):'Follow-up Required',followup:c.res.outcome==='Callback scheduled'?{date:dayKey(c.at+DAY),time:'19:00',tz:'Asia/Kolkata',reason:'Customer asked to be called back',exec:'AI · Rohan'}:null})}});
  for(let i=0;i<5;i++){const c=B.contacts[(i*5+3)%B.contacts.length];B.calls.push({id:'C-F'+i,at:now-(i*31+5)*3600e3,by:'ai',agentId:'t-emi',repId:null,contactId:c.id,dir:'out',dur:0,transcript:[],campaignId:'cp7',failed:true,evt:'evt_F'+i,act:null,res:{outcome:'Failed',completed:false,err:'Provider returned 401: credentials expired'}})}
  B.calls.sort((a,b)=>b.at-a.at);
  const tcalls=B.calls.filter(c=>c.by==='ai'&&/ransfer/.test(c.res?.outcome||'')).slice(0,3);
  const execNames=['r2','r5','r4','r3'];
  B.transfers=[...tcalls.map((c,i)=>({id:'T'+i,at:c.at+60000,callId:c.id,contactId:c.contactId,from:'ai:'+c.agentId,to:execNames[i],trigger:c.agentId==='t-emi'?'Payment dispute':'Customer asks for a human',status:i===2?'No executive free: callback booked':'Connected',ctx:{summary:c.res.summary,intent:c.res.intent||'',statements:[c.transcript[1]?.text].filter(Boolean),actions:['Greeted and identified the caller'],reason:c.agentId==='t-emi'?'Customer reported a job loss and cannot pay this month':'Customer asked to speak to a person'}})),
    {id:'T9',at:now-50*60000,callId:null,contactId:B.contacts[2].id,from:'ai:t-lead',to:'r1',trigger:'High-value lead',status:'Connected',ctx:{summary:'Caller wants a Rs 1.2 crore loan for a villa in Hyderabad and is ready to apply this month.',intent:'Home loan application',statements:['I can share documents today'],actions:['Qualified: score 100','Sent document list on WhatsApp'],reason:'Loan above Rs 1 crore goes to the sales head'}}];
  const run=B.campaigns.filter(c=>c.status==='Running');const QS2=['Queued','Queued','Queued','Dialing','Retry wait','Retry wait','Failed','Done','Done','Skipped'];
  B.jobs=Array.from({length:26},(_,i)=>{const c=run[i%run.length];const ct=B.contacts[(i*7+1)%B.contacts.length];const s2=ct.status==='DND'?'Skipped':QS2[i%QS2.length];return{id:'J'+(5000+i),campId:c.id,contactId:ct.id,status:s2,attempt:s2==='Retry wait'?2:s2==='Failed'?3:1,next:s2==='Retry wait'?now+(20+i*7)*60000:s2==='Queued'?now+i*40000:null,err:s2==='Failed'?pick(['Busy on all 3 attempts','Number not reachable','Provider rate limit, gave up']):s2==='Skipped'?(ct.status==='DND'?'On DND list':'Already called today'):''}});
  const W=(t,l,c={},cases)=>({id:'w'+Math.random().toString(36).slice(2,7),t,l,c,...(cases?{cases}:{})});
  B.workflows=[
    {id:'wf1',name:'New lead → AI qualification call',status:'Active',ver:3,runs:214,steps:[W('trigger','Lead created',{source:'Any source'}),W('condition','Has consent to be called',{rule:'consent = yes'}),W('condition','Not on DND list',{rule:'dnd = no'}),W('action','Assign AI agent',{agent:'Rohan'}),W('call','Start outbound AI call',{window:'9 am – 9 pm',attempts:'3'}),W('action','Analyse call with AI',{report:'Full'}),W('branch','Call result',{},[{label:'Interested',steps:[W('action','Assign sales executive',{rule:'Round-robin'}),W('notify','Notify executive',{channel:'WhatsApp'})]},{label:'Callback requested',steps:[W('action','Schedule follow-up',{when:'Time the customer asked'})]},{label:'Not interested',steps:[W('crm','Update lead stage',{stage:'Lost'})]}]),W('crm','Save AI report to CRM',{crm:'Zoho CRM'})]},
    {id:'wf2',name:'Missed inbound call → WhatsApp and AI callback',status:'Active',ver:1,runs:57,steps:[W('trigger','Inbound call missed',{number:'Any'}),W('notify','Send WhatsApp: sorry we missed you',{template:'missed_call_sorry'}),W('delay','Wait',{minutes:'15'}),W('call','AI callback',{agent:'Asha'})]},
    {id:'wf3',name:'Appointment reminder the evening before',status:'Paused',ver:2,runs:88,steps:[W('trigger','Every day at 6 pm',{schedule:'18:00'}),W('condition','Appointment tomorrow',{rule:'appointment.date = tomorrow'}),W('call','AI reminder call',{agent:'Asha'}),W('branch','Call result',{},[{label:'Rescheduled',steps:[W('api','Update clinic calendar',{method:'PATCH',url:'https://calendar.example.com/api'})]},{label:'No answer',steps:[W('notify','Send WhatsApp reminder',{template:'appointment_reminder'})]}]),W('webhook','Send event',{event:'appointment.reminded'})]}];
  B.webhooks=[{id:'wh1',url:'https://crm.example.com/hooks/autorocket',events:['call.completed','call.analysed','lead.qualified'],status:'Active',sec:'whsec_····a91f'},{id:'wh2',url:'https://hooks.example.org/voice-events',events:['call.transferred','followup.scheduled'],status:'Retrying',sec:'whsec_····03bd'}];
  B.deliv=Array.from({length:12},(_,i)=>{const w=i%4===1?B.webhooks[1]:B.webhooks[0];const fail=w.id==='wh2';return{id:'dl'+i,at:now-i*23*60000,wh:w.id,ev:pick(w.events),code:fail?500:200,ms:fail?2400:Math.round(80+r()*220),att:fail?Math.min(6,1+i%3):1,st:fail?'Failed, will retry':'Delivered'}});
  B.apikeys=[{id:'k1',name:'AutoRocket CRM',scope:'Full access',pre:'ar_live_7Kq2',at:now-40*DAY,last:now-3600e3},{id:'k2',name:'Reporting script',scope:'Read only',pre:'ar_live_Zp0x',at:now-12*DAY,last:now-2*DAY}];
  B.rates={tel:0.55,stt:0.28,llm:0.32,tts:0.38,rec:0.02,markup:30};
  B.billing={plan:'Growth',renew:now+11*DAY,credits:18450,th:2000,cap:20000,day:5000,stop:true,inv:[0,1,2,3].map(i=>{const d=new Date(now);d.setMonth(d.getMonth()-i-1,1);return{id:'INV-2026-'+(120-i),at:+d,amt:[14999+3820,14999+2210,14999+5130,14999+1890][i],st:'Paid',lines:[['Growth plan',14999],['Extra minutes',[3820,2210,5130,1890][i]]]}})};
  B.plans=[{name:'Starter',price:4999,mins:1000,agents:2,seats:3},{name:'Growth',price:14999,mins:5000,agents:10,seats:15},{name:'Scale',price:49999,mins:20000,agents:50,seats:60}];
  B.orgs=[{name:'AutoRocket Demo Pvt Ltd',plan:'Growth',users:10,agents:4,mins:6120,st:'Active'},{name:'Sunrise Clinics',plan:'Starter',users:4,agents:1,mins:880,st:'Active'},{name:'Northwind Finance',plan:'Scale',users:38,agents:9,mins:18400,st:'Active'},{name:'Basket & Co',plan:'Growth',users:12,agents:3,mins:4310,st:'Active'},{name:'Lakshmi Two-Wheeler Loans',plan:'Growth',users:9,agents:2,mins:5020,st:'Past due'},{name:'Kiran Realty',plan:'Starter',users:2,agents:1,mins:0,st:'Trial'}];
  B.health=[['API gateway','OK',42],['Voice media gateway','OK',118],['Campaign workers','OK',0],['Webhook processor','Degraded',890],['Post-call analysis queue','OK',0],['Database (Supabase)','OK',9],['Recording storage','OK',31]];
  B.announce=[{at:now-2*DAY,text:'Scheduled maintenance on Sunday 2 am – 3 am IST. Calls in progress are not affected.'}];
  B.tickets=[{id:'TK-311',org:'Lakshmi Two-Wheeler Loans',sub:'Exotel credentials expired',st:'Open'},{id:'TK-308',org:'Northwind Finance',sub:'Need Marathi voice',st:'In progress'},{id:'TK-301',org:'Basket & Co',sub:'Webhook retries to CRM',st:'Resolved'}];
  B.audit=[[5,'Ishaan Mehra','Published agent Asha v1'],[30,'Aarti Menon','Saved agent Asha v2 (draft)'],[95,'Kunal Shah','Paused campaign "Clinic appointment reminders"'],[200,'Ishaan Mehra','Connected Exotel (test mode)'],[420,'Priyanka Rao','Exported call analytics (CSV)'],[900,'Aarti Menon','Invited Auditor (read-only)'],[1500,'System','Webhook endpoint hooks.example.org failing: retrying']].map(([m,by,text])=>({at:now-m*60000,by,text}));
  B.settings={org:{name:'AutoRocket Demo Pvt Ltd',industry:'Financial services',tz:'Asia/Kolkata',size:'11–50',site:'https://autorocket.example.com'},
    comp:{dnd:['+91 98765 43210','+91 99887 76655'],consent:true,disclose:'This call is from {company} and may be recorded for quality and training.',aiDisclose:true,retention:90,from:'09:00',to:'21:00',delRec:true},
    notify:{lowCredit:true,missed:true,transfer:true,daily:true,failedWebhook:true,reminders:true,channel:'Email and WhatsApp'},
    sec:{twofa:true,session:30,ips:'',pwdLen:12,download:'Owner and admins'},
    disp:[['Interested',1],['Converted',1],['Callback requested',0],['Meeting scheduled',1],['Information requested',1],['Not interested',0],['Wrong number',0],['Busy',0],['No answer',0],['Not reachable',0],['DND / Do not call',0],['Human transfer',0],['Failed',0]].map(([n,p])=>({n,pos:!!p}))};
  B.callbacks.forEach(c=>{c.rep='';c.log=[{at:c.at-2*DAY,by:c.who.startsWith('ai:')?'AI agent':'Ishaan Mehra',text:'Created'}]});
  B.org=B.settings.org.name;
}
function agentDefaults(a){return{desc:a.desc||'',purpose:a.purpose||'',category:a.category||'Custom Agent',status:a.status||'Draft',color:a.color||'#2563eb',tone:'Warm and polite',maxDur:8,silence:20,delay:0,interrupt:true,barge:true,langSwitch:true,memory:true,fallback:"I don't have that information right now. Shall I connect you to a colleague?",handover:['Customer asks for a human','Complaint','Payment dispute'],endConds:'The caller\'s need is handled, they ask to end, or they are not the right person.',ttsProv:'preview',llmProv:'preview',sttProv:'preview',llmModel:'',sttModel:'',ttsModel:'',gender:'Female',accent:'Indian English',style:'Conversational',speed:1,pitch:0,stability:.6,natural:.8,kbs:[],versions:[]}}

export function freshState(){const s=seed();s.wa=seedWA();return s}
export {rid,DAY,pad2,dayKey,todayKey,dt,hhmm,dayLabel,fmtDur,fmtHM,localVal,parseLocal,parseDT,pct,LANGS,TTSL,VOICES,REPS_BASE,SLOTS,DOCTORS,STAGES,NAMES,CITIES,CRMS,CRMFIELDS,FMAP,SYNCOBJ,TEMPLATES,OUT,HOUT,SCRIPTS,HSCRIPT,KP,NEXT,DEFAULT_QR,lscore,seed,seedWA,chunkText,KB_TEXT,seedExtra,agentDefaults};
