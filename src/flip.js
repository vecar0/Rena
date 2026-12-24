// ==== 시작 연출: 스페이드 A 위의 칩 -> 카드를 빼면 손 위로 떨어짐 -> 너클롤 한 번 -> 엄지로 튕김 -> 첫 베팅 ====
const HN={m:'',t:0,ph:0,off:1,offTo:0,kick:0,kv:0,w:null,o:null};let HM=null;
const HTH=[770,470];
const hnAt=()=>V.wide?{k:1.1,x:V.x+V.w/2-814,y:V.y+V.h-1960}:{k:1.02,x:1216-755,y:V.y+V.h-2120};
const hsm=(a,b,x)=>{x=(x-a)/(b-a);x=x<0?0:x>1?1:x;return x*x*(3-2*x)};
async function handArt(){HM=gridMesh('h',44,44);const L=async(k,s)=>{const i=new Image;i.src=s;await i.decode();texOf(k,i)};await Promise.all([...Object.entries(HAND_ART).map(([k,a])=>L(k,a.src)),...ROLL.k.map((q,k)=>L('hr'+k,q.src))]);ROLL.k[0].d=.12;let t=0;for(const q of ROLL.k){q.t=t;t+=q.d}ROLL.T=t}
// 그림 위 한 점 -> 화면. 손목 돌리기, 튕기는 반동
function hnPt(x,y,back){const A=hnAt(),n=HN;let X=x,Y=y;if(back){X-=70;Y+=24}
 // 손목 돌리기: 팔 방향은 그대로 두고 폭만 좁아졌다가 넓어진다
 const cx=1480,cy=1500,dx=X-cx,dy=Y-cy,ux=-.52,uy=-.854,al=dx*ux+dy*uy,ac=-dx*uy+dy*ux,h=hsm(-150,330,al),c=1-(1-n.wd)*h;X=cx+al*ux-ac*c*uy;Y=cy+al*uy+ac*c*ux;
 // 손목을 축으로 살짝 흔들림
 const r=n.sw*hsm(-300,500,al)-n.kick*.07*hsm(-200,500,al),C=Math.cos(r),S=Math.sin(r),px=X-cx,py=Y-cy;X=cx+px*C-py*S;Y=cy+px*S+py*C;return[A.x+X*A.k+n.dx+n.off*500,A.y+Y*A.k+n.dy+n.off*2500-n.kick*46]}
function hnMesh(k,al,at){const m=HM;gl.uniform4f(uV,1,1,0,0);for(let o=0;o<m.n;o++){const p=at(m.T[o*2],m.T[o*2+1]);m.P[o*2]=p[0];m.P[o*2+1]=p[1]}gl.uniform1f(uF,al);gl.uniform1f(uD,1);gl.uniform1f(uE,0);gl.bindVertexArray(m.vao);gl.bindBuffer(gl.ARRAY_BUFFER,m.vb);gl.bufferSubData(gl.ARRAY_BUFFER,0,m.P);gl.activeTexture(gl.TEXTURE0);gl.bindTexture(gl.TEXTURE_2D,TX[k]);gl.drawElements(gl.TRIANGLES,m.cnt,gl.UNSIGNED_INT,0)}
function hnPut(k,back,dx=0,dy=0){const a=HAND_ART[k];hnMesh(k,1,(u,v)=>hnPt(a.x+a.w*u+dx,a.y+a.h*v+dy,back))}
// 애니메이션 한 장: 그린 그대로 놓는다. 늘리거나 겹치지 않는다
// 그림과 그림 사이: 손가락이 실제로 움직인 방향으로 앞 그림을 밀고, 절반을 넘으면 뒤 그림을 당겨 온다
function rollCel(k,t){const R=ROLL,F=ROLLF,N=F.n,z=k<R.k.length-1&&t>0,b=z&&t>=.5,o=(2*k+(b?1:0))*N*N*2,q=z?(b?1-t:t):0;hnMesh('hr'+(b?k+1:k),1,(u,v)=>{const i=o+(Math.round(v*(N-1))*N+Math.round(u*(N-1)))*2;return hnPt(R.x+R.w*(u+(q?F.d[i]*q/F.w:0)),R.y+R.h*(v+(q?F.d[i+1]*q/F.h:0)),1)})}
// 보는 방향으로 돌려 놓기: 화면 가장자리에서도 그림과 같은 기울기로 보인다
const facing=p=>{const v=[-p[0],24-p[1],-p[2]],l=Math.hypot(...v),x=-v[1]/l,y=v[0]/l,s=Math.hypot(x,y)||1;return qa(x/s,y/s,0,Math.acos(v[2]/l))};
const HBS=qa(1,0,0,Math.PI/2);
// 지금 그림과 그 그림 속 칩의 자리, 크기, 기울기
function rollStep(dt){const n=HN,R=ROLL,K=R.k;n.u=(n.u+dt)%R.T;let k=0;while(k<K.length-1&&n.u>=K[k+1].t)k++;const a=K[k];if(n.k!=k&&Math.floor(K[(k+1)%K.length].th+.5)!=Math.floor(a.th+.5))snd('tick',.3);n.k=k;const e=K[Math.min(k+1,K.length-1)],f=n.f=e==a?0:Math.min(1,(n.u-a.t)/a.d),L=(x,y)=>x+(y-x)*f;return{p:a.c.map((v,i)=>L(v,e.c[i])),th:L(a.th,e.th)*Math.PI,b:a.b.map((v,i)=>L(v,e.b[i])),s:L(a.r,e.r)*1.06/100,ax:(v=>{const l=Math.hypot(...v);return[v[0]/l,v[1]/l,0]})(a.a.map((v,i)=>L(v,e.a[i])))}}
// 화면 가운데의 카드. 끌면 카드만 따라오고 칩은 제자리에 버틴다
const acAt=()=>({x:V.x+V.w/2,y:V.y+V.h*(V.wide?.45:.45),s:V.wide?5.7:5.5});
function aceTick(){const n=HN,o=n.o,a=n.ace,C=acAt(),A=hnAt(),t=time-n.t,d=HD.d&&HD.d.h=='door'?HD.d:null,br=Math.sin(time*1.1)*14;
 if(n.m=='card'){let x=0,y=0;if(d){x=d.x-d.sx;y=d.y-d.sy}else{const q=time-n.t-1.6,c=q>0?q%3.4:9;x=c<.7?70*Math.sin(c/.7*Math.PI)**2:0}const e=1-Math.exp(-(d?.45:.2));n.ax_+=(x-n.ax_)*e;n.ay_+=(y-n.ay_)*e;const l=Math.hypot(n.ax_,n.ay_);if(d&&Math.hypot(x,y)>620&&G.ans)G.ans();
  n.cr=n.ax_*.00012;a.p=at3(C.x+n.ax_,C.y+br+n.ay_,3);a.z=C.s/3;a.q=qm(facing(a.p),stand(n.cr,.17));const j=Math.min(1,l/300);o.p=at3(C.x+n.ax_*.10+Math.sin(time*47)*5*j,C.y+br+n.ay_*.10+Math.sin(time*39)*4*j,3.7);o.q=qm(facing(o.p),stand(Math.sin(time*31)*.012*j,.17))}
 else if(n.m=='drop'){ // 카드는 빠져나가고, 칩은 잠깐 버티다 손 위로 떨어진다
  const u=t,k=3200*u+19000*u*u;a.p=at3(C.x+n.ax_+n.dir[0]*k,C.y+n.by+n.ay_+n.dir[1]*k,3);a.z=C.s/3;a.q=qm(facing(a.p),stand(n.cr+n.dir[0]*u*.9,.17));if(u>.7)a.hide=1;
  const T0=.13,T=.47,f=Math.max(0,Math.min(1,(u-T0)/T)),g=f*f,R=ROLL.k[0],c=hnPt(R.c[0],R.c[1],1),x0=C.x+n.ax_*.10,y0=C.y+n.by+n.ay_*.10,s1=A.k*R.r*1.06/100;
  o.p=at3(x0+(c[0]-x0)*f,y0+(c[1]-y0)*g,3.7+(s1-3.7)*hsm(0,1,f));const Q0=qm(facing(o.p),stand(0,.17)),Q1=qm(facing(o.p),qm(qa(...R.a,0,R.th*Math.PI),HBS));o.q=qm(qa(1,0,0,2*Math.PI*hsm(0,1,f)),qs(Q0,Q1,f));if(f<=0)o.q=Q0;
  if(f>=1){n.m='roll';n.t=time;n.u=n.tot=0;n.kv=-11;snd('chip',.8);snd('tick',.6)}}}
function acePull(){const n=HN,l=Math.hypot(n.ax_,n.ay_);if(n.m!='card')return;n.dir=l>90?[n.ax_/l,n.ay_/l]:[.97,-.24];n.by=Math.sin(time*1.1)*14;n.m='drop';n.t=time;n.offTo=0;snd('card')}
function aceDraw(){const n=HN,o=n.o,a=n.ace;if(n.m!='card'&&n.m!='drop')return;const f=n.m=='drop'?Math.min(1,(time-n.t)/.2):0,q=P3s(o.p),h=n.in;if(!a.hide){const c=P3s(a.p);c[2]*=a.z;put('dark',box(c[0]-c[2]*230,c[1]-c[2]*250,c[2]*480,c[2]*590),.5*h);pass3([a],{air:1});if(f<1)put('dark',box(q[0]-q[2]*122,q[1]-q[2]*100,q[2]*262,q[2]*262),.75*(1-f))}}
function hnTick(dt){const n=HN,o=n.o;if(!n.m)return;const t=time-n.t;if(n.m=='card'||n.m=='drop')n.in=Math.min(1,n.in+dt*1.4);n.off+=(n.offTo-n.off)*(1-Math.exp(-dt*(n.offTo?5:9)));n.kv+=(-n.kick*420-n.kv*19)*dt;n.kick+=n.kv*dt;n.dx=Math.sin(time*.9)*13;n.dy=Math.sin(time*1.3+1)*12;n.sw=Math.sin(time*.7)*.014;n.wd=1;const A=hnAt();
 if(n.m=='card'||n.m=='drop'){n.wd=1;if(n.m=='card')n.off=1.1;aceTick();if(n.m!='roll')return}
 if(n.m=='roll'){n.tot+=dt;const lt=ROLL.k[ROLL.k.length-1].t,fin=n.tot>=lt;if(fin)n.u=lt+1e-4;const r=n.rp=rollStep(fin?0:dt);
  const c=hnPt(r.p[0],r.p[1],1);n.lay=1;if(o){o.p=at3(c[0],c[1],A.k*r.s);o.q=qm(facing(o.p),qm(qa(...r.ax,r.th),HBS))}if(fin){n.m='turn';n.t=time;n.c0=c;n.l0=1;n.th=r.th;n.ax=r.ax;n.s0=r.s;n.kv=5;snd('card',.35)}}
 else if(n.m=='turn'){const u=Math.min(1,t/.38);n.wd=.5+.5*Math.abs(Math.cos(u*Math.PI));n.pal=u>=.5;const z=hsm(0,1,u),e=hnPt(HTH[0],HTH[1]);const w=n.wd;const x=n.c0[0]+(A.x+HTH[0]*A.k-n.c0[0])*z,y=n.c0[1]+(A.y+HTH[1]*A.k-n.c0[1])*z-Math.sin(u*3.1416)*430;n.lay=n.l0||u>.4?1:0;n.lead=9;const a0=n.th%(2*Math.PI);if(o){o.p=at3(x,y,A.k*(n.s0+(1.86-n.s0)*z)*(1+.12*Math.sin(u*3.14)));const Q0=qm(facing(o.p),qm(qa(...n.ax,a0),HBS)),R=qa(1,0,0,u*2*Math.PI);o.q=qm(R,qs(Q0,HRD,z))}if(u>=1){n.m='ready';n.t=time;n.kv=-4;snd('tick',.8)}}
 else if(n.m=='ready'){n.pal=1;n.lay=1;n.sw-=.02*hsm(0,.3,t);const c=hnPt(HTH[0],HTH[1]);if(o){o.p=at3(c[0],c[1],A.k*1.86);o.q=HRD}if(HD.d&&HD.d.h=='door')n.dx+=Math.sin(time*60)*2.2*hsm(.2,1,t)}
 else if(n.m=='up'){n.pal=1;n.sw-=.02}}
const HRD=qm(qa(0,0,1,.12),qa(1,0,0,.62));
// 튕긴 칩은 포물선으로 날아가 판돈 자리에 떨어진다
function flick(){const n=HN,o=n.o,p0=[...o.p],p1=P3.potPos(0);p1[1]=CT/2+.05;const T=1.12,H=Math.max(p0[1]+6.5,21.5),up=Math.sqrt(H-p0[1]),dn=Math.sqrt(H-p1[1]),t1=T*up/(up+dn),g=2*(H-p0[1])/(t1*t1);n.m='up';n.t=time;n.kv=34;snd('ting');const t0=time,turns=7;o.own='pot';o.hand=0;let hit=0;
 o.fol=o=>{const t=time-t0,u=Math.min(1,t/T);o.p=[p0[0]+(p1[0]-p0[0])*u,H-g/2*(t-t1)**2,p0[2]+(p1[2]-p0[2])*u];o.q=qm(qa(0,0,1,.12*(1-u)),qa(1,0,0,.62-(turns*2*Math.PI+.62-.16)*u));o.air=u<t1/T*.6;if(u>=1&&!hit){hit=1;o.fol=null;o.p=p1;P3.wake(o,[.4,8.5,-.6]);o.b.setAngvel({x:-5,y:3,z:2},true);n.land=1}};
 later(.42,()=>{n.offTo=1.15})}
// 칩은 언제나 손과 손가락보다 위에 그린다
const hnBack=()=>{const n=HN;if(n.m!='roll'){hnPut('hF',1);return}const b=n.rp.b;hnPut('hB',1,b[0],b[1]);rollCel(n.k||0,n.f||0)};
function drawHand(){const n=HN,o=n.o;if(!n.m||!HM)return;const c=o&&!o.dead,D=()=>{if(c)pass3([o],{air:1,lit:1.08})};
 if(n.m=='up'&&n.off>1.05){D();return}if(n.m=='card'||n.m=='drop'){if(n.m=='drop')hnPut('hF',1);aceDraw();D();return}if(n.pal)hnPut(n.m=='up'?'hU':'hR');else hnBack();D()}
// 어둠 속의 레나: 작게 그려 흐리게 번진 모습만 비친다
let SIL=0,SF=null;
function silPass(){const w=Math.max(8,Math.round(cv.width/6)),h=Math.max(8,Math.round(cv.height/6));if(!SF||SF.w!=w||SF.h!=h){if(SF){gl.deleteTexture(TX.sil);gl.deleteFramebuffer(SF.f)}const t=TX.sil=gl.createTexture();gl.activeTexture(gl.TEXTURE0);gl.bindTexture(gl.TEXTURE_2D,t);gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,w,h,0,gl.RGBA,gl.UNSIGNED_BYTE,null);for(const[p,v]of[[gl.TEXTURE_MIN_FILTER,gl.LINEAR],[gl.TEXTURE_MAG_FILTER,gl.LINEAR],[gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE],[gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE]])gl.texParameteri(gl.TEXTURE_2D,p,v);SF={w,h,f:gl.createFramebuffer()};gl.bindFramebuffer(gl.FRAMEBUFFER,SF.f);gl.framebufferTexture2D(gl.FRAMEBUFFER,gl.COLOR_ATTACHMENT0,gl.TEXTURE_2D,t,0)}
 SIL=1;gl.bindFramebuffer(gl.FRAMEBUFFER,SF.f);try{render()}finally{SIL=0;gl.bindFramebuffer(gl.FRAMEBUFFER,null)}}
function silBack(){V=view();gl.viewport(0,0,SF.w,SF.h);gl.clearColor(0,0,0,0);gl.clear(gl.COLOR_BUFFER_BIT);setCam()}
function silDraw(){if(!SF)return;const e=Math.round(cv.height*(1-(2655-V.y)/V.h));gl.enable(gl.SCISSOR_TEST);gl.scissor(0,e,cv.width,cv.height);for(let i=0;i<14;i++){const a=i*2.4,r=9+15*Math.sqrt(i),x=Math.cos(a)*r,y=Math.sin(a)*r;put('sil',(u,v)=>[V.x+x+u*V.w,V.y+y+(1-v)*V.h],.055*DK.x,.62)}gl.disable(gl.SCISSOR_TEST)}
// 어둠: 거의 완전한 검정, 테이블만 드러난다. 레나는 불이 켜질 때 나타난다
function nightTex(){const N=2048,R=9000,q=N/(2*R);soft('night',N,N,(c,w,h)=>{c.fillStyle='rgba(5,3,5,.997)';c.fillRect(0,0,w,h);c.globalCompositeOperation='destination-out';{const z=document.createElement('canvas');z.width=w;z.height=h;const t=z.getContext('2d'),X=x=>(x-1216)*q+w/2,Y=y=>(y-2700)*q+h/2;t.fillStyle='rgba(0,0,0,.42)';t.fillRect(0,0,w,h);t.save();t.translate(X(1500),Y(3120));t.scale(3000*q,1000*q);const g=t.createRadialGradient(0,0,0,0,0,1);for(let i=0;i<=8;i++){const u=i/8;g.addColorStop(u,`rgba(0,0,0,${(.72*(1-hsm(.1,1,u))).toFixed(3)})`)}t.fillStyle=g;t.fillRect(-1,-1,2,2);t.restore();t.globalCompositeOperation='destination-in';const l=t.createLinearGradient(0,Y(2630),0,Y(2790));l.addColorStop(0,'rgba(0,0,0,0)');l.addColorStop(1,'#000');t.fillStyle=l;t.fillRect(0,0,w,h);c.drawImage(z,0,0)}})}
function nightDraw(){if(DK.x>.01)put('night',box(1216-9000,2700-9000,18000,18000),DK.x)}
async function door(first){const n=HN;G.phase='door';$('g').className='';DK.to=1;for(const o of P3.o.filter(o=>o==G.flip))P3.del(o);G.flip=null;const o=n.o=G.door=P3.chip(50,'door',[0,9,-24]);o.hand=1;o.rot=0;o.glow=.18;Object.assign(n,{m:'card',t:time,u:0,k:0,f:0,tot:0,in:0,ax_:0,ay_:0,cr:0,rp:rollStep(0),off:1.1,offTo:1.1,kick:0,kv:0,want:0,land:0,dn:0,pal:0});const ace=n.ace=P3.card(0,[0,9,-24],QU,'door');ace.hand=1;ace.dim=1.02;await ask();acePull();await until(()=>n.m=='ready'&&time>n.t+.05);P3.del(ace);flick();await until(()=>n.land,4);
 G.flip=o;o.glow=0;n.dn=1;snd('chip');snd('knock',.55);DK.to=0;cur.ex=null;blink=time;tg.gx=8;tg.gy=9;await rest(.65);tg.gx=0;tg.gy=0;tg.t=0;tg.p=0;await rest(.3);go('smirk');await rest(.75);n.m='';n.o=null}
