/* Retruco page: draws the table from window.RT's state and sends the player's taps back as RT actions. */
(()=>{
'use strict';
const R=window.RT,C=R.card,K0=R.consts;
const $=s=>document.querySelector(s),main=$('main');
const esc=t=>String(t).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const still=matchMedia('(prefers-reduced-motion: reduce)');
const calm=()=>still.matches&&!document.documentElement.classList.contains('motion');
const up=t=>String(t).toLocaleUpperCase('es');

/* ---- colores por palo (rojo [alfajor], azul [sol], verde [mate], plateado [matas · tero], dorado [piezas · carpincho]) ---- */
const COL=[['rojo','#ff8462','#e93135','#981739'],['azul','#39dfff','#1678ee','#133aab'],['verde','#76ec78','#12ae63','#006248'],['plateado','#f5f8ff','#b8c4d9','#2f3a52'],['dorado','#fff7c4','#f2b629','#5c2e04']];
const SUIT_LABEL=['alfajor','sol uruguayo','mate','tero','carpincho'];
const SUIT_SVG=(()=>{
  const mk=(g,p)=>{const h=g.length,w=g[0].length;let r="";
    for(let y=0;y<h;y++){const row=g[y];for(let x=0;x<w;){const c=row[x];if(c==="."){x++;continue}
      let e=x+1;while(e<w&&row[e]===c)e++;r+="<rect x="+x+" y="+y+" width="+(e-x)+" height=1 fill=\""+p[c]+"\"/>";x=e}}
    return "<svg viewBox=\"0 0 "+w+" "+h+"\" shape-rendering=\"crispEdges\" aria-hidden=\"true\">"+r+"</svg>"};
  return [
    /* Alfajor: chocolate oscuro, galleta dorada y dulce de leche */
    mk(["................................","................................","................................","................................","................................","................................","..........ddddddddddd...........",".......dddbbbbbbbbbbbddd........",".....ddbblllllllllbbbbbbdd......","....dbllwwwwwwlllllllbbbbbd.....","...dbllwwwwwwwwlllllllbbdd......","..dbbllwwwwwwwwllllbbbbd........","..dbblllllllllllllkkmkkd........","..dbbbllllllllllllkmkkd.........","..dlbbbbblllllllllmkkkd.........","..dllbbbbbbbbbbbbbccccd.........","..dlllllbbbbbbbbbbgggggd........","..dsssssssssbbbbbbbccccd........","..dlllllllbbbbbbbbbccccd........","..dlllllllbbbbbbbbbccccd........","..dlllllllbbbbbbbbbkmkkkd.......","..dlllllllbbbbbbbbbbkkkmdd......","..dlllllllbbbbbbbbbbkkmkkkdd....","..dlllllllbbbbbbbbbbssssssssd...","...dllllllbbbbbbbbbbsssssssd....","....dlllllbbbbbbbbbbssssssd.....",".....dddllbbbbbbbbbbsssddd......","........ddddbbbbbbbdddd.........","............ddddddd.............","................................","................................","................................"],{"d":"#261006","s":"#4a210f","b":"#6e3418","l":"#994d26","w":"#d99a6c","k":"#f2d291","m":"#d4a759","c":"#bf6417","g":"#eb9834"}),
    /* Sol Uruguayo (Sol de Mayo): 16 rayos alternados y rostro dorado */
    mk(["................................","................................","...............dd...............","..........d...dlbd..............",".....d...dld..dlbd.d......d.....","....dld..dlbd.dlbddld....dld....",".....dldd.dlbddlbddld..ddld.....","......dlbd.dlbdlbddlbddlld......","......dllbddllblbddlbdllbd......",".......dllbbllddddlblllbd.dd....",".......ddllbddllllddllbd.dlld...",".....ddbblldlllwwllldbbddlbd....","....dllllbdldddwwdddbdlllbd.....",".....ddddldlwwwwwlllbdllbd......","...dddddddllwddwlddlbbdbddddd...","..dbbbbbbdlwwwwalllllbdlllllld..","..dlllllldlwbwlddllblbdbbbbbbd..","...dddddbdllwlllllllbbddddddd...","......dblldlllddddllbdldddd.....",".....dbllldllllaallbbdblllld....","....dblddbbdbbbllbbbdllbbdd.....","...dlld.dbllddbbbbddblldd.......","....dd.dblllblddddllbblld.......","......dblldblddblbllddblld......","......dllddblddbldbld.dbld......",".....dldd..dlddblddbld.ddld.....","....dld....dlddbld.dbld..dld....",".....d......d.dbld..dld...d.....","..............dbld...d..........","...............dd...............","................................","................................"],{"d":"#783800","a":"#c46800","b":"#f0980a","l":"#ffd726","w":"#fff6a6"}),
    /* Mate con bombilla: calabaza marrón, yerba verde, virola y bombilla plateadas */
    mk(["................................","...........................kk...","..........................kwwk..","........................kkwsssk.",".......................kwwsskk..","......................kksssk....",".....................kwwssk.....","...................kkwsssk......","............ddddddkwwsskk.......","..........ddgzygyzdsssk.........",".........dgyygzygwwssk..........","........kswwwsssssaaak..........",".......ksswwwsssssaaaak.........",".......ksswwwsssssaaaak.........",".......dkkkkkkkkkkkkkkd.........",".......dbbbbbbbbbmmmmmd.........","......dbbblllbbbbmmmmmmd........",".....dbbbllhhbbbbmmmmmmmd.......",".....dbbblhhhbbbbmmmmmmmd.......",".....dbbblhhhbbbbmmmmmmmd.......","....dbbbbllllbbbbmmmmmmmmd......","....dbbblllllbbbbmmmmmmmmd......",".....dbbbbbbbbbbbmmmmmmmd.......",".....dbbbbbbbbbbbmmmmmmmd.......","......dbbbbbbbbbbmmmmmmd........",".......ddbbbbbbbbmmmmdd.........",".........dbbbbbbmmmmd...........","..........kswwsssaak............",".........ksswwsssaaak...........",".........ksswwsssaaak...........","..........kkkkkkkkkk............","................................"],{"d":"#3d1b07","m":"#753a14","b":"#a35724","l":"#cc7b3d","h":"#f0b175","y":"#2e8a3c","g":"#68d65e","z":"#1c5c27","w":"#ffffff","s":"#cbd8e6","a":"#8ea0b5","k":"#2f3d4d"}),
    /* Tero (matas plateadas): copete negro, pechera negra, pico y patas rojas */
    mk(["................................","................................","................................","......kkkk......................",".........kkkk..kkkkk............","............kkkgggggk...........","...........kkggwwwgggk..........","..........kkwwwwwkkrggk.........","..........kwwwwwkrrwggkk........","..........kwwwwwwkwwgggrrrkk....","...........kwwwwwwkkwgrrrrk.....","...........kkwwwwkkwwkrrrrk.....","............kwwwwkkkwwkkkk......","............kwwwwkkkkk..........","...........kwwwwkkkkkk..........","..........kkwwwwkkkkkk..........","........kkbbgwwkkkkkkk..........",".......kbbggbggkkkkkkkk.........","......kbbbgggbbgkkkkkkk.........",".....kbbbbggggbbgkkkkk..........","....kdbbbbgggggbbgkkkk..........","...kddbbbbggggggbbgkk...........","..kkddbbbbbbbggggbggk...........","..kkkkkddbbbbbbggwwgk...........",".....kkkkkddbbbwwwwk............","........kkkkkwwwwwk.............","............kkrkkkrk............","............krk..krk............","............krk..krk............","...........krrk..krrk...........","..........krrkk..krrkk..........","................................"],{"k":"#181c24","w":"#ffffff","g":"#9ea7b4","b":"#7d6c5d","d":"#4f453e","r":"#e62e3d"}),
    /* Carpincho con corona (piezas doradas holográficas) */
    mk(["................................",".............d..d...............",".........d..dyyyd..d............","........dyd.dywwd.dyd...........","........dyydyyggdyyyd...........","........dyggrgggguggd...........","........dyggggggggggd...........","........doooooooooood...........",".......ddddddddddddddd..........",".....ddkkbllllllllbbbdd.........","....dkkkdblllllllllbbbbd........","....dkkdblllllllllllbbbbdd......",".....ddbbllllllllllllbbbbbd.....",".....dbbllllllllllllllbbbbbd....",".....dbbllllllldddlllllbbbbbd...",".....dbblllllldllldllllbbbbbd...",".....dbbbllllllbbbllllllsssssd..",".....dbbbllllllllllllllssssssd..",".....dbbbblllllllllllllssssddd..",".....dbbbblllllllllllllsssdddd..",".....dbbbbbllllllllllllssssddd..",".....dbbbbblllllllllllllsssssd..","......dbbbbbllllllllllssssssd...","......dbbbbblllllllllddssssd....","......dbbbbbbllllllbbdddddd.....",".....ddbbbbbbbbbbbbbbdd.........","....dbbbbbbbllllbbbbbbbd........","...dbbbbbbbbllllbbbbbbbbd.......","...dbbbbbbbbllllbbbbbbbbd.......","...dbbbbbbbbllllbbbbbbbbd.......","...dddddddddddddddddddddd.......","................................"],{"d":"#2e1507","k":"#4d2610","b":"#8f4e22","l":"#be773d","s":"#6e3816","y":"#fff066","w":"#ffffff","g":"#f5b800","o":"#b86900","r":"#e62e3d","u":"#2584f0"})
  ];
})();
function card(k,mu,cls,noPts){
  const s=C.suit(k),n=C.num(k),[name,l,c,d]=COL[s],hasMu=C.okCard(mu);
  const mc=hasMu&&s===C.suit(mu),pz=hasMu&&C.isP(k,mu),mt=s===3,su=s<3,pts=hasMu?C.ev(k,mu):null;
  const inner='<span class="rank" data-n="'+n+'">'+n+'</span><span class="slogo" aria-hidden="true">'+SUIT_SVG[s]+'</span>';
  return '<div class="card'+(s===4?' holo':mt?' mata':' suit')+(n>=10?' dd':'')+(mc?' mcolor':'')+(pz?' pieza':'')+(cls?' '+cls:'')+'" aria-label="'+n+' '+name+' ('+SUIT_LABEL[s]+')'+(pz?', pieza':mt?', mata':'')+(pts!==null?', '+pts+' de envido':'')+'" style="--light:'+l+';--base:'+c+';--dark:'+d+'">'+inner+(pts!==null&&!noPts?'<em>'+pts+' pts</em>':'')+'</div>';
}
const backCard=cls=>'<div class="card back'+(cls?' '+cls:'')+'" aria-label="Mazo"><span class="rank"></span></div>';

/* ---- fondo de siluetas uruguayas (del boceto) ---- */
const ICONS=[
["...........##...","..........##....",".........##.....","...########.....","..##########....",".###########....",".############...","##############..","##############..","##############..",".############...",".############...","..##########....","...########.....","....######......","...########....."],
[".......##.......","..#....##....#..","...#........#...","......####......","....########....","....########....","...##########...","##.##########.##","##.##########.##","...##########...","....########....","....########....","......####......","...#........#...","..#....##....#..",".......##......."],
["...#............","...###..........","...#####........","..########......","..##########....","..############..","..#############.",".##############.",".###############","################",".###############",".##############.","..###########...","...########.....","................","................"],
[".....######.....",".....######.....","....########....","......####......",".....######.....","....########....","....########....","....########....","....########....","....##....##....","....########....","....########....","....########....","....########....","....########....",".....######....."],
["......####......","....##....##....","..###......###..","..###......###..",".#............#.",".#.....##.....#.","#.....####.....#","#....######....#","#....######....#","#.....####.....#",".#............#.",".#............#.","..#....##....#..","..##...##...##..","....##....##....","......####......"],
[".................##.","................##..","...............##...",".......#########....","......##########....",".......########.....","....................",".....#.##.##.##.....",".....##########.....",".....##########.....",".....######.####....",".....#####.#####....","....#####.######....","....####.######.....","....##.######.#.....","....#.######.##.....","....##########......","....##########......",".....#########......",".....########......."]];
(()=>{const pat=document.createElement('div'),clr=document.createElement('div');pat.className='pat';clr.className='patclear';document.body.prepend(pat,clr)
 const cell=88,ch=72,W=cell*3,H=ch*2,k=2,px=2,c=document.createElement('canvas');c.width=W*k;c.height=H*k
 const g=c.getContext&&c.getContext('2d');if(!g||!c.toDataURL)return;g.fillStyle='#fff'
 const draw=(ic,x,y)=>{for(let r=0;r<ic.length;r++)for(let q=0;q<ic[r].length;q++)if(ic[r][q]==='#')g.fillRect((x+q*px)*k,(y+r*px)*k,px*k,px*k)}
 ICONS.forEach((ic,i)=>{const z=ic.length*px,row=i<3?0:1,x=(i%3)*cell+(row?cell/2:0)+(cell-z)/2,y=row*ch+(ch-z)/2;draw(ic,x,y);if(x+z>W)draw(ic,x-W,y)})
 let u='';try{u=c.toDataURL()}catch(e){return}pat.style.setProperty('--tile','url('+u+')');pat.style.setProperty('--pw',W+'px');pat.style.setProperty('--ph',H+'px')})();
const tint=s=>{const p=$('.pat');if(p)p.style.setProperty('--tint',COL[s][1])};

/* ---- dibujo sin parpadeo: solo cambia lo que cambió ---- */
const cache=new Map();
const put=(el,h)=>{if(el&&cache.get(el)!==h){cache.set(el,h);el.innerHTML=h;return true}return false};
const txt=(el,t)=>{t=String(t);if(el&&el.textContent!==t)el.textContent=t};

/* ---- lugares alrededor de la mesa, vistos desde tu lugar (k=0 sos vos, abajo) ---- */
const OPS={2:[null,[50,14]],4:[null,[89,40],[50,14],[11,40]],6:[null,[89,44],[71,25],[50,13],[29,25],[11,44]]};
function tablePos(k,N){
  const a=(90-k*360/N)*Math.PI/180,rx=N===6?19:N===4?22:0,ry=N===6?9:8.5,cy=N===6?40:38;
  return [50+rx*Math.cos(a),cy+ry*Math.sin(a),N===2?(k?4:-5):[-5,9,-3,12,4,-10][k%6]];
}

/* ---- estado de la pantalla ---- */
let seq=null,rest=null,seqKey='',lastTk='',decAt={},decTimer={},gatherKey='',intro=null,introKey='',dropKey='',dropUntil=0,skipT=0,selected=-1,fromRect=null,envMenu=false,foldArm=0,stopArm=0,leaveArm=0,restartArm=0,tmpMsg=null,tmpUntil=0,prevV=null,lastKey='',dealKey='',bubbles={};
let inviteAt=0,menuOpen=false,menuMode='menu',toastT=0;
const TAG={};
function toast(t){let el=$('.toast');if(!el){el=document.createElement('div');el.className='toast';el.setAttribute('role','status');main.append(el)}el.textContent=t;clearTimeout(toastT);toastT=setTimeout(()=>el.remove(),4200)}
function say(t,ms){tmpMsg=t;tmpUntil=Date.now()+(ms||1600);draw();setTimeout(draw,(ms||1600)+20)}

const ROUND_MS=2000;
/* ---- arranque de cada mano: mazo y reparto de a una ---- */
const ddl=(io,t)=>((t-(Date.now()-io.t0))/1000).toFixed(3)+'s';

/* ---- vista derivada del motor ---- */
function view(){
  const S=R.state(),s=S.s,g=S.g;
  if(S.mode!=='live'||!s||!s.started||!g)return {S,home:true};
  const st=g.live,N=g.ctx.N,inG=g.ctx.p.includes(S.me),anchor=inG?g.ctx.seat[S.me]:0;
  const rel=id=>(g.ctx.seat[id]-anchor+N)%N,myT=g.ctx.T(g.ctx.p[anchor]);
  // durante la pausa y hasta que empiece a mezclar se sigue viendo la mano terminada
  const show=(st.phase==='sh'&&st.k===0&&g.prev&&g.prev.over)?g.prev:(st.phase==='play'||st.phase==='show'||!g.prev?st:null)||st;
  const dealing=st.phase==='sh'&&!(st.k===0&&g.prev&&g.prev.over)||st.phase==='rl';
  const io=intro&&intro.dk===g.ctx.key+'|'+st.h&&show===st?intro:null;
  return {S,s,g,st,show,N,inG,anchor,rel,myT,dealing,io,K:show===st?(S.K&&S.K.cs?S.K:null):(S.Kp&&S.Kp.cs?S.Kp:null),Kerr:S.K==='err'};
}

/* ---- textos ---- */
const who=(v,id)=>id===v.S.me?'VOS':up(R.name(id));
const solo=v=>v.N===2&&v.inG;
const teamUp=(v,t)=>t===v.myT?(solo(v)?'VOS':'NOSOTROS'):v.N===2?up(R.name(v.g.ctx.p.find(id=>v.g.ctx.T(id)===t))):'ELLOS';
function resultLine(v,r){
  if(!r)return '';const out=[];
  if(r.w!==null){const mine=r.w===v.myT,o=solo(v),sp=v.N===2&&!v.inG;
    out.push((mine?(o?'¡GANASTE LA MANO!':sp?'GANÓ '+teamUp(v,r.w):'¡GANAMOS LA MANO!'):(v.N===2?'GANÓ ':'GANARON ')+teamUp(v,r.w))+' +'+r.p
      +(r.why==='no'?(mine?(v.N===2?' · NO QUISO':' · NO QUISIERON'):(o?' · NO QUISISTE':' · NO QUISIMOS')):r.why==='mazo'?(mine?(v.N===2?' · SE FUE AL MAZO':' · SE FUERON AL MAZO'):(o?' · TE FUISTE AL MAZO':' · NOS FUIMOS AL MAZO')):''))}
  if(r.ew!==null)out.push(({envido:'ENVIDO',flor:'FLOR',contra:'CONTRAFLOR'}[r.ek]||'ENVIDO')+' +'+r.ep+' PARA '+teamUp(v,r.ew)+(r.eok?'':' (NO MOSTRÓ)'));
  return out.join(' · ');
}
function statusText(v,L){
  const {g,st,show,S}=v,me=S.me;
  if(tmpMsg&&Date.now()<tmpUntil)return tmpMsg;
  if(g.winner!==null){const t=g.tot,w=g.winner;return (w===v.myT?(v.N===2&&v.inG?'¡GANASTE LA PARTIDA!':'¡GANAMOS LA PARTIDA!'):'PERDIMOS LA PARTIDA')+' · '+t[w]+' A '+t[1-w]}
  if(st.bad)return 'ALGO FALLÓ · SALGAN Y VUELVAN A SENTARSE';
  if(show!==st){const r=g.res[show.h];return resultLine(v,r)||'MANO TERMINADA'}
  if(v.dealing){const a=st.actor,wk=v.g.ctx.key+'|'+st.h+'|'+st.phase+'|'+a;if(dealWait.k!==wk){dealWait={k:wk,t:Date.now()};setTimeout(draw,1300)}
    if(st.h===1&&a&&a!==v.S.me&&!R.isCpu(a)&&Date.now()-dealWait.t>1200)return 'ESPERANDO QUE '+up(R.name(a))+' TOQUE JUGAR';
    return st.phase==='sh'?'MEZCLANDO…':'REPARTIENDO…'}
  if(v.io)return 'REPARTIENDO…';
  if(v.inG&&!v.K)return v.Kerr?'NO PUDE ABRIR TUS CARTAS':'ABRIENDO TUS CARTAS…';
  if(selected>=0&&L.play)return 'TOCÁ DE NUEVO PARA JUGAR';
  if(L.mustFlor)return (st.pend?who(v,st.pend.by)+' CANTÓ '+up(K0.LV[st.pend.lv])+' · ':'')+'TENÉS FLOR · CANTALA';
  if(v.clear&&!st.pend&&!(st.env&&/pend|decl/.test(st.env.state))){const n=Math.min(3,(st.rounds||[]).length)+'ª RONDA';return st.actor===me?n+' · SALÍS VOS':n+' · SALE '+who(v,st.actor)}
  const e=st.env,act=st.actor;
  if(st.phase==='show')return who(v,e.who)+' MUESTRA LOS TANTOS';
  if(e&&e.state==='pend'){const last=up(K0.EN[e.chain[e.chain.length-1]]);
    if(act===me)return who(v,e.by)+' CANTÓ '+last;
    return (e.by===me?'CANTASTE ':who(v,e.by)+' CANTÓ ')+last+' · CONTESTA '+who(v,act)}
  if(e&&e.state==='fpend')return act===me?who(v,e.by)+' CANTÓ FLOR':(e.by===me?'CANTASTE FLOR':who(v,e.by)+' CANTÓ FLOR')+' · CONTESTA '+who(v,act);
  if(e&&e.state==='decl')return 'DICIENDO LOS TANTOS';
  if(st.pend){const c=up(K0.LV[st.pend.lv]);return act===me?who(v,st.pend.by)+' CANTÓ '+c:(st.pend.by===me?'CANTASTE '+c:who(v,st.pend.by)+' CANTÓ '+c)+' · CONTESTA '+who(v,act)}
  if(act===me){let t=st.rounds.length===1&&!Object.keys(st.rounds[0].c).length?'SOS MANO · TU TURNO':'TU TURNO';
    return t}
  return 'JUEGA '+up(R.name(act));
}

/* ---- botones de abajo ---- */
const BTN=(l,fn,o)=>({l,fn,...o});
function buttons(v,L){
  const A=R.act,st=v.st,g=v.g;
  if(!v.inG)return [];
  if(g.winner!==null)return [BTN('Volver a empezar',()=>A.rematch(),{go:1}),BTN('Armar otra partida',()=>A.stop())];
  if(v.show!==st)return L.next?[BTN('Siguiente mano',()=>A.nextHand(),{go:1})]:[BTN('Esperando…',null,{off:1})];
  if(v.dealing||v.io)return [BTN('Envido',null,{off:1}),BTN('Truco',null,{off:1}),BTN('Al mazo',null,{off:1})];
  const tv=k=>{const b=v.K&&R.teamBest(v.K,st,k);return b&&Number.isFinite(b.v)?' ('+b.v+')':''},EV='Envido'+tv('envido'),ofv=v.K&&Array.isArray(v.K.cs)?C.florOf(v.K.cs,st.mu):null,FL='Flor'+(ofv!==null?' ('+ofv+')':'');
  const envOpts=(list,back)=>[...list.map(c=>BTN({e:'Envido',r:'Real env.',f:'Falta env.'}[c],()=>{envMenu=false;A.envCall(c)})),BTN('‹',()=>{envMenu=false;draw()},{back})];
  if(L.answer==='flor')return L.contra?[BTN('Contraflor',()=>A.envAns('contra')),BTN('Me achico',()=>A.envAns('achico'))]:[BTN('Son buenas',null,{off:1})];
  if(L.answer==='envido'){
    if(L.flor)return [BTN(FL,()=>A.florCall(),{go:1})];
    if(envMenu&&L.envUp.length)return envOpts(L.envUp);
    return [BTN('Quiero'+tv('envido'),()=>A.envAns('eq'),{go:1}),BTN('No quiero',()=>A.envAns('enq'),{arm:1}),BTN('Más',()=>{envMenu=true;draw()},{off:!L.envUp.length})];
  }
  if(L.mustFlor)return [BTN(FL,()=>A.florCall(),{go:1})];
  if(L.answer==='truco'){
    if(envMenu&&L.env.length)return envOpts(L.env);
    const b=[BTN('Quiero',()=>A.answer(true),{go:1}),BTN('No quiero',()=>A.answer(false),{arm:1})];
    if(L.call)b.push(BTN(K0.CAP[L.call]==='Vale cuatro'?'Vale 4':K0.CAP[L.call],()=>A.sing(L.call)));
    if(L.flor)b.push(BTN(FL,()=>A.florCall()));else if(L.env.length)b.push(BTN(EV,()=>{envMenu=true;draw()}));
    return b;
  }
  if(envMenu&&L.env.length)return envOpts(L.env);
  const lv=st.pts<4?st.pts+1:0;
  return [
    L.flor?BTN(FL,()=>A.florCall()):BTN(L.env.length?EV:'Envido',()=>{envMenu=true;draw()},{off:!L.env.length}),
    BTN(lv?(lv===4?'Vale 4':K0.CAP[lv]):'Vale 4 ✓',()=>A.sing(L.call),{off:!L.call}),
    BTN(Date.now()<foldArm?'¿Seguro?':'Al mazo',()=>{if(Date.now()<foldArm){foldArm=0;A.fold()}else{foldArm=Date.now()+3000;draw();setTimeout(draw,3050)}},{off:!L.fold,arm:Date.now()<foldArm})];
}
let BF=[];
function drawFooter(list,busy){
  const sig=list.map(b=>b.l+'|'+(!b.fn||b.off||busy?1:0)+(b.go?'g':'')+(b.arm?'a':'')).join('/');
  BF=list;if(put($('footer'),list.map((b,i)=>'<button type=button data-i='+i+(!b.fn||b.off||busy?' disabled':'')+' class="'+(b.go?'go':b.arm?'arm':'')+'">'+esc(b.l)+'</button>').join('')+'<!--'+sig+'-->'))return;
}
$('footer').addEventListener('click',e=>{const b=e.target.closest('button');if(!b||b.disabled)return;const x=BF[+b.dataset.i];if(x&&x.fn)x.fn()});

/* ---- dibujar la mesa ---- */
function drawTable(v){
  const {g,st,show,N,S,rel,myT}=v,me=S.me,L=R.legal(),T=id=>g.ctx.T(id);
  main.classList.remove('athome');main.classList.toggle('n6',N===6);main.classList.toggle('n4',N===4);
  main.classList.toggle('finished',show!==st||g.winner!==null);
  const mu=C.okCard(show.mu)&&(show.phase==='play'||show.phase==='show'||show.over)?show.mu:null;
  // encabezado
  const hk=g.ctx.key+'|'+show.h,inSeq=seq&&seq.key===hk,dt=inSeq?seq.disp:g.tot,live=show===st&&!show.over;
  const tk=live&&st.pend?up(K0.CAP[st.pend.lv])+'?':live&&st.pts>1?up(K0.CAP[st.pts])+' '+st.pts:'MANO '+show.h;
  const tkc=live&&st.pend?' tk ask':live&&st.pts>1?' tk':'';
  put($('header'),'<div>NOS <b>'+dt[myT]+'</b></div><section role=button tabindex=0 aria-label="Abrir el menú">ReTruco<small class="'+tkc.trim()+'">'+esc(tk)+'</small></section><div><b>'+dt[1-myT]+'</b> ELLOS</div>');
  if(live&&st.pts>1&&lastTk&&lastTk!==hk+'|'+st.pts&&lastTk.startsWith(hk+'|'))pop($('header section small'));
  lastTk=live?hk+'|'+(st.pend?'p':st.pts):'';
  // fichas pendientes: el envido o la flor ganados quedan abajo del equipo hasta el final de la mano
  if(!inSeq){const e=live?st.env:null,ch=['',''];
    if(e&&e.state==='done'&&e.pts)ch[e.w===myT?0:1]='<span class="chip env">'+({envido:'ENVIDO',flor:'FLOR',contra:'C.FLOR'}[e.kind]||'ENVIDO')+' '+e.pts+'</span>';
    put($('.pend .pl'),ch[0]);put($('.pend .pr'),ch[1])}
  // mazo (ya no hay muestra: el holográfico es fijo)
  const deck=$('.deck'),io=v.io;deck.classList.toggle('mixing',(v.dealing||!!(io&&io.mixing))&&!calm());deck.classList.toggle('drop',dropUntil>Date.now()&&!calm());
  put(deck,'<div class=dstack>'+backCard('base')+backCard('top')+'</div>MAZO');
  // rondas
  const rs=show.rounds||[];let ti=rs.length-1,clear=false;
  if(ti>0&&!Object.keys(rs[ti].c).length){const dk=g.ctx.key+'|'+show.h+'|'+(ti-1),now=Date.now();
    if(!(dk in decAt))decAt[dk]=prevV&&!prevV.home?now:now-ROUND_MS;
    const left=decAt[dk]+ROUND_MS-now;
    if(show!==st||show.over||left>0){ti--;if(left>0&&!decTimer[dk])decTimer[dk]=setTimeout(draw,left+30)}else clear=true}
  const won=[0,0];rs.forEach(r=>{if(r.w===0||r.w===1)won[r.w===myT?0:1]++});
  put($('.score'),(rs.length?Math.min(3,rs.length)+'ª RONDA':'RONDA')+'<div><b>'+won[0]+'</b> – <b>'+won[1]+'</b></div>'+(show.pts>1?'<div class=vale>VALE '+show.pts+'</div>':''));
  // los demás
  const dkNow=g.ctx.key+'|'+st.h,preDeal=!io&&!calm()&&prevV&&show===st&&st.phase==='play'&&g.winner===null&&dkNow!==introKey&&!Object.values(st.used||{}).some(x=>x.length);
  const ops=OPS[N]||OPS[2],turnId=show===st&&!v.dealing&&!v.io&&g.winner===null?st.actor:null;
  const callerId=show===st&&st.env&&(st.env.state==='pend'||st.env.state==='fpend')?st.env.by:show===st&&st.pend?st.pend.by:null;
  let oh='';
  // tantos mostrados al final de la mano: solo las cartas que forman el envido o la flor
  const se=show.env&&show.env.shown&&(show.phase==='show'||show.over)?show.env:null;
  const shownHtml=se?(()=>{const env=se.kind==='envido',pk=env?C.envPick(se.shown,show.mu):null,cs=env?pk.use:se.shown,val=env?pk.v:C.florOf(se.shown,show.mu);
    return cs.map(c=>card(c,show.mu,'shown',true)).join('')+'<b class="tv'+(se.showOk?'':' bad')+'">'+(se.showOk?val:'NO')+'</b>'})():'';
  for(const id of g.ctx.p){const k=rel(id);if(!k)continue;const [x,y]=ops[k],ally=T(id)===myT,d=preDeal?0:show.phase==='play'||show.phase==='show'||show.over?3-(show.used[id]||[]).length:0;
    const tags=[];if(show.mano===id)tags.push('MANO');if(show.dealer===id)tags.push('REPARTE');
    const pc=!preDeal&&ally&&v.K&&Array.isArray(v.K.team[id])?v.K.team[id]:null;
    const dd=j=>io&&io.dl[id]?' style="--dd:'+ddl(io,io.dl[id][j])+'"':'';
    const cards=pc?[0,1,2].filter(i=>!(show.used[id]||[]).includes(i)).map((i,j)=>card(pc[i],mu,io?'deal':'',true).replace(' style="',dd(j)?' style="--dd:'+ddl(io,io.dl[id][j])+';':' style="')).join(''):Array.from({length:d},(_,j)=>'<span class="mb'+(io?' deal':'')+'"'+dd(j)+'></span>').join('');
    const cards2=se&&se.who===id?shownHtml:cards;
    oh+='<div class=op style="left:'+x+'%;top:'+y+'%" data-seat="'+esc(id)+'"><span class="tag '+(ally?'ally':'foe')+(turnId===id?' turn':'')+(callerId===id?' caller':'')+(R.away(id)?' away':'')+'"><span>'+esc(up(R.name(id)))+'</span>'+(tags.length?'<small>'+tags.join(' ')+'</small>':'')+'</span><div class="mini'+(se&&se.who===id?' showt':'')+'">'+cards2+'</div></div>'}
  put($('.ops'),oh);
  // cartas de la ronda en la mesa
  const R0=rs[ti],tb=[];
  // la carta que va ganando la ronda, y de qué equipo es; al definirse, a quién fue
  const mark={};
  if(R0){const ent=Object.entries(R0.c),top=Math.max(...ent.map(([,x])=>C.power(x.c,mu)));
    const best=ent.filter(([,x])=>C.power(x.c,mu)===top).map(([id])=>id),bt=new Set(best.map(id=>T(id))),tw=t=>t===myT?'NOS':'ELLOS';
    if(R0.w!==undefined){if(R0.w==='parda')best.forEach(id=>mark[id]=['lead parda','PARDA']);else if(R0.wp)mark[R0.wp]=['lead '+(R0.w===myT?'nos':'ellos'),'GANA '+tw(R0.w)]}
    else if(ent.length>=2){if(bt.size>1)best.forEach(id=>mark[id]=['ahead tie','EMPATA']);else mark[best[0]]=['ahead '+(T(best[0])===myT?'nos':'ellos'),'VA '+tw(T(best[0]))]}}
  if(R0)for(const [id,x] of Object.entries(R0.c)){const [px,py,r]=tablePos(rel(id),N),m=mark[id];
    tb.push({id,k:show.h+'|'+ti+'|'+id,h:card(x.c,mu,m?m[0]:'').replace(' aria-label=',m?' data-tag="'+m[1]+'" aria-label=':' aria-label=').replace('style="','style="left:'+px.toFixed(1)+'%;top:'+py.toFixed(1)+'%;--r:'+r+'deg;')})}
  const tbl=$('.tbl'),before=new Set([...tbl.children].map(c=>c.dataset.k));
  if(put(tbl,tb.map(c=>c.h.replace('<div class="card','<div data-k="'+c.k+'" data-id="'+esc(c.id)+'" class="card')).join(''))){
    const fresh=tb.filter(c=>!before.has(c.k));
    if(prevV&&!prevV.home&&prevV.g.ctx.key===g.ctx.key&&fresh.length&&fresh.length<=2&&!calm())for(const c of fresh)fly(tbl.querySelector('[data-k="'+CSS.escape(c.k)+'"]'),c.id,v);
  }
  // rondas anteriores en montones a los costados
  const piles=rs.slice(0,ti).map((r,i)=>{const ids=Object.keys(r.c);if(r.w!=='parda'&&r.wp){ids.splice(ids.indexOf(r.wp),1);ids.push(r.wp)}
    const mineW=r.w===myT,team=r.w==='parda'?'#b8c3ff':mineW?'#61efff':'#ff8984',w=N===6?['22%','-6.4%']:N===4?['30%','-11%']:['34%','-6%'];
    return '<div class="history'+(i?' r':'')+'" style="--team:'+team+';color:'+team+';--pw:'+w[0]+';--pm:'+w[1]+'"><strong>'+(i+1)+'ª RONDA</strong><div class=pile>'+ids.map(id=>card(r.c[id].c,mu,id===r.wp&&r.w!=='parda'?'won':'',true).replace('<div class="card','<div data-k="'+show.h+'|'+i+'|'+esc(id)+'" class="card')).join('')+'</div>'+(r.w==='parda'?'PARDA':mineW?'NUESTRA':'DE ELLOS')+'</div>'}).join('');
  put($('.hist'),piles);
  // tu mano
  const hd=$('.hand');let hh='';
  const myUsed=v.inG?(show.used[me]||[]):[],can=L.play&&!S.busy;
  if(preDeal){}
  else if(v.inG&&v.K&&(show.phase==='play'||show.phase==='show'||show.over)){
    const left=[0,1,2].filter(i=>!myUsed.includes(i));if(!left.includes(selected))selected=-1;
    const dk=g.ctx.key+'|'+show.h,isDeal=dealKey!==dk&&show===st&&!myUsed.length;if(isDeal)dealKey=dk;const hio=io&&io.dl[me];
    hh=left.map((i,j)=>card(v.K.cs[i],mu,[hio?'dealt':isDeal&&!calm()?'deal':'',can&&!io?'playable':'wait',selected===i?'selected':''].filter(Boolean).join(' ')).replace('<div class="card','<div tabindex=0 role=button data-s="'+i+'" class="card').replace('style="','style="--dd:'+(hio?ddl(io,hio[j]):(isDeal?j*.14:0)+'s')+';')).join('');
    if(isDeal&&!io&&prevV&&!calm())setTimeout(()=>{for(const m of document.querySelectorAll('.mini')){[...m.children].forEach((c,i)=>{c.classList.add('deal');c.style.setProperty('--dd',(.1+i*.14)+'s')})}},0);
    if(isDeal&&!io&&mu!==null)tint(C.suit(mu));
  }else if(!v.inG&&(show.phase==='play'||show.phase==='show')){
    const a=g.ctx.p[v.anchor],ad=io&&io.dl[a];hh=Array.from({length:3-(show.used[a]||[]).length},(_,j)=>'<span class="mb'+(ad?' deal':'')+'" style="width:16%'+(ad?';--dd:'+ddl(io,ad[j]):'')+'"></span>').join('');
  }
  if(se&&rel(se.who)===0)hh='<div class="mini showt">'+shownHtml+'</div>';
  hd.className='row hand n'+(v.inG?Math.max(1,3-myUsed.length):3)+(ti>0?' hl':'')+(v.inG?'':' spect');
  put(hd,hh);
  // estado y botones
  v.clear=clear;const stt=statusText(v,L);txt($('.status span'),stt);$('.status').classList.toggle('mine',!!(L.play||L.answer));
  drawFooter(buttons(v,L),S.busy);
  // burbujas
  const now=Date.now(),bh=[];
  for(const [id,b] of Object.entries(bubbles)){if(b.until<now||!g.ctx.p.includes(id))continue;const k=rel(id);let pos;
    if(!k)pos='left:50%;top:calc(56% - .5cqw);translate:-50% -50%';
    else{const [x,y]=ops[k];pos='left:'+Math.min(84,Math.max(16,x))+'%;top:'+(y<30?y+9:y-9)+'%;translate:-50% -50%'}
    bh.push([id+'|'+b.at,'<span class="bubble'+(b.c?' c'+b.c:'')+(k&&ops[k][1]<30?' dn':'')+'" style="'+pos+';right:auto">'+esc(b.t)+'</span>'])}
  keyed($('#bubbles'),bh);
  $('.status').style.visibility=bubbles[me]&&bubbles[me].until>now?'hidden':'';
  // espectador
  put($('.spectn'),v.inG?'':'<p class=spect-note>Estás mirando la partida</p>');
}
function keyed(el,items){const want=new Map(items);[...el.children].forEach(c=>{if(!want.has(c.dataset.k))c.remove();else want.delete(c.dataset.k)});
  for(const [k,h] of want){const w=document.createElement('div');w.innerHTML=h;const n=w.firstElementChild;n.dataset.k=k;el.append(n)}}

/* ---- pantalla para armar la mesa ---- */
let homeArmed=0;
function drawHome(S){
  main.classList.add('athome');main.classList.remove('finished');
  const s=S.s,me=S.me,live=S.mode==='live'&&S.fresh&&s;
  const want=s?s.want:2,isHost=s&&s.host&&s.host[0]===me,canSize=live&&S.canPlay&&me&&(isHost||!s.host);
  const myPos=s?s.myPos:-1,myT=myPos>=0?myPos%2:0,lab=myPos>=0?['NOSOTROS','ELLOS']:['EQUIPO 1','EQUIPO 2'];
  const seated=myPos>=0,full=!!(s&&s.full),P=window.P2P;
  const ARROW='<svg viewBox="0 0 9 7" shape-rendering="crispEdges" aria-hidden="true"><path d="M0 2h5V0l4 3.5L5 7V5H0z" fill="currentColor"/></svg>';
  const canSwap=t=>!!(live&&S.canPlay&&seated&&s.slots.some((x,i)=>!x&&i%2===t));
  /* cada jugador es una fila; la tuya lleva tu nombre y una flecha hacia el otro equipo */
  const rows=t=>Array.from({length:want},(_,i)=>i).filter(i=>i%2===t).map(i=>{const x=s&&s.slots[i];
    if(!x)return '<li class="seat empty"><span>libre</span></li>';
    const id=x[0],cpu=R.isCpu(id),you=id===me,mine=cpu&&R.docOf(id).host===me;
    const nm=you?((P&&P.myName&&P.myName())||'Vos'):R.name(id);
    return '<li class="seat '+(you?'you':cpu?'cpu':'')+(R.away(id)?' away':'')+'"><span>'+esc(nm)+(cpu?' <small>CPU</small>':R.away(id)?' <small>ausente</small>':'')+'</span>'
      +(you&&canSwap(1-t)?'<button type=button class="swapa '+(t===0?'right':'left')+'" data-team aria-label="Pasarme al otro equipo" title="Cambiar de equipo">'+ARROW+'</button>':'')
      +(mine&&live&&S.canPlay?'<button type=button data-rm="'+esc(id)+'" aria-label="Sacar a '+esc(R.name(id))+'">✕</button>':'')+'</li>'}).join('');
  const col=t=>'<div class=team><strong class='+((seated?t===myT:t===0)?'nos':'ellos')+'>EQUIPO '+(t+1)+'</strong><ul>'+rows(t)+'</ul></div>';
  const filled=s?s.slots.filter(Boolean).length:0,miss=want-filled,spec=!!(P&&P.spectator&&P.spectator());
  let note='';
  if(S.mode==='connecting'||(S.mode==='live'&&!S.fresh))note='Conectando…';
  else if(S.mode==='nodb'||!S.canPlay)note=S.why;
  else if(!seated)note=spec?'Estás mirando':full?'Mesa completa':'';
  else if(miss>0)note=miss===1?'Falta 1 jugador':'Faltan '+miss+' jugadores';
  const chip=live&&S.canPlay&&P&&P.code()?'<button type=button class=roomchip data-invite aria-label="Copiar el link de la mesa"><b>'+esc(P.code())+'</b><span>'+(Date.now()<inviteAt?'¡link copiado!':(P.isPublic()?'pública':'privada')+' · tocá para invitar')+'</span></button>':'';
  const sizes=canSize?'<div class=sizes role=group aria-label="Tamaño de la mesa">'+[2,4,6].map(n=>'<button type=button data-size='+n+' aria-pressed='+(n===want)+'>'+n/2+' vs '+n/2+'</button>').join('')+'</div>'
    :'<div class=sizelbl>'+want/2+' VS '+want/2+'</div>';
  put($('.home'),'<div class=logo aria-label="ReTruco"><b>Re</b>Truco</div>'+chip
   +'<div class=hpanel>'+sizes+'<div class=teams>'+col(0)+col(1)+'</div>'
   +(live&&S.canPlay&&s&&s.slots.some(x=>!x)?'<button type=button class=fillcpu data-fill>+ completar con CPU</button>':'')+'</div>'
   +'<div class=hfoot><button type=button class=play data-play'+(full&&seated&&!S.busy?'':' disabled')+'>Jugar</button><p class="'+(S.mode==='nodb'||!S.canPlay?'why':'')+'">'+esc(note||'\u00a0')+'</p>'
   +(live&&!seated&&spec?'<button type=button class=tiny data-take'+(full?' disabled':'')+'>Sentarme a jugar</button>':'')
   +(live?'<button type=button class=tiny data-leave>'+(Date.now()<leaveArm?'Tocá de nuevo para salir':'Salir de la mesa')+'</button>':'')+'</div>');
}
$('.home').addEventListener('click',e=>{
  const t=e.target.closest('button');if(!t||t.disabled)return;const d=t.dataset,A=R.act;
  if(d.size)A.setSize(+d.size);
  else if(d.cpu)A.addCpu(+d.cpu);
  else if(d.team!==undefined)A.switchTeam();
  else if(d.take!==undefined)A.takeSeat();
  else if(d.rm)A.removeSeat(d.rm);
  else if(d.fill!==undefined)A.fillCpu();
  else if(d.play!==undefined)A.start();
  else if(d.invite!==undefined){window.P2P.share().then(k=>{if(k){inviteAt=Date.now()+2500;draw();setTimeout(draw,2550)}})}
  else if(d.leave!==undefined){if(Date.now()<leaveArm){leaveArm=0;A.leave()}else{leaveArm=Date.now()+3000;draw();setTimeout(draw,3050)}}
});

/* ---- pantalla de reglas al empezar ---- */
const HOWTO=[['Mazo','las cartas de color van del 1 al 10, hay 4 matas plateadas (tero) del 11 al 14 y 5 piezas doradas (carpincho) del 15 al 19.'],
 ['Rondas','manos de 3 cartas. En cada ronda gana la carta más alta, y ganás la mano con 2 de 3.'],
 ['Truco','subí lo que vale la mano a 2, 3 o 4 puntos.'],
 ['Envido','cuentan tus 2 mejores cartas. Dos del mismo color (o dos teros) suman 20 más sus puntos: por ejemplo, el 4 (7) y el 3 (6) rojos son 33.'],
 ['Flor','tres del mismo color (o tres teros), una pieza y dos del mismo color, o dos piezas y cualquier otra carta.']];
let dealWait={k:'',t:0},howSeen=new Set(),howForced=false,howShowKey=null;
const hkOf=g=>'rt_howto_'+g.ctx.key;
function howDone(g){if(howSeen.has(g.ctx.key))return true;try{return localStorage.getItem(hkOf(g))==='1'}catch(e){return false}}
const howEl=(()=>{const d=document.createElement('div');d.className='howto';d.hidden=true;
  const MU=34,cd=k=>card(k,MU,'',true),row=s=>'<div class="hrow r'+s+'">'+Array.from({length:10},(_,n)=>cd(s*10+n)).join('')+'</div>';
  d.innerHTML='<div class=hscroll><h2>CÓMO SE JUEGA</h2><div class=hdeck><div class=hcols>'+row(2)+row(1)+row(0)+'</div><div class=hcap>1 AL 10 · ALFAJOR, SOL Y MATE</div><div class=hmata>'+[30,31,32,33].map(cd).join('')+'</div><div class=hcap>MATAS · TERO (11 AL 14)</div><div class=hholo>'+[34,35,36,37,38].map(cd).join('')+'</div><div class=hcap>PIEZAS · CARPINCHO (15 AL 19)</div></div>'
   +'<ol>'+HOWTO.map(([b,t])=>'<li><b>'+esc(b)+':</b> '+esc(t)+'</li>').join('')+'</ol></div>'
   +'<div class=hfoot><span>PRIMERO A '+K0.GOAL+'</span><button type=button>JUGAR</button></div>';
  d.querySelector('.hfoot button').onclick=()=>{d.hidden=true;howForced=false;const v=prevV;if(v&&!v.home){howSeen.add(v.g.ctx.key);try{localStorage.setItem(hkOf(v.g),'1')}catch(e){}}draw();R.setHold(HOLD,true)};
  main.append(d);return d})();
function howNeeded(v){if(howForced)return true;if(!v||v.home||!v.inG||v.g.winner!==null)return false;if(howDone(v.g))return false;
  if(howShowKey===v.g.ctx.key)return true;const st=v.st;
  const need=st.h===1&&!Object.values(st.used||{}).some(x=>x.length);if(need)howShowKey=v.g.ctx.key;return need}
// mientras la pantalla de reglas del inicio está abierta, este teléfono no mezcla ni reparte, así nadie arranca antes
const HOLD=(g,st)=>!howForced&&!howEl.hidden&&st.h===1&&howShowKey===g.ctx.key;R.setHold(HOLD);

/* ---- menú de la partida ---- */
const dev=$('.dev');
function drawMenu(v){
  if(dev.hidden)return;const S=R.state(),A=R.act;
  if(menuMode==='rules'){put(dev,'<div class=top><button type=button data-m=menu>‹ Menú</button><b>Reglas</b><button type=button data-close aria-label="Cerrar">✕</button></div><ul>'+RULES.map(r=>'<li>'+esc(r)+'</li>').join('')+'</ul>');return}
  const inG=v&&!v.home&&v.inG,sure=(t,on)=>Date.now()<t?on:null;
  put(dev,'<div class=top><b>Menú</b><button type=button data-close aria-label="Cerrar">✕</button></div>'
   +(S.reactOk&&S.canPlay?'<div class=reacts>'+K0.REACTS.map((r,i)=>'<button type=button data-r='+i+'>'+esc(r)+'</button>').join('')+'</div>':'')
   +'<div class=mrow><button type=button data-a=howto>Cómo se juega</button><button type=button data-m=rules>Reglas</button></div>'
   +'<div class="mlist acts">'
   +(inG?'<button type=button data-a=restart class="'+(Date.now()<restartArm?'warn':'')+'">'+(Date.now()<restartArm?'Tocá de nuevo: reinicia para todos':'Volver a empezar')+'</button>'
        +'<button type=button data-a=home class="'+(Date.now()<stopArm?'warn':'')+'">'+(Date.now()<stopArm?'Tocá de nuevo: vuelve para todos':'Volver a la mesa')+'</button>':'')
   +(S.s&&S.s.myPos>=0?'<button type=button data-a=leave class="out '+(Date.now()<leaveArm?'warn':'')+'">'+(Date.now()<leaveArm?'Tocá de nuevo para salir':'Salir de la mesa')+'</button>':'')+'</div>'
   +(still.matches?'<label><input type=checkbox'+(document.documentElement.classList.contains('motion')?' checked':'')+'> Tu teléfono pide reducir movimiento. Mostrar las animaciones igual</label>':''));
}
const openMenu=()=>{dev.hidden=!dev.hidden;menuMode='menu';cache.delete(dev);drawMenu(prevV)};
$('header').addEventListener('click',e=>{if(e.target.closest('section'))openMenu()});
$('header').addEventListener('keydown',e=>{if(e.target.closest('section')&&['Enter',' '].includes(e.key)){e.preventDefault();openMenu()}});
dev.addEventListener('click',e=>{
  const t=e.target.closest('button');if(!t)return;const d=t.dataset,A=R.act;
  if(d.close!==undefined){dev.hidden=true;return}
  if(d.m){menuMode=d.m;drawMenu(prevV);return}
  if(d.r){A.react(+d.r);dev.hidden=true;return}
  const arm=(get,set,fn)=>{if(Date.now()<get()){set(0);fn();dev.hidden=true}else{set(Date.now()+3000);drawMenu(prevV);setTimeout(()=>drawMenu(prevV),3050)}};
  if(d.a==='restart')arm(()=>restartArm,x=>restartArm=x,()=>A.rematch());
  else if(d.a==='home')arm(()=>stopArm,x=>stopArm=x,()=>A.stop());
  else if(d.a==='howto'){dev.hidden=true;howForced=true;howEl.hidden=false}
  else if(d.a==='leave')arm(()=>leaveArm,x=>leaveArm=x,()=>A.leave());
});
dev.addEventListener('change',e=>{document.documentElement.classList.toggle('motion',e.target.checked)});
const RULES=['Mazo de 39: rojo (alfajor), azul (sol) y verde (mate) del 1 al 10, cuatro matas plateadas (tero) del 11 al 14, y cinco piezas doradas holográficas (carpincho) del 15 al 19. Se reparten 3 cartas a cada uno.',
 'En cada ronda gana el número más alto, sin importar el color; el 1 es la más floja. Si las más altas son iguales y de equipos distintos es parda.',
 'Gana la mano el equipo que gana dos rondas. Arranca valiendo 1. La partida es a 20.',
 'Truco vale 2, retruco 3 y vale cuatro 4. Solo puede subir el equipo que aceptó. Si no quieren, el que cantó se lleva lo que valía.',
 'Al mazo: tu equipo deja la mano y tus cartas no se muestran.',
 'Envido de cada carta (el número chico): del 1 al 4 valen 4 a 7, del 5 al 7 valen 0, del 8 al 10 valen 1 a 3; las matas 11 y 12 valen 7, y 13 y 14 valen 1; las piezas doradas (15 a 19) valen 27, 27, 28, 29 y 30.',
 'Envido: dos del mismo color (o dos matas plateadas) suman 20 más sus valores. Con una pieza dorada, su valor más tu mejor otra carta. Si no, tu mejor carta sola. Se canta en la primera ronda, antes de jugar tu carta: envido 2, real envido 3, falta envido lo que le falta al que va ganando.',
 'Flor: tres del mismo color (o tres matas plateadas, 20 más sus valores), una pieza con dos del mismo color, o dos piezas con cualquier otra (una 2ª o 3ª pieza suma su valor menos 20: 7 a 9). Es obligatoria: si la tenés, la cantás antes de tirar tu primera carta. Cada flor vale 3, y en mesas de 4 y 6 suman todas las flores del equipo. Si el otro equipo se achica, se lleva 1 más. Con contraflor, la mejor flor se lleva 3 por cada flor de la mesa. La flor anula el envido, aunque ya se haya cantado, si el que la tiene todavía no tiró su primera carta.',
 'En equipos ves las cartas de tus compañeros. Cualquiera canta en su turno y contesta el pie del otro equipo.'];

/* ---- tu mano: tocar para elegir, tocar de nuevo para jugar ---- */
const hand=$('.hand');
hand.addEventListener('click',e=>{
  if(Date.now()-skipT<450)return;
  const c=e.target.closest('.card');if(!c||c.dataset.s===undefined)return;const i=+c.dataset.s,L=R.legal();
  if(!L.play){say(L.mustFlor?'PRIMERO CANTÁ LA FLOR':L.answer?'PRIMERO CONTESTÁ':'ESPERÁ TU TURNO');return}
  if(selected!==i){selected=i;draw();return}
  fromRect=c.getBoundingClientRect();selected=-1;R.act.playCard(i);
});
hand.addEventListener('keydown',e=>{if(!e.repeat&&['Enter',' '].includes(e.key)&&e.target.classList.contains('card')){e.preventDefault();e.target.click()}});
let tc=null;
const untilt=()=>{if(!tc)return;const c=tc;tc=null;c.style.rotate='';setTimeout(()=>{if(tc!==c)c.classList.remove('tilt')},200)};
const tilt=e=>{if(calm())return;const c=e.target.closest('.card');if(!c||!hand.contains(c)){untilt();return}
  if(tc&&tc!==c)untilt();tc=c;c.classList.add('tilt');
  const r=c.getBoundingClientRect(),x=(e.clientX-r.left)/r.width-.5,y=(e.clientY-r.top)/r.height-.5,m=Math.hypot(x,y);
  if(m>.01)c.style.rotate=(-y).toFixed(3)+' '+x.toFixed(3)+' 0 '+(Math.min(m,.7)*26).toFixed(1)+'deg'};
hand.addEventListener('pointermove',tilt);hand.addEventListener('pointerdown',tilt);
for(const t of ['pointerleave','pointercancel'])hand.addEventListener(t,untilt);
hand.addEventListener('pointerup',e=>{if(e.pointerType!=='mouse')untilt()});

/* ---- efectos ---- */
const fxl=$('.fx'),rect=el=>el.getBoundingClientRect();
const at=(el,x,y)=>{const m=rect(main);el.style.left=(x-m.left)+'px';el.style.top=(y-m.top)+'px';fxl.append(el);return el};
const mk=(cls,t)=>{const e=document.createElement('span');e.className=cls;if(t)e.textContent=t;return e};
function fly(c,id,v){
  if(!c||!c.animate)return;const to=rect(c),tx=to.left+to.width/2,ty=to.top+to.height/2,k=v.rel(id),me=v.S.me;
  const op=document.querySelector('.op[data-seat="'+CSS.escape(id)+'"] .mini'),faceUp=id===me||(op&&op.querySelector('.card'));
  if(faceUp){const f=id===me?fromRect||rect(hand):op?rect(op):null;fromRect=null;if(!f)return;
    c.animate([{translate:(f.left+f.width/2-tx)+'px '+(f.top+f.height/2-ty)+'px',scale:Math.max(.2,f.width/to.width/(id===me?1:3))},{translate:'0px 0px',scale:1}],{duration:360,easing:'cubic-bezier(.3,1.25,.5,1)'});
    setTimeout(()=>thud(c),300);return}
  const m=op?rect(op):{left:tx,top:to.top-to.height*2,width:0,height:0},w=Math.max(12,(m.height||to.width*.3)*.7),h=w/.7;
  const fb=document.createElement('div');fb.className='flyback';
  fb.style.cssText+=';left:'+(m.left+m.width/2-w/2)+'px;top:'+(m.top+m.height/2-h/2)+'px;--w:'+w+'px;width:'+w+'px;height:'+h+'px';
  document.body.append(fb);c.style.opacity='0';
  const dx=tx-(m.left+m.width/2),dy=ty-(m.top+m.height/2),sc=to.width/w;
  const a=fb.animate([{transform:'none'},{transform:'translate('+dx+'px,'+dy+'px) scale('+sc+')'}],{duration:340,easing:'cubic-bezier(.5,0,.75,.4)'});
  const end=()=>{fb.remove();c.style.opacity='';if(c.animate)c.animate([{scale:'.15 1.12',filter:'brightness(2)'},{scale:'1.14 .9',filter:'brightness(1.3)',offset:.55},{scale:'1 1',filter:'none'}],{duration:240,easing:'ease-out'});thud(c)};
  a.onfinish=end;a.oncancel=end;
}
function thud(c){if(calm()||!c.isConnected)return;const r=rect(c),w=rect(main).width;
  burst(r.left+r.width/2,r.bottom-r.height*.12,8,['#fff1ce','#d4bf99'],w*.09,'dust',450);
  for(const o of $('.tbl').children)if(o!==c&&o.animate)o.animate([{translate:'0 0'},{translate:'0 '+(w*.008)+'px'},{translate:(w*-.004)+'px 0'},{translate:'0 0'}],{duration:220})}
function burst(x,y,n,colors,spread,cls,dur){for(let i=0;i<n;i++){const d=at(mk(cls),x,y);d.style.background=colors[i%colors.length];
  const ang=cls==='dust'?Math.PI*(i%2?.05:.95)+(Math.random()-.5)*.5:Math.random()*Math.PI*2,dist=spread*(.55+Math.random()*.6);
  if(!d.animate){d.remove();continue}
  d.animate([{translate:'0 0',opacity:1,scale:1},{translate:Math.cos(ang)*dist+'px '+(Math.sin(ang)*dist-(cls==='dust'?spread*.25:0))+'px',opacity:0,scale:.3}],{duration:dur*(.75+Math.random()*.5),easing:'cubic-bezier(.1,.75,.3,1)'}).onfinish=()=>d.remove()}}
function winFx(c){if(!c||!c.animate||calm())return;const r=rect(c),w=rect(main).width,cx=r.left+r.width/2,cy=r.top+r.height/2,cs=getComputedStyle(c);
  c.animate([{translate:'0 0',scale:1},{translate:'0 '+(-w*.07)+'px',scale:1.12,offset:.35},{translate:'0 0',scale:1,offset:.75},{translate:'0 '+(-w*.012)+'px',scale:1.02,offset:.88},{translate:'0 0',scale:1}],{duration:620,easing:'ease-out'});
  setTimeout(()=>burst(cx,cy-w*.04,16,[cs.getPropertyValue('--light'),cs.getPropertyValue('--base'),'#fff8db'],w*.24,'spk',750),160);
  for(const o of $('.tbl').children){if(o===c)continue;const q=rect(o),dx=q.left+q.width/2-cx,dy=q.top+q.height/2-cy,d=Math.hypot(dx,dy)||1;
    o.animate([{translate:'0 0'},{translate:(dx/d*w*.035)+'px '+(dy/d*w*.035)+'px',offset:.4},{translate:'0 0'}],{duration:420,delay:160,easing:'ease-out'})}}
function pop(el){if(calm()||!el)return;el.classList.remove('pop');void el.offsetWidth;el.classList.add('pop')}
function plus(n,team){if(calm())return;const tgt=team==='nos'?$('header b'):$('header div:last-child b');if(!tgt)return;const m=rect(main),t=rect(tgt);
  const sx=t.left+t.width/2,sy=t.bottom+m.width*.1,e=at(mk('plus '+team,'+'+n),sx,sy);
  const done=()=>{e.remove();pop(team==='nos'?$('header b'):$('header div:last-child b'))};
  if(!e.animate){done();return}
  const a=e.animate([{translate:'0 0',scale:.3,opacity:0},{translate:'0 0',scale:1.35,opacity:1,offset:.3},{translate:'0 0',scale:1.1,opacity:1,offset:.6},{translate:'0 '+(t.top+t.height/2-sy)+'px',scale:.5,opacity:0}],{duration:900,easing:'cubic-bezier(.45,0,.65,1)'});a.onfinish=done;a.oncancel=done}
function shake(level){if(!main.animate||calm())return;const a=rect(main).width*(.006+level*.006),k=[0,-1,.9,-.7,.5,-.25,0];
  main.animate(k.map((v,i)=>({translate:(v*a)+'px '+(i%2?-v*a*.5:v*a*.4)+'px'})),{duration:300+level*90,easing:'linear'})}
function boost(level){if(calm())return;const an=$('.pat')&&$('.pat').getAnimations&&$('.pat').getAnimations()[0];if(!an||!an.updatePlaybackRate)return;const r=[0,7,12,18][level];
  an.updatePlaybackRate(r);setTimeout(()=>an.updatePlaybackRate(r/3),450);setTimeout(()=>an.updatePlaybackRate(1),1100)}
function banner(text,good){if(calm())return;const e=mk('banner '+(good?'good':'bad'),text);fxl.append(e);main.classList.add('bannered');setTimeout(()=>main.classList.remove('bannered'),2100);if(!e.animate){setTimeout(()=>e.remove(),1500);return}
  e.animate([{scale:3,opacity:0,rotate:'-10deg'},{scale:.88,opacity:1,rotate:'-3deg',offset:.15},{scale:1.04,rotate:'-4deg',offset:.22},{scale:1,opacity:1,rotate:'-4deg',offset:.8},{scale:1,opacity:0,rotate:'-4deg',translate:'0 -18cqw'}],{duration:2100,easing:'ease-out'}).onfinish=()=>e.remove();
  shake(good?1:2)}
/* al terminar una mano: las cartas de la mesa y los montones vuelven al mazo */
function gather(){if(calm())return;const d=$('.deck .card');if(!d)return;const to=rect(d);
  [...document.querySelectorAll(main.classList.contains('tallying')?'.tally .card':'.tbl>.card,.pile .card')].forEach((c,i)=>{const r=rect(c);if(!r.width)return;const fb=document.createElement('div');fb.className='flyback';
    fb.style.cssText+=';left:'+r.left+'px;top:'+r.top+'px;--w:'+r.width+'px;width:'+r.width+'px;height:'+r.height+'px';document.body.append(fb);
    const a=fb.animate([{transform:'none',opacity:1},{transform:'translate('+(to.left-r.left)+'px,'+(to.top-r.top)+'px) scale('+(to.width/r.width)+')',opacity:.6}],{duration:420,delay:i*35,easing:'cubic-bezier(.5,0,.75,.4)',fill:'backwards'});
    a.onfinish=()=>fb.remove();a.oncancel=()=>fb.remove()})}

/* ---- eventos del motor ---- */
R.on('toast',t=>toast(t));
R.on('call',c=>{
  const BUB={yes:'¡Quiero!',no:'No quiero',eq:'¡Quiero!',enq:'No quiero',flor:'¡Flor!',noflor:'Son buenas',achico:'Con flor me achico',contra:'¡Contraflor!',buenas:'Son buenas',fold:'Me voy al mazo'};
  let t=(c.t==='flor'&&c.anul?'¡Flor! Anula el envido':BUB[c.t])||'',lv=0;
  if(c.t==='call'){t='¡'+K0.CAP[c.lv]+'!';lv=c.lv-1}
  else if(c.t==='env')t='¡'+K0.EN[c.c]+'!';
  else if(c.t==='tantos')t='Tengo '+c.v;
  else if(c.t==='show')t=c.ok?'Muestro mis tantos':'No pude mostrar';
  if(!t)return;
  bubbles[c.a]={t,c:lv,at:Date.now(),until:Date.now()+(lv?2600:2200)};draw();setTimeout(draw,lv?2650:2250);
  if(lv){shake(lv);boost(lv)}
});
R.on('react',x=>{const S=R.state();if(x.by&&S.g&&S.g.ctx.p.includes(x.by)){bubbles[x.by]={t:x.text,c:0,at:Date.now(),until:Date.now()+2400};draw();setTimeout(draw,2450)}else toast((x.by===S.me?'Vos':x.by?R.name(x.by):'Alguien')+': '+x.text)});

/* ---- arranque: el mazo cae, se mezcla y se reparte de a una carta ---- */
function startIntro(v,first){
  const {g,st,N}=v,S=v.S,dk=g.ctx.key+'|'+st.h;introKey=dk;
  if(calm()||!st.mano||!C.okCard(st.mu))return;
  const p=g.ctx.p,m0=Math.max(0,p.indexOf(st.mano)),order=[...p.slice(m0),...p.slice(0,m0)];
  first=first&&dropKey!==g.ctx.key;if(first){dropKey=g.ctx.key;dropUntil=Date.now()+460}
  const D=first?420:0,M=first?380:160,s=Math.round(Math.min(120,Math.max(60,1300/(3*N)))),F=300;
  const dl={},starts=[];order.forEach(id=>dl[id]=[]);
  for(let r=0;r<3;r++)order.forEach((id,j)=>{const t0=D+M+(r*N+j)*s;starts.push([id,r,t0]);dl[id].push(t0+F)});
  const last=D+M+(3*N-1)*s+F,mu=last,end=last+260;
  const io=intro={dk,t0:Date.now(),dl,mu,end,drop:first,landed:false,mixing:first,muShown:false,timers:[],fx:[]};
  const T=(ms,f)=>io.timers.push(setTimeout(()=>{if(intro===io)f()},ms));
  if(first){T(D,()=>{draw()});T(D+M+60,()=>{io.mixing=false;draw()})}
  else{io.mixing=true;T(M,()=>{io.mixing=false;draw()})}
  T(end,()=>{intro=null;draw()});
  setTimeout(()=>{if(intro!==io)return;const dc=$('.deck .card');if(!dc||!dc.animate)return;
    const dr=rect(dc),dw=dc.offsetWidth||dr.width,dh=dc.offsetHeight||dr.height,cx=dr.left+dr.width/2,cy=dr.top+dr.height/2;
    for(const [id,r,t0] of starts){const k=v.rel(id);
      const tgt=k===0?hand.children[r]:document.querySelector('.op[data-seat="'+CSS.escape(id)+'"] .mini')?.children[r];if(!tgt)continue;
      const tr=rect(tgt),tw=tgt.offsetWidth||tr.width||dw*.3,th=tgt.offsetHeight||tr.height||dh*.3,tx=tr.left+tr.width/2,ty=tr.top+tr.height/2;
      const fb=document.createElement('div');fb.className='flyback';
      fb.style.cssText+=';left:'+(cx-dw/2)+'px;top:'+(cy-dh/2)+'px;--w:'+dw+'px;width:'+dw+'px;height:'+dh+'px';document.body.append(fb);io.fx.push(fb);
      const a=fb.animate([{transform:'rotate(-8deg)',opacity:0},{transform:'rotate(-8deg)',opacity:1,offset:.06},{transform:'translate('+(tx-cx)+'px,'+(ty-cy)+'px) scale('+(tw/dw)+','+(th/dh)+') rotate('+(k===0?0:(r-1)*6)+'deg)',opacity:1}],
        {duration:F,delay:Math.max(0,t0-(Date.now()-io.t0)),easing:'cubic-bezier(.35,.1,.45,1)',fill:'backwards'});
      a.onfinish=a.oncancel=()=>fb.remove()}
  },0);
}
function skipIntro(){const io=intro;if(!io)return;intro=null;skipT=Date.now();io.timers.forEach(clearTimeout);io.fx.forEach(f=>f.remove());
  const S=R.state();if(S.g&&C.okCard(S.g.live.mu))tint(C.suit(S.g.live.mu));draw()}
main.addEventListener('pointerdown',e=>{if(e.target.closest('.dev,header section'))return;if(intro)skipIntro();if(seq)finishSeq()},true);

/* ---- cierre de la mano: la cuenta en pasos, al estilo de un recuento ---- */
// el panel del centro: los montones de cada ronda tal como estaban, con la carta ganadora arriba
function makePan(v){
  const {g,show,myT,N}=v,mu=show.mu,mine=t=>t===myT;
  const pan=document.createElement('div');pan.className='tally '+(N===6?'n6':N===4?'n4':'n2');
  let html='<div class=trow>';
  (show.rounds||[]).forEach((R,i)=>{const ids=Object.keys(R.c);if(!ids.length)return;
    const w=R.w==='parda'?'parda':R.w===0||R.w===1?R.w:null,wp=w!==null&&w!=='parda'&&ids.includes(R.wp)?R.wp:null;
    if(wp){ids.splice(ids.indexOf(wp),1);ids.push(wp)}
    html+='<div class="tcol"><div class="tpile">'+ids.map(id=>card(R.c[id].c,mu,w==='parda'?'pd':id===wp?'tw '+(mine(w)?'wn':'wo'):w===null?'':'tl',true)
      .replace('<div class="card','<div data-src="'+esc(show.h+'|'+i+'|'+id)+'" class="card')).join('')
      +'</div><small class="'+(w==='parda'?'pd':w===null?'':mine(w)?'nos':'ellos')+'">'+(w==='parda'?'PARDA':w===null?'SIN JUGAR':(i+1)+'ª '+(mine(w)?'NOS':'ELLOS'))+'</small></div>'});
  pan.innerHTML=html+'</div><div class=tchips></div>';fxl.append(pan);return pan}
// queda en pantalla, ya contado, hasta que arranca la mano siguiente
function restAt(hk,pan){pan.querySelectorAll('.tcol').forEach(c=>c.classList.add('in','done'));const ch=pan.querySelector('.tchips');if(ch)ch.innerHTML='';
  main.classList.add('tallying','tcleared');rest={key:hk,pan}}
function startSeq(v,instant){
  const {g,show,myT}=v,hk=g.ctx.key+'|'+show.h,r=g.res[show.h];seqKey=hk;
  if(!r)return;
  if(!(instant&&g.winner!==null))main.classList.add('hushed');
  if(instant||calm()){restAt(hk,makePan(v));return}
  const before=[g.tot[0],g.tot[1]];if(r.w!==null)before[r.w]-=r.p;if(r.ew!==null)before[r.ew]-=r.ep;
  const s=seq={key:hk,disp:before,timers:[],fx:[],after:[]},T=(ms,f)=>s.timers.push(setTimeout(()=>{if(seq===s)f()},ms));
  const mine=t=>t===myT,cell=t=>$(mine(t)?'.pend .pl':'.pend .pr'),mu=show.mu;
  // pausa antes de contar: la última carta cae y se ve quién ganó la ronda, como en las otras
  const HOLD=r.why==='rondas'?1900:r.why==='meta'?1200:800;
  const pan=s.pan=makePan(v);
  const cols=[...pan.querySelectorAll('.tcol')],chips=pan.querySelector('.tchips');
  // se arma después de dibujar la mesa, así la última carta jugada ya está en su lugar
  s.build=()=>T(HOLD,()=>{cache.delete($('.pend .pl'));cache.delete($('.pend .pr'));$('.pend .pl').innerHTML='';$('.pend .pr').innerHTML='';
  const srcEl=new Map([...document.querySelectorAll('.pile [data-k],.tbl>[data-k]')].map(e=>[e.dataset.k,e])),src=new Map([...srcEl].map(([k,e])=>[k,rect(e)]));
  main.classList.add('tallying');
  // cada carta deja su lugar recién cuando sale su copia, así nunca desaparece y reaparece
  cols.forEach((c,i)=>T(i*200,()=>{c.classList.add('in');
    for(const e of c.querySelectorAll('.card[data-src]')){const se=srcEl.get(e.dataset.src);if(se)se.style.visibility='hidden';
      const o=src.get(e.dataset.src),n=rect(e);if(!o||!o.width||!n.width||!e.animate)continue;
      e.animate([{translate:((o.left+o.width/2)-(n.left+n.width/2))+'px '+((o.top+o.height/2)-(n.top+n.height/2))+'px',scale:o.width/n.width},{translate:'0 0',scale:1}],{duration:440,easing:'cubic-bezier(.3,.9,.3,1)'})}
    if(i===cols.length-1)T(60,()=>main.classList.add('tcleared'));
    // la ganadora se desliza hacia su lado con una transición; las chispas llegan cuando ya está en su lugar
    T(470,()=>{c.classList.add('done');const wc=c.querySelector('.tw');if(wc)T(380,()=>{const q=rect(wc),cs=getComputedStyle(wc);
      if(q.width)burst(q.left+q.width/2,q.top+q.height/2,14,[cs.getPropertyValue('--light')||'#fff8db',cs.getPropertyValue('--base')||'#ffdb58','#fff8db'],rect(main).width*.2,'spk',650);thud(wc)})})}));if(!cols.length)main.classList.add('tcleared')});
  let t=HOLD+cols.length*200+(cols.length?620:100);
  const chip=(cls,txt)=>{const e=document.createElement('span');e.className='chip '+cls+' pin';e.textContent=txt;chips.append(e);return e};
  const gain=[0,0];if(r.w!==null)gain[r.w]+=r.p;if(r.ew!==null)gain[r.ew]+=r.ep;
  // un "+N" grande por equipo, abajo de su puntaje; lo demás choca contra ese número
  const acc=[null,null],accV=[0,0],W=()=>rect(main).width,col=tm=>mine(tm)?'#61efff':'#ff8984';
  const place=(tm,n,from)=>{const e=document.createElement('span');e.className='acc '+(mine(tm)?'nos':'ellos');e.textContent='+'+n;
    accV[tm]=n;acc[tm]=e;cell(tm).append(e);
    if(from&&from.animate&&e.animate){const p=rect(from),q=rect(e);
      e.animate([{translate:((p.left+p.width/2)-(q.left+q.width/2))+'px '+((p.top+p.height/2)-(q.top+q.height/2))+'px',scale:1.7},{translate:'0 0',scale:.9,offset:.8},{translate:'0 0',scale:1}],{duration:460,easing:'cubic-bezier(.35,.6,.3,1)'})}
    if(from)from.remove();T(460,()=>{const q=rect(e);if(q.width)burst(q.left+q.width/2,q.bottom,8,['#fff1ce','#d4bf99'],W()*.08,'dust',420)})};
  const hit=(tm,n,from)=>{const a=acc[tm];
    const land=()=>{from.remove();accV[tm]+=n;a.textContent='+'+accV[tm];pop(a);const q=rect(a);
      if(q.width)burst(q.left+q.width/2,q.top+q.height/2,12,['#fff8db',col(tm),'#ffdb58'],W()*.13,'spk',560);shake(1)};
    if(from.animate&&a){const p=rect(from),q=rect(a);
      from.animate([{translate:'0 0',scale:1},{translate:'0 '+(-W()*.03)+'px',scale:1.12,offset:.25},{translate:((q.left+q.width/2)-(p.left+p.width/2))+'px '+((q.top+q.height/2)-(p.top+p.height/2))+'px',scale:.45}],{duration:420,easing:'cubic-bezier(.55,0,.85,.45)',fill:'forwards'}).onfinish=land}
    else land()};
  // irse al mazo: las cartas que le quedaban a ese equipo vuelven boca abajo al mazo, sin mostrarse
  if(r.why==='mazo'&&r.w!==null){T(t,()=>{const dk=$('.deck .card');if(!dk)return;const to=rect(dk);let n=0;
      for(const id of g.ctx.p){if(g.ctx.T(id)===r.w)continue;const k=v.rel(id),src=k===0?[...hand.children]:[...(document.querySelector('.op[data-seat="'+CSS.escape(id)+'"] .mini')||{children:[]}).children];
        for(const c of src){const q=rect(c);if(!q.width)continue;c.style.visibility='hidden';const fb=document.createElement('div');fb.className='flyback';
          fb.style.cssText+=';left:'+q.left+'px;top:'+q.top+'px;--w:'+q.width+'px;width:'+q.width+'px;height:'+q.height+'px';document.body.append(fb);s.fx.push(fb);
          if(!fb.animate){fb.remove();continue}
          fb.animate([{transform:'none'},{transform:'translate('+(to.left-q.left)+'px,'+(to.top-q.top)+'px) scale('+(to.width/q.width)+') rotate(-8deg)'}],{duration:420,delay:n++*60,easing:'cubic-bezier(.5,0,.75,.4)',fill:'backwards'}).onfinish=()=>fb.remove()}}
      const lab=mine(r.w)?(v.N===2?'¡SE FUE AL MAZO!':'¡SE FUERON AL MAZO!'):(v.N===2&&v.inG?'TE FUISTE AL MAZO':'NOS FUIMOS AL MAZO');
      const e=document.createElement('span');e.className='chip no pin';e.textContent=lab;chips.append(e);T(700,()=>e.remove())});t+=800}
  // 2. los puntos de la mano: un "+N" grande que baja abajo del puntaje del que ganó las rondas
  if(r.w!==null){T(t,()=>{const lab=r.why==='no'?'NO QUISIERON':r.why==='mazo'?'AL MAZO':r.p>1?up(K0.CAP[r.p]):'LA MANO';
      const e=document.createElement('span');e.className='acc big pin '+(mine(r.w)?'nos':'ellos');e.innerHTML='+'+r.p+'<small>'+esc(lab)+'</small>';chips.append(e);
      if(r.p>1&&r.why!=='no'){shake(Math.min(3,r.p-1));boost(Math.min(3,r.p-1))}
      T(560,()=>place(r.w,r.p,e))});t+=1080}
  // 3. la flor o el envido chocan contra ese número; si no le cerraron, la ficha se da vuelta y cambia de equipo
  if(r.ew!==null){T(t,()=>{main.classList.add('tantos');const lab=({envido:'ENVIDO',flor:'FLOR',contra:'C.FLOR'}[r.ek]||'ENVIDO')+' +'+r.ep;const e=chip('env',lab);
      const go=()=>acc[r.ew]?hit(r.ew,r.ep,e):place(r.ew,r.ep,e);
      if(!r.eok){T(420,()=>{e.classList.add('no');e.textContent='NO · '+lab;if(e.animate)e.animate([{rotate:'y 0deg'},{rotate:'y 90deg'},{rotate:'y 0deg'}],{duration:380});shake(1)});T(900,go)}
      else T(480,go);T(r.eok?1100:1500,()=>main.classList.remove('tantos'))});t+=r.eok?1000:1420}
  // 4. cada "+N" se une al total con un golpe fuerte; primero el equipo que sumó menos
  const teams=[0,1].filter(x=>gain[x]>0).sort((a,b)=>gain[a]-gain[b]);
  for(const tm of teams){T(t,()=>{const a=acc[tm],num=$(mine(tm)?'header div:first-child b':'header div:last-child b');
      const done=()=>{if(a)a.remove();s.disp[tm]+=gain[tm];if(!num)return;num.textContent=s.disp[tm];pop(num);
        const q=rect(num);if(q.width)burst(q.left+q.width/2,q.top+q.height/2,20,['#fff8db',col(tm),'#ffdb58','#fff'],W()*.2,'spk',700);shake(2)};
      if(a&&a.animate&&num){const p=rect(a),q=rect(num);
        a.animate([{translate:'0 0',scale:1},{translate:'0 '+(W()*.025)+'px',scale:1.25,offset:.3},{translate:((q.left+q.width/2)-(p.left+p.width/2))+'px '+((q.top+q.height/2)-(p.top+p.height/2))+'px',scale:.5}],{duration:480,easing:'cubic-bezier(.6,0,.9,.4)',fill:'forwards'}).onfinish=done}
      else done()});
    t+=880}
  T(t+450,finishSeq);
}
function finishSeq(noDraw){const s=seq;if(!s)return;seq=null;main.classList.remove('tantos');s.timers.forEach(clearTimeout);s.fx.forEach(f=>{if(f!==s.pan)f.remove()});
  for(const c of document.querySelectorAll('.pend>span')){c.innerHTML='';cache.delete(c)}
  for(const c of document.querySelectorAll('.hand .card,.op .mini>*'))c.style.visibility='';
  if(s.pan){for(const c of s.pan.querySelectorAll('.card'))if(c.getAnimations)c.getAnimations().forEach(x=>{try{x.finish()}catch(e){}});restAt(s.key,s.pan)}
  {const G=R.state().g;if(G&&G.winner!==null)setTimeout(()=>{if(!seq)main.classList.remove('hushed')},2600)}
  if(!noDraw)draw();s.after.forEach(f=>f())}
const g_res=v=>!!v.g.res[v.show.h];
function clearRest(){if(rest){rest.pan.remove();rest=null}main.classList.remove('tallying','tcleared','hushed');for(const e of document.querySelectorAll('.tbl>.card,.pile .card'))e.style.visibility=''}

/* ---- ciclo de dibujo y momentos para festejar ---- */
function draw(){
  const v=view();
  {const hn=howNeeded(v);if(howEl.hidden===hn)howEl.hidden=!hn}
  if(v.home){if(seq)finishSeq(true);clearRest();drawHome(v.S);put($('footer'),'');BF=[];prevV=v;drawMenu(v);return}
  const p=prevV&&!prevV.home&&prevV.g.ctx.key===v.g.ctx.key?prevV:null;
  if(prevV&&prevV.home&&dropKey!==v.g.ctx.key&&!calm()){dropKey=v.g.ctx.key;dropUntil=Date.now()+460;setTimeout(draw,480)}
  {const st=v.st,dk=v.g.ctx.key+'|'+st.h,used=Object.values(st.used||{}).reduce((a,x)=>a+x.length,0);
   if(howEl.hidden&&dk!==introKey&&st.phase==='play'&&v.show===st&&!used&&v.g.winner===null&&(!v.inG||v.K)){
     if(prevV&&(p||prevV.home))startIntro(v,!p||st.h===1);else introKey=dk;
     if(intro&&intro.dk===dk)v.io=intro}}
  if(p&&p.show.over&&v.show.h!==p.show.h&&v.show===v.st&&v.g.winner===null){const gk=v.g.ctx.key+'|'+p.show.h;if(gatherKey!==gk){gatherKey=gk;gather()}}
  {const hk=v.g.ctx.key+'|'+v.show.h;
   if(seq&&seq.key!==hk)finishSeq(true);
   if(rest&&rest.key!==hk)clearRest();
   if(v.show.over&&!seq&&!rest&&g_res(v))startSeq(v,!(p&&!p.show.over&&p.show.h===v.show.h)||seqKey===hk)}
  const flip=calm()||!p?null:new Map([...document.querySelectorAll('.tbl>[data-k]')].map(c=>[c.dataset.k,rect(c)]));
  drawTable(v);
  if(seq&&seq.build){const b=seq.build;seq.build=null;b()}
  if(flip&&flip.size)for(const c of document.querySelectorAll('.pile [data-k]')){const o=flip.get(c.dataset.k);if(!o||!c.animate)continue;const n=rect(c);if(!n.width)continue;
    c.animate([{translate:(o.left+o.width/2-n.left-n.width/2)+'px '+(o.top+o.height/2-n.top-n.height/2)+'px',scale:o.width/n.width},{translate:'0 0',scale:1}],{duration:520,easing:'cubic-bezier(.45,.05,.3,1)'})}
  if(p){
    const myT=v.myT;
    if(!seq)for(const [t,who] of [[myT,'nos'],[1-myT,'ellos']])if(v.g.tot[t]>p.g.tot[t])plus(v.g.tot[t]-p.g.tot[t],who);
    if(v.g.winner!==null&&p.g.winner===null){const b=()=>setTimeout(()=>banner(v.g.winner===myT?'¡GANAMOS!':'PERDIMOS',v.g.winner===myT),300);if(seq)seq.after.push(b);else b()}
    // ronda ganada: la carta ganadora salta con chispas
    const lead=$('.tbl>.lead:not(.parda)');if(lead){const k=lead.dataset.k;if(TAG.lead!==k){TAG.lead=k;setTimeout(()=>winFx($('.tbl>.lead:not(.parda)')),420)}}
  }else{const lead=$('.tbl>.lead:not(.parda)');TAG.lead=lead?lead.dataset.k:null}
  if(!p&&v.show.mu!==undefined&&C.okCard(v.show.mu))tint(C.suit(v.show.mu));
  prevV=v;drawMenu(v);
}
R.on('change',draw);
tint(4);
document.addEventListener('visibilitychange',draw);
// versión: si la página quedó abierta con archivos viejos, avisa para recargar
const BUILD='859521';let verShown=false,verAt=0;
function checkVer(){if(typeof fetch!=='function'||verShown||Date.now()-verAt<20000)return;verAt=Date.now();
  fetch('index.html?chk='+Date.now(),{cache:'no-store'}).then(r=>r.ok?r.text():'').then(t=>{const m=t.match(/ui\.js\?v=(\w+)/);
    if(m&&m[1]!==BUILD&&!verShown){verShown=true;const d=document.createElement('div');d.className='newver';d.innerHTML='<span>HAY UNA VERSIÓN NUEVA</span><button>RECARGAR</button>';d.querySelector('button').onclick=()=>location.reload();document.body.appendChild(d)}}).catch(()=>{})}
document.addEventListener('visibilitychange',()=>{if(!document.hidden)checkVer()});
setInterval(checkVer,60000);setTimeout(checkVer,5000);
draw();
})();
