'use strict';{
const API='https://xvqxsmsxslsxipwhcsru.supabase.co',PUB='sb_publishable_c0lrdEaxTDD__3ERlNxCYQ_ltFQX3je'
const $=i=>document.getElementById(i),Y=2027,MON='January February March April May June July August September October November December'.split(' '),WD='Sun Mon Tue Wed Thu Fri Sat'.split(' ')
const SIDE={
 pink:{col:['#e8589a','#6f8fd0','#6fae73','#f0b53c','#a06bd3'],def:['Pink','Blue','Green','Yellow','Purple'],l:'snow bow fly cloud bee sunny ice shell apple ghost leaf gift',r:'mug mail tulip straw flower cherry star mango sun pump bow tree',home:'bow',
  g:['#dec3ee,#f4cbe2','#dcc6f0,#ead0f0','#f3c8e4,#f9cbdc'],gi:'011201201100',shade:v=>`hsl(${325-v*3.5} ${56-v}% ${90-v*4.2}%)`,splat:'#ee7fb3',theme:'#e4cdf0',pet:'wifey'},
 blue:{col:['#3d7fd6','#3fae7f','#f5a133','#e2564d','#8b62d0'],def:['Blue','Green','Orange','Red','Purple'],l:'peak pad cactus umb phones wave rocket ball books ghost fire gift',r:'mug mail plane straw pizza cool star mango leaf pump moon tree',home:'bolt',
  g:['#b7cdf0,#bfe6e3','#b9d3f0,#c9e0f5','#b5e0dc,#cdeed9'],gi:'012101210121',shade:v=>`hsl(${216-v*2} ${40+v*4}% ${90-v*5.2}%)`,splat:'#4f93e0',theme:'#bcd5f0',pet:'hubby'}}
SIDE.pink.gi='011201200111'.replace(/./g,(_,m)=>'mllpllpllmll'[m]==='m'?0:'mllpllpllmll'[m]==='p'?2:1)
SIDE.blue.gi='012101210121'.replace(/./g,(_,m)=>'mlplmlplmlpl'[m]==='m'?0:'mlplmlplmlpl'[m]==='p'?2:1)
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>'&#'+c.charCodeAt(0)+';'),pad=n=>String(n).padStart(2,'0')
const len=m=>new Date(Y,m+1,0).getDate(),first=m=>new Date(Y,m,1).getDay(),iso=(m,d)=>`${Y}-${pad(m+1)}-${pad(d)}`
const today=()=>{const t=new Date();return t.getFullYear()===Y?{m:t.getMonth(),d:t.getDate()}:null}
const store={get(k){try{return JSON.parse(localStorage.getItem('duo-'+k))}catch(e){return null}},set(k,v){try{v==null?localStorage.removeItem('duo-'+k):localStorage.setItem('duo-'+k,JSON.stringify(v));return true}catch(e){return false}}}

/* ---------- state ---------- */
const blank=()=>({members:[],days:{},months:{},settings:{},private_notes:{},love_notes:{},songs:{},goals:{},reaches:{},hands:{},special:{}})
let ses=null,D=blank(),Q={},drafts={},me=null,you=null,who=null,tab='day',cur=today()||{m:0,d:1}
const visiting=()=>who!==me&&!!me
const row=(t,o,k)=>D[t][o]?.[k]||{},day=(m,d)=>row('days',who?.user_id,iso(m,d)),mon=m=>row('months',who?.user_id,m+1)
const S=()=>SIDE[who?.side||'pink'],names=()=>S().def.map((x,i)=>D.settings[who.user_id]?.names?.[i]?.trim()||x)
const use=(n,s=who?.side||'pink')=>`<svg viewBox="-3 -3 106 106" aria-hidden="true"><use href="#i-${s}-${n}"/></svg>`
const say=t=>$('stat').textContent=t
let msgT;const msg=(t,keep)=>{clearTimeout(msgT);$('msg').textContent=t;$('msg').hidden=!t;if(t&&!keep)msgT=setTimeout(()=>msg(''),6000)}

/* ---------- talking to the database ---------- */
async function raw(path,o={}){const c=new AbortController(),t=setTimeout(()=>c.abort(),20000);try{return await fetch(API+path,{...o,signal:c.signal,headers:{apikey:PUB,'Content-Type':'application/json',...o.headers}})}finally{clearTimeout(t)}}
async function account(b){let r;try{r=await raw('/functions/v1/account',{method:'POST',body:JSON.stringify(b)})}catch(e){return{error:'offline'}}try{return await r.json()}catch(e){return{error:'try_again'}}}
const keepSession=s=>{ses={access_token:s.access_token,refresh_token:s.refresh_token,expires_at:s.expires_at||Math.floor(Date.now()/1000)+(+s.expires_in||3600),id:s.user?.id||ses?.id};store.set('session',ses)}
let refreshing=null
async function token(force){if(!ses)throw Error('out');if(!force&&ses.expires_at-60>Date.now()/1000)return ses.access_token
 refreshing??=(async()=>{const work=async()=>{const saved=store.get('session');if(saved&&saved.refresh_token!==ses.refresh_token&&saved.id===ses.id){ses=saved;if(ses.expires_at-60>Date.now()/1000)return}
   const r=await raw('/auth/v1/token?grant_type=refresh_token',{method:'POST',body:JSON.stringify({refresh_token:ses.refresh_token})})
   if(r.ok){const s=await r.json();if(!s.access_token||!s.refresh_token)throw Error('busy');keepSession(s)}else if(r.status<500&&r.status!==429){signedOut();throw Error('out')}else throw Error('busy')}
  return navigator.locks?navigator.locks.request('duo-refresh',work):work()})().finally(()=>refreshing=null)
 await refreshing;return ses.access_token}
async function rest(path,o={}){let r=await raw(path,{...o,headers:{...o.headers,Authorization:'Bearer '+await token()}})
 if(r.status===401)r=await raw(path,{...o,headers:{...o.headers,Authorization:'Bearer '+await token(true)}})
 if(!r.ok){const e=Error('http '+r.status);e.status=r.status;throw e}return r}

/* ---------- saving: every change goes into a queue that empties when online ---------- */
const keepLocal=()=>{const a=store.set('data-'+ses.id,D),b=store.set('queue-'+ses.id,Q);store.set('drafts-'+ses.id,drafts);return a&&b}
const KEYS={days:['owner','date'],months:['owner','month'],settings:['owner'],private_notes:['owner','date'],love_notes:['author','date'],songs:['owner','date'],goals:['id']}
let flushT,flushing=false,epoch=0
function put(table,k,patch){const [o,c]=KEYS[table],id=table==='goals'?k:me.user_id
 if(table==='goals'){const g=D.goals[k];patch={kind:g.kind,month:g.month,...patch}}
 if(c){(D[table][id]??={})[k]={...row(table,id,k),[o]:id,[c]:k,...patch}}else D[table][id]={...D[table][id],[o]:id,...patch}
 const q=table+'|'+(k??'');Q[q]={table,body:{...Q[q]?.body,[o]:id,...(c?{[c]:k}:{}),...patch}};epoch++
 if(!keepLocal())msg('This phone is out of space, so changes may not survive closing the app.',1)
 say('Saving…');clearTimeout(flushT);flushT=setTimeout(flush,700)}
async function flush(){if(flushing||!ses||!Object.keys(Q).length)return;flushing=true;clearTimeout(flushT);let bad=0,off=false
 for(const q of Object.keys(Q)){const it=Q[q];if(!it)continue;epoch++
  try{if(it.table==='add'){await rest('/rest/v1/rpc/goal_add',{method:'POST',body:JSON.stringify(it.body)});if(!ses){flushing=false;return}delete Q[q];applied(it.body);epoch++;continue}await rest(`/rest/v1/${it.table}?on_conflict=${KEYS[it.table].join()}`,{method:'POST',body:JSON.stringify(it.body),headers:{Prefer:'resolution=merge-duplicates,return=minimal'}});if(Q[q]===it)delete Q[q];epoch++}
  catch(e){if(!ses){flushing=false;return}if(e.status&&e.status<500&&e.status!==401&&e.status!==429)bad++;else{off=true;break}}}
 flushing=false;if(!ses)return;keepLocal();const left=Object.keys(Q).length
 if(!left)say('Saved');else if(off){say(navigator.onLine?'Will retry':'Offline, will sync later');flushT=setTimeout(flush,15000)}else if(bad===left){say('Not saved');msg('One change couldn’t be saved. It’s still on this phone, and will be tried again.',1);flushT=setTimeout(flush,60000)}else flushT=setTimeout(flush,100)}
let pulling=false,again=false
async function pull(){if(!ses)return;if(pulling){again=true;return}pulling=true
 try{for(let tries=0;tries<4;tries++){again=false;const e0=epoch,T=['members','special_days','days','months','settings','private_notes','love_notes','songs','goals','reaches','hands'],R=await Promise.all(T.map(async t=>(await rest(`/rest/v1/${t}?select=*`)).json()))
   if(!ses)return;if(epoch!==e0){await new Promise(r=>setTimeout(r,900));continue}
   const n=blank();n.members=R[0];for(const x of R[T.indexOf('reaches')])n.reaches[x.owner]=x;n.hands=R[T.indexOf('hands')][0]||{};for(const s of R[1])n.special[s.date]=s;for(const t of T.slice(2).filter(t=>KEYS[t]))for(const x of R[T.indexOf(t)]){const [o,c]=KEYS[t];if(c)(n[t][x[o]]??={})[x[c]]=x;else n[t][x[o]]=x}
   for(const q of Object.values(Q)){if(q.table==='add')continue;const [o,c]=KEYS[q.table],b=q.body;if(c)(n[q.table][b[o]]??={})[b[c]]={...n[q.table][b[o]]?.[b[c]],...b};else n[q.table][b[o]]={...(n[q.table][b[o]]||(q.table==='goals'?D.goals[b.id]:null)),...b}}
   D=n;keepLocal();people();if(!Object.keys(Q).length)say('Synced');paint();if(!again)break}}
 catch(e){if(ses)say(navigator.onLine?'Can’t reach the calendar':'Offline');if(ses&&navigator.onLine&&!me)msg('Your calendar couldn’t be loaded. It’ll keep trying while this is open.',1)}
 finally{pulling=false}}
let pullT;const pullSoon=()=>{clearTimeout(pullT);pullT=setTimeout(pull,600)}

/* ---------- live updates ---------- */
let ws,beat,wsT,tries=0
function live(){clearTimeout(wsT);if(!ses||ws||document.hidden)return
 token().then(tk=>{if(ws||!ses)return;const s=ws=new WebSocket(API.replace('https','wss')+'/realtime/v1/websocket?apikey='+PUB+'&vsn=1.0.0');let ref=1;const jr={},tx=(topic,event,payload)=>{if(s.readyState!==1)return;const n=String(ref++);if(event==='phx_join')jr[topic]=n;s.send(JSON.stringify({topic,event,payload,ref:n,join_ref:jr[topic]||null}))},room=async()=>{if(ws!==s||!ses)return;try{tx(ROOM,'phx_join',{config:{private:true,broadcast:{self:false,ack:false},presence:{enabled:true,key:ses.id},postgres_changes:[]},access_token:await token()})}catch(e){}}
  s.onopen=()=>{tx('realtime:pulse','phx_join',{config:{broadcast:{self:false},presence:{key:''},postgres_changes:[{event:'*',schema:'public',table:'pulse'}]},access_token:tk});room();let sent=tk
   beat=setInterval(async()=>{tx('phoenix','heartbeat',{});try{const n=await token();if(n!==sent){sent=n;tx('realtime:pulse','access_token',{access_token:n});tx(ROOM,'access_token',{access_token:n})}}catch(e){}},25000)}
  s.onmessage=e=>{let m;try{m=JSON.parse(e.data)}catch(x){return}if(m.topic===ROOM)return inRoom(m,tx,()=>setTimeout(room,10000));if(m.event==='postgres_changes')pullSoon();else if(m.event==='phx_reply'&&m.topic==='realtime:pulse'&&m.payload?.status==='ok'){tries=0}else if(m.event==='phx_error'||m.event==='phx_close')s.close(1000,'retry')}
  s.onclose=()=>{clearInterval(beat);if(ws===s){ws=null;leftRoom()}if(ses&&!document.hidden)wsT=setTimeout(live,Math.min(60000,2000*2**tries++))}}).catch(()=>{})}
const hang=()=>{const s=ws;ws=null;leftRoom();clearInterval(beat);clearTimeout(wsT);s?.close(1000,'away')}
setInterval(()=>{if(ses&&!document.hidden)pull()},60000)
document.addEventListener('visibilitychange',()=>{if(!ses)return;if(document.hidden){hold(false);flush();hang()}else{pull();flush();live();paint()}})
addEventListener('online',()=>{if(ses){flush();pull();hang();live()}});addEventListener('offline',()=>ses&&say('Offline'))

/* ---------- the live room: who's here, and holding hands ---------- */
const ROOM='realtime:duo';let say2=null,here=new Set(),holding=false,theirHold=0,holdT,ring,near=false,heldFor=0,heldT,riseT
const hidden=()=>!!store.get('hide-dot'),hereNow=()=>here.size>0,theyHold=()=>Date.now()-theirHold<2600
function track(){say2?.('presence',hidden()?{type:'presence',event:'untrack'}:{type:'presence',event:'track',payload:{here:true}})}
function inRoom(m,tx,retry){const p=m.payload||{},mineK=ses?.id,refs=x=>Object.entries(x||{}).filter(([k])=>k!==mineK).flatMap(([,v])=>(v.metas||[]).map(q=>q.phx_ref))
 if(m.event==='phx_reply'&&p.status==='ok'&&!say2){say2=(e,b)=>tx(ROOM,e,b);if(!hidden())track()}
 else if(m.event==='phx_error'||m.event==='phx_close'||(m.event==='phx_reply'&&p.status==='error'&&!say2)){leftRoom();retry()}
 else if(m.event==='presence_state'){here=new Set(refs(p));hands()}
 else if(m.event==='presence_diff'){for(const x of refs(p.leaves))here.delete(x);for(const x of refs(p.joins))here.add(x);hands()}
 else if(m.event==='broadcast'&&p.event==='hold'&&p.payload?.by===you?.user_id&&you){theirHold=p.payload.on?Date.now():0;clearTimeout(holdT);if(p.payload.on){holdT=setTimeout(hands,2700);if(holding&&!near)sendHold(true)}hands()}}
function leftRoom(){say2=null;here.clear();theirHold=0;hands()}
const sendHold=on=>say2?.('broadcast',{type:'broadcast',event:'hold',payload:{by:me?.user_id,on}})
const rpc=f=>rest('/rest/v1/rpc/'+f,{method:'POST',body:'{}'})
function hold(on){if(on===holding||(on&&(!me||!you||visiting())))return;holding=on;clearInterval(ring);sendHold(on)
 if(on){const r=D.reaches[you.user_id];if(r&&!r.seen){r.seen=true;epoch++;rpc('reach_seen').catch(()=>{})}ring=setInterval(()=>sendHold(true),1000);hold.left=setTimeout(()=>{if(holding&&!near)rpc('reach').then(()=>{hold.out=true;hands()}).catch(()=>{})},1500)}
 else{clearTimeout(hold.left);if(hold.out)setTimeout(()=>{hold.out=false;hands()},6000)}hands()}
const when=t=>{const d=new Date(t),n=new Date(),hm=d.toLocaleTimeString('en-GB',{hour:'2-digit',minute:'2-digit'});return d.toDateString()===n.toDateString()?'today at '+hm:d.toLocaleDateString('en-GB',{day:'numeric',month:'long'})+' at '+hm}
function hands(){const on=!!me&&!!you,they=on&&theyHold(),both=on&&holding&&they
 if(both!==near){near=both;both?together():apart()}
 $('dot').hidden=!on||!hereNow()||visiting();$('swap').setAttribute('aria-label',on?$('swap').textContent+(hereNow()?', here now':''):'')
 if(!on||!who)return;const n=you.name,r=D.reaches[you.user_id]
 $('hand').classList.toggle('on',holding);$('hand2').classList.toggle('on',they);$('hands').classList.toggle('calling',they&&!holding);$('hand').setAttribute('aria-label',`Press and hold to hold hands with ${n}`);$('hn').textContent=hereNow()?n+'’s here':''
 $('hand').style.setProperty('--h',SIDE[me.side].splat);$('hand2').style.setProperty('--h',SIDE[you.side].splat)
 const t=both?'You’re holding hands':they?`${n}’s holding out a hand. Press and hold yours!`:holding?(hold.out?`${n} will see that you held out your hand.`:'Holding out your hand…'):r&&!r.seen?`${n} held out a hand ${when(r.at)}. Press and hold to reach back.`:hold.out?`${n} will see that you held out your hand.`:hereNow()?`${n}’s here. Press and hold your hand.`:`Press and hold. If ${n} isn’t here, your hand will be waiting for them.`
 if($('hs').textContent!==t)$('hs').textContent=t
 const q=$('hands').getBoundingClientRect(),seen=tab==='day'&&!visiting()&&q.bottom>60&&q.top<innerHeight-120;$('reach').hidden=!they||holding||seen;$('reach').textContent=`${n}’s holding out a hand. Tap to go to it.`
 if(both&&!heldFor)heldFor=Date.now()}
function together(){$('held').hidden=false;$('held').className='';$('held').style.setProperty('--a',SIDE[me.side].splat);$('held').style.setProperty('--b',SIDE[you.side].splat);$('heldt').textContent=`You and ${you.name}`;heldFor=Date.now();clearTimeout(apart.t)
 heldT=setTimeout(()=>{if(near)rpc('held_hands').catch(()=>{})},1000);clearInterval(riseT);if(calm())return;const one=()=>{if($('rise').childElementCount>44)return;const e=document.createElement('div'),z=22+Math.random()*46;e.innerHTML=`<svg viewBox="0 0 100 100" width="${z}" height="${z}"><path d="${HP}" fill="${SIDE[Math.random()<.5?'pink':'blue'].splat}"/></svg>`;e.style.left=Math.random()*100+'%';$('rise').append(e)
  e.animate([{transform:'translateY(0) scale(.5)',opacity:0},{opacity:1,offset:.12},{transform:`translate(${(Math.random()-.5)*120}px,${-innerHeight-110}px) rotate(${(Math.random()-.5)*60}deg)`,opacity:.9}],{duration:2600+Math.random()*2200,easing:'ease-out',fill:'both'}).finished.then(()=>e.remove(),()=>e.remove())}
 for(let i=0;i<10;i++)setTimeout(()=>near&&one(),i*40);riseT=setInterval(one,130)}
function apart(){clearInterval(riseT);clearTimeout(heldT);heldFor=0;$('held').className='bye';clearTimeout(apart.t);apart.t=setTimeout(()=>{$('held').hidden=true;$('rise').replaceChildren()},1300)}

/* ---------- who is who ---------- */
function people(){const was=who?.user_id;me=D.members.find(x=>x.user_id===ses?.id)||null;you=D.members.find(x=>x.user_id!==ses?.id)||null;who=was&&you?.user_id===was?you:me}
const mine=()=>me?.side||'pink',pet=()=>SIDE[mine()==='pink'?'blue':'pink'].pet,Pet=()=>'my '+pet()

/* ---------- drawing ---------- */
const hd=m=>`linear-gradient(90deg,${S().g[+S().gi[m]]})`,special=(m,d)=>D.special[iso(m,d)]
const count=(m,i)=>Object.entries(D.days[who.user_id]||{}).filter(([k,x])=>+k.slice(5,7)===m+1&&x.c?.[i]).length
const moods=m=>Object.entries(D.days[who.user_id]||{}).filter(([k,x])=>(m==null||+k.slice(5,7)===m+1)&&x.mood).map(([,x])=>x.mood)
const avg=a=>a.length?(a.reduce((x,y)=>x+y,0)/a.length).toFixed(1).replace('.0',''):''
const fill=(e,v)=>{if(document.activeElement!==e&&e.value!==(v||''))e.value=v||''}
const long=(m,d)=>new Date(Y,m,d).toLocaleDateString('en-GB',{weekday:'long',day:'numeric',month:'long'})
function head(){const {m,d}=cur,one=tab==='day'||tab==='month',L=S().l.split(' '),R=S().r.split(' '),t=today(),sp=special(m,d),s='#i-'+who.side+'-',v=visiting()
 document.body.dataset.side=who.side;document.body.classList.toggle('visit',v);document.querySelector('meta[name=theme-color]').content=S().theme
 $('whose').textContent=who.name+'’s 2027';$('look').hidden=!v;$('look').textContent=`You’re looking at ${who.name}’s calendar`
 $('head').style.background=hd(one?m:1);$('icl').setAttribute('href',s+(one?L[m]:S().home));$('icr').setAttribute('href',s+(one?R[m]:tab==='year'?'star':'love'))
 hands();if(v&&hereNow())$('look').textContent+=', and they’re here now'
 $('title').innerHTML=tab==='day'?(sp?use('love'):d)+' '+MON[m]:tab==='month'?MON[m]:tab==='year'?'The year':'Totals';$('title').setAttribute('aria-label',tab==='day'?d+' '+MON[m]:$('title').textContent)
 $('sub').textContent=tab==='day'?(sp?long(m,d):new Date(Y,m,d).toLocaleDateString('en-GB',{weekday:'long'}))+(t&&t.m===m&&t.d===d?', today':''):tab==='month'?'Tap a day to open it':tab==='year'?'Darker means a better mood':'Counted from '+(v?who.name+'’s':'your')+' days'
 $('spec').innerHTML=tab==='day'&&sp?esc(sp.title)+use(sp.icon==='cake'?'cake':'love'):''
 $('step').hidden=!one;$('now').textContent=tab==='day'?'Go to today':'This month';$('now').disabled=!t||(t.m===m&&(tab==='month'||t.d===d))
 $('prev').disabled=m===0&&(tab==='month'||d===1);$('next').disabled=m===11&&(tab==='month'||d===31)
 document.querySelectorAll('nav [data-t]').forEach(b=>b.dataset.t===tab?b.setAttribute('aria-current','page'):b.removeAttribute('aria-current'))
 $('swap').querySelector('span').textContent=v?'Mine':'My '+pet()
 const fresh=(t,ok)=>Object.values(D[t][you?.user_id]||{}).filter(x=>ok(x)&&!x.seen&&!(tab==='day'&&x.date===iso(m,d))).map(x=>({date:x.date,song:t==='songs'}))
 const gl=you&&!v?newCheers().find(x=>!(tab==='year'&&x.g.month===0)&&!(tab==='month'&&x.g.month===m+1)):null,n=you&&!v?[...fresh('love_notes',x=>x.body),...fresh('songs',x=>x.track_id)].sort((a,b)=>a.date<b.date?-1:1)[0]:null
 $('new').hidden=!n&&!gl;$('new').dataset.month='';if(!n&&gl){$('new').dataset.month=gl.g.month;$('new').textContent=`${cap(Pet())} cheered for your ${gl.g.month?MON[gl.g.month-1]:'2027'} goal. Tap to see.`}if(n){$('new').dataset.date=n.date;$('new').textContent=`New ${n.song?'song':'note'} from ${Pet()} on ${long(+n.date.slice(5,7)-1,+n.date.slice(8))}. Tap to open it.`}}
function pDay(){const k=iso(cur.m,cur.d),x=day(cur.m,cur.d),n=names(),v=visiting(),col=S().col
 for(const b of $('moods').children){b.setAttribute('aria-pressed',x.mood===+b.textContent);b.disabled=v}
 $('didh').textContent=v?'What '+who.name+' did':'What I did';$('ren').hidden=v;if(v)$('names').hidden=true
 ;[...$('acts').children].forEach((b,i)=>{b.style.setProperty('--c',col[i]);b.disabled=v;b.setAttribute('aria-pressed',!!x.c?.[i]);b.children[1].textContent=n[i];b.children[2].textContent=count(cur.m,i)+' this month'})
 if(!v)col.forEach((c,i)=>{const e=$('n'+i);e.parentNode.style.setProperty('--c',c);e.placeholder='What '+S().def[i].toLowerCase()+' stands for';e.setAttribute('aria-label','Name for '+S().def[i].toLowerCase());fill(e,D.settings[me.user_id]?.names?.[i])})
 const f=!v&&you?row('love_notes',you.user_id,k):{};$('from').hidden=!f.body
 if(f.body){$('fromh').innerHTML=esc('Note from '+Pet())+use('mail');$('fromt').textContent=f.body;$('heart').setAttribute('aria-pressed',!!f.heart);$('heart').innerHTML=use('love')+(f.heart?'You loved this':'Love this');if(!f.seen&&!document.hidden)react(k)}
 const o=v?{}:row('love_notes',me.user_id,k),dr=drafts[k];$('loveh').textContent='Note for '+Pet();fill($('love'),dr??o.body)
 const same=(dr??o.body??'').trim()===(o.body||'');$('send').disabled=same;$('send').textContent=o.body?((dr??o.body).trim()?'Update':'Take it back'):'Send'
 $('lovest').textContent=!same&&dr!=null?'Not sent yet':o.body?(Q['love_notes|'+k]?'Sending…':o.heart?'Sent, and '+(you?.name||'they')+' loved it':o.seen?'Sent and read':'Sent'):''
 pSong(k,v)
 $('myh').textContent=v?who.name+'’s day':'My day';$('myw').textContent=v?'':cap(Pet())+' can see this';fill($('my'),x.my_day);$('myt').textContent=x.my_day||'Nothing written yet.'
 const p=row('private_notes',who.user_id,k),open=!!p.shared&&(!v||!!p.body);$('priv').hidden=v&&!open;$('priv').classList.toggle('open',open)
 $('shackle').setAttribute('d',open?'M8 10V7a4 4 0 0 1 7.500-2':'M8 10V7a4 4 0 0 1 8 0v3');$('ph').textContent=v?'Shared with you':'Private notes';$('pt2').textContent=open?p.body||'':''
 fill($('pn'),p.body);$('pn').placeholder='Just for you';$('share').textContent=open?'Lock it again':'Share';$('share').disabled=!open&&!p.body?.trim()
 $('ps').textContent=open?`Unlocked. ${cap(Pet())} can read this note, including any changes.`:`Locked. ${cap(Pet())} can’t see this.`}
const cap=s=>s[0].toUpperCase()+s.slice(1),F={look:'f-look',notes:'f-notes',high:'f-high',word:'f-word'}
function pMonth(){const m=cur.m,t=today(),col=S().col,nm=names();let h=WD.map(w=>`<div class="wd">${w}</div>`).join('');const off=first(m),n=Math.ceil((off+len(m))/7)*7
 for(let i=0;i<n;i++){const d=i-off+1;if(d<1||d>len(m)){h+='<div class="d e"></div>';continue}
  const x=day(m,d),sp=special(m,d),on=col.map((_,j)=>x.c?.[j]?nm[j]:'').filter(Boolean)
  h+=`<button class="d${sp?' love':''}${x.mood?' is':''}${t&&t.m===m&&t.d===d?' today':''}" data-d="${d}" aria-label="${esc(d+' '+MON[m]+(sp?', '+sp.title:'')+(x.mood?', mood '+x.mood:'')+(on.length?', '+on.join(', '):''))}"><span class="t">${sp?use('love'):d}<span class="m">${+x.mood||''}</span></span>${songOn(me.user_id,iso(m,d))||songOn(theirs(),iso(m,d))?`<span class="mn">${NOTE}</span>`:''}<span class="dots">${col.map((c,j)=>`<i style="--c:${c}"${x.c?.[j]?' class="on"':''}></i>`).join('')}</span></button>`}
 $('cal').innerHTML=h;for(const k in F){fill($(F[k]),mon(m)[k]);$(F[k]).disabled=visiting()}$('mw').textContent=cap(Pet())+' can see this page, except locked goals.';redraw();monthSongs()}
function pYear(){const t=today(),R=S().r.split(' ');$('yr').innerHTML=MON.map((n,m)=>`<button data-m="${m}" aria-label="Open ${n}"><h3 style="background:${hd(m)}">${n}${use(R[m])}</h3><div class="grid">${'<span class="x"></span>'.repeat(first(m))}${Array.from({length:len(m)},(_,i)=>{const v=+day(m,i+1).mood;return special(m,i+1)?`<span class="x">${use('love')}</span>`:`<span${t&&t.m===m&&t.d===i+1?' class="now"':''}${v?` style="background:${S().shade(v)}"`:''}></span>`}).join('')}</div></button>`).join('')
 $('key').innerHTML='Mood 1'+[1,3,5,7,10].map(v=>`<i style="background:${S().shade(v)}"></i>`).join('')+'10';redraw();repeats()}
const HP='M50 84C18 62 8 46 14 30C20 14 41 14 50 32C59 14 80 14 86 30C92 46 82 62 50 84Z'
function pTot(){const n=names(),all=[...Array(12).keys()],col=S().col,R=S().r.split(' '),v=visiting()
 $('sum').innerHTML=col.map((c,i)=>`<div><i style="--c:${c}"></i><b>${all.reduce((s,m)=>s+count(m,i),0)}</b>${esc(n[i])}</div>`).join('')+`<div><i class="h"><svg viewBox="8 12 84 76"><path d="${HP}" fill="#e0313f"/></svg></i><b>${avg(moods())||'–'}</b>Mood</div>`
 $('tot').innerHTML=all.map(m=>`<button data-m="${m}" aria-label="Open ${MON[m]}"><h3 style="background:${hd(m)}">${MON[m]}${use(R[m])}</h3><div class="b"><div>${col.map((c,i)=>`<div class="r" style="--c:${c}"><i></i><b>${count(m,i)}</b></div>`).join('')}</div><div><div class="hb"><svg viewBox="6 10 88 80"><path d="${HP}" fill="#fff" stroke="#e0313f" stroke-width="4" stroke-linejoin="round"/><text x="50" y="57" text-anchor="middle" font-size="25" font-weight="700" fill="currentColor">${avg(moods(m))}</text></svg>Average mood</div>${goalLine(m)}<div class="s">Highlight<b>${esc(mon(m).high)}</b></div><div class="s">Month in a word<b>${esc(mon(m).word)}</b></div></div></div></button>`).join('')
 const hn=D.hands?.n||0;$('htot').hidden=!hn;$('htot').textContent=hn===1?'You’ve held hands once this year.':`You’ve held hands ${hn} times this year.`;$('keep').hidden=v;if(v)return;$('keeph').textContent='Notes from '+Pet();const l=Object.values(D.love_notes[you?.user_id]||{}).filter(x=>x.body).sort((a,b)=>a.date<b.date?1:-1)
 $('keepl').innerHTML=l.length?l.map(x=>`<button data-date="${esc(x.date)}"><b>${esc(long(+x.date.slice(5,7)-1,+x.date.slice(8)))}</b><span class="txt">${esc(x.body)}</span></button>`).join(''):'<p>They’ll collect here as they arrive.</p>'}
function paint(){if(!me||!who){$('app').hidden=true;return}$('app').hidden=false;$('gate').hidden=true;head();for(const v of['day','month','year','totals'])$('v-'+v).hidden=v!==tab;({day:pDay,month:pMonth,year:pYear,totals:pTot})[tab]()}
const go=(t,m,d)=>{document.activeElement?.blur?.();const was=now();if(t!==tab)scrollTo(0,0);tab=t;cur={m:m??cur.m,d:d??cur.d};cur.d=Math.min(cur.d,len(cur.m));if(now()!==was)resetSong();$('names').hidden=true;$('ren').textContent='Name the colours';$('ren').setAttribute('aria-expanded','false');paint()}
const goDate=s=>go('day',+s.slice(5,7)-1,+s.slice(8))
const step=s=>{if(tab==='month')return go('month',cur.m+s);const x=new Date(Y,cur.m,cur.d+s);if(x.getFullYear()===Y)go('day',x.getMonth(),x.getDate())}

/* ---------- song of the day ---------- */
const ID=/^[A-Za-z0-9]{22}$/,NOTE='<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M9 18V6l11-2.500V15.500" fill="none" stroke="currentColor" stroke-width="2.600" stroke-linejoin="round" stroke-linecap="round"/><ellipse cx="6.300" cy="18.300" rx="3.200" ry="2.700" fill="currentColor"/><ellipse cx="17.300" cy="15.800" rx="3.200" ry="2.700" fill="currentColor"/></svg>'
const okCover=u=>typeof u==='string'&&/^https:\/\/[a-z0-9.-]+\.(scdn\.co|spotifycdn\.com)\/\S{1,240}$/.test(u)?u:null
const art=s=>okCover(s.cover)?`<img src="${esc(s.cover)}" alt="" loading="lazy">`:`<span class="noart">${NOTE}</span>`,sname=s=>s.title||'A song on Spotify'
const theirs=()=>you?.user_id,songOn=(o,k)=>{const x=o&&row('songs',o,k);return x?.track_id&&ID.test(x.track_id)?x:null}
function player(id){const f=document.createElement('iframe');f.src='https://open.spotify.com/embed/track/'+id;f.title='Spotify player';f.allow='autoplay; clipboard-write; encrypted-media; fullscreen; picture-in-picture';f.className='player';return f}
// only redrawn when the song itself changes, so music isn't cut off by a refresh
function card(el,s){const k=s?[s.date,s.track_id,s.title,s.cover,s.msg].join('|'):'';if(el.dataset.k===k)return;el.dataset.k=k;if(!s){el.replaceChildren();return}
 el.innerHTML=`<button class="tune" aria-label="Play ${esc(sname(s))}"><span class="art">${art(s)}<i><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M8 5l12 7-12 7z" fill="#fff"/></svg></i></span><span><b>${esc(sname(s))}</b>${s.msg?`<span class="txt">${esc(s.msg)}</span>`:''}</span></button><a class="link" href="https://open.spotify.com/track/${esc(s.track_id)}" target="_blank" rel="noopener">Open in Spotify</a>`
 el.firstChild.onclick=()=>{const p=document.createElement('div');if(s.msg){const t=document.createElement('p');t.className='txt';t.textContent=s.msg;p.append(t)}p.prepend(player(s.track_id));el.firstChild.replaceWith(p)}}
let pick=null,editing=false,look=0
function resetSong(){pick=null;editing=false;look++;$('sl').value=$('sm').value=$('st').value='';$('se').textContent=''}
function parseLink(t){t=t.trim();let m=t.match(/spotify:track:([A-Za-z0-9]{22})/)||t.match(/open\.spotify\.com\/(?:intl-[a-z-]+\/)?(?:embed\/)?track\/([A-Za-z0-9]{22})(?![A-Za-z0-9])/);if(m)return{id:m[1]}
 m=t.match(/https:\/\/(?:spotify\.link|spotify\.app\.link|open\.spotify\.com)\/\S+/);if(m)return/\/(album|playlist|artist|episode|show)\//.test(m[0])?{wrong:1}:{url:m[0]};return null}
async function lookup(){const t=$('sl').value,n=++look;pick=null;if(!t.trim()){$('se').textContent='';return pSong(now(),false)}
 const l=parseLink(t);if(!l){$('se').textContent='That doesn’t look like a Spotify song link.';return pSong(now(),false)}if(l.wrong){$('se').textContent='That link isn’t a single song. Share the song itself from Spotify.';return pSong(now(),false)}
 $('se').textContent='Finding the song…';let j=null;const c=new AbortController(),w=setTimeout(()=>c.abort(),10000)
 try{const r=await fetch('https://open.spotify.com/oembed?url='+encodeURIComponent(l.id?'https://open.spotify.com/track/'+l.id:l.url),{signal:c.signal,credentials:'omit'});if(r.ok)j=await r.json()}catch(e){}clearTimeout(w)
 if(n!==look||!me)return;const id=l.id||String(j?.html||'').match(/embed\/track\/([A-Za-z0-9]{22})/)?.[1]
 if(!id){$('se').textContent='That link couldn’t be opened. Open the song in Spotify, then tap Share and Copy link.';return pSong(now(),false)}
 pick={track_id:id,title:typeof j?.title==='string'?j.title.slice(0,200):'',cover:okCover(j?.thumbnail_url)};$('st').value=pick.title;$('se').textContent=pick.title?'':'The name didn’t load, so type it in and it’s ready to send.';pSong(now(),false)}
function pSong(k,v){const s=songOn(theirs(),k),o=songOn(me.user_id,k),same=s&&o&&s.track_id===o.track_id
 $('ts').hidden=!s;card($('tsc'),s)
 if(s){$('tsh').innerHTML=`<span>${esc(same?'You both picked this song!':v?you.name+'’s song of the day':'Song from '+Pet())}</span><span class="mn">${NOTE}</span>`;$('sheart').setAttribute('aria-pressed',!!s.heart);$('sheart').innerHTML=use('love')+(s.heart?'You loved this':'Love this');if(!s.seen&&!document.hidden)react(k,undefined,'songs')}
 if(same&&!v&&!document.hidden){const seen=store.get('match-'+me.user_id)||[],g=k+o.track_id;if(!seen.includes(g)){store.set('match-'+me.user_id,[...seen,g]);setTimeout(()=>bothSplash(),350)}}
 if(v)return;const form=!o||editing;$('sw').textContent=cap(Pet())+' can see this';$('sf').hidden=!form;card($('sc'),form?null:o)
 $('sp').innerHTML=form&&pick?`<div class="tune"><span class="art">${art(pick)}</span><span><b>${esc($('st').value||'Your song')}</b></span></div>`:'';$('sx').hidden=!pick;$('l-st').hidden=!!pick?.title
 $('ssend').hidden=!form;$('ssend').disabled=!pick;$('sedit').hidden=$('sdel').hidden=form;$('scan').hidden=!(form&&o)
 $('ss').textContent=form||!o?'':Q['songs|'+k]?'Sending…':o.heart?'Sent, and '+(you?.name||'they')+' loved it':o.seen?'Sent and seen':'Sent'}
$('sl').oninput=()=>{clearTimeout(lookup.t);lookup.t=setTimeout(lookup,350)}
$('st').oninput=()=>pick&&pSong(now(),false)
$('ssend').onclick=()=>{if(!can()||!pick)return;const k=now();put('songs',k,{track_id:pick.track_id,title:$('st').value.trim()||null,cover:pick.cover,msg:$('sm').value.trim()||null});Object.assign(D.songs[me.user_id][k],{seen:false,heart:false});resetSong();clearTimeout(flushT);flush().then(()=>me&&paint());paint()}
$('sedit').onclick=()=>{resetSong();editing=true;pSong(now(),false);$('sl').focus()};$('scan').onclick=()=>{resetSong();pSong(now(),false)}
$('sdel').onclick=async()=>{const k=now();if(await ask('Remove this song?','It’ll disappear from this day for both of you.',[['Keep it','no'],['Remove it','yes',1]])!=='yes'||!can())return;put('songs',k,{track_id:null,title:null,cover:null,msg:null});resetSong();clearTimeout(flushT);flush();paint()}
$('sheart').onclick=()=>{const k=now(),s=songOn(theirs(),k);if(s){react(k,!s.heart,'songs');pSong(k,visiting())}}
const allSongs=()=>[me,you].filter(Boolean).flatMap(p=>Object.values(D.songs[p.user_id]||{}).filter(x=>ID.test(x.track_id||'')).map(x=>({...x,by:p})))
let more=-1
function monthSongs(){const m=cur.m,l=allSongs().filter(x=>+x.date.slice(5,7)===m+1).sort((a,b)=>a.date<b.date?1:-1),N=6,all=more===m
 $('msl').innerHTML=l.length?(all?l:l.slice(0,N)).map(s=>`<button class="tune ${s.by.side}" data-date="${esc(s.date)}" data-by="${esc(s.by.user_id)}"><span class="art">${art(s)}</span><span><b>${esc(sname(s))}</b><small>${+s.date.slice(8)} ${MON[m].slice(0,3)}, picked by ${esc(s.by===me?'me':s.by.name)}</small></span></button>`).join(''):'<p>Songs you both pick this month will show up here.</p>'
 $('msa').hidden=l.length<=N;$('msa').textContent=all?'Show fewer':`Show all ${l.length}`}
$('msa').onclick=()=>{more=more===cur.m?-1:cur.m;monthSongs()}
$('msl').onclick=e=>{const b=e.target.closest('[data-date]');if(!b)return;who=b.dataset.by===theirs()&&visiting()?you:me;goDate(b.dataset.date)}
function repeats(){const g={};for(const s of allSongs().sort((a,b)=>a.date<b.date?-1:1)){const x=g[s.track_id]??={n:0};Object.assign(x,s,{title:s.title||x.title,cover:s.cover||x.cover,n:x.n+1})}
 const l=Object.values(g).sort((a,b)=>b.n-a.n||(a.date<b.date?1:-1)),hot=l.filter(x=>x.n>=5),show=hot.length?hot:l.slice(0,3)
 $('reph').textContent=hot.length?'On repeat':'Top songs so far';$('repl').innerHTML=(show.length?show.map(s=>`<button class="tune" data-id="${esc(s.track_id)}"><span class="art">${art(s)}</span><span><b>${esc(sname(s))}</b><small>Picked ${s.n===1?'once':s.n===2?'twice':s.n+' times'} between you</small></span></button>`).join(''):'<p>Your most picked songs will show up here.</p>')+(show.length&&!hot.length?'<p class="wide">Songs picked 5 times or more will move into On repeat.</p>':'')}
$('repl').onclick=async e=>{const b=e.target.closest('[data-id]');if(!b||!ID.test(b.dataset.id))return;const a=document.createElement('a');a.className='link';a.href='https://open.spotify.com/track/'+b.dataset.id;a.target='_blank';a.rel='noopener';a.textContent='Open in Spotify';await ask(b.querySelector('b').textContent,[player(b.dataset.id),a],[['Close','',1]]);$('db').replaceChildren()}

/* ---------- goals ---------- */
const CH={love:['❤️','Love'],firework:['🎆','Firework'],cheer:['🎉','Cheer'],clap:['👏','Clap']}
const goals=(kind,m,o)=>Object.values(D.goals).filter(g=>!g.deleted&&g.text&&g.kind===kind&&g.month===m+1&&(kind==='ours'||g.owner===o)).sort((a,b)=>a.pos-b.pos||(a.id<b.id?-1:1))
// counted goals: progress is either the days a linked circle was filled in, or taps on the + button
const num=x=>Number.isFinite(+x)?+x:0,tidy=x=>Math.round(x*100)/100,linked=g=>g.kind==='mine'&&g.circle!=null
const waiting=id=>Object.values(Q).reduce((s,q)=>q.table==='add'&&(q.body.p_goal===id||D.goals[q.body.p_goal]?.parent===id)?s+q.body.p_amount:s,0)
const prog=g=>tidy(num(g.start)+(linked(g)?Object.entries(D.days[g.owner]||{}).filter(([k,x])=>(g.month===0||+k.slice(5,7)===g.month)&&x.c?.[g.circle]).length:Math.max(0,num(g.added)+waiting(g.id))))
const isDone=g=>g.target?prog(g)>=num(g.target):!!g.done,short=n=>n>=10000?tidy(Math.floor(n/100)/10)+'k':String(n)
const count_=l=>l.filter(isDone).length,tally=l=>`${count_(l)} of ${l.length} done`
const goalLine=m=>{const a=goals('mine',m,who.user_id),b=goals('ours',m),t=[a.length&&`${count_(a)} of ${a.length}`,b.length&&`${count_(b)} of ${b.length} together`].filter(Boolean).join(', ');return t?`<div class="s">Goals done<b>${t}</b></div>`:''}
const LIST={mine:['mine',()=>cur.m],ours:['ours',()=>cur.m],yrm:['mine',()=>-1],yro:['ours',()=>-1]}
const colOf=(o,i)=>SIDE[D.members.find(x=>x.user_id===o)?.side||'pink'].col[i],circName=(o,i)=>D.settings[o]?.names?.[i]?.trim()||SIDE[D.members.find(x=>x.user_id===o)?.side||'pink'].def[i]
function addTo(id,n){const g=D.goals[id];if(!g?.target||linked(g)||!n)return false;const was=new Set([g,D.goals[g.parent]].filter(x=>x&&isDone(x)).map(x=>x.id)),t=crypto.randomUUID()
 Q['add|'+t]={table:'add',body:{p_id:t,p_goal:id,p_amount:n}};epoch++;keepLocal();say('Saving…');clearTimeout(flushT);flushT=setTimeout(flush,700)
 const now=[g,D.goals[g.parent]].filter(x=>x&&isDone(x)&&!was.has(x.id));if(now.length)reached(now);return now.length>0}
function applied(b){const g=D.goals[b.p_goal];for(const x of[g,D.goals[g?.parent]])if(x)x.added=Math.max(0,num(x.added)+b.p_amount)}
function reached(l){bothSplash(l.some(g=>g.kind==='ours')?['pink','blue']:[mine(),mine()]);msg('Goal reached: '+l.map(g=>g.text).join(' and '))}
const cheerSeen=()=>store.get('cheers-'+me.user_id)||[]
const newCheers=()=>{const s=cheerSeen();return Object.values(D.goals).filter(g=>g.owner===me.user_id&&g.kind==='mine'&&!g.deleted).flatMap(g=>(g.cheers||[]).filter(c=>CH[c]&&!s.includes(g.id+c)).map(c=>({g,c})))}
function addGoal(kind,text,m,x={}){const id=crypto.randomUUID(),l=goals(kind,m,me.user_id);D.goals[id]={id,owner:me.user_id,kind,month:m+1,text:'',done:false,locked:false,carried:false,deleted:false,cheers:[],pos:0};put('goals',id,{text,pos:(l.at(-1)?.pos||0)+1,...x})}
const TICK='<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 13l5 5 9-11" fill="none" stroke="#fff" stroke-width="4" stroke-linecap="round" stroke-linejoin="round"/></svg>'
function ring_(g,edit){const p=prog(g),t=num(g.target),d=p>=t,c=g.kind==='ours'?'url(#usgrad)':linked(g)?colOf(g.owner,g.circle):'var(--edge)',L=2*Math.PI*21,f=Math.min(1,p/t)
 return`<button class="ring${d?' full':''}" data-a="amount" aria-label="${esc(g.text)}: ${p} of ${tidy(t)}${g.unit?' '+esc(g.unit):''}"${edit&&!linked(g)?'':' disabled'}><svg viewBox="0 0 50 50" aria-hidden="true"><circle cx="25" cy="25" r="21" fill="none" stroke="var(--sq)" stroke-width="6"/>${p>0?`<circle cx="25" cy="25" r="21" fill="none" stroke="${c}" stroke-width="6" stroke-linecap="round" stroke-dasharray="${(f*L).toFixed(1)} ${(L+1).toFixed(1)}" transform="rotate(-90 25 25)"/>`:''}</svg>${d?use('star'):`<b>${short(p)}</b>`}</button>`}
function goalRow(g,v){const edit=g.kind==='ours'||!v,ch=g.kind==='mine'?(g.cheers||[]).filter(c=>CH[c]):[],cnt=!!g.target,d=isDone(g),up=D.goals[g.parent]
 const info=cnt?`<small>${prog(g)} of ${tidy(num(g.target))}${g.unit?' '+esc(g.unit):''}${linked(g)?`, from ${v?'the ':'your '}${esc(circName(g.owner,g.circle))} circle`:up&&!up.deleted&&up.text?`, also counts towards ${esc(up.text)}`:''}</small>`:g.kind==='ours'&&g.done&&g.done_by?`<small>Ticked by ${g.done_by===me.user_id?'me':esc(you?.name||'')}</small>`:''
 return`<li data-id="${esc(g.id)}" class="${d?'done':''}${cnt?' cnt':''}">${cnt?ring_(g,edit):`<button class="tick" role="checkbox" aria-checked="${!!g.done}" aria-label="${esc(g.text)}"${edit?'':' disabled'}>${TICK}</button>`}<div><${edit?'button class="gt"':'span class="gt"'}><span>${esc(g.text)}</span>${g.locked?'<svg class="lk" viewBox="0 0 24 24" role="img" aria-label="Private"><rect x="4" y="10" width="16" height="11" rx="3"/><path d="M8 10V7a4 4 0 0 1 8 0v3"/></svg>':''}</${edit?'button':'span'}>${info}${g.kind==='mine'&&v?`<span class="ch">${Object.entries(CH).map(([k,[e,n]])=>`<button data-c="${k}" aria-pressed="${ch.includes(k)}" aria-label="${n}" title="${n}">${e}</button>`).join('')}</span>`:ch.length?`<small class="got">${ch.map(c=>CH[c][0]).join(' ')} from ${esc(Pet())}</small>`:''}</div>${cnt&&edit&&!linked(g)?`<span class="pm"><button data-a="minus" aria-label="Take one away"${prog(g)>num(g.start)?'':' disabled'}>−</button><button data-a="plus" aria-label="Add one">+</button></span>`:''}</li>`}
const HINT={mine:'What would you like to do this month?',ours:'Things to do together this month. You can both add and tick these.',yrm:'What would you like 2027 to be about?',yro:'Big things to do together this year.'}
function drawGoals(k){const [kind,mf]=LIST[k],v=visiting(),m=mf(),t=today(),l=goals(kind,m,who.user_id),edit=kind==='ours'||!v
 $('gh-'+k).textContent=k==='yro'?'Our year':k==='yrm'?(v?who.name+'’s year':'My year'):k==='ours'?'Our goals':v?who.name+'’s goals':'My goals';$('gc-'+k).textContent=l.length?tally(l):'';$('gb-'+k).style.width=(l.length?count_(l)/l.length*100:0)+'%';$('gb-'+k).parentNode.hidden=!l.length
 const s=l.map(g=>goalRow(g,v)).join('')||`<li class="none">${edit?HINT[k]:'No goals here yet.'}</li>`,el=$('gl-'+k);if(el.dataset.s!==s){el.dataset.s=s;el.innerHTML=s}
 $('gf-'+k).hidden=!edit;const old=edit&&m>0&&t&&t.m===m?unfinished(kind,m):[];$('gv-'+k).hidden=!old.length;$('gv-'+k).textContent=`${old.length} unfinished from ${MON[m-1]||''}. Bring over?`
 if(k==='mine'||k==='yrm')if(!v&&!document.hidden)cheersIn(k,m)}
const unfinished=(kind,m)=>goals(kind,m-1,me.user_id).filter(g=>!isDone(g)&&!g.carried)
function cheersIn(k,m){const n=newCheers().filter(x=>x.g.month===m+1);if(!n.length)return;store.set('cheers-'+me.user_id,[...cheerSeen(),...n.map(x=>x.g.id+x.c)]);const at=x=>$('gl-'+k).querySelector(`[data-id="${CSS.escape(x.g.id)}"]`)
 setTimeout(()=>{at(n[0])?.scrollIntoView({block:'center',behavior:calm()?'auto':'smooth'});setTimeout(()=>n.slice(0,4).forEach((x,i)=>setTimeout(()=>{const q=(at(x)||$('g-'+k)).getBoundingClientRect();shower(x.c,q.left+q.width/2,q.top+q.height/2)},i*450)),450)},300)}
const redraw=()=>{if(!me)return;if(tab==='month'){drawGoals('mine');drawGoals('ours')}else if(tab==='year'){drawGoals('yrm');drawGoals('yro')}}
const calm=()=>matchMedia('(prefers-reduced-motion:reduce)').matches||!Element.prototype.animate
// reactions: fireworks burst outwards, everything else floats up
function shower(c,x,y){if(calm())return;const fw=c==='firework',n=fw?26:14,box=document.createElement('div');box.className='fx';$('paint').before(box)
 for(let i=0;i<n;i++){const e=document.createElement('span');let to;if(fw){e.className='spark';e.style.background=['#ee7fb3','#4f93e0','#fbca4a','#8ed0a8'][i%4];const a=Math.PI*2*i/n,q=70+Math.random()*70;to=`translate(${Math.cos(a)*q}px,${Math.sin(a)*q}px) scale(.3)`}else{e.textContent=CH[c][0];to=`translate(${(Math.random()-.5)*200}px,${-90-Math.random()*190}px) rotate(${(Math.random()-.5)*70}deg) scale(${.8+Math.random()*.8})`}
  e.style.left=x+'px';e.style.top=y+'px';box.append(e);e.animate([{transform:'translate(0,0) scale(.3)',opacity:1},{transform:to,opacity:1,offset:.65},{transform:to,opacity:0}],{duration:fw?850:1200+Math.random()*400,delay:fw?0:Math.random()*200,easing:'cubic-bezier(.15,.7,.3,1)',fill:'both'})}
 if(fw){const e=document.createElement('span');e.textContent='🎆';e.style.left=x+'px';e.style.top=y+'px';box.append(e);e.animate([{transform:'scale(.2)',opacity:1},{transform:'scale(2.4)',opacity:0}],{duration:800,fill:'both'})}
 setTimeout(()=>box.remove(),1900)}
// a small splat of paint when a goal is ticked
function splat(x,y,side){if(calm())return;const box=document.createElement('div');box.className='fx';box.innerHTML=drop(`<path d="${blob()}" fill="${SIDE[side].splat}"/>`,x,y);$('paint').before(box);const s=box.firstChild;s.animate([{transform:'scale(0)',opacity:.95},{transform:'scale(.42) rotate(20deg)',opacity:.95,offset:.5},{transform:'scale(.42) rotate(20deg)',opacity:0}],{duration:620,easing:'ease-out',fill:'both'}).finished.then(()=>box.remove(),()=>box.remove())}
const mk=(t,c,x)=>{const e=document.createElement(t);if(c)e.className=c;if(x!=null)e.textContent=x;return e}
const tickBox=(t,on)=>{const l=mk('label','chk'),i=mk('input');i.type='checkbox';i.checked=!!on;l.append(i,' '+t);l.box=i;return l}
let uid=0
// the "count it" options, shared by adding and editing
function countFields(kind,month,g={}){const el=mk('div','cf'),on=tickBox('Count it',g.target),more=mk('div','more'),row=mk('div','two-f'),field=(t,i)=>{const l=mk('label','',t);l.append(i);return l}
 const n=mk('input');n.type='number';n.inputMode='decimal';n.min='0.01';n.step='any';n.max='1000000';n.placeholder='12';n.value=g.target?tidy(num(g.target)):'';n.className='f-n'
 const u=mk('input');u.maxLength=20;u.placeholder='times, km, pages';u.value=g.unit||'';u.autocomplete='off';u.className='f-u';row.append(field('How many?',n),field('Of what? (optional)',u));more.append(row)
 let circ=linked({kind,...g})?g.circle:null,sel=null,pl=null
 const pick_=()=>{chips?.querySelectorAll('button').forEach(b=>b.setAttribute('aria-pressed',b.dataset.i===String(circ??'')));if(pl)pl.hidden=circ!=null}
 let chips=null;if(kind==='mine'){const w=mk('div');w.append(mk('b','','Link to a circle?'));chips=mk('div','chips');for(const i of['',0,1,2,3,4]){const b=mk('button','',i===''?'No':circName(me.user_id,i));b.type='button';b.dataset.i=i;if(i!==''){const d=mk('i');d.style.background=colOf(me.user_id,i);b.prepend(d)}b.onclick=()=>{circ=i===''?null:i;pick_()};chips.append(b)}w.append(chips,mk('small','','Each day you fill in that circle adds one.'));more.append(w)}
 const ups=month>0?goals(kind,-1,me.user_id).filter(x=>x.target&&!linked(x)&&x.id!==g.id):[];if(ups.length){sel=mk('select');sel.className='f-p';sel.append(new Option('No yearly goal',''));for(const x of ups)sel.append(new Option(x.text,x.id));sel.value=ups.some(x=>x.id===g.parent)?g.parent:'';pl=field('Also count towards',sel);more.append(pl)}
 const show=()=>{more.hidden=!on.box.checked};on.box.onchange=()=>{show();if(on.box.checked)n.focus()};show();pick_();el.append(on,more)
 el.bad=()=>on.box.checked&&!(num(n.value)>0&&num(n.value)<=1e6);el.flag=()=>{n.focus();n.setAttribute('aria-invalid','true')};n.oninput=()=>n.removeAttribute('aria-invalid')
 el.read=()=>on.box.checked?{target:tidy(num(n.value)),unit:u.value.trim()||null,circle:circ,parent:circ==null&&sel?.value||null}:{target:null,unit:null,circle:null,parent:null};return el}
const askAmount=async g=>{const i=mk('input','f-a');i.type='number';i.inputMode='decimal';i.step='any';i.min='0';i.setAttribute('aria-label','Amount');const u=mk('p','',`${prog(g)} of ${tidy(num(g.target))}${g.unit?' '+g.unit:''} so far. How much would you like to add?`);i.onkeydown=e=>{if(e.key==='Enter'){e.preventDefault();$('dr').querySelector('.main').click()}}
 const r=await ask(g.text,[u,i],[['Cancel',''],['Take away','sub'],['Add','add',1]]),n=tidy(Math.abs(num(i.value)));if(!r||!me||!n||n>1e6)return;addTo(g.id,r==='sub'?-Math.min(n,prog(g)-num(g.start)):n);redraw()}
for(const k in LIST){const [kind,mf]=LIST[k];let opts=null
 const fresh_=()=>{if(!opts||!me)return;opts=null;$('go-'+k).replaceChildren()},open_=()=>{if(opts||!me)return;opts=countFields(kind,mf()+1);opts.m=mf();$('go-'+k).replaceChildren(opts)}
 $('gi-'+k).onfocus=()=>{if(opts&&(opts.m!==mf()||!opts.querySelector('input').checked))fresh_();open_()}
 $('gf-'+k).onsubmit=e=>{e.preventDefault();const t=$('gi-'+k).value.trim();if(!me||(kind==='mine'&&visiting()))return;if(!t)return $('gi-'+k).focus();if(opts?.bad())return opts.flag();const x=opts?.read();addGoal(kind,t,mf(),x?.target?x:{});$('gi-'+k).value='';fresh_();if(document.activeElement===$('gi-'+k))open_();redraw()}
 $('gv-'+k).onclick=()=>moveOver(kind,mf())
 let holdP,held_=false;const stop=()=>clearTimeout(holdP)
 $('gl-'+k).addEventListener('pointerdown',e=>{held_=false;const b=e.target.closest('[data-a=plus]');if(!b||e.button)return;const id=b.closest('[data-id]').dataset.id;holdP=setTimeout(()=>{held_=true;if(D.goals[id])askAmount(D.goals[id])},550)})
 for(const e of['pointerup','pointercancel','pointerleave'])$('gl-'+k).addEventListener(e,stop)
 $('gl-'+k).addEventListener('contextmenu',e=>e.target.closest('.pm')&&e.preventDefault())
 $('gl-'+k).onclick=async e=>{const li=e.target.closest('[data-id]'),b=e.target.closest('button');if(!li||!b||!me)return;if(held_){held_=false;return}const id=li.dataset.id,g=D.goals[id],v=visiting();if(!g)return
  if(b.dataset.c){if(!v||kind!=='mine')return;const c=b.dataset.c,was=g.cheers||[],on=!was.includes(c),to=on?[...was,c]:was.filter(x=>x!==c);D.goals[id]={...g,cheers:to};epoch++;const q=b.getBoundingClientRect();if(on)shower(c,q.left+q.width/2,q.top);redraw()
   try{await rest('/rest/v1/rpc/cheer_goal',{method:'POST',body:JSON.stringify({p_id:id,p_cheers:to})});epoch++}catch(x){if(D.goals[id])D.goals[id].cheers=was;msg('That didn’t send. Try again when you’re online.');redraw()}return}
  if(kind==='mine'&&v)return;const q=b.getBoundingClientRect(),pop=()=>splat(q.left+q.width/2,q.top+q.height/2,mine())
  if(b.dataset.a==='amount')return askAmount(g)
  if(b.dataset.a==='plus'){if(!addTo(id,1))pop();return redraw()}
  if(b.dataset.a==='minus'){addTo(id,-Math.min(1,tidy(prog(g)-num(g.start))));return redraw()}
  if(b.classList.contains('tick')){const d=!g.done;put('goals',id,{done:d});D.goals[id].done_by=d?me.user_id:null;if(d){const l=goals(kind,mf(),me.user_id);if(l.length>1&&l.every(isDone))bothSplash(kind==='ours'?['pink','blue']:[mine(),mine()]);else pop()}return redraw()}
  editGoal(id)}}
// a new month: choose what happens to each unfinished goal
async function moveOver(kind,m){const l=unfinished(kind,m);if(!l.length)return;const from=MON[m-1],parts=l.map(g=>{const f=mk('fieldset'),p=prog(g),n='mv'+ ++uid;f.append(mk('legend','',g.text));const o=g.target?[...(p>0?[['on',`Carry on from ${p}`]]:[]),['zero',p>0?'Start again at 0':'Bring over'],['no','Leave in '+from]]:[['zero','Bring over'],['no','Leave in '+from]]
  for(const [v,t] of o){const a=mk('label','chk'),i=mk('input');i.type='radio';i.name=n;i.value=v;i.checked=v==='zero';a.append(i,' '+t);f.append(a)}f.pick=()=>f.querySelector('input:checked')?.value||'no';return f})
 if(await ask(`Unfinished in ${from}`,parts,[['Not now',''],['Done','yes',1]])!=='yes'||!me)return
 l.forEach((g,i)=>{const c=D.goals[g.id],w=parts[i].pick();if(!c||c.carried)return;if(w!=='no')addGoal(kind,c.text,m,{locked:!!c.locked,...(c.target?{target:num(c.target),unit:c.unit||null,circle:linked(c)?c.circle:null,parent:c.parent||null,start:w==='on'?prog(c):0}:{})});put('goals',g.id,{carried:true})});redraw()}
async function editGoal(id){const g=D.goals[id],i=mk('input');i.maxLength=200;i.value=g.text;i.setAttribute('aria-label','Goal');const f=countFields(g.kind,g.month,g),parts=[i,f];let lock;i.onkeydown=e=>{if(e.key==='Enter'){e.preventDefault();$('dr').querySelector('.main').click()}}
 if(g.kind==='mine'){const l=tickBox(`Keep this private from ${Pet()}`,g.locked);lock=l.box;parts.push(l)}
 const r=await ask('Edit goal',parts,[['Move up','up'],['Move down','down'],['Delete','del'],['Save','save',1]],r=>{if(r==='save'&&f.bad()){f.flag();return false}return true});if(!r||!me||!D.goals[id])return
 if(r==='del')put('goals',id,{text:'',deleted:true})
 else if(r==='save'){const t=i.value.trim(),p={},x=f.read();if(t&&t!==g.text)p.text=t;if(lock&&lock.checked!==!!g.locked)p.locked=lock.checked;for(const q in x)if((x[q]??null)!==(q==='target'&&g.target?num(g.target):g[q]??null))p[q]=x[q];if(Object.keys(p).length)put('goals',id,p)}
 else{const l=goals(g.kind,g.month-1,me.user_id),n=l.findIndex(x=>x.id===id),o=l[n+(r==='up'?-1:1)];if(o){const a=g.pos,b=o.pos===a?a+(r==='up'?-.5:.5):o.pos;put('goals',id,{pos:b});put('goals',o.id,{pos:a})}}
 redraw()}

/* ---------- paint splash ---------- */
let splashing=false
// a blob with wobbly arms
function blob(){const N=11,pts=Array.from({length:N*2},(_,i)=>{const a=Math.PI*i/N,q=i%2?62:80+Math.random()*26;return[q*Math.cos(a),q*Math.sin(a)]}),mid=(a,b)=>[(a[0]+b[0])/2,(a[1]+b[1])/2],t=q=>q.map(v=>v.toFixed(1)).join()
 return'M'+t(mid(pts.at(-1),pts[0]))+pts.map((q,i)=>`Q${t(q)} ${t(mid(q,pts[(i+1)%pts.length]))}`).join('')+'Z'}
const drop=(b,x,y)=>`<svg viewBox="-100 -100 200 200" style="left:${x}px;top:${y}px">${b}</svg>`
// both picked the same song on the same day: one pink and one blue splat
function bothSplash(s=['pink','blue']){if(splashing||matchMedia('(prefers-reduced-motion:reduce)').matches||!Element.prototype.animate)return;splashing=true;const W=innerWidth,H=innerHeight,k=Math.min(W,H)/210,at=[[W*.3,H*.38,s[0]],[W*.7,H*.55,s[1]]]
 $('paint').innerHTML=at.map(([x,y,s])=>drop(`<path d="${blob()}" fill="${SIDE[s].splat}"/>`,x,y)).join('')+Array.from({length:12},(_,i)=>drop(`<circle r="${8+Math.random()*16}" fill="${SIDE[s[i%2]].splat}"/>`,Math.random()*W,Math.random()*H)).join('')
 Promise.all([...$('paint').children].map((e,i)=>e.animate([{transform:'scale(0)'},{transform:`scale(${i<2?k*1.12:1.1})`,offset:.6},{transform:`scale(${i<2?k:1})`}],{duration:480,delay:i<2?i*160:200+Math.random()*250,easing:'ease-out',fill:'both'}).finished)).then(()=>$('paint').animate([{opacity:1},{opacity:0}],{duration:650,delay:350}).finished).catch(()=>{}).finally(()=>{$('paint').innerHTML='';splashing=false})}
function splash(){if(splashing)return;if(!you&&!visiting())return ask('Not here yet',`${cap(Pet())} hasn’t set up their side yet. Once they do, their calendar opens here.`,[['Okay']])
 const to=visiting()?me:you,go2=()=>{document.activeElement?.blur?.();who=to;scrollTo(0,0);$('names').hidden=true;paint()}
 if(matchMedia('(prefers-reduced-motion:reduce)').matches||!Element.prototype.animate)return go2()
 splashing=true;const r=$('swap').getBoundingClientRect(),x=r.left+r.width/2,y=r.top+r.height/2,reach=Math.hypot(Math.max(x,innerWidth-x),Math.max(y,innerHeight-y)),c=SIDE[to.side].splat
 const p=blob(),svg=(b,s)=>drop(b,x,y,s)
 $('paint').innerHTML=svg(`<path d="${p}" fill="${c}"/>`)+Array.from({length:9},()=>svg(`<circle r="${10+Math.random()*26}" fill="${c}"/>`)).join('')
 const [big,...drops]=$('paint').children,k=reach/60
 drops.forEach(e=>{const a=-Math.PI*(.08+Math.random()*.84),q=reach*(.35+Math.random()*.55);e.animate([{transform:'translate(0,0) scale(.2)'},{transform:`translate(${Math.cos(a)*q}px,${Math.sin(a)*q}px) scale(${1+Math.random()})`}],{duration:380,easing:'cubic-bezier(.1,.7,.3,1)',fill:'forwards'})})
 big.animate([{transform:'scale(0) rotate(0)'},{transform:`scale(${k*.35}) rotate(14deg)`,offset:.45},{transform:`scale(${k}) rotate(26deg)`}],{duration:620,easing:'cubic-bezier(.45,0,.4,1)',fill:'forwards'}).finished.then(()=>{go2();return $('paint').animate([{opacity:1},{opacity:0}],{duration:380,easing:'ease-out'}).finished}).catch(()=>{}).finally(()=>{$('paint').innerHTML='';splashing=false})}

/* ---------- pop-ups ---------- */
function ask(h,body,btns,check){return new Promise(res=>{$('dh').textContent=h;const b=$('db');b.replaceChildren();for(const t of[].concat(body)){if(t instanceof Node)b.append(t);else{const p=document.createElement('p');p.textContent=t;b.append(p)}}
 $('dr').replaceChildren(...btns.map(([t,v,main])=>{const e=document.createElement('button');e.className='btn'+(main?' main':'');e.value=v||'';e.textContent=t;if(check)e.onclick=x=>{if(!check(v))x.preventDefault()};return e}));const d=$('dlg');d.returnValue='';d.onclose=()=>res(d.returnValue);d.showModal()})}
async function showCode(code){const c=document.createElement('p');c.className='codebox';c.textContent=code;await ask('Save your recovery code',['If you ever forget your password, this code lets you back in. Take a screenshot or write it down. It won’t be shown again.',c],[['I’ve saved it','ok',1]])}

/* ---------- controls ---------- */
$('moods').innerHTML=Array.from({length:10},(_,i)=>`<button>${i+1}</button>`).join('')
$('acts').innerHTML='<button><i><svg width="30" height="30" viewBox="0 0 24 24"><path d="M5 13l5 5 9-11" fill="none" stroke="#fff" stroke-width="4" stroke-linecap="round" stroke-linejoin="round"/></svg></i><span></span><small></small></button>'.repeat(5)
$('names').innerHTML=[0,1,2,3,4].map(i=>`<label><b></b><input id="n${i}" maxlength="24"></label>`).join('')
const now=()=>iso(cur.m,cur.d),can=()=>me&&!visiting()
$('moods').onclick=e=>{const b=e.target.closest('button');if(!b||!can())return;const v=+b.textContent;put('days',now(),{mood:day(cur.m,cur.d).mood===v?null:v});pDay()}
$('acts').onclick=e=>{const b=e.target.closest('button');if(!b||!can())return;const i=[...$('acts').children].indexOf(b),c=day(cur.m,cur.d).c,lk=Object.values(D.goals).filter(g=>g.owner===me.user_id&&g.target&&!g.deleted&&linked(g)&&g.circle===i&&!isDone(g));put('days',now(),{c:[0,1,2,3,4].map(j=>j===i?!c?.[j]:!!c?.[j])});pDay();const fin=lk.filter(isDone);if(fin.length)reached(fin)}
$('ren').onclick=()=>{const o=$('names').hidden;$('names').hidden=!o;$('ren').textContent=o?'Done':'Name the colours';$('ren').setAttribute('aria-expanded',o)}
$('names').oninput=()=>{if(!can())return;put('settings',null,{names:[0,1,2,3,4].map(i=>$('n'+i).value)});pDay()}
$('my').oninput=e=>can()&&put('days',now(),{my_day:e.target.value})
$('pn').oninput=e=>{if(!can())return;put('private_notes',now(),{body:e.target.value});pDay()}
$('share').onclick=async()=>{if(!can())return;const k=now(),p=row('private_notes',me.user_id,k)
 if(p.shared)put('private_notes',k,{shared:false})
 else if(await ask('Are you sure you want to share this?',[`${cap(Pet())} will be able to read this note straight away.`,'You can lock it again later, but they may have already seen it.'],[['Keep it private','no'],['Share it','yes',1]])==='yes'&&me)put('private_notes',k,{shared:true});if(me)paint()}
$('love').oninput=e=>{if(!can())return;drafts[now()]=e.target.value;keepLocal();pDay()}
$('send').onclick=()=>{if(!can())return;const k=now();put('love_notes',k,{body:$('love').value.trim()});D.love_notes[me.user_id][k]={...row('love_notes',me.user_id,k),seen:false};delete drafts[k];keepLocal();clearTimeout(flushT);flush().then(()=>me&&paint());pDay()}
async function react(k,heart,T='love_notes'){const x=row(T,you.user_id,k),h=heart??x.heart;D[T][you.user_id][k]={...x,seen:true,heart:h};epoch++
 try{await rest('/rest/v1/rpc/'+(T==='songs'?'react_song':'react'),{method:'POST',body:JSON.stringify({p_date:k,p_heart:heart??null})});epoch++}catch(e){if(heart!=null)msg('That didn’t send. Try again when you’re online.');if(you)D[T][you.user_id][k]={...x,seen:true};if(tab==='day'&&me)pDay()}}
$('heart').onclick=()=>{const k=now();if(!you)return;react(k,!row('love_notes',you.user_id,k).heart);pDay()}
for(const k in F)$(F[k]).oninput=e=>can()&&put('months',cur.m+1,{[k]:e.target.value})
$('cal').onclick=e=>{const b=e.target.closest('[data-d]');if(b)go('day',cur.m,+b.dataset.d)}
$('yr').onclick=$('tot').onclick=e=>{const b=e.target.closest('[data-m]');if(b)go('month',+b.dataset.m)}
$('new').onclick=()=>$('new').dataset.month?+$('new').dataset.month?go('month',+$('new').dataset.month-1):go('year'):goDate($('new').dataset.date);$('keepl').onclick=e=>{const b=e.target.closest('[data-date]');if(b)goDate(b.dataset.date)}
$('prev').onclick=()=>step(-1);$('next').onclick=()=>step(1);$('now').onclick=()=>{const t=today();if(t)go(tab,t.m,t.d)}
document.querySelectorAll('nav [data-t]').forEach(b=>b.onclick=()=>go(b.dataset.t));$('swap').onclick=splash
for(const [e,f] of[['pointerdown',e=>{if(e.button)return;try{$('hand').setPointerCapture(e.pointerId)}catch(x){}hold(true)}],['pointerup',()=>hold(false)],['pointercancel',()=>hold(false)],['lostpointercapture',()=>hold(false)],['contextmenu',e=>e.preventDefault()],['dragstart',e=>e.preventDefault()],['touchstart',e=>e.preventDefault()],['keydown',e=>{if(e.key===' '||e.key==='Enter'){e.preventDefault();if(!e.repeat)hold(true)}}],['keyup',()=>hold(false)],['blur',()=>hold(false)]])$('hand').addEventListener(e,f,{passive:false})
addEventListener('blur',()=>hold(false));addEventListener('scroll',()=>theyHold()&&hands(),{passive:true})
$('reach').onclick=()=>{who=me;const t=today()||cur;go('day',t.m,t.d);$('hands').scrollIntoView({block:'center'});hands()}

/* ---------- account: backups and signing out ---------- */
$('acc').onclick=async()=>{const r=await ask('Account',[`Signed in as ${me.name}.`,'Everything syncs by itself. A backup is an extra copy of your own calendar.'],[['Save a backup','save'],['Bring in a backup','load'],[hidden()?'Show when I’m here':'Hide when I’m here','dot'],['Sign out','out'],['Close','',1]])
 if(r==='dot'){store.set('hide-dot',hidden()?null:1);track();msg(hidden()?`${you?.name||'They'} won’t see when you’re here on this device.`:`${you?.name||'They'} can see when you’re here.`)}
 if(r==='save')backup();if(r==='load')$('rf').click()
 if(r==='out'){await flush();if(Object.keys(Q).length&&await ask('Some changes haven’t synced','If you sign out now, they’ll be lost.',[['Stay signed in','no',1],['Sign out anyway','yes']])!=='yes')return
  const id=ses?.id;rest('/auth/v1/logout?scope=local',{method:'POST'}).catch(()=>{});for(const k of['data-','queue-','drafts-'])store.set(k+id,null);setTimeout(signedOut,50)}}
async function backup(){const t=new Date(),id=me.user_id,f=new File([JSON.stringify({app:'duo-2027',days:D.days[id]||{},months:D.months[id]||{},names:D.settings[id]?.names,private_notes:D.private_notes[id]||{},love_notes:D.love_notes[id]||{},songs:D.songs[id]||{},goals:Object.values(D.goals).filter(g=>!g.deleted&&g.text&&(g.owner===id||g.kind==='ours')).map(g=>({kind:g.kind,month:g.month,text:g.text,done:g.done,pos:g.pos,locked:g.locked,target:g.target||null,unit:g.unit||null,circle:linked(g)?g.circle:null,start:linked(g)?num(g.start):prog(g)}))})],`our-2027-backup-${t.getFullYear()}-${pad(t.getMonth()+1)}-${pad(t.getDate())}.json`,{type:'application/json'})
 if(matchMedia('(pointer:coarse)').matches&&navigator.canShare?.({files:[f]})){try{await navigator.share({files:[f]});return msg('Backup shared.')}catch(e){if(e.name==='AbortError')return}}
 const a=document.createElement('a');a.href=URL.createObjectURL(f);a.download=f.name;a.click();setTimeout(()=>URL.revokeObjectURL(a.href),5000);msg('Backup saved to your downloads.')}
const text=(v,n)=>typeof v==='string'&&v.trim()?v.slice(0,n):null
// reads this site's backups and the ones from the first calendar; only fills in blanks
function bringIn(j){const out={days:{},months:{},private_notes:{},songs:{}};let nm=null
 const addDay=(k,m,c,note,mine)=>{const r={};if(Number.isInteger(m)&&m>0&&m<11)r.mood=m;if(Array.isArray(c)&&c.some(Boolean))r.c=[0,1,2,3,4].map(i=>!!c[i]);if(text(mine,2000))r.my_day=text(mine,2000);if(Object.keys(r).length)out.days[k]=r;if(text(note,4000))out.private_notes[k]={body:text(note,4000)}}
 const addMonth=(m,a)=>{const r={};for(const k in F)if(text(a?.[k],k==='word'?80:k==='high'?400:2000))r[k]=text(a[k],k==='word'?80:k==='high'?400:2000);if(Object.keys(r).length)out.months[m]=r}
 if(j?.app==='menna-2027'&&j.data){nm=j.data.settings?.names;for(let m=0;m<12;m++){const a=j.data[`${Y}-${pad(m+1)}`];if(!a)continue;addMonth(m+1,a);for(let d=1;d<=len(m);d++){const x=a.days?.[d];if(x)addDay(iso(m,d),x.m,x.c,x.n)}}}
 else if(j?.app==='duo-2027'){nm=j.names;for(let m=0;m<12;m++){addMonth(m+1,j.months?.[m+1]);for(let d=1;d<=len(m);d++){const k=iso(m,d),x=j.days?.[k];addDay(k,x?.mood,x?.c,j.private_notes?.[k]?.body,x?.my_day);const s=j.songs?.[k];if(ID.test(s?.track_id||'')&&!songOn(me.user_id,k))out.songs[k]={track_id:s.track_id,title:text(s.title,200),cover:okCover(s.cover),msg:text(s.msg,200)}}}}else return -1
 const id=me.user_id;let n=0;for(const t in out)for(const k in out[t]){const key=t==='months'?+k:k,had=row(t,id,key),add={};for(const f in out[t][k])if(had[f]==null||had[f]===''||(f==='c'&&!had.c.some(Boolean)))add[f]=out[t][k][f];if(Object.keys(add).length){put(t,key,add);n++}}
 if(j.app==='duo-2027'&&Array.isArray(j.goals))for(const g of j.goals.slice(0,500)){const k=g?.kind==='ours'?'ours':'mine',t=text(g?.text,200);if(!t||!Number.isInteger(g.month)||g.month<0||g.month>12||goals(k,g.month-1,id).some(x=>x.text===t))continue;addGoal(k,t,g.month-1,{done:!!g.done,locked:k==='mine'&&!!g.locked,...(num(g.target)>0&&num(g.target)<=1e6?{target:num(g.target),unit:text(g.unit,20),circle:k==='mine'&&[0,1,2,3,4].includes(g.circle)?g.circle:null,start:Math.min(1e7,Math.max(0,num(g.start)))}:{})});n++}
 if(Array.isArray(nm)&&nm.some(x=>text(x,24))&&!D.settings[id]?.names?.some(x=>x)){put('settings',null,{names:[0,1,2,3,4].map(i=>text(nm[i],24)||'')});n++}return n}
$('rf').onchange=async e=>{const f=e.target.files[0];e.target.value='';if(!f||!me)return;let j;try{j=JSON.parse(await f.text())}catch(x){}
 if(j?.app!=='menna-2027'&&j?.app!=='duo-2027')return ask('That file isn’t a backup','Choose the file ending in .json that the calendar saved for you.',[['Okay','',1]])
 if(await ask('Bring in this backup?',['It fills in what’s blank here and won’t replace anything you’ve already written.','Daily notes come in as private. '+cap(Pet())+' will be able to see the moods, circles and month pages.'],[['Cancel','no'],['Bring it in','yes',1]])!=='yes'||!me)return
 if(visiting())who=me;const n=bringIn(j);paint();msg(n?'Your backup is in.':'Nothing new to add, it was all here already.')}

/* ---------- signing in ---------- */
const ERR={unknown_username:'We don’t know that username. Check the spelling.',already_set_up:'This username is already set up. Go back and sign in.',bad_email:'That email doesn’t look right.',weak_password:'Choose a longer or less common password, at least 8 characters.',email_used:'That email is already used for the other calendar.',wrong_password:'That password isn’t right.',wrong_code:'That recovery code isn’t right.',locked:'Too many tries. Wait 15 minutes, then try again.',email_unavailable:'The email couldn’t be sent. Use your recovery code instead.',wait:'An email was sent recently. Wait a few minutes and try again.',offline:'Can’t connect. Check your internet and try again.',try_again:'Something went wrong. Try again in a moment.',not_set_up:'This username hasn’t been set up yet.'}
let mode='user'
function gate(m,err){mode=m;document.body.dataset.side='pink';document.body.classList.remove('visit');$('app').hidden=true;$('gate').hidden=false
 const on={user:['user'],login:['user','pass'],signup:['user','email','pass'],recover:['user','code','pass'],reset:['pass']}[m];for(const k of['user','email','code','pass'])$('l-'+k).hidden=!on.includes(k)
 $('user').readOnly=m!=='user';$('l-show').hidden=m==='user';$('pt').textContent=m==='login'?'Password':m==='signup'?'Create a password':'New password';$('pass').autocomplete=m==='login'?'current-password':'new-password';$('pass').value='';$('show').checked=false;$('pass').type='password'
 $('gp').textContent={user:'Enter your username to open your calendar.',login:'Welcome back.',signup:'Welcome! Set up your side.',recover:'Enter the recovery code you saved, then choose a new password.',reset:'Choose a new password.'}[m]
 $('gb').textContent={user:'Continue',login:'Sign in',signup:'Create my calendar',recover:'Save new password',reset:'Save new password'}[m];$('ga').hidden=!['login','recover'].includes(m);$('ga').textContent=m==='login'?'I forgot my password':'Back to sign in';$('gm').hidden=m!=='recover';$('gx').hidden=m==='user'||m==='reset';$('ge').textContent=err||''}
$('show').onchange=e=>$('pass').type=e.target.checked?'text':'password'
$('gx').onclick=()=>{gate('user');$('user').focus()};$('ga').onclick=()=>gate(mode==='login'?'recover':'login')
$('gm').onclick=async()=>{$('gm').disabled=true;const r=await account({action:'email',username:$('user').value});$('gm').disabled=false;if(r.error)$('ge').textContent=ERR[r.error]||ERR.try_again;else{$('ge').textContent='';$('gp').textContent='Check your email for a link to choose a new password.'}}
$('gf').onsubmit=async e=>{e.preventDefault();if($('gb').disabled)return;const u=$('user').value.trim(),p=$('pass').value,fail=c=>{$('ge').textContent=ERR[c]||ERR.try_again};$('ge').textContent=''
 if(mode!=='reset'&&!u)return fail('unknown_username');if(mode!=='user'&&mode!=='login'&&p.length<8)return fail('weak_password')
 $('gb').disabled=true;try{
  if(mode==='user'){const r=await account({action:'check',username:u});if(r.error)return fail(r.error);gate(r.claimed?'login':'signup');$(r.claimed?'pass':'email').focus();return}
  if(mode==='reset'){try{await rest('/auth/v1/user',{method:'PUT',body:JSON.stringify({password:p})});return start()}catch(x){return fail(x.status===422?'weak_password':'try_again')}}
  const r=await account({action:mode,username:u,password:p,email:$('email').value.trim(),code:$('code').value});if(r.error)return fail(r.error)
  $('pass').value='';$('code').value='';$('email').value='';if(r.code)await showCode(r.code);if(!r.session)return gate('login','You’re set up. Sign in with your new password.');keepSession(r.session);await start()
 }finally{$('gb').disabled=false}}
function signedOut(){hold(false);hang();clearTimeout(flushT);ses=null;me=you=who=null;resetSong();for(const i of['sc','tsc'])card($(i),null);D=blank();Q={};drafts={};store.set('session',null);if($('dlg').open)$('dlg').close();msg('');gate('user')}
async function start(){D={...blank(),...store.get('data-'+ses.id)};Q=store.get('queue-'+ses.id)||{};drafts=store.get('drafts-'+ses.id)||{};people();tab='day';cur=today()||{m:0,d:1};$('gate').hidden=true
 if(me)paint();else{$('msg').hidden=true}say('Opening…');navigator.storage?.persist?.().catch(()=>{});await pull();if(ses&&!me){gate('user','Your calendar couldn’t be loaded. Check your internet and try again.')}flush();live()}
const h=new URLSearchParams(location.hash.slice(1));if(location.hash)history.replaceState(null,'',location.pathname)
if(h.get('access_token')&&h.get('type')==='recovery'){let id='';try{id=JSON.parse(atob(h.get('access_token').split('.')[1].replace(/-/g,'+').replace(/_/g,'/'))).sub}catch(e){}keepSession({access_token:h.get('access_token'),refresh_token:h.get('refresh_token'),expires_in:h.get('expires_in'),user:{id}});gate('reset')}
else if(h.get('error'))gate('user','That email link has expired. Ask for a new one.')
else{ses=store.get('session');if(ses?.refresh_token)start();else{ses=null;gate('user')}}
addEventListener('storage',e=>{if(e.key==='duo-session'&&!e.newValue&&ses)signedOut()})
if('serviceWorker'in navigator)navigator.serviceWorker.register('sw.js').catch(()=>{})
}
