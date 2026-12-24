// ==== 진행: 레나와 진 러미 ====
const $=i=>document.getElementById(i),rnd=Math.random,G={T:null,R:null,phase:'intro',pend:new Set,rn:0,next:0,talk:0,st:null,lv:0};
const fmt=n=>Math.round(n).toLocaleString('ko-KR'),ease=x=>{x=x<0?0:x>1?1:x;return x*x*(3-2*x)};
// 기다림: 게임 시간으로만 흐르고, 적발되면 한꺼번에 끊긴다
const rest=s=>until(()=>false,s),until=(f,s=1e9)=>new Promise((ok,no)=>{const e={f,t:time+s,ok,no};G.pend.add(e)});
const cut=r=>{const a=[...G.pend];G.pend.clear();a.forEach(e=>e.no(r))};
function go(a,...x){Q.length=0;joy=0;cur.mouth=null;cur.ex=null;cur.bl=0;nextI=1e9;Object.assign(tg,{sh:0,fw:0,t:0,p:0,r:0,lean:0,rz:0,kn:0,arm:0,wr:0,fan:0,ix:0,la:0,lw:0,ls:0,bt:0,pz:shown&&!down?.35:0,hv:shown&&down?.75:0,f:[0,0,0,0],gx:0,gy:0});grip=grip2=drag=false;cur.hand=null;cur.sw=-9;tg.cp=1;dnF=.92;act[a](...x);G.busy=Q.reduce((m,q)=>Math.max(m,q[0]),time)}
// ---- 소리 ----
let AC=null,mute=false;const snd=(k,v=1)=>{if(!AC||mute||AC.state!='running')return;const t=AC.currentTime,o=(f,d,g,ty='sine',at=0,f2=f)=>{const s=AC.createOscillator(),a=AC.createGain();s.type=ty;s.frequency.setValueAtTime(f,t+at);s.frequency.exponentialRampToValueAtTime(f2,t+at+d);a.gain.setValueAtTime(g*v,t+at);a.gain.exponentialRampToValueAtTime(.0008,t+at+d);s.connect(a).connect(AC.destination);s.start(t+at);s.stop(t+at+d)},n=(d,g,hp,at=0)=>{const b=AC.createBuffer(1,AC.sampleRate*d,AC.sampleRate),q=b.getChannelData(0);for(let i=0;i<q.length;i++)q[i]=(rnd()*2-1)*(1-i/q.length)**2;const s=AC.createBufferSource(),f=AC.createBiquadFilter(),a=AC.createGain();s.buffer=b;f.type='highpass';f.frequency.value=hp;a.gain.value=g*v;s.connect(f).connect(a).connect(AC.destination);s.start(t+at)};
 if(k=='gulp'){o(210,.09,.12,'sine',0,120);o(150,.1,.1,'sine',.09,95)}if(k=='clink'){o(2050,.22,.035);o(3420,.16,.02);n(.03,.12,900)}if(k=='card')n(.09,.22,1800);if(k=='tick'){const f=2500+rnd()*900;o(f,.045,.05,'triangle');o(f*1.52,.03,.025)}if(k=='ting'){o(3100,.55,.07,'sine');o(4700,.4,.045,'sine');o(6230,.25,.025);n(.03,.18,3000)}if(k=='chip')for(let i=0;i<3;i++)o(2300+i*430+rnd()*200,.07,.05,'triangle',i*.05);if(k=='heart'){o(62,.13,.5,'sine',0,40);o(52,.12,.35,'sine',.17,36)}if(k=='knock')n(.05,.4,200);if(k=='bad'){o(190,.5,.16,'sawtooth',0,70);n(.2,.2,500)}if(k=='good')[523,659,784,1046].forEach((f,i)=>o(f,.35,.07,'triangle',i*.08))};
// ---- 레나의 말 ----
const SAY={deal:['이번 패는 어때?','카드 받아.','표정 관리해.'],near:['나 거의 다 됐어.','한 장이면 끝나.','서두르는 게 좋을걸?'],bad:['패가 엉망이네.','하나도 안 맞아.','이번 판은 틀렸나…'],raise:['조금 올릴게.','이만큼, 자신 있어?','따라올 수 있겠어?'],call:['콜.','따라갈게.','그 정도야 뭐.'],fold:['이번 건 줄게.','접을게. 재미없네.'],knock:['노크.','여기까지야.','자, 열어 봐.'],gin:['진. 남는 카드 없어.'],win:['잘 먹을게.','고마워라.','또 내 거네.'],lose:['…운이 좋네.','한 번쯤은 져 줘야지.','다음 판.'],under:['노크는 내가 했는데…','이걸 뒤집어?'],took:['그 카드가 필요했어?','아, 그거 모으는구나.','괜히 버렸네.'],slow:['뭘 그렇게 고민해?','패가 안 좋아?','시간 끌면 다 티 나.'],caught:['…어떻게 알았어?','눈치 빠르네.'],wrong:['참말인데? 의심도 참.','거봐, 믿으라니까.'],ask:['솔직히, 거의 다 됐지?','지금 몇 점쯤 남았어?','표정이 왜 그래. 거의 다 됐어?'],hm:['흐음, 그렇단 말이지.','그 말, 기억해 둘게.'],mute:['대답 안 해? 알겠어.']};
function say(k,d=2.8){const a=SAY[k];let t;do t=a[Math.floor(rnd()*a.length)];while(a.length>1&&t==G.ls);G.ls=t;line(t,d)}
function line(t,d=2.8){$('ln').textContent=t;$('ln').classList.add('on');G.lnEnd=time+d;G.talk=time+Math.min(1.5,.35+t.length*.09)}
// 버릇: 말한 바로 뒤에 짧게 나온다
function tell(i,w=.25){if(i<0)return;G.next=Math.max(G.next,time+2.4);const f=[()=>{const k=-1;tg.gx=11*k;tg.gy=-1;at(.75,()=>{tg.gx=0;tg.gy=0})},()=>{for(let r=0;r<2;r++)for(let j=0;j<4;j++){const d=r*.5+(3-j)*.1;at(d,()=>{tg.f[j]=1});at(d+.14,()=>{tg.f[j]=0})}},()=>{for(let j=0;j<4;j++)at(j*.23,()=>{blink=time})},()=>{tg.sh=1.3;tg.p=.4;at(.95,()=>{tg.sh=0;tg.p=0})}][i];at(w,f);G.tl=[i,time+w]}
// ---- 큰 글씨 카드 ----
function big(z,c){z.width=300;z.height=420;const x=z.getContext('2d'),s=suit(c);x.beginPath();x.roundRect(3,3,294,414,26);x.fillStyle='#fbf6ec';x.fill();x.lineWidth=5;x.strokeStyle='#cdbfa6';x.stroke();x.fillStyle=s==1||s==2?'#d4246f':'#2b2036';x.font='bold 200px Georgia,"Times New Roman","Noto Serif",serif';x.textBaseline='middle';x.textAlign='center';const r=RK[c%13];if(r=='10'){x.save();x.translate(112,122);x.scale(.72,1);x.fillText(r,0,0);x.restore()}else x.fillText(r,98,122);x.beginPath();SU[s](x,190,298,86);x.fill();return z}
function texOf(k,z){if(TX[k])gl.deleteTexture(TX[k]);const t=TX[k]=gl.createTexture();gl.activeTexture(gl.TEXTURE0);gl.bindTexture(gl.TEXTURE_2D,t);gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL,true);gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,z);gl.generateMipmap(gl.TEXTURE_2D);for(const[p,v]of[[gl.TEXTURE_MIN_FILTER,gl.LINEAR_MIPMAP_LINEAR],[gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE],[gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE]])gl.texParameteri(gl.TEXTURE_2D,p,v)}
// ---- 자리 ----
const PO=()=>V.wide?{st:[1050,3065],di:[1450,3065],kn:[1850,3065],rr:[1400,3080],mr:[1400,3500],as:[2930,3190]}:{st:[1080,3270],di:[1510,3270],kn:[1960,3270],rr:[1216,3322],mr:[1216,3880],as:[1216,2985]};
const pw=(q,h=.02)=>W3(q[0],q[1],h),herHand=()=>{const m=LY.cardL;deform(m);let x=0,y=0;for(let o=0;o<m.n;o++){x+=m.P[o*2];y+=m.P[o*2+1]}return at3(x/m.n,y/m.n,.86)},BACK=qm(stand(0),qa(0,0,1,Math.PI));
const diPos=i=>{const p=pw(PO().di,.02+i*.022);return[p[0]+Math.sin(i*4.7)*.07,p[1],p[2]+Math.cos(i*3.1)*.07]},diQ=i=>flat(Math.sin(i*2.3)*.13);
function stock(){const n=Math.ceil(G.T.deck.length/3),a=G.sk;while(a.length>n)P3.del(a.pop());while(a.length<n){const i=a.length,p=pw(PO().st,.02+i*.05);const o=P3.card(-1,[p[0]+Math.sin(i*9)*.012,p[1],p[2]+Math.cos(i*7)*.012],flat(Math.sin(i*5)*.01,0),'st');a.push(o)}}
const topSt=()=>{const p=pw(PO().st,.1+G.sk.length*.05);return p};
// ---- 매 순간 ----
function gameTick(dt){for(const e of[...G.pend])if(e.f()||time>=e.t){G.pend.delete(e);e.ok()}
 if(G.lnEnd&&time>G.lnEnd){G.lnEnd=0;$('ln').classList.remove('on')}if(G.chEnd&&time>G.chEnd)choices();lightTick(dt);hnTick(dt);
 if(G.talk){if(time<G.talk){if(!/^m_(lose|cgt|sur)/.test(cur.mouth||''))cur.mouth=VO[Math.floor(time*8.5)%11]}else{G.talk=0;if(!/^m_(lose|cgt|sur)/.test(cur.mouth||''))cur.mouth=null}}
 cur.fk=1;mood();drinkTick(dt);wineTick(dt);P3.step(dt);handTick(dt);hint()}
const mine_=()=>G.phase=='draw'||G.phase=='drop'||G.phase=='answer';
function mood(){if(!mine_()||WN.on)return;if(G.phase!='drop'&&!G.slow&&time>G.turnAt+14&&time>(G.lnEnd||0)){G.slow=1;say('slow')}
 if(time<G.next||Q.length)return;const r=rnd(),d=rnd()<.3?.8:1.2+rnd()*1.5;G.next=time+d+1.4+rnd()*2.4;
 if(time>(G.dk||0)&&r<.3&&!G.lnEnd&&!G.talk&&drink()){G.dk=time+38+rnd()*30;G.next=time+1;return}
 if(r<.2&&G.R.habit!=0){const k=rnd()<.5?-1:1;tg.gx=8*k;at(.2,()=>{tg.t=.4*k;tg.lean=.3*k});back1(d)}
 else if(r<.62){tg.gx=4;tg.gy=9;at(.2,()=>{tg.p=.8;tg.arm=.5;tg.wr=.4;tg.fan=.45;tg.ix=.6});back1(d)}
 else if(r<.8){tg.gx=6;tg.gy=5;at(.2,()=>{tg.lean=.5;tg.p=.3});back1(d)}
 else{tg.lean=(rnd()-.5)*1.2;G.next=time+1.2+rnd()*1.6}}
const back1=d=>{at(d,()=>{blink=time;tg.gx=0;tg.gy=0});at(d+.2,()=>{Object.assign(tg,{t:0,p:0,lean:0,arm:0,wr:0,fan:0,ix:0})})};
// ---- 화면 글자 ----
const num=(id,v)=>{const e=$(id),on=v!==''&&v!=null;if(e.on!=on){e.on=on;e.classList.toggle('on',on)}if(on&&e.s!=v){e.s=v;e.textContent=v}};
// 룰 안내: 처음 몇 번만, 필요한 순간에
const SEEN={};try{Object.assign(SEEN,JSON.parse(localStorage.renaRule||'{}'))}catch(e){}
const learned=k=>{SEEN[k]=(SEEN[k]||0)+1;try{localStorage.renaRule=JSON.stringify(SEEN)}catch(e){}};
function rule(t,d=3.2){G.ru=t;G.ruEnd=time+d}
function choices(list,d=6){const c=$('ch');c.innerHTML='';G.chEnd=0;G.chs=list||null;if(!list)return;G.chEnd=time+d;for(const[t,f,k]of list){const b=document.createElement('button');b.textContent=t;b.className=k||'';b.onclick=()=>{choices();f()};c.append(b)}}
function ui(){const T=G.T;if(!T||!T.put)return;num('fr',fmt(T.st[1]));num('fm',fmt(T.st[0]));num('fp',T.pot?fmt(T.pot):'');place()}
function place(){const v=V||view(),X=x=>(x-v.x)/v.w*innerWidth,Y=y=>(y-v.y)/v.h*innerHeight,c=P3.circ(),P=PO(),h=homeAt(),f=fanAt();for(const[i,x,y]of[['fr',210,3018],['fp',v.wide?2520:2200,G.fy||(v.wide?3010:3120)],['fm',h.x,h.y],['fc',v.wide?c.x:c.x+205,v.wide?c.y+c.b+18:c.y-34],['fk',P.kn[0],P.kn[1]-120],['fd',G.phase=='show'||G.phase=='next'?P.mr[0]:v.wide?f.x-f.dx*5.2-330:v.x+250,G.phase=='show'||G.phase=='next'?P.mr[1]+(v.wide?85:95):v.wide?f.y-60:v.y+v.h-720],['fe',P.rr[0],P.rr[1]+(v.wide?68:98)]])$(i).style.transform=`translate(${X(x).toFixed(1)}px,${Y(y).toFixed(1)}px) translate(-50%,0)`;
 const hl=X(f.x+f.dx*5.5+150);$('hi').style.maxWidth=v.wide?Math.max(150,Math.min(330,innerWidth-hl-20))+'px':'';$('hi').style.transform=v.wide?`translate(${((hl+innerWidth)/2).toFixed(1)}px,${Y(2990)}px) translate(-50%,0)`:`translate(${X(1216)}px,${G.phase=='show'||G.phase=='next'?Y(4160):Y(f.y-f.s*238)-6}px) translate(-50%,${G.phase=='show'||G.phase=='next'?0:-100}%)`;const l=$('ln').style,k=$('ch').style;if(v.wide){l.left=X(1700)+'px';l.top=Y(1010)+'px';k.left=X(1990)+'px';k.top=Y(1420)+'px'}else{l.left=X(1490)+'px';l.top=Y(1010)+'px';k.left='';k.top=Y(2060)+'px'}}
// ---- 한 판 ----
const ask=()=>new Promise((ok,no)=>{const e={f:()=>false,t:1e9,ok,no};G.pend.add(e);G.ans=a=>{G.pend.delete(e);G.ans=null;ok(a)}});
const later=(d,f)=>{until(()=>false,d).then(f).catch(()=>{})};
const herCard=(c,to,q,x)=>{const o=P3.card(c,herHand(),BACK);G.rn=Math.max(0,G.rn-1);P3.to(o,to,q,.5,{arc:.8,dyn:false,bend:.5,...x});return o};
const pay=(p,n,w=0)=>{const l=P3.pick(P3.own('h'+p),n);P3.toPot(l,{w});later(w,()=>snd('chip'))};
function outCard(o,knock){const i=G.dc.length;o.own='di';G.dc.push(o);const k=knock?pw(PO().kn):diPos(i);P3.to(o,k,knock?flat(.06,0):diQ(i),.34,{arc:.5,dyn:false,bend:.35});later(.3,()=>snd('card'))}
async function dealAll(){const T=G.T,n=T.size;stock();for(let i=0;i<n;i++)for(const p of[T.first,1-T.first]){const c=T.cards[p][i],o=P3.card(p?-1:c,topSt(),flat(0,0));if(p){o.own='rn';P3.to(o,at3(1240+i*5,2720-i*3,.93),flat(.2+Math.sin(i*3)*.1,0),.42,{w:i*.11,arc:1.1,dyn:false})}else{o.own='fan';o.wt=time+i*.11+.05;later(i*.11+.05,()=>{HD.fan.push(o);snd('card',.6)})}}
 await rest(n*.11+.45);for(const o of P3.o.filter(o=>o.own=='rn'))P3.to(o,[o.p[0],o.p[1]+1.2,o.p[2]],o.q,.3,{arc:0,dyn:false,end:()=>P3.del(o)});go('pick',0);later(.32,()=>{G.rn=n});const u=P3.card(T.disc[0],topSt(),flat(0,0));outCard(u);sortFan();await rest(.75)}
async function play(){const T=G.T,R=G.R;resetHand();G.phase='deal';num('fd','');num('fe','');choices();if(!down){G.rn=0;go('fold');await rest(.9)}G.rn=0;for(const o of P3.o.filter(o=>o.k=='d'))P3.to(o,pw([PO().as[0]+2600,3000],2),flat(1,0),.4,{dyn:false,end:o=>P3.del(o)});await rest(.45);T.newHand();R.said='';const fl=G.flip;G.flip=null;P3.settle('h0',T.st[0]+(fl?0:T.put[0]));P3.settle('h1',T.st[1]+T.put[1]);ui();
 if(T.rule)rule(T.rule==1?`이번 판은 ${T.lim}점 이하만 노크할 수 있어요`:RULES[T.rule].d,5);else if(T.no>1)say('deal');G.asked=G.qd=G.slow=0;G.myR=[];G.next=time+2;await rest(.55);if(!fl)pay(0,T.put[0]);pay(1,T.put[1],.1);await rest(.3);await dealAll();
 if(T.rule==4){line(`내 카드 한 장 보여 줄게. ${nameOf(T.open[1])}.`,3.4);const o=herCard(T.open[1],pw([V.wide?620:600,V.wide?3050:3100]),flat(.08));G.rn++;o.own='op';await rest(1.9);P3.to(o,herHand(),BACK,.45,{dyn:false,end:o=>P3.del(o)});await rest(.4)}
 while(!T.done)if(T.toAct==0)await myTurn();else await renaTurn();
 G.phase='show';choices();await ending()}
async function myTurn(){const T=G.T,R=G.R;G.phase=T.mode=='draw'?'draw':T.mode=='answer'?'answer':'drop';if(G.phase!='drop')G.slow=0;G.turnAt=time;G.next=Math.max(G.next,time+.7);ui();const a=await ask(),s=time-G.turnAt;
 if(G.phase=='answer'){R.faced++;R.clock(s);const n=T.up;T.answer(0,a.yes);if(a.yes){pay(0,n);ui();say('hm',1.6);await rest(.8)}else{R.folds++;throwHand();ui();await rest(.6)}return}
 if(a.k=='raise'){R.clock(s);const dw=best(T.cards[0]).dw;G.myR.push(dw>Math.max(12,42*Math.exp(-T.turns*.062)));const n=T.raise(0,a.n);P3.toPot(P3.pick(P3.inC(),n));P3.settle('h0',T.st[0]);snd('chip');ui();await rest(.7);return}
 if(a.k=='draw'){R.clock(s);const pile=a.pile,c=T.draw(0,pile);let o=a.o;if(pile){const t=G.dc.pop();o=t}else if(!o){o=P3.card(c,topSt(),flat(0,0))}o.c=c;o.own='fan';o.held=0;o.tw=null;o.nw=time;HD.fan.push(o);snd('card');stock();if(!G.man)later(.55,sortFan);if(pile&&T.turns&&rnd()<.4)later(.4,()=>say('took'));ui();await rest(.12);return}
 const o=a.o;HD.fan.splice(HD.fan.indexOf(o),1);T.discard(0,o.c,a.knock);outCard(o,a.knock);if(!G.man)sortFan();if(a.knock){snd('knock')}ui();await rest(a.knock?.9:.45)}
const reach=()=>{tg.gx=5;tg.gy=9;at(.05,()=>{tg.la=.55;tg.lw=.45;tg.p=.5;tg.lean=.25});at(.5,()=>{tg.la=0;tg.lw=0});at(.8,()=>{tg.gx=0;tg.gy=4;tg.fan=.45;tg.ix=.5});at(1.25,()=>{Object.assign(tg,{gy:0,p:0,lean:0,fan:0,ix:0})})};
async function renaTurn(){const T=G.T,R=G.R;G.phase='rena';ui();if(WN.on)await drinkDone();
 if(T.mode=='answer'){const n=T.up,hard=n>T.pot*.35;go(hard||rnd()<.5?'think':'peek');await rest(1+rnd()*1.1+(hard?.8:0));const y=R.answer(T);T.answer(1,y);if(y){say('call');go('bet');pay(1,n,.7);await rest(1.5)}else{say('fold');G.rn=0;go('fold');await rest(1.1)}ui();return}
 if(T.mode=='draw'){await rest(.35+rnd()*.5);
  if(!G.qd&&T.turns>3&&rnd()<.13&&T.known){G.qd=1;await question()}
  const n=R.wantRaise(T);if(n){const e=R.edge(T),k=T.raise(1,n),b=e<.42;say('raise',4);go('bet');pay(1,k,.7);ui();later(1.25,()=>tell(R.tell(b),0));await rest(2.5);return}
  const pile=R.wantPile(T);reach();await rest(.25);const c=T.draw(1,pile);let o;if(pile){o=G.dc.pop()}else{o=P3.card(-1,topSt(),flat(0,0));stock()}o.own='x';snd('card');P3.to(o,herHand(),BACK,.5,{arc:.6,dyn:false,end:o=>{P3.del(o);G.rn++}});await rest(.95+rnd()*.7);return}
 const c=R.pickOut(T),k=R.wantKnock(T,c);if(k){tg.gx=0;await rest(.5);say(best(EX(T.cards[1],c)).dw?'knock':'gin');go('check');await rest(.8);snd('knock')}T.discard(1,c,k);const o=herCard(c,herHand(),BACK);outCard(o,k);ui();
 if(k){await rest(1.2);return}
 const cl=R.claim(T);if(cl&&time>(G.lnEnd||0)&&G.cq!=T.turns-2){G.cq=T.turns;await rest(.35);say(cl.k,4.5);later(.75,()=>tell(R.tell(cl.lie),0));doubt(cl.lie,cl.d)}await rest(.3)}
// 레나의 말을 의심하기
function doubt(lie,d,num){const T=G.T,n=Math.min(Math.round(T.ante/20)*10,T.st[0],T.st[1]);if(n<=0)return;choices([[`거짓말이지? ${fmt(n)} 걸게`,()=>{if(!T.done&&T.no==G.T.no){G.lnEnd=time;G.st.db++;const p=lie?1:0;T.fine(p,n);P3.give('h'+p,'h'+(1-p),n);snd('chip');if(lie){G.st.dw++;snd('good');go('sulk');line(`${SAY.caught[rnd()<.5?0:1]} 사실은 ${d}점이야.`,3.4)}else{snd('bad');go('laugh');say('wrong');0}G.next=time+3;ui()}},'d']],7)}
function askHer(){const T=G.T;if(!mine_()||G.asked||T.done)return;G.asked=1;const a=G.R.number(T);choices();if(WN.on)WN.rush=1;line('몇 점 남았냐고?',1.3);learned('her');tg.gx=0;tg.gy=0;later(1.35,()=>{if(T.done)return;line(`${a.n}점.`,5);later(.6,()=>tell(G.R.tell(a.lie),0));doubt(a.lie,a.d)})}
async function question(){const T=G.T;tg.gx=0;tg.lean=.7;say('ask',7);let r=null;choices([['거의 다 됐어',()=>r='near'],['아직 멀었어',()=>r='far']],7);await until(()=>r,7);choices();tg.lean=0;if(r){G.R.said=r;G.said=r;G.st.wd++;say('hm',2)}else say('mute',2);await rest(.9)}
// ---- 결과 ----
function layRow(objs,groups,q){const L=groups.filter(g=>g.length),n=L.flat().length,k=L.length,p0=pw(q,.03),gp=.55,mx=V.wide?21.3:V.w/P3s(p0)[2]/100-1.1,sp=Math.min(1.3,(mx-k*CW-(k-1)*gp)/Math.max(1,n-k)),w=k*CW+(k-1)*gp+(n-k)*sp;let x=p0[0]-w/2+CW/2,i=0;for(const g of L){for(const c of g){const o=objs.find(o=>o.c==c);if(!o)continue;o.own='row';P3.to(o,[x,.03+i*.02,p0[2]-CH*.25],flat(0),.5,{w:i*.05,arc:1.2,dyn:false,bend:.5});o.dim=g.dim?.6:1;x+=sp;i++}x+=CW-sp+gp}}
const grp=r=>{const a=[...r.melds];if(r.lay&&r.lay.length)a.push([...r.lay]);const d=[...r.rest].sort((x,y)=>rk(x)-rk(y));d.dim=1;a.push(d);return a};
async function ending(){const T=G.T,R=G.R,d=T.done,w=d.w,s=G.st;s.hands=T.no;ui();if(WN.on)await drinkDone();
 if(d.why=='empty')rule('카드가 다 떨어졌어요. 판돈은 돌려받아요',4);else if(d.why!='fold'){await rest(.3);for(const o of G.sk)P3.to(o,pw(PO().as,o.p[1]),o.q,.4,{dyn:false,arc:.3});for(const o of G.dc)P3.to(o,pw(PO().as,o.p[1]+.8),o.q,.4,{dyn:false,arc:.3});await rest(.35);
  const L=T.knocker?[1,0]:[0,1];for(const p of L){if(p){const a=T.cards[1].map(c=>P3.card(c,herHand(),BACK));G.rn=0;go('fold');layRow(a,grp(T.R[1]),PO().rr)}else{const f=HD.fan;HD.fan=[];layRow(f,grp(T.R[0]),PO().mr)}snd('card');await rest(1.25)}
  const a=T.R[0].dw,b=T.R[1].dw;num('fd',a);num('fe',b);place();if(d.why=='gin'&&(SEEN.gin||0)<3){learned('gin');rule('남는 카드가 없으면 25점을 더 받아요',5)}else if(d.why=='under'&&(SEEN.un||0)<3){learned('un');rule('노크한 쪽보다 낮거나 같으면 25점을 더 받아요',5)}else if(d.why=='knock'&&(SEEN.dif||0)<2){learned('dif');rule('점수가 낮은 쪽이 이겨요. 차이만큼 칩도 받아요',5)}
  for(const x of G.myR)R.learn(x);if(G.said){const lie=G.said=='near'?a>T.lim+6:a<=T.lim+3;R.hear(lie);if(lie)s.lz++}}G.said='';
 const all=P3.sum('pot');if(w==1){say('win');go('win');later(1.1,()=>{P3.potTo('h1',all,.8);if(d.ex)P3.give('h0','h1',d.ex)});await rest(2.6)}else if(w==0){snd('good');say(d.why=='under'?'under':'lose');go(d.pot+d.ex>400?'lose':'sulk');P3.potTo('h0',all,.8);if(d.ex)later(.5,()=>P3.give('h1','h0',d.ex));await rest(2)}else{P3.potTo('h0',all/2);P3.potTo('h1',all/2);await rest(1.2)}
 P3.settle('h0',T.st[0]);P3.settle('h1',T.st[1]);ui()}
const DK={x:1,to:.82,cx:1300,cy:3050};
function lightTick(dt){DK.x+=(DK.to-DK.x)*(1-Math.exp(-dt*(DK.to?1.6:3.1)))}
async function match(){WN.V=WN.V0;WN.sips=0;G.dk=0;let lv=0;try{lv=+localStorage.renaGin||0}catch(e){}G.lv=lv;G.T=new Table;G.R=new Rena(rnd,lv);G.st={hands:0,db:0,dw:0,wd:0,lz:0};G.said='';for(const o of P3.o.filter(o=>o.k=='c'&&o!=G.flip))P3.del(o);G.sk=[];G.dc=[];rainChips();$('g').className='play';await rest(1.5);if((SEEN.meld||0)<2){learned('meld');line('진 러미, 알지? 같은 숫자나 이어진 무늬로 세 장씩 묶는 거야.',5);await rest(4.4);line('못 묶은 카드는 그대로 점수가 돼. A는 1점, 그림 카드는 10점.',4.6);await rest(4.2);line('점수가 낮은 쪽이 판돈을 다 가져가. 쉽지?',3.8);await rest(3.4)}
 while(G.T.st[0]>0&&G.T.st[1]>0){await play();if(G.T.st[0]<=0||G.T.st[1]<=0)break;G.phase='next';ui();await ask();num('fd','');num('fe','')}
 await rest(1.2);const w=G.T.st[0]>0,s=G.st;try{localStorage.renaGin=w?lv+1:0}catch(e){}go(w?'lose':'laugh');line(w?(s.dw>1?'칩도 거짓말도 다 뺏겼네. 버릇 고쳐서 올게.':'…다 가져가. 다음엔 안 져.'):'다 털렸네? 한 판 더 할래?',5);await rest(3.4);for(const i of['fr','fm','fp','fd','fe'])num(i,'');resetHand();for(const o of P3.o.filter(o=>o.k=='d'))P3.to(o,pw([PO().as[0]+2600,3000],2),flat(1,0),.4,{dyn:false,end:o=>P3.del(o)});await rest(.5)}
// 시작할 때 칩이 진짜로 쏟아졌다가 정리된다
function rainChips(){for(const p of[0,1]){P3.settle('h'+p,1000-(p?0:50),1);const a=P3.own('h'+p);a.forEach((o,i)=>{const s=[...o.p];o.p=[s[0]+Math.sin(i*2.1)*1.4,3+i*.45,s[2]-1+Math.cos(i*3.7)*.9];o.q=qm(qa(1,0,0,Math.sin(i)*.8),qa(0,0,1,Math.cos(i*2)*.8));P3.wake(o,[0,-4,0])})}later(1.15,()=>{for(const p of[0,1])P3.settle('h'+p,1000-(p?0:50))})}
async function loop(){let first=1;while(1){await door(first);first=0;await match()}}
async function boot(){nextI=1e9;down=1;st.dn.x=1;me.tU=0;me.up.x=0;G.sk=[];G.dc=[];V=view();soft('hole',512,512,(c,w,h)=>{const g=c.createRadialGradient(256,256,0,256,256,256);for(const[q,a]of[[0,0],[.045,.03],[.085,.3],[.14,.72],[.2,.92],[.3,1],[1,1]])g.addColorStop(q,`rgba(9,5,8,${a})`);c.fillStyle=g;c.fillRect(0,0,w,h)});init3();initGlass();await cardArt();await handArt();await wineArt();nightTex();await RP.init();P3.start();if(document.fonts)await document.fonts.load('700 100px Batang','50').then(()=>chipTex()).catch(()=>{});
 const wakeA=()=>{if(!AC)try{AC=new(window.AudioContext||window.webkitAudioContext)}catch(e){}if(AC&&AC.state=='suspended')AC.resume()};addEventListener('pointerup',wakeA);addEventListener('keydown',wakeA);
 $('mu').onclick=()=>{mute=!mute;$('mu').setAttribute('aria-pressed',mute);$('mu').setAttribute('aria-label',mute?'소리 켜기':'소리 끄기')};const hp=$('hp'),ho=v=>{hp.hidden=!v;$('qm').setAttribute('aria-expanded',!!v);if(v){$('hx').focus({preventScroll:true});hp.firstElementChild.scrollTop=0}else $('qm').focus({preventScroll:true})};$('qm').onclick=()=>ho(hp.hidden);$('hx').onclick=()=>ho(0);hp.onclick=e=>{if(e.target==hp)ho(0)};addEventListener('keydown',e=>{if(!hp.hidden){e.stopImmediatePropagation();if(e.key=='Escape')ho(0)}},true);handBoot();
 addEventListener('resize',()=>{V=view();P3.bounds();place();if(G.T&&G.T.put){for(const p of[0,1])P3.settle('h'+p,G.T.st[p]);for(const o of G.sk)P3.del(o);G.sk=[];if(G.dc.length&&G.phase!='show')stock();G.dc.forEach((o,i)=>{if(o.own=='di')P3.to(o,diPos(i),diQ(i),.2,{dyn:false,arc:0})})}});
 place();window.booted=1;loop().catch(e=>{console.error(e);line('…잠깐, 새로고침해 줄래?',1e9)})}
