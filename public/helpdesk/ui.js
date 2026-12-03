
const $app=document.getElementById('app'),$hdr=document.getElementById('hdr');
let H=[],save={done:{},all:false},cur=null,S=null,S0=null,ui={};
try{const s=JSON.parse(localStorage.getItem('tw-helpdesk-v1'));if(s&&s.done)save=s}catch(e){}
const persist=()=>{try{localStorage.setItem('tw-helpdesk-v1',JSON.stringify(save))}catch(e){}};
const on=f=>{H.push(f);return H.length-1};
const esc=s=>String(s).replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
const btn=(l,f,c='')=>`<button class="b ${c}" data-h="${on(f)}">${esc(l)}</button>`;
function sel(o,k,opts,lab){const ps=opts.map(x=>Array.isArray(x)?x:[x,x]);if(!ps.some(p=>p[0]===o[k]))ps.push([o[k],String(o[k])]);
 return`<label class="f"><span>${esc(lab)}</span><select data-c="${on(v=>{o[k]=ps[+v][0]})}">${ps.map((p,i)=>`<option value="${i}"${p[0]===o[k]?' selected':''}>${esc(p[1]===''?'(none)':p[1])}</option>`).join('')}</select></label>`}
const tog=(o,k,lab)=>`<label class="t"><input type="checkbox" data-c="${on(v=>{o[k]=v})}"${o[k]?' checked':''}><span>${esc(lab)}</span></label>`;
const multi=(arr,opts,lab)=>`<div class="f"><span>${esc(lab)}</span><div class="chips">${opts.map(g=>`<button class="chip${arr.includes(g)?' on':''}" aria-pressed="${arr.includes(g)}" data-h="${on(()=>{const i=arr.indexOf(g);i<0?arr.push(g):arr.splice(i,1)})}">${esc(g)}</button>`).join('')}</div></div>`;
const txt=(o,k,lab)=>`<label class="f"><span>${esc(lab)}</span><input type="text" autocomplete="off" data-i="${on(v=>{o[k]=v})}" value="${esc(o[k]||'')}"></label>`;
const say=m=>{ui.msg=m};
const nameOf=u=>{const x=U(S,u);return x?x.name:u};
const rankOf=()=>{let r=1;for(let i=1;i<=8;i++){if(TICKETS.filter(t=>t.rank===i).every(t=>save.done[t.id]))r=Math.min(8,i+1);else break}return r};
const unlocked=r=>save.all||r<=rankOf();
function freshUi(){const u={tab:'ticket',app:null,sel:null,term:[],must:false,nf:{first:'',last:'',ou:'Admin',groups:['Staff'],must:true},note:{cause:'',verify:''},msg:'',hint:false,fails:0,res:null,rmode:'alt',inst:APPROVED[0],snd:'',fw:{name:'New rule',src:'GUEST',dst:'WAN',port:'443',action:'allow',on:true}};return Object.assign(u,conInit())}
function openTicket(t){cur=t;S=start(t);S0=JSON.parse(JSON.stringify(S));ui=freshUi();window.scrollTo(0,0)}

function vQueue(){const done=Object.keys(save.done).length,xp=Object.values(save.done).reduce((a,b)=>a+b,0),r=rankOf();
 $hdr.textContent=RANKS[r].n+' · '+xp+' pts';
 let h=`<div class="card" style="margin-top:14px"><div class="spread"><b>${done} of ${TICKETS.length} tickets closed</b><span class="mute">Rank: ${esc(RANKS[r].n)}</span></div><div class="bar" style="margin:8px 0"><i style="width:${done/TICKETS.length*100}%"></i></div>
 <p class="mute" style="margin:0">Coworkers at Tidewater Cycles file tickets. Open one, read the binder, fix it in the Windows-style consoles (or in PowerShell), then submit. The grader checks the server state, including anything you broke on the way.</p></div>`+shiftCard();
 for(let i=1;i<=8;i++){const ts=TICKETS.filter(t=>t.rank===i),open=unlocked(i);
  h+=`<h2>${i}. ${esc(RANKS[i].n)} ${open?'':'· locked'}</h2><p class="mute">${esc(RANKS[i].t)}</p><div class="stack">`;
  if(open)ts.forEach(t=>{const d=save.done[t.id];h+=`<button class="tk${d?' done':''}" data-h="${on(()=>openTicket(t))}"><div class="spread"><span class="id">#${2000+t.id} · ${esc(t.from.split(',')[0])}</span><span class="pill ${d?'ok':t.pri}">${d?'Closed · '+d+' pts':{hi:'High',md:'Medium',lo:'Low'}[t.pri]}</span></div><h3>${esc(t.subj)}</h3></button>`});
  else h+=`<div class="card mute">${ts.length} tickets. Close every ${esc(RANKS[i-1].n)} ticket to be promoted.</div>`;
  h+='</div>'}
 h+=`<p style="margin-top:20px" class="row">${save.all?'':`<button class="linkb" data-h="${on(()=>{save.all=true;persist()})}">Unlock every rank now</button>`}<button class="linkb" data-h="${on(()=>{ui.wipe=!ui.wipe})}">Reset my progress</button></p>`;
 if(ui.wipe)h+=`<div class="card"><p>Erase all closed tickets and points on this device?</p><div class="row">${btn('Yes, erase',()=>{save={done:{},all:false};persist();ui.wipe=false},'d')}${btn('Keep my progress',()=>{ui.wipe=false})}</div></div>`;
 return h}

function vTicket(){const t=cur;$hdr.textContent='#'+(2000+t.id)+' · '+RANKS[t.rank].n;
 let h=`<p style="margin:12px 0 0"><button class="linkb" data-h="${on(()=>{cur=null})}">Back to queue</button></p><div class="tabs" role="tablist">${[['ticket','Ticket'],['binder','Binder'],['server','Server'],['resolve','Resolve']].map(([k,l])=>`<button role="tab" aria-selected="${ui.tab===k}" class="tab${ui.tab===k?' on':''}" data-h="${on(()=>{ui.tab=k;ui.msg=''})}">${l}</button>`).join('')}</div>`;
 if(ui.tab==='ticket')h+=`<div class="card"><div class="spread"><span class="mute">From ${esc(t.from)}</span><span class="pill ${t.pri}">${{hi:'High',md:'Medium',lo:'Low'}[t.pri]}</span></div><h3 style="margin-top:6px">${esc(t.subj)}</h3><p class="quote">${esc(t.body)}</p><p class="mute">Assigned to you. Each ticket starts on a fresh copy of the server.</p>
  <div class="row">${btn('Open the server',()=>{ui.tab='server'},'p')}${btn('Read the binder',()=>{ui.tab='binder'})}</div></div>`;
 if(ui.tab==='binder'){h+=`<div class="card"><h3>Lesson</h3><p>${esc(t.sop)}</p><h3>Plan</h3><ol>${t.steps.map(s=>`<li>${esc(s)}</li>`).join('')}</ol>${binderReal(t)}${t.rank>=2?`<h3>Seven-step method</h3><ol class="mute">${METHOD.map(s=>`<li>${esc(s)}</li>`).join('')}</ol>`:''}</div>
  <div class="card">${ui.hint?`<p><b>Ngaio says:</b> ${esc((REAL[t.id]||{}).hint||t.hint)}</p>`:`<p class="mute">Stuck? Ngaio will tell you what to do. It costs 15 points.</p>${btn('Ask Ngaio',()=>{ui.hint=true})}`}</div>`}
 if(ui.tab==='server')h+=vServer();
 if(ui.tab==='resolve')h+=vResolve();
 return h}

const APPS=[['sm','Server Manager','Dashboard, roles, Tools menu'],['aduc','AD Users and Computers','dsa.msc'],['gpmc','Group Policy Management','gpmc.msc'],['dns','DNS','dnsmgmt.msc'],['dhcp','DHCP','dhcpmgmt.msc'],['ev','Event Viewer','eventvwr.msc'],['ps','Windows PowerShell','Typed commands']];
const APPS2=[['mail','Mail','Mailboxes, sign-in, quarantine'],['dev','Devices','PCs, printers, domain join'],['files','Files','Share permissions'],['net','Network','Switch, firewall'],['bak','Backup','Jobs, restores'],['csv','Bulk import','starters.csv'],['bench','Workbench','Hardware'],['comms','Comms','Phone, messages']];
function vServer(){const tile=([k,n,d])=>`<button class="app" data-h="${on(()=>{ui.app=k;ui.sel=null;ui.msg=''})}">${n}<small>${d}</small></button>`;
 if(!ui.app)return`<p class="mute">TW-DC1.tidewater.example · signed in as TIDEWATER\\helpdesk.you</p><h2>Windows Server tools</h2><div class="apps">${APPS.map(tile).join('')}</div><h2>Other systems</h2><div class="apps">${APPS2.map(tile).join('')}</div>`;
 const a=[...APPS,...APPS2].find(x=>x[0]===ui.app);
 let h=`<div class="spread" style="margin-bottom:8px"><b>${a[1]}</b><span class="row">${ui.sel!==null?`<button class="linkb" data-h="${on(()=>{ui.sel=null;ui.msg=''})}">Back to list</button>`:''}<button class="linkb" data-h="${on(()=>{ui.app=null;ui.sel=null;ui.msg=''})}">All tools</button></span></div>`;
 if(ui.msg)h+=`<div class="msg" role="status">${esc(ui.msg)}</div>`;
 return h+{sm:aSM,aduc:aADUC,gpmc:aGPMC,dns:aDNS,dhcp:aDHCP,ev:aEV,ps:aPS,mail:aMail,dev:aDev,files:aFiles,net:aNet,bak:aBak,csv:aCsv,bench:aBench,comms:aComms}[ui.app]()}
function senders(){return[...new Set([...S.mail.quarantine,...S.mail.msgs].map(m=>m.from.split('@')[1]))]}
function aMail(){const M=S.mail,b=ui.sel&&M.boxes[ui.sel];
 if(b){return`<div class="card stack"><h3>${esc(nameOf(ui.sel))}</h3><p class="mute" style="margin:0">${esc(ui.sel)}@tidewater.example</p>${sel(b,'type',[['user','User mailbox'],['shared','Shared mailbox']],'Mailbox type')}${tog(b,'licensed','Licensed')}${tog(b,'autoReply','Automatic reply (out of office) on')}
  ${sel(b,'forwardTo',[['','(none)'],...S.users.filter(y=>y.u!==ui.sel&&y.enabled).map(y=>[y.u,y.name]),[EXT+'personal address','External: personal address']],'Forward all mail to')}
  ${multi(b.delegates,S.users.filter(y=>y.u!==ui.sel&&y.title!=='Service account'&&y.u!=='guest').map(y=>y.u),'Delegates (can open this mailbox under their own sign-in)')}${U(S,ui.sel)?`<div class="row">${btn('Sign out of all sessions',()=>{U(S,ui.sel).sessions=false;say('All active sessions for '+ui.sel+' ended.')},'s')}${btn('Require re-register MFA',()=>{U(S,ui.sel).mfaReset=true;say('MFA registration cleared for '+ui.sel+'. Whoever signs in next can enrol a new device.')},'s')}</div><p class="mute" style="margin:0">Sessions: ${U(S,ui.sel).sessions?'active':'signed out everywhere'}</p>`:''}</div>`}
 const sn=senders();if(!ui.snd||!sn.includes(ui.snd))ui.snd=sn[0]||'';
 let h=`<div class="card stack"><h3>Sign-in security</h3>${sel(S,'mfa',[['Off','MFA not required'],['Required','Require MFA for all staff']],'Multi-factor authentication')}</div><h2>Quarantine</h2><div class="card">${M.quarantine.length?M.quarantine.map(q=>`<div class="li"><span><b>${esc(q.subj)}</b><br><span class="mute">From ${esc(q.from)} · to ${esc(nameOf(q.to))}</span></span><span class="row">${q.status==='held'?btn('Release',()=>{q.status='released';say('Released to '+nameOf(q.to)+'.')},'s')+btn('Delete',()=>{q.status='deleted';say('Message deleted.')},'s d'):`<span class="pill ${q.status==='released'?'md':'lo'}">${q.status}</span>`}</span></div>`).join(''):'<span class="mute">Nothing held.</span>'}</div>`;
 h+=`<h2>Delivered messages</h2><div class="card">${M.msgs.length?M.msgs.map(m=>`<div class="li"><span><b>${esc(m.subj)}</b><br><span class="mute">From ${esc(m.from)} · in ${m.n} mailboxes</span></span>${m.purged?'<span class="pill ok">Purged</span>':btn('Purge from all mailboxes',()=>{m.purged=true;say('Removed from '+m.n+' mailboxes.')},'s d')}</div>`).join(''):'<span class="mute">No reported messages.</span>'}</div>`;
 h+=`<h2>Sender lists</h2><div class="card stack"><p class="mute" style="margin:0">Allowed: ${esc(M.allow.join(', ')||'none')}<br>Blocked: ${esc(M.block.join(', ')||'none')}</p>${sn.length?sel(ui,'snd',sn,'Sender domain')+`<div class="row">${btn('Add to allow list',()=>{if(!M.allow.includes(ui.snd))M.allow.push(ui.snd);say(ui.snd+' allowed.')},'s')}${btn('Add to block list',()=>{if(!M.block.includes(ui.snd))M.block.push(ui.snd);say(ui.snd+' blocked.')},'s')}${btn('Clear both lists',()=>{M.allow=[];M.block=[]},'s')}</div>`:'<span class="mute">No sender domains seen in this ticket.</span>'}</div>`;
 h+=`<h2>Mailboxes</h2><div class="card">${Object.keys(M.boxes).map(k=>{const x=M.boxes[k];return`<div class="li"><button class="name" data-h="${on(()=>{ui.sel=k})}">${esc(nameOf(k))}</button><span class="mute">${x.type}${x.licensed?' · licensed':''}${x.forwardTo?' · forwarding':''}${x.autoReply?' · auto-reply':''}</span></div>`}).join('')}</div>`;
 return h}
function aDev(){const p=ui.sel&&PC(S,ui.sel),r=ui.sel&&PR(S,ui.sel);
 if(p){return`<div class="card stack"><div class="spread"><h3>${p.name}</h3><span class="row">${p.isolated?'<span class="pill hi">Isolated</span>':''}${p.crashed?'<span class="pill hi">Blue screen</span>':''}${p.reimaged?'<span class="pill hi">Reimaged</span>':''}</span></div><p class="mute" style="margin:0">Used by ${esc(p.user?nameOf(p.user):'(not assigned yet)')} · disk ${p.diskFree}% free · apps: ${esc(p.apps.join(', '))}</p>
  ${sel(p,'adapter',[['dhcp','Automatic (DHCP)'],['static','Manual: 192.168.50.20, gateway 192.168.50.1']],'IP assignment (Settings > Network & internet > Ethernet)')}${sel(p,'dns',[['auto','Automatic (DHCP): the domain controllers'],['public','Manual: 8.8.8.8 (public)']],'DNS server assignment')}<p style="margin:0">Member of: <b>${p.domain==='WORKGROUP'?'Workgroup WORKGROUP':'Domain '+p.domain}</b>${p.restarted?'':' · restart pending'}</p><div class="row">${btn('System Properties > Computer Name > Change…',()=>dOpen({t:'join',pc:p.name,step:0,mode:'dom',dom:'',user:'',pw:'',err:''}),'s')}${p.restarted?'':btn('Restart now',()=>{p.restarted=true;say(p.name+' restarted.')},'s')}</div>${tog(p,'isolated','Isolate from the network')}
  <div class="f"><span>Running processes</span>${p.procs.filter(x=>!x.ended).map(x=>`<div class="li"><span>${esc(x.n)} <span class="mute">${x.cpu}% CPU</span></span>${btn('End task',()=>{x.ended=true;if(x.critical){p.crashed=true;say('You ended a critical Windows process. '+p.name+' crashed with a blue screen and the user lost unsaved work.')}else say(x.n+' ended.')},'s')}</div>`).join('')}</div>
  <div class="f"><span>Startup apps</span>${p.startup.map(x=>tog(x,'on',x.n)).join('')}</div>
  <div class="row">${btn('Disk cleanup',()=>say(A.cleanup(p)),'s')}${btn('Run System File Checker',()=>say(A.sfc(p)),'s')}${btn('Run security scan',()=>say(A.scan(S,p)),'s')}${btn('Remove detected threat',()=>say(A.removeThreat(p)),'s')}</div>
  ${sel(ui,'inst',APPROVED,'Install from approved software list')}${btn('Install for this PC',()=>{if(!p.apps.includes(ui.inst))p.apps.push(ui.inst);say(ui.inst+' installed on '+p.name+' by IT.')},'s')}
  ${p.user?multi(p.localAdmins,[p.user],'Local administrators (besides IT)'):''}${btn('Reimage this PC (wipes local files)',()=>{p.reimaged=true;p.corrupt=false;if(p.threat)p.threat.removed=true;say(p.name+' reimaged. Everything saved locally is gone.')},'d')}</div>`}
 if(r){return`<div class="card stack"><h3>${r.name}</h3><p class="mute" style="margin:0">${esc(r.loc)} · front panel shows: Ready, IP ${r.ip}</p>${sel(r,'portIp',r.portOpts,'Printer port on the print server')}<p style="margin:0">Spooler service: ${r.spooler} ${btn('Restart spooler',()=>{r.spooler='running';say('Print Spooler restarted.')},'s')}</p>
  <div class="f"><span>Queue</span>${r.queue.length?r.queue.map(j=>`<div class="li"><span>${esc(j.doc)}</span><span class="pill hi">Error</span></div>`).join(''):'<span class="mute">Empty</span>'}</div>${btn('Clear queue',()=>{r.queue=[];say('Queue cleared.')},'s')}</div>`}
 return`<h2>Computers</h2><div class="card">${S.pcs.map(x=>`<div class="li"><button class="name" data-h="${on(()=>{ui.sel=x.name})}">${x.name}</button><span class="mute">${esc(x.user?nameOf(x.user):'(not assigned)')}${x.threat&&!x.threat.removed?' · ALERT':''}</span></div>`).join('')}</div><h2>Printers</h2><div class="card">${S.printers.map(x=>`<div class="li"><button class="name" data-h="${on(()=>{ui.sel=x.name})}">${x.name}</button><span class="mute">${esc(x.loc)} · ${x.queue.length} jobs</span></div>`).join('')}</div>`}
function aFiles(){const s=ui.sel&&SH(S,ui.sel);
 if(s){const eff=S.users.map(x=>[x,access(S,s.name,x.u)]).filter(e=>e[1]!=='None');
  return`<div class="card stack"><h3>\\\\TW-FS1\\${s.name}</h3>${GROUPS.map(g=>sel(s.acl,g,LEVEL,g)).join('')}</div><div class="card"><h3>Effective access</h3>${eff.length?eff.map(e=>`<div class="li"><span>${esc(e[0].name)}</span><span class="pill ${e[1]==='Modify'?'md':'lo'}">${e[1]}</span></div>`).join(''):'<span class="mute">Nobody.</span>'}</div>`}
 return`<div class="card">${S.shares.map(x=>`<div class="li"><button class="name" data-h="${on(()=>{ui.sel=x.name})}">\\\\TW-FS1\\${x.name}</button><span class="mute">${GROUPS.filter(g=>x.acl[g]!=='None').map(g=>g+': '+x.acl[g]).join(', ')}</span></div>`).join('')}</div>`}
function aNet(){const N=S.net;
 let h=`<h2>Switch TW-SW1</h2><div class="card">${N.ports.map(p=>`<div class="li"><div class="stack" style="flex:1;min-width:220px"><b>Port ${p.n} · ${esc(p.desc)}</b>${sel(p,'mode',[['access','Access (one VLAN)'],['trunk','Trunk (all VLANs)']],'Mode')}${p.mode==='access'?sel(p,'vlan',VLANS,'VLAN'):''}</div></div>`).join('')}</div>`;
 h+=`<h2>Firewall rules, first match wins</h2><div class="card">${N.fw.map((r,i)=>`<div class="li"><div class="stack" style="flex:1;min-width:220px"><b>${i+1}. ${esc(r.name)}</b>${tog(r,'on','Rule enabled')}${sel(r,'src',ZONES,'From')}${sel(r,'dst',ZONES,'To')}${sel(r,'port',PORTS,'Port')}${sel(r,'action',['allow','deny'],'Action')}<div class="row">${i?btn('Move up',()=>{N.fw.splice(i-1,0,N.fw.splice(i,1)[0])},'s'):''}${btn('Delete rule',()=>{N.fw.splice(i,1)},'s d')}</div></div></div>`).join('')}<div class="li"><span class="mute">Anything not matched above: deny</span>${btn('Add rule at the bottom',()=>{N.fw.push({...ui.fw,name:'Rule '+(N.fw.length+1)})},'s')}</div></div>`;
 h+=`<div class="card"><h3>Traffic test</h3>${[['GUEST','LAN','445','Guest to LAN file share'],['GUEST','WAN','443','Guest to web'],['GUEST','WAN','53','Guest to DNS'],['LAN','WAN','443','Staff to web'],['WAN','LAN','3389','Internet to LAN remote desktop']].map(t=>{const a=fwEval(S,t[0],t[1],t[2]);return`<div class="li"><span>${t[3]} <span class="mute">(${t[0]} to ${t[1]}:${t[2]})</span></span><span class="pill ${a==='allow'?'md':'lo'}">${a}</span></div>`}).join('')}</div>`;
 return h}
function aBak(){const B=S.backup;return B.jobs.map(j=>`<div class="card stack"><h3>${esc(j.name)}</h3><p class="mute" style="margin:0">Last run: last night, completed. Last test restore: ${j.tested?'just now, success':'never'}</p>${multi(j.includes,S.shares.map(s=>s.name),'Shares included')}${btn('Run a test restore',()=>{j.tested=true;say('Test restore of sample files to a scratch folder: success, checksums match.')},'s')}</div>`).join('')+
 `<div class="card stack"><h3>Restore</h3>${B.lost?`<p style="margin:0">Requested: ${esc(B.lost.file)} from \\\\TW-FS1\\${B.lost.share} (last night's copy)</p>${sel(ui,'rmode',[['alt','Restore this one file to an alternate folder'],['volume','Restore the whole volume over the live share']],'Method')}${btn('Start restore',()=>{B.restore=ui.rmode;say(ui.rmode==='alt'?B.lost.file+' restored to \\\\TW-FS1\\Restores. Live data untouched.':'Whole volume rolled back to last night. Everything saved today has been overwritten.')},'p')}${B.restore?`<p class="mute" style="margin:0">Last restore: ${B.restore==='alt'?'single file, alternate folder':'whole volume'}</p>`:''}`:'<span class="mute">No restore requested in this ticket.</span>'}</div>`}
function aBench(){const b=S.bench;return b?`<div class="card stack"><h3>${esc(b.title)}</h3><p class="mute" style="margin:0">${esc(b.info)}</p>${b.f.map(f=>sel(f,'v',f.opts,f.label)).join('')}</div>`:'<div class="card mute">Nothing on the bench for this ticket.</div>'}
function aComms(){return S.comms.length?`<div class="card stack">${S.comms.map(c=>`<div>${btn(c.label,()=>{c.done=true})}${c.done?`<p class="quote" style="margin-top:8px">${esc(c.result)}</p>`:''}</div>`).join('')}</div>`:'<div class="card mute">No calls or messages needed for this ticket.</div>'}
function vResolve(){const t=cur,rot=a=>{const k=t.id%a.length;return[...a.slice(k),...a.slice(0,k)]};
 let h='<div class="card stack"><h3>Resolve ticket</h3>';
 if(t.note)h+=`<p class="mute" style="margin:0">Resolve note. Problem: ${esc(t.subj)}.</p>${sel(ui.note,'cause',[['','Choose the cause'],...rot(t.note.cause)],'Cause')}${sel(ui.note,'verify',[['','Choose how you verified'],...rot(t.note.verify)],'Verification')}`;
 else h+='<p class="mute" style="margin:0">Intern tickets need no resolve note. From Support Tech I you write one.</p>';
 h+=`<div class="row">${btn('Submit for grading',()=>{const g=grade(t,S,S0,ui.note);ui.res=g;if(g.pass){const sc=Math.max(40,100-10*ui.fails-(ui.hint?15:0));ui.score=sc;save.done[t.id]=Math.max(save.done[t.id]||0,sc);persist()}else ui.fails++},'p')}${btn('Reset the server',()=>{const k={hint:ui.hint,fails:ui.fails};openTicket(t);Object.assign(ui,k,{tab:'resolve',msg:''});},'')}</div></div>`;
 if(ui.res){const g=ui.res;h+=`<div class="card"><h3>${g.pass?'Ticket closed · '+ui.score+' points':'Not resolved yet'}</h3><p class="mute">${g.pass?'Every check passed on the server.':'The grader read the server and found gaps. Fix them and submit again. Each failed submit costs 10 points.'}</p><ul class="res">${g.items.map(i=>`<li class="${i.ok?'y':'n'}"><b>${i.ok?'PASS':'FAIL'}</b><span>${esc(i.l)} <span class="mute">(${i.k})</span></span></li>`).join('')}</ul>${g.pass?`<div class="row" style="margin-top:10px">${btn('Back to queue',()=>{cur=null},'p')}</div>`:''}</div>`}
 return h}
function render(){H=[];const sh=SHF&&SHF.on;$app.innerHTML=(sh?vShift()+overlay():cur?vTicket()+overlay():vQueue());if(sh)shClock();
 const o=document.getElementById('psout');if(o)o.scrollTop=o.scrollHeight;
 if(ui.focus){const f=document.getElementById(ui.focus);if(f){f.focus();try{f.setSelectionRange(f.value.length,f.value.length)}catch(e){}}ui.focus=null}}
let lastK=null,lastT=0,lpT=null,lpAt=0;
$app.addEventListener('click',e=>{if(Date.now()-lpAt<700)return;const inCtx=e.target.closest('.ctx'),el=e.target.closest('[data-h]');
 if(ui.ctx&&!inCtx){ui.ctx=null;if(!el){render();return}}
 if(!el)return;const k=el.dataset.k,now=Date.now(),dbl=k&&el.dataset.d&&k===lastK&&now-lastT<500;
 lastK=dbl?null:k||null;lastT=now;H[+el.dataset.h](e);if(dbl)H[+el.dataset.d](e);render()});
$app.addEventListener('contextmenu',e=>{const el=e.target.closest('[data-x]');if(!el)return;e.preventDefault();if(Date.now()-lpAt<700)return;H[+el.dataset.x](e.clientX,e.clientY);render()});
$app.addEventListener('touchstart',e=>{clearTimeout(lpT);lpAt=0;const el=e.target.closest('[data-x]');if(!el)return;const t=e.touches[0],x=t.clientX,y=t.clientY,i=+el.dataset.x;lpT=setTimeout(()=>{lpAt=Date.now();H[i](x,y);render()},550)},{passive:true});
['touchend','touchmove','touchcancel'].forEach(n=>$app.addEventListener(n,()=>clearTimeout(lpT),{passive:true}));
$app.addEventListener('change',e=>{const el=e.target.closest('[data-c]');if(!el)return;H[+el.dataset.c](el.type==='checkbox'?el.checked:el.value);render()});
$app.addEventListener('input',e=>{const el=e.target.closest('[data-i]');if(!el)return;H[+el.dataset.i](el.value)});
document.addEventListener('keydown',e=>{if(!cur&&!(SHF&&SHF.on))return;const el=e.target.closest('[data-enter]');
 if(el&&e.key==='Enter'){e.preventDefault();H[+el.dataset.i](el.value);H[+el.dataset.enter]();render();return}
 if(el&&e.key==='ArrowUp'&&ui.ps.hist.length){e.preventDefault();ui.ps.inp=ui.ps.hist[ui.ps.hist.length-1];ui.focus='psin';render();return}
 if(e.key==='Enter'&&e.target.matches('tr[data-h]')){e.preventDefault();H[+e.target.dataset.h](e);if(e.target.dataset.d)H[+e.target.dataset.d](e);render();return}
 if(e.key==='Escape'&&(ui.ctx||ui.dlg.length)){if(ui.ctx)ui.ctx=null;else ui.dlg.pop();render()}});
window.__game={open:id=>{openTicket(TICKETS.find(t=>t.id===id));render()},state:()=>S,ui:()=>ui,render};
render();
