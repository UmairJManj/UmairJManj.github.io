/* Shift mode: a working day at the Tidewater helpdesk. Tickets arrive on a game clock, users reply, SLAs run. */
const CATS=['Accounts & access','Hardware','Network','Printing','Email','Security','Software & PC','Servers & policy'];
const PRIS=['High','Medium','Low'],RES_MIN={High:60,Medium:240,Low:480},RESP_MIN=15,CHASE={High:30,Medium:90,Low:180};
const A_=c=>CATS[c];
/* channel, first message (users rarely give the full story), accepted categories, accepted priorities */
const SHIFT={
 1:['phone','It says my account is locked. Again. I can\'t get in.',[0],['High']],
 2:['walkup','Daichi is at your desk: "My password isn\'t working."',[0],['High']],
 3:['email','Ivan Petrov finished up on Friday. Please sort his account.',[0,5],['High']],
 4:['phone','My second screen isn\'t working.',[1],['Low','Medium']],
 5:['chat','Can you build the spare PC on the bench when you get a minute?',[1],['Low']],
 6:['email','New starter in Sales on Monday, Lucia Ferrari. Can you set her up?',[0],['Medium']],
 7:['email','My laptop is really slow today.',[6],['Medium']],
 8:['phone','My internet is down.',[2],['High']],
 9:['phone','The workshop printer is broken.',[3],['High']],
 10:['email','Why can Harpreet open the Payroll folder??',[0,5],['High']],
 11:['email','My S: drive has disappeared.',[0,7],['Medium']],
 12:['email','Where is the Brightspoke invoice? It is not in my inbox.',[4],['Medium','High']],
 13:['email','I am on leave from tomorrow. Can you sort out my emails?',[4],['Medium']],
 14:['email','Please complete Ivan Petrov\'s offboarding.',[0],['Medium','High']],
 15:['email','Harpreet is joining my team today. Can you sort her access?',[0],['Medium']],
 16:['phone','The VPN won\'t let me in.',[0,2],['High']],
 17:['email','Apps keep crashing on my PC.',[6],['Medium','High']],
 18:['email',null,[5],['High']],
 19:['email','Five starters in the Workshop on Monday. Sheet attached.',[0],['Medium']],
 20:['email','Can you make me an admin on my laptop?',[6,5],['Low','Medium']],
 21:['chat','The insurer needs screen locks and patching sorted. Can you take it?',[7],['Medium']],
 22:['phone','I deleted a payroll file! Please help!',[7],['High','Medium']],
 23:['chat','We need a second domain controller. Can you set it up today?',[7],['Medium']],
 24:['chat','Time to sort out local admin passwords and USB sticks.',[7,5],['Medium']],
 25:['chat','Guests can reach our printers. Can you fix the switch?',[2,5],['High','Medium']],
 26:['phone','None of the workshop PCs can get online.',[2],['High']],
 27:['chat','Can you lock down the new firewall?',[2,5],['High']],
 28:['phone','I think I clicked a dodgy link in an email.',[5],['High']],
 29:['alert',null,[5],['High']],
 30:['chat','Who made the helpdesk2 account??',[5],['High']],
 31:['email','The auditor has left findings for IT. Can you take them?',[5,0],['Medium']],
 33:['chat','Lucia\'s new PC needs joining to the domain.',[6,2,0],['Medium']],
 34:['email','The intranet won\'t load.',[2,7],['Medium']]
};
const CLASH=[[4,5],[30,31],[3,14,31]];
const LEVELS={intern:{l:'Intern day (ranks 1 to 2)',max:2},support:{l:'Support day (ranks 1 to 4)',max:4},full:{l:'Whole IT team (all ranks)',max:8}};
const LENS={short:{l:'Half day: 08:30 to 12:30, 4 tickets',end:750,n:4},full:{l:'Full day: 08:30 to 17:00, 7 tickets',end:1020,n:7}};
const SPEEDS={calm:{l:'Calm: 1 game minute = 8 seconds',s:8},normal:{l:'Normal: 1 game minute = 5 seconds',s:5},rush:{l:'Rush: 1 game minute = 3 seconds',s:3}};
let SHF=null,SHH=[],toasts=[];
try{const s=JSON.parse(localStorage.getItem('tw-shift-v1'));if(s&&s.tickets){SHF=s;SHF.on=false}}catch(e){}
try{SHH=JSON.parse(localStorage.getItem('tw-shift-hist-v1'))||[]}catch(e){}
const shSave=()=>{try{SHF?localStorage.setItem('tw-shift-v1',JSON.stringify(SHF)):localStorage.removeItem('tw-shift-v1')}catch(e){}};
const hm=m=>{m=Math.floor(m);return String(Math.floor(m/60)%24).padStart(2,'0')+':'+String(m%60).padStart(2,'0')};
const rnd=(a,b)=>a+Math.random()*(b-a);
const firstName=from=>from.replace(/^"|"$/g,'').split(/[ ,]/)[0];
const TK=id=>SHF.tickets.find(k=>k.id===id);
const DEF=id=>TICKETS.find(t=>t.id===id);
const opt={len:'short',lvl:'support',spd:'normal'};

function shPick(n,max){if(window.__shiftIds)return window.__shiftIds.slice();const pool=TICKETS.filter(t=>SHIFT[t.id]&&t.rank<=max).map(t=>t.id).sort(()=>Math.random()-.5),out=[];
 for(const id of pool){if(out.length>=n)break;if(CLASH.some(g=>g.includes(id)&&g.some(x=>x!==id&&out.includes(x))))continue;out.push(id)}return out}
function shStart(){const L=LENS[opt.len],ids=shPick(L.n,LEVELS[opt.lvl].max),St=base();ids.forEach(id=>DEF(id).setup(St));
 const span=L.end-90-525,tickets=ids.map((id,i)=>{const d=DEF(id),c=SHIFT[id];return{id,ch:c[0],arrive:i<2?510+i:Math.round(525+span*(i-2)/Math.max(1,ids.length-2)+rnd(0,span/ids.length*.6)),status:'pending',thread:[],details:c[1]===null,triPri:'',triCat:'',firstResp:null,resolvedAt:null,closedAt:null,fails:0,safety:[],hint:false,chased:0,missed:false,ringing:false,note:{cause:'',verify:''},res:null,last:null}});
 SHF={on:true,paused:false,done:false,lvl:opt.lvl,len:opt.len,speed:SPEEDS[opt.spd].s,t:509.5,end:L.end,tickets,ev:tickets.map(k=>({at:k.arrive,k:'arrive',id:k.id})),S:St,S0:JSON.parse(JSON.stringify(St)),sel:null,tab:'inbox',filter:'open',started:Date.now()};
 enterShift()}
function enterShift(){SHF.on=true;S=SHF.S;S0=SHF.S0;cur=SHF.sel?DEF(SHF.sel):null;const keep=ui.ps;ui=freshUi();if(SHF.ps)ui.ps=SHF.ps;SHF.ps=ui.ps;window.scrollTo(0,0)}
function shEvent(at,k,id){SHF.ev.push({at,k,id})}
function msg(k,who,text){k.thread.push({who,t:SHF.t,text})}
function toast(text,acts,ttl){const id=Math.random().toString(36).slice(2);toasts.push({id,text,acts:acts||[],until:ttl===0?0:Date.now()+(ttl||9000)});drawToasts();return id}
function shHandle(e){const k=TK(e.id),d=DEF(e.id);if(!k)return;
 if(e.k==='arrive'){k.status='new';k.arrivedAt=e.at;const c=SHIFT[e.id];msg(k,'user',c[1]===null?d.body:c[1]);
  if(k.ch==='phone'||k.ch==='walkup'){k.ringing=true;k.toast=toast((k.ch==='phone'?'Phone ringing: ':'At your desk: ')+firstName(d.from),[['Answer','answer:'+k.id]],0);shEvent(SHF.t+3,'missed',k.id)}
  else{const f=k.thread[0].text;toast('New '+({email:'email',chat:'chat message',alert:'security alert'}[k.ch])+' from '+firstName(d.from)+': '+(f.length>60?f.slice(0,60)+'…':f),[['Open','open:'+k.id]])}}
 if(e.k==='missed'&&k.ringing){k.ringing=false;k.missed=true;toasts=toasts.filter(t=>t.id!==k.toast);msg(k,'system','Missed '+(k.ch==='phone'?'call. Voicemail left.':'walk-up. They left a sticky note on your screen.'));toast('Missed: '+firstName(d.from)+' left a message',[['Open','open:'+k.id]])}
 if(e.k==='reply'&&!k.details&&k.status!=='closed'){k.details=true;msg(k,'user',d.body);if(k.status==='waiting')k.status='open';toast(firstName(d.from)+' replied on #'+(2000+k.id),[['Open','open:'+k.id]])}
 if(e.k==='confirm'&&k.status==='resolved'){k.status='closed';k.closedAt=SHF.t;msg(k,'user','That is working now. Thanks for sorting it!');toast('#'+(2000+k.id)+' closed: '+firstName(d.from)+' confirmed the fix')}
 if(e.k==='chase'&&(k.status==='open'||k.status==='new')&&k.last!==null&&SHF.t-k.last>=CHASE[k.triPri||'High']-.01){k.chased++;msg(k,'user','Hi, any update on this?');k.last=SHF.t;toast(firstName(d.from)+' is chasing #'+(2000+k.id),[['Open','open:'+k.id]]);shEvent(SHF.t+CHASE[k.triPri||'High'],'chase',k.id)}}
function shTick(){if(!SHF||!SHF.on||SHF.paused||SHF.done||document.hidden)return;SHF.t+=1/SHF.speed;let fired=false;
 SHF.ev.sort((a,b)=>a.at-b.at);while(SHF.ev.length&&SHF.ev[0].at<=SHF.t){shHandle(SHF.ev.shift());fired=true}
 if(SHF.t>=SHF.end){SHF.done=true;SHF.t=SHF.end;toast('It is '+hm(SHF.end)+'. The shift is over. Open your report card.',[['See report','report']],0);fired=true}
 shClock();if(fired){shSave();const busy=document.activeElement&&/INPUT|SELECT|TEXTAREA/.test(document.activeElement.tagName);if((SHF.tab==='inbox'||SHF.tab==='ticket')&&!ui.dlg.length&&!ui.ctx&&!busy)render()}
 else if(Math.round(SHF.t*SHF.speed)%10===0)shSave()}
function shClock(){if(SHF.tab==='report')return;const c=document.getElementById('clk');if(c)c.textContent=hm(SHF.t);$hdr.textContent='Shift · '+hm(SHF.t)+(SHF.paused?' · on break':'');
 document.querySelectorAll('[data-due]').forEach(el=>{const d=+el.dataset.due-SHF.t;el.textContent=(el.dataset.lab||'')+(d>=0?Math.ceil(d)+'m left':'late '+Math.ceil(-d)+'m');el.className='due '+(d<0?'late':d<10?'soon':'')})}
setInterval(shTick,1000);
function drawToasts(){let el=document.getElementById('toast');if(!el){el=document.createElement('div');el.id='toast';el.setAttribute('aria-live','polite');document.body.appendChild(el)}
 const now=Date.now();toasts=toasts.filter(t=>!t.until||t.until>now);
 el.innerHTML=toasts.slice(-3).map(t=>`<div class="tst" role="status"><span>${esc(t.text)}</span><span class="row">${t.acts.map(a=>`<button class="b s p" data-t="${esc(a[1])}">${esc(a[0])}</button>`).join('')}<button class="b s" data-t="x:${t.id}" aria-label="Dismiss">×</button></span></div>`).join('')}
setInterval(()=>{if(toasts.some(t=>t.until&&t.until<Date.now()))drawToasts()},1000);
document.addEventListener('click',e=>{const b=e.target.closest('#toast [data-t]');if(!b)return;const[a,v]=b.dataset.t.split(':');
 if(a==='x')toasts=toasts.filter(t=>t.id!==v);
 if(a==='answer'||a==='open'){const k=TK(+v);if(!SHF.on)enterShift();if(a==='answer'&&k.ringing){k.ringing=false;k.answered=true;toasts=toasts.filter(t=>t.id!==k.toast)}else toasts=toasts.filter(t=>!t.acts.some(x=>x[1]===b.dataset.t));shOpen(+v)}
 if(a==='report'){toasts=toasts.filter(t=>!t.acts.some(x=>x[1]==='report'));if(!SHF.on)enterShift();SHF.tab='report'}
 drawToasts();render()});
function shOpen(id){toasts=toasts.filter(t=>!t.acts.some(a=>a[1]==='open:'+id));drawToasts();SHF.sel=id;cur=DEF(id);SHF.tab='ticket';ui.app=null;ui.sel=null;ui.msg='';window.scrollTo(0,0)}
function respDue(k){return k.arrivedAt+RESP_MIN}
function resDue(k){return k.arrivedAt+RES_MIN[k.triPri||'High']}
function touch(k){if(k.firstResp===null)k.firstResp=SHF.t;k.last=SHF.t;SHF.ev=SHF.ev.filter(e=>!(e.k==='chase'&&e.id===k.id));if(k.status==='open'||k.status==='waiting')shEvent(SHF.t+CHASE[k.triPri||'High'],'chase',k.id)}

/* ---------- views ---------- */
const STAT={pending:['lo','Not yet'],new:['hi','New'],open:['md','Open'],waiting:['lo','Waiting on user'],resolved:['ok','Resolved'],closed:['ok','Closed']};
const CHN={email:'Email',phone:'Phone call',walkup:'Walk-up',chat:'Chat',alert:'Security alert'};
function dueTag(k){if(k.status==='new'&&k.firstResp===null)return`<span class="due" data-due="${respDue(k)}" data-lab="Respond: "></span>`;if(k.status==='open'||k.status==='waiting'||k.status==='new')return`<span class="due" data-due="${resDue(k)}" data-lab="Resolve: "></span>`;return''}
function vShift(){if(SHF.tab==='report')return vReport();const live=SHF.tickets.filter(k=>k.status!=='pending'),openN=live.filter(k=>k.status!=='closed'&&k.status!=='resolved').length;
 let h=`<div class="card shbar" style="margin-top:12px"><div class="spread"><span><b id="clk" class="clk">${hm(SHF.t)}</b> <span class="mute">${esc(LEVELS[SHF.lvl].l)}</span></span><span class="row">${SHF.done?btn('Report card',()=>{SHF.tab='report'},'s p'):btn(SHF.paused?'Back from break':'Take a break',()=>{SHF.paused=!SHF.paused},'s')}${SHF.done?'':btn('Clock out…',()=>{ui.co=!ui.co},'s')}<button class="linkb" data-h="${on(()=>{SHF.on=false;cur=null;shSave()})}">Leave (pauses)</button></span></div>
 <p class="mute" style="margin:6px 0 0">${live.length} of ${SHF.tickets.length} tickets in so far · ${openN} need you · shift ends ${hm(SHF.end)}</p>
 ${ui.co?`<div class="card" style="margin:8px 0 0"><p>${openN?openN+' ticket(s) are still open. They will count as not done. ':''}Clock out now and see your report card?</p><div class="row">${btn('Clock out',()=>{SHF.done=true;ui.co=false;SHF.tab='report'},'d')}${btn('Keep working',()=>{ui.co=false})}</div></div>`:''}</div>`;
 const tabs=[['inbox','Inbox'+(openN?' ('+openN+')':'')],['ticket','Ticket'],['binder','Binder'],['server','Server']];
 h+=`<div class="tabs" role="tablist">${tabs.map(([k,l])=>`<button role="tab" aria-selected="${SHF.tab===k}" class="tab${SHF.tab===k?' on':''}" data-h="${on(()=>{SHF.tab=k;ui.msg=''})}">${l}</button>`).join('')}</div>`;
 if(SHF.tab==='inbox')h+=vInbox(live);
 if(SHF.tab==='ticket')h+=SHF.sel?vShTicket(TK(SHF.sel)):'<div class="card mute">Pick a ticket in the Inbox first.</div>';
 if(SHF.tab==='binder')h+=SHF.sel?binderHtml(DEF(SHF.sel),true):handbook();
 if(SHF.tab==='server')h+=(SHF.sel?`<p class="mute" style="margin:0 0 6px">Working on #${2000+SHF.sel}: ${esc(DEF(SHF.sel).subj)}. Every ticket today shares this one server.</p>`:'')+vServer();
 return h}
function vInbox(live){const f=SHF.filter,list=live.filter(k=>f==='all'||(f==='open'?!['resolved','closed'].includes(k.status):['resolved','closed'].includes(k.status)));
 const ord={new:0,open:1,waiting:2,resolved:3,closed:4};list.sort((a,b)=>ord[a.status]-ord[b.status]||a.arrivedAt-b.arrivedAt);
 let h=`<div class="chips" style="margin-bottom:8px">${[['open','Needs me'],['done','Resolved and closed'],['all','All']].map(([k,l])=>`<button class="chip${f===k?' on':''}" aria-pressed="${f===k}" data-h="${on(()=>{SHF.filter=k})}">${l}</button>`).join('')}</div>`;
 if(!live.length)return h+'<div class="card mute">Quiet for now. Tickets will start arriving. Read the Binder handbook while you wait.</div>';
 h+=`<div class="stack">${list.map(k=>{const d=DEF(k.id),st=STAT[k.status];return`<button class="tk${k.status==='closed'?' done':''}" data-h="${on(()=>shOpen(k.id))}"><div class="spread"><span class="id">#${2000+k.id} · ${esc(CHN[k.ch])}${k.missed?' (missed)':''} · ${hm(k.arrivedAt)}</span><span class="pill ${st[0]}">${st[1]}${k.triPri?' · '+k.triPri:''}</span></div><h3>${esc(firstName(d.from))}: ${esc(k.thread[0].text.slice(0,70))}${k.thread[0].text.length>70?'…':''}</h3>${dueTag(k)}${k.ringing?'<span class="due soon">Ringing now</span>':''}</button>`}).join('')||'<div class="card mute">Nothing here.</div>'}</div>`;
 return h}
function vShTicket(k){const d=DEF(k.id),st=STAT[k.status],closed=k.status==='closed'||k.status==='resolved',noReply=k.id===18;
 let h=`<div class="card"><div class="spread"><span class="mute">#${2000+k.id} · ${esc(CHN[k.ch])} · from ${esc(d.from)}</span><span class="pill ${st[0]}">${st[1]}</span></div>${dueTag(k)}
 <div class="thread">${k.thread.map(m=>`<div class="tm ${m.who}"><span class="mute">${esc({user:firstName(d.from),you:'You',system:'System',ngaio:'Ngaio (senior tech)'}[m.who])} · ${hm(m.t)}</span><p>${esc(m.text)}</p></div>`).join('')}</div></div>`;
 if(k.ringing)h+=`<div class="card">${btn(k.ch==='phone'?'Answer the call':'Talk to them',()=>{k.ringing=false;k.answered=true;toasts=toasts.filter(t=>t.id!==k.toast);drawToasts()},'p')}</div>`;
 if(k.status==='new'&&!k.ringing){k.tri=k.tri||{cat:'',pri:''};h+=`<div class="card stack"><h3>Triage</h3><p class="mute" style="margin:0">Log it properly before you start: what kind of problem, and how urgent? High: someone cannot work, many people hit, or security. Medium: one person blocked with a workaround, or a planned job. Low: an inconvenience.</p>${sel(k.tri,'cat',[['','Choose a category'],...CATS.map(c=>[c,c])],'Category')}${sel(k.tri,'pri',[['','Choose a priority'],...PRIS.map(p=>[p,p])],'Priority')}${btn('Assign to me and save',()=>{if(!k.tri.cat||!k.tri.pri){ui.msg='Choose a category and a priority first.';return}k.triCat=k.tri.cat;k.triPri=k.tri.pri;k.status='open';k.triagedAt=SHF.t;if(noReply&&k.firstResp===null)k.firstResp=SHF.t;msg(k,'system','Assigned to you. '+k.triCat+', '+k.triPri+' priority. Resolve by '+hm(resDue(k))+'.');if(k.last===null){k.last=SHF.t;shEvent(SHF.t+CHASE[k.triPri],'chase',k.id)}ui.msg=''},'p')}${ui.msg?`<p class="derr">${esc(ui.msg)}</p>`:''}</div>`}
 if(!closed&&k.status!=='new'){const first=firstName(d.from);
  h+=`<div class="card stack"><h3>Reply</h3>${noReply?'<p class="mute" style="margin:0">Do not reply to this sender. Check who they are through a channel you already trust (Server tab, Comms).</p>':`<div class="row">${k.firstResp===null?btn('Acknowledge',()=>{msg(k,'you','Hi '+first+', thanks. I have picked this up and I am looking into it now.');touch(k)},'s'):''}${!k.details&&k.status!=='waiting'?btn('Ask for details',()=>{msg(k,'you','Hi '+first+', can you tell me exactly what you see, when it started, and who else is affected?');touch(k);k.status='waiting';shEvent(SHF.t+rnd(3,8),'reply',k.id)},'s'):''}${btn('Send an update',()=>{msg(k,'you','Quick update: still working on this. I will let you know as soon as it is fixed.');touch(k)},'s')}</div>`}
  ${k.status==='waiting'?'<p class="mute" style="margin:0">Waiting on the user. Their reply will arrive in the thread. You can still look around on the server.</p>':''}
  <div class="row">${btn('Open the Server',()=>{SHF.tab='server'},'s')}${btn('Read the Binder',()=>{SHF.tab='binder'},'s')}${k.hint?'':btn('Escalate to Ngaio (−15)',()=>{k.hint=true;msg(k,'ngaio',(REAL[k.id]||{}).hint||d.hint)},'s')}</div></div>`;
  h+=`<div class="card stack"><h3>Resolve</h3>${d.note?`<p class="mute" style="margin:0">Resolve note. Problem: ${esc(d.subj)}.</p>${sel(k.note,'cause',[['','Choose the cause'],...rot(d,d.note.cause)],'Cause')}${sel(k.note,'verify',[['','Choose how you verified'],...rot(d,d.note.verify)],'Verification')}`:''}${btn('Resolve and tell the user',()=>shResolve(k),'p')}</div>`}
 if(k.res)h+=`<div class="card"><h3>${k.res.pass?'Checks passed':'The user is still stuck'}</h3><ul class="res">${k.res.items.map(i=>`<li class="${i.ok?'y':'n'}"><b>${i.ok?'PASS':'FAIL'}</b><span>${esc(i.l)} <span class="mute">(${i.k})</span></span></li>`).join('')}</ul></div>`;
 return h}
const rot=(t,a)=>{const k=t.id%a.length;return[...a.slice(k),...a.slice(0,k)]};
function shResolve(k){const d=DEF(k.id),g=grade(d,S,SHF.S0,k.note);k.res=g;
 g.items.filter(i=>i.k==='Safe'&&!i.ok).forEach(i=>{if(!k.safety.includes(i.l))k.safety.push(i.l)});
 if(k.firstResp===null&&k.id!==18)k.firstResp=SHF.t;
 if(g.pass){k.status='resolved';k.resolvedAt=SHF.t;msg(k,'you',(d.note?'Fixed. The cause was: '+d.note.cause[0].charAt(0).toLowerCase()+d.note.cause[0].slice(1)+'. ':'All done. ')+'Can you check it works for you?');SHF.ev=SHF.ev.filter(e=>!(e.k==='chase'&&e.id===k.id));shEvent(SHF.t+rnd(3,6),'confirm',k.id)}
 else{k.fails++;msg(k,'you','I think this is fixed now. Can you check?');const f=g.items.find(i=>!i.ok);
  msg(k,f.k==='Safe'?'ngaio':f.k==='Note'?'ngaio':'user',f.k==='Task'?'No, it is still not right on my side. ('+f.l+')':f.k==='Note'?'Before you close this: your resolve note does not match what happened. Check the cause and how you verified.':'Hold on. This safety check failed: "'+f.l+'". Put it right before you close anything.');k.last=SHF.t}
 shSave()}
function handbook(){return`<div class="card"><h3>Helpdesk handbook</h3><p>Every ticket goes through the same life: it arrives, you triage it, you reply to the user, you fix it, you resolve it, and the user confirms. Only then is it closed.</p>
 <h3>Triage</h3><ul><li><b>High</b>: someone cannot work, many people are hit, money or data is at risk, or it smells like security.</li><li><b>Medium</b>: one person is blocked but has a workaround, or it is a planned job with a date.</li><li><b>Low</b>: an inconvenience or a nice-to-have.</li></ul>
 <h3>Service levels (game time)</h3><ul><li>Respond to every new ticket within ${RESP_MIN} minutes.</li><li>Resolve: High ${RES_MIN.High} minutes, Medium ${RES_MIN.Medium/60} hours, Low ${RES_MIN.Low/60} hours.</li><li>Users chase you if they hear nothing: High after ${CHASE.High} minutes, Medium after ${CHASE.Medium/60} hours.</li></ul>
 <h3>Habits that score well</h3><ol><li>Answer the phone. A missed call becomes an unhappy voicemail.</li><li>Acknowledge fast, then ask for details. First messages are usually vague.</li><li>Send updates on long jobs.</li><li>Fix the cause, change nothing else, and check from the user's side before you resolve.</li><li>Escalating is fine when stuck. Breaking something else is not.</li></ol>
 <h3>Seven-step method</h3><ol class="mute">${METHOD.map(s=>`<li>${esc(s)}</li>`).join('')}</ol></div>`}
function binderHtml(t,shift){return`<div class="card"><h3>Lesson</h3><p>${esc(t.sop)}</p><h3>Plan</h3><ol>${t.steps.map(s=>`<li>${esc(s)}</li>`).join('')}</ol>${binderReal(t)}${t.rank>=2?`<h3>Seven-step method</h3><ol class="mute">${METHOD.map(s=>`<li>${esc(s)}</li>`).join('')}</ol>`:''}</div>${shift?'<p class="mute">Stuck? Use "Escalate to Ngaio" on the Ticket tab.</p>':''}${shift?handbook():''}`}

/* ---------- report card ---------- */
function shScore(){const rows=SHF.tickets.map(k=>{const d=DEF(k.id),c=SHIFT[k.id],arrived=k.status!=='pending',done=k.status==='resolved'||k.status==='closed';
  const respOK=arrived&&k.firstResp!==null&&k.firstResp<=respDue(k)+.01,resOK=done&&k.resolvedAt<=resDue(k)+.01,priOK=!!k.triPri&&c[3].includes(k.triPri),catOK=!!k.triCat&&c[2].some(i=>CATS[i]===k.triCat);
  let regress=[];if(done){const g=grade(d,S,SHF.S0,k.note);regress=g.items.filter(i=>i.k==='Task'&&!i.ok).map(i=>i.l)}
  const unsafe=arrived?grade(d,S,SHF.S0,k.note).items.filter(i=>i.k==='Safe'&&!i.ok).map(i=>i.l):[];const safety=[...new Set([...k.safety,...unsafe])];
  let pts=!arrived?0:done?40+(respOK?10:0)+(resOK?15:0)+(priOK?5:0)+(catOK?5:0)-10*k.fails-(k.hint?15:0)-20*regress.length:0;pts-=20*safety.length;
  let cs=!arrived?null:done?5-(k.missed?1:0)-(respOK?0:1)-(resOK?0:1)-Math.min(2,k.fails)-Math.min(1,k.chased):1;if(cs!==null)cs=Math.max(1,cs);
  const good=[],fix=[];if(!arrived)return{k,d,arrived,pts,cs,good,fix};
  if(k.answered)good.push('Picked up the '+(k.ch==='phone'?'call':'walk-up')+' straight away.');if(k.missed)fix.push('Missed the '+(k.ch==='phone'?'call':'walk-up')+'. Answer when it rings.');
  if(respOK)good.push('Responded within '+RESP_MIN+' minutes.');else fix.push(k.firstResp===null?'Never replied to the user.':'First response was late ('+Math.round(k.firstResp-k.arrivedAt)+' minutes).');
  if(!k.triPri)fix.push('Never triaged.');else{if(priOK)good.push('Right priority.');else fix.push('Priority '+k.triPri+' was off. Expected '+c[3].join(' or ')+'.');if(!catOK)fix.push('Category '+k.triCat+' was off. Expected '+c[2].map(i=>CATS[i]).join(' or ')+'.')}
  if(done){good.push('Resolved'+(k.fails?'':' first time')+'.');if(!resOK)fix.push('Resolved after the deadline ('+hm(resDue(k))+').')}else fix.push('Not resolved. A senior tech would: '+((REAL[k.id]||{}).hint||d.hint));
  if(k.fails)fix.push('Sent back '+k.fails+' time(s) because the fix was incomplete.');if(k.chased)fix.push('The user had to chase you. Send updates.');if(k.hint)fix.push('Escalated to Ngaio.');
  safety.forEach(s=>fix.push('Safety check failed: "'+s+'". Never do that on the job.'));regress.forEach(s=>fix.push('Undone later in the day: '+s+'.'));
  return{k,d,arrived,pts,cs,good,fix,done}});
 const n=rows.filter(r=>r.arrived).length,score=Math.max(0,rows.reduce((a,r)=>a+r.pts,0)),max=75*Math.max(1,n),cs=rows.filter(r=>r.cs!==null);
 return{rows,n,score,max,pct:Math.round(score/max*100),csat:cs.length?(cs.reduce((a,r)=>a+r.cs,0)/cs.length).toFixed(1):'–',done:rows.filter(r=>r.done).length,
  resp:rows.filter(r=>r.arrived&&r.k.firstResp!==null&&r.k.firstResp<=respDue(r.k)+.01).length,res:rows.filter(r=>r.done&&r.k.resolvedAt<=resDue(r.k)+.01).length}}
function vReport(){if(toasts.length){toasts=[];setTimeout(drawToasts)}const R=shScore(),verdict=R.pct>=85?'Excellent shift. You worked like a seasoned tech.':R.pct>=65?'Solid shift. A few habits to tighten.':R.pct>=40?'Getting there. Read the feedback below and try another shift.':'Rough day. Everyone has them. Read the feedback and go again.';
 $hdr.textContent='Shift report';
 if(!SHF.logged){SHF.logged=true;SHH.unshift({when:new Date().toISOString().slice(0,16).replace('T',' '),lvl:SHF.lvl,score:R.score,pct:R.pct,csat:R.csat,done:R.done,n:R.n});SHH=SHH.slice(0,8);try{localStorage.setItem('tw-shift-hist-v1',JSON.stringify(SHH))}catch(e){}shSave()}
 let h=`<div class="card" style="margin-top:12px"><h3>Report card · ${esc(LEVELS[SHF.lvl].l)}</h3><p>${esc(verdict)}</p><div class="kpis">${[['Score',R.score+' / '+R.max],['Closed or resolved',R.done+' of '+R.n],['Responded on time',R.resp+' of '+R.n],['Resolved on time',R.res+' of '+R.done],['Customer rating',R.csat+' / 5']].map(([a,b])=>`<div><span class="mute">${a}</span><b>${b}</b></div>`).join('')}</div></div>`;
 h+=R.rows.filter(r=>r.arrived).map(r=>`<div class="card"><div class="spread"><b>#${2000+r.k.id} ${esc(r.d.subj)}</b><span class="pill ${r.done?'ok':'hi'}">${r.done?'Done':'Not done'} · ${r.pts} pts · ${r.cs}/5</span></div>${r.good.length?`<p class="mute" style="margin:6px 0 2px">Went well</p><ul>${r.good.map(x=>`<li>${esc(x)}</li>`).join('')}</ul>`:''}${r.fix.length?`<p class="mute" style="margin:6px 0 2px">To improve</p><ul>${r.fix.map(x=>`<li>${esc(x)}</li>`).join('')}</ul>`:''}</div>`).join('');
 h+=`<div class="row" style="margin-top:10px">${btn('Start a new shift',()=>{SHF=null;shSave();cur=null},'p')}${btn('Back to the practice queue',()=>{SHF.on=false;cur=null;shSave()})}${btn('Look at the server',()=>{SHF.tab='server'})}</div>`;
 return h}
function shiftCard(){let h=`<div class="card stack" style="margin-top:14px"><h3>Work a real shift</h3><p class="mute" style="margin:0">A working day on the helpdesk. Tickets arrive on a clock by email, chat, phone and walk-up. You triage them, reply, fix them on one shared server, and users confirm or push back. Service-level timers run the whole time. At the end you get a report card.</p>`;
 if(SHF&&!SHF.done)h+=`<div class="msg">Shift in progress: ${hm(SHF.t)}, ${SHF.tickets.filter(k=>k.status!=='pending').length} of ${SHF.tickets.length} tickets in.</div><div class="row">${btn('Resume my shift',()=>enterShift(),'p')}${btn('Abandon it',()=>{SHF=null;shSave()},'d')}</div>`;
 else h+=`${sel(opt,'lvl',Object.entries(LEVELS).map(([k,v])=>[k,v.l]),'Who you are today')}${sel(opt,'len',Object.entries(LENS).map(([k,v])=>[k,v.l]),'Shift length')}${sel(opt,'spd',Object.entries(SPEEDS).map(([k,v])=>[k,v.l]),'Clock speed')}${btn('Clock in',shStart,'p')}${SHF&&SHF.done?`<p class="mute" style="margin:0">Your last shift is over. ${btn('Open its report card',()=>{enterShift();SHF.tab='report'},'s')}</p>`:''}`;
 if(SHH.length)h+=`<p class="mute" style="margin:4px 0 0">Past shifts</p>${tbl(['When','Day','Score','Done','Rating'],SHH.map(x=>`<tr><td>${esc(x.when)}</td><td>${esc((LEVELS[x.lvl]||{l:''}).l.split(' (')[0])}</td><td>${x.pct}%</td><td>${x.done} of ${x.n}</td><td>${x.csat}</td></tr>`).join(''))}`;
 return h+'</div><h2>Practice tickets</h2><p class="mute">One ticket at a time on a fresh server, no clock.</p>'}
