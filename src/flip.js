// ==== 시작 연출: 손가락 위를 구르는 칩 -> 엄지로 튕김 -> 첫 베팅 ====
const HN={m:'',t:0,ph:0,off:1,offTo:0,kick:0,kv:0,w:null,L:[0,0,0,0],o:null};let HM=null;
const HFC=[[650,545],[880,470],[1125,472],[1318,512]],HGP=[[500,560],[770,515],[1005,455],[1235,508],[1445,560]],HTH=[770,470];
const hnAt=()=>V.wide?{k:1.1,x:1700,y:V.y+V.h-1960}:{k:1.02,x:1216-960,y:V.y+V.h-2120};
const hsm=(a,b,x)=>{x=(x-a)/(b-a);x=x<0?0:x>1?1:x;return x*x*(3-2*x)};
async function handArt(){HM=gridMesh('h',44,44);await Promise.all(Object.entries(HAND_ART).map(async([k,a])=>{const i=new Image;i.src=a.src;await i.decode();texOf(k,i)}))}
// 그림 위 한 점 -> 화면. 손가락 들기, 손목 돌리기, 튕기는 반동
function hnPt(x,y,back){const A=hnAt(),n=HN;let X=x,Y=y;if(back){const a=x-(y-510)*.9,b=hsm(690,430,y);if(b>0){const g=[765,1053,1238],w=[1-hsm(g[0]-20,g[0]+20,a),0,0,hsm(g[2]-20,g[2]+20,a)];w[1]=hsm(g[0]-20,g[0]+20,a)*(1-hsm(g[1]-20,g[1]+20,a));w[2]=hsm(g[1]-20,g[1]+20,a)*(1-hsm(g[2]-20,g[2]+20,a));let l=0;for(let i=0;i<4;i++)l+=w[i]*n.L[i];l*=b;X-=l*34;Y-=l*40}X-=70;Y+=24}
 // 손목 돌리기: 팔 방향은 그대로 두고 폭만 좁아졌다가 넓어진다
 const cx=1480,cy=1500,dx=X-cx,dy=Y-cy,ux=-.52,uy=-.854,al=dx*ux+dy*uy,ac=-dx*uy+dy*ux,h=hsm(-150,330,al),c=1-(1-n.wd)*h;X=cx+al*ux-ac*c*uy;Y=cy+al*uy+ac*c*ux;
 // 손목을 축으로 살짝 흔들림
 const r=n.sw*hsm(-300,500,al)-n.kick*.07*hsm(-200,500,al),C=Math.cos(r),S=Math.sin(r),px=X-cx,py=Y-cy;X=cx+px*C-py*S;Y=cy+px*S+py*C;return[A.x+X*A.k+n.dx+n.off*500,A.y+Y*A.k+n.dy+n.off*2500-n.kick*46]}
function hnPut(k,back){const a=HAND_ART[k],m=HM;gl.uniform4f(uV,1,1,0,0);for(let o=0;o<m.n;o++){const p=hnPt(a.x+a.w*m.T[o*2],a.y+a.h*m.T[o*2+1],back);m.P[o*2]=p[0];m.P[o*2+1]=p[1]}gl.uniform1f(uF,1);gl.uniform1f(uD,1);gl.uniform1f(uE,0);gl.bindVertexArray(m.vao);gl.bindBuffer(gl.ARRAY_BUFFER,m.vb);gl.bufferSubData(gl.ARRAY_BUFFER,0,m.P);gl.activeTexture(gl.TEXTURE0);gl.bindTexture(gl.TEXTURE_2D,TX[k]);gl.drawElements(gl.TRIANGLES,m.cnt,gl.UNSIGNED_INT,0)}
const HAX=[-.66,.75,0],HBS=qa(1,0,0,Math.PI/2);
// 구르기 한 바퀴: 검지 중지 약지 소지 차례로 넘어가고, 손 아래로 돌아온다. 0~4 손가락 위, 4~5.6 손 아래
const HLP=5.7;
function rollPose(ph){const mix=(a,b,t)=>[a[0]+(b[0]-a[0])*t,a[1]+(b[1]-a[1])*t],turn=Math.floor(ph/HLP);ph-=turn*HLP;let p,th,lay,s=1,lead=9;
 if(ph<5){const k=Math.floor(ph),f=ph-k,e=hsm(.06,.94,f),t=e*Math.PI,u=(1-Math.cos(t))/2;th=(k+turn*7)*Math.PI+t;const a=k?HFC[k-1]:[700,700],b=k<4?HFC[k]:[1230,720];p=u<.5?mix(a,HGP[k],u*2):mix(HGP[k],b,u*2-1);if(k==0&&u<.5||k==4&&u>=.5)lay=0;else lay=1;s=lay?1+.1*Math.sin(t):.93;p[1]-=lay?26*Math.sin(t):0;lead=u<.5?k:k+1}
 else{const q=hsm(0,1,(ph-5)/(HLP-5));p=[1230-530*q,720+60*Math.sin(q*3.14)-20*q];th=(5+turn*7)*Math.PI+q*2*Math.PI;lay=0;s=.9}
 return{p,th,lay,s,lead,f:ph}}
function hnTick(dt){const n=HN,o=n.o;if(!n.m)return;const t=time-n.t;n.off+=(n.offTo-n.off)*(1-Math.exp(-dt*(n.offTo?5:3.6)));n.kv+=(-n.kick*420-n.kv*19)*dt;n.kick+=n.kv*dt;n.dx=Math.sin(time*.9)*13;n.dy=Math.sin(time*1.3+1)*12;n.sw=Math.sin(time*.7)*.014;n.wd=1;const A=hnAt();
 if(n.m=='roll'){n.ph+=dt*(n.ph%HLP>4.5||n.ph%HLP<.35?5.2:2.9);const r=rollPose(n.ph),q=Math.floor(n.ph);if(q!=n.pq){n.pq=q;if(r.f<5)snd('tick',.28)}for(let j=0;j<4;j++){const g=(a,w)=>Math.exp(-(((r.f-a)/w)**2)),l=1.05*g(j+.52,.3)-.85*g(j+1.2,.3);n.L[j]+=(l-n.L[j])*(1-Math.exp(-dt*22))}n.sw+=.012*Math.sin(r.f*1.1);
  const c=hnPt(r.p[0],r.p[1],1);n.lay=r.lay;n.lead=r.lead;if(o){o.p=at3(c[0],c[1],A.k*1.86*r.s);o.q=qm(qa(...HAX,r.th),HBS)}if(n.want&&n.off<.05){n.m='turn';n.t=time;n.c0=c;n.l0=r.lay;n.th=r.th;n.kv=5;snd('card',.35)}}
 else if(n.m=='turn'){const u=Math.min(1,t/.46);n.wd=Math.max(.16,Math.abs(Math.cos(u*Math.PI)));for(let j=0;j<4;j++)n.L[j]*=.8;n.pal=u>=.5;const z=hsm(0,1,u),e=hnPt(HTH[0],HTH[1]);const w=n.wd;const x=n.c0[0]+(A.x+HTH[0]*A.k-n.c0[0])*z,y=n.c0[1]+(A.y+HTH[1]*A.k-n.c0[1])*z-Math.sin(u*3.1416)*430;n.lay=n.l0||u>.4?1:0;n.lead=9;const a0=n.th%(2*Math.PI);if(o){o.p=at3(x,y,A.k*1.86*(1+.12*Math.sin(u*3.14)));const Q0=qm(qa(...HAX,a0),HBS),R=qa(1,0,0,u*2*Math.PI);o.q=qm(R,qs(Q0,HRD,z))}if(u>=1){n.m='ready';n.t=time;n.kv=-4;snd('tick',.8)}}
 else if(n.m=='ready'){n.pal=1;n.lay=1;n.sw-=.02*hsm(0,.3,t);const c=hnPt(HTH[0],HTH[1]);if(o){o.p=at3(c[0],c[1],A.k*1.86);o.q=HRD}if(HD.d&&HD.d.h=='door')n.dx+=Math.sin(time*60)*2.2*hsm(.2,1,t)}
 else if(n.m=='up'){n.pal=1;n.sw-=.02}}
const HRD=qm(qa(0,0,1,.12),qa(1,0,0,.62));
// 튕긴 칩은 포물선으로 날아가 판돈 자리에 떨어진다
function flick(){const n=HN,o=n.o,p0=[...o.p],p1=P3.potPos(0);p1[1]=CT/2+.05;const T=1.12,H=Math.max(p0[1]+6.5,21.5),up=Math.sqrt(H-p0[1]),dn=Math.sqrt(H-p1[1]),t1=T*up/(up+dn),g=2*(H-p0[1])/(t1*t1);n.m='up';n.t=time;n.kv=34;snd('ting');const t0=time,turns=7;o.own='pot';o.hand=0;let hit=0;
 o.fol=o=>{const t=time-t0,u=Math.min(1,t/T);o.p=[p0[0]+(p1[0]-p0[0])*u,H-g/2*(t-t1)**2,p0[2]+(p1[2]-p0[2])*u];o.q=qm(qa(0,0,1,.12*(1-u)),qa(1,0,0,.62-(turns*2*Math.PI+.62-.16)*u));o.air=u<t1/T*.6;if(u>=1&&!hit){hit=1;o.fol=null;o.p=p1;P3.wake(o,[.4,8.5,-.6]);o.b.setAngvel({x:-5,y:3,z:2},true);n.land=1}};
 later(.42,()=>{n.offTo=1.15})}
function drawHand(){const n=HN,o=n.o;if(!n.m||!HM)return;const c=o&&!o.dead,D=()=>{if(!c)return;if(!n.pal&&n.lay&&n.m=='roll'){const s=P3s(o.p),r=s[2]*100;put('dark',box(s[0]-r*1.25+14,s[1]-r*1.2+26,r*2.5,r*2.5),.42)}pass3([o],{air:1,lit:1.16})};
 if(c&&!n.lay)D();if(n.m=='up'&&n.off>1.05){D();return}if(n.pal)hnPut(n.m=='up'?'hU':'hR');else hnPut('hB',1);if(c&&n.lay){D();if(!n.pal&&n.m=='roll')for(let i=Math.max(1,n.lead);i<4;i++)hnPut('hf'+i,1)}}
// 어둠: 거의 완전한 검정, 테이블만 드러난다. 레나는 불이 켜질 때 나타난다
function nightTex(){const N=2048,R=9000,q=N/(2*R);soft('night',N,N,(c,w,h)=>{c.fillStyle='rgba(5,3,5,.997)';c.fillRect(0,0,w,h);c.globalCompositeOperation='destination-out';{const z=document.createElement('canvas');z.width=w;z.height=h;const t=z.getContext('2d'),X=x=>(x-1216)*q+w/2,Y=y=>(y-2700)*q+h/2;t.fillStyle='rgba(0,0,0,.42)';t.fillRect(0,0,w,h);t.save();t.translate(X(1500),Y(3120));t.scale(3000*q,1000*q);const g=t.createRadialGradient(0,0,0,0,0,1);for(let i=0;i<=8;i++){const u=i/8;g.addColorStop(u,`rgba(0,0,0,${(.72*(1-hsm(.1,1,u))).toFixed(3)})`)}t.fillStyle=g;t.fillRect(-1,-1,2,2);t.restore();t.globalCompositeOperation='destination-in';const l=t.createLinearGradient(0,Y(2630),0,Y(2790));l.addColorStop(0,'rgba(0,0,0,0)');l.addColorStop(1,'#000');t.fillStyle=l;t.fillRect(0,0,w,h);c.drawImage(z,0,0)}})}
function nightDraw(){if(DK.x>.01)put('night',box(1216-9000,2700-9000,18000,18000),DK.x)}
async function door(first){const n=HN;G.phase='door';$('g').className='';DK.to=1;for(const o of P3.o.filter(o=>o==G.flip))P3.del(o);G.flip=null;const o=n.o=G.door=P3.chip(50,'door',[0,9,-24]);o.hand=1;o.rot=0;o.glow=.18;Object.assign(n,{m:'roll',t:time,ph:0,off:1.1,offTo:0,kick:0,kv:0,want:0,land:0,dn:0,pal:0,L:[0,0,0,0]});await ask();n.want=1;await until(()=>n.m=='ready'&&time>n.t+.16);flick();await until(()=>n.land,4);
 G.flip=o;o.glow=0;n.dn=1;snd('chip');snd('knock',.55);DK.to=0;cur.ex=null;blink=time;tg.gx=8;tg.gy=9;await rest(.65);tg.gx=0;tg.gy=0;tg.t=0;tg.p=0;await rest(.3);go('smirk');await rest(.75);n.m='';n.o=null}
