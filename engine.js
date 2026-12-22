/* Retruco game engine: rules, hidden cards, live sync and CPU players. The page talks to it only through window.RT. */
window.RT=(()=>{
'use strict';
const use=n=>{try{return window.claude&&window.claude.use?window.claude.use(n).catch(()=>null):Promise.resolve(null)}catch(e){return Promise.resolve(null)}};
/* ---------- Mental poker: commutative encryption over a 1024-bit safe prime ---------- */
const P=BigInt('0xffffffffffffffffc90fdaa22168c234c4c6628b80dc1cd129024e088a67cc74020bbea63b139b22514a08798e3404ddef9519b3cd3a431b302b0a6df25f14374fe1356d6d51c245e485b576625e7ec6f44c42e9a637ed6b0bff5cb6f406b7edee386bfb5a899fa5ae9f24117c4b1fe649286651ece65381ffffffffffffffff');
const PM1=P-1n,Q=PM1/2n;
function mp(b,e){let r=1n;b%=P;while(e>0n){if(e&1n)r=r*b%P;b=b*b%P;e>>=1n}return r}
function inv(a,m){let[r0,r1]=[a%m,m],[s0,s1]=[1n,0n];while(r1){const q=r0/r1;[r0,r1]=[r1,r0-q*r1];[s0,s1]=[s1,s0-q*s1]}return((s0%m)+m)%m}
const hx=x=>x.toString(16);
const bi=s=>BigInt('0x'+s);
const isHex=s=>typeof s==='string'&&s.length<=256&&/^[1-9a-f][0-9a-f]*$/.test(s)&&bi(s)<P;
const hexArr=(a,n)=>Array.isArray(a)&&a.length===n&&a.every(isHex);
const MSG=Array.from({length:39},(_,k)=>BigInt((k+2)*(k+2)));
const MIDX=new Map(MSG.map((m,k)=>[hx(m),k]));
const look=x=>MIDX.has(hx(x))?MIDX.get(hx(x)):-1;
function rnd(n){const a=new Uint32Array(1),lim=Math.floor(4294967296/n)*n;for(;;){crypto.getRandomValues(a);if(a[0]<lim)return a[0]%n}}
function shuffle(a){for(let i=a.length-1;i>0;i--){const j=rnd(i+1);[a[i],a[j]]=[a[j],a[i]]}return a}
const bytesHex=b=>[...new Uint8Array(b)].map(x=>x.toString(16).padStart(2,'0')).join('');
let seed=null,seedErr=false;const keyCache=new Map();
async function keyFor(label){
  if(keyCache.has(label))return keyCache.get(label);
  const raw=new Uint8Array(seed.match(/../g).map(h=>parseInt(h,16)));
  const k=await crypto.subtle.importKey('raw',raw,{name:'HMAC',hash:'SHA-256'},false,['sign']);
  let h='';for(let i=0;i<5;i++)h+=bytesHex(await crypto.subtle.sign('HMAC',k,new TextEncoder().encode(label+'|'+i)));
  let e=(bi(h)%(Q-2n))*2n+1n;if(e<3n)e=3n;if(e===Q)e+=2n;
  const v={e,d:inv(e,PM1)};keyCache.set(label,v);return v;
}

/* ---------- Cards ---------- */
const SUITS=[{n:'rojo',c:'#d33a2c',i:'#fff'},{n:'azul',c:'#2b62c8',i:'#fff'},{n:'verde',c:'#1d8a4a',i:'#fff'},{n:'plateado',c:'#b8c4d9',i:'#fff'},{n:'dorado',c:'#f2b629',i:'#fff'}];
/* Mazo de 39: rojo, azul y verde del 1 al 10 (ids 0 a 29), 4 matas plateadas del 11 al 14 (ids 30 a 33) y 5 piezas doradas holográficas del 15 al 19 (ids 34 a 38).
   En las rondas gana el número más alto (el 1 es la más floja); dos cartas con el mismo número empatan (parda). */
const DECK=39,MATA=3,HOLO=4,HOLO_MU=34;
const suit=k=>k>=34?HOLO:k>=30?MATA:Math.floor(k/10),num=k=>k>=30?k-19:(k%10)+1;
const okCard=k=>Number.isInteger(k)&&k>=0&&k<DECK;
const power=(k,mu)=>num(k);
const cname=k=>num(k)+' '+SUITS[suit(k)].n;
/* Envido de cada carta: del 1 al 4 valen 4 a 7, del 5 al 7 valen 0, del 8 al 10 valen 1 a 3; matas 11 y 12 valen 7, 13 y 14 valen 1; piezas doradas (15 a 19) valen 27, 27, 28, 29 y 30 (la 2ª o 3ª suma su valor menos 20). */
const isP=(k,mu)=>suit(k)===HOLO,isM=(k,mu)=>suit(k)===MATA;
const ev=(k,mu)=>isP(k)?Math.max(27,num(k)+11):isM(k)?(num(k)<=12?7:1):num(k)<=4?num(k)+3:num(k)<=7?0:num(k)-7;
const unit=(k,mu)=>isP(k)?ev(k)-20:ev(k);
function envPick(cs,mu){
  const ps=cs.filter(k=>isP(k)).sort((a,b)=>num(b)-num(a));
  if(ps.length){const top=ps[0],rest=cs.filter(k=>k!==top).sort((a,b)=>unit(b)-unit(a));return {v:ev(top)+(rest.length?unit(rest[0]):0),use:rest.length?[top,rest[0]]:[top]}}
  let v=-1,use=[];
  for(const k of cs)if(ev(k)>v){v=ev(k);use=[k]}
  for(let i=0;i<cs.length;i++)for(let j=i+1;j<cs.length;j++)if(suit(cs[i])===suit(cs[j])){const x=20+ev(cs[i])+ev(cs[j]);if(x>v){v=x;use=[cs[i],cs[j]]}}
  return {v,use};
}
function florOf(cs,mu){
  if(cs.length!==3)return null;
  const ps=cs.filter(k=>isP(k)).sort((a,b)=>num(b)-num(a)),rest=cs.filter(k=>!isP(k));
  const f=ps.length>=2||(ps.length===1&&suit(rest[0])===suit(rest[1]))||(ps.length===0&&suit(cs[0])===suit(cs[1])&&suit(cs[1])===suit(cs[2]));
  if(!f)return null;
  if(ps.length){const top=ps[0];return ev(top)+cs.filter(k=>k!==top).reduce((s,k)=>s+unit(k),0)}
  return 20+cs.reduce((s,k)=>s+ev(k),0);
}
/* ---------- Seats, CPUs and private exchange between partners ---------- */
const isCpu=id=>typeof id==='string'&&id.startsWith('cpu-');
const kl=(who,label)=>who===me?label:'cpu:'+who+'|'+label;
const dhMemo={};
async function dhX(who){return (await keyFor(kl(who,'dh'))).e}
async function dhPub(who){if(!dhMemo[who])dhMemo[who]=hx(mp(4n,await dhX(who)));return dhMemo[who]}
async function mask(sh,label,pos){let h='';for(let j=0;j<5;j++)h+=bytesHex(await crypto.subtle.digest('SHA-256',new TextEncoder().encode(hx(sh)+'|'+label+'|'+pos+'|'+j)));return bi(h)}
const isEnc=s=>typeof s==='string'&&/^[0-9a-f]{1,330}$/.test(s);

/* ---------- Game rules: replay every player's moves ---------- */
const LV={2:'truco',3:'retruco',4:'vale cuatro'};
const CAP={2:'Truco',3:'Retruco',4:'Vale cuatro'};
const EN={e:'Envido',r:'Real envido',f:'Falta envido'};
const GOAL=20,PAUSE=900,NEXT_MAX=7000,AWAY_MS=180000;
const nextEnv=ch=>ch.includes('f')?[]:ch.includes('r')?['f']:ch.filter(x=>x==='e').length>=2?['r','f']:['e','r','f'];
const sumEnv=ch=>ch.reduce((s,x)=>s+(x==='e'?2:3),0);
function evsOf(ctx,id,h){
  if(!ctx.ok(id))return [];const D=ctx.D[id];
  for(const x of [D.cur,D.old])if(x&&x.h===h&&Array.isArray(x.ev))return x.ev;
  return [];
}
const decMemo=new Map(),stripMemo=new Map();
function dec(v,k){const id=v+'.'+k;if(!decMemo.has(id)){if(decMemo.size>4000)decMemo.clear();decMemo.set(id,look(mp(bi(v),bi(k))))}return decMemo.get(id)}
function strip(st,i,owner){
  const z=st.z[i],key=z+'|'+owner;
  if(!stripMemo.has(key)){if(stripMemo.size>3000)stripMemo.clear();let e=1n;for(const q of st.p)if(q!==owner)e=e*bi(st.rev[q][i])%PM1;stripMemo.set(key,hx(mp(bi(z),e)))}
  return stripMemo.get(key);
}
function replay(ctx,h,tb){
  const {p,N}=ctx,T=id=>ctx.seat[id]%2;tb=tb||[0,0];
  const dS=(h-1+ctx.G-1)%N,mS=(dS+1)%N;
  const order=Array.from({length:N},(_,i)=>p[(mS+i)%N]),mano=order[0],dealer=p[dS],MU=3*N,manoT=T(mano);
  const pie=t=>{for(let i=N-1;i>=0;i--)if(T(order[i])===t)return order[i]};
  const team=t=>order.filter(id=>T(id)===t);
  const posOf=(id,s)=>3*order.indexOf(id)+s;
  const E={},idx={},used={};for(const id of p){E[id]=evsOf(ctx,id,h);idx[id]=0;used[id]=[]}
  const st={h,N,p,order,dealer,mano,manoT,T,pie,team,posOf,MU,phase:'sh',k:0,pts:1,acc:null,pend:null,env:null,turn:mano,rounds:[],used,seen:new Set(),calls:[],over:false,playEnd:false,w:null,why:null,bad:null,rev:{},pk:{},z:null};
  const actor=()=>{
    if(st.phase==='sh'||st.phase==='rl')return order[st.k];
    if(st.phase==='show')return st.env.who;
    const e=st.env;
    if(e&&(e.state==='pend'||e.state==='fpend'))return pie(1-T(e.by));
    if(e&&e.state==='decl')return pie(e.decl[manoT]===undefined?manoT:1-manoT);
    return st.pend?pie(1-T(st.pend.by)):st.turn;
  };
  st.canEnv=a=>st.phase==='play'&&!st.playEnd&&!st.env&&st.rounds.length===1&&!used[a].length&&st.pts===1&&actor()===a;
  /* Cada flor de un equipo suma 3: los compañeros que también tienen flor la cantan en su turno, antes de su primera carta. */
  st.flores=[[],[]];
  st.canAnul=a=>{const e=st.env;return !!e&&e.kind==='envido'&&e.state==='done'&&st.phase==='play'&&!st.playEnd&&st.rounds.length===1&&!used[a].length&&actor()===a};
  st.canFlor2=a=>{const e=st.env;return !!e&&(e.kind==='flor'||e.kind==='contra')&&e.state==='done'&&st.phase==='play'&&!st.playEnd&&st.rounds.length===1&&!used[a].length&&actor()===a&&!st.flores[T(a)].includes(a)};
  const fpts=e=>{const n=st.flores,w=e.w;return e.fmode==='contra'?3*(Math.max(1,n[0].length)+Math.max(1,n[1].length)):e.fmode==='achico'?3*n[w].length+1:3*n[w].length};
  const played=a=>st.rounds.map(R=>R.c[a]).filter(Boolean).map(x=>x.c);
  st.played=played;
  function win(){
    const W=st.rounds.filter(r=>r.w!==undefined).map(r=>r.w);if(W.length<2)return null;const [a,b,c]=W,X='parda';
    if(W.length===2){if(a!==X&&a===b)return a;if(a===X&&b!==X)return b;if(a!==X&&b===X)return a;return null}
    if(c!==X)return c;return a!==X?a:manoT;
  }
  function endPlay(w,why){st.playEnd=true;st.w=w;st.why=why;st.pend=null;if(st.env&&st.env.show)st.phase='show';else st.over=true}
  function envDone(w,pts,show){const e=st.env;e.state='done';e.w=w;e.pts=pts;e.show=show;if(tb[w]+pts>=GOAL)endPlay(null,'meta')}
  function apply(a,ev){
    if(!ev||typeof ev!=='object')return false;
    if(st.phase==='sh'){if(ev.t!=='sh'||!hexArr(ev.deck,DECK))return false;st.deck=ev.deck;if(++st.k===N){st.phase='rl';st.k=0;st.z=st.deck.slice(0,MU)}return true}
    if(st.phase==='rl'){
      if(ev.t!=='rl'||!hexArr(ev.z,MU)||!Array.isArray(ev.r)||ev.r.length!==MU)return false;
      const mine=[0,1,2].map(s=>posOf(a,s));
      for(let i=0;i<MU;i++)if(mine.includes(i)?ev.r[i]!==null:!isHex(ev.r[i]))return false;
      const pk=ev.pk&&typeof ev.pk==='object'?ev.pk:{};
      for(const R of team(T(a)))if(R!==a&&!(Array.isArray(pk[R])&&pk[R].length===3&&pk[R].every(isEnc)))return false;
      st.z=ev.z;st.rev[a]=ev.r;st.pk[a]=pk;
      if(++st.k===N){st.mu=HOLO_MU;st.phase='play';st.rounds=[{lead:mano,c:{}}]}
      return true;
    }
    if(st.phase==='show'){
      const e=st.env;if(ev.t!=='show'||!Array.isArray(ev.ks)||ev.ks.length>3)return false;
      const cs=played(a),seen=new Set();
      for(const x of ev.ks){if(!x||![0,1,2].includes(x.s)||used[a].includes(x.s)||seen.has(x.s)||!isHex(x.k))return false;seen.add(x.s);
        const c=dec(strip(st,posOf(a,x.s),a),x.k);if(c<0||st.seen.has(c)||cs.includes(c))return false;cs.push(c)}
      const fv=florOf(cs,st.mu),ok=e.kind==='envido'?envPick(cs,st.mu).v===e.claim.v:fv!==null&&(e.kind!=='contra'||fv===e.claim.v);
      e.shown=cs;e.showOk=ok;if(!ok)e.w=1-e.w;st.calls.push({a,t:'show',ok});st.over=true;return true;
    }
    const e=st.env;
    if(e&&e.state==='pend'){
      if(ev.t==='eq'){e.state='decl';e.decl={};e.qpts=e.chain.includes('f')?Math.max(1,GOAL-Math.max(tb[0],tb[1])):sumEnv(e.chain);st.calls.push({a,t:'eq'});return true}
      if(ev.t==='enq'){const pr=e.chain.slice(0,-1);st.calls.push({a,t:'enq'});envDone(T(e.by),pr.length?sumEnv(pr):1,false);return true}
      if(ev.t==='env'&&nextEnv(e.chain).includes(ev.c)){e.chain.push(ev.c);e.by=a;st.calls.push({a,t:'env',c:ev.c});return true}
      if(ev.t==='flor'&&e.kind==='envido'&&team(T(a)).includes(ev.who)){st.env={kind:'flor',by:a,who:ev.who,claim:{who:ev.who},state:'fpend'};st.flores[T(a)].push(ev.who);st.calls.push({a,t:'flor',who:ev.who});return true}
      return false;
    }
    if(e&&e.state==='fpend'){
      if(ev.t==='noflor'){st.calls.push({a,t:'noflor'});e.fmode='no';e.w=T(e.by);envDone(T(e.by),fpts(e),true);return true}
      if(ev.t==='achico'){st.calls.push({a,t:'achico'});e.fmode='achico';e.w=T(e.by);envDone(T(e.by),fpts(e),true);return true}
      if(ev.t==='contra'){e.kind='contra';e.fmode='contra';e.state='decl';e.decl={};e.qpts=6;st.calls.push({a,t:'contra'});return true}
      return false;
    }
    if(e&&e.state==='decl'){
      const t=T(a),first=t===manoT,max=e.kind==='envido'?37:47;
      if(ev.t==='tantos'&&Number.isInteger(ev.v)&&ev.v>=0&&ev.v<=max&&team(t).includes(ev.who)&&(first||ev.v>e.decl[manoT].v)){e.decl[t]={v:ev.v,who:ev.who};st.calls.push({a,t:'tantos',v:ev.v,who:ev.who})}
      else if(ev.t==='buenas'&&!first){e.decl[t]='buenas';st.calls.push({a,t:'buenas'})}
      else return false;
      if(!first){const w=e.decl[t]==='buenas'?manoT:t;e.claim=e.decl[w];e.who=e.claim.who;envDone(w,e.fmode?fpts({...e,w}):e.qpts,true)}
      return true;
    }
    if(ev.t==='flor'&&st.canAnul(a)){if(ev.who!==a)return false;st.flores=[[],[]];st.env={kind:'flor',by:a,who:a,claim:{who:a},state:'fpend',anul:true};st.flores[T(a)].push(a);st.calls.push({a,t:'flor',who:a,anul:true});return true}
    if(ev.t==='flor'&&st.canFlor2(a)){if(ev.who!==a)return false;st.flores[T(a)].push(a);st.calls.push({a,t:'flor',who:a,more:true});
      const ef=st.env;ef.pts=fpts(ef);if(tb[ef.w]+ef.pts>=GOAL)endPlay(null,'meta');return true}
    if(ev.t==='env'||ev.t==='flor'){
      if(!st.canEnv(a))return false;
      if(ev.t==='flor'){if(!team(T(a)).includes(ev.who))return false;st.env={kind:'flor',by:a,who:ev.who,claim:{who:ev.who},state:'fpend'};st.flores[T(a)].push(ev.who);st.calls.push({a,t:'flor',who:ev.who});return true}
      if(!['e','r','f'].includes(ev.c))return false;
      st.env={kind:'envido',chain:[ev.c],by:a,state:'pend'};st.calls.push({a,t:'env',c:ev.c});return true;
    }
    if(st.pend){
      const lv=st.pend.lv;
      if(ev.t==='yes'){st.pts=lv;st.acc=T(a);st.pend=null;st.calls.push({a,t:'yes',lv});return true}
      if(ev.t==='no'){st.calls.push({a,t:'no',lv});endPlay(T(st.pend.by),'no');return true}
      if(ev.t==='call'&&ev.lv===lv+1&&lv<4){st.pts=lv;st.acc=T(a);st.pend={by:a,lv:ev.lv};st.calls.push({a,t:'call',lv:ev.lv});return true}
      return false;
    }
    if(ev.t==='call'){if(ev.lv!==st.pts+1||st.pts>=4||(st.acc!==null&&st.acc!==T(a)))return false;st.pend={by:a,lv:ev.lv};st.calls.push({a,t:'call',lv:ev.lv});return true}
    if(ev.t==='fold'){st.calls.push({a,t:'fold'});endPlay(1-T(a),'mazo');return true}
    if(ev.t!=='play'||![0,1,2].includes(ev.s)||used[a].includes(ev.s)||!isHex(ev.k))return false;
    const c=dec(strip(st,posOf(a,ev.s),a),ev.k);if(c<0||st.seen.has(c))return false;
    const R=st.rounds[st.rounds.length-1];R.c[a]={s:ev.s,c};used[a].push(ev.s);st.seen.add(c);
    if(Object.keys(R.c).length<N){st.turn=order[(order.indexOf(a)+1)%N];return true}
    let best=-1,top=[];for(const id of order){const pw=power(R.c[id].c,st.mu);if(pw>best){best=pw;top=[id]}else if(pw===best)top.push(id)}
    const ts=new Set(top.map(T));R.w=ts.size===1?T(top[0]):'parda';R.wp=top[0];
    const w=win();
    if(w!==null)endPlay(w,'rondas');
    else{const lead=R.w==='parda'?mano:R.wp;st.rounds.push({lead,c:{}});st.turn=lead}
    return true;
  }
  while(!st.over){
    const a=actor();if(idx[a]>=E[a].length)break;
    if(!apply(a,E[a][idx[a]])){st.bad=a;break}
    idx[a]++;
  }
  st.actor=st.over?null:actor();st.idx=idx;st.tb=tb;
  return st;
}
function resOf(st){
  const e=st.env&&st.env.state==='done'?st.env:null;
  return {w:st.w,p:st.w!==null?st.pts:0,why:st.why,ew:e?e.w:null,ep:e?e.pts:0,ek:e?e.kind:null,eok:e?e.showOk!==false:true};
}
function game(s){
  const p=s.seats.map(x=>x[0]),N=p.length,D={},seat={};s.seats.forEach(([id,d],i)=>{D[id]=d;seat[id]=i});
  const inM=id=>D[id]&&D[id].match===s.m;
  const gOf=id=>Math.max(1,Math.floor(+D[id].g)||1);
  const G=Math.max(...p.map(id=>inM(id)?gOf(id):1));
  const ok=id=>inM(id)&&gOf(id)===G;
  const ctx={m:s.m,G,p,N,D,ok,seat,T:id=>seat[id]%2,key:s.m+'|'+G};
  const hOf=id=>ok(id)&&D[id].cur&&Number.isInteger(D[id].cur.h)&&D[id].cur.h>0?D[id].cur.h:0;
  const H=Math.max(1,...p.map(hOf));
  const res={},tw=x=>x===null||x===0||x===1,pn=x=>Number.isInteger(x)&&x>=0&&x<=GOAL;
  for(const id of (p.includes(me)?[me,...p.filter(x=>x!==me)]:p))
    if(ok(id)&&Array.isArray(D[id].log))for(const r of D[id].log)
      if(r&&Number.isInteger(r.h)&&r.h>0&&r.h<H&&tw(r.w)&&pn(r.p)&&tw(r.ew===undefined?null:r.ew)&&pn(r.ep||0)&&!(r.h in res))
        res[r.h]={w:r.w,p:r.p,why:['no','mazo','meta'].includes(r.why)?r.why:'rondas',ew:r.ew===undefined?null:r.ew,ep:r.ep||0,ek:['envido','flor','contra'].includes(r.ek)?r.ek:null,eok:r.eok!==false};
  const totTo=h=>{const t=[0,0];for(const [k,r] of Object.entries(res))if(+k<h){if(r.w!==null)t[r.w]+=r.p;if(r.ew!==null)t[r.ew]+=r.ep}return t};
  const sts={};
  for(const h of [H-1,H])if(h>=1){const st=replay(ctx,h,totTo(h));sts[h]=st;if(st.over)res[h]=resOf(st)}
  const tot=totTo(Infinity);
  const winner=[0,1].sort((a,b)=>tot[b]-tot[a]).find(t=>tot[t]>=GOAL);
  const top=sts[H];
  let live=top,prev=sts[H-1]||null;
  const W=winner===undefined?null:winner;
  if(top.over&&W===null){live=replay(ctx,H+1,totTo(H+1));prev=top}
  return {ctx,G,H,res,tot,winner:W,live,prev,sts};
}

/* ---------- State ---------- */
let db=null,user=null,room=null,me=null,isOwner=false,canPlay=true,mode='connecting',fresh=false,why='';
let players=new Map(),left=false,autoAt=0,busy=false,lastM=null,reactOk=true,wq=Promise.resolve();
const done=new Set(),names={},asked=new Set(),lastSeen={},hands={},overSeen={},seenCalls={},botDue={},t0=Date.now();
const REACTS=['¡Bien jugado!','¡Uy!','¡Qué suerte!','Buena partida'];
const CPU_NAMES=['Luna','Nico','Sofi','Tito','Coca','Pocho','Chela','Beto','Pato','Lula'];
const WHY={
 nodb:'No estás conectado a la mesa. Recargá la página y entrá de nuevo.',
 noid:'Podés mirar, pero no sentarte.',
 view:'Podés mirar, pero no sentarte.',
 seed:'No pude cargar tu clave privada para esta mesa, así que no puedo abrir tus cartas. Recargá la página para reintentar.'};
const L$={};
function emit(t,x){(L$[t]||[]).forEach(f=>{try{f(x)}catch(e){console.error(e)}})}
let nq=0;function notify(){if(nq)return;nq=requestAnimationFrame?requestAnimationFrame(()=>{nq=0;emit('change')}):setTimeout(()=>{nq=0;emit('change')},16)}
const nm=id=>id===me?'Vos':isCpu(id)?((players.get(id)||{}).name||'CPU'):(names[id]||'Alguien');
function isAway(id){
  if(isCpu(id)){const h=(players.get(id)||{}).host;return h!==me&&(!h||!players.has(h)||isAway(h))}
  return id!==me&&!!room&&room.connected()&&(Date.now()-(lastSeen[id]||t0))>AWAY_MS;
}
/* Seats: each player picks a place (pos); the game starts once every place is taken and someone pressed Jugar after the last seat change. */
function compute(){
  const L=[...players].filter(([,p])=>p&&p.seated).sort((a,b)=>((+a[1].joinedAt||0)-(+b[1].joinedAt||0))||(a[0]<b[0]?-1:1));
  const act=L.filter(([id])=>!isAway(id)),aw=L.filter(([id])=>isAway(id));
  const host=act.find(([id])=>!isCpu(id))||null;
  const want=host&&[2,4,6].includes(+host[1].want)?+host[1].want:2;
  const slots=Array(want).fill(null),waiting=[];
  for(const x of act){const p=x[1].pos;if(Number.isInteger(p)&&p>=0&&p<want&&!slots[p])slots[p]=x;else waiting.push(x)}
  for(let i=0;i<waiting.length;i++){const x=waiting[i];if(Number.isInteger(x[1].pos))continue;const f=slots.indexOf(null);if(f<0)break;slots[f]=x;waiting.splice(i--,1)}
  const full=slots.every(Boolean);
  const at=x=>+x[1].at||+x[1].joinedAt||0;
  const humans=full?slots.filter(x=>!isCpu(x[0])):[];
  const lastSeat=full?Math.max(...slots.map(at)):0;
  const start=Math.max(0,...humans.map(x=>+x[1].start||0)),stop=Math.max(0,...humans.map(x=>+x[1].stop||0));
  const started=full&&start>lastSeat&&start>stop;
  const seats=started?slots:null;
  const m=seats?[want,...seats.map(x=>x[0]),...seats.map(x=>Math.floor(at(x)))].join('~'):null;
  const meIn=!!seats&&seats.some(x=>x[0]===me);
  const myPos=slots.findIndex(x=>x&&x[0]===me);
  return {L,act,aw,host,want,slots,waiting,full,started,seats,m,meIn,myPos,seated:!!(players.get(me)||{}).seated};
}
const docOf=id=>players.get(id)||{};
const pathOf=id=>(isCpu(id)?'cpus/':'players/')+id;
const mine=id=>id===me||(isCpu(id)&&docOf(id).host===me);
const label=(g,h)=>g.ctx.key+'|'+h;

/* ---------- Sync: newest copy of each seat wins (n counts its writes); my writes show at once ---------- */
const seenAt={},gone={};
function mergeObj(a,b){const o={...a};for(const k of Object.keys(b)){const v=b[k];o[k]=v&&typeof v==='object'&&!Array.isArray(v)&&o[k]&&typeof o[k]==='object'&&!Array.isArray(o[k])?mergeObj(o[k],v):v}return o}
function ingest(docs,since,cpu){
  const ids=new Set();
  for(const d of docs){if(!d.exists||isCpu(d.id)!==cpu)continue;const v=d.data();if(!v)continue;ids.add(d.id);
    const was=players.get(d.id);if(was&&(+was.n||0)>(+v.n||0))continue;
    if(!was&&(gone[d.id]||0)>since)continue;
    players.set(d.id,v);seenAt[d.id]=Date.now()}
  for(const id of [...players.keys()])if(isCpu(id)===cpu&&!ids.has(id)&&(seenAt[id]||0)<since)players.delete(id);
}
async function upd(id,patch){
  const full={...patch,n:Math.max((+docOf(id).n||0)+1,Date.now())};
  await db.doc(pathOf(id)).update(full);
  players.set(id,mergeObj(players.get(id)||{},full));seenAt[id]=Date.now();ping();
}
async function put(id,d){await db.doc(pathOf(id)).set(d);players.set(id,d);seenAt[id]=Date.now();delete gone[id];ping()}
async function del(id){await db.doc(pathOf(id)).delete();players.delete(id);gone[id]=Date.now();ping()}
function ping(){if(room)try{room.emit('sync',{t:Date.now()}).catch(()=>{})}catch(e){}}
let rIn=false,rLast=0,rNext=false;
async function refresh(){
  if(!db||mode!=='live')return;if(rIn){rNext=true;return}
  rIn=true;const T0=Date.now();
  try{const [a,b]=await Promise.all([db.collection('players').get(),db.collection('cpus').get().catch(()=>null)]);
    if(!a.metadata||!a.metadata.fromCache){fresh=true;ingest(a.docs,T0,false)}
    if(b&&(!b.metadata||!b.metadata.fromCache))ingest(b.docs,T0,true)}catch(e){}
  rIn=false;rLast=Date.now();tick();if(rNext){rNext=false;refresh()}
}
function write(fn,onFail){
  busy=true;notify();
  const run=wq.then(fn).catch(e=>{const c=e&&e.code;
    if(c==='invalid_argument'){canPlay=false;why='view';emit('toast','Tu acceso te deja mirar esta mesa, pero no jugar.')}
    else if(c==='quota_exceeded')emit('toast','La mesa no tiene lugar para guardar más partidas.');
    else if(c==='stale'){}
    else emit('toast','No se guardó. Probá de nuevo.');
    if(onFail)setTimeout(onFail,3000);
  }).finally(()=>{busy=false;tick()});
  wq=run;return run;
}
async function act(g,h,id,ev){
  const P=docOf(id);if(P.match!==g.ctx.m||Math.max(1,Math.floor(+P.g)||1)!==g.G)throw {code:'stale'};
  let cur=P.cur&&Number.isInteger(P.cur.h)?P.cur:null,old=P.old||null,log=Array.isArray(P.log)?P.log.slice():[];
  if(cur&&cur.h===h)cur={h,ev:[...(Array.isArray(cur.ev)?cur.ev:[]),ev]};
  else{
    if(h>1){const r=g.res[h-1];if(!r)throw {code:'stale'};if(!log.some(x=>x&&x.h===h-1))log.push({h:h-1,...r})}
    old=cur&&cur.h===h-1?cur:null;cur={h,ev:[ev]};
  }
  await upd(id,{cur,old,log});
}

/* ---------- What a seat knows: its own cards and its partners' ---------- */
function loadHand(g,st,id){
  const L=label(g,st.h),k=L+'|'+id;if(k in hands)return;hands[k]=null;
  (async()=>{
    const ks=[],cs=[];
    for(let j=0;j<3;j++){const pos=st.posOf(id,j),{d}=await keyFor(kl(id,L+'|'+pos));ks.push(hx(d));cs.push(dec(strip(st,pos,id),hx(d)))}
    const team={[id]:cs},x=await dhX(id);
    for(const R of st.team(st.T(id)))if(R!==id){
      const enc=st.pk[R]&&st.pk[R][id],pub=g.ctx.D[R].dh;if(!enc||!isHex(pub)){team[R]=null;continue}
      const sh=mp(bi(pub),x),rc=[];
      for(let j=0;j<3;j++){const pos=st.posOf(R,j),d=bi(enc[j])^(await mask(sh,L,pos));rc.push(d>0n&&d<PM1?dec(strip(st,pos,R),hx(d)):-1)}
      team[R]=rc.some(c=>c<0)?null:rc;
    }
    hands[k]=cs.some(c=>c<0)?'err':{cs,ks,team};notify();
  })().catch(()=>{hands[k]='err';notify()});
}
const know=(g,st,id)=>{const H=hands[label(g,st.h)+'|'+id];return H&&H.cs?H:null};
function ownFlor(K,st){const v=K&&Array.isArray(K.cs)?florOf(K.cs,st.mu):null;return v===null?null:{v,who:K.self}}
function teamBest(K,st,kind){
  let best=null;
  for(const [id,cs] of Object.entries(K.team)){if(!Array.isArray(cs))continue;
    const v=kind==='envido'?envPick(cs,st.mu).v:florOf(cs,st.mu);
    if(v!==null&&(!best||v>best.v||(v===best.v&&id===K.self)))best={v,who:id}}
  return best;
}

/* ---------- Automatic steps: deal, declare tantos, show, and CPU moves ---------- */
let lastS=null,lastG=null,holdFn=null;
function tick(){
  if(mode!=='live'){lastS=null;lastG=null;notify();return}
  const s=compute();
  if(s.m!==lastM){lastM=s.m;for(const k of [...done])if(k.startsWith('reset:'))done.delete(k)}
  const g=s.m?game(s):null;lastS=s;lastG=g;
  if(g&&seed&&(g.live.phase==='play'||g.live.phase==='show'))for(const id of g.ctx.p)if(mine(id))loadHand(g,g.live,id);
  if(g&&seed&&g.prev&&g.prev.over)for(const id of g.ctx.p)if(mine(id))loadHand(g,g.prev,id);
  if(fresh&&!busy&&canPlay&&me&&!left&&!(window.P2P&&P2P.spectator&&P2P.spectator())&&!s.seated&&Date.now()-autoAt>2500){const f=pickSeat(s);if(f>=0){autoAt=Date.now();sit(f);return}}
  if(fresh&&!busy&&canPlay&&s.seats){for(const [id] of s.seats)if(mine(id)&&auto(s,g,id))return}
  if(g)noteCalls(g);
  notify();
}
/* Before the first shuffle of a new hand, wait until every person pressed Siguiente mano, or NEXT_MAX passed. */
function readyNext(g){
  const h=g.prev.h,ok='over:'+label(g,h);overSeen[ok]=overSeen[ok]||Date.now();
  const since=Date.now()-overSeen[ok];if(since<PAUSE)return PAUSE-since;
  const all=g.ctx.p.filter(id=>!isCpu(id)).every(id=>(+g.ctx.D[id].nx||0)>=h&&g.ctx.D[id].nxk===g.ctx.key);
  return all?0:Math.max(0,NEXT_MAX-since);
}
function auto(s,g,id){
  const P=docOf(id);
  if(P.match!==s.m){const k='reset:'+s.m+'|'+id;if(done.has(k))return false;done.add(k);
    write(()=>upd(id,{match:s.m,g:1,cur:null,old:null,log:[],nx:0}));return true}
  const myG=Math.max(1,Math.floor(+P.g)||1);
  if(myG<g.G){const k='regame:'+s.m+'|'+g.G+'|'+id;if(done.has(k))return false;done.add(k);
    write(()=>upd(id,{g:g.G,cur:null,old:null,log:[],nx:0}));return true}
  if(!seed)return false;
  const pub=dhMemo[id];if(!pub){dhPub(id).then(()=>tick());return false}
  if(P.dh!==pub){const k='dh:'+id+'|'+pub;if(done.has(k))return false;done.add(k);write(()=>upd(id,{dh:pub}),()=>done.delete(k));return true}
  const st=g.live;
  if(g.winner!==null||st.over||st.bad||st.actor!==id)return false;
  if(holdFn&&holdFn(g,st))return false;
  const L=label(g,st.h);
  if(st.phase==='sh'||st.phase==='rl'){
    if(st.phase==='sh'&&st.k===0&&g.prev&&g.prev.over){const wait=readyNext(g);if(wait>0){setTimeout(tick,Math.min(wait,1000)+50);return false}}
    const partners=st.team(st.T(id)).filter(R=>R!==id);
    if(st.phase==='rl'&&partners.some(R=>!isHex(g.ctx.D[R].dh)))return false;
    const k='deal:'+L+':'+st.phase+st.k;if(done.has(k))return false;done.add(k);
    write(async()=>{
      const {e,d}=await keyFor(kl(id,L));let ev;
      if(st.phase==='sh')ev={t:'sh',deck:shuffle((st.k===0?MSG:st.deck.map(bi)).map(x=>hx(mp(x,e))))};
      else{
        const K=[];for(let i=0;i<st.MU;i++)K.push(await keyFor(kl(id,L+'|'+i)));
        const own=[0,1,2].map(j=>st.posOf(id,j)),x=await dhX(id),pk={};
        for(const R of partners){const sh=mp(bi(g.ctx.D[R].dh),x),arr=[];for(const pos of own)arr.push(hx(K[pos].d^(await mask(sh,L,pos))));pk[R]=arr}
        ev={t:'rl',z:st.z.map((v,i)=>hx(mp(bi(v),d*K[i].e%PM1))),r:st.z.map((_,i)=>own.includes(i)?null:hx(K[i].d)),pk};
      }
      await act(g,st.h,id,ev);
    },()=>done.delete(k));
    return true;
  }
  const K=know(g,st,id);if(!K)return false;K.self=id;
  const e=st.env;let ev=null;
  if(st.phase==='show'){const use=e.kind==='envido'?envPick(K.cs,st.mu).use:K.cs;
    ev={t:'show',ks:use.map(c=>K.cs.indexOf(c)).filter(i=>!st.used[id].includes(i)).map(i=>({s:i,k:K.ks[i]}))}}
  else if(e&&e.state==='decl'){const b=teamBest(K,st,e.kind==='envido'?'envido':'flor')||{v:0,who:id};
    const first=st.T(id)===st.manoT;ev=first||b.v>e.decl[st.manoT].v?{t:'tantos',v:b.v,who:b.who}:{t:'buenas'}}
  else if(e&&e.state==='fpend'&&!teamBest(K,st,'flor'))ev={t:'noflor'};
  else if(isCpu(id)){
    const bk='bot:'+L+':'+id+':'+st.calls.length+':'+st.used[id].length+':'+st.rounds.length;
    if(!botDue[bk]){botDue[bk]=Date.now()+900+Math.random()*700;setTimeout(tick,1700);return false}
    if(Date.now()<botDue[bk])return false;
    ev=botMove(st,id,K);
  }
  if(!ev)return false;
  const k='auto:'+L+':'+id+':'+st.idx[id];if(done.has(k))return false;done.add(k);
  write(()=>act(g,st.h,id,ev),()=>done.delete(k));return true;
}
function botMove(st,id,K){
  const e=st.env,t=st.T(id),cs=K.cs,mu=st.mu,R=Math.random();
  const env=teamBest(K,st,'envido'),fl=teamBest(K,st,'flor'),of=ownFlor({...K,self:id},st);
  if(e&&e.state==='pend'){
    if(of)return {t:'flor',who:id};
    const up=nextEnv(e.chain);if(env.v>=31&&up.length&&R<.3)return {t:'env',c:up[0]};
    return env.v>=26||R<.25?{t:'eq'}:{t:'enq'};
  }
  if(e&&e.state==='fpend')return fl.v>=34?{t:'contra'}:{t:'achico'};
  const avail=[0,1,2].filter(i=>!st.used[id].includes(i));
  const strong=avail.some(i=>power(cs[i],mu)>=10);
  if((st.canEnv(id)||st.canFlor2(id)||st.canAnul(id))&&of)return {t:'flor',who:id};
  if(st.pend){if(strong&&st.pend.lv<4&&R<.15)return {t:'call',lv:st.pend.lv+1};return strong||R<.45?{t:'yes'}:{t:'no'}}
  if(st.canEnv(id)){if(env.v>=28&&R<.6)return {t:'env',c:R<.15?'r':'e'}}
  if(st.pts<4&&(st.acc===null||st.acc===t)&&strong&&R<.12)return {t:'call',lv:st.pts+1};
  const Rd=st.rounds[st.rounds.length-1];let best=-1,bt=null;
  for(const [pid,x] of Object.entries(Rd.c)){const pw=power(x.c,mu);if(pw>best){best=pw;bt=st.T(pid)}}
  const sorted=avail.slice().sort((a,b)=>power(cs[a],mu)-power(cs[b],mu));
  let pick=sorted[0];if(bt!==t){const w=sorted.find(i=>power(cs[i],mu)>best);if(w!==undefined)pick=w}
  return {t:'play',s:pick,k:K.ks[pick]};
}
/* New calls become 'call' events, so the page can show a bubble over that seat. Calls already there on load are skipped. */
function noteCalls(g){
  for(const st of [g.prev,g.live]){if(!st)continue;
    const k=label(g,st.h),n=st.calls.length,was=seenCalls[k];
    if(was!==undefined&&n>was&&Date.now()-t0>4000)for(const c of st.calls.slice(was))emit('call',{...c,h:st.h});
    seenCalls[k]=n}
}

/* ---------- Player actions ---------- */
function current(){if(!lastS||!lastS.meIn||!lastG)return null;return {s:lastS,g:lastG,st:lastG.live}}
const envBusy=st=>!!(st.env&&st.env.state!=='done');
function send(g,st,ev){write(()=>act(g,st.h,me,ev))}
function legal(){
  const x=current(),L={play:false,env:[],flor:false,call:0,answer:null,envUp:[],contra:false,fold:false,next:false,rematch:false};
  if(!x)return L;const {g,st}=x;
  if(g.winner!==null){L.rematch=true;return L}
  if(st.phase==='sh'&&g.prev&&g.prev.over){const D=g.ctx.D[me];L.next=!((+D.nx||0)>=g.prev.h&&D.nxk===g.ctx.key);return L}
  if(st.over||st.bad||st.phase!=='play'||st.playEnd||st.actor!==me)return L;
  const K=know(g,st,me);if(K)K.self=me;const fl=K?ownFlor(K,st):null,tfl=K?teamBest(K,st,'flor'):null;const e=st.env,t=st.T(me);
  if(e&&e.state==='pend'){L.answer='envido';L.envUp=nextEnv(e.chain);L.flor=!!fl&&e.kind==='envido';return L}
  if(e&&e.state==='fpend'){L.answer='flor';L.contra=!!tfl;return L}
  if(envBusy(st))return L;
  if((st.canEnv(me)||st.canFlor2(me)||st.canAnul(me))&&fl){L.flor=true;L.mustFlor=true;if(st.pend)L.answer='truco';return L}
  if(st.pend){L.answer='truco';L.call=st.pend.lv<4?st.pend.lv+1:0;if(st.canEnv(me))L.env=['e','r','f'];return L}
  L.play=!!K;L.fold=true;
  if(st.canEnv(me))L.env=['e','r','f']
  if(st.pts<4&&(st.acc===null||st.acc===t))L.call=st.pts+1;
  return L;
}
function playCard(slot){
  if(busy)return;const x=current();if(!x)return;const {g,st}=x;
  if(g.winner!==null||st.over||st.phase!=='play'||st.playEnd||st.pend||envBusy(st)||st.actor!==me||st.used[me].includes(slot))return;
  const K=know(g,st,me);if(!K)return;K.self=me;if((st.canEnv(me)||st.canFlor2(me)||st.canAnul(me))&&ownFlor(K,st))return;send(g,st,{t:'play',s:slot,k:K.ks[slot]});
}
function sing(lv){
  if(busy)return;const x=current();if(!x)return;const {g,st}=x;if(g.winner!==null||st.over||st.phase!=='play'||envBusy(st)||st.actor!==me)return;
  const t=st.T(me);
  if(st.pend?(lv!==st.pend.lv+1):(lv!==st.pts+1||(st.acc!==null&&st.acc!==t)))return;
  if(lv>4)return;send(g,st,{t:'call',lv});
}
function answer(yes){
  if(busy)return;const x=current();if(!x)return;const {g,st}=x;if(!st.pend||st.actor!==me||st.over||envBusy(st))return;
  send(g,st,{t:yes?'yes':'no'});
}
function fold(){
  if(busy)return;const x=current();if(!x)return;const {g,st}=x;
  if(g.winner!==null||st.over||st.phase!=='play'||st.pend||envBusy(st)||st.actor!==me)return;
  send(g,st,{t:'fold'});
}
function envCall(c){
  if(busy)return;const x=current();if(!x)return;const {g,st}=x;if(g.winner!==null||st.over||st.actor!==me)return;const e=st.env;
  if(!(st.canEnv(me)||(e&&e.state==='pend'&&nextEnv(e.chain).includes(c))))return;
  send(g,st,{t:'env',c});
}
function florCall(){
  if(busy)return;const x=current();if(!x)return;const {g,st}=x;if(g.winner!==null||st.over||st.actor!==me)return;const e=st.env;
  const K=know(g,st,me);if(!K)return;K.self=me;const fl=ownFlor(K,st);if(!fl)return;
  if(!(st.canEnv(me)||st.canFlor2(me)||st.canAnul(me)||(e&&e.kind==='envido'&&e.state==='pend')))return;
  send(g,st,{t:'flor',who:fl.who});
}
function envAns(t){
  if(busy)return;const x=current();if(!x)return;const {g,st}=x;const e=st.env;if(!e||st.actor!==me||st.over)return;
  if(!((e.state==='pend'&&['eq','enq'].includes(t))||(e.state==='fpend'&&['contra','achico'].includes(t))))return;
  send(g,st,{t});
}
function nextHand(){
  const x=current();if(!x||!x.g.prev)return;const h=x.g.prev.h,key=x.g.ctx.key;
  write(async()=>{for(const id of x.g.ctx.p)if(id===me)await upd(id,{nx:h,nxk:key})});
}
function rematch(){
  if(busy)return;const x=current();if(!x)return;
  write(async()=>{for(const id of x.g.ctx.p)if(mine(id))await upd(id,{g:x.g.G+1,cur:null,old:null,log:[],nx:0})});
}
const fresh0=pos=>({seated:true,joinedAt:Date.now(),at:Date.now(),pos,match:null,g:1,cur:null,old:null,log:[],nx:0,n:Date.now()});
/* Quien entra se sienta solo, en el equipo con menos gente que tenga lugar. */
function pickSeat(s){
  const occ=[0,0];s.slots.forEach((x,i)=>{if(x)occ[i%2]++});
  const free=t=>s.slots.findIndex((x,i)=>!x&&i%2===t);
  const ts=[0,1].filter(t=>free(t)>=0).sort((a,b)=>occ[a]-occ[b]||a-b);
  return ts.length?free(ts[0]):-1;
}
function takeSeat(){if(window.P2P&&P2P.setSpectator)P2P.setSpectator(false);autoAt=0;tick()}
function switchTeam(){
  if(!lastS||lastS.myPos<0)return;
  const t=1-lastS.myPos%2,f=lastS.slots.findIndex((x,i)=>!x&&i%2===t);
  if(f>=0)sit(f);
}
function sit(pos){
  if(!canPlay||!me)return;
  write(async()=>{
    const d=docOf(me);
    if(d.seated)await upd(me,{pos,at:Date.now(),match:null,cur:null,old:null,log:[],nx:0});
    else await put(me,{...fresh0(pos),want:+d.want||(lastS&&lastS.want)||2,dh:dhMemo[me]||null});
  });
}
function addCpu(pos){
  if(!canPlay||!me)return;
  write(async()=>{
    if(!docOf(me).seated){const f=(lastS&&lastS.slots||[]).findIndex((x,i)=>!x&&i!==pos);await put(me,{...fresh0(Math.max(0,f)),want:(lastS&&lastS.want)||2,dh:dhMemo[me]||null})}
    const a=new Uint8Array(4);crypto.getRandomValues(a);const id='cpu-'+bytesHex(a);
    const used=new Set([...players.values()].filter(p=>p&&p.cpu).map(p=>p.name));
    const name=CPU_NAMES.find(n=>!used.has(n))||'CPU '+(used.size+1);
    await put(id,{...fresh0(pos),cpu:true,host:me,name});
  });
}
function fillCpu(){
  if(!lastS)return;const free=lastS.slots.map((x,i)=>x?-1:i).filter(i=>i>=0);
  if(!docOf(me).seated&&free.length){const f=free.shift();sit(f)}
  for(const p of free)addCpu(p);
}
function removeSeat(id){if(isCpu(id))write(()=>del(id));else if(id===me)leave()}
function setSize(n){if(![2,4,6].includes(n)||!canPlay||!me)return;write(async()=>{if(docOf(me).seated)await upd(me,{want:n,stop:Date.now()});else await put(me,{...fresh0(0),want:n,dh:dhMemo[me]||null})})}
function start(){write(()=>upd(me,{start:Date.now()}))}
function stop(){write(()=>upd(me,{stop:Date.now()}))}
function leave(){left=true;write(async()=>{for(const id of [...players.keys()])if(isCpu(id)&&docOf(id).host===me)await del(id);await del(me)}).then(()=>{if(window.P2P&&window.P2P.exit)window.P2P.exit()})}
function clearAll(){write(async()=>{for(const id of [...players.keys()])await del(id)})}
function react(i){if(room&&REACTS[i])room.emit('react',{t:i}).catch(e=>{if(e&&e.code==='not_permitted'){reactOk=false;notify()}})}

async function askNames(ids){
  const need=ids.filter(i=>i&&i!==me&&!isCpu(i)&&!asked.has(i));if(!need.length||!user||!user.profiles)return;
  need.forEach(i=>asked.add(i));
  try{const ps=await user.profiles(need);for(const i of need)names[i]=(ps&&ps[i]&&ps[i].name)||'';notify()}catch(e){}
}
async function loadSeed(){
  try{
    const ref=db.doc(`data/users/${me}/retruco`),sn=await ref.get();
    const v=sn.exists&&sn.data()&&sn.data().seed;
    if(typeof v==='string'&&/^[0-9a-f]{64}$/.test(v)){seed=v}
    else if(!sn.exists&&!sn.metadata.fromCache){const a=new Uint8Array(32);crypto.getRandomValues(a);const ns=bytesHex(a);await ref.set({seed:ns});seed=ns}
    else throw 0;
    seedErr=false;dhPub(me).catch(()=>{});
  }catch(e){seedErr=true;setTimeout(loadSeed,8000)}
  tick();
}
function watchers(){
  const seen=new Set([...players.keys()]),out=[];let anon=0;
  if(room)for(const p of room.peers()){const id=p.by||(p.presence&&typeof p.presence.uid==='string'?p.presence.uid:null);if(id&&seen.has(id))continue;if(id){seen.add(id);out.push(id)}else anon++}
  return {ids:out,anon};
}

/* ---------- Start ---------- */
(async()=>{
  const uP=use('user'),dP=use('db'),rP=use('room');
  rP.then(r=>{
    room=r;if(!r)return;
    const mark=()=>{for(const p of r.peers()){const id=p.by||(p.presence&&typeof p.presence.uid==='string'?p.presence.uid:null);if(id)lastSeen[id]=Date.now()}};
    r.onPeers(()=>{mark();tick()},()=>{room=null;tick()});
    r.on('sync',m=>{if(!m||!m.isMe)setTimeout(refresh,150)});
    r.on('react',m=>{const i=m&&m.data&&m.data.t;if(!Number.isInteger(i)||!REACTS[i])return;emit('react',{by:m.isMe?me:m.by||null,text:REACTS[i]})});
    setInterval(()=>{if(room)mark()},5000);
    uP.then(()=>{if(me)r.presence({uid:me}).catch(()=>{})});
  });
  user=await uP;
  if(user){
    try{me=await user.id()}catch(e){}
    try{isOwner=!!(await user.isOwner())}catch(e){}
    try{if((await user.can('data.write'))===false)canPlay=false}catch(e){}
  }
  db=await dP;
  if(!db){mode='nodb';notify();return}
  if(!me){canPlay=false;why='noid'}
  else if(!canPlay)why='view';
  mode='live';notify();
  if(me&&canPlay)loadSeed();
  document.addEventListener('visibilitychange',()=>{if(document.visibilityState==='visible')refresh()});
  setInterval(()=>{if(document.visibilityState==='hidden')return;if(Date.now()-rLast>(players.size?2500:12000))refresh()},1000);
  setInterval(tick,3000);
  db.collection('players').onSnapshot(snap=>{
    if(!snap.metadata.fromCache)fresh=true;
    ingest(snap.docs,snap.metadata.fromCache?0:Date.now()-2500,false);
    askNames([...players.keys()]);tick();
  },()=>{emit('toast','No se puede llegar a la mesa ahora.')});
  db.collection('cpus').onSnapshot(snap=>{ingest(snap.docs,snap.metadata.fromCache?0:Date.now()-2500,true);tick()},()=>{});
})();

/* ---------- The interface the page uses ---------- */
return {
  on(t,f){(L$[t]=L$[t]||[]).push(f)},
  state(){const g=lastG,st=g&&g.live,K=g&&lastS&&lastS.meIn&&st?(hands[label(g,st.h)+'|'+me]||null):null;
    const Kp=g&&g.prev&&lastS&&lastS.meIn?know(g,g.prev,me):null;
    return {mode,fresh,why:mode==='nodb'?WHY.nodb:(why?WHY[why]:seedErr?WHY.seed:''),canPlay,me,busy,isOwner,reactOk:reactOk&&!!room,s:lastS,g,K,Kp}},
  setHold:(fn,go)=>{holdFn=fn;if(go)tick()},legal,name:nm,isCpu,away:isAway,watchers,docOf,teamBest:(K,st,kind)=>{if(!K)return null;K.self=me;return teamBest(K,st,kind)},
  card:{suit,num,ev,isP,isM,power,cname,okCard,envPick,florOf},
  consts:{GOAL,LV,CAP,EN,REACTS,sumEnv,nextEnv},
  act:{takeSeat,switchTeam,sit,addCpu,fillCpu,removeSeat,setSize,start,stop,leave,clearAll,playCard,sing,answer,fold,envCall,florCall,envAns,nextHand,rematch,react}
};

})();
