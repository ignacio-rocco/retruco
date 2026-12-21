/* Retruco P2P: reemplaza window.claude.use('db' | 'room' | 'user') con WebRTC (PeerJS).
   Un jugador hostea la mesa; los demás se conectan a su navegador. No hay base de datos ni servidor propio:
   el servidor público de PeerJS solo sirve para que los navegadores se encuentren. Las cartas siguen ocultas
   por la criptografía del motor, así que el host no ve las manos de nadie. */
(()=>{
'use strict';
const PREFIX='retruco-',ALPHA='ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
const CFG=window.RT_PEER||{};            /* para pruebas o un PeerServer propio: {host,port,path,secure,key,config} */
const MAX_MSG=400000,HB_MS=5000,DEAD_MS=22000;
const LS={get:k=>{try{return localStorage.getItem(k)}catch(e){return null}},set:(k,v)=>{try{localStorage.setItem(k,v)}catch(e){}},del:k=>{try{localStorage.removeItem(k)}catch(e){}}};
const clone=x=>x===undefined?x:JSON.parse(JSON.stringify(x));
const rndHex=n=>{const a=new Uint8Array(n);crypto.getRandomValues(a);return [...a].map(x=>x.toString(16).padStart(2,'0')).join('')};
const rndCode=()=>{const a=new Uint8Array(5);crypto.getRandomValues(a);return [...a].map(x=>ALPHA[x%ALPHA.length]).join('')};
const cleanCode=s=>String(s||'').toUpperCase().replace(/[^A-Z0-9]/g,'').slice(0,8);

/* ---------- identidad ---------- */
let uid=LS.get('rt.uid');if(!/^[0-9a-f]{16}$/.test(uid||'')){uid=rndHex(8);LS.set('rt.uid',uid)}
let myName=(LS.get('rt.name')||'').slice(0,16);
const names={};

/* ---------- datos replicados (players/*, cpus/*) y datos locales (data/*) ---------- */
const store=new Map(),tomb=new Map();
const isLocal=p=>p.startsWith('data/');
const colOf=p=>p.slice(0,p.indexOf('/'));
const nOf=d=>+(d&&d.n)||0;
const colls={};                                  /* nombre -> Set de listeners */
let notifyQ=false,saveT=0;
const mkDoc=(id,d)=>({id,exists:d!==undefined,data:()=>d,metadata:{fromCache:false}});
const snapOf=name=>({docs:[...store].filter(([p])=>p.startsWith(name+'/')).map(([p,d])=>mkDoc(p.slice(name.length+1),d)),metadata:{fromCache:false}});
function notify(){
  if(notifyQ)return;notifyQ=true;
  queueMicrotask(()=>{notifyQ=false;for(const [name,set] of Object.entries(colls))if(set.size){const sn=snapOf(name);for(const l of [...set])try{l.cb(sn)}catch(e){console.error(e)}}});
  if(role==='host'){clearTimeout(saveT);saveT=setTimeout(saveStore,600)}
}
function saveStore(){if(role==='host'&&code)LS.set('rt.store.'+code,JSON.stringify({docs:[...store],at:Date.now()}))}
function applyDoc(path,data){            /* true si se aplicó (gana la copia más nueva) */
  const was=store.get(path);
  if(was&&nOf(was)>nOf(data))return false;
  if(tomb.has(path)&&nOf(data)<=tomb.get(path))return false;
  tomb.delete(path);store.set(path,data);return true;
}
function applyDel(path,ts){store.delete(path);tomb.set(path,ts||Date.now())}

const db={
  doc(path){
    return {
      async get(){
        if(isLocal(path)){const raw=LS.get('rt.local.'+path);let d;try{d=raw?JSON.parse(raw):undefined}catch(e){}return mkDoc(path.split('/').pop(),d)}
        return mkDoc(path.split('/').pop(),store.get(path));
      },
      async set(d){d=clone(d);
        if(isLocal(path)){LS.set('rt.local.'+path,JSON.stringify(d));return}
        applyDoc(path,d);out({t:'doc',path,data:d});notify();
      },
      async update(patch){patch=clone(patch);
        if(isLocal(path)){const raw=LS.get('rt.local.'+path),d={...(raw?JSON.parse(raw):{}),...patch};LS.set('rt.local.'+path,JSON.stringify(d));return}
        const cur=store.get(path);if(!cur)throw {code:'not_found'};
        const d={...cur,...patch};applyDoc(path,d);out({t:'doc',path,data:d});notify();
      },
      async delete(){
        if(isLocal(path)){LS.del('rt.local.'+path);return}
        const ts=Date.now();applyDel(path,ts);out({t:'del',path,ts});notify();
      }
    };
  },
  collection(name){
    return {
      async get(){return snapOf(name)},
      onSnapshot(cb,errCb){const l={cb},set=colls[name]||(colls[name]=new Set());set.add(l);queueMicrotask(()=>{if(set.has(l))try{cb(snapOf(name))}catch(e){console.error(e)}});return ()=>set.delete(l)}
    };
  }
};

/* ---------- eventos de sala (reacciones, etc.) y presencia ---------- */
const evL={},peerCbs=[];
const peerIds=()=>role==='host'?[...conns.keys()]:Object.keys(listed);
let listed={};                                    /* guests: quiénes están conectados según el host */
const room={
  emit(type,data){
    if(type==='sync')return Promise.resolve();    /* los documentos ya viajan solos */
    fire(type,{isMe:true,by:uid,data});out({t:'ev',type,data:clone(data)});return Promise.resolve();
  },
  on(type,fn){(evL[type]=evL[type]||[]).push(fn)},
  peers(){return peerIds().filter(id=>id!==uid).map(id=>({by:id,presence:{uid:id}}))},
  onPeers(cb){peerCbs.push(cb)},
  presence(){return Promise.resolve()},
  connected(){return role==='host'?!!peer&&!peer.disconnected&&!peer.destroyed:!!hostConn&&hostConn.open}
};
const fire=(type,m)=>{for(const f of evL[type]||[])try{f(m)}catch(e){console.error(e)}};
const peersChanged=()=>{for(const f of peerCbs)try{f()}catch(e){console.error(e)}};

const user={
  async id(){return uid},
  async isOwner(){return role==='host'},
  async can(){return true},
  async profiles(ids){const o={};for(const i of ids)o[i]={name:names[i]||''};return o}
};

/* ---------- red ---------- */
let role=null,code='',peer=null,hostConn=null;
const conns=new Map();                            /* host: uid -> {conn,last} */
let lastIn=0,hbT=0;
const ok=m=>m&&typeof m==='object'&&typeof m.t==='string';
/* Los canales de datos pierden mensajes de más de ~16 KB: los partimos en trozos de 12 KB y los rearmamos al llegar. */
const CH=12000;let chId=0;
function sendTo(conn,m){
  if(!conn||!conn.open)return;
  try{
    const s=JSON.stringify(m);
    if(s.length<=CH){conn.send(m);return}
    const id=++chId,n=Math.ceil(s.length/CH);
    for(let i=0;i<n;i++)conn.send({t:'ch',id,i,n,d:s.slice(i*CH,(i+1)*CH)});
  }catch(e){}
}
function unchunk(conn,m,cb){
  if(!m||m.t!=='ch'){cb(m);return}
  if(!Number.isInteger(m.id)||!Number.isInteger(m.i)||!Number.isInteger(m.n)||m.n<1||m.n>64||m.i<0||m.i>=m.n||typeof m.d!=='string'||m.d.length>CH+10)return;
  const b=conn._ch||(conn._ch={});
  let x=b[m.id];if(!x){if(Object.keys(b).length>8)for(const k of Object.keys(b))delete b[k];x=b[m.id]={n:m.n,got:0,p:[]}}
  if(x.p[m.i]===undefined){x.p[m.i]=m.d;x.got++}
  if(x.got===x.n){delete b[m.id];let o;try{o=JSON.parse(x.p.join(''))}catch(e){return}cb(o)}
}
function out(m,except){                           /* host: a todos menos al origen; guest: al host */
  if(role==='host'){for(const [id,c] of conns)if(id!==except)sendTo(c.conn,m)}
  else if(role==='guest')sendTo(hostConn,m);
}
function broadcastPeers(){
  const ids=[uid,...conns.keys()];listed=Object.fromEntries(ids.map(i=>[i,1]));
  out({t:'peers',ids,names:pickNames(ids)});peersChanged();
}
const pickNames=ids=>Object.fromEntries(ids.filter(i=>names[i]).map(i=>[i,names[i]]));
const ownsCpu=(path,u)=>{const cur=store.get(path);return cur?cur.host===u:true};

function hostGot(u,m){                            /* mensaje de un invitado ya aceptado */
  const c=conns.get(u);if(c)c.last=Date.now();
  if(m.t==='doc'&&typeof m.path==='string'&&m.data&&typeof m.data==='object'){
    const id=m.path.split('/')[1],col=colOf(m.path);
    if(col==='players'?id!==u:col==='cpus'?!(m.data.host===u&&ownsCpu(m.path,u)):true)return;
    if(applyDoc(m.path,m.data)){out({t:'doc',path:m.path,data:m.data},u);notify()}
  }else if(m.t==='del'&&typeof m.path==='string'){
    const id=m.path.split('/')[1],col=colOf(m.path);
    if(col==='players'?id!==u:col==='cpus'?!ownsCpu(m.path,u):true)return;
    const ts=+m.ts||Date.now();applyDel(m.path,ts);out({t:'del',path:m.path,ts},u);notify();
  }else if(m.t==='ev'&&typeof m.type==='string'){
    fire(m.type,{isMe:false,by:u,data:m.data});out({t:'ev',type:m.type,data:m.data,by:u},u);
  }
}
function guestGot(m){
  lastIn=Date.now();
  if(m.t==='welcome'){
    Object.assign(names,m.names||{});
    const mine=p=>p==='players/'+uid||(colOf(p)==='cpus'&&(store.get(p)||{}).host===uid);
    const seen=new Set();
    for(const [p,d] of m.docs||[]){seen.add(p);applyDoc(p,d)}
    for(const [p,d] of [...store])if(!seen.has(p)&&!mine(p))store.delete(p);     /* lo que el host ya no tiene */
    for(const [p,d] of store)if(mine(p)&&nOf(d)>nOf((m.docs||[]).find(x=>x[0]===p)?.[1]))sendTo(hostConn,{t:'doc',path:p,data:d});
    listed={};for(const i of m.ids||[])listed[i]=1;notify();peersChanged();welcomed&&welcomed();return;
  }
  if(m.t==='doc'&&typeof m.path==='string'&&m.data&&typeof m.data==='object'){if(applyDoc(m.path,m.data))notify()}
  else if(m.t==='del'&&typeof m.path==='string'){applyDel(m.path,+m.ts||Date.now());notify()}
  else if(m.t==='ev'&&typeof m.type==='string')fire(m.type,{isMe:false,by:typeof m.by==='string'?m.by:null,data:m.data});
  else if(m.t==='peers'){Object.assign(names,m.names||{});listed={};for(const i of m.ids||[])listed[i]=1;peersChanged()}
}
let welcomed=null,onLost=null;

function startBeat(){
  clearInterval(hbT);lastIn=Date.now();
  hbT=setInterval(()=>{
    const now=Date.now();
    if(role==='host'){for(const [id,c] of [...conns]){sendTo(c.conn,{t:'hb'});if(now-c.last>DEAD_MS)dropConn(id,c.conn)}}
    else if(role==='guest'){sendTo(hostConn,{t:'hb'});if(now-lastIn>DEAD_MS&&hostConn)lose()}
  },HB_MS);
}
function dropConn(id,conn){try{conn.close()}catch(e){}if(conns.get(id)&&conns.get(id).conn===conn){conns.delete(id);broadcastPeers()}}
function lose(){const h=hostConn;hostConn=null;try{h&&h.close()}catch(e){}listed={};peersChanged();if(onLost)onLost()}

const peerOpts=()=>({debug:0,...(CFG.host?{host:CFG.host,port:CFG.port,path:CFG.path,secure:CFG.secure,key:CFG.key}:{}),...(CFG.config?{config:CFG.config}:{})});
const destroyPeer=()=>{clearInterval(hbT);try{peer&&peer.destroy()}catch(e){}peer=null;hostConn=null;conns.clear();listed={}};

/* Hostear: abre una sala con ese código (o uno nuevo). */
function host(wantCode,tries=0){
  return new Promise((res,rej)=>{
    destroyPeer();role='host';code=cleanCode(wantCode)||rndCode();
    const p=new Peer(PREFIX+code,peerOpts());peer=p;
    let opened=false;
    p.on('open',()=>{opened=true;names[uid]=myName;listed={[uid]:1};LS.set('rt.last',JSON.stringify({role:'host',code,at:Date.now()}));
      startBeat();history.replaceState(null,'','#'+code);res(code)});
    p.on('connection',conn=>{
      let who=null;
      conn.on('data',raw=>unchunk(conn,raw,m=>{
        if(!ok(m)||JSON.stringify(m).length>MAX_MSG)return;
        if(!who){
          if(m.t!=='hello'||!/^[0-9a-f]{16}$/.test(m.uid||'')||m.uid===uid){sendTo(conn,{t:'deny',why:m.uid===uid?'Ya estás en esta mesa desde otra pestaña.':'Mensaje inválido.'});setTimeout(()=>{try{conn.close()}catch(e){}},300);return}
          who=m.uid;const old=conns.get(who);if(old&&old.conn!==conn)try{old.conn.close()}catch(e){}
          names[who]=String(m.name||'').slice(0,16);conns.set(who,{conn,last:Date.now()});
          sendTo(conn,{t:'welcome',docs:[...store],ids:[uid,...conns.keys()],names:pickNames([uid,...conns.keys()])});
          broadcastPeers();return;
        }
        hostGot(who,m);
      }));
      const gone=()=>{if(who)dropConn(who,conn)};
      conn.on('close',gone);conn.on('error',gone);
    });
    p.on('disconnected',()=>{try{p.reconnect()}catch(e){}});
    p.on('error',e=>{
      if(!opened){
        if(e.type==='unavailable-id'){
          if(wantCode&&tries<8){setTimeout(()=>host(wantCode,tries+1).then(res,rej),2500);return}   /* retomar: el servidor tarda en soltar el código viejo */
          if(!wantCode&&tries<6){host('',tries+1).then(res,rej);return}
        }
        rej(e)}
    });
  });
}

/* Unirse: se conecta al host. */
function join(c){
  return new Promise((res,rej)=>{
    destroyPeer();role='guest';code=cleanCode(c);
    if(code.length<4)return rej({type:'bad-code'});
    const p=new Peer(peerOpts());peer=p;let done=false;
    const fail=e=>{if(done)return;done=true;clearTimeout(to);welcomed=null;rej(e)};
    const to=setTimeout(()=>fail({type:'timeout'}),20000);
    p.on('error',e=>{if(!done)fail(e);else if(e.type==='network'||e.type==='server-error'){}});
    p.on('open',()=>{
      const conn=p.connect(PREFIX+code,{reliable:true,serialization:'json'});hostConn=conn;
      conn.on('open',()=>{sendTo(conn,{t:'hello',uid,name:myName})});
      welcomed=()=>{if(done)return;done=true;clearTimeout(to);welcomed=null;names[uid]=myName;
        LS.set('rt.last',JSON.stringify({role:'guest',code,at:Date.now()}));history.replaceState(null,'','#'+code);startBeat();res(code)};
      conn.on('data',raw=>unchunk(conn,raw,m=>{if(!ok(m))return;if(m.t==='deny'){fail({type:'deny',message:m.why});return}guestGot(m)}));
      conn.on('close',()=>{if(!done)fail({type:'peer-unavailable'});else if(hostConn===conn)lose()});
      conn.on('error',()=>{if(!done)fail({type:'peer-unavailable'});else if(hostConn===conn)lose()});
    });
  });
}

/* ---------- pantalla de entrada ---------- */
const css=document.createElement('style');
css.textContent=`
.lob{position:fixed;inset:0;z-index:200;display:flex;align-items:center;justify-content:center;background:radial-gradient(120% 90% at 50% 40%,#0b1d4a,#061333 60%,#040c24);font:22px/1.15 J,sans-serif;color:#fff8db;text-align:center;padding:16px;overflow:auto}
.lob[hidden]{display:none}
.lob .box{width:min(420px,100%);display:flex;flex-direction:column;gap:14px}
.lob .logo{font:96px/.8 J;color:#fff8db;-webkit-text-stroke:.045em #090d29;paint-order:stroke fill;text-shadow:0 .07em #090d29,0 .14em #e93135;rotate:-5deg;margin:8px 0 6px}
.lob .logo b{font:inherit;color:#ffdb65}
.lob small{display:block;font:18px J;letter-spacing:.12em;color:#9ffaff;margin-top:10px;rotate:3deg}
.lob .panel{background:#111936;border:3px solid #090d29;border-radius:12px;box-shadow:inset 0 0 0 3px #536082,0 5px #070e29;padding:16px;display:flex;flex-direction:column;gap:12px}
.lob label{display:flex;flex-direction:column;gap:6px;text-align:left;color:#b8c3ff;font-size:18px}
.lob input{font:inherit;font-size:26px;color:#fff8db;background:#0b1230;border:2px solid #2c365e;border-radius:8px;padding:8px 10px;width:100%;text-transform:none}
.lob input.code{text-transform:uppercase;letter-spacing:.15em;text-align:center}
.lob input:focus{outline:2px solid #61efff;border-color:#61efff}
.lob button{font:inherit;font-size:26px;color:#fff;border:2px solid #536082;background:#1d2850;border-radius:8px;padding:8px 12px;min-height:46px;cursor:pointer;text-shadow:0 2px 0 #12132b}
.lob button.go{background:#2fbf71;border-color:#090d29;box-shadow:inset 0 4px #ffffff45,0 5px #17804a}
.lob button.alt{background:#625490}
.lob button:disabled{filter:grayscale(1) brightness(.75);opacity:.5}
.lob .row2{display:flex;gap:8px}.lob .row2 input{flex:1;min-width:0}
.lob .msg{min-height:22px;font-size:19px;color:#ffd38a}.lob .msg.ok{color:#9ffaff}
.lob p{margin:0;font-size:17px;color:#8f9bd6}
.lob hr{border:0;border-top:2px solid #2c365e;margin:2px 0;width:100%}
`;
document.head.append(css);
const lob=document.createElement('div');lob.className='lob';lob.hidden=true;
document.body.append(lob);
const esc=t=>String(t).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const WHYS={'peer-unavailable':'No encontré esa mesa. Revisá el código, o que quien la creó siga con la página abierta.','timeout':'No pude conectarme. Puede ser la red de alguno de los dos (los datos móviles y algunas redes bloquean las conexiones directas).','bad-code':'El código tiene al menos 4 letras o números.','unavailable-id':'Ese código ya está en uso. Probá con otro.','network':'No llego al servicio que junta a los jugadores. Revisá tu conexión.','server-error':'No llego al servicio que junta a los jugadores. Revisá tu conexión.','socket-error':'No llego al servicio que junta a los jugadores. Revisá tu conexión.','socket-closed':'No llego al servicio que junta a los jugadores. Revisá tu conexión.'};
const whyOf=e=>(e&&e.type==='deny'&&e.message)||WHYS[e&&e.type]||'No se pudo conectar ('+((e&&(e.type||e.message))||'error')+').';

let readyRes;const ready=new Promise(r=>readyRes=r);
function showLobby(opts){
  opts=opts||{};
  const last=(()=>{try{return JSON.parse(LS.get('rt.last')||'null')}catch(e){return null}})();
  const hashCode=cleanCode(location.hash.slice(1));
  lob.hidden=false;
  lob.innerHTML='<div class=box><div class=logo><b>Re</b>Truco<small>TRUCO URUGUAYO</small></div><div class=panel>'
    +(opts.lost?'<div class=msg>'+esc(opts.lost)+'</div>':'')
    +'<label>Tu nombre<input class=name maxlength=16 autocomplete=nickname value="'+esc(myName)+'" placeholder="Cómo te ven"></label>'
    +(opts.lost?'':'<button type=button class="go" data-a=host>Crear mesa nueva</button>')
    +(opts.lost?'<button type=button class="go" data-a=host>Ser el nuevo host</button>':'')
    +'<hr><label>Unirme con un código<span class=row2><input class=code maxlength=8 placeholder="CÓDIGO" value="'+esc(hashCode||'')+'"><button type=button data-a=join>Entrar</button></span></label>'
    +(last&&last.code&&!opts.lost&&Date.now()-last.at<864e5?'<button type=button class=alt data-a=resume>Retomar mesa '+esc(last.code)+(last.role==='host'?' (la hosteabas)':'')+'</button>':'')
    +'<div class=msg role=status></div></div>'
    +'<p>Sin cuentas ni servidor propio: una persona crea la mesa y las demás entran con el código o el link. Las cartas de cada uno quedan ocultas para el resto, también para quien hostea.</p></div>';
  const $=s=>lob.querySelector(s),msg=(t,k)=>{const m=$('.msg');m.textContent=t||'';m.className='msg'+(k?' ok':'')};
  const setBusy=b=>lob.querySelectorAll('button').forEach(x=>x.disabled=b);
  const nm=()=>{const v=$('.name').value.trim().slice(0,16);if(!v){msg('Poné tu nombre primero.');$('.name').focus();return null}myName=v;LS.set('rt.name',v);return v};
  const run=async(label,fn)=>{if(!nm())return;setBusy(true);msg(label,1);
    try{const c=await fn();lob.hidden=true;readyRes();if(opts.after)opts.after(c)}catch(e){setBusy(false);msg(whyOf(e))}};
  lob.onclick=e=>{const b=e.target.closest('button');if(!b||b.disabled)return;const a=b.dataset.a;
    if(a==='host')run('Creando la mesa…',()=>host(''));
    else if(a==='join')run('Conectando…',()=>join($('.code').value));
    else if(a==='resume')run('Retomando…',()=>last.role==='host'?host(last.code):join(last.code))};
  lob.onkeydown=e=>{if(e.key==='Enter'){const a=e.target.classList.contains('code')?'join':null;if(a==='join')run('Conectando…',()=>join($('.code').value))}};
  if(!opts.lost&&hashCode&&myName){                   /* viene de un link: entra solo, o retoma si la hosteaba */
    if(last&&last.role==='host'&&last.code===hashCode&&Date.now()-last.at<864e5){const s=LS.get('rt.store.'+hashCode);if(s)try{for(const [p,d] of JSON.parse(s).docs)store.set(p,d)}catch(e){}run('Retomando tu mesa…',()=>host(hashCode))}
    else run('Conectando…',()=>join(hashCode));
  }else if(!myName)$('.name').focus();
}
onLost=()=>{
  notify();
  showLobby({lost:'Se cortó la conexión con el host. Podés unirte de nuevo con su código, o seguir vos como host (la partida se conserva).',after:()=>{}});
};

/* host nuevo a partir de lo que ya tengo (la partida sigue) */
const origHost=host;
window.P2P={
  code:()=>code,role:()=>role,
  link:()=>location.origin+location.pathname+'#'+code,
  async copyLink(){const t=window.P2P.link();try{await navigator.clipboard.writeText(t);return true}catch(e){const i=document.createElement('input');i.value=t;document.body.append(i);i.select();let k=false;try{k=document.execCommand('copy')}catch(e){}i.remove();return k}},
  share(){const d={title:'ReTruco',text:'Jugá al truco conmigo. Mesa '+code,url:window.P2P.link()};if(navigator.share)return navigator.share(d).then(()=>true,()=>false);return window.P2P.copyLink()},
  peerCount:()=>role==='host'?conns.size+1:Object.keys(listed).length||1
};

/* ---------- lo que ve el motor ---------- */
const API={user:()=>ready.then(()=>user),db:()=>ready.then(()=>db),room:()=>ready.then(()=>room)};
window.claude={use:n=>API[n]?API[n]():Promise.reject(new Error('unknown '+n))};
if(!window.Peer){document.addEventListener('DOMContentLoaded',()=>{lob.hidden=false;lob.innerHTML='<div class=box><div class=panel><div class=msg>No cargó PeerJS (peerjs.min.js). Revisá que el archivo esté publicado.</div></div></div>'})}
else document.readyState==='loading'?document.addEventListener('DOMContentLoaded',()=>showLobby()):showLobby();
})();
