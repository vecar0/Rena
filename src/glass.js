// ==== 와인잔: 3D 유리와 흐르는 와인, 레나가 들어 마시는 동작 ====
// 잔의 옆모습 [반지름, 높이]. 한 단위는 100
const GO=[[0,0],[1.02,.0],[1.08,.03],[1.05,.075],[.7,.13],[.3,.24],[.17,.5],[.145,1.2],[.14,2.2],[.16,2.75],[.3,3.02],[.72,3.22],[1.12,3.6],[1.38,4.15],[1.46,4.7],[1.42,5.35],[1.29,6.1],[1.13,6.85],[1.1,6.98]],GI=[[0,3.14],[.35,3.17],[.7,3.3],[1.06,3.65],[1.32,4.18],[1.4,4.7],[1.36,5.35],[1.23,6.1],[1.07,6.85],[1.05,6.98]],GRm=1.07,GRy=6.96,GYc=4.8,GRP=1.4;
const WN={tab:null,p:[0,0,0],q:[0,0,0,1],V:.44,V0:.44,lv:0,ax:0,az:0,vx:0,vz:0,m:[0,0,0],mv:[0,0,0],pc:null,pv:[0,0,0],on:0,t:0,u:0,b:0,al:0,ma:1,mo:0,wet:new Float32Array(48*32),w8:new Uint8Array(48*32),act:0,sips:0,fl:0,G:[0,0],E:[0,0],r:0,rush:0};
const qr=(q,v)=>{const x=q[0],y=q[1],z=q[2],w=q[3],a=y*v[2]-z*v[1]+w*v[0],b=z*v[0]-x*v[2]+w*v[1],c=x*v[1]-y*v[0]+w*v[2];return[v[0]+2*(y*c-z*b),v[1]+2*(z*a-x*c),v[2]+2*(x*b-y*a)]},radI=y=>{for(let i=1;i<GI.length;i++)if(y<=GI[i][1]){const a=GI[i-1],b=GI[i];return a[0]+(b[0]-a[0])*(y-a[1])/(b[1]-a[1]||1)}return GRm};
// 잔 속을 고르게 채운 점들: 기울기가 어떻든 와인의 양이 그대로가 되는 수면 높이를 구한다
const WPT=(()=>{const a=[];let i=0;while(a.length<1400){i++;const h=(k,b)=>{let f=1,r=0;while(k){f/=b;r+=f*(k%b);k=Math.floor(k/b)}return r},x=h(i,2)*2.8-1.4,z=h(i,3)*2.8-1.4,y=3.14+h(i,5)*3.84;if(Math.hypot(x,z)<radI(y))a.push([x,y-GYc,z])}return a})(),WH=new Float32Array(1400);
function wineLevel(V){const n=WPT.length,q=WN.q,a=2*(q[0]*q[1]+q[3]*q[2]),b=1-2*(q[0]*q[0]+q[2]*q[2]),c=2*(q[1]*q[2]-q[3]*q[0]);for(let i=0;i<n;i++){const p=WPT[i];WH[i]=p[0]*a+p[1]*b+p[2]*c}WH.sort();const k=V*n,w=14;let s=0,m=0;for(let i=Math.max(0,Math.floor(k)-w);i<=Math.min(n-1,k+w);i++){s+=WH[i];m++}return m?s/m:WH[0]}
const glassHome=()=>W3(1255,2890,0),glassC=()=>{const c=qr(WN.q,[0,GYc,0]);return[WN.p[0]+c[0],WN.p[1]+c[1],WN.p[2]+c[2]]};
// 가장 낮은 잔 입구(입술이 닿는 곳)
const rimLow=q=>{const u=qr(q,[0,1,0]),h=Math.hypot(u[0],u[2])||1,d=[u[0]*u[1]/h,-h,u[2]*u[1]/h];return[u[0]*GRy+d[0]*GRm,u[1]*GRy+d[1]*GRm,u[2]*GRy+d[2]*GRm]};
const lips=()=>{const m=LY.p_m_sus;deform(m);let x=0,y=0;for(let o=0;o<m.n;o++){x+=m.P[o*2];y+=m.P[o*2+1]}return[x/m.n+4,y/m.n+2]};
const mixA=(a,b,t)=>a.map((v,i)=>v+(b[i]-v)*t),ssm=(a,b,x)=>ease((x-a)/(b-a));
function drink(){if(WN.on||WN.V<.12||cur.hand||grip||grip2)return false;Object.assign(WN,{on:1,ph:0,t:0,rush:0,b:0,sw:0,got:0});return true}
const drinkDone=()=>{if(WN.on)WN.rush=1;return until(()=>!WN.on,9)};
// 단계: 1 뻗기 2 쥐기 3 들기 4 기울여 마시기 5 내리기 6 놓기
const DUR=[.36,.78,.2,1.15,9,1.15,.18,.86];
function drinkTick(dt){const w=WN,k=w.on?(w.rush&&w.ph!=4?1.7:1):0;w.hold=0;if(!w.on)return;w.t+=dt*k;const f=Math.min(1,w.t/DUR[w.ph]),H=P3s([w.tab[0],GRP,w.tab[2]]),next=()=>{w.ph++;w.t=0};
 // 손이 쉬는 자리에서 잔 다리로, 다시 입으로
 const R=[915,H[1]-95],go=w.ph==1?ease(f):w.ph==7?1-ease(f):w.ph?1:0,up=w.ph<3?0:w.ph==3?ease(f):w.ph==4?1:w.ph==5?1-ease(f):0;w.u=up;
 if(w.ph==0){tg.la=.55;tg.lw=.35;tg.gx=-7;tg.gy=8;if(f>.35){tg.p=.5;tg.lean=-.15}w.al=0;w.G=R;w.mo=0;if(f>=1)next()}
 else if(w.ph==1){armMix(ease(f/.92));w.G=mixA(R,[H[0],H[1]],ease(f));if(f>=1){next();snd('tick',.35)}}
 else if(w.ph==2){w.G=[H[0],H[1]];tg.gx=-4;tg.gy=5;if(f>=1){next();tg.gx=0;tg.gy=1;tg.p=-.35;tg.lean=.1;tg.la=0;tg.lw=0}}
 else if(w.ph==3){if(f>=1){next();blink=time}}
 else if(w.ph==4){const lo=rimLow(w.q)[1]-qr(w.q,[0,GYc,0])[1],reach=w.lv+.02-lo,end=w.rush||w.got>=.085||w.t>4.2;if(end){next();w.fl=0;w.bt=w.b;cur.mouth=null}else{const v=w.fl?.35:Math.min(1.15,.25+Math.max(0,-reach)*1.6);if(reach<.05)w.b+=dt*v;w.b=Math.min(1.36,w.b);w.fl=reach>-.03?1:0;if(w.fl){const d=dt*.052;w.V-=d;w.got+=d}if(w.fl){cur.ex='shut';cur.exT=time+.25}tg.sh=w.fl?.12+.25*Math.max(0,Math.sin(w.t*7)):0;if(w.fl&&!w.gl)snd('gulp',.6);w.gl=w.fl}}
 else if(w.ph==5){if(w.t<.2)cur.ex=null;w.b=w.bt*(1-ssm(0,.62,f));if(f>.35){tg.p=.2;tg.gx=-5;tg.gy=7;tg.sh=0}if(f>=1){next();w.b=0;snd('clink',.5);w.mv[1]-=1.1;w.vx+=.5}}
 else if(w.ph==6){w.G=[H[0],H[1]];if(f>=1)next()}
 else{w.G=mixA([H[0],H[1]],R,ease(f));armMix(1-ease((f-.06)/.9));tg.la=0;tg.lw=0;tg.gx=0;tg.gy=0;if(f>=1){w.on=0;w.al=0;w.mo=0;w.sips++;Object.assign(tg,{p:0,lean:0,la:0,lw:0});blink=time;G.next=Math.max(G.next,time+.8);}}
 // 입: 잔이 다가오면 벌리고, 닿으면 입술로 물고, 떼면 머금었다 삼키고 평소 얼굴로 돌아온다
 if(!G.talk){if(w.ph==3&&f>.7)cur.mouth='m_sip';else if(w.ph==4)cur.mouth=w.fl||w.got>0?'m_drk':'m_sip';else if(w.ph==5)cur.mouth=f<.1?'m_sip':f<.8?'m_swl':null;else if(w.ph==7&&f>.5)cur.mouth=null}
 // 잔의 자세: 옆으로 roll, 앞뒤로 b
 w.held=w.ph>=2&&w.ph<=6?1:0;const pre=.16*Math.sin(Math.PI*ssm(.1,.9,up))+.3*ssm(.7,1,up),b=w.ph==3?pre:w.ph==4?Math.max(.3,w.b):w.ph==5?Math.max(w.b,pre):0;if(w.ph==3&&f>=1||w.ph==4&&w.b<.3)w.b=Math.max(w.b,.3);
 const rl=.12*Math.sin(up*3.14)+ssm(.25,1,up)*(.36+.86*Math.max(0,Math.min(1,(b-.3)/1.06)));w.q=qm(qa(0,0,1,-rl),qa(1,0,0,-b*.42));
 const s0=H[2],s1=.93;if(w.held){let g;if(up<=0)g=[H[0],H[1]];else{const m=lips().map((v,i)=>v+(i?15:-20)),s=s0+(s1-s0)*up,o=rimLow(w.q),gr=qr(w.q,[0,GRP,0]);let G1=[m[0]-(o[0]-gr[0])*100*s,m[1]+(o[1]-gr[1])*100*s];for(let i=0;i<2;i++){const c=at3(G1[0],G1[1],s1),z=P3s([c[0]+o[0]-gr[0],c[1]+o[1]-gr[1],c[2]+o[2]-gr[2]]);G1=[G1[0]+m[0]-z[0],G1[1]+m[1]-z[1]]}const c=1-(1-up)**1.35;g=[H[0]+(G1[0]-H[0])*ssm(-.05,1,up)+90*Math.sin(up*3.14),H[1]+(G1[1]-H[1])*c]}w.G=g;const s=s0+(s1-s0)*up,c=at3(g[0],g[1],s),gr=qr(w.q,[0,GRP,0]);w.p=[c[0]-gr[0],c[1]-gr[1],c[2]-gr[2]]}else{w.p=[...w.tab];w.q=[0,0,0,1]}
 // 손목 각도는 잔 다리가 화면에서 보이는 각도
 w.E=mixA([192+130*go,2588],[325,2440],ssm(0,1,up));
 // 손목은 팔뚝을 따라가되 조금 덜 돈다
 {const E=w.E;w.r=(Math.atan2(w.G[1]-E[1],w.G[0]-E[0])-Math.atan2(AGR[1]-ACE[1],AGR[0]-ACE[0]))*.6}
 w.hold=1;morphSet()}
// ---- 와인: 관성으로 쏠리고, 되돌아오며 출렁이고, 벽을 적신다 ----
function wineTick(dt){const w=WN;w.tab=glassHome();if(!w.on){w.p=[...w.tab];w.q=[0,0,0,1]}dt=Math.min(dt,.04);if(!(dt>0))return;const c=glassC(),pc=w.pc||c,v=c.map((x,i)=>(x-pc[i])/dt),jump=Math.hypot(...v)>90,ac=v.map((x,i)=>jump?0:Math.max(-160,Math.min(160,(x-w.pv[i])/dt)));w.pc=c;w.pv=jump?[0,0,0]:v;
 const g=62,jk=Math.abs(st.jo.v)>4&&!w.held?(w.jo?0:Math.abs(st.jo.v)*.09):0;w.jo=Math.abs(st.jo.v)>4;if(jk){w.vx+=jk*.7;w.mv[0]+=jk*.5}
 // 한쪽으로 쏠리는 출렁임 두 방향, 가운데가 솟는 물결, 안장 모양 물결
 const N=4,h=dt/N,W=12.5,zt=.085,W1=[17.5,15.6,15.6],fx=-ac[0]/g,fz=-ac[2]/g;for(let i=0;i<N;i++){w.vx+=(W*W*(fx-w.ax)-2*zt*W*w.vx)*h;w.ax+=w.vx*h;w.vz+=(W*W*(fz-w.az)-2*zt*W*w.vz)*h;w.az+=w.vz*h;const F=[ac[1]*.05,w.vx*w.ax*1.6,w.vz*w.ax*1.6];for(let j=0;j<3;j++){w.mv[j]+=(F[j]*6-W1[j]*W1[j]*w.m[j]-2*.11*W1[j]*w.mv[j])*h;w.m[j]+=w.mv[j]*h}}
 const cl=(x,m)=>m*Math.tanh(x/m);w.sx=cl(w.ax,.5);w.sz=cl(w.az,.5);w.mm=w.m.map(x=>cl(x,.16));if(w.fl){w.mm[0]+=.012*Math.sin(time*23);w.sz-=.035}
 const mv=w.on||Math.abs(w.ax)+Math.abs(w.az)+Math.abs(w.m[0])>.004||w.act>0||!w.lv;if(!mv)return;w.lv=wineLevel(w.V);wetTick(dt)}
const surfAt=(x,z)=>{const w=WN,r=Math.min(1,Math.hypot(x,z)/1.4);return w.lv+w.sx*x+w.sz*z+w.mm[0]*Math.cos(3.83*r)+(w.mm[1]*(x*x-z*z)+w.mm[2]*2*x*z)/1.96};
// 젖은 벽: 와인이 닿은 곳은 붉은 막이 남고, 줄기가 되어 천천히 흘러내린다
function wetTick(dt){const w=WN,A=w.wet,q=w.q;let mx=0;for(let i=0;i<48;i++){const a=i/48*6.2831853,C=Math.cos(a),S=Math.sin(a),leg=.35+.65*Math.max(0,Math.sin(i*2.62+Math.sin(i*.9)*2))**2;for(let j=0;j<32;j++){const y=3.14+(j+.5)*.12,r=radI(y),p=qr(q,[r*C,y-GYc,r*S]),o=j*48+i;if(p[1]<surfAt(p[0],p[2])+.03)A[o]=1;else{const u=j<31?A[o+48]:0;A[o]+=(u-A[o])*Math.min(1,dt*2.4*leg);A[o]-=A[o]*dt*(.22+.5*(1-leg));if(A[o]<.004)A[o]=0;else mx=Math.max(mx,A[o])}w.w8[o]=A[o]*255}}w.act=mx>.02?1:0;w.dirty=1}
// ---- 그리기 ----
let RG=null;
function initGlass(){const c=(t,s)=>{const x=gl.createShader(t);gl.shaderSource(x,s);gl.compileShader(x);if(!gl.getShaderParameter(x,gl.COMPILE_STATUS))throw gl.getShaderInfoLog(x);return x},p=gl.createProgram();
 gl.attachShader(p,c(gl.VERTEX_SHADER,`#version 300 es
 precision highp float;uniform vec4 v,iq;uniform vec3 ip;layout(location=0)in vec3 a;layout(location=1)in vec3 n;out vec3 l,N,W;vec3 rq(vec4 q,vec3 a){return a+2.*cross(q.xyz,cross(q.xyz,a)+q.w*a);}
 void main(){l=a;N=rq(iq,n);W=ip+rq(iq,a);float d=-W.z*100.,s=4800./d;vec2 c=vec2(1216.+W.x*100.*s,600.+(2400.-W.y*100.)*s),q=vec2((c.x-v.x)*2./v.z-1.,1.-(c.y-v.y)*2./v.w);gl_Position=vec4(q*d,((d-1200.)/7000.*2.-1.)*d,d);}`));
 gl.attachShader(p,c(gl.FRAGMENT_SHADER,`#version 300 es
 precision highp float;in vec3 l,N,W;out vec4 o;uniform int m;uniform vec3 cc,mo;uniform vec4 su;uniform float lt;uniform vec2 rs;uniform sampler2D wt,bg;
 float hs(vec2 p){float r=min(1.,length(p)/1.4);return cc.y+su.x+su.y*p.x+su.z*p.y+mo.x*cos(3.83*r)+(mo.y*(p.x*p.x-p.y*p.y)+mo.z*2.*p.x*p.y)/1.96;}
 vec2 gd(vec2 p){float e=.03;return vec2(hs(p+vec2(e,0.))-hs(p-vec2(e,0.)),hs(p+vec2(0.,e))-hs(p-vec2(0.,e)))/(2.*e);}
 float bx(float x,float c,float w,float s){return smoothstep(w+s,w,abs(x-c));}
 // 유리에 비치는 바: 왼쪽 큰 창빛, 오른쪽 등불, 아래는 초록 테이블
 vec3 env(vec3 d){vec3 e=vec3(.03,.018,.02)+vec3(.2,.11,.07)*smoothstep(.35,.95,d.y)+vec3(.03,.1,.06)*smoothstep(-.05,-.7,d.y);e+=vec3(1.,.97,.93)*bx(d.x,-.7,.085,.03)*bx(d.y,.2,.42,.05)*step(0.,d.z);e+=vec3(.9,.86,.84)*.5*bx(d.x,-.5,.02,.015)*bx(d.y,.2,.4,.05)*step(0.,d.z);e+=vec3(1.5,.95,.5)*pow(max(0.,dot(d,normalize(vec3(.8,.3,.5)))),40.);e+=vec3(1.1,.62,.3)*pow(max(0.,dot(d,normalize(vec3(.55,.5,-.65)))),70.);return e;}
 vec3 B(vec2 k){return texture(bg,clamp(gl_FragCoord.xy/rs+k,.003,.997)).rgb;}
 void main(){vec3 C=vec3(0.,24.,0.),V=normalize(C-W),n=normalize(N);if(dot(n,V)<0.)n=-n;float f=dot(n,V);vec3 L=normalize(vec3(.35,.8,.5)),R=normalize(cross(vec3(0.,1.,0.),V)),U=cross(V,R);vec2 ns=vec2(dot(n,R),dot(n,U));float F=.04+.96*pow(1.-f,5.);vec4 r=vec4(0.);
 if(m==1||m==2){float h=hs(W.xz-cc.xz);if(W.y>h)discard;vec3 c;
  if(m==1){// 수면: 시선이 수면과 만나는 점
   vec3 D=normalize(W-C);float t=(h-C.y)/D.y;vec3 q=C+D*t;for(int i=0;i<2;i++){t=(hs(q.xz-cc.xz)-C.y)/D.y;q=C+D*t;}vec2 g=gd(q.xz-cc.xz);vec3 k=normalize(vec3(-g.x*1.6,1.,-g.y*1.6));float dd=length(W-q);
   c=mix(vec3(.5,.045,.1),vec3(.2,.008,.035),smoothstep(0.,1.1,dd));c*=.8+.35*dot(k,L);float G=.05+.95*pow(1.-max(0.,dot(k,V)),4.);c+=env(reflect(-V,k))*G*1.3;c+=vec3(1.,.8,.7)*pow(max(0.,dot(reflect(-L,k),V)),60.)*.6;c=mix(c,vec3(.72,.16,.2),smoothstep(.07,.015,dd)*.7);}
  else{// 두꺼운 가운데는 검붉고, 얇은 가장자리와 빛이 모이는 아래는 맑은 루비색
   float ch=2.7*f,e=h-W.y;vec3 tr=exp(-ch*vec3(.95,4.6,3.6));c=min(B(-ns*.2),vec3(.8))*tr*1.05+vec3(.2,.006,.03)*(1.-exp(-ch*1.4))+vec3(.5,.022,.06)*exp(-ch*1.25);
   c+=vec3(.52,.035,.07)*pow(max(0.,dot(n,normalize(vec3(-.5,-.62,.6)))),5.);c+=vec3(.2,.012,.03)*pow(max(0.,dot(n,normalize(vec3(.75,-.3,.55)))),7.);c=mix(c,vec3(.55,.05,.095),smoothstep(.075,.0,e)*.65);}
  r=vec4(c,1.);}
 else{bool rim=l.y>6.9;vec3 e=env(reflect(-V,n));float a;vec3 c;
  if(m==0){a=.03+.1*smoothstep(.4,.1,f);c=vec3(.8,.82,.88)*a+e*F*.55;}
  else if(l.y>3.12){float under=step(W.y,hs(W.xz-cc.xz)),ed=mix(smoothstep(.62,.14,f),smoothstep(.31,.2,f),under);a=ed*.96;vec3 g=B(-ns*ed*.13)*mix(vec3(1.),vec3(.84,.85,.89),ed)+vec3(.05,.05,.06)*ed;g=mix(g,vec3(.3,.03,.06),under*.55*ed);g*=mix(1.,.68,smoothstep(.15,.03,f));c=g*a+e*(F*1.1+.32);}
  else{// 속이 찬 다리와 받침: 뒤가 뒤집혀 비친다
   float foot=smoothstep(.34,.12,l.y);a=mix(.92,.55,foot);vec3 g=B(vec2(-ns.x*.11,-ns.y*.05))*(.72+.45*f)+vec3(.13,.135,.15);g+=vec3(.5,.52,.56)*bx(ns.x,-.38,.09,.07)*(1.-foot);g+=vec3(.6,.42,.26)*bx(ns.x,.62,.05,.06)*(1.-foot);float q=length(l.xz);g+=vec3(.3,.32,.34)*foot*bx(q,.98,.03,.05)*(.45+.55*smoothstep(-.2,.9,dot(normalize(l.xz+1e-4),vec2(-.6,.8))));g+=vec3(.3,.03,.05)*foot*bx(q,.45,.2,.2)*.35;g*=mix(1.,.66,smoothstep(.25,.05,f)*(1.-foot));c=g*a+e*(F+.2);}
  if(l.y>3.14&&!rim){float an=atan(l.z,l.x)/6.2831853;float w=texture(wt,vec2(an<0.?an+1.:an,(l.y-3.14)/3.84)).r;float k=w*(.16+.3*(1.-f))*step(hs(W.xz-cc.xz),W.y);c=c*(1.-k)+vec3(.45,.03,.08)*k;a=a+k*(1.-a);}
  if(rim){float g=.35+.65*pow(max(0.,dot(normalize(l.xz),normalize(vec2(-.7,.5)))),3.)+.35*pow(max(0.,dot(normalize(l.xz),normalize(vec2(.9,-.3)))),6.);c=mix(c,vec3(1.,.97,.94)*g*.85,.75);a=max(a,.62);}
  r=vec4(c,max(a,min(1.,max(c.r,max(c.g,c.b)))));}
 r.rgb*=lt;o=r;}`.replace('c4:','')));gl.linkProgram(p);if(!gl.getProgramParameter(p,gl.LINK_STATUS))throw gl.getProgramInfoLog(p);const u={};for(const k of['v','iq','ip','m','cc','mo','su','lt','wt','bg','rs'])u[k]=gl.getUniformLocation(p,k);
 const lathe=(P,n)=>{const S=[];for(let i=0;i<P.length-1;i++){const a=P[Math.max(0,i-1)],b=P[i],d=P[i+1],e=P[Math.min(P.length-1,i+2)],k=6;for(let j=0;j<k;j++){const t=j/k,f=(a,b,d,e)=>.5*(2*b+(d-a)*t+(2*a-5*b+4*d-e)*t*t+(3*b-a-3*d+e)*t*t*t);S.push([Math.max(0,f(a[0],b[0],d[0],e[0])),f(a[1],b[1],d[1],e[1])])}}S.push(P[P.length-1]);const A=[],I=[];S.forEach((s,i)=>{const a=S[Math.max(0,i-1)],b=S[Math.min(S.length-1,i+1)],dx=b[0]-a[0],dy=b[1]-a[1],h=Math.hypot(dx,dy)||1;for(let j=0;j<=n;j++){const t=j/n*6.2831853,c=Math.cos(t),z=Math.sin(t);A.push(s[0]*c,s[1],s[0]*z,dy/h*c,-dx/h,dy/h*z)}});for(let i=0;i<S.length-1;i++)for(let j=0;j<n;j++){const o=i*(n+1)+j;I.push(o,o+n+1,o+1,o+1,o+n+1,o+n+2)}
  const va=gl.createVertexArray();gl.bindVertexArray(va);gl.bindBuffer(gl.ARRAY_BUFFER,gl.createBuffer());gl.bufferData(gl.ARRAY_BUFFER,new Float32Array(A),gl.STATIC_DRAW);for(const i of[0,1]){gl.enableVertexAttribArray(i);gl.vertexAttribPointer(i,3,gl.FLOAT,false,24,i*12)}gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER,gl.createBuffer());gl.bufferData(gl.ELEMENT_ARRAY_BUFFER,new Uint16Array(I),gl.STATIC_DRAW);gl.bindVertexArray(null);return{va,n:I.length}};
 const t=gl.createTexture();gl.bindTexture(gl.TEXTURE_2D,t);gl.pixelStorei(gl.UNPACK_ALIGNMENT,1);gl.texImage2D(gl.TEXTURE_2D,0,gl.R8,48,32,0,gl.RED,gl.UNSIGNED_BYTE,WN.w8);for(const[a,b]of[[gl.TEXTURE_MIN_FILTER,gl.LINEAR],[gl.TEXTURE_MAG_FILTER,gl.LINEAR],[gl.TEXTURE_WRAP_S,gl.REPEAT],[gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE]])gl.texParameteri(gl.TEXTURE_2D,a,b);RG={p,u,t,O:lathe(GO,88),I:lathe(GI,88)}}
// 잔 그림자와 와인을 지나온 붉은 빛
function glassShade(sha){const w=WN;if(!w.tab)return;const h=Math.max(0,w.p[1]),a=.5*Math.exp(-h*.8);if(a<.02)return;sha([w.p[0]-.1,.003,w.p[2]+.02],2.6,2.6,0,[.03,.03,.04,a],0);sha([w.p[0]-1.5,.003,w.p[2]-.5],4.4,1.7,-.3,[.03,.03,.04,a*.45],0);sha([w.p[0]-1.9,.004,w.p[2]-.62],1.7,.8,-.3,[.5,.05,.1,a*.42*Math.min(1,w.V*3)],0)}
let GF=null;
function glassBuf(w,h){if(GF&&GF.w==w&&GF.h==h)return;if(GF){for(const f of[GF.a,GF.b])gl.deleteFramebuffer(f);gl.deleteRenderbuffer(GF.r);gl.deleteTexture(TX.gls);gl.deleteTexture(GF.g)}const tx=f=>{const t=gl.createTexture();gl.activeTexture(gl.TEXTURE0);gl.bindTexture(gl.TEXTURE_2D,t);gl.texImage2D(gl.TEXTURE_2D,0,f,w,h,0,f,gl.UNSIGNED_BYTE,null);for(const[p,v]of[[gl.TEXTURE_MIN_FILTER,gl.LINEAR],[gl.TEXTURE_MAG_FILTER,gl.LINEAR],[gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE],[gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE]])gl.texParameteri(gl.TEXTURE_2D,p,v);return t};GF={w,h,a:gl.createFramebuffer(),b:gl.createFramebuffer(),r:gl.createRenderbuffer(),g:tx(gl.RGB)};TX.gls=tx(gl.RGBA);
 gl.bindRenderbuffer(gl.RENDERBUFFER,GF.r);gl.renderbufferStorageMultisample(gl.RENDERBUFFER,Math.min(4,gl.getParameter(gl.MAX_SAMPLES)),gl.RGBA8,w,h);gl.bindFramebuffer(gl.FRAMEBUFFER,GF.a);gl.framebufferRenderbuffer(gl.FRAMEBUFFER,gl.COLOR_ATTACHMENT0,gl.RENDERBUFFER,GF.r);gl.bindFramebuffer(gl.FRAMEBUFFER,GF.b);gl.framebufferTexture2D(gl.FRAMEBUFFER,gl.COLOR_ATTACHMENT0,gl.TEXTURE_2D,TX.gls,0);gl.bindFramebuffer(gl.FRAMEBUFFER,null)}
function drawGlass(depth,lt=1,al=1){if(!RG||!WN.tab)return;const w=WN,{p,u,O,I}=RG,c=glassC();if(w.dirty){w.dirty=0;gl.activeTexture(gl.TEXTURE0);gl.bindTexture(gl.TEXTURE_2D,RG.t);gl.pixelStorei(gl.UNPACK_ALIGNMENT,1);gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL,false);gl.texSubImage2D(gl.TEXTURE_2D,0,0,0,48,32,gl.RED,gl.UNSIGNED_BYTE,w.w8)}
 // 화면에서 잔이 차지하는 칸. 크기는 고정해 두고 자리만 옮긴다
 const S=cv.width/V.w,m=P3s(c),z=m[2]*100,n=Math.min(1400,Math.ceil(z*9.6*S/16)*16),X0=Math.round((m[0]-V.x)*S-n/2),Y0=Math.round(cv.height-(m[1]+z*1.1-V.y)*S-n/2);glassBuf(n,n);
 gl.activeTexture(gl.TEXTURE0);gl.bindTexture(gl.TEXTURE_2D,GF.g);const cx=Math.max(0,X0),cy=Math.max(0,Y0),cw=Math.min(cv.width,X0+n)-cx,ch=Math.min(cv.height,Y0+n)-cy;if(cw<=0||ch<=0)return;gl.copyTexSubImage2D(gl.TEXTURE_2D,0,cx-X0,cy-Y0,cx,cy,cw,ch);
 gl.bindFramebuffer(gl.FRAMEBUFFER,GF.a);gl.viewport(0,0,n,n);gl.clearColor(0,0,0,0);gl.clear(gl.COLOR_BUFFER_BIT);
 const bx=[V.x+X0/S,V.y+(cv.height-Y0-n)/S,n/S];gl.useProgram(p);gl.uniform4f(u.v,bx[0],bx[1],bx[2],bx[2]);gl.uniform2f(u.rs,n,n);gl.uniform4f(u.iq,...w.q);gl.uniform3f(u.ip,...w.p);gl.uniform3f(u.cc,...c);gl.uniform4f(u.su,w.lv||0,w.sx||0,w.sz||0,0);gl.uniform3f(u.mo,...(w.mm||[0,0,0]));gl.uniform1f(u.lt,lt);gl.uniform1i(u.bg,0);gl.uniform1i(u.wt,1);gl.activeTexture(gl.TEXTURE1);gl.bindTexture(gl.TEXTURE_2D,RG.t);gl.enable(gl.CULL_FACE);
 const D=(m,g,f)=>{gl.uniform1i(u.m,m);gl.cullFace(f);gl.bindVertexArray(g.va);gl.drawElements(gl.TRIANGLES,g.n,gl.UNSIGNED_SHORT,0)};gl.frontFace(gl.CCW);D(0,O,gl.FRONT);if(w.V>.004){D(1,I,gl.FRONT);D(2,I,gl.BACK)}D(3,O,gl.BACK);
 gl.disable(gl.CULL_FACE);gl.bindVertexArray(null);gl.bindFramebuffer(gl.READ_FRAMEBUFFER,GF.a);gl.bindFramebuffer(gl.DRAW_FRAMEBUFFER,GF.b);gl.blitFramebuffer(0,0,n,n,0,0,n,n,gl.COLOR_BUFFER_BIT,gl.NEAREST);gl.bindFramebuffer(gl.FRAMEBUFFER,null);gl.viewport(0,0,cv.width,cv.height);gl.activeTexture(gl.TEXTURE0);gl.useProgram(pr);put('gls',(a,b)=>[bx[0]+a*bx[2],bx[1]+(1-b)*bx[2]],al)}
// ---- 잔을 든 팔: 위팔과 팔뚝을 따로, 팔꿈치와 손목에서 이어 움직인다 ----
let WM=null;const ASC=1.04,ACE=[125,870],AWR=[550,415],AGR=[862,190],ASH=[432,2125];
async function wineArt(){WM=gridMesh('wa',36,36);await Promise.all(Object.entries(WINE_ART).map(async([k,a])=>{const i=new Image;i.src=a.src;await i.decode();texOf(k,i)}))}
// 쉬는 팔과 잔 든 팔은 다른 그림이다. 팔꿈치, 손목, 손가락 끝을 짝지어 두 그림을 같은 모양으로 휘어 가며 잇는다
const KA=[[109,2606],[266,2679],[436,2657],[583,2630],[661,2685],[332,2349],[508,2428],[608,2466],[804,2484],[940,2476],[970,2544],[1090,2565],[1182,2748],[1175,2619],[1055,2630],[1107,2818],[869,2576],[1020,2831],[891,2822],[758,2669],[322,2175],[585,2238],[219,2380],[565,2328],[133,2486]];const KBA=[[0,88,974],[0,247,919],[0,405,722],[0,557,516],[0,631,442],[0,92,731],[1,225,777],[0,472,412],[0,575,245],[0,640,138],[0,709,138],[0,793,58],[0,952,159],[0,898,153],[0,774,236],[0,966,272],[0,691,217],[0,836,319],[0,772,362],[0,676,349],[1,91,547],[1,239,509],[1,47,753],[1,253,633],[1,40,848]];let MA=null,MB=null,KX=null;
function armMix(m){const w=WN;w.mo=m;w.al=ssm(.43,.57,m);w.ma=1-ssm(.55,.69,m)}
function tpsFit(P,Q){const n=P.length,N=n+3,M=[];const U=r=>r>0?r*Math.log(r):0;for(let i=0;i<N;i++){const r=new Float64Array(N+2);if(i<n){for(let j=0;j<n;j++)r[j]=U(((P[i][0]-P[j][0])**2+(P[i][1]-P[j][1])**2)/1e5);r[i]+=.012;r[n]=1;r[n+1]=P[i][0]/1e3;r[n+2]=P[i][1]/1e3;r[N]=Q[i][0]-P[i][0];r[N+1]=Q[i][1]-P[i][1]}else for(let j=0;j<n;j++)r[j]=i==n?1:P[j][i-n-1]/1e3;M.push(r)}
 for(let c=0;c<N;c++){let b=c;for(let i=c+1;i<N;i++)if(Math.abs(M[i][c])>Math.abs(M[b][c]))b=i;[M[c],M[b]]=[M[b],M[c]];const p=M[c][c]||1e-9;for(let i=0;i<N;i++)if(i!=c){const f=M[i][c]/p;if(f)for(let j=c;j<N+2;j++)M[i][j]-=f*M[c][j]}for(let j=c;j<N+2;j++)M[c][j]/=p}
 return{P,n,a:M.map(r=>r[N]),b:M.map(r=>r[N+1])}}
function tpsRun(T,V,m){const{P,n,a,b}=T;for(let o=0;o<m;o++){const x=V[o*2],y=V[o*2+1];let u=a[n]+a[n+1]*x/1e3+a[n+2]*y/1e3,v=b[n]+b[n+1]*x/1e3+b[n+2]*y/1e3;for(let j=0;j<n;j++){const r=((x-P[j][0])**2+(y-P[j][1])**2)/1e5;if(r>0){const k=r*Math.log(r);u+=a[j]*k;v+=b[j]*k}}V[o*2]=x+u;V[o*2+1]=y+v}}
function morphSet(){MA=MB=null;const w=WN,mo=w.mo;if(!w.hold||w.ph!=1&&w.ph!=7||!WM)return;const m=LY.armL;deform(m);
 KX??=KA.map(p=>{let b=0,e=1e9;for(let o=0;o<m.n;o++){const d=(m.X[o]-p[0])**2+(m.Y[o]-p[1])**2;if(d<e){e=d;b=o}}return b});const a=KX.map(o=>[m.P[o*2],m.P[o*2+1]]),b=KBA.map(([u,x,y])=>(u?upAt():foreAt())(x,y)),k=a.map((p,i)=>[p[0]+(b[i][0]-p[0])*mo,p[1]+(b[i][1]-p[1])*mo]);MA=w.ma>0?tpsFit(a,k):null;MB=tpsFit(b,k)}
const armPut=(k,f,al)=>{const a=WINE_ART[k],m=WM;gl.uniform4f(uV,1,1,0,0);for(let o=0;o<m.n;o++){const p=f(a.x+a.w*m.T[o*2],a.y+a.h*m.T[o*2+1]);m.P[o*2]=p[0];m.P[o*2+1]=p[1]}if(MB)tpsRun(MB,m.P,m.n);gl.uniform1f(uF,al);gl.uniform1f(uD,1);gl.uniform1f(uE,0);gl.bindVertexArray(m.vao);gl.bindBuffer(gl.ARRAY_BUFFER,m.vb);gl.bufferSubData(gl.ARRAY_BUFFER,0,m.P);gl.activeTexture(gl.TEXTURE0);gl.bindTexture(gl.TEXTURE_2D,TX[k]);gl.drawElements(gl.TRIANGLES,m.cnt,gl.UNSIGNED_INT,0)};
function armGeo(){const w=WN,c=Math.cos(w.r),s=Math.sin(w.r),wx=(AWR[0]-AGR[0])*ASC,wy=(AWR[1]-AGR[1])*ASC,Wp=[w.G[0]+c*wx-s*wy,w.G[1]+s*wx+c*wy],l=st.lean.x*LN,E=[w.E[0]+l*.4,w.E[1]-10*br-15*st.sh.x],a0=Math.atan2(AWR[1]-ACE[1],AWR[0]-ACE[0]),L0=Math.hypot(AWR[0]-ACE[0],AWR[1]-ACE[1])*ASC,dx=Wp[0]-E[0],dy=Wp[1]-E[1];return{c,s,Wp,E,a0,L0,a1:Math.atan2(dy,dx),k:Math.hypot(dx,dy)/L0,l}}
function drawArmUp(){const w=WN;if(!w.hold||w.al<=0||!WM)return;armPut('D1',upAt(),w.al)}
function upAt(){const g=armGeo(),S=[ASH[0]+g.l,ASH[1]-10*br-15*st.sh.x],u0=Math.atan2(470-ACE[1],181-ACE[0]),d=[S[0]-g.E[0],S[1]-g.E[1]],k=Math.max(.6,Math.hypot(...d)/(404*ASC)),a=Math.atan2(d[1],d[0]),C=Math.cos(a),Z=Math.sin(a),c0=Math.cos(u0),s0=Math.sin(u0);return(x,y)=>{const X=(x-ACE[0])*ASC,Y=(y-ACE[1])*ASC,p=X*c0+Y*s0,q=(-X*s0+Y*c0)*1.3,t=p>0?p*k:p;return[g.E[0]+t*C-q*Z,g.E[1]+t*Z+q*C]}}
function drawArmFore(){const w=WN;if(!w.hold||w.al<=0||!WM)return;armPut('D2',foreAt(),w.al)}
function foreAt(){const g=armGeo(),C=Math.cos(g.a1),Z=Math.sin(g.a1),c0=Math.cos(g.a0),s0=Math.sin(g.a0);return(x,y)=>{const X=(x-ACE[0])*ASC,Y=(y-ACE[1])*ASC,p=X*c0+Y*s0,q=(-X*s0+Y*c0)*(1.25-.07*ssm(.35,1,p/g.L0)),t=p>0?p*g.k:p,fx=g.E[0]+t*C-q*Z,fy=g.E[1]+t*Z+q*C,hx=(x-AWR[0])*ASC,hy=(y-AWR[1])*ASC,X2=g.Wp[0]+g.c*hx-g.s*hy,Y2=g.Wp[1]+g.s*hx+g.c*hy,b=hsm(.72,1.12,p/g.L0);return[fx+(X2-fx)*b,fy+(Y2-fy)*b]}}
