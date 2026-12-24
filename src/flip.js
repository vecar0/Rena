// ==== 시작 연출: 손가락 위를 구르는 칩 -> 엄지로 튕김 -> 첫 베팅 ====
const HN={m:'',t:0,ph:0,off:1,offTo:0,kick:0,kv:0,w:null,o:null};let HM=null;
const HTH=[770,470];
const hnAt=()=>V.wide?{k:1.1,x:1700,y:V.y+V.h-1960}:{k:1.02,x:1216-960,y:V.y+V.h-2120};
const hsm=(a,b,x)=>{x=(x-a)/(b-a);x=x<0?0:x>1?1:x;return x*x*(3-2*x)};
async function handArt(){HM=gridMesh('h',44,44);const L=async(k,s)=>{const i=new Image;i.src=s;await i.decode();texOf(k,i)};await Promise.all([...Object.entries(HAND_ART).map(([k,a])=>L(k,a.src)),...ROLL.k.map((q,k)=>L('hr'+k,q.src))]);let t=0;for(const q of ROLL.k){q.t=t;t+=q.d}ROLL.T=t}
// 그림 위 한 점 -> 화면. 손목 돌리기, 튕기는 반동
function hnPt(x,y,back){const A=hnAt(),n=HN;let X=x,Y=y;if(back){X-=70;Y+=24}
 // 손목 돌리기: 팔 방향은 그대로 두고 폭만 좁아졌다가 넓어진다
 const cx=1480,cy=1500,dx=X-cx,dy=Y-cy,ux=-.52,uy=-.854,al=dx*ux+dy*uy,ac=-dx*uy+dy*ux,h=hsm(-150,330,al),c=1-(1-n.wd)*h;X=cx+al*ux-ac*c*uy;Y=cy+al*uy+ac*c*ux;
 // 손목을 축으로 살짝 흔들림
 const r=n.sw*hsm(-300,500,al)-n.kick*.07*hsm(-200,500,al),C=Math.cos(r),S=Math.sin(r),px=X-cx,py=Y-cy;X=cx+px*C-py*S;Y=cy+px*S+py*C;return[A.x+X*A.k+n.dx+n.off*500,A.y+Y*A.k+n.dy+n.off*2500-n.kick*46]}
function hnMesh(k,al,at){const m=HM;gl.uniform4f(uV,1,1,0,0);for(let o=0;o<m.n;o++){const p=at(m.T[o*2],m.T[o*2+1]);m.P[o*2]=p[0];m.P[o*2+1]=p[1]}gl.uniform1f(uF,al);gl.uniform1f(uD,1);gl.uniform1f(uE,0);gl.bindVertexArray(m.vao);gl.bindBuffer(gl.ARRAY_BUFFER,m.vb);gl.bufferSubData(gl.ARRAY_BUFFER,0,m.P);gl.activeTexture(gl.TEXTURE0);gl.bindTexture(gl.TEXTURE_2D,TX[k]);gl.drawElements(gl.TRIANGLES,m.cnt,gl.UNSIGNED_INT,0)}
function hnPut(k,back,dx=0,dy=0){const a=HAND_ART[k];hnMesh(k,1,(u,v)=>hnPt(a.x+a.w*u+dx,a.y+a.h*v+dy,back))}
// 애니메이션 한 장. 다음 그림 쪽으로 격자를 q 만큼 밀어 그림 사이를 잇는다
function rollCel(k,F,q,al){const R=ROLL,[c,r]=R.g;hnMesh('hr'+k,al,(u,v)=>{const X=u*(c-1),Y=v*(r-1),i=Math.min(c-2,X|0),j=Math.min(r-2,Y|0),a=X-i,b=Y-j,o=(j*c+i)*2,p=o+c*2,g=z=>(F[o+z]*(1-a)+F[o+2+z]*a)*(1-b)+(F[p+z]*(1-a)+F[p+2+z]*a)*b;return hnPt(R.x+R.w*u+g(0)*q,R.y+R.h*v+g(1)*q,1)})}
const RCS=1.62,HAX=[-.42,.907,0],HBS=qa(1,0,0,Math.PI/2);
// 지금 그림과 다음 그림, 그 사이 칩의 자리와 넘어간 각도
function rollStep(dt){const n=HN,R=ROLL,K=R.k;n.u=(n.u+dt)%R.T;let k=0;while(k<K.length-1&&n.u>=K[k+1].t)k++;const a=K[k],b=K[(k+1)%K.length],hold=Math.max(0,a.d-.125),f=Math.max(0,(n.u-a.t-hold)/(a.d-hold)),L=(x,y)=>x+(y-x)*f;if(n.k!=k&&Math.floor(b.th+.5)!=Math.floor(a.th+.5))snd('tick',.3);n.k=k;n.f=f;return{p:[L(a.c[0],b.c[0]),L(a.c[1],b.c[1])],th:L(a.th,b.th)*Math.PI,b:[L(a.b[0],b.b[0]),L(a.b[1],b.b[1])]}}
function hnTick(dt){const n=HN,o=n.o;if(!n.m)return;const t=time-n.t;n.off+=(n.offTo-n.off)*(1-Math.exp(-dt*(n.offTo?5:3.6)));n.kv+=(-n.kick*420-n.kv*19)*dt;n.kick+=n.kv*dt;n.dx=Math.sin(time*.9)*13;n.dy=Math.sin(time*1.3+1)*12;n.sw=Math.sin(time*.7)*.014;n.wd=1;const A=hnAt();
 if(n.m=='roll'){const r=n.rp=rollStep(dt);
  const c=hnPt(r.p[0],r.p[1],1);n.lay=1;if(o){o.p=at3(c[0],c[1],A.k*RCS);o.q=qm(qa(...HAX,r.th),HBS)}if(n.want&&n.off<.05){n.m='turn';n.t=time;n.c0=c;n.l0=1;n.th=r.th;n.kv=5;snd('card',.35)}}
 else if(n.m=='turn'){const u=Math.min(1,t/.46);n.wd=Math.max(.16,Math.abs(Math.cos(u*Math.PI)));n.pal=u>=.5;const z=hsm(0,1,u),e=hnPt(HTH[0],HTH[1]);const w=n.wd;const x=n.c0[0]+(A.x+HTH[0]*A.k-n.c0[0])*z,y=n.c0[1]+(A.y+HTH[1]*A.k-n.c0[1])*z-Math.sin(u*3.1416)*430;n.lay=n.l0||u>.4?1:0;n.lead=9;const a0=n.th%(2*Math.PI);if(o){o.p=at3(x,y,A.k*(RCS+(1.86-RCS)*z)*(1+.12*Math.sin(u*3.14)));const Q0=qm(qa(...HAX,a0),HBS),R=qa(1,0,0,u*2*Math.PI);o.q=qm(R,qs(Q0,HRD,z))}if(u>=1){n.m='ready';n.t=time;n.kv=-4;snd('tick',.8)}}
 else if(n.m=='ready'){n.pal=1;n.lay=1;n.sw-=.02*hsm(0,.3,t);const c=hnPt(HTH[0],HTH[1]);if(o){o.p=at3(c[0],c[1],A.k*1.86);o.q=HRD}if(HD.d&&HD.d.h=='door')n.dx+=Math.sin(time*60)*2.2*hsm(.2,1,t)}
 else if(n.m=='up'){n.pal=1;n.sw-=.02}}
const HRD=qm(qa(0,0,1,.12),qa(1,0,0,.62));
// 튕긴 칩은 포물선으로 날아가 판돈 자리에 떨어진다
function flick(){const n=HN,o=n.o,p0=[...o.p],p1=P3.potPos(0);p1[1]=CT/2+.05;const T=1.12,H=Math.max(p0[1]+6.5,21.5),up=Math.sqrt(H-p0[1]),dn=Math.sqrt(H-p1[1]),t1=T*up/(up+dn),g=2*(H-p0[1])/(t1*t1);n.m='up';n.t=time;n.kv=34;snd('ting');const t0=time,turns=7;o.own='pot';o.hand=0;let hit=0;
 o.fol=o=>{const t=time-t0,u=Math.min(1,t/T);o.p=[p0[0]+(p1[0]-p0[0])*u,H-g/2*(t-t1)**2,p0[2]+(p1[2]-p0[2])*u];o.q=qm(qa(0,0,1,.12*(1-u)),qa(1,0,0,.62-(turns*2*Math.PI+.62-.16)*u));o.air=u<t1/T*.6;if(u>=1&&!hit){hit=1;o.fol=null;o.p=p1;P3.wake(o,[.4,8.5,-.6]);o.b.setAngvel({x:-5,y:3,z:2},true);n.land=1}};
 later(.42,()=>{n.offTo=1.15})}
// 칩은 언제나 손과 손가락보다 위에 그린다
const hnBack=(c,D)=>{const n=HN,k=n.k||0,q=n.f||0,K=ROLL.k,b=n.rp.b;hnPut('hB',1,b[0],b[1]);rollCel(k,K[k].f,q,1);if(q>.02)rollCel((k+1)%K.length,K[k].r,1-q,q);if(c&&n.m=='roll')D()};
function drawHand(){const n=HN,o=n.o;if(!n.m||!HM)return;const c=o&&!o.dead,D=()=>{if(!c)return;if(!n.pal&&n.m=='roll'){const s=P3s(o.p),r=s[2]*100,z=Math.abs(Math.sin(n.rp.th));put('dark',box(s[0]-r*1.15+12,s[1]-r*1.1+22+60*z,r*2.3,r*2.3),.34*(1-.6*z))}pass3([o],{air:1,lit:1.16})};
 if(n.m=='up'&&n.off>1.05){D();return}if(n.pal)hnPut(n.m=='up'?'hU':'hR');else hnBack(c,D);if(c&&(n.pal||n.m!='roll'))D()}
// 어둠 속의 레나: 작게 그려 흐리게 번진 모습만 비친다
let SIL=0,SF=null;
function silPass(){const w=Math.max(8,Math.round(cv.width/6)),h=Math.max(8,Math.round(cv.height/6));if(!SF||SF.w!=w||SF.h!=h){if(SF){gl.deleteTexture(TX.sil);gl.deleteFramebuffer(SF.f)}const t=TX.sil=gl.createTexture();gl.activeTexture(gl.TEXTURE0);gl.bindTexture(gl.TEXTURE_2D,t);gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,w,h,0,gl.RGBA,gl.UNSIGNED_BYTE,null);for(const[p,v]of[[gl.TEXTURE_MIN_FILTER,gl.LINEAR],[gl.TEXTURE_MAG_FILTER,gl.LINEAR],[gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE],[gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE]])gl.texParameteri(gl.TEXTURE_2D,p,v);SF={w,h,f:gl.createFramebuffer()};gl.bindFramebuffer(gl.FRAMEBUFFER,SF.f);gl.framebufferTexture2D(gl.FRAMEBUFFER,gl.COLOR_ATTACHMENT0,gl.TEXTURE_2D,t,0)}
 SIL=1;gl.bindFramebuffer(gl.FRAMEBUFFER,SF.f);try{render()}finally{SIL=0;gl.bindFramebuffer(gl.FRAMEBUFFER,null)}}
function silBack(){V=view();gl.viewport(0,0,SF.w,SF.h);gl.clearColor(0,0,0,0);gl.clear(gl.COLOR_BUFFER_BIT);setCam()}
function silDraw(){if(!SF)return;const e=Math.round(cv.height*(1-(2655-V.y)/V.h));gl.enable(gl.SCISSOR_TEST);gl.scissor(0,e,cv.width,cv.height);for(let i=0;i<14;i++){const a=i*2.4,r=9+15*Math.sqrt(i),x=Math.cos(a)*r,y=Math.sin(a)*r;put('sil',(u,v)=>[V.x+x+u*V.w,V.y+y+(1-v)*V.h],.055*DK.x,.62)}gl.disable(gl.SCISSOR_TEST)}
// 어둠: 거의 완전한 검정, 테이블만 드러난다. 레나는 불이 켜질 때 나타난다
function nightTex(){const N=2048,R=9000,q=N/(2*R);soft('night',N,N,(c,w,h)=>{c.fillStyle='rgba(5,3,5,.997)';c.fillRect(0,0,w,h);c.globalCompositeOperation='destination-out';{const z=document.createElement('canvas');z.width=w;z.height=h;const t=z.getContext('2d'),X=x=>(x-1216)*q+w/2,Y=y=>(y-2700)*q+h/2;t.fillStyle='rgba(0,0,0,.42)';t.fillRect(0,0,w,h);t.save();t.translate(X(1500),Y(3120));t.scale(3000*q,1000*q);const g=t.createRadialGradient(0,0,0,0,0,1);for(let i=0;i<=8;i++){const u=i/8;g.addColorStop(u,`rgba(0,0,0,${(.72*(1-hsm(.1,1,u))).toFixed(3)})`)}t.fillStyle=g;t.fillRect(-1,-1,2,2);t.restore();t.globalCompositeOperation='destination-in';const l=t.createLinearGradient(0,Y(2630),0,Y(2790));l.addColorStop(0,'rgba(0,0,0,0)');l.addColorStop(1,'#000');t.fillStyle=l;t.fillRect(0,0,w,h);c.drawImage(z,0,0)}})}
function nightDraw(){if(DK.x>.01)put('night',box(1216-9000,2700-9000,18000,18000),DK.x)}
async function door(first){const n=HN;G.phase='door';$('g').className='';DK.to=1;for(const o of P3.o.filter(o=>o==G.flip))P3.del(o);G.flip=null;const o=n.o=G.door=P3.chip(50,'door',[0,9,-24]);o.hand=1;o.rot=0;o.glow=.18;Object.assign(n,{m:'roll',t:time,u:0,k:0,f:0,rp:rollStep(0),off:1.1,offTo:0,kick:0,kv:0,want:0,land:0,dn:0,pal:0});await ask();n.want=1;await until(()=>n.m=='ready'&&time>n.t+.16);flick();await until(()=>n.land,4);
 G.flip=o;o.glow=0;n.dn=1;snd('chip');snd('knock',.55);DK.to=0;cur.ex=null;blink=time;tg.gx=8;tg.gy=9;await rest(.65);tg.gx=0;tg.gy=0;tg.t=0;tg.p=0;await rest(.3);go('smirk');await rest(.75);n.m='';n.o=null}
