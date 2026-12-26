// colour theme: Light / Dark / Auto (follows the computer), remembered in this browser
(function(){const K='dash_theme',get=()=>{try{return localStorage.getItem(K)||'auto'}catch(e){return 'auto'}};
 const apply=t=>{const r=document.documentElement;if(t==='light'||t==='dark')r.setAttribute('data-theme',t);else r.removeAttribute('data-theme');document.querySelectorAll('#thm button').forEach(b=>b.classList.toggle('on',b.dataset.t===t))};
 apply(get());document.querySelectorAll('#thm button').forEach(b=>b.onclick=()=>{try{localStorage.setItem(K,b.dataset.t)}catch(e){}apply(b.dataset.t)})})();

const OPT={Vertical:['Online gambling','Symmetric','Stake','AI girlfriend','ED','Trading','Agency Budget'],'Account Type':['Company','Agency'],'Agency Partner':['Own accounts','InMobi','ProfitLobby'],'Account Status':['Active','Suspended','Requested','Not Created','Appealed'],'Detailed Status':['Verified','Final Suspension','Not Started','Ready to Launch','Setup in Progress','Running','Paused','Verification Pending','Action Required'],'License Status':['Without License','License Obtained','Apply for License','License Denied','Final Suspension'],Transferred:['Yes','No','Preparing','Onboarding','Bid. Media Buying'],Owner:['Ughur','Sanan','Gurban','Vugar','Sabina','Pasha','Rauf','Zekeriyya','Jale','Fexri','Saida','Kubilay','Revan','Aghababa','Mehemmed','Tahir','Elnur','Maria','Ulvi'],Ante_POD_Owner:['Aghababa','Sabuhi','Vagif','Pasha','Emre','Zakir','Orkhan Yuzbashov'],GEO:['UK','Denmark','Finland','Estonia','France','Czech Republic','Germany','Ireland','Norway','Portugal','Canada','US','Austria','Italy'],VAT:['TRUE','FALSE']};
let COLS=['Month','Account ID','Account Alias','Vertical','Account Type','Agency Partner','Account Status','Detailed Status','License Status','Status GEO','Transferred','Owner','Transferred Date','Transfer Stage Date','Account Stopped Time','Ante_POD_Owner','GEO','Website 1','Website 2','Website 3','Website 4','VAT','Final Shutdown Checklist'];
const optsFor=c=>OPT[c]?[...new Set([...OPT[c],...rows.map(x=>x[c]).filter(Boolean)])]:null;
const DDO=c=>c==='Month'?monthList().slice(1):optsFor(c);
const today=()=>new Date().toLocaleDateString('en-CA');
function link(x,c,v){if(c==='Transferred'){const a=v==='Yes'?today():'',b=(v==='Preparing'||v==='Onboarding')?today():'';x['Transferred Date']=a;x['Transfer Stage Date']=b;return{'Transferred Date':a,'Transfer Stage Date':b}}if(c==='Account Status'){const val=v==='Suspended'?today():'';x['Account Stopped Time']=val;return{'Account Stopped Time':val}}}
// month list: every month from the current one back to Jan 2025, plus any other month found in the data (newest first)
const MN3=['Jan','Feb','Mar','Apr','May','Jun','Jul','Aug','Sep','Oct','Nov','Dec'];
const curMonth=()=>{const d=new Date();return MN3[d.getMonth()]+' '+d.getFullYear()};
const mKey=m=>{const x=String(m).match(/^([A-Za-z]{3}) (\d{4})$/);return x&&MN3.includes(x[1])?+x[2]*12+MN3.indexOf(x[1]):null};
function monthList(){const d=new Date(),set=new Set();for(let k=d.getFullYear()*12+d.getMonth();k>=2025*12;k--)set.add(MN3[k%12]+' '+Math.floor(k/12));
 try{rows.forEach(r=>{if(mKey(r.Month)!==null)set.add(r.Month)})}catch(e){}
 return ['All months',...[...set].sort((a,b)=>mKey(b)-mKey(a)),'No month']}
const AL=['Harbor Foods','Summit Bank','Lumen Health','Atlas Travel','Pixel Studio','Crest Retail','Nova Capital','Pulse Clinic','Voyage Co','Echo Media','Bright Mart','Ledger Trust','Wellspring','Skyline Tours'];
const ML=['Oct 2026','Sep 2026','Aug 2026','Jul 2026'];
const ST=[0,0,1,2,0,0,1,0,2,0,0,1,0,0];
const SEED=AL.map((a,i)=>{const r={_k:'r'+(i+1),n:i+1,Month:ML[i%4],'Account ID':'ACC-'+(1001+i),'Account Alias':a};Object.keys(OPT).forEach((k,j)=>{const o=OPT[k];r[k]=o[(i*(j+1)+j)%o.length]});r['Account Status']=OPT['Account Status'][ST[i]];r['Website 1']=a.toLowerCase().replace(/ /g,'')+'.com';return r});let rows=[],db=null;
function flash(t,ok){if(window.__denyUntil>Date.now()&&!ok)return;const s=$('#sv');s.textContent=t;s.style.background=ok?'var(--oks)':'var(--was)';s.style.color=ok?'var(--ok)':'var(--wa)'}
function save(x,c,v,ex){if(!db){flash('Not saved',0);return}flash('Saving…',0);db.collection('accounts').doc(x._k).update({[c]:v,...ex}).then(()=>flash('● Saved',1)).catch(()=>{flash('Not saved',0);toast('Could not save changes')})}

const S={month:'All months',q:'',sort:null,dir:1,fv:'All verticals',fs:'All statuses',fo:'All owners',ov:[]};
const $=s=>document.querySelector(s);let pp=null;
function closePop(){pp&&pp.remove();pp=null}
document.addEventListener('click',closePop);
// keep menus on screen: open upward when there is no room below, and scroll inside when needed
function placePop(p,r){const L=p.querySelector('.opts');const h=p.offsetHeight,below=innerHeight-r.bottom-12,above=r.top-12;
 if(h<=below){p.style.top=(r.bottom+4)+'px';return}
 if(above>=below){const room=Math.min(h,above);if(h>above&&L)L.style.maxHeight=Math.max(120,(L.offsetHeight-(h-above)))+'px';p.style.top=Math.max(8,r.top-4-p.offsetHeight)+'px'}
 else{if(L)L.style.maxHeight=Math.max(120,(L.offsetHeight-(h-below)))+'px';p.style.top=(r.bottom+4)+'px'}}
function dd(opts,val,cb,cls='',newLabel){const b=document.createElement('button');b.className='dd '+cls;b.innerHTML='<span>'+val+'</span>';b.onclick=e=>{e.stopPropagation();const was=pp;closePop();if(was&&was.b===b)return;const r=b.getBoundingClientRect();const p=document.createElement('div');p.className='pop';p.b=b;p.style.left=Math.max(8,Math.min(r.left,innerWidth-210))+'px';p.style.top=(r.bottom+4)+'px';p.style.minWidth=Math.max(r.width,190)+'px';p.innerHTML='<input placeholder="'+(newLabel?'Search or type a new one…':'Search…')+'"><div class="opts"></div>';const L=p.querySelector('.opts'),I=p.querySelector('input');const draw=()=>{L.innerHTML='';const q=I.value.trim();if(newLabel&&!q){const h=document.createElement('div');h.className='opt-hint';h.style.cssText='padding:6px 10px;font-size:12px;color:var(--mu);cursor:default';h.textContent='✎ Not in the list? Type the ID above, then click ＋ Use';L.append(h)}if(newLabel&&q&&!opts.some(o=>o.toLowerCase()===q.toLowerCase())){const d=document.createElement('div');d.className='opt';d.style.cssText='color:var(--pr);font-weight:600';d.textContent='＋ '+newLabel(q);d.onclick=()=>{b.firstChild.textContent=q;closePop();cb&&cb(q)};L.append(d)}opts.filter(o=>o.toLowerCase().includes(I.value.toLowerCase())).forEach(o=>{const d=document.createElement('div');d.className='opt'+(o===b.firstChild.textContent?' sel':'');d.textContent=o;d.onclick=()=>{b.firstChild.textContent=o;if(cls.includes('s-'))b.className='dd '+cls.split(' ')[0]+' s-'+o.toLowerCase();closePop();cb&&cb(o)};L.append(d)})};I.oninput=draw;I.onkeydown=e=>{if(e.key==='Enter'){const f=L.querySelector('.opt');if(f)f.click()}};p.onclick=e=>e.stopPropagation();draw();document.body.append(p);placePop(p,r);pp=p;I.focus()};return b}
function toast(t){if(window.__denyUntil>Date.now()&&!/^🔒/.test(t))return;if(/^🔒/.test(t))window.__denyUntil=Date.now()+1500;const d=document.createElement('div');d.className='toast';d.textContent=t;document.body.append(d);setTimeout(()=>d.remove(),1800)}

// month filter
function mfilter(){const w=$('#mdd');w.innerHTML='';w.append(dd(monthList(),S.month,v=>{S.month=v;render()}));}
const inMonth=r=>S.month==='All months'||r.Month===S.month;
const LIVE_DS=['verified','running','paused','action required','ready to launch'];
const isActive=x=>String(x['Account Status']||'').trim()==='Active'&&LIVE_DS.includes(String(x['Detailed Status']||'').trim().toLowerCase());
const isFinal=x=>String(x['Account Status']||'').trim()==='Suspended'&&String(x['Detailed Status']||'').trim().toLowerCase()==='final suspension';
const isSusRev=x=>String(x['Account Status']||'').trim()==='Suspended'&&!isFinal(x);
const isSetup=x=>String(x['Account Status']||'').trim()==='Active'&&!isActive(x);
S.df={};
const DFL={'Vertical':'No vertical','Account Status':'No status','Detailed Status':'No detailed status','License Status':'No license status','Agency Partner':'No partner'};
S.dx=null;
S.tr='all';const TRL={tr:'Transferred',own:'In our hands',will:'Will be transferred',bid:'Bid. Media Buying',none:'Not assigned'};
// Transferred sections: Yes / Preparing + Onboarding / Bid. Media Buying / Nope, No or empty
const trKind=x=>{const t=String(x.Transferred||'').trim().toLowerCase();return t==='yes'?'tr':(t==='preparing'||t==='onboarding')?'will':/media ?buying|^bid/.test(t)?'bid':(!t||t==='no'||t==='nope')?'none':'other'};
const trMatch=x=>S.tr==='all'||(S.tr==='own'?trKind(x)!=='tr':trKind(x)===S.tr);
const dfMatch=(x,skip)=>trMatch(x)&&(!S.dx||S.dx.t(x))&&Object.entries(S.df).every(([f,v])=>f===skip||String(x[f]||'')===v);
function setDX(l,t){S.dx=S.dx&&S.dx.l===l?null:{l,t};render()}
const isStub=x=>false; // card-request accounts are real rows in the Accounts tab here, so they count;
const dRows=skip=>rows.filter(x=>!isStub(x)&&inMonth(x)&&dfMatch(x,skip));
function toggleDF(f,v){if(S.df[f]===v)delete S.df[f];else S.df[f]=v;render()}
function drawDFB(){const e=Object.entries(S.df),h=(e.length||S.dx||S.tr!=='all')?'<span class="lbl" style="color:var(--pr)">Filtered</span>'+(S.tr!=='all'?`<button class="chp on" id="trc">${TRL[S.tr]}  ✕</button>`:'')+(S.dx?`<button class="chp on" id="dxc">${esc(S.dx.l)}  ✕</button>`:'')+e.map(([f,v])=>`<button class="chp on" data-f="${esc(f)}">${esc(f)}: ${esc(v||DFL[f])}  ✕</button>`).join('')+'<button class="chp" id="dfx">Clear all</button><span style="color:var(--mu);font-size:12.5px;margin-left:auto">Every number on this page follows these filters</span>':'';
 const b=$('#dfb');b.className=(e.length||S.dx||S.tr!=='all')?'dfb':'';b.innerHTML=h;b.querySelectorAll('[data-f]').forEach(x=>x.onclick=()=>{delete S.df[x.dataset.f];render()});const c=$('#dfx');if(c)c.onclick=()=>{S.df={};S.dx=null;S.tr='all';S.month='All months';render()};const tq=$('#trc');if(tq)tq.onclick=()=>{S.tr='all';render()};const d=$('#dxc');if(d)d.onclick=()=>{S.dx=null;render()}}
const SCOL={'Active':'var(--ok)','Suspended':'var(--no)','Requested':'var(--wa)','Not Created':'var(--mu)','Appealed':'var(--c6)','Verified':'var(--ok)','Running':'var(--ok)','Final Suspension':'var(--no)','Action Required':'var(--no)','Paused':'var(--wa)','Verification Pending':'var(--wa)','Ready to Launch':'var(--c2)','Setup in Progress':'var(--c1)','Not Started':'var(--mu)','License Obtained':'var(--ok)','Without License':'var(--mu)','Apply for License':'var(--wa)','License Denied':'var(--no)'};
function barList(el,f,grad){const r=dRows(f),vals=[...new Set([...(optsFor(f)||[]),...r.map(x=>String(x[f]||''))])].map(v=>[v,r.filter(x=>String(x[f]||'')===v).length]).filter(v=>v[1]||S.df[f]===v[0]).sort((a,b)=>b[1]-a[1]),mx=Math.max(1,...vals.map(v=>v[1])),sel=f in S.df;
 el.innerHTML=vals.length?vals.map(([v,k])=>`<button class="fbar bar${sel?(S.df[f]===v?' on':' dim'):''}" data-v="${esc(v)}" title="Filter the page by ${esc(f)}: ${esc(v||DFL[f])}"><span${v?'':' style="color:var(--mu);font-style:italic"'}>${esc(v||DFL[f])}</span><div class="bt"><i style="width:${k/mx*100}%;${grad?'':'background:'+(SCOL[v]||'var(--pr)')}"></i></div><b>${k}</b></button>`).join(''):'<p class="sub">No accounts.</p>';
 el.querySelectorAll('.fbar').forEach(b=>b.onclick=()=>toggleDF(f,b.dataset.v))}

// table card (one element, moved between views)
const tc=document.createElement('div');tc.className='card';
tc.innerHTML='<div class="chead"><h2>Account Records</h2><div class="tools"><button class="btn p" id="addbtn">+ Add account</button><input class="in" id="q" placeholder="Search accounts — a, b, c…" style="width:200px"><span id="fv"></span><span id="fs"></span><span id="fo"></span><button class="btn" id="clr">Clear</button><button class="btn" id="colt">All columns</button></div></div><div class="qf" id="addp" hidden style="align-items:center;background:var(--bg)"><input class="in" id="aid" placeholder="Account ID, e.g. ACC-1020" style="width:180px"><input class="in" id="aal" placeholder="Alias (optional, add later)" style="width:210px"><span id="aap"></span><span id="aag"></span><span id="aam"></span><button class="btn p" id="aok">Add account</button><button class="btn" id="acx">Cancel</button></div><div class="qf" id="qf"></div><div class="tw"><table class="clean"><thead><tr id="hr"></tr></thead><tbody id="tb"></tbody></table></div><div class="foot"><span id="cnt"></span><span><button class="btn" disabled>‹ Prev</button> <button class="btn" disabled>Next ›</button></span></div>';
const ESS=['Month','Account ID','Account Alias','Vertical','Agency Partner','Account Status','Detailed Status','License Status','Status GEO','Transferred','Owner','Ante_POD_Owner','GEO','Final Shutdown Checklist'];
const isWeb=c=>/^Website \d+$/.test(c),wIdx=x=>Object.keys(x).filter(c=>isWeb(c)&&String(x[c]||'').trim()).map(c=>+c.slice(8));
let WK=0;const COLS_PRE=COLS.slice(0,COLS.indexOf('Website 1'));
function syncCols(){const k=Math.max(1,...rows.flatMap(wIdx))+1;if(k!==WK){WK=k;COLS=[...COLS_PRE,...Array.from({length:k},(_,i)=>'Website '+(i+1)),'VAT','Final Shutdown Checklist'];buildHead()}}
S.all=false;S.qf='all';
const VC=()=>S.all?COLS:[...ESS,...COLS.filter(isWeb)];
const QF=[['all','All',()=>true],['plan','Planned transfer',x=>x.Transferred!=='Yes'],['stage','Preparing / Onboarding',x=>['Preparing','Onboarding'].includes(x.Transferred)],['exp','License denied',x=>x['License Status']==='License Denied'],['ina','Suspended',x=>x['Account Status']==='Suspended']];
function buildHead(){tc.querySelector('#hr').innerHTML=VC().map(c=>`<th data-c="${c}"${c==='Month'?' class="stk1"':c==='Account ID'?' class="stk2"':''}>${c}<span class="ar">⇅</span></th>`).join('');
tc.querySelectorAll('th').forEach(th=>th.onclick=()=>{const c=th.dataset.c;S.dir=S.sort===c?-S.dir:1;S.sort=c;render()})}
buildHead();
const AN={partner:'Northwind',geo:'',month:null};
// a new account gets only what was typed or picked in the form; the Owner is the person who adds it (changeable later)
function newAccount(id,al,partner,geo,month){const r={_k:'a'+Date.now(),n:Math.max(0,...rows.map(x=>x.n||0))+1,'Account ID':id};if(month)r.Month=month;if(al)r['Account Alias']=al;if(partner)r['Agency Partner']=partner;if(geo)r.GEO=geo;const me=MEU().name;if(me)r.Owner=me;
 if(db){const{_k,...d}=r;flash('Saving…',0);db.collection('accounts').doc(_k).set(d).then(()=>flash('● Saved',1)).catch(()=>{flash('Not saved',0);toast('Could not save')})}else{rows.push(r);render()}}
const ap=tc.querySelector('#addp');
tc.querySelector('#addbtn').onclick=()=>{if(!ap.hidden){ap.hidden=true;return}
 AN.partner='';AN.geo='';AN.month=CUR;
 [['#aap',OPT['Agency Partner'],'Agency Partner',v=>AN.partner=v,'Agency Partner'],['#aag',OPT.GEO,'GEO',v=>AN.geo=v,'GEO'],['#aam',monthList().slice(1),'Month',v=>AN.month=v,AN.month]].forEach(([sel,o,l,cb,val])=>{const w=tc.querySelector(sel);w.innerHTML='';w.append(dd(o,val,cb))});
 ap.hidden=false;tc.querySelector('#aid').focus()};
tc.querySelector('#acx').onclick=()=>{ap.hidden=true};
tc.querySelector('#aok').onclick=()=>{const id=tc.querySelector('#aid').value.trim(),al=tc.querySelector('#aal').value.trim();
 if(!id)return toast('Enter an Account ID');
 if(rows.some(x=>String(x['Account ID']).toLowerCase()===id.toLowerCase()))return toast('This Account ID already exists');
 newAccount(id,al,AN.partner,AN.geo,AN.month);tc.querySelector('#aid').value=tc.querySelector('#aal').value='';ap.hidden=true;
 S.month=AN.month;S.qf='all';S.pf=null;S.q='';tc.querySelector('#q').value='';render();toast('Account added')};
tc.querySelector('#colt').onclick=e=>{S.all=!S.all;e.target.textContent=S.all?'Essential columns':'All columns';buildHead();body()};
tc.querySelector('#q').oninput=e=>{S.q=e.target.value.toLowerCase();body()};
// vertical / status filters (rebuilt when the option lists change in Dropdown Settings)
function drawVSFilters(){const fv=tc.querySelector('#fv'),fs=tc.querySelector('#fs');fv.innerHTML='';fs.innerHTML='';
 fv.append(dd(['All verticals',...OPT.Vertical],S.fv,v=>{S.fv=v;body()}));fs.append(dd(['All statuses',...OPT['Account Status']],S.fs,v=>{S.fs=v;body()}))}
drawVSFilters();
function drawFO(){const w=tc.querySelector('#fo');if(!w)return;const own=[...new Set(rows.map(x=>String(x.Owner||'').trim()).filter(Boolean))].sort((a,b)=>a.localeCompare(b));const k=own.join('|')+'#'+S.fo;if(w.dataset.k===k)return;w.dataset.k=k;w.innerHTML='';const d=dd(['All owners',...(MEU().name?['My accounts']:[]),'No owner',...own],S.fo,v=>{S.fo=v;w.dataset.k='';body()});if(S.fo!=='All owners')d.classList.add('on');d.title='Filter by Owner';w.append(d)}
tc.querySelector('#clr').onclick=()=>{S.cf=null;S.df={};S.dx=null;S.tr='all';S.q='';S.fv='All verticals';S.fs='All statuses';S.fo='All owners';S.ov=[];S.qf='all';S.pf=null;tc.querySelector('#q').value='';tc.querySelector('#fv').firstChild.firstChild.textContent=S.fv;tc.querySelector('#fs').firstChild.firstChild.textContent=S.fs;tc.querySelector('#fo').dataset.k='';render()};
const ownMatch=x=>{if(S.fo==='All owners')return true;const ow=String(x.Owner||'').trim(),me=String(MEU().name||'').toLowerCase();return S.fo==='No owner'?!ow:S.fo==='My accounts'?!!me&&ow.toLowerCase()===me:ow===S.fo};
// ---------- Owner overview (Account Records): owner buttons + 3 cards; clicks filter the table ----------
const OVG=[['a','Active','act'],['s','Suspended','susp'],['q','Not created','not created']];
// three groups from Account Status: Suspended · Not created (Requested, Not Created, empty) · Active (everything else)
const ovSt=x=>String(x['Account Status']||'').trim(),ovDs=x=>String(x['Detailed Status']||'').trim();
const ovGrp=x=>{const st=ovSt(x).toLowerCase();if(st==='suspended')return's';if(!st||st==='requested'||st==='not created')return'q';return'a'};
const ovQk=x=>{const st=ovSt(x).toLowerCase();return st==='requested'?'Requested':st==='not created'?'Not Created':'Empty'};
const ovFin=x=>ovDs(x).toLowerCase()==='final suspension';
const ovGeo=x=>String(x['Status GEO']||'').split(/[,;/|]+/).map(g=>g.trim()).filter(Boolean);
// overview filters: [{c:card,l:label,fn,m:'inc'|'exc'}]. Same card: includes add up (OR). Different cards: all must match. Excludes always remove.
function ovPass(x,skip){const by={};S.ov.forEach(f=>{if(f.c!==skip)(by[f.c]=by[f.c]||[]).push(f)});
 return Object.values(by).every(fs=>{const inc=fs.filter(f=>f.m==='inc');if(inc.length&&!inc.some(f=>f.fn(x)))return false;return!fs.some(f=>f.m==='exc'&&f.fn(x))})}
function ovToggle(c,l,fn){const i=S.ov.findIndex(f=>f.c===c&&f.l===l);if(i<0)S.ov.push({c,l,fn,m:'inc'});else if(S.ov[i].m==='inc')S.ov[i]={c,l,fn,m:'exc'};else S.ov.splice(i,1);render()}
function renderOV(){const box=$('#ownov');if(!box)return;const inM=rows.filter(inMonth);
 let OPEN=false;try{OPEN=localStorage.getItem('ov_open')==='1'}catch(e){}
 if(!OPEN){// hidden (default): one slim line with the totals and a Show button
  const own=inM.filter(ownMatch).filter(x=>ovPass(x)),t={a:0,s:0,q:0};own.forEach(x=>t[ovGrp(x)]++);const n=own.length||1,sel=S.ov.length;
  box.innerHTML='<div class="ovcol"><b>▸ Owner overview</b><span class="mu">'+esc(S.fo)+' · '+own.length+' accounts</span><div class="ovbar ovmini">'+OVG.filter(([k])=>t[k]).map(([k])=>'<i class="g'+k+'" style="width:'+(100*t[k]/n).toFixed(1)+'%"></i>').join('')+'</div>'
   +'<span class="ovp pa">'+t.a+' active</span><span class="ovp ps">'+t.s+' suspended</span><span class="ovp pq">'+t.q+' not created</span>'
   +(sel?'<span class="ovp sel" title="Overview selections still filter the table">'+sel+' selection'+(sel>1?'s':'')+' active <a data-clr="1" title="Remove them">✕</a></span>':'')
   +'<button class="btn ovshow">Show ▾</button></div>';
  box.querySelector('.ovcol').onclick=e=>{if(e.target.closest('[data-clr]')){S.ov=[];render();return}try{localStorage.setItem('ov_open','1')}catch(x){}renderOV()};return}
 const cnt=new Map();inM.forEach(x=>{const o=String(x.Owner||'').trim();if(o)cnt.set(o,(cnt.get(o)||0)+1)});const none=inM.filter(x=>!String(x.Owner||'').trim()).length;
 const owners=[...cnt.entries()].sort((a,b)=>b[1]-a[1]||a[0].localeCompare(b[0]));
 const own=inM.filter(ownMatch),who=S.fo==='All owners'?'All owners':S.fo;let CUR='tile',base=own.filter(x=>ovPass(x,'tile'));const setC=c=>{CUR=c;base=own.filter(x=>ovPass(x,c))};
 const F=[];const reg=(l,fn)=>F.push({c:CUR,l,fn})-1;const on=i=>{const f=S.ov.find(o=>o.c===F[i].c&&o.l===F[i].l);return f?(f.m==='inc'?' on':' ex'):''};
 const btn=(v,l,n)=>'<button class="ovb'+(S.fo===v?' on':'')+'" data-o="'+esc(v)+'">'+esc(l)+' <small>'+n+'</small></button>';
 const seg=g=>{const t={a:0,s:0,q:0};g.forEach(x=>t[ovGrp(x)]++);return t};
 const bar=t=>{const n=t.a+t.s+t.q||1;return'<div class="ovbar">'+OVG.filter(([k])=>t[k]).map(([k])=>'<i class="g'+k+'" style="width:'+(100*t[k]/n).toFixed(1)+'%"></i>').join('')+'</div>'};
 const cnt2=(list,f)=>{const m=new Map();list.forEach(x=>{const k=f(x);m.set(k,(m.get(k)||0)+1)});return[...m.entries()].sort((a,b)=>b[1]-a[1])};
 // big tiles
 const tile=(g,cls,lbl,chips,extra)=>{const list=base.filter(x=>ovGrp(x)===g),i=reg(lbl,x=>ovGrp(x)===g);
  return'<div class="ovt '+cls+on(i)+'" data-i="'+i+'"><div class="h"><b>'+list.length+'</b><span>'+lbl+'</span></div><div class="s">'+chips(list).map(([k,n,fn])=>{const j=reg(lbl+' · '+k,x=>ovGrp(x)===g&&fn(x));return'<em class="'+on(j).trim()+'" data-i="'+j+'"><b>'+n+'</b> '+esc(k)+'</em>'}).join('')+(extra?extra(list):'')+'</div></div>'};
 const dsChips=list=>{const all=cnt2(list,x=>ovDs(x)||'No detailed status'),top=all.slice(0,4),rest=all.slice(4);const out=top.map(([k,n])=>[k,n,x=>(ovDs(x)||'No detailed status')===k]);
  if(rest.length){const ks=new Set(rest.map(r=>r[0]));out.push(['other',rest.reduce((a,r)=>a+r[1],0),x=>ks.has(ovDs(x)||'No detailed status')])}return out};
 const qChips=list=>['Requested','Not Created','Empty'].map(k=>[k,list.filter(x=>ovQk(x)===k).length,x=>ovQk(x)===k]).filter(r=>r[1]).map(([k,n,f])=>[k==='Empty'?'Empty status':k,n,f]);
 const qExtra=list=>{const d=cnt2(list.filter(x=>ovDs(x)),ovDs).slice(0,4);return d.length?'<span class="ovtd">Detailed: '+d.map(([k,n])=>n+' '+esc(k)).join(' · ')+'</span>':''};
 const tiles='<div class="ovtiles">'+tile('a','tA','Active',dsChips)+tile('s','tS','Suspended',dsChips)+tile('q','tQ','Not created',qChips,qExtra)+'</div>';
 // rows with sub-chips
 const row=(lbl,list,fn,extra)=>{const i=reg(lbl,fn),t=seg(list);
  const nums='<span class="ovn">'+OVG.filter(([k])=>t[k]).map(([k,gl,l])=>{const j=reg(lbl+' · '+gl,x=>fn(x)&&ovGrp(x)===k);return'<a data-i="'+j+'" class="t'+k+on(j)+'"><b>'+t[k]+'</b> '+l+'</a>'}).join(' · ')+'</span>';
  const sub=[];const sus=list.filter(x=>ovGrp(x)==='s'),fin=sus.filter(ovFin).length;
  if(fin){const j=reg(lbl+' · Final suspension',x=>fn(x)&&ovGrp(x)==='s'&&ovFin(x));sub.push('<em class="eS'+on(j)+'" data-i="'+j+'">Final suspension <b>'+fin+'</b></em>')}
  if(sus.length-fin){const j=reg(lbl+' · Other suspended',x=>fn(x)&&ovGrp(x)==='s'&&!ovFin(x));sub.push('<em class="eS'+on(j)+'" data-i="'+j+'">Other suspended <b>'+(sus.length-fin)+'</b></em>')}
  const q=list.filter(x=>ovGrp(x)==='q');['Requested','Not Created','Empty'].forEach(k=>{const n=q.filter(x=>ovQk(x)===k).length;if(n){const j=reg(lbl+' · '+k,x=>fn(x)&&ovGrp(x)==='q'&&ovQk(x)===k);sub.push('<em class="eQ'+on(j)+'" data-i="'+j+'">'+k+' <b>'+n+'</b></em>')}});
  return'<div class="ovr'+on(i)+'" data-i="'+i+'" title="Show these accounts in the table"><span class="k">'+esc(lbl)+'</span>'+bar(t)+nums+'<span class="v">'+list.length+'</span></div>'+(sub.length?'<div class="ovsub">'+sub.join('')+'</div>':'')+(extra||'')};
 const grp=(list,keyf)=>{const m=new Map();list.forEach(x=>{const k=keyf(x);if(!m.has(k))m.set(k,[]);m.get(k).push(x)});return[...m.entries()].sort((a,b)=>b[1].length-a[1].length)};
 const vk=x=>String(x.Vertical||'').trim()||'No vertical';
 setC('v');const nV=base.length;const vert=grp(base,vk).map(([k,l])=>row(k,l,x=>vk(x)===k)).join('');
 const TRN={tr:'Transferred',will:'Will be transferred',bid:'Bid. Media Buying',none:'Not assigned',other:'Other'};
 setC('t');const nT=base.length;const tr=['tr','will','bid','none','other'].map(k=>[k,base.filter(x=>trKind(x)===k)]).filter(([,l])=>l.length).map(([k,l])=>row(TRN[k],l,x=>trKind(x)===k)).join('');
 const lk=x=>String(x['License Status']||'').trim()||'No license status';
 setC('l');const nL=base.length;const lic=grp(base,lk).map(([k,l])=>{const gm=new Map();l.forEach(x=>ovGeo(x).forEach(g=>gm.set(g,(gm.get(g)||0)+1)));
  const chips=gm.size?'<div class="ovgeo">'+[...gm.entries()].sort((a,b)=>b[1]-a[1]).map(([g,n])=>{const i=reg(k+' · '+g,x=>lk(x)===k&&ovGeo(x).includes(g));return'<em class="'+on(i).trim()+'" data-i="'+i+'" title="Show these accounts">'+esc(g)+' <b>'+n+'</b></em>'}).join('')+'</div>':'';
  return row(k,l,x=>lk(x)===k,chips)}).join('');
 const card=(t,body,foot,n)=>'<div class="ovc"><div class="ovh"><span>'+t+' · <b>'+esc(who)+'</b></span><b>'+n+'</b></div>'+(body||'<div class="ovempty">No accounts</div>')+'<div class="ovf">'+foot+'</div></div>';
 // ---- monthly view (right side): same row style; Filtered = owner + selections, All = every account
 let MO=false,MALL=false;try{MO=localStorage.getItem('ov_month')==='1';MALL=localStorage.getItem('ov_month_all')==='1'}catch(e){}
 let mon='';if(MO){CUR='m';const mb=MALL?rows.slice():rows.filter(ownMatch).filter(x=>ovPass(x,'m'));base=mb;
  const mk=x=>String(x.Month||'').trim()||'No month',md=k=>{const d=Date.parse('1 '+k);return isNaN(d)?-1:d};
  const ms=[...new Set(mb.map(mk))].sort((a,b)=>md(b)-md(a));
  mon='<aside class="ovmon"><div class="ovmh"><b>📅 Monthly view</b><span class="ovseg"><span data-ma="0" class="'+(MALL?'':'on')+'" title="Follows the owner and your selections">Filtered</span><span data-ma="1" class="'+(MALL?'on':'')+'" title="Every account, no filters">All</span></span><button class="ovmx" title="Close">✕</button></div>'
   +'<div class="ovmsub">'+mb.length+' accounts'+(MALL?' · all accounts':(S.fo!=='All owners'?' · '+esc(S.fo):'')+(S.ov.filter(f=>f.c!=='m').length?' · '+S.ov.filter(f=>f.c!=='m').length+' selection'+(S.ov.filter(f=>f.c!=='m').length>1?'s':''):''))+'</div>'
   +ms.map(k=>row(k,mb.filter(x=>mk(x)===k),x=>mk(x)===k)).join('')+'</aside>'}
 box.innerHTML='<div class="ovtop"><h3><button class="ovhide" title="Hide the overview">▾</button> Owner overview</h3><span class="ovlg"><span><i class="ga"></i>Active</span><span><i class="gs"></i>Suspended</span><span><i class="gq"></i>Not created (Requested, Not Created, empty)</span></span><span class="ovhint">Follows the Month filter · click = include ✓ · click again = exclude ✕ · third click = off · selections combine and filter every card and the table</span></div>'
  +'<div class="ovbtns"><span class="lab">Owner</span>'+btn('All owners','All owners',inM.length)+owners.map(([o,n])=>btn(o,o,n)).join('')+(none?btn('No owner','No owner',none):'')+'</div>'
  +tiles+'<div class="ovg">'+card('By vertical',vert,'',nV)+card('By transferred',tr,'',nT)+card('By license status · Status GEO',lic,'',nL)+'</div>';
 box.innerHTML='<div class="ovwrap'+(MO?' mo':'')+'"><div class="ovmain">'+box.innerHTML+'</div>'+(MO?mon:'<button class="ovtab" title="Open the monthly view">📅 Monthly</button>')+'</div>';
 box.querySelectorAll('.ovb').forEach(b=>b.onclick=()=>{S.fo=b.dataset.o;const w=tc.querySelector('#fo');if(w)w.dataset.k='';render()});
 box.querySelectorAll('[data-i]').forEach(el=>el.onclick=e=>{e.stopPropagation();const f=F[+el.dataset.i];ovToggle(f.c,f.l,f.fn)});
 const sv=(k,v)=>{try{localStorage.setItem(k,v)}catch(e){}};
 const hb=box.querySelector('.ovhide');if(hb)hb.onclick=()=>{sv('ov_open','0');renderOV()};
 const hb2=document.createElement('button');hb2.className='btn ovhide2';hb2.textContent='Hide ▴';hb2.onclick=()=>{sv('ov_open','0');renderOV()};const tp=box.querySelector('.ovtop');if(tp)tp.append(hb2);
 const tb=box.querySelector('.ovtab');if(tb)tb.onclick=()=>{sv('ov_month','1');renderOV()};
 const mx=box.querySelector('.ovmx');if(mx)mx.onclick=()=>{sv('ov_month','0');renderOV()};
 box.querySelectorAll('[data-ma]').forEach(b=>b.onclick=()=>{sv('ov_month_all',b.dataset.ma);renderOV()})}
// Search: "a, b, c" finds rows matching any of the values
// a pasted link like "https://www.site.com/" or "[x](y)" is searched as "site.com"
const qNorm=x=>String(x).trim().replace(/^\[([^\]]+)\]\(.*\)$/,'$1').replace(/^https?:\/\//,'').replace(/^www\./,'').replace(/\/+$/,'').trim();
// pasting a list (one per line) into a search box turns it into "a, b, c"
document.addEventListener('paste',e=>{const i=e.target;if(!(i instanceof HTMLInputElement)||!/^search/i.test(i.placeholder||''))return;const t=(e.clipboardData||window.clipboardData).getData('text');if(!/[\r\n]/.test(t))return;e.preventDefault();const v=t.split(/[\r\n]+/).map(x=>x.trim()).filter(Boolean).join(', ');const a=i.selectionStart??i.value.length,b=i.selectionEnd??i.value.length;i.value=i.value.slice(0,a)+v+i.value.slice(b);i.dispatchEvent(new Event('input',{bubbles:true}))},true);
// which of the searched values match nothing at all
function qMiss(q,texts){const t=[...new Set(String(q||'').toLowerCase().split(/[,;\n\r\t]/).map(qNorm).filter(Boolean))];if(t.length<2)return[];const all=texts.join('\n').toLowerCase();return t.filter(x=>!all.includes(x))}
function qMissShow(el,miss,base){el.textContent=base;el.onclick=null;el.style.cursor='';el.title='';if(!miss.length)return;const b=document.createElement('b');b.style.cssText='color:var(--no);margin-left:6px;cursor:pointer';b.textContent='· '+miss.length+' not found ⧉';b.title='Not found: '+miss.join(', ')+'\n\nClick to copy the list';b.onclick=e=>{e.stopPropagation();navigator.clipboard.writeText(miss.join('\n')).then(()=>toast(miss.length+' not-found values copied'),()=>toast('Not found: '+miss.join(', ')))};el.appendChild(b)}
let QRc=['',/(?:)/];function QR(q){q=String(q||'').toLowerCase();if(QRc[0]===q)return QRc[1];const t=q.split(/[,;\n\r\t]/).map(qNorm).filter(Boolean);const r=t.length?new RegExp(t.map(x=>x.replace(/[.*+?^${}()|[\]\\]/g,'\\$&')).join('|')):/(?:)/;QRc=[q,r];return r}
function vis(){let r=rows.filter(x=>inMonth(x)&&dfMatch(x));if(S.cf)r=r.filter(S.cf.t);if(S.fv!=='All verticals')r=r.filter(x=>x.Vertical===S.fv);if(S.fs!=='All statuses')r=r.filter(x=>x['Account Status']===S.fs);if(S.fo!=='All owners')r=r.filter(ownMatch);if(S.ov.length)r=r.filter(x=>ovPass(x));if(S.qf!=='all')r=r.filter(QF.find(o=>o[0]===S.qf)[2]);if(S.pf)r=r.filter(x=>pfMatch(x,S.pf));if(S.q)r=r.filter(x=>COLS.map(c=>x[c]).join(' ').toLowerCase().match(QR(S.q)));if(S.sort)r=[...r].sort((a,b)=>String(a[S.sort]??'').localeCompare(String(b[S.sort]??''),undefined,{numeric:true})*S.dir);return r}
// one editor for a field, used by the table and by the side panel
const EMPTY='———';
const fieldLocked=c=>{const P=PERM();if(P.admin)return false;if(Array.isArray(P.deny)&&P.deny.includes(c))return true;return Array.isArray(P.fields)&&P.fields.length>0&&!P.fields.includes(c)};
function cellEl(x,c,inPanel){const td=document.createElement(inPanel?'div':'td');if(fieldLocked(c)){const v=x[c]||'—';td.innerHTML='<span class="lockc" title="You cannot change '+esc(c)+'. Ask a manager or admin.">🔒 '+esc(String(v))+'</span>';return td}if(DDO(c)){let B;B=dd([EMPTY,...DDO(c).filter(o=>o!==EMPTY)],x[c]||'Select…',v=>{if(v===EMPTY){v='';B.firstChild.textContent='Select…';if(c==='Account Status')B.className='dd c s-'}x[c]=v;save(x,c,v,link(x,c,v));stats();if(c==='Transferred'||c==='Account Status'||inPanel)afterEdit(x);if(c==='Account Status'||c==='Account code'){renderC();renderAttn()}},'c'+(c==='Account Status'?' s-'+(x[c]||'').toLowerCase():''));td.append(B)}else if(c.startsWith('Website')){const i=document.createElement('input');i.className='in ed';i.style.width='170px';i.placeholder='—';i.value=x[c]||'';const act=x[c]?actOf(x,c):'Active';if(act==='Killed Domain'){i.style.textDecoration='line-through';i.style.color='var(--no)';i.title='Domain killed on '+(x[c+' Cancelled']||'')}else if(act==='Review'){i.style.color='var(--wa)';i.title='Marked for review: should this domain be cancelled?'}i.oninput=()=>{x[c]=i.value};i.onchange=()=>{const v=i.value.trim();save(x,c,v);webToList(x,v);if(inPanel)afterEdit(x)};i.onkeydown=e=>{if(e.key==='Enter')i.blur()};
  const sp=document.createElement('span');sp.style.cssText='display:inline-flex;align-items:center;gap:4px';sp.append(i);
  if(x[c]){const kb=document.createElement('button');kb.className='cp';kb.style.marginLeft='0';
   if(act==='Killed Domain'){kb.textContent='✕';kb.disabled=true;kb.title='Domain killed';kb.style.color='var(--no)'}
   else{const rev=act==='Review';kb.textContent=rev?'⊘':'●';kb.className='cp wsig '+(rev?'kill':'live');
    kb.title=rev?'Marked to be killed (confirm in Website Accounts). Click for options':'Active. Click for options';
    kb.onclick=e=>{e.stopPropagation();const items=[];
     if(rev)items.push({ic:'●',col:'var(--ok)',t:'Keep active',d:'Remove the kill mark',fn:()=>{setAction(x,c,'Active');toast('Kept active')}});
     else items.push({ic:'⊘',col:'var(--no)',t:'Mark to kill',d:'Shows in Website Accounts for confirmation',fn:()=>{setAction(x,c,'Review');if(!Object.values(WS).some(w=>nrm(w.link)===nrm(x[c])))addW(x[c],x.GEO||'','','','',x['Account ID']);toast('Marked to be killed. Confirm it in Website Accounts')}});
     items.push({ic:'⊖',col:'var(--mu)',t:'Unattach from '+(x['Account ID']||'this account'),d:'The website stays in Website Accounts, with no account',fn:()=>unattachWeb(x,c)});
     actMenu(kb,items)}}
   sp.append(kb)}
  td.append(sp)}else if(c==='Transferred Date'||c==='Transfer Stage Date'||c==='Account Stopped Time'){const i=document.createElement('input');i.type='date';i.className='in ed';i.style.width='150px';i.value=x[c]||'';i.onchange=()=>{x[c]=i.value;save(x,c,i.value);if(inPanel)afterEdit(x)};td.append(i)}else if(c==='Status GEO'){td.append(geoInput(x,c))}else if(c==='Final Shutdown Checklist'){if(String(x[c]||'').trim())td.append(clBtn(x));else td.innerHTML='<span style="color:var(--mu)">—</span>'}else if(c==='Account ID'||c==='Account Alias'){const i=document.createElement('input');i.className='in ed'+(c==='Account ID'?' id':'');i.value=x[c]||'';i.placeholder=c==='Account Alias'?'Add alias':'';i.title='Click to edit';i.oninput=()=>{x[c]=i.value};i.onchange=()=>{save(x,c,i.value);if(inPanel)afterEdit(x)};i.onkeydown=e=>{if(e.key==='Enter')i.blur()};td.append(i)}else td.textContent=x[c]??'';return td}
// ---------- side panel: click an Account ID to see and edit every field ----------
const RP={k:null};
const RPG=[['Account',['Account ID','Account Alias','Month','Vertical','Account Type','Agency Partner']],['Status',['Account Status','Detailed Status','Account Stopped Time','Final Shutdown Checklist']],['Ownership & transfer',['Owner','Ante_POD_Owner','Transferred','Transfer Stage Date','Transferred Date']],['License',['License Status','Status GEO','GEO','VAT']]];
function rpEl(){let p=document.getElementById('rp');if(p)return p;p=document.createElement('aside');p.id='rp';p.setAttribute('aria-label','Account fields');document.body.append(p);
 document.addEventListener('keydown',e=>{if(!RP.k)return;if(e.key==='Escape'&&!pp&&!(document.activeElement&&document.activeElement.closest('#acm')))closeRP()});return p}
const rpRow=()=>rows.find(r=>r._k===RP.k);
function openRP(x){RP.k=x._k;document.body.classList.add('rpon');drawRP();tc.querySelectorAll('#tb tr').forEach(t=>t.classList.toggle('sel',t.dataset.k===x._k));
 const t=tc.querySelector('#tb tr.sel');if(t){const r=t.getBoundingClientRect();if(r.top<80||r.bottom>innerHeight-20)t.scrollIntoView({block:'center'})}}
function closeRP(){RP.k=null;document.body.classList.remove('rpon');const p=document.getElementById('rp');if(p)p.innerHTML='';tc.querySelectorAll('#tb tr.sel').forEach(t=>t.classList.remove('sel'))}
function rpStep(d){const v=vis(),i=v.findIndex(r=>r._k===RP.k);const n=v[i+d];if(n)openRP(n)}
function rpHead(x){const st=x['Account Status']||'';return '<div class="rph"><div class="rpt"><div class="rpid">'+esc(x['Account ID']||'(no ID)')+'</div><div class="rps">'+esc([x['Account Alias']||'No alias',x['Agency Partner']].filter(Boolean).join(' · '))+'</div></div>'
 +'<div class="rpn"><span class="rpd"></span><button class="btn" data-a="prev" title="Previous account in the table (↑)">↑</button><button class="btn" data-a="next" title="Next account in the table (↓)">↓</button><button class="btn" data-a="x" title="Close (Esc)">✕</button></div></div>'
 +'<div class="rpb"><span class="pl '+(st==='Active'?'ok':st==='Suspended'?'no':st==='Requested'?'wa':'mu')+'">'+esc(st||'No status')+'</span>'+(x['Detailed Status']?'<span class="pl mu">'+esc(x['Detailed Status'])+'</span>':'')+(x.Transferred&&x.Transferred!=='No'?'<span class="pl">'+esc('Transferred: '+x.Transferred)+'</span>':'')+'</div>'}
function drawRP(){const x=rpRow(),p=rpEl();if(!x){closeRP();return}
 const ro=!canEdAcc();p.classList.toggle('ro',ro);
 const used=new Set(RPG.flatMap(g=>g[1]));const webs=COLS.filter(isWeb),filled=webs.filter(c=>String(x[c]||'').trim());
 const webShow=filled.length<webs.length?[...filled,webs.find(c=>!String(x[c]||'').trim())]:filled;
 const other=COLS.filter(c=>!used.has(c)&&!isWeb(c));
 const groups=[...RPG.map(([t,f])=>[t,f.filter(c=>COLS.includes(c)||c==='Account Type')]),['Websites',webShow],...(other.length?[['Other',other]]:[])];
 p.innerHTML='<div class="rphw"></div><div class="rpbody"></div>'+(ro?'<div class="rpro">👁 View only</div>':'');
 const H=p.querySelector('.rphw');H.innerHTML=rpHead(x);H.querySelector('.rpd').append(detBtn(x));
 H.querySelectorAll('[data-a]').forEach(b=>b.onclick=()=>{const a=b.dataset.a;if(a==='x')closeRP();else rpStep(a==='prev'?-1:1)});
 const B=p.querySelector('.rpbody');
 groups.forEach(([t,f])=>{if(!f.length)return;const g=document.createElement('section');g.className='rpg';g.innerHTML='<h4>'+esc(t)+(t==='Websites'?' <small>'+filled.length+'</small>':'')+'</h4>';
  f.forEach(c=>{const r=document.createElement('div');r.className='rpf';const l=document.createElement('label');l.textContent=c==='Ante_POD_Owner'?'POD owner':c;const v=cellEl(x,c,true);v.className='pv';r.append(l,v);g.append(r)});B.append(g)})}
function afterEdit(x){body();if(RP.k&&RP.k===x._k){const p=document.getElementById('rp');const H=p&&p.querySelector('.rphw');if(H){H.innerHTML=rpHead(x);H.querySelector('.rpd').append(detBtn(x));H.querySelectorAll('[data-a]').forEach(b=>b.onclick=()=>{const a=b.dataset.a;if(a==='x')closeRP();else rpStep(a==='prev'?-1:1)})}}}
// ↑ / ↓ move through accounts while the panel is open (not while typing)
document.addEventListener('keydown',e=>{if(!RP.k||pp)return;const a=document.activeElement;if(a&&(/INPUT|TEXTAREA|SELECT/.test(a.tagName)||a.closest('#acm')))return;if(e.key==='ArrowDown'){e.preventDefault();rpStep(1)}if(e.key==='ArrowUp'){e.preventDefault();rpStep(-1)}});
function body(){const r=vis(),tb=tc.querySelector('#tb');tb.innerHTML='';
 const base=rows.filter(x=>inMonth(x)&&dfMatch(x)),qf=tc.querySelector('#qf');qf.innerHTML='';
 if(S.tr!=='all'){const b=document.createElement('button');b.className='chp on';b.textContent=TRL[S.tr]+'  ✕';b.onclick=()=>{S.tr='all';render()};qf.append(b)}
 if(S.dx){const b=document.createElement('button');b.className='chp on';b.textContent=S.dx.l+'  ✕';b.onclick=()=>{S.dx=null;render()};qf.append(b)}
 S.ov.forEach(f=>{const b=document.createElement('button');b.className='chp on'+(f.m==='exc'?' chx':'');b.textContent=(f.m==='exc'?'Not: ':'')+f.l+'  ✕';b.title=f.m==='exc'?'Excluded. Click to remove':'Included. Click to remove';b.onclick=()=>{S.ov=S.ov.filter(o=>o!==f);render()};qf.append(b)});
 Object.entries(S.df).forEach(([f,v])=>{const b=document.createElement('button');b.className='chp on';b.textContent=f+': '+(v||DFL[f])+'  ✕';b.onclick=()=>{delete S.df[f];render()};qf.append(b)});
 QF.forEach(o=>{const b=document.createElement('button');b.className='chp'+(S.qf===o[0]?' on':'');b.innerHTML=o[1]+'<i>'+base.filter(o[2]).length+'</i>';b.onclick=()=>{S.qf=o[0];body()};qf.append(b)});
 if(S.cf){const b=document.createElement('button');b.className='chp on';b.textContent=S.cf.l+'  ✕';b.title='Clear this filter';b.onclick=()=>{S.cf=null;render()};qf.append(b)}
 if(S.pf){const b=document.createElement('button');b.className='chp on';b.textContent=pfLabel(S.pf)+'  ✕';b.title='Clear this filter';b.onclick=()=>{S.pf=null;render()};qf.append(b)}
 tc.querySelectorAll('th').forEach(th=>{const on=th.dataset.c===S.sort;th.classList.toggle('on',on);th.querySelector('.ar').textContent=on?(S.dir>0?'↑':'↓'):'⇅'});
 r.forEach(x=>{const tr=document.createElement('tr');tr.dataset.k=x._k;if(RP.k===x._k)tr.classList.add('sel');VC().forEach((c,ci)=>{let td;if(c==='Account ID'){td=document.createElement('td');const a=document.createElement('button');a.className='aid';a.textContent=x[c]||'(no ID)';a.title='Open all fields of this account';a.onclick=e=>{e.stopPropagation();openRP(x)};td.append(a,detBtn(x))}else td=cellEl(x,c,false);if(c==='Month')td.classList.add('stk1');if(c==='Account ID')td.classList.add('stk2');tr.append(td)});tb.append(tr)});
 if(!r.length)tb.innerHTML='<tr><td colspan="13" style="text-align:center;color:var(--mu);padding:30px">No accounts match your filters.</td></tr>';
 qMissShow(tc.querySelector('#cnt'),S.q?qMiss(S.q,rows.map(x=>COLS.map(c=>x[c]).join(' '))):[],'Showing '+r.length+' of '+rows.length+' accounts')}

// final shutdown checklist
const clItems=x=>String(x['Final Shutdown Checklist']||'').replace(/^[^:]{0,40}:\s*/,'').split(/;\s*/).map(t=>t.trim().replace(/\.$/,'')).filter(Boolean);
const clDone=x=>String(x['Shutdown Done']||'').split(',').filter(v=>v!=='').map(Number);
function clBtn(x){const it=clItems(x),dn=clDone(x).filter(i=>i<it.length),all=dn.length===it.length;let b=document.createElement('button');b.className='pl '+(all?'ok':'no');b.style.cssText='border:0;cursor:pointer;font:inherit;font-size:12px;font-weight:600';b.textContent=(all?'✓ Shutdown done':'☐ Shutdown ')+(all?'':dn.length+'/'+it.length);b.title='Open the final shutdown checklist';
 b.onclick=e=>{e.stopPropagation();const was=pp;closePop();if(was&&was.b===b)return;const r=b.getBoundingClientRect(),p=document.createElement('div');p.className='pop';p.b=b;p.style.width='330px';p.style.left=Math.max(8,Math.min(r.left,innerWidth-340))+'px';p.style.top=Math.min(r.bottom+4,innerHeight-60-it.length*34)+'px';p.onclick=e=>e.stopPropagation();
  const draw=()=>{const d=clDone(x);p.innerHTML='<div style="font-weight:700;padding:4px 6px 6px">Final shutdown · '+esc(x['Account ID'])+'</div>'+it.map((t,i)=>'<label class="opt" style="display:flex;gap:8px;align-items:flex-start"><input type="checkbox" data-i="'+i+'"'+(d.includes(i)?' checked':'')+' style="width:16px;height:16px;flex:none;margin:2px 0 0;padding:0"><span'+(d.includes(i)?' style="text-decoration:line-through;color:var(--mu)"':'')+'>'+esc(t.charAt(0).toUpperCase()+t.slice(1))+'</span></label>').join('');
   p.querySelectorAll('input').forEach(c=>c.onchange=()=>{const s=new Set(clDone(x));c.checked?s.add(+c.dataset.i):s.delete(+c.dataset.i);const v=[...s].sort((a,b)=>a-b).join(',');x['Shutdown Done']=v;save(x,'Shutdown Done',v);draw();const nb=clBtn(x);b.replaceWith(nb);p.b=nb;b=nb})};
  draw();document.body.append(p);pp=p};return b}

// summary + charts
// ---------- scorecards ----------
const AST=x=>String(x['Account Status']||'').trim();
let SXK=[],SXALL={o:false,v:false,tv:false,g:false,t:false,p:false};
function renderSCX(r){SXK=[];const n=f=>r.filter(f).length,pct=(a,b)=>b?Math.round(a/b*100)+'%':'0%';
 const K=(lab,f,v,cls)=>`<button class="k${cls?' '+cls:''}" data-l="${esc(lab)}" data-k="${SXK.push(f)-1}">${v}</button>`;
 const stk=p=>{const t=p.reduce((a,x)=>a+x[1],0)||1;return '<div class="ob">'+p.filter(x=>x[1]).map(x=>`<button class="k" data-l="${esc(x[3])}" data-k="${SXK.push(x[4])-1}" title="${esc(x[0])}: ${x[1]}" style="width:${x[1]/t*100}%;background:${x[2]}"></button>`).join('')+'</div>'};
 const cnt=p=>'<div class="oc">'+p.map(x=>`<span>${K(x[3],x[4],`<b style="color:${x[2]}">${x[1]}</b>`)}${x[5]}</span>`).join('')+'</div>';
 const fAct=x=>isActive(x),fSus=x=>AST(x)==='Suspended',fReq=x=>AST(x)==='Requested',fNot=x=>AST(x)==='Not Created'||!AST(x),fOpen=x=>['Active','Suspended','Appealed'].includes(AST(x)),fTr=x=>x.Transferred==='Yes',fAg=x=>!!x['Agency Partner']&&x['Agency Partner']!==OWN;
 const G='var(--ok)',RD='var(--no)',Y='var(--wa)',M='var(--mu)',TX='var(--tx)';
 const card=(title,big,bigL,bigF,sub,bar,counts,head,rowsHtml,more)=>`<div class="card ox"><h3 title="${esc(title)}">${title}</h3><div class="oh">${K(bigL,bigF,big)}<small>${sub}</small></div>${bar}${counts}${head?`<div class="ok2"><span>${head}</span><span>act / susp · total</span></div>`:''}${rowsHtml}${more||''}</div>`;
 const list=(key,items,lim=3)=>{const v=SXALL[key]?items:items.slice(0,lim);return [v.map(it=>`<div class="or"><span title="${esc(it.n)}">${it.nf?`<button class="k nm${it.on?' on':''}" ${it.nf}>${it.nm}</button>`:K(it.l,it.f,it.nm,'nm')}</span><span class="sp">${it.a!=null?`${K(it.l+' · Active',x=>it.f(x)&&fAct(x),`<i style="color:${G}">${it.a}</i>`)} / ${K(it.l+' · Suspended',x=>it.f(x)&&fSus(x),`<i style="color:${RD}">${it.s}</i>`)}`:(it.p||'')}</span>${K(it.l,it.f,'<b>'+it.t+'</b>')}</div>`).join(''),items.length>lim?`<button class="more" data-t="${key}">${SXALL[key]?'Show less':'+'+(items.length-lim)+' more'}</button>`:'']};
 const tot=r.length,op=n(fOpen),ac=n(fAct),sus=n(fSus),rq=n(fReq),nc=n(fNot),apl=n(x=>AST(x)==='Appealed'),setu=n(isSetup);
 const nst=rows.filter(isStub).length,sc=(S.month==='All months'?'all months':S.month)+(nst?' · +'+nst+' card request'+(nst>1?'s':'')+' not in sheet yet':'');
 // 1 total
 const l1=list('t',[{n:'Opened',nm:'Opened',l:'Opened accounts',f:fOpen,t:op,p:pct(op,tot)},{n:'Will be opened',nm:'Will be opened',l:'Will be opened (Requested)',f:fReq,t:rq},{n:'Will be requested',nm:'Will be requested',l:'Will be requested (Not Created)',f:fNot,t:nc}]);
 const c1=card('Total accounts',tot,'All accounts',()=>true,esc(sc),stk([['Active',ac,G,'Active accounts',fAct],['Setting up',setu,'var(--c1)','Setting up (Active, not live yet)',isSetup],['Suspended',sus,RD,'Suspended accounts',fSus],['Requested',rq,Y,'Will be opened (Requested)',fReq],['Not created',nc,M,'Will be requested (Not Created)',fNot],['Appealed',apl,'var(--c6)','Appealed accounts',x=>AST(x)==='Appealed']]),cnt([['a',ac,G,'Active accounts',fAct,'act.'],['u',setu,'var(--c1)','Setting up (Active, not live yet)',isSetup,'setup'],['s',sus,RD,'Suspended accounts',fSus,'susp.'],['r',rq,Y,'Will be opened (Requested)',fReq,'req.'],['n',nc,TX,'Will be requested (Not Created)',fNot,'n/c']]),'',l1[0],l1[1]);
 // 2 agency vs own: every status, for agency, own and each partner
 const STO=['a','u','s','r','n','o'],SC={a:G,u:'var(--c1)',s:RD,r:Y,n:M,o:'var(--c6)'},SL={a:'act.',u:'setup',s:'susp.',r:'req.',n:'n/c',o:'other'};
 const SF={a:fAct,u:isSetup,s:fSus,r:fReq,n:fNot,o:x=>!fAct(x)&&!isSetup(x)&&!fSus(x)&&!fReq(x)&&!fNot(x)};
 const stOf=x=>STO.find(k=>SF[k](x))||'o';
 const brk=(label,flt)=>{const L=r.filter(flt),c={};L.forEach(x=>{const k=stOf(x);c[k]=(c[k]||0)+1});const ks=STO.filter(k=>c[k]),t=L.length||1;
  return{n:L.length,flt,label,
   bar:'<div class="ob agbar">'+ks.map(k=>`<button class="k" data-l="${esc(label+' · '+SL[k])}" data-k="${SXK.push(x=>flt(x)&&SF[k](x))-1}" title="${esc(SL[k])}: ${c[k]}" style="width:${c[k]/t*100}%;background:${SC[k]}"></button>`).join('')+'</div>',
   counts:'<div class="agc">'+ks.map(k=>K(label+' · '+SL[k],x=>flt(x)&&SF[k](x),`<b style="color:${SC[k]}">${c[k]}</b>${SL[k]}`)).join('')+'</div>'}};
 const fOwn=x=>!fAg(x),bA=brk('Agency',fAg),bO=brk('Own accounts',fOwn);
 const pn={};r.filter(fAg).forEach(x=>{const p=x['Agency Partner'];pn[p]=(pn[p]||0)+1});
 const PC=['#7F77DD','#1D9E75','#D85A30','#378ADD','#D4537E'];
 const prow=Object.entries(pn).sort((a,b)=>b[1]-a[1]).map(([p],i)=>{const q=brk(p,x=>x['Agency Partner']===p);
  return `<div class="agp"><div class="agph"><button class="k nm${S.df['Agency Partner']===p?' on':''}" data-pf="${esc(p)}"><i class="agdot" style="background:${PC[i%PC.length]}"></i>${esc(p)}</button>${K(p,q.flt,'<b>'+q.n+'</b>')}</div>${q.bar}${q.counts}</div>`}).join('');
 const blk=(q,cls)=>`<div class="agbx ${cls}"><div class="agl">${q===bA?'Agency':'Own'}</div><div class="agn">${K(q.label,q.flt,q.n)}</div>${q.bar}${q.counts}</div>`;
 const c2=`<div class="card ox agx"><h3>Agency vs own</h3><div class="agb">${blk(bA,'ag')}${blk(bO,'own')}</div>${prow?`<div class="ok2"><span>Agency partners</span><span>total</span></div>${prow}`:''}</div>`;
 // 3 active by vertical
 const vm={};r.forEach(x=>{const v=x.Vertical||'';vm[v]=vm[v]||{a:0,s:0,t:0};vm[v].t++;if(fAct(x))vm[v].a++;else if(fSus(x))vm[v].s++});
 const vl=Object.entries(vm).sort((a,b)=>(a[0]===''?1:0)-(b[0]===''?1:0)||b[1].t-a[1].t);
 const l3=list('v',vl.map(([v,c])=>({n:v||'No vertical',nm:v?esc(v):'<i class="nv">No vertical</i>',l:(v||'No vertical'),f:x=>(x.Vertical||'')===v,t:c.t,a:c.a,s:c.s,nf:`data-vf="${esc(v)}"`,on:S.df.Vertical===v})));
 const c3=card('By vertical',tot,'All accounts',()=>true,'accounts',stk([['Active',ac,G,'Active accounts',fAct],['Suspended',sus,RD,'Suspended accounts',fSus],['Not created',nc,M,'Not created',fNot]]),cnt([['a',ac,G,'Active accounts',fAct,'act.'],['s',sus,RD,'Suspended accounts',fSus,'susp.'],['n',nc,TX,'Not created',fNot,'n/c']]),'Vertical',l3[0],l3[1]);
 // transferred helpers
 // 4 & 5: every account in view (the section cards at the top choose which ones)
 const own=r.filter(x=>!fAg(x)).length,agN=tot-own;
 const abar=stk([['Active',ac,G,'Active accounts',fAct],['Suspended',sus,RD,'Suspended accounts',fSus],['Other',tot-ac-sus,M,'Other accounts',x=>!fAct(x)&&!fSus(x)]]);
 const acnt=extra=>cnt([['a',ac,G,'Active accounts',fAct,'act.'],['s',sus,RD,'Suspended accounts',fSus,'susp.'],...(extra||[])]);
 const by=(field,none)=>{const m={};r.forEach(x=>{const k=String(x[field]||'').trim();m[k]=m[k]||{t:0,a:0,s:0};m[k].t++;if(fAct(x))m[k].a++;else if(fSus(x))m[k].s++});
  return Object.entries(m).sort((a,b)=>(a[0]===''?1:0)-(b[0]===''?1:0)||b[1].t-a[1].t).map(([k,v])=>({n:k||none,nm:k?esc(k):`<i class="nv">${none}</i>`,l:(k||none),f:x=>String(x[field]||'').trim()===k,t:v.t,a:v.a,s:v.s}))};
 const l4=list('o',by('Ante_POD_Owner','No POD')),l6=list('g',by('Status GEO','No Status GEO'));
 const c4=card('By POD',tot,'All accounts',()=>true,'accounts',abar,acnt([['o',own,TX,'Own accounts',x=>!fAg(x),'own'],['g',agN,TX,'Agency accounts',fAg,'agency']]),'POD',l4[0],l4[1]);
 const c6=card('By Status GEO',tot,'All accounts',()=>true,'accounts',abar,acnt(),'GEO',l6[0],l6[1]);
 const el=$('#cards');el.innerHTML=c1+c2+c3+c4+c6;
 el.querySelectorAll('[data-k]').forEach(b=>{if(S.dx&&S.dx.l===b.dataset.l)b.classList.add('on');b.onclick=()=>setDX(b.dataset.l,SXK[+b.dataset.k])});
 el.querySelectorAll('[data-vf]').forEach(b=>b.onclick=()=>toggleDF('Vertical',b.dataset.vf));el.querySelectorAll('[data-pf]').forEach(b=>b.onclick=()=>toggleDF('Agency Partner',b.dataset.pf));
 el.querySelectorAll('.more').forEach(b=>b.onclick=()=>{SXALL[b.dataset.t]=!SXALL[b.dataset.t];renderSCX(dRows())})}
function stats(){drawDFB();const r=dRows(),n=k=>r.filter(k).length;{const e=$('#lstn');if(e)e.textContent=vis().length}
 const pc=k=>r.length?Math.round(k/r.length*100)+'%':'';
 const C=[['Total Accounts',r.length,'◎','var(--prs)','var(--pr)',''],['Active',n(x=>isActive(x)),'✓','var(--oks)','var(--ok)',pc(n(x=>isActive(x)))],['Suspended',n(x=>x['Account Status']==='Suspended'),'⏸','var(--nos)','var(--no)',pc(n(x=>x['Account Status']==='Suspended'))],['License denied',n(x=>x['License Status']==='License Denied'),'!','var(--nos)','var(--no)',pc(n(x=>x['License Status']==='License Denied'))],['Preparing / Onboarding',n(x=>['Preparing','Onboarding'].includes(x.Transferred)),'⏳','var(--was)','var(--wa)',pc(n(x=>['Preparing','Onboarding'].includes(x.Transferred)))],['Transferred',n(x=>x.Transferred==='Yes'),'⇄','var(--oks)','var(--ok)',pc(n(x=>x.Transferred==='Yes'))]];
 renderSCX(r);
 barList($('#chV'),'Vertical',true);barList($('#chD'),'Detailed Status');barList($('#chL'),'License Status');
 {const f='Account Status',rs=dRows(f),st=[...new Set([...optsFor(f),...rs.map(x=>String(x[f]||''))])].map(v=>[v,rs.filter(x=>String(x[f]||'')===v).length]).filter(v=>v[1]||S.df[f]===v[0]),t=rs.length||1,sel=f in S.df;let a=0;
  const g=st.filter(v=>v[1]).map(([v,k])=>{const s0=a;a+=k/t*100;return `${SCOL[v]||'var(--bd)'} ${s0}% ${a}%`}).join(',');
  $('#chS').innerHTML=`<div class="donut" style="background:conic-gradient(${rs.length?g:'var(--bd) 0 100%'})"><span>${sel?st.find(v=>v[0]===S.df[f])?.[1]??0:rs.length}</span></div><div class="lg">${st.map(([v,k])=>`<button class="fbar${sel?(S.df[f]===v?' on':' dim'):''}" data-v="${esc(v)}" title="Filter the page by Account Status: ${esc(v||DFL[f])}"><i style="background:${SCOL[v]||'var(--bd)'}"></i>${esc(v||DFL[f])} <b style="margin-left:auto;padding-left:14px">${k}</b></button>`).join('')}</div>`;
  $('#chS').querySelectorAll('.fbar').forEach(b=>b.onclick=()=>toggleDF(f,b.dataset.v))}}

const OWN='Own accounts';
const apInfo=x=>{const used=x.Transferred==='Yes',ina=used&&x['Account Status']==='Suspended',ex=used&&!ina&&x['License Status']==='License Denied';const pre=x.Transferred==='Preparing',onb=x.Transferred==='Onboarding',pl=x.Transferred==='No'&&x['Account Status']==='Requested';return{all:true,used,ac:used&&!ina&&!ex&&isActive(x),ex,ina,will:pre||onb||pl,pre,onb,pl}};
const pfMatch=(x,f)=>{const pn=x['Agency Partner']||'';const pm=f.p==='__all'||(f.p==='__agencies'?(pn&&pn!==OWN):pn===f.p);return pm&&apInfo(x)[f.k]};
const KL={all:'All accounts',used:'Used',ac:'Used, active',ex:'Used, license denied',ina:'Used, suspended',will:'Will be used',pre:'Preparing',onb:'Onboarding',pl:'Planned'};
const pfLabel=f=>(f.p==='__all'?'All partners':f.p==='__agencies'?'All agencies':f.p)+' · '+KL[f.k];
const pcolor=(n,names)=>n===OWN?'var(--own)':'var(--c'+((names.indexOf(n)%6)+1)+')';
const agNames=()=>[...new Set([...OPT['Agency Partner'].filter(n=>n!==OWN),...rows.map(x=>x['Agency Partner']).filter(n=>n&&n!==OWN)])];
let LST=false;function showList(on){LST=on;const t=$('#tm-dash');if(t)t.hidden=!on;const b=$('#lstb');if(b)b.textContent=on?'Hide list ▴':'Show list ▾'}
document.querySelectorAll('#dtabs button').forEach(b=>b.onclick=()=>{document.querySelectorAll('#dtabs button').forEach(x=>x.classList.toggle('on',x===b));['ap','tv'].forEach(id=>$('#'+id).hidden=id!==b.dataset.t)});
$('#lstb').onclick=()=>showList(!LST);
function drill(){if(document.querySelector('#v-dash.on')){showList(true);setTimeout(()=>$('#lsth').scrollIntoView({behavior:'smooth',block:'start'}),50)}else tc.scrollIntoView({behavior:'smooth',block:'start'})}
function setCF(l,t){S.cf={l,t};S.pf=null;S.qf='all';render();drill()}
function setPF(f,month){S.cf=null;S.pf=f;if(month)S.month=month;S.qf='all';render();drill()}
function renderAP(){
 const r=dRows();$('#apm').textContent=S.month;
 const names=agNames();
 const calc=(a)=>{const o={t:a.length,u:0,ac:0,ex:0,ina:0,pre:0,onb:0,pl:0};a.forEach(x=>{const i=apInfo(x);if(i.used)o.u++;if(i.ac)o.ac++;if(i.ex)o.ex++;if(i.ina)o.ina++;if(i.pre)o.pre++;if(i.onb)o.onb++;if(i.pl)o.pl++});o.w=o.pre+o.onb+o.pl;return o};
 const ag=names.map(N=>({N,p:N,...calc(r.filter(x=>x['Agency Partner']===N))})).filter(o=>o.t).sort((a,b)=>b.t-a.t);
 const sum=(L,N,p)=>{const m={N,p,t:0,u:0,ac:0,ex:0,ina:0,pre:0,onb:0,pl:0,w:0};L.forEach(o=>Object.keys(m).forEach(k=>{if(k!=='N'&&k!=='p')m[k]+=o[k]}));return m};
 const own={N:'Own accounts',p:OWN,...calc(r.filter(x=>x['Agency Partner']===OWN))};
 const agt=sum(ag,'All agencies','__agencies'),tot=sum([agt,own],'Total','__all');
 const bar=o=>o.u?`<div class="sb" title="Active ${o.ac} · License denied ${o.ex} · Suspended ${o.ina}"><i style="width:${o.ac/o.u*100}%;background:var(--ok)"></i><i style="width:${o.ex/o.u*100}%;background:var(--wa)"></i><i style="width:${o.ina/o.u*100}%;background:var(--no)"></i></div>`:'<span style="color:var(--mu)">—</span>';
 const nb=(o,k,key)=>{const v=o[key],on=S.pf&&S.pf.p===o.p&&S.pf.k===k;return v?`<button class="nl${on?' on':''}" data-p="${esc(o.p)}" data-k="${k}">${v}</button>`:`<button class="nl" disabled>0</button>`};
 const sw=o=>o.p===OWN||o.p==='__agencies'||o.p==='__all'?'':`<i style="display:inline-block;width:9px;height:9px;border-radius:3px;margin-right:8px;background:${pcolor(o.p,names)}"></i>`;
 const row=(o,c)=>`<tr class="${c||''}"><td>${o.p===OWN?'<i style="display:inline-block;width:9px;height:9px;border-radius:3px;margin-right:8px;background:var(--own)"></i>':sw(o)}${esc(o.N)}</td><td class="num">${nb(o,'all','t')}</td><td class="num" style="border-left:1px solid var(--bd)">${nb(o,'used','u')}</td><td class="num">${nb(o,'ac','ac')}</td><td class="num">${nb(o,'ex','ex')}</td><td class="num">${nb(o,'ina','ina')}</td><td style="min-width:110px">${bar(o)}</td><td class="num" style="border-left:1px solid var(--bd)">${nb(o,'will','w')}</td><td class="num">${nb(o,'pre','pre')}</td><td class="num">${nb(o,'onb','onb')}</td><td class="num">${nb(o,'pl','pl')}</td></tr>`;
 $('#apBody').innerHTML=ag.map(o=>row(o)).join('')+row(agt,'tot')+row(own)+row(tot,'tot');
 $('#apBody').querySelectorAll('.nl:not([disabled])').forEach(b=>b.onclick=()=>setPF({p:b.dataset.p,k:b.dataset.k}));
 renderCH();renderTV();
}
function renderTV(){
 const r=dRows();$('#tvm').textContent=S.month;
 const vs=[...new Set([...optsFor('Vertical'),...r.map(x=>x.Vertical||'')])].filter(v=>r.some(x=>(x.Vertical||'')===v));
 const ps=[...agNames(),OWN].filter(p=>r.some(x=>x.Transferred==='Yes'&&x['Agency Partner']===p));
 const names=agNames();
 const C=[['tr','Transferred',x=>x.Transferred==='Yes'],...ps.map(p=>['p:'+p,p===OWN?'Own accounts':p,x=>x.Transferred==='Yes'&&x['Agency Partner']===p]),['ac','Active',x=>x.Transferred==='Yes'&&isActive(x)],['su','Suspended',x=>x.Transferred==='Yes'&&x['Account Status']==='Suspended'],['ot','Other status',x=>x.Transferred==='Yes'&&!['Active','Suspended'].includes(x['Account Status'])],['no','Not transferred',x=>x.Transferred!=='Yes']];
 const sep=k=>k==='tr'||k==='ac'||k==='no'?' style="border-left:1px solid var(--bd)"':'';
 $('#tvh').innerHTML='<tr><th>Vertical</th>'+C.map(c=>`<th class="num"${sep(c[0])}>${c[0].startsWith('p:')?`<i style="display:inline-block;width:8px;height:8px;border-radius:2px;margin-right:5px;background:${pcolor(c[0].slice(2),names)}"></i>`:''}${esc(c[1])}</th>`).join('')+'<th style="border-left:1px solid var(--bd);min-width:170px">Share transferred</th></tr>';
 const row=(lab,set,vf,cls)=>{const tot=set.length,tr=set.filter(x=>x.Transferred==='Yes'),pc=tot?Math.round(tr.length/tot*100):0;
  const segs=ps.map(p=>{const n=tr.filter(x=>x['Agency Partner']===p).length;return n?`<i style="width:${n/(tot||1)*100}%;background:${pcolor(p,names)}" title="${esc(p===OWN?'Own accounts':p)}: ${n}"></i>`:''}).join('');
  return `<tr class="${cls||''}"><td>${esc(lab)}</td>`+C.map((c,i)=>{const n=set.filter(c[2]).length;return `<td class="num"${sep(c[0])}>${n?`<button class="nl" data-v="${esc(vf??'')}" data-all="${vf==null?1:''}" data-i="${i}">${n}</button>`:'<button class="nl" disabled>0</button>'}</td>`}).join('')+`<td style="border-left:1px solid var(--bd)"><div style="display:flex;align-items:center;gap:8px"><div class="sb" style="flex:1">${segs}</div><b style="min-width:34px;text-align:right">${pc}%</b></div></td></tr>`};
 $('#tvb').innerHTML=vs.length?vs.map(v=>row(v||'No vertical',r.filter(x=>(x.Vertical||'')===v),v)).join('')+row('Total',r,null,'tot'):'<tr><td colspan="20" style="text-align:center;color:var(--mu);padding:24px">No accounts for '+esc(S.month)+'.</td></tr>';
 $('#tvb').querySelectorAll('.nl:not([disabled])').forEach(b=>b.onclick=()=>{const c=C[+b.dataset.i],all=b.dataset.all==='1',v=b.dataset.v;setCF((all?'All verticals':(v||'No vertical'))+' · '+c[1],x=>(all||(x.Vertical||'')===v)&&c[2](x))})}
document.querySelectorAll('#chmt button').forEach(b=>b.onclick=()=>{S.tr=b.dataset.t;render()});
function renderCH(){
 const names=agNames(),series=[...names,OWN];
 // stacked bar by month
 document.querySelectorAll('#chmt button').forEach(x=>x.classList.toggle('on',x.dataset.t===S.tr));
 const RF=rows.filter(x=>dfMatch(x,'Agency Partner'));const ms=[...new Set(rows.map(x=>x.Month).filter(m=>m&&m!=='No month'))].sort((a,b)=>Date.parse('1 '+a)-Date.parse('1 '+b)).slice(-12);
 const cnt=(m,n)=>RF.filter(x=>x.Month===m&&(x['Agency Partner']||'')===n).length;
 const totals=ms.map(m=>series.reduce((s,n)=>s+cnt(m,n),0));
 const mx=Math.max(1,...totals),step=mx<=5?1:mx<=10?2:mx<=25?5:mx<=50?10:Math.ceil(mx/5/10)*10,top=Math.ceil(mx/step)*step;
 const W=640,H=300,L=30,R=8,T=18,B=30,bandW=(W-L-R)/Math.max(1,ms.length),bw=Math.min(52,bandW*.6),y=v=>T+(H-T-B)*(1-v/top);
 let g='';for(let v=0;v<=top;v+=step)g+=`<line x1="${L}" x2="${W-R}" y1="${y(v)}" y2="${y(v)}" stroke="var(--bd)"/><text class="ct" x="${L-6}" y="${y(v)+4}" text-anchor="end">${v}</text>`;
 ms.forEach((m,i)=>{const x=L+bandW*i+(bandW-bw)/2;let acc=0;
  series.forEach(n=>{const c=cnt(m,n);if(!c)return;const y1=y(acc+c),h=y(acc)-y1;const dim=(S.month!=='All months'&&S.month!==m)||('Agency Partner' in S.df&&S.df['Agency Partner']!==n),sel=S.month===m&&S.df['Agency Partner']===n;g+=`<rect class="seg" data-m="${m}" data-p="${esc(n)}" x="${x}" y="${y1}" width="${bw}" height="${Math.max(0,h-1)}" rx="3" fill="${pcolor(n,names)}" style="cursor:pointer;opacity:${dim?.3:1}${sel?';stroke:var(--tx);stroke-width:2':''}"><title>${m} · ${n}: ${c}</title></rect>`;acc+=c});
  const un=rows.filter(q=>q.Month===m&&!(q['Agency Partner']||'')).length;
  const on=S.month===m;g+=`<g class="mlab" data-m="${m}" style="cursor:pointer"><title>Filter the page by ${m}</title><rect x="${x-6}" y="${H-24}" width="${bw+12}" height="20" rx="5" fill="${on?'var(--prs)':'transparent'}"/><text class="ct" x="${x+bw/2}" y="${H-10}" text-anchor="middle" style="${on?'fill:var(--pr);font-weight:700':''}">${m}</text></g><text class="cv mlab" data-m="${m}" x="${x+bw/2}" y="${y(totals[i])-5}" text-anchor="middle" style="cursor:pointer;${S.month!=='All months'&&!on?'opacity:.35':''}">${totals[i]}</text>`});
 $('#chM').innerHTML=ms.length?`<svg viewBox="0 0 ${W} ${H}" width="100%" role="img" aria-label="Accounts per month by agency and own accounts" style="display:block;width:100%;max-height:340px">${g}</svg><div class="lgr">${series.map(n=>`<button data-p="${esc(n)}"><i style="background:${pcolor(n,names)}"></i>${esc(n===OWN?'Own accounts':n)}</button>`).join('')}</div>`:'<p class="sub">No accounts yet.</p>';
 $('#chM').querySelectorAll('.seg').forEach(e=>e.onclick=()=>{const m=e.dataset.m,p=e.dataset.p;if(S.month===m&&S.df['Agency Partner']===p){S.month='All months';delete S.df['Agency Partner']}else{S.month=m;S.df['Agency Partner']=p}render()});
 $('#chM').querySelectorAll('.mlab').forEach(e=>e.onclick=()=>{const m=e.dataset.m;S.month=S.month===m?'All months':m;render()});
 $('#chM').querySelectorAll('.lgr button').forEach(e=>{if('Agency Partner' in S.df&&S.df['Agency Partner']!==e.dataset.p)e.style.opacity=.4;e.onclick=()=>toggleDF('Agency Partner',e.dataset.p)});
 // pie
 const r=dRows('Agency Partner');$('#chpm').textContent=S.month;
 const vals=series.map(n=>[n,r.filter(x=>(x['Agency Partner']||'')===n).length]),T2=vals.reduce((s,v)=>s+v[1],0),ags=vals.filter(v=>v[0]!==OWN).reduce((s,v)=>s+v[1],0),ow=(vals.find(v=>v[0]===OWN)||[0,0])[1];
 let a=0;const grad=vals.filter(v=>v[1]).map(v=>{const s0=a;a+=v[1]/T2*100;return `${pcolor(v[0],names)} ${s0}% ${a}%`}).join(',');
 const pc=v=>T2?Math.round(v/T2*100)+'%':'0%';
 $('#chP').innerHTML=`<div class="donut" style="background:conic-gradient(${T2?grad:'var(--bd) 0 100%'})"><span>${T2}</span></div><div class="lgd"><div class="gh" style="padding:3px 6px">Agencies <span style="float:right;font-weight:600;color:var(--mu)">${ags} · ${pc(ags)}</span></div>${vals.filter(v=>v[0]!==OWN).map(v=>`<button class="in2" data-p="${esc(v[0])}"><i style="background:${pcolor(v[0],names)}"></i>${esc(v[0])}<em>${v[1]} · ${pc(v[1])}</em></button>`).join('')}<div class="gh" style="padding:3px 6px">Own accounts <span style="float:right;font-weight:600;color:var(--mu)">${ow} · ${pc(ow)}</span></div><button class="in2" data-p="${OWN}"><i style="background:var(--own)"></i>Own account<em>${ow} · ${pc(ow)}</em></button></div>`;
 $('#chP').querySelectorAll('.lgd button').forEach(e=>{if('Agency Partner' in S.df&&S.df['Agency Partner']!==e.dataset.p)e.style.opacity=.4;else if(S.df['Agency Partner']===e.dataset.p)e.style.background='var(--prs)';e.onclick=()=>toggleDF('Agency Partner',e.dataset.p)});
}
function renderAttn(){
 const cur=rows.filter(x=>x.Month===CUR),n1=cur.filter(x=>['Preparing','Onboarding'].includes(x.Transferred)).length,n2=cur.filter(x=>x['License Status']==='License Denied').length,n3=Object.values(WS).filter(w=>{const a=accOf(w);return a&&(a['Account Status']==='Suspended'||a['License Status']==='License Denied'||wCancelled(a,w.link)||(fieldOf(a,w.link)&&actOf(a,fieldOf(a,w.link))==='Review'))}).length;
 const open=isOpen(curKey),lim=limitFor(curKey),f=Object.values(R).filter(x=>x.month===curKey&&x.acc&&x.type).length,left=DEADLINE-new Date().getDate();
 const A=[['xfer',n1,'preparing / onboarding',n1?'w':'o'],['xfer',n2,'licenses denied',n2?'n':'o'],['web',n3,'websites to check',n3?'n':'o'],['req',open?f+'/'+lim:'—',open?'requests · '+(left>0?left+'d left':'last day'):'requests locked',open&&f<lim?'w':'o'],['card',frozenCards().length,'cards to freeze',frozenCards().length?'n':'o'],['card',labelIssues().length,'card labels to fix',labelIssues().length?'w':'o']];
 $('#attn').innerHTML=A.map(a=>`<button class="at ${a[3]}" data-v="${a[0]}"><b>${a[1]}</b><span>${a[2]}</span></button>`).join('');
 $('#attn').querySelectorAll('.at').forEach(b=>b.onclick=()=>document.querySelector('.nav[data-v="'+b.dataset.v+'"]').click())}
function render(){try{drawFO()}catch(e){}try{renderOV()}catch(e){console.error(e)}if(RP.k){const a=document.activeElement;if(!(a&&a.closest&&a.closest('#rp')))setTimeout(()=>RP.k&&drawRP(),0)}syncCols();mfilter();$('#mbadge').textContent='Showing: '+S.month;stats();body();renderDir();renderX();renderW();renderR();renderC();renderTasks();renderAttn();renderAP();renderWR();renderMe();renderTrSw()}

// directory
function renderDir(){const a=document.activeElement;if(a&&a.classList.contains('ed')&&a.closest('#dirBody'))return;const B=$('#dirBody');B.innerHTML='';rows.forEach(x=>{const tr=document.createElement('tr');['Account ID','Account Alias'].forEach(c=>{const td=document.createElement('td'),i=document.createElement('input');i.className='in ed'+(c==='Account ID'?' id':'');i.style.width='240px';i.placeholder=c==='Account Alias'?'Add alias':'';i.value=x[c]||'';i.oninput=()=>{x[c]=i.value};i.onchange=()=>save(x,c,i.value);i.onkeydown=e=>{if(e.key==='Enter')i.blur()};td.append(i);tr.append(td)});B.append(tr)});$('#dcount').textContent=rows.length+' accounts'}
$('#expCsv').onclick=async()=>{try{const d=window.claude?await claude.use('downloads'):null;if(!d)return toast('Export is not available in this view');const q=v=>'"'+String(v??'').replace(/"/g,'""')+'"',r=vis();await d.save({filename:'accounts-'+S.month.replace(/ /g,'-')+'.csv',data:[COLS.map(q).join(','),...r.map(x=>COLS.map(c=>q(x[c])).join(','))].join('\n')})}catch(e){if(!e||e.code!=='declined')toast('Could not export')}};


// ---------- people (user names from Users & Access) ----------
const PEOPLE=()=>(window.__CFG&&window.__CFG.people)||[];
const MEU=()=>{const p=window.__CFG&&window.__CFG.perms;return{name:String(p&&p.name||'').trim(),email:String(p&&p.email||'').toLowerCase()}};
const isMe=v=>{const x=String(v||'').trim().toLowerCase(),m=MEU();return !!x&&(x===m.name.toLowerCase()||x===m.email)};
const pNames=()=>[...new Set(PEOPLE().map(p=>p.name).filter(Boolean))].sort((a,b)=>a.localeCompare(b));
function mergePeople(){const n=pNames();if(!n.length)return;OPT.Owner=[...new Set([...(OPT.Owner||[]),...n])];
 ['cby','wb','wrb'].forEach(i=>{const e=$('#'+i);if(!e)return;e.setAttribute('list','peopleList');if(!e.value&&MEU().name)e.value=MEU().name});
 let dl=$('#peopleList');if(!dl){dl=document.createElement('datalist');dl.id='peopleList';document.body.append(dl)}dl.innerHTML=n.map(x=>'<option value="'+esc(x)+'">').join('')}
window.__applyPeople=()=>{mergePeople();render()};
function assignDD(cur,cb){const n=pNames();const opts=['—',...new Set([...n,...(cur&&!n.includes(cur)?[cur]:[])])];const d=dd(opts,cur||'—',v=>cb(v==='—'?'':v),'c'+(isMe(cur)?' s-issued':''));d.style.minWidth='110px';return d}

// ---------- permissions (who can see / change what) ----------
const PERM=()=>(window.__CFG&&window.__CFG.perms)||{admin:true,pages:{},fields:[],webImport:true};
const PL=k=>PERM().admin?'edit':(PERM().pages[k]||'none');
// may change an account here: Edit on Account Records, or Edit on Dashboard while the Dashboard is open
const canEdAcc=()=>PERM().admin||PL('rec')==='edit'||(PL('dash')==='edit'&&(document.querySelector('.nav.on')||{}).dataset?.v==='dash');
const canSync=()=>PERM().admin||(PL('web')==='edit'&&PL('card')==='edit');
setTimeout(()=>{const sd=document.querySelector('.side.pend');if(sd)sd.classList.remove('pend')},10000);
function applyPerms(){const P=PERM();{const sd=document.querySelector('.side');if(sd)sd.classList.remove('pend')}
 document.querySelectorAll('.nav').forEach(b=>{const v=b.dataset.v;if(v==='me'){b.style.display='';return}if(v==='users'){b.style.display=P.admin?'':'none';return}b.style.display=PL(v)==='none'?'none':''});
 document.querySelectorAll('.view').forEach(sec=>{const v=sec.id.slice(2);if(v==='users'||v==='me')return;const lv=PL(v),ro=lv==='view';sec.classList.toggle('ro',ro);
  let bar=sec.querySelector(':scope > .robar');if(ro&&!bar){bar=document.createElement('div');bar.className='robar';bar.textContent=v==='imp'?'👁 Export only: ask an admin if you need to import.':'👁 View only: you can look at this page but not change it.';sec.prepend(bar)}if(!ro&&bar)bar.remove()});
 const imp=PL('imp')==='import';['#idrop','#igo','#icx'].forEach(q=>{const e=$(q);if(e)e.style.display=imp?'':'none'});{const b=$('#bkres');if(b)b.closest('label').style.display=imp?'':'none'}
 {const w=$('#wimp');if(w)w.style.display=(P.admin||P.webImport)?'':'none'}
 const cur=document.querySelector('.nav.on');if(!cur||cur.style.display==='none'){const f=[...document.querySelectorAll('.nav')].find(b=>b.style.display!=='none');if(f)f.click()}}
window.__applyPerms=()=>{applyPerms();render()};




// ---------- Transferred sections switch (top of Dashboard and Account Records) ----------
function renderTrSw(){const w=$('#trsw');if(!w)return;const cur=document.querySelector('.nav.on');const v=cur&&cur.dataset.v;
 w.style.display=(v==='dash'||v==='rec')?'':'none';if(w.style.display==='none')return;
 const base=rows.filter(x=>inMonth(x)&&(!S.dx||S.dx.t(x))&&Object.entries(S.df).every(([f,val])=>String(x[f]||'')===val));
 const n=k=>k==='all'?base.length:base.filter(x=>trKind(x)===k).length,tot=base.length||1;
 const items=[['all','All accounts','Every account','#4f46e5','▦'],['tr','Transferred','Transferred = Yes','#12b76a','✓'],['will','Will be transferred','Preparing or Onboarding','#f79009','⏳'],['bid','Bid. Media Buying','Our media buying team','#7a5af8','◎'],['none','Not assigned','Nope, No or empty','#667085','○']];
 w.innerHTML='';items.forEach(([k,l,hint,col,ic])=>{const c=n(k),on=S.tr===k;const b=document.createElement('button');b.className='trc'+(on?' on':'')+(c?'':' zero');b.style.setProperty('--c',col);
  b.innerHTML='<span class="ic">'+ic+'</span><span class="tx"><span class="l">'+esc(l)+'</span><span class="h">'+esc(hint)+'</span></span><span class="n">'+c+'</span>'+(k!=='all'?'<span class="bar"><i style="width:'+Math.round(c/tot*100)+'%"></i></span>':'');
  b.title=k==='all'?'Show every account':(on?'Click again to show all accounts':'Show only: '+l);
  b.onclick=()=>{S.tr=on&&k!=='all'?'all':k;render()};w.append(b)})}

// ---------- country codes (Status GEO) ----------
// Short code in the sheet (UK, FR, DE…), full names offered while typing. UK is used for the United Kingdom.
const ISO2='AD AE AF AG AI AL AM AO AQ AR AS AT AU AW AX AZ BA BB BD BE BF BG BH BI BJ BL BM BN BO BQ BR BS BT BV BW BY BZ CA CC CD CF CG CH CI CK CL CM CN CO CR CU CV CW CX CY CZ DE DJ DK DM DO DZ EC EE EG EH ER ES ET FI FJ FK FM FO FR GA GD GE GF GG GH GI GL GM GN GP GQ GR GS GT GU GW GY HK HM HN HR HT HU ID IE IL IM IN IO IQ IR IS IT JE JM JO JP KE KG KH KI KM KN KP KR KW KY KZ LA LB LC LI LK LR LS LT LU LV LY MA MC MD ME MF MG MH MK ML MM MN MO MP MQ MR MS MT MU MV MW MX MY MZ NA NC NE NF NG NI NL NO NP NR NU NZ OM PA PE PF PG PH PK PL PM PN PR PS PT PW PY QA RE RO RS RU RW SA SB SC SD SE SG SH SI SJ SK SL SM SN SO SR SS ST SV SX SY SZ TC TD TF TG TH TJ TK TL TM TN TO TR TT TV TW TZ UA UG UM US UY UZ VA VC VE VG VI VN VU WF WS XK YE YT ZA ZM ZW'.split(' ');
let COUNTRIES=null;
function countries(){if(COUNTRIES)return COUNTRIES;let dn=null;try{dn=new Intl.DisplayNames(['en'],{type:'region'})}catch(e){}
 COUNTRIES=ISO2.map(c=>{const code=c==='GB'?'UK':c;return{code,name:(dn&&dn.of(c==='UK'?'GB':c))||c}}).concat([{code:'UK',name:'United Kingdom'}]).filter((v,i,a)=>a.findIndex(z=>z.code===v.code)===i).sort((a,b)=>a.name.localeCompare(b.name));
 if(!document.getElementById('geoList')){const dl=document.createElement('datalist');dl.id='geoList';dl.innerHTML=COUNTRIES.map(c=>'<option value="'+c.code+'">'+esc(c.code+' — '+c.name)+'</option>').join('');document.body.append(dl)}
 return COUNTRIES}
const geoName=code=>{const c=countries().find(z=>z.code===String(code).trim().toUpperCase());return c?c.name:''};
// "france", "Fr", "FR — France", "GB" -> "FR" / "UK"; several codes may be separated by commas
function normGeo(v){return String(v||'').split(/[,;/]+/).map(t=>t.trim()).filter(Boolean).map(t=>{const m=t.match(/^([A-Za-z]{2})\b/);const up=t.toUpperCase();
  if(up==='GB'||up==='UK')return'UK';const L=countries();if(/^[A-Za-z]{2}$/.test(t)&&L.some(z=>z.code===up))return up;
  const byName=L.find(z=>z.name.toLowerCase()===t.toLowerCase())||(t.length>3&&L.find(z=>z.name.toLowerCase().startsWith(t.toLowerCase())));if(byName)return byName.code;
  if(m&&L.some(z=>z.code===m[1].toUpperCase()))return m[1].toUpperCase();return '?'+t}).join(', ')}
function geoInput(x,c){countries();const i=document.createElement('input');i.className='in ed geo';i.setAttribute('list','geoList');i.placeholder='—';i.value=x[c]||'';i.autocomplete='off';i.style.width='92px';
 const mark=()=>{const bad=String(i.value||'').split(/[,;/]+/).map(t=>t.trim()).filter(Boolean).filter(t=>!geoName(t));i.classList.toggle('bad',!!bad.length);
  i.title=bad.length?'Not a country code: '+bad.join(', ')+'. Type a 2-letter code or a country name and pick it from the list.':String(i.value||'').split(/[,;/]+/).map(t=>t.trim()).filter(Boolean).map(t=>t.toUpperCase()+' — '+geoName(t)).join('\n')||'Type a country code or name'};
 mark();
 i.onchange=()=>{const n=normGeo(i.value);if(n.includes('?')){const bad=n.split(', ').filter(t=>t.startsWith('?')).map(t=>t.slice(1));toast('Not a country: '+bad.join(', ')+'. Pick one from the list.');i.value=x[c]||'';mark();return}
  i.value=n;mark();if(n!==(x[c]||'')){x[c]=n;save(x,c,n)}};
 i.onkeydown=e=>{if(e.key==='Enter')i.blur();if(e.key==='Escape'){i.value=x[c]||'';i.blur()}};return i}

// ---------- Account details pop-up (Account Details tab in the sheet) ----------
let DT={};
const DH=()=>((window.__CFG&&window.__CFG.detailHeaders)||[]).filter(h=>h&&!/^account id$/i.test(h));
const dOf=x=>DT[String(x&&x['Account ID']||'').trim().toLowerCase()]||null;
const dFilled=x=>{const d=dOf(x);return d?DH().filter(h=>!/^updated (at|by)$/i.test(h)&&!/password/i.test(h)&&String(d[h]||'').trim()).length:0};
// Email / phone columns can hold several entries, each with an optional aim. Stored in one cell, one per line: "Support: help@x.com" (or just the value).
// Email passwords go in "<email column> Password" (e.g. "Email Password"), one per line: "help@x.com: secret".
const isPw=h=>/password/i.test(h);
const isMulti=h=>!isPw(h)&&/e-?mail|phone|mobile|tel\b|whatsapp/i.test(h);
const isEmailCol=h=>/e-?mail/i.test(h)&&!isPw(h);
const pwColFor=h=>h+' Password';
const AIMS=h=>/e-?mail/i.test(h)?['Main','Support','Verification','Billing','Ads account']:['Main','Support','Verification','WhatsApp'];
const parseMulti=v=>String(v||'').split(/\r?\n/).map(l=>l.trim()).filter(Boolean).map(l=>{const m=l.match(/^([^:@+\d][^:@]{0,30}):\s*(.+)$/);return m?{aim:m[1].trim(),v:m[2].trim()}:{aim:'',v:l}});
const joinMulti=a=>a.filter(x=>x.v.trim()).map(x=>(x.aim.trim()?x.aim.trim()+': ':'')+x.v.trim()).join('\n');
const parsePw=v=>{const o={};String(v||'').split(/\r?\n/).forEach(l=>{const m=l.match(/^\s*([^\s:]+@[^\s:]+)\s*:\s?(.*)$/);if(m)o[m[1].toLowerCase()]=m[2]});return o};
function multiField(h,val,ro,pwVal){const box=document.createElement('div');box.className='mfl'+(isEmailCol(h)?' pw':'');box.dataset.h=h;box.dataset.multi='1';const list=document.createElement('div');list.className='mfls';box.append(list);
 const email=isEmailCol(h),dlId='aims-'+(email?'e':'p'),pws=parsePw(pwVal);
 if(!document.getElementById(dlId)){const dl=document.createElement('datalist');dl.id=dlId;dl.innerHTML=AIMS(h).map(a=>'<option value="'+a+'">').join('');document.body.append(dl)}
 const add=(aim,v)=>{const r=document.createElement('div');r.className='mfr';const a=document.createElement('input');a.className='in aim';a.setAttribute('list',dlId);a.placeholder='Aim (optional)';a.value=aim;a.disabled=ro;a.title='What this '+(email?'email':'number')+' is for, e.g. Support or Verification. Optional.';
  const i=document.createElement('input');i.className='in val';i.type=email?'email':'tel';i.placeholder=email?'name@company.com':'+994 …';i.value=v;i.disabled=ro;r.append(a,i);
  if(email){const p=document.createElement('input');p.className='in pwd';p.type='text';p.placeholder='Password';p.autocomplete='off';p.spellcheck=false;p.value=pws[String(v).trim().toLowerCase()]||'';p.disabled=ro;r.append(p)}
  if(!ro){const x=document.createElement('button');x.type='button';x.className='mfx';x.textContent='−';x.title='Remove this line (nothing is saved until you press Save details)';x.onclick=()=>{r.remove();if(!list.children.length)add('','')};r.append(x)}
  list.append(r);return i};
 const cur=parseMulti(val);(cur.length?cur:[{aim:'',v:''}]).forEach(e=>add(e.aim,e.v));
 if(!ro){const b=document.createElement('button');b.type='button';b.className='btn mfa';b.textContent='+ Add '+(email?'email':'number');b.onclick=()=>add('','').focus();box.append(b)}
 const lines=()=>[...list.children].map(r=>({aim:r.querySelector('.aim').value,v:r.querySelector('.val').value,pw:r.querySelector('.pwd')?r.querySelector('.pwd').value:''}));
 box.getValue=()=>joinMulti(lines());
 box.getPw=()=>lines().filter(x=>x.v.trim()&&x.pw!=='').map(x=>x.v.trim()+': '+x.pw).join('\n');
 return box}
// Company / Individual: which fields belong to which
// Company fields: only for companies. Person fields: the individual, or the company's owner / director.
const COMPANY_F=/company|registration|vat|legal|incorporat/i;
const PERSON_F=/first name|last name|surname|full name|owner|director|birth|passport|personal id|id number|nationality|citizenship|home address|individual|gender/i;
const INDIV_DEFAULT=['First Name','Last Name','Date of Birth','Place of Birth','Nationality','Passport / ID Number','Home Address'];
const INDIV_F=PERSON_F;
const kindOfAcc=x=>/individual|person/i.test(String(x['Account Type']||(x._google&&(dOf(x)||{})['Account Type'])||''))?'Individual':'Company';
window.detBtnFor=x=>detBtn(x);
// Bing row -> Google_Accounts row (same meaning, Google's column names). Details stay with the Account ID.
const M3FULL={Jan:'January',Feb:'February',Mar:'March',Apr:'April',May:'May',Jun:'June',Jul:'July',Aug:'August',Sep:'September',Oct:'October',Nov:'November',Dec:'December'};
async function moveToGoogle(x){if(!PERM().admin)throw new Error('Only admins can move accounts');
 const id=String(x['Account ID']||'').trim();if(gaHas(id))throw new Error(id+' is already in Google_Accounts');
 const web=Object.keys(x).filter(k=>/^website/i.test(k)).sort().map(k=>String(x[k]||'').trim()).find(Boolean)||'';
 const tr=String(x.Transferred||'').trim().toLowerCase()==='yes'?'Transferred':'Not Transferred';
 const data={Date:M3FULL[String(x.Month||'').slice(0,3)]||'','Account ID':id,'Account Alias':x['Account Alias']||'',Vertical:x.Vertical||'',Website:web,Geo:x.GEO||x['Status GEO']||'','Transfer Status':tr,Owner:x.Owner||'',Status:x['Account Status']||'',Note:x.Note||'',Ante_POD_Owner:x.Ante_POD_Owner||''};
 Object.keys(data).forEach(k=>{if(!data[k])delete data[k]});
 const r=await fetch('/api/batch',{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify({ops:[{c:'gaccounts',op:'append',data}]})});const j=await r.json();const res=(j.results||[])[0];
 if(!r.ok||!res||!res.ok)throw new Error((res&&res.error)||j.error||'Could not add it to Google_Accounts');
 const g=window.__GA||(window.__GA={exists:true,headers:Object.keys(data),rows:[]});g.rows.push({row:res.row,values:g.headers.map(h=>data[h]||'')});if(window.__gaRender)window.__gaRender();
 // only after Google has it: remove the Bing row
 await db.collection('accounts').doc(x._k).delete();rows=rows.filter(y=>y._k!==x._k);render()}
function detBtn(x){const b=document.createElement('button');const n=dFilled(x),tot=DH().filter(h=>!/^updated (at|by)$/i.test(h)).length;
 b.className='detb'+(n?' has':'');b.textContent='🗂';b.title=n?'Account details: '+n+' of '+tot+' filled':'Add account details (company, VAT, phone, email…)';b.onclick=e=>{e.stopPropagation();openDetails(x)};return b}
function subDetails(){if(!db)return;db.collection('details').onSnapshot(x=>{DT={};x.docs.forEach(d=>DT[d.id]=d.data());const m=$('#acm');if(!(m&&m.classList.contains('on')))render()},()=>{})}
function openDetails(x){const id=String(x['Account ID']||'').trim();if(!id)return toast('This row has no Account ID');
 let m=$('#acm');if(!m){m=document.createElement('div');m.id='acm';m.innerHTML='<div class="bx"><div class="hd"><div><h3></h3><div class="sub"></div></div><button class="x" title="Close">✕</button></div><div class="sum"></div><div class="grid"></div><div class="ft"><span class="upd"></span><span style="flex:1"></span><button class="btn" data-a="c">Cancel</button><button class="btn p" data-a="s">Save details</button></div></div>';document.body.append(m);
  m.onclick=e=>{if(e.target===m)closeDetails()};m.querySelector('.x').onclick=closeDetails;m.querySelector('[data-a="c"]').onclick=closeDetails;document.addEventListener('keydown',e=>{if(e.key==='Escape'&&m.classList.contains('on'))closeDetails()})}
 const d=dOf(x)||{},ro=!canEdAcc(),hs=DH();
 m.querySelector('h3').textContent='Account details · '+id;
 m.querySelector('.sub').textContent=[x['Account Alias'],x['Agency Partner'],x.GEO].filter(Boolean).join(' · ');
 const pk=v=>v==='Active'?'ok':v==='Suspended'?'no':v==='Requested'?'wa':'mu';
 m.querySelector('h3').textContent='Account details · '+id+(x._google?' · Google':'');
 m.querySelector('.sum').innerHTML=(x._google?[['Status','<span class="pl '+pk(x['Account Status'])+'">'+esc(x['Account Status']||'—')+'</span>'],['Transfer',esc(x['Transfer Status']||'—')],['Vertical',esc(x.Vertical||'—')],['Owner',esc(x.Owner||'—')],['POD owner',esc(x.Ante_POD_Owner||'—')],['Month',esc(x.Month||'—')]]
  :[['Status','<span class="pl '+pk(x['Account Status'])+'">'+esc(x['Account Status']||'—')+'</span>'],['Detailed status',esc(x['Detailed Status']||'—')],['License',esc(x['License Status']||'—')],['Owner',esc(x.Owner||'—')],['POD owner',esc(x.Ante_POD_Owner||'—')],['Month',esc(x.Month||'—')]]).map(([k,v])=>'<div><span>'+k+'</span><b>'+v+'</b></div>').join('');
 const g=m.querySelector('.grid');g.innerHTML='';
 let kind=kindOfAcc(x);const kind0=kind;
 // header: Account ID (attached automatically) + Company / Individual switch
 const top=document.createElement('div');top.className='dtop';
 top.innerHTML='<div class="aidbox"><span>Account ID</span><b>'+esc(id)+'</b><em>attached automatically</em></div>';
 const sw=document.createElement('div');sw.className='segt kind';['Company','Individual'].forEach(k=>{const b=document.createElement('button');b.type='button';b.textContent=k==='Company'?'🏢 Company':'👤 Individual';b.dataset.k=k;b.disabled=ro;b.onclick=()=>{collect();kind=k;draw()};sw.append(b)});top.append(sw);
 const area=document.createElement('div');area.className='grid2';g.append(top,area);
 const vals={...d};
 const collect=()=>{area.querySelectorAll('[data-h]').forEach(i=>{if(i.dataset.multi){vals[i.dataset.h]=i.getValue();vals[pwColFor(i.dataset.h)]=i.getPw()}else vals[i.dataset.h]=i.value})};
 const sectionsFor=k=>{let list=hs.filter(h=>!/^updated (at|by)$/i.test(h)&&!isPw(h));INDIV_DEFAULT.forEach(f=>{if(!list.some(h=>h.toLowerCase()===f.toLowerCase()))list.push(f)});
  const comp=list.filter(h=>COMPANY_F.test(h)&&!PERSON_F.test(h)),pers=list.filter(h=>PERSON_F.test(h)),rest=list.filter(h=>!comp.includes(h)&&!pers.includes(h));
  // an individual has no director: hide director-only fields
  const persK=k==='Individual'?pers.filter(h=>!/director/i.test(h)):pers;
  return k==='Company'?[['🏢 Company',comp],['👤 Owner / Director',persK],['☎ Contact & bank',rest]]:[['👤 Person',persK],['☎ Contact & bank',rest]]};
 const draw=()=>{sw.querySelectorAll('button').forEach(b=>b.classList.toggle('on',b.dataset.k===kind));area.innerHTML='';
  sectionsFor(kind).forEach(([title,fs])=>{if(!fs.length)return;const sh=document.createElement('div');sh.className='dsec';sh.textContent=title;area.append(sh);
  fs.forEach(h=>{const l=document.createElement('label');const big=/address|note|comment|description/i.test(h);if(big)l.className='wide';
   const t=document.createElement('span');t.textContent=h;
   if(isMulti(h)){l.className='wide';l.append(t,multiField(h,vals[h]||'',ro,vals[pwColFor(h)]||''));area.append(l);return}
   const i=document.createElement(big?'textarea':'input');i.className='in';i.dataset.h=h;i.value=vals[h]||'';i.disabled=ro;if(/date of birth|birth ?date|\bdob\b/i.test(h))i.placeholder='DD.MM.YYYY';
   if(big)i.rows=2;l.append(t,i);area.append(l)})})};
 draw();
 // cards of this account (read from the Cards page; edit them there)
 const drawCards=()=>{if(!(PERM().admin||PL('card')!=='hidden'))return;const old=m.querySelector('.dcards');if(old)old.remove();const cs=Object.keys(CD).filter(k=>String(CD[k].code||'').trim().toLowerCase()===id.toLowerCase());
  const box=document.createElement('div');box.className='dcards';
  const open=cs.find(k=>CD[k].status==='Requested'),canReq=PERM().admin||PL('card')==='edit';
  box.innerHTML='<div class="dsec">💳 Cards <small>'+cs.length+'</small><span style="margin-left:auto;display:flex;gap:6px">'+(canReq?(open?'<span class="pl wa" title="Requested '+esc(CD[open].reqDate||'')+(CD[open].by?' by '+esc(CD[open].by):'')+'">Card requested · waiting</span>':'<button class="btn p" data-req="1" style="padding:3px 10px;font-size:12px" title="Request a card for '+esc(id)+'. Requested by: you">＋ Request card</button>'):'')+'<button class="btn" data-go="1" style="padding:3px 10px;font-size:12px">Open in Cards →</button></span></div>';
  if(!cs.length)box.insertAdjacentHTML('beforeend','<div class="dcempty">No card for '+esc(id)+' yet. Request one on the Cards page.</div>');
  cs.forEach(k=>{const c=CD[k],sec=CS[k]||{},num=String(sec.number||'').replace(/\s/g,''),cvv=String(sec.cvv||''),l4=num?num.slice(-4):String(c.last4||'');
   const grp=v=>v.replace(/(\d{4})(?=\d)/g,'$1 ');const st=c.frozen?'<span class="pl no">Frozen</span>':'<span class="pl '+(c.status==='Issued'?'ok':'mu')+'">'+esc(c.status||'Requested')+'</span>';
   const r=document.createElement('div');r.className='dcard';
   r.innerHTML='<div class="dcf"><span>Card number</span><b class="num" data-v="'+esc(grp(num))+'" data-m="'+(num?'•••• •••• •••• '+esc(l4):l4?'•••• '+esc(l4):'—')+'">'+(num?'•••• •••• •••• '+esc(l4):l4?'•••• '+esc(l4):'—')+'</b></div>'
    +'<div class="dcf"><span>CVV</span><b class="cvv" data-v="'+esc(cvv)+'" data-m="'+(cvv?'•••':'—')+'">'+(cvv?'•••':'—')+'</b></div>'
    +'<div class="dcf"><span>Expiry</span><b>'+esc(c.exp||'—')+'</b></div>'
    +'<div class="dcf"><span>Status</span>'+st+'</div>'
    +'<div class="dca">'+(num||cvv?'<button class="cp" data-a="eye" title="Show or hide">👁</button>':'')+(num?'<button class="cp" data-a="cpn" title="Copy card number">⧉</button>':'')+'</div>';
   r.querySelector('[data-a="eye"]')&&(r.querySelector('[data-a="eye"]').onclick=()=>r.querySelectorAll('[data-v]').forEach(b=>{const show=b.textContent===b.dataset.m;b.textContent=show?(b.dataset.v||'—'):b.dataset.m}));
   r.querySelector('[data-a="cpn"]')&&(r.querySelector('[data-a="cpn"]').onclick=async()=>{try{await navigator.clipboard.writeText(num);toast('Card number copied')}catch(e){toast('Copy not allowed here')}});
   box.append(r)});
  box.querySelector('[data-go]').onclick=()=>{closeDetails();const n=document.querySelector('.nav[data-v="card"]');if(n)n.click();const q=$('#cq');if(q){q.value=id;renderC()}};
  const rq=box.querySelector('[data-req]');if(rq)rq.onclick=()=>{const by=MEU().name||(ME||'');
   if(Object.values(CD).some(c=>String(c.code||'').trim().toLowerCase()===id.toLowerCase()&&c.status==='Requested'))return toast('A card for '+id+' is already requested');
   const cid='c'+Date.now().toString(36)+Math.random().toString(36).slice(2,5);saveCard(cid,{code:id,by,note:'',status:'Requested',reqDate:today(),name:id,bank:'',exp:''});renderC();renderMe&&renderMe();toast('Card requested for '+id+(by?' · requested by '+by:''));drawCards()};
  area.after(box)};
 drawCards();

 const ua=Object.keys(d).find(k=>/^updated at$/i.test(k)),ub=Object.keys(d).find(k=>/^updated by$/i.test(k));
 m.querySelector('.upd').textContent=ro?'👁 View only':(d[ua]?'Last saved '+d[ua]+(d[ub]?' by '+d[ub]:''):'Not saved yet');
 const sv=m.querySelector('[data-a="s"]');sv.style.display=ro?'none':'';sv.onclick=()=>{collect();const p={};
  Object.entries(vals).forEach(([h,v])=>{if(/^updated (at|by)$/i.test(h)||/^account id$/i.test(h))return;v=String(v??'').trim();if(v!==String(d[h]||'').trim())p[h]=v});
  if(kind!==kind0){if(x._google)p['Account Type']=kind;else{save(x,'Account Type',kind);x['Account Type']=kind}}
  if(!Object.keys(p).length){closeDetails();if(kind!==kind0)render();return}
  const k=id.toLowerCase();const isNew=!DT[k];DT[k]={...(DT[k]||{}),...p};flash('Saving…',0);
  db.collection('details').doc(k).update(isNew?{...p,'Account ID':id}:p).then(()=>{flash('● Saved',1);toast('Details saved for '+id)}).catch(()=>{flash('Not saved',0)});closeDetails();render();if(window.__gaRender)window.__gaRender()};
 // admin only: move a Bing account to Google (Google_Accounts tab), then remove it from Accounts
 let mv=m.querySelector('[data-a="mv"]');if(!mv){mv=document.createElement('button');mv.className='btn';mv.dataset.a='mv';m.querySelector('.ft').insertBefore(mv,m.querySelector('.ft').children[1])}
 mv.style.display=PERM().admin&&!x._google&&x._k?'':'none';mv.textContent='Move to Google →';delete mv.dataset.sure;mv.style.color='';mv.disabled=false;
 mv.onclick=async()=>{const lost=['Detailed Status','License Status','Agency Partner','Account Type','Transferred Date','Account XID'].filter(h=>String(x[h]||'').trim());
  if(!mv.dataset.sure){mv.dataset.sure=1;mv.style.color='var(--no)';mv.textContent='Sure? Move '+id+' to Google';if(lost.length)mv.title='Not kept (Google has no such column): '+lost.join(', ');return}
  mv.disabled=true;mv.textContent='Moving…';
  try{await moveToGoogle(x);closeDetails();toast(id+' moved to Google'+(lost.length?' · not kept: '+lost.join(', '):''))}
  catch(e){toast(e.message);mv.disabled=false;mv.textContent='Move to Google →';delete mv.dataset.sure;mv.style.color=''}};
 m.classList.add('on');const f=g.querySelector('.grid2 input[data-h],.grid2 textarea[data-h]');if(f&&!ro)setTimeout(()=>f.focus(),30)}
function closeDetails(){const m=$('#acm');if(m)m.classList.remove('on')}

// ---------- My work ----------
function renderMe(){const box=$('#meBody');if(!box)return;const m=MEU();
 const tasks=Object.entries(TK).filter(([,t])=>isMe(t.user)).map(([id,t])=>({id,t,s:tkState(t)})).sort((a,b)=>(a.t.status==='Done')-(b.t.status==='Done')||String(a.t.deadline||'9').localeCompare(String(b.t.deadline||'9')));
 const accs=rows.filter(x=>isMe(x.Owner)||isMe(x.Ante_POD_Owner));
 const cards=Object.keys(CD).filter(id=>isMe(CD[id].assignee)||isMe(CD[id].by)).map(cInfo);
 const webs=Object.keys(WS).filter(id=>!WS[id]._v&&(isMe(WS[id].assignee)||isMe(WS[id].by)));
 const wtodo=Object.entries(WR).filter(([,r])=>isMe(r.assignee)&&r.status!=='Done'&&r.status!=='Rejected').sort((a,b)=>String(a[1].created||'').localeCompare(String(b[1].created||'')));
 const wmine=Object.entries(WR).filter(([,r])=>isMe(r.by)&&!isMe(r.assignee)).sort((a,b)=>((a[1].status==='Done')-(b[1].status==='Done'))||String(b[1].created||'').localeCompare(String(a[1].created||'')));
 const wpill=r=>r.status==='Done'?'<span class="pl ok">✓ Done'+(r.doneAt?' · '+esc(r.doneAt):'')+'</span>':r.status==='Ready'?'<span class="pl ok">Ready · moving to Websites</span>':r.status==='In progress'?'<span class="pl wa">In progress</span>':r.status==='Rejected'?'<span class="pl no">Rejected</span>':'<span class="pl mu">Requested</span>';
 // card requests are a task for admins only (until the card is issued or rejected)
 const creq=PERM().admin?Object.entries(CD).filter(([,c])=>!['Issued','Rejected'].includes(c.status||'Requested')).sort((a,b)=>String(a[1].reqDate||'').localeCompare(String(b[1].reqDate||''))):[];
 const open=tasks.filter(x=>x.t.status!=='Done'),late=open.filter(x=>x.s==='late');
 const nb=$('#men');if(nb)nb.textContent=(open.length+wtodo.length+creq.length)||'';
 if(!$('#v-me').classList.contains('on'))return;
 $('#meCards').innerHTML=(m.name?'':'<div class="card sc" style="grid-column:1/-1;background:var(--was)"><div><span class="lbl">No user name yet</span><b style="font-size:14px">Ask an admin to set your user name on Users &amp; Access</b></div></div>')+stat('Open tasks',open.length,'✓','var(--prs)','var(--pr)')+stat('Website requests to do',wtodo.length,'⌁','var(--was)','var(--wa)')+(PERM().admin?stat('Card requests to do',creq.length,'▭','var(--was)','var(--wa)'):'')+stat('Overdue',late.length,'!','var(--nos)','var(--no)')+stat('My accounts',accs.length,'☰','var(--oks)','var(--ok)')+stat('My cards',cards.length,'▭','var(--hov)','var(--mu)')+stat('My websites',webs.length,'⌁','var(--hov)','var(--mu)');
 const sec=(t,n,head,body,empty)=>'<div class="card" style="margin-bottom:12px"><div class="chead"><h2>'+t+'</h2><span class="badge">'+n+'</span></div>'+(n?'<div class="tw"><table class="sm wide"><thead><tr>'+head.map(h=>'<th>'+h+'</th>').join('')+'</tr></thead><tbody>'+body+'</tbody></table></div>':'<div class="note" style="padding:14px">'+empty+'</div>')+'</div>';
 const pk=v=>v==='Active'?'ok':v==='Suspended'?'no':v==='Requested'?'wa':'mu';
 let h=sec('My tasks',tasks.length,['Task','Account','Deadline','Status'],tasks.map(({id,t,s})=>'<tr'+(s==='late'&&t.status!=='Done'?' style="background:var(--nos)"':s==='soon'&&t.status!=='Done'?' style="background:var(--was)"':'')+'><td>'+esc(t.task)+'</td><td>'+esc(t.account||'—')+'</td><td>'+esc(t.deadline||'—')+(s==='late'&&t.status!=='Done'?' <span class="pl no">Overdue</span>':'')+'</td><td data-tk="'+esc(id)+'"></td></tr>').join(''),'No tasks for you.');
 if(PERM().admin)h+=sec('Card requests to do',creq.length,['Account ID','Platform','Requested by','Since','Status',''],creq.map(([id,c])=>'<tr><td><b>'+esc(c.code||'—')+'</b></td><td>'+(c.platform?esc(c.platform):'<span class="pl wa">Not chosen</span>')+'</td><td>'+esc(c.by||'—')+'</td><td>'+esc(c.reqDate||'—')+'</td><td><span class="pl wa">'+esc(c.status||'Requested')+'</span></td><td><button class="btn" data-copen="'+esc(id)+'" style="padding:3px 9px;font-size:12px">Open</button></td></tr>').join(''),'No card requests waiting.');
 h+=sec('Website requests to do',wtodo.length,['Domain','Account ID','GEO','Vendor','Note','Requested by','Since','Progress'],wtodo.map(([id,r])=>'<tr><td><b>'+esc(r.domain||'—')+'</b>'+(r.bt>1?' <span class="pl mu">'+r.bn+' of '+r.bt+'</span>':'')+'</td><td>'+esc(r.account||'—')+'</td><td>'+esc(r.geo||'—')+'</td><td>'+esc(r.vendor||'—')+'</td><td>'+esc(r.note||'')+'</td><td>'+esc(r.by||'—')+'</td><td>'+esc(r.created||'—')+'</td><td data-wr="'+esc(id)+'"></td></tr>').join(''),'No website requests assigned to you.');
 h+=sec('My accounts',accs.length,['Account ID','Alias','Status','Detailed status','GEO','Vertical'],accs.map(x=>'<tr><td><b>'+esc(x['Account ID'])+'</b></td><td>'+esc(x['Account Alias']||'—')+'</td><td><span class="pl '+pk(x['Account Status'])+'">'+esc(x['Account Status']||'—')+'</span></td><td>'+esc(x['Detailed Status']||'—')+'</td><td>'+esc(x.GEO||'—')+'</td><td>'+esc(x.Vertical||'—')+'</td></tr>').join(''),'No accounts where you are the Owner.');
 h+=sec('My cards',cards.length,['Account ID','Card label','Card number','CVV','Expiry','Status','State'],cards.map(o=>{const c=o.c,sx=CS[o.id]||{};return '<tr'+(o.st==='tofreeze'?' style="background:var(--nos)"':'')+'><td><b>'+esc(c.code)+'</b></td><td>'+esc(c.name||'—')+'</td><td style="font-family:ui-monospace,monospace">'+esc(sx.number||(c.last4?'•••• '+c.last4:'—'))+'</td><td style="font-family:ui-monospace,monospace">'+esc(sx.cvv||'—')+'</td><td>'+esc(c.exp||'—')+'</td><td>'+esc(c.status||'Requested')+'</td><td>'+(o.st==='tofreeze'?'<span class="pl no">⚠ Freeze needed</span>':o.st==='frozen'?'<span class="pl frzp">❄ Frozen</span>':o.st==='active'?'<span class="pl ok">Active</span>':'<span class="pl wa">Pending</span>')+'</td></tr>'}).join(''),'No cards assigned to you.');
 h+=sec('My websites',webs.length,['Website','Account','GEO','Vendor','IP / root password'],webs.map(id=>{const w=WS[id];return '<tr><td><b>'+esc(w.link)+'</b></td><td>'+esc(w.acc||'—')+'</td><td>'+esc(w.geo||'—')+'</td><td>'+esc(w.vendor||'—')+'</td><td style="font-family:ui-monospace,monospace">'+esc((WC[id]&&WC[id].secret)||'—')+'</td></tr>'}).join(''),'No websites assigned to you.');
 h+=sec('Website requests I made',wmine.filter(([,r])=>r.status!=='Done'&&r.status!=='Rejected').length+(wmine.some(([,r])=>r.status==='Done')?' open · '+wmine.filter(([,r])=>r.status==='Done').length+' done':''),['Domain','Account ID','Assigned to','Requested','Note','Progress'],wmine.map(([,r])=>'<tr'+(r.status==='Done'?' style="opacity:.75"':'')+'><td><b>'+esc(r.domain||'—')+'</b></td><td>'+esc(r.account||'—')+'</td><td>'+(r.assignee?esc(r.assignee):'<span style="color:var(--mu)">Not assigned</span>')+'</td><td>'+esc(r.created||'—')+'</td><td>'+esc(r.note||'')+'</td><td>'+wpill(r)+'</td></tr>').join(''),'No website requests from you.');
 box.innerHTML=h;
 box.querySelectorAll('[data-copen]').forEach(b=>b.onclick=()=>{const n=document.querySelector('.nav[data-v="card"]');if(n)n.click();CF.f='pend';$('#cq').value=(CD[b.dataset.copen]||{}).code||'';renderC()});
 box.querySelectorAll('[data-wr]').forEach(td=>{const id=td.dataset.wr,r=WR[id];const d=dd(WRP.filter(p=>p!=='Done'),r.status||'Requested',v=>{if(v==='Ready'){if(!wrReady(id))renderMe();return}saveWRp(id,{status:v,progressAt:today()})},'c');d.style.minWidth='110px';td.append(d);
  if(PL('web')==='edit'||PERM().admin){const b=document.createElement('button');b.className='btn';b.style.cssText='margin-left:6px;padding:3px 9px;font-size:12px';b.textContent='Open';b.title='Open it in Website Accounts → Website requests';b.onclick=()=>{const n=document.querySelector('.nav[data-v="web"]');if(n)n.click();setWTab('req');$('#wrq').value=r.domain||r.account||'';renderWR()};td.append(b)}});
 box.querySelectorAll('[data-tk]').forEach(td=>{const id=td.dataset.tk,t=TK[id];const d=dd(TST,t.status||'To do',v=>{const p={status:v,doneAt:v==='Done'?today():''};TK[id]={...TK[id],...p};renderMe();renderTasks();if(db){flash('Saving…',0);db.collection('tasks').doc(id).update(p).then(()=>flash('● Saved',1)).catch(()=>{})}},'c');d.style.minWidth='110px';td.append(d)})}

// ---------- Users & Access page (admins) ----------
let US={};const UQ={q:''};
const PG=()=>(window.__CFG&&window.__CFG.pages)||[];
const LVN={none:'Hidden',view:'View',edit:'Edit',import:'Import'};
function subUsers(){if(!db||!PERM().admin)return;db.collection('users').onSnapshot(x=>{US={};x.docs.forEach(d=>US[d.id]=d.data());const a=document.activeElement;if(!(a&&a.closest&&a.closest('#ubody')))renderUsers()},()=>{})}
function saveU(id,patch){US[id]={...(US[id]||{}),...patch};renderUsers();flash('Saving…',0);db.collection('users').doc(id).set(US[id]).then(()=>flash('● Saved',1)).catch(()=>{flash('Not saved',0);toast('Could not save')})}
function defaultPages(){return Object.fromEntries(PG().map(p=>[p.k,p.k==='dash'?'view':'none']))}
function renderUsers(){const H=$('#uhead'),B=$('#ubody');if(!H||!B)return;const pages=PG();
 const env=(window.__CFG&&window.__CFG.envAdmins)||[];
 const cs=$('#ucopy');if(cs){const k=Object.keys(US).sort().join('|');if(cs.dataset.k!==k){cs.dataset.k=k;cs.innerHTML='<option value="">Dashboard only</option><option value="*view">View everything</option><option value="*edit">Edit everything</option>'+Object.keys(US).sort().map(e=>'<option value="'+esc(e)+'">Same as '+esc(e)+'</option>').join('')}}
 const SH={dash:'Dashboard',rec:'Records',xfer:'Transfers',web:'Websites',card:'Cards',task:'Tasks',req:'Requests',dir:'Directory',set:'Dropdowns',imp:'Import/Export',pb:'Postbacks'};H.innerHTML='<tr><th>Person</th><th>User name</th><th>Role</th>'+pages.map(p=>'<th title="'+esc(p.n)+'">'+esc(SH[p.k]||p.n)+'</th>').join('')+'<th>Web import</th><th>Fields</th><th>Access</th><th></th></tr>';
 const q=UQ.q.toLowerCase();const envL=(window.__CFG&&window.__CFG.envAdmins)||[];const ids=Object.keys(US).filter(e=>!envL.includes(e)&&(!q||e.includes(q)||String(US[e].name||'').toLowerCase().includes(q))).sort();
 $('#ucnt').textContent=(ids.length+env.length)+' people';B.innerHTML='';
 env.forEach(e=>{const tr=document.createElement('tr');tr.innerHTML='<td><b>'+esc(e)+'</b></td><td></td><td><span class="pl ok">Admin</span></td><td colspan="'+(pages.length+3)+'" style="color:var(--mu)">Always admin (set in the app settings, ADMIN_EMAILS)</td><td><span class="pl ok">Active</span></td><td></td>';tr.children[1].append(nameInput(e,US[e]||{},true));B.append(tr)});
 ids.forEach(e=>{const u=US[e]||{},adm=u.role==='admin',off=u.disabled===true;const tr=document.createElement('tr');if(off)tr.style.opacity='.55';
  const td=x=>{const c=document.createElement('td');if(typeof x==='string')c.innerHTML=x;else if(x)c.append(x);tr.append(c);return c};
  td('<b>'+esc(e)+'</b>');td(nameInput(e,u));
  {const s=document.createElement('select');s.className='in';s.style.cssText='padding:3px 6px';s.innerHTML='<option value="member">Member</option><option value="manager">Manager</option><option value="admin">Admin</option>';s.value=adm?'admin':(u.role==='manager'?'manager':'member');s.title='Member: cannot change Transferred and Ante_POD_Owner. Manager: can. Admin: everything.';s.onchange=()=>saveU(e,{role:s.value});td(s)}
  pages.forEach(p=>{if(adm){td('<span style="color:var(--mu)">All</span>');return}const cur=(u.pages||{})[p.k]||'none';const s=document.createElement('select');s.className='in ulv ulv-'+cur;s.style.cssText='padding:3px 6px';p.lv.forEach(l=>{const o=document.createElement('option');o.value=l;o.textContent=p.k==='imp'&&l==='view'?'Export':LVN[l];s.append(o)});s.value=cur;s.onchange=()=>saveU(e,{pages:{...(u.pages||defaultPages()),[p.k]:s.value}});td(s)});
  if(adm)td('<span style="color:var(--mu)">Yes</span>');else{const c=document.createElement('input');c.type='checkbox';c.checked=!!u.webImport;c.disabled=((u.pages||{}).web!=='edit');c.title=c.disabled?'Give Edit on Website Accounts first':'Allow Import from Account Records';c.onchange=()=>saveU(e,{webImport:c.checked});td(c)}
  if(adm)td('<span style="color:var(--mu)">All</span>');else{const fl=Array.isArray(u.fields)?u.fields:[];const b=document.createElement('button');b.className='btn';b.style.cssText='padding:3px 10px;font-size:12px';const lk=fl.length?COLS.filter(c=>!fl.includes(c)):[];b.textContent=lk.length?'🔒 '+lk.length+' locked':'All';b.title=lk.length?'Cannot change: '+lk.join(', '):'May change every account field';if(lk.length)b.style.color='var(--no)';b.onclick=ev=>{ev.stopPropagation();fieldPick(b,fl,v=>saveU(e,{fields:v}))};td(b)}
  {const b=document.createElement('button');b.className='pl '+(off?'no':'ok');b.style.cssText='border:0;cursor:pointer';b.textContent=off?'Blocked':'Active';b.title=off?'Click to give access back':'Click to block this person';b.onclick=()=>saveU(e,{disabled:!off});td(b)}
  {const x=document.createElement('button');x.className='dbtn';x.textContent='🗑 Remove';x.onclick=()=>askDel('Remove '+e+'?','This person will be blocked from the dashboard and their permissions deleted.',()=>{delete US[e];db.collection('users').doc(e).delete().then(()=>flash('● Saved',1)).catch(()=>toast('Could not remove'));renderUsers()});td(x)}
  B.append(tr)});
 if(!ids.length&&!env.length)B.innerHTML='<tr><td colspan="'+(pages.length+7)+'" style="text-align:center;color:var(--mu);padding:24px">No people added yet.</td></tr>'}
function nameInput(e,u,envAdmin){const i=document.createElement('input');i.className='in ed';i.style.cssText='width:130px;padding:3px 8px';i.placeholder='User name';i.value=u.name||'';i.title='Used in Owner, Tasks and Assigned to. Use the same spelling as in the Owner column.';
 i.onchange=()=>{const v=i.value.trim();if(v&&Object.entries(US).some(([k,x])=>k!==e&&String(x.name||'').toLowerCase()===v.toLowerCase())){toast('Another person already has this user name');i.value=u.name||'';return}saveU(e,envAdmin?{...(US[e]||{}),role:'admin',name:v}:{name:v})};i.onkeydown=ev=>{if(ev.key==='Enter')i.blur()};return i}
function fieldPick(anchor,sel,cb){closePop();const r=anchor.getBoundingClientRect();const p=document.createElement('div');p.className='pop';p.b=anchor;p.style.left=Math.max(8,Math.min(r.left,innerWidth-300))+'px';p.style.top=(r.bottom+4)+'px';p.style.minWidth='280px';
 // stored as the list of fields the person MAY change ([] = all); shown as: ticked = may change, unticked = locked 🔒
 const S2=new Set(sel.length?sel:COLS);p.innerHTML='<div style="padding:8px 10px;font-size:12px;color:var(--mu)">Untick the columns this person may <b>not</b> change in Account Records. They see those cells with a 🔒.</div><div class="opts" style="max-height:320px"></div><div style="display:flex;gap:6px;padding:8px 10px;border-top:1px solid var(--bd)"><button class="btn" data-a="all">Allow all</button><button class="btn p" data-a="ok" style="margin-left:auto">Save</button></div>';
 const L=p.querySelector('.opts');COLS.forEach(f=>{const l=document.createElement('label');l.className='opt';l.style.cssText='display:flex;gap:8px;align-items:center';const c=document.createElement('input');c.type='checkbox';c.checked=S2.has(f);const t=document.createElement('span');const paint=()=>{t.textContent=(c.checked?'':'🔒 ')+f;t.style.color=c.checked?'':'var(--no)'};paint();c.onchange=()=>{c.checked?S2.add(f):S2.delete(f);paint()};l.append(c,t);L.append(l)});
 p.onclick=ev=>{ev.stopPropagation();const a=ev.target.dataset&&ev.target.dataset.a;if(a==='all'){closePop();cb([])}if(a==='ok'){closePop();const ok=COLS.filter(f=>S2.has(f));cb(ok.length===COLS.length?[]:ok)}};document.body.append(p);pp=p}
{const q=$('#uq');if(q)q.oninput=()=>{UQ.q=q.value.trim();renderUsers()}}
{const b=$('#uadd');if(b)b.onclick=()=>{const e=$('#uem').value.trim().toLowerCase(),m=$('#umsg');m.textContent='';
 if(!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(e)){m.textContent='Enter a full email address';return}
 if(US[e]||((window.__CFG&&window.__CFG.envAdmins)||[]).includes(e)){m.textContent='This person is already on the list';return}
 const role=$('#urole').value,src=$('#ucopy').value;let pages=defaultPages(),fields=[],webImport=false;
 if(src==='*view')pages=Object.fromEntries(PG().map(p=>[p.k,'view']));else if(src==='*edit')pages=Object.fromEntries(PG().map(p=>[p.k,p.lv[p.lv.length-1]]));else if(src&&US[src]){pages={...(US[src].pages||pages)};fields=[...(US[src].fields||[])];webImport=!!US[src].webImport}
 const nm=$('#unm').value.trim();if(nm&&Object.values(US).some(x=>String(x.name||'').toLowerCase()===nm.toLowerCase())){m.textContent='Another person already has this user name';return}$('#unm').value='';saveU(e,{name:nm,role,pages,fields,webImport,added:today(),addedBy:(window.__CFG&&window.__CFG.user&&window.__CFG.user.email)||''});$('#uem').value='';toast(e+' added')}}

// ---------- restore a backup from the old claude.ai dashboard ----------
$('#bkres').onchange=async e=>{const f=e.target.files[0];e.target.value='';if(!f)return;const msg=$('#bkmsg');
 let b;try{b=JSON.parse(await f.text())}catch(x){msg.textContent='This file is not a dashboard backup.';return}
 if(!b||b.kind!=='account-dashboard-backup'){msg.textContent='This file is not a dashboard backup.';return}
 const C=['websites','webcreds','cards','cardsecrets','tasks','webreqs','requests','reqmeta'];
 const cnt=C.map(c=>[c,Object.keys(b[c]||{}).length]);const tot=cnt.reduce((a,x)=>a+x[1],0);
 askDel('Restore this backup?','Backup from '+String(b.at||'').slice(0,16).replace('T',' ')+': '+cnt.filter(x=>x[1]).map(x=>x[1]+' '+x[0]).join(', ')+'. Records with the same id are replaced. Account fields that are empty in your Accounts tab are filled from the backup, and card-request accounts missing from the tab are added.',async()=>{
  window.__SRC='import';const jobs=[];C.forEach(c=>Object.entries(b[c]||{}).forEach(([id,d])=>{if(d&&!d._v)jobs.push(db.collection(c).doc(id).set(d))}));
  let filled=0,added=0;const byKey=new Map(rows.map(x=>[ik(x['Account ID'])+'|'+ik(x['Account Alias']||''),x])),ids=new Set(rows.map(x=>ik(x['Account ID'])));
  (b.accounts||[]).forEach(({id,data})=>{if(!data||!data['Account ID'])return;const x=byKey.get(ik(data['Account ID'])+'|'+ik(data['Account Alias']||''));
   if(x){const p={};Object.entries(data).forEach(([k,v])=>{if(['n','_k','Month'].includes(k))return;if(String(v??'').trim()!==''&&String(x[k]??'').trim()==='')p[k]=v});if(Object.keys(p).length){filled++;jobs.push(db.collection('accounts').doc(x._k).update(p))}}
   else if(!ids.has(ik(data['Account ID']))&&String(data.Source||'').startsWith('Card request')){ids.add(ik(data['Account ID']));added++;const {n,...d}=data;jobs.push(db.collection('accounts').doc('restore-'+id).set(d))}});
  window.__SRC='';msg.style.color='var(--mu)';msg.textContent='Writing '+jobs.length+' records to the Google Sheet…';
  const r=await Promise.allSettled(jobs);const bad=r.filter(x=>x.status==='rejected').length;
  msg.style.color=bad?'var(--no)':'var(--ok)';msg.textContent=bad?bad+' of '+jobs.length+' records could not be written. Run the restore again.':'Restored '+tot+' records, filled '+filled+' accounts, added '+added+' card-request accounts.';
  if(claude.__refresh)claude.__refresh();toast('Backup restored')},'Restore')};
$('#addAcc').onclick=()=>{const i=$('#nid').value.trim(),a=$('#nal').value.trim();if(!i)return toast('Enter an Account ID');const r={_k:'a'+Date.now(),n:Math.max(0,...rows.map(x=>x.n||0))+1,Month:S.month==='All months'?curMonth():S.month,'Account ID':i,'Account Alias':a};Object.keys(OPT).forEach(k=>r[k]=OPT[k][0]);r['Account Status']='Requested';r.Transferred='No';r.POD_Owner=r.GEO=r.VAT='';$('#nid').value=$('#nal').value='';if(db){const{_k,...d}=r;flash('Saving…',0);db.collection('accounts').doc(_k).set(d).then(()=>flash('● Saved',1)).catch(()=>{flash('Not saved',0);toast('Could not save')})}else{rows.push(r);render()}toast('Account added')};

// dropdown settings
// lists saved in the sheet (tab app_options) replace the built-in ones
window.__applyOptions=o=>{let ch=false;Object.entries(o||{}).forEach(([k,v])=>{if(k in OPT&&Array.isArray(v)&&v.length&&JSON.stringify(OPT[k])!==JSON.stringify(v)){OPT[k]=v;ch=true}});drawSettings();if(ch)try{drawVSFilters()}catch(e){}if(ch&&typeof render==='function')try{render()}catch(e){}};
const canSet=()=>PERM().admin||PL('set')==='edit';
async function saveOpt(k,list,msg){try{const r=await fetch('/api/options',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({field:k,options:list})});const j=await r.json();if(!r.ok)throw new Error(j.error||'Not saved');
  OPT[k]=j.options;drawSettings();try{drawVSFilters();render()}catch(e){}toast(msg+(j.sheet==='sheet dropdown updated'?' · sheet dropdown updated':''))}catch(e){toast(e.message);drawSettings()}}
function drawSettings(){const g=$('#setGrid');if(!g)return;const ed=canSet();
 $('#setSub').textContent=ed?'Add, rename or remove the options of each dropdown. Changes are saved to the Google Sheet (tab app_options) and the sheet\'s own dropdowns are updated too. Accounts keep their current value when an option is renamed or removed.':'You can view these lists. Ask an admin for Edit on Dropdown Settings to change them.';
 g.innerHTML=Object.keys(OPT).map(k=>`<div class="card" data-k="${esc(k)}"><div class="chead"><h2>${esc(k)}</h2><span class="badge">${OPT[k].length} options</span></div><div class="chips">${OPT[k].map((o,i)=>`<div class="chip" data-i="${i}"><span>${esc(o)}</span>${ed?`<div><button class="mini" data-a="ren" title="Rename">✎</button><button class="mini" data-a="del" title="Remove">✕</button></div>`:''}</div>`).join('')}</div>${ed?`<div class="add"><input class="in" placeholder="New option…" maxlength="80"><button class="btn p" data-a="add">Add</button></div>`:''}</div>`).join('');
 if(!ed)return;
 g.querySelectorAll('.card[data-k]').forEach(card=>{const k=card.dataset.k,inp=card.querySelector('.add .in'),addB=card.querySelector('[data-a=add]');
  const add=()=>{const v=inp.value.replace(/\s+/g,' ').trim();if(!v)return inp.focus();if(OPT[k].some(o=>o.toLowerCase()===v.toLowerCase()))return toast('"'+v+'" is already in '+k);addB.disabled=true;saveOpt(k,[...OPT[k],v],'Added "'+v+'" to '+k)};
  addB.onclick=add;inp.onkeydown=e=>{if(e.key==='Enter')add()};
  card.querySelectorAll('.chip').forEach(ch=>{const i=+ch.dataset.i,o=OPT[k][i];
   ch.querySelector('[data-a=del]').onclick=e=>{const b=e.currentTarget;if(OPT[k].length<2)return toast('Keep at least one option');
    if(!b.dataset.sure){const used=rows.filter(r=>r[k]===o).length;b.dataset.sure=1;b.textContent='Remove?';b.title=used?used+' account(s) use it and keep it':'';b.style.width='auto';b.style.color='var(--no)';return}
    saveOpt(k,OPT[k].filter((_,j)=>j!==i),'Removed "'+o+'" from '+k)};
   ch.querySelector('[data-a=ren]').onclick=()=>{ch.innerHTML='';const t=document.createElement('input');t.className='in';t.value=o;t.maxLength=80;t.style.cssText='flex:1;height:30px';const s=document.createElement('button');s.className='btn p';s.textContent='Save';s.style.height='30px';const c=document.createElement('button');c.className='btn';c.textContent='✕';c.style.height='30px';
    const go=()=>{const v=t.value.replace(/\s+/g,' ').trim();if(!v||v===o)return drawSettings();if(OPT[k].some((x,j)=>j!==i&&x.toLowerCase()===v.toLowerCase()))return toast('"'+v+'" is already in '+k);saveOpt(k,OPT[k].map((x,j)=>j===i?v:x),'Renamed "'+o+'" to "'+v+'"')};
    s.onclick=go;c.onclick=drawSettings;t.onkeydown=e=>{if(e.key==='Enter')go();if(e.key==='Escape')drawSettings()};const w=document.createElement('div');w.style.cssText='display:flex;gap:6px;flex:1';w.append(t,s,c);ch.append(w);t.focus();t.select()}})})}
setTimeout(()=>{drawSettings();if(window.__OPTS)window.__applyOptions(window.__OPTS)},0);


// ---------- shared ----------
const pad=n=>String(n).padStart(2,'0');
const curKey=new Date().getFullYear()+'-'+pad(new Date().getMonth()+1);
const keyLabel=k=>{const[y,m]=k.split('-');return new Date(+y,+m-1,1).toLocaleString('en-US',{month:'short'})+' '+y};
const CUR=keyLabel(curKey),DEADLINE=24,DEF_ROWS=20,RTYPES=['New domain','Renewal','Transfer','License','Takedown','Other'];
let isAdmin=false,R={},META={},RM=curKey;
const esc=s=>String(s??'').replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
const stat=(l,v,ic,bg,fg)=>`<div class="card sc"><div><span class="lbl">${l}</span><b>${v}</b></div><div class="ic" style="background:${bg};color:${fg}">${ic}</div></div>`;
const webs=x=>Object.keys(x).filter(c=>isWeb(c)&&String(x[c]||'').trim()).sort((a,b)=>+a.slice(8)-+b.slice(8)).map(c=>String(x[c]).trim());

// ---------- page 1: monthly transfers ----------
const XS={m:'All months',st:'all',as:'all',ls:'all',geo:'All GEOs'};
const XG=[['st','Stage','Transferred',[['all','All'],['Preparing','Preparing'],['Onboarding','Onboarding'],['Yes','Transferred']]],['as','Status','Account Status',[['all','All'],['Active','Active'],['Suspended','Suspended'],['Requested','Requested']]],['ls','License','License Status',[['all','All'],['License Obtained','License Obtained'],['Apply for License','Apply for License'],['License Denied','License Denied']]]];
const xBase=()=>rows.filter(x=>x.Transferred&&x.Transferred!=='No'&&(XS.m==='All months'||x.Month===XS.m));
const xFilt=(skip)=>xBase().filter(x=>XG.every(g=>g[0]===skip||XS[g[0]]==='all'||x[g[2]]===XS[g[0]])&&(XS.geo==='All GEOs'||(x.GEO||'Not set')===XS.geo));
function renderX(){
 const r=xFilt(),cnt=(f)=>r.filter(f).length;
 $('#xm').textContent=XS.m;
 const m=$('#xmdd');m.innerHTML='';m.append(dd(monthList(),XS.m,v=>{XS.m=v;renderX()}));
 const geos=['All GEOs',...[...new Set(xBase().map(x=>x.GEO||'Not set'))].sort()];
 if(!geos.includes(XS.geo))XS.geo='All GEOs';
 const gw=$('#xgdd');gw.innerHTML='';gw.append(dd(geos,XS.geo,v=>{XS.geo=v;renderX()}));
 $('#xclr').onclick=()=>{Object.assign(XS,{m:'All months',st:'all',as:'all',ls:'all',geo:'All GEOs'});renderX()};
 XG.forEach((g,i)=>{const w=$('#xf'+(i+1)),base=xFilt(g[0]);w.innerHTML='<span class="lbl" style="align-self:center;min-width:56px">'+g[1]+'</span>';
  g[3].forEach(o=>{const b=document.createElement('button');b.className='chp'+(XS[g[0]]===o[0]?' on':'');b.innerHTML=o[1]+'<i>'+base.filter(x=>o[0]==='all'||x[g[2]]===o[0]).length+'</i>';b.onclick=()=>{XS[g[0]]=o[0];renderX()};w.append(b)})});
 const xc=(l,g,v,ic,bg,fg)=>`<button class="card sc xc${XS[g]===v?' on':''}" data-g="${g}" data-v="${v}"><div><span class="lbl">${l}</span><b>${xFilt(g).filter(x=>x[XG.find(o=>o[0]===g)[2]]===v).length}</b></div><div class="ic" style="background:${bg};color:${fg}">${ic}</div></button>`;
 $('#xCards').innerHTML=xc('Preparing','st','Preparing','⏳','var(--was)','var(--wa)')+xc('Onboarding','st','Onboarding','➜','var(--prs)','var(--pr)')+xc('Transferred','st','Yes','⇄','var(--oks)','var(--ok)')+xc('Active','as','Active','✓','var(--oks)','var(--ok)')+xc('Suspended','as','Suspended','⏸','var(--nos)','var(--no)')+xc('License Denied','ls','License Denied','!','var(--nos)','var(--no)');
 $('#xCards').querySelectorAll('.xc').forEach(b=>b.onclick=()=>{const g=b.dataset.g;XS[g]=XS[g]===b.dataset.v?'all':b.dataset.v;renderX()});
 const gs=[...new Set(r.map(x=>x.GEO||'Not set'))].sort();
 const g=gs.map(G=>{const a=r.filter(x=>(x.GEO||'Not set')===G);return[G,a.filter(x=>x.Transferred==='Preparing').length,a.filter(x=>x.Transferred==='Onboarding').length,a.filter(x=>x.Transferred==='Yes').length,a.filter(x=>isActive(x)).length,a.filter(x=>x['Account Status']==='Suspended').length,a.filter(x=>x['License Status']==='License Denied').length,a.length]});
 const T=[0,1,2,3,4,5,6,7].map(i=>i?g.reduce((s,o)=>s+o[i],0):'Total');
 const row=(o,c)=>`<tr class="${c||''}"><td>${esc(o[0])}</td>`+o.slice(1).map(v=>`<td class="num">${v}</td>`).join('')+'</tr>';
 $('#xGeo').innerHTML=g.length?g.map(o=>row(o)).join('')+row(T,'tot'):'<tr><td colspan="8" style="text-align:center;color:var(--mu);padding:24px">No accounts match these filters.</td></tr>';
 $('#xpc').textContent=r.length+' accounts';
 const B=$('#xPlan');B.innerHTML='';
 const pk=v=>v==='Active'?'ok':v==='Suspended'?'no':v==='Requested'?'wa':'mu',lk=v=>v==='License Obtained'?'ok':v==='License Denied'?'no':v==='Apply for License'?'wa':'mu';
 r.forEach(x=>{const tr=document.createElement('tr');
  tr.innerHTML=`<td class="id">${esc(x['Account ID'])}</td><td>${esc(x['Account Alias'])}</td><td>${esc(x.GEO||'—')}</td><td>${esc(x['Agency Partner']||'—')}</td><td></td><td>${esc(x['Transfer Stage Date']||'—')}</td><td>${esc(x['Transferred Date']||'—')}</td><td></td><td></td><td>${esc(x.Owner||'—')}</td>`;
  tr.children[4].append(dd(OPT.Transferred,x.Transferred||'Select…',v=>{x.Transferred=v;save(x,'Transferred',v,link(x,'Transferred',v));render()},'c'));tr.children[7].append(dd(OPT['Account Status'],x['Account Status']||'Select…',v=>{x['Account Status']=v;save(x,'Account Status',v,link(x,'Account Status',v));render()},'c s-'+(x['Account Status']||'').toLowerCase()));
  tr.children[8].append(dd(OPT['License Status'],x['License Status']||'Select…',v=>{x['License Status']=v;save(x,'License Status',v);render()},'c'));B.append(tr)});
 if(!r.length)B.innerHTML='<tr><td colspan="10" style="text-align:center;color:var(--mu);padding:24px">No accounts are in transfer for these filters.</td></tr>';
}

// ---------- page 2: website accounts ----------
let WS={},WC={};const WF={ai:'all',st:'all',ls:'all',dm:'all',vn:'all',cb:'all',nt:'all',k:false},WN={geo:'',acc:''};
const nrm=u=>String(u||'').toLowerCase().trim().replace(/^[a-z]+:\/\//,'').replace(/^www\./,'').split(/[\/?#\s]/)[0];
const accOf=w=>w.acc?(rows.find(x=>x['Account ID']===w.acc)||null):accFor(w.link);
const accFor=l=>{const k=nrm(l);if(!k)return null;return rows.find(x=>webs(x).some(w=>nrm(w)===k))||null};
function fieldOf(a,link){const k=nrm(link);return k?Object.keys(a).find(c=>isWeb(c)&&nrm(a[c])===k)||null:null}
const DACT=['Active','Review','Killed Domain'];
function actOf(a,f){return a[f+' Action']||(a[f+' Cancelled']?'Killed Domain':'Active')}
function wCancelled(a,link){const f=a&&fieldOf(a,link);return f&&actOf(a,f)==='Killed Domain'?(a[f+' Cancelled']||'yes'):''}
function setAction(a,f,v){const ac=v==='Active'?'':v,cd=v==='Killed Domain'?today():'';a[f+' Action']=ac;a[f+' Cancelled']=cd;save(a,f,a[f],{[f+' Action']:ac,[f+' Cancelled']:cd});render()}
// small action menu (no search box) used by the website signs
function actMenu(b,items){const was=pp;closePop();if(was&&was.b===b)return;const r=b.getBoundingClientRect();const p=document.createElement('div');p.className='pop amenu';p.b=b;p.style.left=Math.max(8,Math.min(r.left-10,innerWidth-270))+'px';p.style.top=(r.bottom+4)+'px';p.style.minWidth='250px';
 const L=document.createElement('div');L.className='opts';items.forEach(it=>{const d=document.createElement('div');d.className='opt';d.innerHTML='<i style="color:'+it.col+'">'+it.ic+'</i><span><b>'+esc(it.t)+'</b>'+(it.d?'<small>'+esc(it.d)+'</small>':'')+'</span>';d.onclick=()=>{closePop();it.fn()};L.append(d)});
 p.append(L);p.onclick=e=>e.stopPropagation();document.body.append(p);placePop(p,r);pp=p}
// take a website off an account: the account's Website cell is emptied, the website itself stays (without an account)
function unattachWeb(a,c){const link=a[c],id=a['Account ID'];if(!link)return;setAccWeb(a,c,'');
 const real=Object.keys(WS).filter(k=>!WS[k]._v&&nrm(WS[k].link)===nrm(link));
 real.filter(k=>String(WS[k].acc||'').trim().toLowerCase()===String(id||'').trim().toLowerCase()).forEach(k=>saveW(k,{acc:''}));
 if(!real.length)addW(link,a.GEO||'','','','','');
 render();toast(link+' unattached from '+(id||'the account')+' · it stays in Website Accounts with no account')}
// a website typed into an account's Website column is also added to Website Accounts (Websites tab), attached to that account
function webToList(a,link){link=String(link||'').trim();if(!link||!/[.]/.test(link)||/\s/.test(link))return;if(Object.values(WS).some(w=>!w._v&&nrm(w.link)===nrm(link)))return;
 if(!(PERM().admin||PL('web')==='edit'))return;addW(link,a.GEO||'','',MEU().name||'','',a['Account ID']||'');toast(link+' added to Website Accounts too')}
function setAccWeb(a,c,v){a[c]=v;a[c+' Cancelled']='';a[c+' Action']='';save(a,c,v,{[c+' Cancelled']:'',[c+' Action']:''})}
function linkToAcc(accId,link){const a=rows.find(x=>x['Account ID']===accId),k=nrm(link);if(!a||!k)return;
 if(Object.keys(a).some(c=>isWeb(c)&&nrm(a[c])===k))return;
 let n=1;while(String(a['Website '+n]||'').trim())n++;setAccWeb(a,'Website '+n,link)}
function unlinkFromAcc(a,link){const k=nrm(link);if(!a||!k)return;Object.keys(a).filter(c=>isWeb(c)&&nrm(a[c])===k).forEach(c=>setAccWeb(a,c,''))}
function relinkInAcc(a,old,nw){const ko=nrm(old);const c=a&&ko?Object.keys(a).find(c=>isWeb(c)&&nrm(a[c])===ko):null;if(c)setAccWeb(a,c,nw);else if(a)linkToAcc(a['Account ID'],nw)}
let reconDone=false;
function reconcile(){Object.values(WS).forEach(w=>{if(w.acc&&w.link)linkToAcc(w.acc,w.link)});render()}
function saveW(id,patch){WS[id]={...(WS[id]||{}),...patch};delete WS[id]._v;if(!db)return renderW();flash('Saving…',0);db.collection('websites').doc(id).set(WS[id]).then(()=>flash('● Saved',1)).catch(()=>{flash('Not saved',0);toast('Could not save')})}
function saveC(id,secret){WC[id]={secret};if(!db)return;db.collection('webcreds').doc(id).set({secret}).then(()=>flash('● Saved',1)).catch(()=>{flash('Not saved',0);toast('Could not save')})}
function addW(link,geo,vendor,by,secret,acc){const id='w'+Date.now().toString(36)+Math.random().toString(36).slice(2,5);saveW(id,{link,geo:geo||'',vendor:vendor||'',by:by||'',acc:acc||''});if(acc){linkToAcc(acc,link);render()}if(secret&&isAdmin)saveC(id,secret);return id}
function delW(id){const dw=WS[id];if(!dw)return; // already deleted (e.g. a double click)
 // same link more than once: delete only this row, and keep the link on the account while another row still has it
 const dup=Object.values(WS).filter(w=>ik(w.link)===ik(dw.link)).length,info={link:dw.link||'',acc:dw.acc||'',note:dw.note||'',dup};
 if(dup<2){const da=accOf(dw);if(da){unlinkFromAcc(da,dw.link);render()}}
 delete WS[id];delete WC[id];if(db){db.collection('websites').doc(id).delete(info).catch(()=>toast('Could not delete'));db.collection('webcreds').doc(id).delete(info).catch(()=>{})}renderW();toast('Website removed')}
$('#wgdd').append(dd(OPT.GEO,'GEO',v=>{WN.geo=v}));
const accIds=()=>rows.map(x=>x['Account ID']);
let wAccKey='';
function wAccDD(){const w=$('#wacc');w.innerHTML='';const b=dd(accIds(),WN.acc||'Account ID',v=>{WN.acc=String(v).trim()},'',q=>'Use “'+q+'” (not in Account Records)');b.style.minWidth='130px';w.append(b)}
$('#wadd').onclick=()=>{const l=$('#wl').value.trim();if(!l)return toast('Enter the website link');if(Object.values(WS).some(w=>nrm(w.link)===nrm(l)))return toast('This website is already listed');addW(l,WN.geo,$('#wv').value.trim(),$('#wb').value.trim(),$('#wp').value,WN.acc);['wl','wv','wb','wp'].forEach(i=>$('#'+i).value='');WN.geo='';WN.acc='';wAccKey='';wAccDD();wAccKey=accIds().join('|');$('#wgdd').firstChild.firstChild.textContent='GEO';toast('Website added')};
$('#wimp').onclick=()=>{const have=new Set(Object.values(WS).filter(w=>!w._v).map(w=>nrm(w.link)));let n=0;rows.forEach(x=>webs(x).forEach(w=>{const k=nrm(w);if(k&&!have.has(k)){have.add(k);addW(w,x.GEO||'','','','',x['Account ID']);n++}}));toast(n?n+' websites imported':'Nothing new to import')};
$('#wq').oninput=renderW;
function renderW(){
 Object.keys(WS).forEach(k=>{if(WS[k]._v)delete WS[k]});
 const FINL=new Map(),REVL=new Map();rows.filter(isFinal).forEach(x=>webs(x).forEach(u=>FINL.set(nrm(u),x)));rows.filter(isSusRev).forEach(x=>webs(x).forEach(u=>{if(!FINL.has(nrm(u)))REVL.set(nrm(u),x)}));
 {const have=new Set(Object.values(WS).map(w=>nrm(w.link)));rows.filter(x=>isFinal(x)||isSusRev(x)).forEach(x=>webs(x).forEach(u=>{const n=nrm(u);if(!n||have.has(n)||!/[.]/.test(u))return;have.add(n);WS['v-'+ik(n)]={link:u,acc:x['Account ID'],geo:x.GEO||'',vendor:'',by:'',_v:true}}))}
 const ids=Object.keys(WS).sort(),q=($('#wq').value||'').toLowerCase();
 // The account the website belongs to (Account ID in the Websites tab) decides. Another account that still lists the
 // same domain in Account Records only gives a warning ("also listed under …"), so an active account's site is never flagged to kill.
 const info=id=>{const a0=accOf(WS[id]),L=nrm(WS[id].link),of=FINL.get(L)||REVL.get(L),also=a0&&of&&of!==a0?of:null,fa=a0?(isFinal(a0)?a0:null):FINL.get(L),ra=fa?null:(a0?(isSusRev(a0)?a0:null):REVL.get(L)),a=a0||fa||ra,f=a?fieldOf(a,WS[id].link):null,fin=!!fa,rv=!!ra,ac0=f?actOf(a,f):(DACT.includes(WS[id].action)?WS[id].action:'Active'),ac=(fin||rv)&&ac0==='Active'?'Review':ac0,kill=fin&&ac!=='Killed Domain',rev=rv&&ac!=='Killed Domain',cx=ac==='Killed Domain'?((a&&f&&a[f+' Cancelled'])||'yes'):'';return{a,f,man:!(a&&f),ac,cx,fin,kill,rev,also,auto:(fin||rv)&&ac0==='Active',st:a?(cx?'Suspended':a['Account Status']||'—'):'none',ls:a?a['License Status']||'—':'—'}};
 const all=ids.map(id=>({id,...info(id)}));
 {const k=accIds().join('|');if(k!==wAccKey){wAccKey=k;wAccDD()}}const known=new Set(ids.map(id=>nrm(WS[id].link))),miss=new Set();rows.forEach(x=>webs(x).forEach(w=>{if(!known.has(nrm(w)))miss.add(nrm(w))}));
 $('#wmiss').textContent=miss.size?miss.size+' in Account Records not listed yet':'All Account Records websites listed';
 const cs=(l,v,ic,bg,fg)=>stat(l,v,ic,bg,fg);
 $('#wCards').innerHTML=cs('Websites',all.length,'⌁','var(--prs)','var(--pr)')+cs('Active',all.filter(o=>o.st==='Active').length,'✓','var(--oks)','var(--ok)')+cs('Suspended',all.filter(o=>o.st==='Suspended').length,'⏸','var(--nos)','var(--no)')+cs('License denied',all.filter(o=>o.ls==='License Denied').length,'!','var(--nos)','var(--no)')+cs('To review',all.filter(o=>o.ac==='Review').length,'⚑','var(--was)','var(--wa)')+cs('No account found',all.filter(o=>o.st==='none').length,'?','var(--was)','var(--wa)');
 const G=[['st','Status',[['all','All'],['Active','Active'],['Suspended','Suspended'],['Requested','Requested'],['none','No account']],o=>o.st],['ls','License',[['all','All'],['License Obtained','License Obtained'],['Apply for License','Apply for License'],['License Denied','License Denied']],o=>o.ls],['dm','Domain',[['all','All'],['Active','Active'],['Review','To review'],['Killed Domain','Killed']],o=>o.ac]];
 {const gV=o=>String(WS[o.id]&&WS[o.id].vendor||'').trim()||'—',gB=o=>String(WS[o.id]&&WS[o.id].by||'').trim()||'—',opts=f=>{const c={};all.forEach(o=>{const v=f(o);c[v]=(c[v]||0)+1});return [['all','All'],...Object.keys(c).sort((a,b)=>(a==='—')-(b==='—')||c[b]-c[a]||a.localeCompare(b)).map(v=>[v,v==='—'?'Not set':esc(v)])]};
  const gN=o=>String(WS[o.id]&&WS[o.id].note||'').trim()?'yes':'no';
  const gA=o=>{const v=String(WS[o.id]&&WS[o.id].acc||'').trim();return !v?'empty':(rows.some(x=>x['Account ID']===v)?'linked':'manual')};
  G.push(['ai','Account ID',[['all','All'],['empty','No Account ID'],['manual','Typed ID (not in Account Records)'],['linked','In Account Records']],gA],['vn','Vendor',opts(gV),gV],['cb','Created by',opts(gB),gB],['nt','Note',[['all','All'],['yes','Has a note'],['no','No note']],gN]);
  G.forEach(g=>{if(WF[g[0]]!=='all'&&!g[2].some(o=>o[0]===WF[g[0]]))WF[g[0]]='all'})}
 {const w=$('#wfs');w.innerHTML='';let any=false;
  G.forEach((g,i)=>{const base=all.filter(o=>G.every((g2,j)=>j===i||WF[g2[0]]==='all'||g2[3](o)===WF[g2[0]]));
   const on=WF[g[0]]!=='all';any=any||on;const l=document.createElement('label');l.className='wsel'+(on?' on':'');
   const sel=document.createElement('select');g[2].forEach(o=>{const n=base.filter(r=>o[0]==='all'||g[3](r)===o[0]).length;if(o[0]!=='all'&&!n&&WF[g[0]]!==o[0])return;const op=document.createElement('option');op.value=o[0];op.textContent=(o[0]==='all'?'All':o[1].replace(/&amp;/g,'&').replace(/&lt;/g,'<').replace(/&gt;/g,'>').replace(/&quot;/g,'"').replace(/&#39;/g,"'"))+'  ('+n+')';op.selected=WF[g[0]]===o[0];sel.append(op)});
   sel.onchange=()=>{WF[g[0]]=sel.value;renderW()};l.innerHTML='<span>'+g[1]+'</span>';l.append(sel);w.append(l)});
  if(any){const c=document.createElement('button');c.className='wclr';c.textContent='✕ Clear filters';c.onclick=()=>{G.forEach(g=>WF[g[0]]='all');renderW()};w.append(c)}}
 const kl=all.filter(o=>o.kill),rl=all.filter(o=>o.rev),wb=$('#wBanner'),ids10=L=>{const u=[...new Set(L.map(o=>o.a['Account ID']))];return u.slice(0,10).map(esc).join(', ')+(u.length>10?' …':'')};
 wb.innerHTML=(kl.length?`<button class="fb" id="wkb"><b>⚠ ${kl.length}</b><div>Website${kl.length>1?'s':''} to kill: the account is in Final Suspension<br><span>${ids10(kl)}</span></div><em>${WF.k==='kill'?'Show all websites':'Show only these →'}</em></button>`:'')
  +(rl.length?`<button class="fb" id="wrb" style="background:var(--was);color:var(--wa);border-color:var(--wa)"><b>⏳ ${rl.length}</b><div>Website${rl.length>1?'s':''} under review: the account is suspended, waiting to be clarified<br><span>${ids10(rl)}</span></div><em>${WF.k==='rev'?'Show all websites':'Show only these →'}</em></button>`:'');
 if(kl.length)$('#wkb').onclick=()=>{WF.k=WF.k==='kill'?false:'kill';renderW()};if(rl.length)$('#wrb').onclick=()=>{WF.k=WF.k==='rev'?false:'rev';renderW()};
 if((WF.k==='kill'&&!kl.length)||(WF.k==='rev'&&!rl.length))WF.k=false;
 const list=all.filter(o=>(!WF.k||(WF.k==='kill'?o.kill:o.rev))&&G.every(g=>WF[g[0]]==='all'||g[3](o)===WF[g[0]])&&(!q||[WS[o.id].link,WS[o.id].vendor,WS[o.id].by,WS[o.id].geo,WS[o.id].acc,WS[o.id].note,WS[o.id].comment,o.a&&o.a['Account ID'],o.a&&o.a['Account Alias']].join(' ').toLowerCase().match(QR(q))));
 list.sort((x,y)=>(y.kill-x.kill)||(y.rev-x.rev));
 qMissShow($('#wcnt'),q?qMiss(q,all.map(o=>[WS[o.id].link,WS[o.id].vendor,WS[o.id].by,WS[o.id].geo,WS[o.id].acc,WS[o.id].note,WS[o.id].comment,o.a&&o.a['Account ID'],o.a&&o.a['Account Alias']].join(' '))):[],list.length+' of '+all.length+' websites');
 const B=$('#wBody');B.innerHTML='';
 list.forEach(o=>{const w=WS[o.id],tr=document.createElement('tr');if(o.kill)tr.className='wkill';else if(o.rev)tr.className='wrev';if(w._v)tr.title='Listed in Account Records only (not in the Websites tab)';const _x=0,cell=el=>{const td=document.createElement('td');if(typeof el==='string')td.innerHTML=el;else td.append(el);tr.append(td);return td};
  const inp=(f,p,wd)=>{const i=document.createElement('input');i.className='in ed';i.style.width=wd+'px';i.placeholder=p;i.value=w[f]||'';i.onchange=()=>{const nv=i.value.trim(),old=w[f];saveW(o.id,{[f]:nv});if(f==='link'&&o.a&&nv&&nv!==old){relinkInAcc(o.a,old,nv);render()}};i.onkeydown=e=>{if(e.key==='Enter')i.blur()};return i};
  {const raw=String(w.acc||'').trim(),free=!o.a&&raw;const NOACC='— No account';
   // pick an Account ID, type any other ID (＋ Use “…”), or "— No account" to leave the website without an account
   const ad=dd([NOACC,...accIds()],o.a?o.a['Account ID']:(raw||'Select…'),v=>{v=String(v).trim();if(v===NOACC)v='';const cur=o.a?o.a['Account ID']:raw;if(v===cur)return;
    if(o.a)unlinkFromAcc(o.a,w.link);saveW(o.id,{acc:v});if(v)linkToAcc(v,w.link);render();toast(v?w.link+' → '+v:w.link+' has no account now')},'c'+(free?' acc-free':''),q=>'Use “'+q+'” (not in Account Records)');ad.title='Change the Account ID: pick one, type a new one, or choose “— No account”';ad.style.minWidth='120px';
   if(free){ad.title='Written in the sheet as “'+raw+'”. This is not an Account ID in Account Records. Pick one to link the website to an account.';ad.style.maxWidth='230px'}cell(ad)}
  cell(o.a&&o.a['Account Alias']?esc(o.a['Account Alias']):'<span style="color:var(--mu)">—</span>');
  cell(inp('link','Website link',230));
  {const td=cell(inp('note','Add note',200));const n=String(w.note||'').trim();if(n){td.classList.add('has-note');td.title=n}}
  cell(dd(OPT.GEO,w.geo||'Select…',v=>saveW(o.id,{geo:v}),'c'));
  if(true){const sp=document.createElement('span');sp.style.cssText='display:flex;gap:2px;align-items:center';const i=document.createElement('input');i.className='in ed';i.type='text';i.autocomplete='off';i.style.width='150px';i.placeholder='IP / password';i.value=(WC[o.id]&&WC[o.id].secret)||'';i.onchange=()=>saveC(o.id,i.value);i.onkeydown=e=>{if(e.key==='Enter')i.blur()};const t=document.createElement('button');t.className='cp';t.textContent='👁';t.title='Show or hide';t.onclick=()=>{i.type=i.type==='password'?'text':'password'};sp.append(i,t);cell(sp)}
  else cell('<span class="pl mu">Restricted</span>');
  cell(inp('vendor','Vendor',130));cell(inp('by','Created by',130));
  {const cur=(WS[o.id]||{}).assignee||'';if(WS[o.id]&&WS[o.id]._v)cell('<span style="color:var(--mu)">—</span>');else cell(assignDD(cur,v=>saveW(o.id,{assignee:v})))}
  const pk=v=>v==='Active'?'ok':v==='Suspended'?'no':v==='Requested'?'wa':'mu';
  {const td=document.createElement('td');td.innerHTML=(o.kill?'<span class="pl frzp" title="Account Status is Suspended and Detailed Status is Final Suspension">⚠ KILL WEBSITE</span><br>':o.rev?'<span class="pl wa" style="font-weight:700" title="Account Status is Suspended, Detailed Status is not Final Suspension">⏳ UNDER REVIEW</span><br>':'')+(o.a?`<span class="pl ${pk(o.st)}">${esc(o.st)}</span>`+(o.ac==='Killed Domain'?' <span class="pl no" title="Killed on '+esc(o.cx)+'">Domain killed</span>':o.ac==='Review'?(o.auto?(o.fin?' <span class="pl no">Review · kill domain</span>':' <span class="pl wa">Waiting to be clarified</span>'):' <span class="pl wa">To review</span>'):'')+(o.ls==='License Denied'?' <span class="pl no">License denied</span>':''):'<span class="pl mu">No account</span>'+(o.ac==='Killed Domain'?' <span class="pl no">Domain killed</span>':o.ac==='Review'?' <span class="pl wa">To review</span>':''))+(o.also?'<br><span class="pl wa" style="margin-top:4px" title="'+esc(o.also['Account ID'])+' ('+esc(o.also['Account Status']+' · '+(o.also['Detailed Status']||''))+') still lists this domain in Account Records. If the domain now belongs to '+esc(o.a&&o.a['Account ID']||'this account')+', open '+esc(o.also['Account ID'])+' in Account Records and use ⊖ Unattach on it.">⚠ Also listed under '+esc(o.also['Account ID'])+' ('+(isFinal(o.also)?'final suspension':'suspended')+')</span>':'');
  if(o.a&&o.f){const d=dd(DACT,o.ac,v=>{setAction(o.a,o.f,v);toast(v==='Killed Domain'?'Domain killed':v==='Review'?'Marked for review':'Domain active')},'c'+(o.ac==='Killed Domain'?' s-inactive':o.ac==='Review'?' s-pending':''));d.style.minWidth='104px';d.style.marginLeft='6px';td.append(d)}else if(canWeb()){const d=dd(DACT,o.ac,v=>{saveW(o.id,{action:v});toast(v==='Killed Domain'?'Domain killed (set by hand)':v==='Review'?'Marked for review':'Domain active')},'c'+(o.ac==='Killed Domain'?' s-inactive':o.ac==='Review'?' s-pending':''));d.title='No account in Account Records lists this website, so the domain status is kept here in the Websites tab.';d.style.minWidth='104px';d.style.marginLeft='6px';td.append(d)}tr.append(td)}
  {const d=document.createElement('button');d.className='dbtn';d.textContent='🗑 Delete';d.onclick=()=>askDel('Delete this website?',(WS[o.id]&&WS[o.id].link||'This website')+(o.a?' (account '+(o.a['Account ID']||'')+')':'')+' will be removed here and cleared from the account in Account Records.',()=>delW(o.id));cell(d);tr.lastChild.className='dcol'}B.append(tr)});
 if(!reconDone&&rows.length&&Object.keys(WS).length&&db){reconDone=true;setTimeout(reconcile,0)}
 if(!list.length)B.innerHTML='<tr><td colspan="13" style="text-align:center;color:var(--mu);padding:26px">'+(all.length?'No websites match these filters.':'No websites yet. Add one above, or import them from Account Records.')+'</td></tr>'}
function subWeb(){
 const quiet=()=>{const a=document.activeElement;return a&&a.classList&&a.classList.contains('ed')};
 db.collection('websites').onSnapshot(x=>{READY.web=1;WS={};x.docs.forEach(d=>WS[d.id]=d.data());if(!quiet())renderW();renderAttn()},()=>{});
 db.collection('webcreds').onSnapshot(x=>{WC={};x.docs.forEach(d=>WC[d.id]=d.data());if(!quiet())renderW()},()=>{});
}

// ---------- page 3: monthly requests ----------
const limitFor=k=>(META[k]&&META[k].limit)||(META.config&&META.config.limit)||DEF_ROWS;
const isOpen=k=>k===curKey&&new Date().getDate()<=DEADLINE;   // open for everyone
const reqAdmin=()=>!!(window.__CFG&&window.__CFG.perms&&window.__CFG.perms.admin);
const canEditMonth=k=>isOpen(k)||reqAdmin();                    // admins can always edit, also locked and past months
function saveReq(k,n,p){
 if(!canEditMonth(k)){toast('This month is locked');return}
 const id=k+'_'+n,o={...(R[id]||{}),...p,month:k,n};R[id]=o;
 if(!db){renderR();return}
 flash('Saving…',0);const w=[db.collection('requests').doc(id).set(o)];
 if(!META[k]){META[k]={limit:limitFor(k)};w.push(db.collection('reqmeta').doc(k).set(META[k]))}
 Promise.all(w).then(()=>flash('● Saved',1)).catch(()=>{flash('Not saved',0);toast('Could not save')});
}
function setLimit(k,v){META[k]={...(META[k]||{}),limit:v};if(db)db.collection('reqmeta').doc(k).set(META[k]).then(()=>flash('● Saved',1)).catch(()=>{flash('Not saved',0);toast('Could not save')});renderR()}
$('#rlm').onclick=()=>{const v=Math.floor(+$('#rl').value),c=limitFor(curKey);if(!reqAdmin())return toast('Only admins can change rows per month');if(!(v>c))return toast('Enter a number above '+c+'. Rows can only be increased.');setLimit(curKey,Math.min(v,200));toast('This month now has '+Math.min(v,200)+' rows')};
$('#rld').onclick=()=>{if(!reqAdmin())return toast('Only admins can change rows per month');const v=Math.floor(+$('#rl').value),c=(META.config&&META.config.limit)||DEF_ROWS;if(!(v>c))return toast('Enter a number above '+c+'. Rows can only be increased.');META.config={limit:Math.min(v,200)};if(db)db.collection('reqmeta').doc('config').set(META.config).then(()=>flash('● Saved',1)).catch(()=>{flash('Not saved',0);toast('Could not save')});renderR();toast('New months will start with '+Math.min(v,200)+' rows')};
function renderR(){
 const mine0=Object.values(R);
 const ks=[...new Set([curKey,...mine0.map(d=>d.month),...Object.keys(META).filter(k=>k!=='config')])].filter(Boolean).sort().reverse();
 if(!ks.includes(RM))RM=curKey;
 const w=$('#rmdd');w.innerHTML='';w.append(dd(ks.map(keyLabel),keyLabel(RM),v=>{RM=ks.find(k=>keyLabel(k)===v);renderR()}));
 const open=canEditMonth(RM),usersOpen=isOpen(RM),lim=limitFor(RM),mine=mine0.filter(x=>x.month===RM),filled=mine.filter(x=>x.acc&&x.type).length,today=new Date().getDate(),left=DEADLINE-today;
 const st=$('#rst');
 if(usersOpen){st.className='pl ok';st.textContent=left>0?'Open · '+left+' day'+(left>1?'s':'')+' left':'Open · closes today'}
 else if(open){st.className='pl wa';st.textContent='Locked for users · you can edit (admin)'}
 else{st.className='pl no';st.textContent='Locked · stored'}
 $('#rCards').innerHTML=stat('Rows this month',open?lim:mine.length,'☰','var(--prs)','var(--pr)')+stat('Filled',filled,'✓','var(--oks)','var(--ok)')+stat(open?'Left to fill':'Not filled',open?Math.max(0,lim-filled):Math.max(0,lim-filled),'⏳','var(--was)','var(--wa)')+stat('Deadline','24th','⏰','var(--nos)','var(--no)');
 $('#rAdmin').hidden=!reqAdmin();
 if(reqAdmin()){const a=document.activeElement;if(a!==$('#rl'))$('#rl').value=limitFor(curKey);$('#rln').textContent='This month: '+limitFor(curKey)+' rows. New months start with '+((META.config&&META.config.limit)||DEF_ROWS)+' rows. Rows can only be increased, up to 200.'}
 const AC=rows.map(x=>x['Account ID']+' · '+x['Account Alias']);
 const tb=$('#rBody');tb.innerHTML='';
 const ns=open?Array.from({length:lim},(_,i)=>i+1):mine.filter(x=>x.acc||x.type||x.site||x.note).map(x=>x.n).sort((a,b)=>a-b);
 ns.forEach(n=>{const x=R[RM+'_'+n]||{},tr=document.createElement('tr'),cell=el=>{const td=document.createElement('td');td.append(el);tr.append(td)};
  tr.innerHTML='<td class="num">'+n+'</td>';
  if(open&&n>1){const up=R[RM+'_'+(n-1)]||{},cb=document.createElement('button');cb.className='cp';cb.textContent='↧';cb.title='Copy account and GEO from the row above';cb.onclick=()=>{if(!(up.acc||up.geo))return toast('Row above has no account or GEO');saveReq(RM,n,{acc:up.acc||'',geo:up.geo||''})};tr.firstChild.append(cb)}
  const mk=(f,p,wd)=>{const i=document.createElement('input');i.className='in ed';i.style.width=wd+'px';i.placeholder=p;i.value=x[f]||'';i.onchange=()=>saveReq(RM,n,{[f]:i.value});i.onkeydown=e=>{if(e.key==='Enter')i.blur()};return i};
  if(open){const a=dd(AC,x.acc||'Select…',v=>saveReq(RM,n,{acc:v}),'c');a.style.minWidth='210px';cell(a);cell(mk('type','Type request',180));cell(dd(OPT.GEO,x.geo||'Select…',v=>saveReq(RM,n,{geo:v}),'c'));
   cell(mk('site','Website',200));cell(mk('note','Note',240))}
  else[x.acc,x.type,x.geo,x.site,x.note].forEach(v=>{const td=document.createElement('td');td.textContent=v||'—';tr.append(td)});
  const any=x.acc||x.type||x.site||x.note,td=document.createElement('td');td.innerHTML=x.acc&&x.type?'<span class="pl ok">Filled</span>':any?'<span class="pl wa">Incomplete</span>':'<span class="pl mu">Empty</span>';tr.append(td);tb.append(tr)});
 if(!ns.length)tb.innerHTML='<tr><td colspan="7" style="text-align:center;color:var(--mu);padding:30px">No requests were saved for '+keyLabel(RM)+'.</td></tr>';
 $('#rfoot').textContent=usersOpen?'Rows save as you type. Editing closes after the '+DEADLINE+'th for users, and the month is then stored read-only. A fresh list opens on the 1st.':open?'Locked for users after the '+DEADLINE+'th. As an admin you can still add and change rows; every change is listed in app_log.':'Locked. Past months are kept as a read-only record.';
}
function subReq(){
 const quiet=()=>{const a=document.activeElement;return a&&a.classList&&a.classList.contains('ed')};
 db.collection('requests').onSnapshot(s=>{R={};s.docs.forEach(d=>R[d.id]=d.data());if(!quiet())renderR()},()=>{});
 db.collection('reqmeta').onSnapshot(s=>{META={};s.docs.forEach(d=>META[d.id]=d.data());if(!quiet())renderR()},()=>{});
}

// ---------- import ----------
const ik=v=>String(v??'').toLowerCase().trim().replace(/[^a-z0-9]+/g,'-').replace(/^-|-$/g,'').slice(0,60)||'x';
const FULLM={january:'Jan',february:'Feb',march:'Mar',april:'Apr',may:'May',june:'Jun',july:'Jul',august:'Aug',september:'Sep',october:'Oct',november:'Nov',december:'Dec'};
const normMonth=v=>{v=String(v||'').trim();if(!v)return'No month';const m=v.match(/^([A-Za-z]+)\s*(\d{4})?$/);if(m){const f=FULLM[m[1].toLowerCase()]||(Object.values(FULLM).find(x=>x.toLowerCase()===m[1].slice(0,3).toLowerCase()));if(f)return f+' '+(m[2]||new Date().getFullYear())}return v};
const IMAP={
 acc:()=>{const o={};COLS.forEach(c=>o[c.toLowerCase()]=c);Object.assign(o,{'pod_owner':'Ante_POD_Owner','pod owner':'Ante_POD_Owner','geo':'GEO','shutdown done':'Shutdown Done'});return o},
 web:()=>({'website link':'link','link':'link','website':'link','account id':'acc','geo':'geo','vendor':'vendor','created by':'by','domain action':'action','shutdown action':'shut','ip / root password':'secret','ip / root pass':'secret'}),
 card:()=>({'account id':'code','card number':'number','cvv':'cvv','expiry (mm/yy)':'exp','expiry':'exp','card label':'name','bank / issuer':'bank','bank':'bank','holder':'holder','limit':'limit','currency':'cur','requested date':'reqDate','requested by':'by','note':'note','request status':'status','last 4':'last4'})};
const CARD_POS=['code','number','exp','cvv'];
function kindOf(name,hs){const n=name.toLowerCase(),h=hs.map(x=>x.toLowerCase());if(/^(lists?|guide|readme)$/.test(n)||/archive/.test(n))return null;
 if(n.startsWith('website'))return'web';if(n.startsWith('card'))return'card';if(n.startsWith('account'))return'acc';
 if(h.includes('website link'))return'web';if(h.includes('card number'))return'card';if(h.includes('account id')&&(h.includes('month')||h.includes('account status')))return'acc';return null}
let IMP=null;
function loadX(){return window.XLSX?Promise.resolve():new Promise((ok,no)=>{const sc=document.createElement('script');sc.src='https://cdnjs.cloudflare.com/ajax/libs/xlsx/0.18.5/xlsx.full.min.js';sc.onload=ok;sc.onerror=()=>no(new Error('Could not load the Excel reader'));document.head.append(sc)})}
function parseWb(wb,fname){const tabs=[];
 wb.SheetNames.forEach(sn=>{const aoa=XLSX.utils.sheet_to_json(wb.Sheets[sn],{header:1,defval:'',raw:false,blankrows:false});parseAoa(tabs,wb.SheetNames.length===1&&/\.csv$/i.test(fname||'')?'':sn,aoa,sn)});
 return tabs}
function parseAoa(tabs,kn,aoa,sn){sn=sn||kn;aoa=(aoa||[]).filter(r=>r&&r.some(c=>String(c??'').trim()!==''));if(!aoa.length)return;
  let hs=aoa[0].map(h=>String(h??'').trim()),body=aoa.slice(1);
  let kind=kindOf(kn,hs);
  // headerless Cards tab: Account ID, card number, expiry, CVV
  const headless=kind==='card'&&!hs.some(h=>IMAP.card()[h.toLowerCase()])&&/^\d[\d\s]{11,22}$/.test(String(aoa[0][1]||''));
  if(!kind){tabs.push({sn,kind:null,n:aoa.length-1});return}
  let idx={},ign=[];
  if(headless){body=aoa;CARD_POS.forEach((k,i)=>idx[i]=k)}
  else{const map=IMAP[kind]();hs.forEach((h,i)=>{const k=h.toLowerCase();if(!h)return;if(map[k])idx[i]=map[k];else if(kind==='acc'&&/^website \d+$/i.test(h))idx[i]='Website '+h.split(' ')[1];else if(!/\(auto\)$/i.test(h)&&h!=='#')ign.push(h)})}
  const recs=body.map(r=>{const o={};Object.entries(idx).forEach(([i,k])=>{const v=String(r[i]??'').trim();if(v!=='')o[k]=v});return o}).filter(o=>Object.keys(o).length);
  tabs.push({sn,kind,recs,ign,headless,fields:Object.values(idx)})}
async function readFile(f){$('#ist').textContent='Reading '+f.name+'…';
 try{await loadX();const wb=XLSX.read(await f.arrayBuffer(),{type:'array'});IMP=prepImport(parseWb(wb,f.name));showPrev(f.name)}
 catch(e){$('#ist').textContent='Excel or CSV';$('#iprev').innerHTML='<div class="note" style="color:var(--no)">'+esc(e.message||'Could not read this file')+'</div>'}}
const accKey=(id,al,m)=>ik(id)+'|'+ik(al||'')+'|'+ik(m);
function prepImport(tabs){const out={tabs,acc:[],web:[],card:[],warn:[]};const seen={};const uid=b=>{seen[b]=(seen[b]||0)+1;return seen[b]>1?b+'-'+seen[b]:b};
 const exK=new Map(rows.map(x=>[accKey(x['Account ID'],x['Account Alias'],x.Month),x._k]));const used=new Set(),usedEx=new Set(),idA=new Map();rows.forEach(x=>{const z=ik(x['Account ID'])+'|'+ik(x['Account Alias']||'');if(!idA.has(z))idA.set(z,[]);idA.get(z).push(x._k)});const stub=new Map(rows.filter(x=>String(x.Source||'').startsWith('Card request')&&!x['Account Alias']&&!x['Account Status']).map(x=>[ik(x['Account ID']),x._k]));
 tabs.filter(t=>t.kind==='acc').forEach(t=>{let skip=0,dup=0;t.recs.forEach(o=>{if(!o['Account ID']){if(Object.keys(o).length>2)skip++;return}if(o['Account ID'].length>40&&/\s/.test(o['Account ID'])){out.warn.push(t.sn+': skipped a row whose Account ID looks like a note: "'+o['Account ID'].slice(0,60)+'…"');return}o.Month=normMonth(o.Month);if(o.Transferred==='Nope')o.Transferred='No';(t.fields||[]).forEach(f=>{if(!(f in o))o[f]=''});
   const k=accKey(o['Account ID'],o['Account Alias'],o.Month);if(used.has(k))dup++;used.add(k);
   const sk=ik(o['Account ID']),za=sk+'|'+ik(o['Account Alias']||'');let id=null;if(exK.has(k)&&!usedEx.has(exK.get(k)))id=exK.get(k);else{const c=(idA.get(za)||[]).find(q=>!usedEx.has(q));if(c)id=c;else if(stub.has(sk)&&!usedEx.has(stub.get(sk)))id=stub.get(sk);else id=uid('a-'+ik(o['Account ID'])+'-'+ik(o['Account Alias']||'')+'-'+ik(o.Month))}usedEx.add(id);out.acc.push({id,d:o})});
  if(skip)out.warn.push(t.sn+': '+skip+' rows without Account ID skipped');if(dup)out.warn.push(t.sn+': '+dup+' rows repeat the same Account ID + Alias + Month')});
 const accIdsIn=new Set([...rows.map(x=>x['Account ID']),...out.acc.map(a=>a.d['Account ID'])]);
 tabs.filter(t=>t.kind==='web').forEach(t=>{let nl=0;t.recs.forEach(o=>{if(!o.link)nl++;out.web.push({id:uid('w-'+ik(o.link||('nolink-'+(o.acc||'')))),d:{link:o.link||'',geo:o.geo||'',vendor:o.vendor||'',by:o.by||'',acc:o.acc||''},action:o.action||(o.shut?'Review':''),sec:o.secret})});if(nl)out.warn.push(t.sn+': '+nl+' websites have no link yet (shown empty)')});
 tabs.filter(t=>t.kind==='card').forEach(t=>{let miss=0,skip=0;t.recs.forEach(o=>{if(!o.code){skip++;return}if(!accIdsIn.has(o.code))miss++;const num=String(o.number||'').replace(/\s/g,''),cvv=o.cvv;
   const d={code:o.code};['name','bank','holder','exp','limit','cur','by','note','reqDate','status'].forEach(k=>{if(o[k])d[k]=o[k]});if(num)d.last4=num.slice(-4);else if(o.last4)d.last4=o.last4;
   out.card.push({id:uid('c-'+ik(o.code)),d,num:!!num,sec:(num||cvv)?{number:num,cvv:cvv||''}:null})});
  if(skip)out.warn.push(t.sn+': '+skip+' rows without Account ID skipped');if(miss)out.warn.push(t.sn+': '+miss+' cards point to an Account ID not in Account Records (shown as "no account")')});
 const secN=out.web.filter(w=>w.sec).length+out.card.filter(c=>c.sec).length;if(false)out.warn.push(secN+' passwords / card numbers skipped: only admins can import them');
 return out}
function showPrev(fn){const I=IMP,ex={acc:new Set(rows.map(x=>x._k)),web:new Set(Object.keys(WS)),card:new Set(Object.keys(CD))};
 const lab={acc:'Accounts',web:'Websites',card:'Cards'};
 $('#ist').textContent=fn;
 const tr=I.tabs.map(t=>{if(!t.kind)return`<tr><td>${esc(t.sn)}</td><td colspan="4" style="color:var(--mu)">Skipped (not Accounts, Websites or Cards)</td></tr>`;const L=I[t.kind].filter(x=>t.recs.length),up=I[t.kind].filter(x=>ex[t.kind].has(x.id)).length;return`<tr><td><b>${esc(t.sn)}</b></td><td>${lab[t.kind]}</td><td class="num">${t.recs.length}</td><td class="num">${I[t.kind].length-up} new · ${up} update</td><td style="white-space:normal;color:var(--mu)">${t.ign.length?'Not imported: '+t.ign.map(esc).join(', '):t.headless?'No header row: read as Account ID, number, expiry, CVV':'All columns used'}</td></tr>`}).join('');
 const tot=I.acc.length+I.web.length+I.card.length;
 $('#iprev').innerHTML=`<div class="tw" style="padding:0 12px"><table class="sm" style="min-width:0"><thead><tr><th>Tab</th><th>Goes to</th><th class="num">Rows</th><th class="num">Result</th><th>Columns</th></tr></thead><tbody>${tr}</tbody></table></div>`+(I.warn.length?'<div class="note" style="color:var(--wa)">'+I.warn.map(esc).join('<br>')+'</div>':'')+`<div class="tools" style="padding:12px"><button class="btn p" id="igo"${tot?'':' disabled'}>Import ${tot} rows</button><button class="btn" id="icx">Cancel</button><span id="iprog" style="color:var(--mu)"></span></div><div class="note">Rows are matched by Account ID + Alias + Month (accounts), website link (websites) and Account ID (cards). Importing the same file again updates rows instead of duplicating them.</div>`;
 $('#icx').onclick=()=>{IMP=null;$('#iprev').innerHTML='';$('#ist').textContent='Excel or CSV';$('#ifile').value=''};
 $('#igo').onclick=runImport}
const same=(a,b)=>Object.keys(a).every(k=>String(a[k]??'')===String(b?.[k]??''));
async function applyImport(I,prog,onlyChanged){
 const jobs=[];let n=Math.max(0,...rows.map(x=>x.n||0));const exA=new Map(rows.map(x=>[x._k,x]));const newW=[];
 I.acc.forEach(a=>{const ex=exA.get(a.id);if(ex){if(onlyChanged&&same(a.d,ex))return;jobs.push(()=>db?db.collection('accounts').doc(a.id).update(a.d):Object.assign(ex,a.d))}else{const d={...a.d,n:++n};jobs.push(()=>db?db.collection('accounts').doc(a.id).set(d):rows.push({...d,_k:a.id}))}});
 if(onlyChanged&&I.acc.length&&I.acc.length>=rows.length*0.5){const keep=new Set(I.acc.map(a=>a.id)),sheetIds=new Set(I.acc.map(a=>ik(a.d['Account ID'])));
  rows.filter(x=>!keep.has(x._k)&&!(String(x.Source||'').startsWith('Card request')&&!sheetIds.has(ik(x['Account ID'])))).forEach(x=>jobs.push(()=>{if(db)return db.collection('accounts').doc(x._k).delete();rows=rows.filter(y=>y._k!==x._k)}))}
 I.web.forEach(w=>{const ex=WS[w.id];if(!ex)newW.push(w);if(!(onlyChanged&&ex&&same(w.d,ex)))jobs.push(()=>{WS[w.id]={...(ex||{}),...w.d};return db?db.collection('websites').doc(w.id).set(WS[w.id]):0});
  if(w.sec&&!(onlyChanged&&WC[w.id]&&WC[w.id].secret===w.sec))jobs.push(()=>{WC[w.id]={secret:w.sec};return db?db.collection('webcreds').doc(w.id).set(WC[w.id]):0})});
 I.card.forEach(c=>{const ex=CD[c.id],d={...c.d};if(!ex){Object.assign(d,{status:d.status||(c.num?'Issued':'Requested'),reqDate:d.reqDate||today(),cur:d.cur||'USD'},...['name','bank','holder','exp','limit','by','note','last4'].map(k=>({[k]:d[k]||''})))}else if(c.num&&['Requested','Approved'].includes(ex.status)&&!d.status)d.status='Issued';
  if(!(onlyChanged&&ex&&same(d,ex)))jobs.push(()=>{CD[c.id]={...(ex||{}),...d};return db?db.collection('cards').doc(c.id).set(CD[c.id]):0});
  if(c.sec&&!(onlyChanged&&CS[c.id]&&same(c.sec,CS[c.id])))jobs.push(()=>{CS[c.id]=c.sec;return db?db.collection('cardsecrets').doc(c.id).set(c.sec):0})});
 let fail=0;if(!jobs.length)return{n:0,fail:0};flash('Saving…',0);
 for(let i=0;i<jobs.length;i+=20){await Promise.all(jobs.slice(i,i+20).map(j=>Promise.resolve().then(j).catch(()=>{fail++})));prog&&prog(Math.min(jobs.length,i+20),jobs.length)}
 newW.forEach(w=>{if(w.action&&w.action!=='Active'){const a=accOf(WS[w.id]),f=a&&fieldOf(a,WS[w.id].link);if(f&&actOf(a,f)==='Active')setAction(a,f,w.action)}});
 flash(fail||!db?'Not saved':'● Saved',!fail&&!!db);return{n:jobs.length,fail}}
async function runImport(){const I=IMP;if(!I)return;$('#igo').disabled=true;$('#icx').disabled=true;const pr=$('#iprog');
 window.__SRC='import';let r;try{r=await applyImport(I,(d,t)=>pr.textContent='Saving '+d+' / '+t+'…',false)}finally{window.__SRC=''}
 pr.textContent='';IMP=null;$('#ifile').value='';
 $('#iprev').innerHTML='<div class="note" style="color:'+(r.fail?'var(--no)':'var(--ok)')+'">'+(r.fail?r.fail+' rows could not be saved. Try importing the file again.':'Imported '+I.acc.length+' accounts, '+I.web.length+' websites and '+I.card.length+' cards.')+'</div>';$('#ist').textContent='Excel or CSV';
 S.month='All months';render();toast('Import finished')}

// ---------- live Google Sheet sync ----------
const GS={tabs:['Websites','Cards'],id:(window.__CFG&&window.__CFG.sheetId)||'',name:(window.__CFG&&window.__CFG.sheetName)||'Google Sheet',url:(window.__CFG&&window.__CFG.sheetUrl)||'#'};
const XMIME='application/vnd.openxmlformats-officedocument.spreadsheetml.sheet';
const SY={st:'wait',at:0,msg:'Connecting to Google Sheet…',last:null};
function b64find(v,d=0){if(d>6||v==null)return null;
 if(typeof v==='string'){const t=v.trim();if(t[0]==='{'||t[0]==='['){try{return b64find(JSON.parse(t),d+1)}catch(e){}}const c=t.replace(/\s/g,'');return c.length>200&&/^[A-Za-z0-9+/_-]+=*$/.test(c)&&c.startsWith('UEsD')?c:null}
 if(Array.isArray(v)){for(const x of v){const r=b64find(x,d+1);if(r)return r}return null}
 if(typeof v==='object'){for(const k of['base64Content','content','data','blob','text','resource','payload','structuredContent'])if(k in v){const r=b64find(v[k],d+1);if(r)return r}for(const k in v){const r=b64find(v[k],d+1);if(r)return r}}return null}
function setSY(st,msg){SY.st=st;SY.msg=msg;drawSY()}
function ago(t){const s=Math.round((Date.now()-t)/1000);return s<60?'just now':s<3600?Math.round(s/60)+' min ago':Math.round(s/3600)+' h ago'}
function drawSY(){const c={ok:['var(--oks)','var(--ok)'],busy:['var(--prs)','var(--pr)'],err:['var(--nos)','var(--no)'],wait:['var(--was)','var(--wa)'],off:['var(--bg)','var(--mu)']}[SY.st];
 const b=$('#gsb');if(b){b.style.background=c[0];b.style.color=c[1];b.textContent=(SY.st==='busy'?'⟳ ':'▦ ')+'Google Sheet · '+(SY.st==='ok'?'synced '+ago(SY.at):SY.st==='busy'?'syncing…':SY.st==='err'?'sync problem':SY.st==='off'?'not connected':'waiting');b.title=SY.msg}
 const p=$('#gsp');if(p){p.innerHTML=`<div class="note" style="color:${c[1]};font-weight:600">${esc(SY.msg)}${SY.st==='ok'?' · '+ago(SY.at):''}</div>`+(SY.last?`<div class="note">Read ${SY.last.acc} accounts, ${SY.last.web} websites and ${SY.last.card} cards from the sheet. Every change you make is written straight into the Accounts, Websites and Cards tabs.</div>`:'')}}
let mcpNS;async function getMcp(){if(mcpNS!==undefined)return mcpNS;try{mcpNS=window.claude?await claude.use('mcp'):null}catch(e){mcpNS=null}return mcpNS}
async function syncSheet(manual){if(SY.st==='busy')return;setSY('busy','Reading '+GS.name+'…');
 try{if(window.claude&&claude.__refresh)await claude.__refresh();SY.at=Date.now();SY.last={acc:rows.length,web:Object.keys(WS).filter(k=>!WS[k]._v).length,card:Object.keys(CD).length};setSY('ok',manual?'Up to date with the sheet.':'Loaded from the sheet.');if(manual)toast('Up to date with the sheet')}
 catch(e){setSY('err','Could not read the sheet. Open /check to see why.')}}
const READY={};let syT=null;async function startSync(){const t0=Date.now();while(db&&!(READY.acc&&READY.web&&READY.card)&&Date.now()-t0<20000)await new Promise(r=>setTimeout(r,300));
 // the sheet was read when the page opened; it is read again on refresh or with Sync now
 SY.at=Date.now();SY.last={acc:rows.length,web:Object.keys(WS).filter(k=>!WS[k]._v).length,card:Object.keys(CD).length};setSY(db&&READY.acc?'ok':'err',db&&READY.acc?'Loaded from the sheet when the page opened.':'Could not read the sheet. Open /check to see why.');setInterval(drawSY,30000)}
$('#gsl').href=GS.url;$('#gss').onclick=()=>syncSheet(true);
// Refresh: read the sheet again but keep this page, filters and search. Never while a change is still saving.
let RFB=false;async function refreshNow(){const b=$('#rfb');if(!b||RFB)return;RFB=true;b.disabled=true;
 const busy=()=>!!(window.claude&&claude.__busy&&claude.__busy())||/Saving/.test(($('#sv')||{}).textContent||'');
 const t0=Date.now();if(busy()){b.textContent='⏳ Waiting for save…';while(busy()&&Date.now()-t0<60000)await new Promise(r=>setTimeout(r,300))}
 if(/Not saved/.test($('#sv').textContent)){toast('A change was not saved, so the page was not refreshed. Check it first.');b.textContent='↻ Refresh';b.disabled=false;RFB=false;return}
 if(busy()){toast('Still saving. Try Refresh again in a moment.');b.textContent='↻ Refresh';b.disabled=false;RFB=false;return}
 b.textContent='↻ Refreshing…';try{await syncSheet(true)}finally{b.textContent='↻ Refresh';b.disabled=false;RFB=false}}
$('#rfb').onclick=refreshNow;$('#gsb').onclick=()=>{document.querySelector('.nav[data-v="imp"]').click()};drawSY();
$('#ifile').onchange=e=>{const f=e.target.files[0];if(f)readFile(f)};
{const dz=$('#idrop');dz.ondragover=e=>{e.preventDefault();dz.style.borderColor='var(--pr)'};dz.ondragleave=()=>{dz.style.borderColor=''};dz.ondrop=e=>{e.preventDefault();dz.style.borderColor='';const f=e.dataTransfer.files[0];if(f)readFile(f)}}

// ---------- tasks ----------
let TK={};const TF={p:'',s:'open'},TN={u:'',a:''};const TST=['To do','In progress','Done'];
const tkPeople=()=>[...new Set([...pNames(),...(OPT.Owner||[]),...(OPT.Ante_POD_Owner||[]),...rows.map(x=>x.Owner).filter(Boolean),...Object.values(TK).map(t=>t.user).filter(Boolean)])].sort((a,b)=>a.localeCompare(b));
const dayDiff=d=>{if(!d)return null;const t=new Date(today()+'T00:00:00'),x=new Date(d+'T00:00:00');return Math.round((x-t)/864e5)};
const tkState=t=>{if(t.status==='Done')return'done';const d=dayDiff(t.deadline);if(d==null)return'nodate';return d<0?'late':d<=2?'soon':'ok'};
function saveTask(id,p){TK[id]={...(TK[id]||{}),...p};if(!db){renderTasks();return}flash('Saving…',0);db.collection('tasks').doc(id).set(TK[id]).then(()=>flash('● Saved',1)).catch(()=>{flash('Not saved',0);toast('Could not save the task')})}
function askDel(t,m,fn,yl){let o=document.getElementById('cfm');if(!o){o=document.createElement('div');o.id='cfm';o.innerHTML='<div class="bx"><h3></h3><p></p><div class="ft"><button class="btn" id="cfn">Cancel</button><button class="btn" id="cfy" style="background:var(--no);color:#fff;border-color:var(--no)">Delete</button></div></div>';document.body.append(o);o.onclick=e=>{if(e.target===o)o.classList.remove('on')};document.addEventListener('keydown',e=>{if(e.key==='Escape')o.classList.remove('on')})}
 o.querySelector('h3').textContent=t;o.querySelector('p').textContent=m+(yl?'':' This cannot be undone.');o.querySelector('#cfn').onclick=()=>o.classList.remove('on');o.querySelector('#cfy').textContent=yl||'Delete';o.querySelector('#cfy').style.background=o.querySelector('#cfy').style.borderColor=yl?'var(--pr)':'var(--no)';o.querySelector('#cfy').onclick=()=>{o.classList.remove('on');fn()};o.classList.add('on');o.querySelector('#cfn').focus()}
function delMode(bid,tbid){const b=document.getElementById(bid);if(!b)return;b.onclick=()=>{const tb=document.getElementById(tbid).closest('table'),on=!tb.classList.contains('delon');tb.classList.toggle('delon',on);b.classList.toggle('dm-on',on);b.textContent=on?'✓ Done deleting':'🗑 Delete rows'}}
function delModesOff(){document.querySelectorAll('table.delon').forEach(t=>t.classList.remove('delon'));[['wdm'],['cdm'],['tdm'],['wrdm']].forEach(([i])=>{const b=document.getElementById(i);if(b){b.classList.remove('dm-on');b.textContent='🗑 Delete rows'}})}
function delTask(id){delete TK[id];if(db)db.collection('tasks').doc(id).delete().catch(()=>toast('Could not delete'));renderTasks();toast('Task removed')}
$('#tkadd').onclick=()=>{const t=$('#tkt').value.trim();if(!t)return toast('Write what should be done');if(!TN.u)return toast('Pick who the task is for');
 const id='t'+Date.now().toString(36)+Math.random().toString(36).slice(2,5);saveTask(id,{task:t,user:TN.u,deadline:$('#tkd').value||'',account:TN.a||'',status:'To do',created:today(),by:MEU().name||''});
 $('#tkt').value='';$('#tkd').value='';TN.a='';renderTasks();toast('Task added for '+TN.u)};
$('#tkt').onkeydown=e=>{if(e.key==='Enter')$('#tkadd').click()};$('#tkq').oninput=()=>renderTasks();
function renderTasks(){const el=$('#tkb');if(!el)return;
 const uw=$('#tku');uw.innerHTML='';const ud=dd(tkPeople(),TN.u||'Assign to',v=>{TN.u=v},'',q=>'Add "'+q+'"');ud.style.minWidth='160px';uw.append(ud);
 const aw=$('#tka');aw.innerHTML='';const ad=dd(['',...codes()],TN.a||'Account (optional)',v=>{TN.a=v});ad.style.minWidth='150px';aw.append(ad);
 const all=Object.entries(TK).map(([id,t])=>({id,t,st:tkState(t)}));
 const open=all.filter(o=>o.st!=='done'),late=all.filter(o=>o.st==='late'),soon=all.filter(o=>o.st==='soon'),done=all.filter(o=>o.st==='done');
 const n=$('#tkn');n.hidden=!late.length;n.textContent=late.length;
 $('#tkc').innerHTML=stat('Open tasks',open.length,'✓','var(--prs)','var(--pr)')+stat('Overdue',late.length,'!','var(--nos)','var(--no)')+stat('Due in 2 days',soon.length,'⏰','var(--was)','var(--wa)')+stat('Done',done.length,'✔','var(--oks)','var(--ok)');
 const ppl=[...new Set(all.map(o=>o.t.user).filter(Boolean))].sort((a,b)=>a.localeCompare(b));
 const pw=$('#tkp');pw.innerHTML='<span class="lbl" style="margin-right:4px">Person</span>';[['','Everyone'],...ppl.map(p=>[p,p])].forEach(([v,l])=>{const c=all.filter(o=>(!v||o.t.user===v)&&o.st!=='done').length,lt=all.filter(o=>(!v||o.t.user===v)&&o.st==='late').length;const b=document.createElement('button');b.className='chp'+(TF.p===v?' on':'');b.innerHTML=esc(l)+'<i>'+c+'</i>'+(lt?`<i style="background:var(--no);color:#fff">${lt} late</i>`:'');b.onclick=()=>{TF.p=v;renderTasks()};pw.append(b)});
 const F=[['open','Open',o=>o.st!=='done'],['late','Overdue',o=>o.st==='late'],['soon','Due soon',o=>o.st==='soon'],['done','Done',o=>o.st==='done'],['all','All',()=>true]];
 const sw=$('#tks');sw.innerHTML='<span class="lbl" style="margin-right:4px">Show</span>';F.forEach(f=>{const b=document.createElement('button');b.className='chp'+(TF.s===f[0]?' on':'');b.innerHTML=f[1]+'<i>'+all.filter(o=>(!TF.p||o.t.user===TF.p)&&f[2](o)).length+'</i>';b.onclick=()=>{TF.s=f[0];renderTasks()};sw.append(b)});
 const q=($('#tkq').value||'').toLowerCase(),pf=F.find(f=>f[0]===TF.s)[2],rank={late:0,soon:1,ok:2,nodate:3,done:4};
 const list=all.filter(o=>(!TF.p||o.t.user===TF.p)&&pf(o)&&(!q||[o.t.task,o.t.user,o.t.account].join(' ').toLowerCase().match(QR(q)))).sort((a,b)=>rank[a.st]-rank[b.st]||String(a.t.deadline||'9').localeCompare(String(b.t.deadline||'9')));
 $('#tkcnt').textContent=list.length+' of '+all.length+' tasks';el.innerHTML='';
 list.forEach(o=>{const t=o.t,tr=document.createElement('tr');tr.className='tk-'+o.st;const cell=x=>{const td=document.createElement('td');if(typeof x==='string')td.innerHTML=x;else td.append(x);tr.append(td);return td};
  {const d=dd(TST,t.status||'To do',v=>{saveTask(o.id,{status:v,...(v==='Done'?{doneAt:today()}:{doneAt:''})});renderTasks()},'c s-'+({'To do':'to','In progress':'in','Done':'done'}[t.status||'To do']));d.style.minWidth='112px';cell(d)}
  {const i=document.createElement('input');i.className='in ed tkx';i.style.width='100%';i.value=t.task||'';i.onchange=()=>{const v=i.value.trim();if(v)saveTask(o.id,{task:v})};i.onkeydown=e=>{if(e.key==='Enter')i.blur()};cell(i)}
  {const d=dd(tkPeople(),t.user||'—',v=>{saveTask(o.id,{user:v});renderTasks()},'c',q=>'Add "'+q+'"');d.style.minWidth='140px';cell(d)}
  {const sp=document.createElement('span');sp.style.cssText='display:inline-flex;gap:6px;align-items:center';const i=document.createElement('input');i.type='date';i.className='in ed';i.style.width='140px';i.value=t.deadline||'';i.onchange=()=>{saveTask(o.id,{deadline:i.value});renderTasks()};sp.append(i);
   const df=dayDiff(t.deadline);if(o.st!=='done'&&df!=null)sp.insertAdjacentHTML('beforeend',df<0?`<span class="pl no">${-df}d late</span>`:df===0?'<span class="pl wa">Today</span>':df<=2?`<span class="pl wa">in ${df}d</span>`:`<span class="pl mu">in ${df}d</span>`);if(o.st==='done'&&t.doneAt)sp.insertAdjacentHTML('beforeend',`<span class="pl ok">Done ${esc(t.doneAt.slice(5))}</span>`);cell(sp)}
  {const d=dd(['',...codes()],t.account||'—',v=>saveTask(o.id,{account:v}),'c');d.style.minWidth='110px';cell(d)}
  cell(`<span style="color:var(--mu)">${esc(t.created||'')}</span>`);
  {const x=document.createElement('button');x.className='dbtn';x.textContent='🗑 Delete';x.onclick=()=>askDel('Delete this task?','“'+(t.task||'Task')+'”'+(t.user?' assigned to '+t.user:'')+' will be removed.',()=>delTask(o.id));cell(x);tr.lastChild.className='dcol'}el.append(tr)});
 if(!list.length)el.innerHTML='<tr><td colspan="7" style="text-align:center;color:var(--mu);padding:26px">'+(all.length?'No tasks match these filters.':'No tasks yet. Add the first one above.')+'</td></tr>'}
function subTasks(){const quiet=()=>{const a=document.activeElement;return a&&a.classList&&a.classList.contains('ed')};db.collection('tasks').onSnapshot(s=>{TK={};s.docs.forEach(d=>TK[d.id]=d.data());if(!quiet())renderTasks()},()=>{})}

// ---------- page 4: cards ----------
let CD={},CS={};const CF={f:'all'},CN={code:''};
const CST=['Requested','Approved','Issued','Rejected'];
const codes=()=>[...new Set(rows.map(x=>x['Account ID']).filter(Boolean))].sort();
// latest month row for each Account ID + Alias
const latestOf=c=>{const m={};rows.filter(x=>x['Account ID']===c).forEach(x=>{const k=(x['Account Alias']||'').toLowerCase(),t=Date.parse('1 '+x.Month)||0;if(!m[k]||t>=m[k].t)m[k]={t,x}});return Object.values(m).map(o=>o.x)};
const codeState=c=>{const a=latestOf(c);if(!a.length)return'none';return a.every(x=>x['Account Status']==='Suspended')?'inactive':'ok'};
const expState=e=>{const m=String(e||'').match(/^(\d{1,2})\s*\/\s*(\d{2,4})$/);if(!m)return'';let y=+m[2];if(y<100)y+=2000;const end=new Date(y,+m[1],0,23,59),d=(end-new Date())/864e5;return d<0?'past':d<=30?'soon':''};
// card label rule: no alias -> label = Account ID; alias present -> label = one of the aliases
function labelState(c,acc){const lab=String(c.name||'').trim().toLowerCase(),als=[...new Set(acc.map(x=>String(x['Account Alias']||'').trim()).filter(Boolean))];
 const expect=als.length?als:[c.code];if(!lab)return{st:als.length?'bad':'empty',expect};return{st:expect.some(e=>e.toLowerCase()===lab)?'ok':'bad',expect}}
function cInfo(id){const c=CD[id],cs=codeState(c.code),acc=latestOf(c.code),iss=c.status==='Issued',fz=!!c.frozen;
 const st=!iss?(c.status==='Rejected'?'rej':'pend'):fz?(cs==='inactive'?'frozen':'unfreeze'):(cs==='inactive'?'tofreeze':'active');
 return{id,c,cs,acc,st,frozen:st==='frozen',lab:labelState(c,acc),ex:iss?expState(c.exp):''}}
const frozenCards=()=>Object.keys(CD).map(cInfo).filter(o=>o.st==='tofreeze');
const labelIssues=()=>Object.keys(CD).map(cInfo).filter(o=>o.lab.st==='bad');
function saveCard(id,p){CD[id]={...(CD[id]||{}),...p};if(!db){renderC();renderAttn();return}flash('Saving…',0);db.collection('cards').doc(id).set(CD[id]).then(()=>flash('● Saved',1)).catch(()=>{flash('Not saved',0);toast('Could not save')})}
function saveCS(id,p){CS[id]={...(CS[id]||{}),...p};if(!db)return;db.collection('cardsecrets').doc(id).set(CS[id]).then(()=>flash('● Saved',1)).catch(()=>{flash('Not saved',0);toast('Could not save card details')})}
function delCard(id){delete CD[id];delete CS[id];if(db){db.collection('cards').doc(id).delete().catch(()=>toast('Could not delete'));db.collection('cardsecrets').doc(id).delete().catch(()=>{})}renderC();renderAttn();toast('Card removed')}
function setFrozen(id,on){saveCard(id,on?{frozen:today(),frozenBy:ME||''}:{frozen:'',frozenBy:'',unfrozen:today()});renderC();renderAttn();toast(on?'Card marked as frozen':'Card unfrozen')}
let ME='';
// new Account ID typed in the request form -> added to Account Records
const idExists=id=>rows.some(x=>String(x['Account ID']).trim().toLowerCase()===String(id).trim().toLowerCase());
function ensureAccount(id){if(idExists(id))return false;
 const k='a-'+ik(id)+'--'+ik(CUR),r={n:Math.max(0,...rows.map(x=>x.n||0))+1,Month:CUR,'Account ID':id,Source:'Card request '+today()};
 if(db){flash('Saving…',0);db.collection('accounts').doc(k).set(r).then(()=>flash('● Saved',1)).catch(()=>{flash('Not saved',0);toast('Could not add the account')})}else rows.push({...r,_k:k});return true}
// Google accounts live in the Google_Accounts tab (window.__GA); ChatGPT accounts are in no sheet
const PLATS=['Bing','Google','ChatGPT'];
const gaHas=id=>{const g=window.__GA||{},c=(g.headers||[]).findIndex(h=>String(h).trim().toLowerCase()==='account id');return c>=0&&(g.rows||[]).some(r=>String(r.values[c]||'').trim().toLowerCase()===String(id).trim().toLowerCase())};
const MONTHN=['January','February','March','April','May','June','July','August','September','October','November','December'];
async function ensureGoogle(id){if(gaHas(id))return false;
 try{const data={'Account ID':id,Date:MONTHN[new Date().getMonth()]};const r=await fetch('/api/batch',{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify({ops:[{c:'gaccounts',op:'append',data}]})});const j=await r.json();const x=(j.results||[])[0];
  if(!r.ok||!x||!x.ok)throw new Error((x&&x.error)||j.error||'Could not add the Google account');
  const g=window.__GA||(window.__GA={exists:true,headers:[],rows:[]});if(!g.headers.length)g.headers=['Date','Account ID'];const vals=g.headers.map(h=>data[h]||'');g.rows.push({row:x.row,values:vals});if(window.__gaRender)window.__gaRender();return true}
 catch(e){toast(e.message);return false}}
// add the account to the sheet of its platform when it is not there yet
async function ensureFor(plat,id){return plat==='Google'?ensureGoogle(id):plat==='Bing'?ensureAccount(id):false}
function checkNew(){const v=$('#cnew').value.trim(),m=$('#cmsg'),i=$('#cnew'),by=$('#cby').value.trim(),pl=$('#cplat').value;let ok=false;
 const inSheet=pl==='Google'?gaHas(v):pl==='Bing'?idExists(v):false,where=pl==='Google'?'Google_Accounts':'Account Records';
 if(!v){m.textContent='';i.style.borderColor=''}
 else if(/\s/.test(v)){m.style.color='var(--no)';m.textContent='✕ Account ID cannot contain spaces.';i.style.borderColor='var(--no)'}
 else{const lo=v.toLowerCase(),mine=Object.values(CD).filter(c=>String(c.code||'').trim().toLowerCase()===lo),open=mine.find(c=>c.status==='Requested'),has=mine.filter(c=>c.status!=='Requested');
  if(open){m.style.color='var(--no)';m.textContent='✕ A card for '+v+' is already requested'+(open.reqDate?' ('+open.reqDate+')':'')+(open.by?' by '+open.by:'')+'. No need to request it again.';i.style.borderColor='var(--no)'}
  else if(!pl){ok=true;m.style.color='var(--mu)';m.textContent='Choose the platform: Bing, Google or ChatGPT';i.style.borderColor=''}
  else if(pl==='ChatGPT'){ok=true;m.style.color='var(--ok)';m.textContent='✓ ChatGPT card for '+v+' (no account sheet is changed)'+(by?'':'. Fill in Requested by');i.style.borderColor='var(--ok)'}
  else if(inSheet){ok=true;m.style.color='var(--ok)';m.textContent='✓ '+v+' is in '+where+'. The card will be requested for it (no new account is added)'+(has.length?'. Note: it already has '+has.length+' card'+(has.length>1?'s':''):'')+(by?'':'. Fill in Requested by');i.style.borderColor='var(--ok)'}
  else{ok=true;m.style.color='var(--ok)';m.textContent='✓ New Account ID. It will be added to '+where+(by?'':'. Fill in Requested by');i.style.borderColor='var(--ok)'}}
 $('#creq').disabled=!(ok&&by&&pl);return ok&&by&&pl}
$('#cnew').oninput=checkNew;$('#cby').oninput=checkNew;$('#cplat').onchange=checkNew;
['cnew','cby'].forEach(x=>$('#'+x).onkeydown=e=>{if(e.key==='Enter')$('#creq').click()});
$('#creq').onclick=async()=>{if(!checkNew())return;const code=$('#cnew').value.trim(),by=$('#cby').value.trim()||MEU().name,plat=$('#cplat').value;
 const ex=rows.find(x=>String(x['Account ID']).trim().toLowerCase()===code.toLowerCase()),acode=ex?String(ex['Account ID']).trim():code;
 $('#creq').disabled=true;const added=await ensureFor(plat,acode);const id='c'+Date.now().toString(36)+Math.random().toString(36).slice(2,5);
 saveCard(id,{code:acode,by,note:'',status:'Requested',reqDate:today(),name:acode,bank:'',exp:'',platform:plat});
 $('#cnew').value='';$('#cby').value='';$('#cplat').value='';checkNew();CF.f='all';render();renderMe();
 toast(added?acode+' added to '+(plat==='Google'?'Google_Accounts':'Account Records')+' and card requested':'Card requested for '+acode+' ('+plat+')')};
$('#cq').oninput=()=>renderC();
function renderC(){
 const ord={tofreeze:0,unfreeze:1,frozen:2};
 const all=Object.keys(CD).map(cInfo).sort((a,b)=>((ord[a.st]??3)-(ord[b.st]??3))||((b.lab.st==='bad')-(a.lab.st==='bad'))||String(b.c.reqDate||'').localeCompare(String(a.c.reqDate||'')));
 const tf=all.filter(o=>o.st==='tofreeze'),fz=all.filter(o=>o.st==='frozen'),uf=all.filter(o=>o.st==='unfreeze'),lb=all.filter(o=>o.lab.st==='bad');
 const bn=$('#cBanner');let h='';
 if(tf.length){const cs=[...new Set(tf.map(o=>o.c.code))];h+=`<button class="fb" data-f="tofreeze"><b>⚠ ${tf.length}</b><div>Card${tf.length>1?'s':''} to freeze: the account is suspended<br><span>${cs.map(esc).join(', ')}</span></div><em>Review and confirm →</em></button>`}
 if(uf.length)h+=`<button class="fb" data-f="unfreeze" style="background:var(--was);color:var(--wa);border-color:var(--wa)"><b>↺ ${uf.length}</b><div>Frozen card${uf.length>1?'s':''} whose account is active again<br><span>${[...new Set(uf.map(o=>o.c.code))].map(esc).join(', ')}</span></div><em>Check and unfreeze →</em></button>`;
 if(lb.length)h+=`<button class="fb" data-f="label" style="background:var(--was);color:var(--wa);border-color:var(--wa)"><b>✎ ${lb.length}</b><div>${lb.length>1?'Card labels do':'Card label does'} not match the Account Alias<br><span>${lb.slice(0,8).map(o=>esc(o.c.code)+' → '+esc(o.lab.expect[0])).join(', ')}${lb.length>8?' …':''}</span></div><em>Fix labels →</em></button>`;
 bn.innerHTML=h;bn.querySelectorAll('.fb').forEach(b=>b.onclick=()=>{CF.f=b.dataset.f;renderC()});
 const pend=all.filter(o=>o.st==='pend');
 $('#cCards').innerHTML=stat('Total cards',all.length,'▭','var(--prs)','var(--pr)')+stat('Active',all.filter(o=>o.st==='active').length,'✓','var(--oks)','var(--ok)')+stat('To freeze',tf.length,'⚠','var(--nos)','var(--no)').replace('card sc','card sc'+(tf.length?' frzc':''))+stat('Frozen (confirmed)',fz.length,'❄','var(--prs)','var(--pr)')+stat('Label to fix',lb.length,'✎','var(--was)','var(--wa)')+stat('Pending requests',pend.length,'⏳','var(--was)','var(--wa)');
 const F=[['all','All',()=>true],['active','Active',o=>o.st==='active'],['tofreeze','⚠ To freeze',o=>o.st==='tofreeze'],['frozen','❄ Frozen',o=>o.st==='frozen'],['unfreeze','↺ Active again',o=>o.st==='unfreeze'],['label','✎ Label to fix',o=>o.lab.st==='bad'],['nolabel','No label',o=>o.lab.st==='empty'],['pend','Pending requests',o=>o.st==='pend'],['exp','Expiring / expired',o=>!!o.ex],['rej','Rejected',o=>o.st==='rej']];
 const fw=$('#cf1');fw.innerHTML='';F.forEach(f=>{const n=all.filter(f[2]).length;if(!n&&['unfreeze','rej','exp'].includes(f[0])&&CF.f!==f[0])return;const b=document.createElement('button');b.className='chp'+(CF.f===f[0]?' on':'');b.innerHTML=f[1]+'<i>'+n+'</i>';if(n&&CF.f!==f[0]&&(f[0]==='tofreeze'||f[0]==='label')){b.style.color=f[0]==='label'?'var(--wa)':'var(--no)';b.style.borderColor='currentColor'}b.onclick=()=>{CF.f=f[0];renderC()};fw.append(b)});
 const q=($('#cq').value||'').toLowerCase(),pf=(F.find(f=>f[0]===CF.f)||F[0])[2];
 const list=all.filter(o=>pf(o)&&(!q||[o.c.code,o.c.name,o.c.bank,o.c.by,o.c.note,...o.acc.map(x=>x['Account ID']+' '+x['Account Alias'])].join(' ').toLowerCase().match(QR(q))));
 $('#ccnt').textContent=list.length+' of '+all.length+' cards';
 const B=$('#cBody');B.innerHTML='';
 list.forEach(o=>{const c=o.c,tr=document.createElement('tr');tr.className=o.st==='frozen'?'frz':o.st==='tofreeze'?'tfz':o.lab.st==='bad'?'lbad':'';const cell=el=>{const td=document.createElement('td');if(typeof el==='string')td.innerHTML=el;else td.append(el);tr.append(td);return td};
  const inp=(f,p,wd,fix)=>{const i=document.createElement('input');i.className='in ed';i.style.width=wd+'px';i.placeholder=p;i.value=c[f]||'';i.onchange=()=>{let v=i.value.trim();if(fix)v=fix(v);i.value=v;saveCard(o.id,{[f]:v})};i.onkeydown=e=>{if(e.key==='Enter')i.blur()};return i};
  {const d=dd(codes(),c.code||'Select…',v=>{saveCard(o.id,{code:v});render()},'c');d.style.minWidth='110px';const td=cell(d);if(o.cs==='none'&&!(c.platform==='Google'&&gaHas(c.code))&&c.platform!=='ChatGPT')td.insertAdjacentHTML('beforeend',' <span class="pl mu" title="This Account ID is not in Account Records">no account</span>')}
  {const done=['Issued','Rejected'].includes(c.status),pl=c.platform||'';
   if(done){cell(pl?'<span class="pl mu">'+esc(pl)+'</span>':'<span style="color:var(--mu)">—</span>')}
   else{const d=dd(PLATS,pl||'Choose…',async v=>{if(v===pl)return;saveCard(o.id,{platform:v});const a=await ensureFor(v,c.code);renderC();renderMe();if(a)toast(c.code+' added to '+(v==='Google'?'Google_Accounts':'Account Records'))},'c');d.style.minWidth='100px';d.title='Platform — can be changed until the request is completed';if(!pl)d.style.borderColor='var(--wa)';cell(d)}}
  cell(o.acc.length?o.acc.slice(0,2).map(x=>`<span class="pl ${x['Account Status']==='Suspended'?'no':isActive(x)?'ok':'wa'}" title="${esc(x['Account Status'])} · ${esc(x.Month)}">${esc(x['Account Alias']||x['Account ID'])}</span>`).join(' ')+(o.acc.length>2?` <span class="pl mu">+${o.acc.length-2}</span>`:''):'<span style="color:var(--mu)">—</span>');
  if(true){const sp=document.createElement('span');sp.style.cssText='display:inline-flex;gap:3px;align-items:center';const sec=CS[o.id]||{};
   const mk=(f,ph,w)=>{const i=document.createElement('input');i.className='in ed';i.type='text';i.autocomplete='off';i.style.width=w+'px';i.placeholder=ph;i.value=sec[f]||'';i.onchange=()=>{const v=i.value.replace(/\s/g,'');saveCS(o.id,{[f]:v})};i.onkeydown=e=>{if(e.key==='Enter')i.blur()};return i};
   const n=mk('number','Card number',150),cv=mk('cvv','CVV',50),t=document.createElement('button');t.className='cp';t.textContent='👁';t.title='Show or hide';t.onclick=()=>{const v=n.type==='password'?'text':'password';n.type=cv.type=v};
   const cp=document.createElement('button');cp.className='cp';cp.textContent='⧉';cp.title='Copy card number';cp.onclick=async()=>{try{await navigator.clipboard.writeText(n.value);toast('Card number copied')}catch(e){toast('Copy not allowed here')}};
   sp.append(n,cv,t,cp);cell(sp)}else cell('<span class="pl mu">Restricted</span>');
  {const td=document.createElement('td'),i=inp('name',o.lab.expect[0]?'e.g. '+o.lab.expect[0]:'Card label',150);
   if(o.lab.st==='bad'){i.style.borderColor='var(--wa)';i.style.background='var(--was)';i.style.color='var(--wa)';i.style.fontWeight='600';i.title='Card label does not match the Account Alias'}
   td.append(i);
   if(o.lab.st!=='ok'){const box=document.createElement('div');box.style.cssText='display:flex;gap:4px;align-items:center;margin-top:2px;font-size:11.5px;color:'+(o.lab.st==='bad'?'var(--wa)':'var(--mu)');
    box.innerHTML=o.lab.st==='bad'?'⚠ Should be:':'Set to:';o.lab.expect.slice(0,2).forEach(e=>{const u=document.createElement('button');u.className='nl';u.style.fontSize='11.5px';u.textContent=e;u.title='Use this as the card label';u.onclick=()=>{saveCard(o.id,{name:e});renderC();renderAttn();toast('Card label updated')};box.append(u)});td.append(box)}
   tr.append(td)}
  cell(inp('bank','Bank / issuer',130));
  {const td=cell(inp('exp','MM/YY',70));if(o.ex)td.insertAdjacentHTML('beforeend',o.ex==='past'?' <span class="pl no">Expired</span>':' <span class="pl wa">Expires soon</span>')}
  {const who=c.by||c.assignee||'';const td=cell(`<div style="font-size:12.5px;color:var(--mu)" title="${esc(c.note||'')}">${esc(c.reqDate||'—')}</div>`);
   const d=assignDD(who,v=>{saveCard(o.id,{by:v,assignee:''});renderC();renderMe()});d.title='Requested by: this card and its account belong to this person (shown on their My work page)';td.append(d);
   if(c.note)td.insertAdjacentHTML('beforeend','<div style="color:var(--mu);font-size:12px">'+esc(c.note)+'</div>')}
  {const d=dd(CST,c.status||'Requested',v=>{saveCard(o.id,{status:v,...(v==='Issued'&&!c.issued?{issued:today()}:{})});renderC();renderAttn()},'c s-'+(c.status||'requested').toLowerCase());d.style.minWidth='110px';cell(d)}
  {const td=document.createElement('td'),btn=(t,cls,fn,title)=>{const b=document.createElement('button');b.className='btn'+(cls?' '+cls:'');b.style.cssText='height:26px;padding:0 9px;font-size:12px;margin-top:3px';b.textContent=t;b.title=title||'';b.onclick=fn;return b};
   if(o.st==='tofreeze'){td.innerHTML='<span class="pl no">⚠ Freeze needed</span><br><span style="color:var(--no);font-size:12px">Account suspended</span><br>';td.append(btn('❄ Confirm frozen','p',()=>setFrozen(o.id,true),'I froze this card at the bank'))}
   else if(o.st==='frozen')td.innerHTML='<span class="pl frzp">❄ FROZEN</span><br><span style="color:var(--mu);font-size:12px">Confirmed '+esc(c.frozen)+(c.frozenBy?' · '+esc(c.frozenBy):'')+'</span>';
   else if(o.st==='unfreeze'){td.innerHTML='<span class="pl frzp">❄ FROZEN</span> <span class="pl wa">Account active</span><br>';td.append(btn('Unfreeze','',()=>setFrozen(o.id,false),'The account is active again'))}
   else if(o.st==='active'){td.innerHTML=o.cs==='none'?'<span class="pl mu">No account</span> ':'<span class="pl ok">Active</span> ';const b=btn('❄','',()=>setFrozen(o.id,true),'Mark this card as frozen');b.style.marginTop='0';td.append(b)}
   else td.innerHTML=o.st==='rej'?'<span class="pl mu">Rejected</span>':'<span class="pl wa">Pending</span>'+(o.cs==='inactive'?' <span class="pl no">Account suspended</span>':'');
   tr.append(td)}
  {const d=document.createElement('button');d.className='dbtn';d.textContent='🗑 Delete';d.onclick=()=>askDel('Delete this card?','The card of account '+(c.code||'')+' and its saved number / CVV will be removed.',()=>delCard(o.id));cell(d);tr.lastChild.className='dcol'}B.append(tr)});
 if(!list.length)B.innerHTML='<tr><td colspan="11" style="text-align:center;color:var(--mu);padding:26px">'+(all.length?'No cards match these filters.':'No cards yet. Request one above.')+'</td></tr>'}
function subCards(){const quiet=()=>{const a=document.activeElement;return a&&a.classList&&a.classList.contains('ed')};
 db.collection('cards').onSnapshot(s=>{READY.card=1;CD={};s.docs.forEach(d=>CD[d.id]=d.data());if(!quiet())renderC();renderAttn();renderMe()},()=>{});
 db.collection('cardsecrets').onSnapshot(s=>{CS={};s.docs.forEach(d=>CS[d.id]=d.data());if(!quiet())renderC()},()=>{})}

// navigation
const T={me:['My work','Everything attached to your user name: tasks, accounts, cards, websites and requests.'],users:['Users & Access','Choose who can open each page, who can edit or import, and which account fields they may change.'],task:['Tasks','Assign work to a person with a deadline and track it until it is done.'],card:['Cards','Request cards by Account ID, keep card labels in line with the Account Alias, and confirm freezes when an account is suspended.'],dash:['Dashboard','Overview of account health, ownership and licensing.'],rec:['Account Records','Browse, search and update every account record.'],dir:['Account Directory','Maintain the Account ID and Alias list.'],set:['Dropdown Settings','Manage the options used by table dropdowns.'],imp:['Import / Export','Bring data in or take it out.'],xfer:['Monthly Transfers','Accounts in Preparing, Onboarding or Transferred. Filter by month, GEO, status and license.'],web:['Website Accounts','Every website with its account, vendor and status. Filter inactive or expired ones to take down.'],req:['Monthly Requests','Fill the monthly request list before the 24th. Months lock after that.']};

let WR={},WRF={lk:'all',pr:'all',done:false},WRG='';const WRP=['Requested','In progress','Ready','Done','Rejected'];
const accRow=id=>{const k=String(id||'').trim().toLowerCase();if(!k)return null;const L=rows.filter(x=>String(x['Account ID']||'').trim().toLowerCase()===k);return L.sort((a,b)=>(b.n||0)-(a.n||0))[0]||null};
function wrInfo(r){const a=accRow(r.account),dup=r.domain&&Object.values(WS).some(w=>!w._v&&nrm(w.link)===nrm(r.domain));
 const lk=r.status==='Done'||r.status==='Rejected'?'closed':!r.account?'noid':!a?'unknown':'linked';return{a,lk,dup,sus:a&&String(a['Account Status']||'').trim()==='Suspended'}}
function saveWR(id,patch){WR[id]={...(WR[id]||{}),...patch};renderWR();if(!db)return;flash('Saving…',0);db.collection('webreqs').doc(id).set(WR[id]).then(()=>flash('● Saved',1)).catch(()=>{flash('Not saved',0);toast('Could not save')})}
function delWR(id){delete WR[id];if(db)db.collection('webreqs').doc(id).delete().catch(()=>toast('Could not delete'));renderWR();toast('Request removed')}
// Ready = move it to Websites. Works with or without an Account ID.
const WR_BUSY=new Set();
const canWeb=()=>PERM().admin||PL('web')==='edit';
function wrReady(id,quiet){const r=WR[id];if(!r||r.status==='Done'||WR_BUSY.has(id))return false;
 if(!r.domain){if(!quiet)toast('Enter the domain first, then switch on Ready');return false}
 if(!canWeb()){saveWRp(id,{status:'Ready'});if(!quiet)toast('Marked Ready · it moves to Websites as soon as someone who can edit Websites opens the dashboard');return true}
 WR_BUSY.add(id);const o=wrInfo(r);
 const ex=Object.keys(WS).find(k=>!WS[k]._v&&nrm(WS[k].link)===nrm(r.domain));
 if(ex){saveWR(id,{status:'Done',websiteId:ex,doneAt:today()});WR_BUSY.delete(id);if(!quiet)toast(r.domain+' is already in Websites · request closed');return true}
 const acc=o.lk==='linked'?o.a['Account ID']:'';const g=r.geo||(o.a&&o.a.GEO)||'';
 // "Created by" in the Websites tab is the person who built the site: the assignee, if there is one
 const wid=addW(r.domain,g,r.vendor||'',r.assignee||r.by||'','',acc);if(r.assignee)saveW(wid,{assignee:r.assignee});
 saveWR(id,{status:'Done',websiteId:wid,doneAt:today(),geo:g});WR_BUSY.delete(id);
 if(!quiet)toast(r.domain+' moved to Websites'+(acc?' and attached to '+acc:r.account?' · '+r.account+' is not in Account Records, so no account was attached':' · no account attached yet'));return true}
// progress-only update (allowed for the person the request is assigned to)
function saveWRp(id,p){WR[id]={...WR[id],...p};renderWR();renderMe();if(db){flash('Saving…',0);db.collection('webreqs').doc(id).update(p).then(()=>flash('● Saved',1)).catch(()=>flash('Not saved',0))}}
// anything someone marked Ready moves over as soon as an editor has the dashboard open
function wrSweep(){if(!canWeb()||!Object.keys(WS).length&&!rows.length)return;Object.keys(WR).forEach(id=>{const r=WR[id];if(r&&r.status==='Ready'&&r.domain)wrReady(id,true)})}
function setWTab(t){S.wtab=t;$('#wpane-list').style.display=t==='list'?'':'none';$('#wpane-req').style.display=t==='req'?'':'none';document.querySelectorAll('#wtabs button').forEach(b=>b.classList.toggle('on',b.dataset.t===t));delModesOff();if(t==='req')renderWR()}
function renderWR(){const all=Object.keys(WR).map(id=>({id,r:WR[id],...wrInfo(WR[id])}));
 const open=all.filter(o=>o.lk!=='closed');$('#wrqn').textContent=open.length||'';
 const dl=$('#wral');if(dl){const k=codes().join('|');if(dl.dataset.k!==k){dl.dataset.k=k;dl.innerHTML=codes().map(c=>'<option value="'+esc(c)+'">').join('')}}
 {const k=pNames().join('|');const w=$('#wras');if(w&&w.dataset.k!==k){w.dataset.k=k;drawWRAS()}}
 if(!$('#wpane-req')||$('#wpane-req').style.display==='none')return;
 const n=f=>all.filter(f).length;
 $('#wrCards').innerHTML=stat('Open requests',open.length,'📝','var(--prs)','var(--pr)')+stat('Passive · no Account ID',n(o=>o.lk==='noid'),'⏸','var(--hov)','var(--mu)')+stat('Passive · ID not in records',n(o=>o.lk==='unknown'),'?','var(--was)','var(--wa)')+stat('Linked to account',n(o=>o.lk==='linked'),'🔗','var(--oks)','var(--ok)')+stat('Done',n(o=>o.r.status==='Done'),'✓','var(--oks)','var(--ok)');
 const G=[['lk','Link',[['all','All'],['open','All open'],['noid','No Account ID'],['unknown','ID not in records'],['linked','Linked'],['closed','Done / rejected']],o=>o.lk],['pr','Progress',[['all','All'],...WRP.map(p=>[p,p])],o=>o.r.status||'Requested']];
 const match=(o,g)=>WRF[g[0]]==='all'||(WRF[g[0]]==='open'?o.lk!=='closed':g[3](o)===WRF[g[0]]);
 const w=$('#wrf');w.innerHTML='';let any=false;G.forEach((g,i)=>{const base=all.filter(o=>G.every((g2,j)=>j===i||match(o,g2)));const on=WRF[g[0]]!=='all';any=any||on;const l=document.createElement('label');l.className='wsel'+(on?' on':'');const sel=document.createElement('select');
  g[2].forEach(op=>{const c=base.filter(o=>op[0]==='all'||(op[0]==='open'?o.lk!=='closed':g[3](o)===op[0])).length;const e=document.createElement('option');e.value=op[0];e.textContent=op[1]+'  ('+c+')';e.selected=WRF[g[0]]===op[0];sel.append(e)});
  sel.onchange=()=>{WRF[g[0]]=sel.value;renderWR()};l.innerHTML='<span>'+g[1]+'</span>';l.append(sel);w.append(l)});
 if(any){const c=document.createElement('button');c.className='wclr';c.textContent='✕ Clear filters';c.onclick=()=>{WRF.lk='all';WRF.pr='all';renderWR()};w.append(c)}
 {const nd=Object.values(WR).filter(r=>r.status==='Done'||r.status==='Rejected').length;if(nd){const t=document.createElement('button');t.className='btn';t.style.cssText='padding:5px 12px;font-size:12.5px';t.textContent=WRF.done?'🙈 Hide done ('+nd+')':'👁 Show done ('+nd+')';t.title=WRF.done?'Hide requests that are already in Websites':'Show requests that are already in Websites, to check or edit them';t.onclick=()=>{WRF.done=!WRF.done;renderWR()};w.append(t)}}
 const q=($('#wrq').value||'').trim().toLowerCase();
 const ord={linked:0,unknown:1,noid:2,closed:3};
 const nDone=all.filter(o=>o.lk==='closed').length,showDone=WRF.done||WRF.lk==='closed';
 const list=all.filter(o=>(showDone||o.lk!=='closed')&&G.every(g=>match(o,g))&&(!q||[o.r.domain,o.r.account,o.r.vendor,o.r.by,o.r.assignee,o.r.note,o.a&&o.a['Account Alias']].join(' ').toLowerCase().match(QR(q)))).sort((a,b)=>ord[a.lk]-ord[b.lk]||String(b.r.created||'').localeCompare(String(a.r.created||''))||String(a.r.batch||'').localeCompare(String(b.r.batch||''))||(a.r.bn||0)-(b.r.bn||0));
 $('#wrcnt').textContent=list.length+' of '+all.length+' requests'+(!showDone&&nDone?' · '+nDone+' done hidden':'');
 const B=$('#wrBody');B.innerHTML='';
 list.forEach(o=>{const r=o.r,tr=document.createElement('tr');tr.className=o.lk==='closed'?'wr-done':o.lk==='linked'?(o.sus?'wr-sus':'wr-link'):'wr-pass';const cell=x=>{const td=document.createElement('td');if(typeof x==='string')td.innerHTML=x;else td.append(x);tr.append(td);return td};
  const inp=(f,ph,wd,list)=>{const i=document.createElement('input');i.className='in ed';i.style.width=wd+'px';i.placeholder=ph;i.value=r[f]||'';if(list)i.setAttribute('list',list);i.onchange=()=>{const v=i.value.trim();if(f==='account'&&v&&!accRow(v))toast(v+' is not in Account Records yet: the request stays passive until it appears');saveWR(o.id,{[f]:v})};i.onkeydown=e=>{if(e.key==='Enter')i.blur()};return i};
  cell((o.lk==='closed'?(r.status==='Done'?'<span class="pl ok">✓ Website created</span>':'<span class="pl mu">Rejected</span>'):o.lk==='noid'?'<span class="pl mu" title="Add an Account ID to activate this request">⏸ Passive · no ID</span>':o.lk==='unknown'?'<span class="pl wa" title="This Account ID is not in Account Records yet">⏸ Passive · ID not found</span>':'<span class="pl ok">🔗 Linked</span>')+(r.batch?'<div style="font-size:11px;color:var(--mu);margin-top:3px" title="Added together in one bulk request">Bulk '+r.bn+' of '+r.bt+'</div>':''));
  cell(inp('account','Add Account ID',120,'wral'));
  cell(o.a?`<span class="pl ${o.sus?'no':isActive(o.a)?'ok':'wa'}" title="${esc(o.a['Account Status'])} · ${esc(o.a['Detailed Status']||'')}">${esc(o.a['Account Alias']||o.a['Account ID'])}</span>`+(o.sus?' <span class="pl no">Suspended</span>':''):'<span style="color:var(--mu)">—</span>');
  {const td=cell(inp('domain','Domain',160));if(o.dup&&r.status!=='Done')td.insertAdjacentHTML('beforeend',' <span class="pl wa">Already listed</span>')}
  {const g=r.geo||(o.a&&o.a.GEO)||'';const d=dd(['',...OPT.GEO],g||'GEO',v=>saveWR(o.id,{geo:v}),'c');d.style.minWidth='90px';if(!r.geo&&g)d.title='From the account';cell(d)}
  cell(inp('vendor','Vendor',110));cell('<span title="Created this request">'+esc(r.by||'—')+'</span>');
  {const d=assignDD(r.assignee||'',v=>{saveWR(o.id,{assignee:v});renderMe();if(v)toast('Assigned to '+v+' · it shows on their My work page')});d.title='Who should do this work';cell(d)}
  cell(inp('note','Note',150));
  {const td=document.createElement('td');td.style.whiteSpace='nowrap';
   const on=r.status==='Done'||r.status==='Ready';
   const sw=document.createElement('label');sw.className='rsw'+(on?' on':'');sw.title=r.status==='Done'?'Moved to Websites on '+(r.doneAt||''):'Switch on when the website is ready: it moves to the Websites page';
   sw.innerHTML='<input type="checkbox"'+(on?' checked':'')+(r.status==='Done'||r.status==='Rejected'?' disabled':'')+'><i></i><span>'+(r.status==='Done'?'In Websites':r.status==='Ready'?'Ready…':'Ready')+'</span>';
   sw.querySelector('input').onchange=e=>{if(e.target.checked){if(!wrReady(o.id))e.target.checked=false}else saveWRp(o.id,{status:'Requested'})};
   td.append(sw);
   if(r.status==='Done')td.insertAdjacentHTML('beforeend','<span style="color:var(--mu);font-size:12px;margin-left:6px">'+esc(r.doneAt||'')+'</span>');
   tr.append(td)}
  {const x=document.createElement('button');x.className='dbtn';x.textContent='🗑 Delete';x.onclick=()=>askDel('Delete this request?',(r.domain||'This website request')+(r.account?' ('+r.account+')':'')+' will be removed.',()=>delWR(o.id));cell(x);tr.lastChild.className='dcol'}
  B.append(tr)});
 if(!list.length)B.innerHTML='<tr><td colspan="11" style="text-align:center;color:var(--mu);padding:26px">'+(all.length?(!showDone&&nDone&&nDone===all.length?'All requests are done and in Websites. Press Show done to see them.':'No requests match these filters.'):'No website requests yet. Add one above: the Account ID can be added later.')+'</td></tr>'}
function subWR(){const quiet=()=>{const a=document.activeElement;return a&&a.classList&&a.classList.contains('ed')};db.collection('webreqs').onSnapshot(x=>{WR={};x.docs.forEach(d=>WR[d.id]=d.data());if(!quiet())renderWR();renderMe();setTimeout(wrSweep,1500)},()=>{})}
document.querySelectorAll('#wtabs button').forEach(b=>b.onclick=()=>setWTab(b.dataset.t));
$('#wrg').append(dd(['',...OPT.GEO],'GEO',v=>{WRG=v}));
$('#wrq').oninput=renderWR;delMode('wrdm','wrBody');
let WRAS='';function drawWRAS(){const w=$('#wras');if(!w)return;w.innerHTML='';const d=assignDD(WRAS,v=>{WRAS=v;drawWRAS()});d.firstChild&&(d.firstChild.textContent=WRAS?'Assign to: '+WRAS:'Assign to…');d.style.minWidth='140px';w.append(d)}
setTimeout(drawWRAS,0);
$('#wrc').oninput=()=>{const n=Math.max(1,parseInt($('#wrc').value)||1);$('#wradd').textContent=n>1?'+ Add '+n+' requests':'+ Add request'};
$('#wradd').onclick=()=>{const ds=[...new Set($('#wrd').value.split(/[\s,;]+/).map(x=>x.trim()).filter(Boolean))],a=$('#wra').value.trim(),note=$('#wrn').value.trim();
 let cnt=Math.min(100,Math.max(1,parseInt($('#wrc').value)||1));const n=Math.max(cnt,ds.length);
 if(!ds.length&&!a&&!note)return toast('Enter a domain, an Account ID or a note');
 const taken=ds.filter(d=>Object.values(WR).some(r=>r.status!=='Rejected'&&nrm(r.domain||'')===nrm(d)));if(taken.length)return toast('Already requested: '+taken.slice(0,3).join(', ')+(taken.length>3?' …':''));
 const go=()=>{const batch=n>1?'b'+Date.now().toString(36):'',base={account:a,geo:WRG,vendor:$('#wrv').value.trim(),by:MEU().name||(ME&&ME.email)||'',assignee:WRAS,note,status:'Requested',created:today()};
  for(let i=0;i<n;i++){const id='q'+Date.now().toString(36)+i.toString(36)+Math.random().toString(36).slice(2,5);saveWR(id,{...base,domain:ds[i]||'',...(batch?{batch,bn:i+1,bt:n}:{})})}
  ['wrd','wra','wrv','wrn'].forEach(i=>$('#'+i).value='');WRAS='';drawWRAS();$('#wrc').value=1;$('#wradd').textContent='+ Add request';WRG='';$('#wrg').firstChild.firstChild.textContent='GEO';
  const st=!a?'passive until an Account ID is added':accRow(a)?'linked to '+a:a+' is not in Account Records yet';toast((n>1?n+' requests added':'Request added')+(base.assignee?' · assigned to '+base.assignee:'')+' · '+st)};
 if(n>1)askDel('Add '+n+' website requests?',n+' requests will be added with the same details'+(note?' and the note “'+note+'”':'')+'.'+(ds.length?' '+ds.length+' of them get the domains you typed'+(n>ds.length?', the other '+(n-ds.length)+' get their domain later.':'.'):' Their domains can be filled in later, one by one.'),go,'Add '+n);else go()};
delMode('wdm','wBody');delMode('cdm','cBody');delMode('tdm','tkb');
document.querySelectorAll('.nav').forEach(b=>b.onclick=()=>{const v=b.dataset.v;if(v==='pb'){location.href='/postbacks';return}delModesOff();document.querySelectorAll('.nav').forEach(n=>n.classList.toggle('on',n===b));document.querySelectorAll('.view').forEach(s=>s.classList.toggle('on',s.id==='v-'+v));$('#title').textContent=T[v][0];$('#sub').textContent=T[v][1];if(v==='rec')$('#tm-rec').append(tc);if(v==='dash')$('#tm-dash').append(tc);$('#mlbl').style.display=$('#mdd').style.display=$('#mbadge').style.display=['xfer','web','req','card','task','me','users'].includes(v)?'none':'';$('#wtabs').style.display=v==='web'?'':'none';setTimeout(renderTrSw,0);if(v==='me')renderMe();if(v==='users')renderUsers();closePop()});
$('#tm-dash').append(tc);render();
(async()=>{try{db=window.claude?await claude.use('db'):null}catch(e){db=null}
try{const u=await claude.use('user');isAdmin=!!(u&&u.canEdit())}catch(e){}
if(!db){isAdmin=true;rows=SEED.map(r=>({...r}));flash('Not saved',0);render();startSync();return}
flash('● Saved',1);db.collection('accounts').onSnapshot(s=>{READY.acc=1;rows=s.docs.map(d=>({...d.data(),_k:d.id})).sort((a,b)=>(a.n||0)-(b.n||0));const a=document.activeElement;if(a&&a.classList&&a.classList.contains('ed'))return stats();render()},()=>flash('Not saved',0));subReq();subWeb();subWR();subCards();if(OPT.Transferred&&!OPT.Transferred.includes('Bid. Media Buying'))OPT.Transferred.push('Bid. Media Buying');subTasks();subUsers();subDetails();mergePeople();applyPerms();startSync()})();
