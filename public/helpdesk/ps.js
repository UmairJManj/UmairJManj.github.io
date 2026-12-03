/* Simulated Windows PowerShell: real cmdlet names and parameters, acting on the game state. */
const DOM='tidewater.example',DNX='DC=tidewater,DC=example';
const PS_SW=['reset','lockedout','force','restart','all','resetserveraddresses','passthru','asplaintext'];
function psTok(line){
 line=line.replace(/\(\s*ConvertTo-SecureString\s+("[^"]*"|'[^']*'|\S+)[^)]*\)/ig,'$1').replace(/\(\s*Read-Host[^)]*\)/ig,'"Temp-Pass-2026!"');
 const out=[],re=/"([^"]*)"|'([^']*)'|(\S+)/g;let m;while((m=re.exec(line)))out.push(m[1]!==undefined?m[1]:m[2]!==undefined?m[2]:m[3]);
 const r=[];for(const t of out){if(r.length&&(/,$/.test(r[r.length-1])||t.startsWith(',')))r[r.length-1]+=t;else r.push(t)}return r}
function psArgs(tok){const p={},pos=[];for(let i=1;i<tok.length;i++){const t=tok[i];
 if(/^-[A-Za-z]/.test(t)){let k=t.slice(1).toLowerCase();const c=k.indexOf(':');if(c>0){p[k.slice(0,c)]=t.slice(c+2);continue}
  if(PS_SW.includes(k)||i+1>=tok.length||/^-[A-Za-z]/.test(tok[i+1]))p[k]=true;else p[k]=tok[++i]}
 else if(/^\/[A-Za-z]/.test(t)){const k=t.slice(1).toLowerCase();if(k==='user'&&i+1<tok.length)p.user=tok[++i];else p[k]=true}
 else pos.push(t)}return{p,pos}}
const psB=v=>v===true||/^\$?true$|^1$/i.test(String(v));
const psL=v=>String(v).split(',').map(s=>s.trim().replace(/^["']|["']$/g,'')).filter(Boolean);
const psErr=m=>{throw new Error(m)};
const psIP=s=>/^(\d{1,3}\.){3}\d{1,3}$/.test(String(s))&&String(s).split('.').every(n=>+n<256);
function psUser(S,id){if(!id||id===true)psErr("Cannot validate argument on parameter 'Identity'. The argument is null or empty.");const s=String(id),cn=(s.match(/^CN=([^,]+)/i)||[])[1];
 const x=S.users.find(y=>y.u.toLowerCase()===s.toLowerCase()||y.name.toLowerCase()===(cn||s).toLowerCase());if(!x)psErr("Cannot find an object with identity: '"+s+"' under: '"+DNX+"'.");return x}
function psGroup(id){if(!id||id===true)psErr("Cannot validate argument on parameter 'Identity'. The argument is null or empty.");const g=GROUPS.find(g=>g.toLowerCase()===String(id).toLowerCase());if(!g)psErr("Cannot find an object with identity: '"+id+"' under: '"+DNX+"'.");return g}
function psOU(path){const m=String(path).match(/OU=([^,]+)/i),n=m?m[1]:String(path),o=OUS.find(o=>o.toLowerCase()===n.toLowerCase());if(!o)psErr('Directory object not found: '+path);return o}
const psDN=x=>'CN='+x.name+',OU='+x.ou+','+DNX;
function psTable(cols,rows){if(!rows.length)return'';const w=cols.map((c,i)=>Math.max(c.length,...rows.map(r=>String(r[i]).length)));const ln=r=>r.map((v,i)=>String(v).padEnd(w[i])).join(' ').trimEnd();return[ln(cols),ln(w.map(n=>'-'.repeat(n))),...rows.map(ln)].join('\n')}
function psGpos(S,x){const applied=[],denied=[];S.gpos.forEach(g=>{if(!(g.links.includes(x.ou)||g.links.includes(DOM)))return;(g.filter.length&&!g.filter.some(f=>x.groups.includes(f))?denied:applied).push(g.name)});return{applied,denied}}
function psLive(S){const s=new Set(['10.20.10.1','10.20.40.1','10.20.10.5','10.20.10.6','10.20.10.10','10.20.10.30','10.20.10.12','1.1.1.1','8.8.8.8']);S.printers.forEach(p=>s.add(p.ip));S.pcs.forEach((p,i)=>{if(p.adapter==='dhcp'&&!p.isolated)s.add('10.20.10.'+(81+i))});return s}
function psResolve(S,name,pc){name=String(name).toLowerCase();if(psIP(name))return name;const internal=name.endsWith(DOM)||!name.includes('.');
 if(pc&&(pc.adapter!=='dhcp'||pc.isolated))return null;if(internal&&pc&&pc.dns!=='auto')return null;if(!internal)return'93.184.216.34';
 const short=name.replace('.'+DOM,'');if(short===DOM)return'10.20.10.5';const r=S.dns.find(x=>x.name===short);if(r)return r.data;const i=S.pcs.findIndex(p=>p.name.toLowerCase()===short);return i>=0&&S.pcs[i].domain===DOM?'10.20.10.'+(81+i):null}
function psReach(S,pc,ip){if(pc&&(pc.adapter!=='dhcp'||pc.isolated))return false;return psLive(S).has(ip)||!ip.startsWith('10.')&&!ip.startsWith('192.168.')}
const psPc=c=>PC(c.S,c.sess.host);
const psNeedPc=c=>psPc(c)||psErr('This command acts on a workstation. Open a remote session first: Enter-PSSession -ComputerName <PC name>');
function psShowUser(x,full){let o='DistinguishedName : '+psDN(x)+'\nEnabled           : '+(x.enabled?'True':'False')+'\nName              : '+x.name+'\nObjectClass       : user\nSamAccountName    : '+x.u+'\nUserPrincipalName : '+x.u+'@'+DOM;
 if(full)o+='\nLockedOut             : '+(x.locked?'True':'False')+'\nPasswordNeverExpires  : '+(x.neverExpires?'True':'False')+'\nTitle                 : '+x.title+'\nManager               : '+(x.manager||'')+'\nMemberOf              : {'+x.groups.join(', ')+'}';return o}
const PSC={
 'get-command':()=>'Supported in this simulated shell:\n'+Object.keys(PSC).sort().join(', '),
 'clear-host':()=>'\f',hostname:c=>c.sess.host,whoami:()=>'tidewater\\helpdesk.you',
 'enter-pssession':c=>{const n=String(c.p.computername||c.pos[0]||'').toUpperCase();if(n==='TW-DC1'){c.sess.host='TW-DC1';return''}const pc=PC(c.S,n);if(!pc)psErr('Connecting to remote server '+n+' failed: the computer name cannot be resolved.');c.sess.host=pc.name;return''},
 'exit-pssession':c=>{c.sess.host='TW-DC1';return''},
 'get-aduser':c=>{const S=c.S;if(c.p.filter!==undefined){let l=S.users;const f=String(c.p.filter);let m;if((m=f.match(/enabled\s+-eq\s+\$?(true|false)/i)))l=l.filter(x=>x.enabled===(m[1].toLowerCase()==='true'));else if((m=f.match(/(name|samaccountname)\s+-like\s+['"]?\*?([^*'"]*)/i)))l=l.filter(x=>(x.name+' '+x.u).toLowerCase().includes(m[2].toLowerCase()));
   if(c.p.searchbase){const o=psOU(c.p.searchbase);l=l.filter(x=>x.ou===o)}return psTable(['Name','SamAccountName','Enabled','OU'],l.map(x=>[x.name,x.u,x.enabled?'True':'False',x.ou]))}
  return psShowUser(psUser(S,c.p.identity||c.pos[0]),!!c.p.properties)},
 'search-adaccount':c=>{const S=c.S;let l;if(c.p.lockedout)l=S.users.filter(x=>x.locked);else if(c.p.accountdisabled)l=S.users.filter(x=>!x.enabled);else psErr('Parameter set cannot be resolved. Use -LockedOut or -AccountDisabled.');
  if(c.pipe==='unlock-adaccount'){l.forEach(x=>x.locked=false);return''}return psTable(['Name','SamAccountName','LockedOut','Enabled'],l.map(x=>[x.name,x.u,x.locked?'True':'False',x.enabled?'True':'False']))},
 'unlock-adaccount':c=>{psUser(c.S,c.p.identity||c.pos[0]).locked=false;return''},
 'disable-adaccount':c=>{psUser(c.S,c.p.identity||c.pos[0]).enabled=false;return''},
 'enable-adaccount':c=>{psUser(c.S,c.p.identity||c.pos[0]).enabled=true;return''},
 'set-adaccountpassword':c=>{const x=psUser(c.S,c.p.identity||c.pos[0]);if(!c.p.reset)psErr('Use -Reset to set a new password without knowing the old one.');const pw=c.p.newpassword;if(pw===undefined||pw===true)psErr('Supply -NewPassword (ConvertTo-SecureString "…" -AsPlainText -Force)');if(String(pw).length<12)psErr('The password does not meet the length, complexity, or history requirement of the domain.');x.pwdReset=true;return''},
 'set-aduser':c=>{const x=psUser(c.S,c.p.identity||c.pos[0]),p=c.p;if(p.changepasswordatlogon!==undefined)x.mustChange=psB(p.changepasswordatlogon);if(p.passwordneverexpires!==undefined)x.neverExpires=psB(p.passwordneverexpires);if(p.enabled!==undefined)x.enabled=psB(p.enabled);if(p.title!==undefined)x.title=String(p.title);if(p.manager!==undefined)x.manager=p.manager==='$null'?'':psUser(c.S,p.manager).u;return''},
 'new-aduser':c=>{const p=c.p,nm=String(p.name||c.pos[0]||'').split(' ');const r=A.create(c.S,{first:p.givenname||nm[0],last:p.surname||nm.slice(1).join(' '),u:p.samaccountname,ou:p.path?psOU(p.path):'Admin',groups:[],must:p.changepasswordatlogon===undefined?false:psB(p.changepasswordatlogon)});if(typeof r==='string')psErr(r);if(p.enabled===undefined||!psB(p.enabled)||!p.accountpassword)r.enabled=!!(p.accountpassword&&p.enabled!==undefined&&psB(p.enabled));return''},
 'remove-aduser':c=>{const x=psUser(c.S,c.p.identity||c.pos[0]);c.S.users=c.S.users.filter(y=>y!==x);delete c.S.mail.boxes[x.u];return''},
 'move-adobject':c=>{const x=psUser(c.S,c.p.identity||c.pos[0]);if(!c.p.targetpath)psErr('Supply -TargetPath "OU=…,'+DNX+'"');x.ou=psOU(c.p.targetpath);return''},
 'add-adgroupmember':c=>{const g=psGroup(c.p.identity||c.pos[0]);const m=c.p.members||c.pos[1];if(!m||m===true)psErr('Supply -Members');psL(m).forEach(n=>{const x=psUser(c.S,n);if(!x.groups.includes(g))x.groups.push(g)});return''},
 'remove-adgroupmember':c=>{const g=psGroup(c.p.identity||c.pos[0]);const m=c.p.members||c.pos[1];if(!m||m===true)psErr('Supply -Members');psL(m).forEach(n=>{const x=psUser(c.S,n);x.groups=x.groups.filter(y=>y!==g)});return''},
 'get-adgroupmember':c=>{const g=psGroup(c.p.identity||c.pos[0]);return psTable(['name','SamAccountName','objectClass','Enabled'],c.S.users.filter(x=>x.groups.includes(g)).map(x=>[x.name,x.u,'user',x.enabled?'True':'False']))},
 'get-adprincipalgroupmembership':c=>psUser(c.S,c.p.identity||c.pos[0]).groups.map(g=>'name : '+g).join('\n')||'name : Domain Users',
 'get-adcomputer':c=>psTable(['Name','DNSHostName','Enabled'],c.S.pcs.filter(p=>p.domain===DOM).map(p=>[p.name,p.name.toLowerCase()+'.'+DOM,'True'])),
 'get-addomaincontroller':c=>psTable(['Name','IPv4Address','IsGlobalCatalog'],c.S.net.dcs.filter(d=>d.promoted).map(d=>[d.name,d.ip,'True'])),
 ipconfig:c=>{const pc=psPc(c),p=c.p;if(!pc)return'Ethernet adapter Ethernet:\n   IPv4 Address. . . . . . . . . . . : 10.20.10.5\n   Subnet Mask . . . . . . . . . . . : 255.255.255.0\n   Default Gateway . . . . . . . . . : 10.20.10.1'+(p.all?'\n   DHCP Enabled. . . . . . . . . . . : No\n   DNS Servers . . . . . . . . . . . : 127.0.0.1':'');
  if(p.renew&&pc.adapter!=='dhcp')return'The operation failed as no adapter is in the state permissible for this operation.';const st=pc.adapter!=='dhcp',i=c.S.pcs.indexOf(pc);
  return'Ethernet adapter Ethernet:\n   IPv4 Address. . . . . . . . . . . : '+(st?'192.168.50.20':'10.20.10.'+(81+i))+'\n   Subnet Mask . . . . . . . . . . . : 255.255.255.0\n   Default Gateway . . . . . . . . . : '+(st?'192.168.50.1':'10.20.10.1')+(p.all?'\n   DHCP Enabled. . . . . . . . . . . : '+(st?'No':'Yes')+'\n   DNS Servers . . . . . . . . . . . : '+(pc.dns==='auto'&&!st?c.S.net.scopes[0].dns.join(', '):'8.8.8.8'):'')},
 'set-netipinterface':c=>{const pc=psNeedPc(c);if(/enabled/i.test(String(c.p.dhcp)))pc.adapter='dhcp';else if(/disabled/i.test(String(c.p.dhcp)))pc.adapter='static';else psErr('Supply -Dhcp Enabled');return''},
 'set-dnsclientserveraddress':c=>{const pc=psNeedPc(c);if(c.p.resetserveraddresses)pc.dns='auto';else if(c.p.serveraddresses){const l=psL(c.p.serveraddresses);pc.dns=l.every(i=>c.S.net.dcs.some(d=>d.ip===i))?'auto':'public'}else psErr('Supply -ResetServerAddresses or -ServerAddresses');return''},
 ping:c=>{const t=c.pos[0];if(!t)psErr('Usage: ping <name or address>');const pc=psPc(c),ip=psResolve(c.S,t,pc);if(!ip)return'Ping request could not find host '+t+'. Please check the name and try again.';
  return'Pinging '+t+(ip===t?'':' ['+ip+']')+' with 32 bytes of data:\n'+(psReach(c.S,pc,ip)?'Reply from '+ip+': bytes=32 time=1ms TTL=128\nPackets: Sent = 4, Received = 4, Lost = 0 (0% loss)':(pc&&pc.adapter!=='dhcp'?'PING: transmit failed. General failure.':'Request timed out.')+'\nPackets: Sent = 4, Received = 0, Lost = 4 (100% loss)')},
 'test-netconnection':c=>{const t=c.p.computername||c.pos[0];if(!t)psErr('Supply -ComputerName');const pc=psPc(c),ip=psResolve(c.S,t,pc);return'ComputerName     : '+t+'\nRemoteAddress    : '+(ip||'')+'\nPingSucceeded    : '+(ip&&psReach(c.S,pc,ip)?'True':'False')},
 'resolve-dnsname':c=>{const t=c.p.name||c.pos[0];if(!t||t===true)psErr('Supply -Name');const ip=psResolve(c.S,t,psPc(c));if(!ip)psErr(t+' : DNS name does not exist');return psTable(['Name','Type','TTL','IPAddress'],[[t,'A','3600',ip]])},
 nslookup:c=>{const t=c.pos[0];if(!t)psErr('Usage: nslookup <name>');const pc=psPc(c),ip=psResolve(c.S,t,pc),srv=pc&&pc.dns!=='auto'?'dns.google\nAddress:  8.8.8.8':'tw-dc1.'+DOM+'\nAddress:  10.20.10.5';return'Server:  '+srv+'\n\n'+(ip?'Name:    '+t+'\nAddress:  '+ip:'*** '+srv.split('\n')[0]+" can't find "+t+': Non-existent domain')},
 gpresult:c=>{const pc=psPc(c),un=c.p.user&&c.p.user!==true?c.p.user:pc&&pc.user;if(!un)psErr('Supply /user <name>, or run it in a session on the user\'s PC.');const x=psUser(c.S,un),g=psGpos(c.S,x);
  return'RSOP data for TIDEWATER\\'+x.u+'\nCN='+x.name+',OU='+x.ou+','+DNX+'\n\nApplied Group Policy Objects\n-----------------------------\n    '+(g.applied.join('\n    ')||'N/A')+(g.denied.length?'\n\nThe following GPOs were not applied because they were filtered out\n-------------------------------------------------------------------\n'+g.denied.map(n=>'    '+n+'\n        Filtering:  Denied (Security)').join('\n'):'')+'\n\nThe user is a part of the following security groups\n---------------------------------------------------\n    Domain Users\n    '+x.groups.join('\n    ')},
 gpupdate:()=>'Updating policy...\n\nComputer Policy update has completed successfully.\nUser Policy update has completed successfully.',
 sfc:c=>{const pc=psPc(c);if(c.p.scannow)return pc?A.sfc(pc):'Windows Resource Protection did not find any integrity violations.';if(c.p.verifyonly)return pc&&pc.corrupt?'Windows Resource Protection found integrity violations.':'Windows Resource Protection did not find any integrity violations.';psErr('Usage: sfc /scannow or sfc /verifyonly')},
 cleanmgr:c=>A.cleanup(psNeedPc(c)),
 'get-process':c=>{const pc=psPc(c);const l=pc?pc.procs.filter(x=>!x.ended):[{n:'System',cpu:1},{n:'lsass.exe',cpu:1},{n:'dns.exe',cpu:1}];return psTable(['ProcessName','CPU(%)'],l.map(x=>[x.n.replace(/\.exe$/,''),x.cpu]))+(pc?'\n\nDisk C: '+pc.diskFree+'% free':'')},
 'stop-process':c=>{const pc=psNeedPc(c),n=String(c.p.name||c.pos[0]||'').toLowerCase().replace(/\.exe$/,'');const x=pc.procs.find(y=>!y.ended&&y.n.toLowerCase().replace(/\.exe$/,'')===n);if(!x)psErr('Cannot find a process with the name "'+n+'".');x.ended=true;if(x.critical){pc.crashed=true;return'The remote session ended: '+pc.name+' stopped responding (blue screen).'}return''},
 'get-service':c=>{const n=c.p.name||c.pos[0]||'Spooler';return psTable(['Status','Name','DisplayName'],[[/spool/i.test(n)?(c.S.printers.some(p=>p.spooler!=='running')?'Stopped':'Running'):'Running',n,/spool/i.test(n)?'Print Spooler':n]])},
 'restart-service':c=>{c.S.printers.forEach(p=>p.spooler='running');return''},
 'get-printer':c=>psTable(['Name','PortName','PrinterStatus'],c.S.printers.map(p=>[p.name,'IP_'+p.portIp,p.queue.length?'Error':'Normal'])),
 'get-printerport':c=>psTable(['Name','PrinterHostAddress'],[...c.S.printers.map(p=>['IP_'+p.portIp,p.portIp]),...Object.entries(c.S.flags.ports||{})]),
 'add-printerport':c=>{const n=c.p.name,a=c.p.printerhostaddress;if(!n||!a||!psIP(a))psErr('Supply -Name and -PrinterHostAddress <IPv4>');(c.S.flags.ports=c.S.flags.ports||{})[n]=a;return''},
 'set-printer':c=>{const pr=PR(c.S,String(c.p.name||c.pos[0]||'').toUpperCase());if(!pr)psErr('The specified printer was not found.');const pn=String(c.p.portname||'');const ip=(c.S.flags.ports||{})[pn]||(pn==='IP_'+pr.portIp?pr.portIp:null);if(!ip)psErr('The specified port does not exist. Create it first with Add-PrinterPort.');pr.portIp=ip;return''},
 'get-printjob':c=>{const pr=PR(c.S,String(c.p.printername||c.pos[0]||'').toUpperCase());if(!pr)psErr('The specified printer was not found.');if(c.pipe==='remove-printjob'){pr.queue=[];return''}return psTable(['Id','DocumentName','JobStatus'],pr.queue.map((j,i)=>[i+1,j.doc,'Error']))},
 'remove-printjob':c=>{const pr=PR(c.S,String(c.p.printername||c.pos[0]||'').toUpperCase());if(!pr)psErr('The specified printer was not found.');if(c.p.id)pr.queue.splice(+c.p.id-1,1);else pr.queue=[];return''},
 'get-dnsserverresourcerecord':c=>psTable(['HostName','RecordType','RecordData'],[['@','NS','tw-dc1.'+DOM+'.'],['@','SOA','[1][tw-dc1.'+DOM+'.]'],...c.S.dns.map(r=>[r.name,'A',r.data])]),
 'add-dnsserverresourcerecorda':c=>{const n=String(c.p.name||'').toLowerCase(),ip=c.p.ipv4address;if(!n||!psIP(ip))psErr('Supply -Name, -ZoneName and -IPv4Address');if(c.S.dns.some(r=>r.name===n&&r.data===ip))psErr('Failed to create resource record '+n+' in zone '+DOM+': the record already exists.');c.S.dns.push({name:n,data:ip});return''},
 'remove-dnsserverresourcerecord':c=>{const n=String(c.p.name||'').toLowerCase(),b=c.S.dns.length;c.S.dns=c.S.dns.filter(r=>!(r.name===n&&(!c.p.recorddata||r.data===c.p.recorddata)));if(c.S.dns.length===b)psErr('Failed to get '+n+' record in '+DOM+' zone.');return''},
 'get-dhcpserverv4scope':c=>psTable(['ScopeId','Name','StartRange','EndRange','State'],c.S.net.scopes.map(s=>[s.net.split('/')[0],s.name,s.start,s.end,'Active'])),
 'get-dhcpserverv4optionvalue':c=>{const s=psScope(c);return psTable(['OptionId','Name','Value'],[[3,'Router','{'+s.gw+'}'],[6,'DNS Servers','{'+s.dns.join(', ')+'}'],[15,'DNS Domain Name','{'+DOM+'}']])},
 'set-dhcpserverv4optionvalue':c=>{const s=psScope(c);if(c.p.router){if(!psIP(c.p.router))psErr('Invalid -Router address');s.gw=c.p.router}if(c.p.dnsserver){const l=psL(c.p.dnsserver);if(!l.every(psIP))psErr('Invalid -DnsServer address');s.dns=l}return''},
 'set-dhcpserverv4scope':c=>{const s=psScope(c);for(const k of['startrange','endrange'])if(c.p[k]&&!psIP(c.p[k]))psErr('Invalid address');if(c.p.startrange)s.start=c.p.startrange;if(c.p.endrange)s.end=c.p.endrange;return''},
 'get-winevent':c=>{const log=String(c.p.logname||c.pos[0]||'Security').toLowerCase();let l=c.S.ev.filter(e=>e.log.toLowerCase()===log);if(c.p.maxevents)l=l.slice(-(+c.p.maxevents));return psTable(['TimeCreated','Id','LevelDisplayName','Message'],l.map(e=>[e.t,e.id,e.lvl,e.msg.split('\n').join(' | ')]))||'No events were found that match the specified selection criteria.'},
 'get-gpo':c=>psTable(['DisplayName','GpoStatus','Links'],c.S.gpos.map(g=>[g.name,'AllSettingsEnabled',g.links.join(', ')||'(none)'])),
 'get-gpinheritance':c=>{const o=psGpTarget(c.p.target||c.pos[0]);return'Name     : '+o+'\nGpoLinks : {'+c.S.gpos.filter(g=>g.links.includes(o)).map(g=>g.name).join(', ')+'}'},
 'new-gplink':c=>{const g=psGpo(c),o=psGpTarget(c.p.target);if(g.links.includes(o))psErr('The GPO named "'+g.name+'" is already linked to '+o+'.');g.links.push(o);return'GpoName : '+g.name+'\nTarget  : '+c.p.target+'\nEnabled : True'},
 'remove-gplink':c=>{const g=psGpo(c),o=psGpTarget(c.p.target);g.links=g.links.filter(l=>l!==o);return''},
 'add-computer':c=>{const pc=psNeedPc(c),r=A.join(c.S,pc,c.p.domainname||c.pos[0]);if(r!=='OK')psErr(r);if(c.p.restart){pc.restarted=true;c.sess.host='TW-DC1';return'WARNING: The changes will take effect after you restart the computer '+pc.name+'.\nRestarting... (remote session closed)'}return'WARNING: The changes will take effect after you restart the computer '+pc.name+'.'},
 'restart-computer':c=>{const pc=psNeedPc(c);pc.restarted=true;c.sess.host='TW-DC1';return'Restarting '+pc.name+'... (remote session closed)'},
 'import-csv':c=>c.S.csv?psTable(['First','Last','Username','OU'],c.S.csv.map(r=>[r.first,r.last,r.u,r.ou])):psErr('Could not find file.')
};
const PS_ALIAS={cls:'clear-host',clear:'clear-host',exit:'exit-pssession',help:'get-command','get-help':'get-command','get-eventlog':'get-winevent',tnc:'test-netconnection',gps:'get-process',kill:'stop-process'};
function psScope(c){const id=String(c.p.scopeid||c.pos[0]||'');const s=c.S.net.scopes.find(s=>s.net.split('/')[0]===id);if(!s)psErr('Supply -ScopeId. Scopes: '+c.S.net.scopes.map(s=>s.net.split('/')[0]).join(', '));return s}
function psGpo(c){const n=String(c.p.name||c.pos[0]||'').toLowerCase(),g=c.S.gpos.find(g=>g.name.toLowerCase()===n);if(!g)psErr('A GPO with that -Name was not found in the '+DOM+' domain.');return g}
function psGpTarget(t){if(!t||t===true)psErr('Supply -Target "OU=…,'+DNX+'"');const m=String(t).match(/OU=([^,]+)/i);if(!m)return DOM;const o=[...DEPT,'Servers'].find(o=>o.toLowerCase()===m[1].toLowerCase());if(!o)psErr('There is no such object on the server: '+t);return o}
function psRun(S,sess,line){line=String(line).trim();if(!line)return'';const parts=line.split('|').map(s=>s.trim()),tok=psTok(parts[0]);if(!tok.length)return'';
 const name=tok[0].toLowerCase(),a=psArgs(tok),pipe=(parts[1]||'').split(/\s+/)[0].toLowerCase(),f=PSC[name]||PSC[PS_ALIAS[name]];
 if(!f)return tok[0]+" : The term '"+tok[0]+"' is not recognized as the name of a cmdlet, function, script file, or operable program.\nType Get-Command to list what this simulated shell supports.";
 try{return f({p:a.p,pos:a.pos,S,sess,pipe})}catch(e){return tok[0]+' : '+e.message}}
