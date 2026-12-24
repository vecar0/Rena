// ==== 와인잔: 3D 유리와 흐르는 와인, 레나가 들어 마시는 동작 ====
// 잔의 옆모습 [반지름, 높이]. 한 단위는 100
const GO=[[0,0],[1.02,.0],[1.08,.03],[1.05,.075],[.7,.13],[.3,.24],[.17,.5],[.145,1.2],[.14,2.2],[.16,2.75],[.3,3.02],[.72,3.22],[1.12,3.6],[1.38,4.15],[1.46,4.7],[1.42,5.35],[1.29,6.1],[1.13,6.85],[1.1,6.98]],GI=[[0,3.14],[.35,3.17],[.7,3.3],[1.06,3.65],[1.32,4.18],[1.4,4.7],[1.36,5.35],[1.23,6.1],[1.07,6.85],[1.05,6.98]],GRm=1.07,GRy=6.96,GYc=4.8,GRP=1.4;
const WN={tab:null,p:[0,0,0],q:[0,0,0,1],V:.44,V0:.44,lv:0,ax:0,az:0,vx:0,vz:0,m:[0,0,0],mv:[0,0,0],pc:null,pv:[0,0,0],on:0,t:0,u:0,b:0,al:0,wet:new Float32Array(48*32),w8:new Uint8Array(48*32),act:0,sips:0,fl:0,G:[0,0],E:[0,0],r:0,rush:0};
const qr=(q,v)=>{const x=q[0],y=q[1],z=q[2],w=q[3],a=y*v[2]-z*v[1]+w*v[0],b=z*v[0]-x*v[2]+w*v[1],c=x*v[1]-y*v[0]+w*v[2];return[v[0]+2*(y*c-z*b),v[1]+2*(z*a-x*c),v[2]+2*(x*b-y*a)]},radI=y=>{for(let i=1;i<GI.length;i++)if(y<=GI[i][1]){const a=GI[i-1],b=GI[i];return a[0]+(b[0]-a[0])*(y-a[1])/(b[1]-a[1]||1)}return GRm};
// 잔 속을 고르게 채운 점들: 기울기가 어떻든 와인의 양이 그대로가 되는 수면 높이를 구한다
const WPT=(()=>{const a=[];let i=0;while(a.length<1400){i++;const h=(k,b)=>{let f=1,r=0;while(k){f/=b;r+=f*(k%b);k=Math.floor(k/b)}return r},x=h(i,2)*2.8-1.4,z=h(i,3)*2.8-1.4,y=3.14+h(i,5)*3.84;if(Math.hypot(x,z)<radI(y))a.push([x,y-GYc,z])}return a})(),WH=new Float32Array(1400);
function wineLevel(V){const n=WPT.length,q=WN.q,a=2*(q[0]*q[1]+q[3]*q[2]),b=1-2*(q[0]*q[0]+q[2]*q[2]),c=2*(q[1]*q[2]-q[3]*q[0]);for(let i=0;i<n;i++){const p=WPT[i];WH[i]=p[0]*a+p[1]*b+p[2]*c}WH.sort();const k=V*n,w=14;let s=0,m=0;for(let i=Math.max(0,Math.floor(k)-w);i<=Math.min(n-1,k+w);i++){s+=WH[i];m++}return m?s/m:WH[0]}
const glassHome=()=>W3(V.wide?985:975,2890,0),glassC=()=>{const c=qr(WN.q,[0,GYc,0]);return[WN.p[0]+c[0],WN.p[1]+c[1],WN.p[2]+c[2]]};
// 가장 낮은 잔 입구(입술이 닿는 곳)
const rimLow=q=>{const u=qr(q,[0,1,0]),h=Math.hypot(u[0],u[2])||1,d=[u[0]*u[1]/h,-h,u[2]*u[1]/h];return[u[0]*GRy+d[0]*GRm,u[1]*GRy+d[1]*GRm,u[2]*GRy+d[2]*GRm]};
const lips=()=>{const m=LY.p_m_sus;deform(m);let x=0,y=0;for(let o=0;o<m.n;o++){x+=m.P[o*2];y+=m.P[o*2+1]}return[x/m.n+4,y/m.n+2]};
const mixA=(a,b,t)=>a.map((v,i)=>v+(b[i]-v)*t),ssm=(a,b,x)=>ease((x-a)/(b-a));
function drink(){if(WN.on||WN.V<.12||cur.hand||grip||grip2)return false;Object.assign(WN,{on:1,ph:0,t:0,rush:0,b:0,sw:0,got:0});return true}
const drinkDone=()=>{if(WN.on)WN.rush=1;return until(()=>!WN.on,9)};
// 단계: 1 뻗기 2 쥐기 3 들기 4 기울여 마시기 5 내리기 6 놓기
const DUR=[.42,.5,.2,1.15,9,1.15,.18,.5];
function drinkTick(dt){const w=WN,k=w.on?(w.rush&&w.ph!=4?1.7:1):0;w.hold=0;if(!w.on)return;w.t+=dt*k;const f=Math.min(1,w.t/DUR[w.ph]),H=P3s([w.tab[0],GRP,w.tab[2]]),next=()=>{w.ph++;w.t=0};
 // 손이 쉬는 자리에서 잔 다리로, 다시 입으로
 const R=[H[0]-70,H[1]-95],up=w.ph<3?0:w.ph==3?ease(f):w.ph==4?1:w.ph==5?1-ease(f):0;w.u=up;
 if(w.ph==0){tg.la=.55;tg.lw=.35;tg.gx=-7;tg.gy=8;if(f>.35){tg.p=.5;tg.lean=-.15}w.al=hsm(.62,1,f);w.G=R;if(f>=1)next()}
 else if(w.ph==1){w.al=1;w.G=mixA(R,[H[0],H[1]],ease(f));if(f>=1){next();snd('tick',.35)}}
 else if(w.ph==2){w.G=[H[0],H[1]];tg.gx=-4;tg.gy=5;if(f>=1){next();tg.gx=0;tg.gy=1;tg.p=-.35;tg.lean=.1;tg.la=0;tg.lw=0}}
 else if(w.ph==3){if(f>=1){next();blink=time}}
 else if(w.ph==4){const lo=rimLow(w.q)[1]-qr(w.q,[0,GYc,0])[1],reach=w.lv+.02-lo,end=w.rush||w.got>=.085||w.t>4.2;if(end){next();w.fl=0;w.bt=w.b;cur.mouth=null}else{const v=w.fl?.35:Math.min(1.15,.25+Math.max(0,-reach)*1.6);if(reach<.05)w.b+=dt*v;w.b=Math.min(1.36,w.b);w.fl=reach>-.03?1:0;if(w.fl){const d=dt*.052;w.V-=d;w.got+=d}if(w.fl){cur.ex='shut';cur.exT=time+.25}tg.sh=w.fl?.12+.25*Math.max(0,Math.sin(w.t*7)):0;if(w.fl&&!w.gl)snd('gulp',.6);w.gl=w.fl}}
 else if(w.ph==5){if(w.t<.2)cur.ex=null;w.b=w.bt*(1-ssm(0,.62,f));if(f>.35){tg.p=.2;tg.gx=-5;tg.gy=7;tg.sh=0}if(f>=1){next();w.b=0;snd('clink',.5);w.mv[1]-=1.1;w.vx+=.5}}
 else if(w.ph==6){w.G=[H[0],H[1]];if(f>=1)next()}
 else{w.G=mixA([H[0],H[1]],R,ease(f));w.al=1-ssm(.6,1,f);if(f<.5){tg.la=.5;tg.lw=.3}else{tg.la=0;tg.lw=0}tg.gx=0;tg.gy=0;if(f>=1){w.on=0;w.al=0;w.sips++;Object.assign(tg,{p:0,lean:0,la:0,lw:0});blink=time;G.next=Math.max(G.next,time+.8);if(!w.rush&&Q.length==0)go('smirk')}}
 // 잔의 자세: 옆으로 roll, 앞뒤로 b
 w.held=w.ph>=2&&w.ph<=6?1:0;const pre=.16*Math.sin(Math.PI*ssm(.1,.9,up))+.3*ssm(.7,1,up),b=w.ph==3?pre:w.ph==4?Math.max(.3,w.b):w.ph==5?Math.max(w.b,pre):0;if(w.ph==3&&f>=1||w.ph==4&&w.b<.3)w.b=Math.max(w.b,.3);
 const rl=.3*ssm(.1,1,up)+.05*Math.sin(up*3.14);w.q=qm(qa(0,0,1,-rl),qa(1,0,0,-b));
 const s0=H[2],s1=.93;if(w.held){let g;if(up<=0)g=[H[0],H[1]];else{const m=lips(),s=s0+(s1-s0)*up,o=rimLow(w.q),gr=qr(w.q,[0,GRP,0]);let G1=[m[0]-(o[0]-gr[0])*100*s,m[1]+(o[1]-gr[1])*100*s];for(let i=0;i<2;i++){const c=at3(G1[0],G1[1],s1),z=P3s([c[0]+o[0]-gr[0],c[1]+o[1]-gr[1],c[2]+o[2]-gr[2]]);G1=[G1[0]+m[0]-z[0],G1[1]+m[1]-z[1]]}const c=1-(1-up)**1.35;g=[H[0]+(G1[0]-H[0])*ssm(-.05,1,up)+90*Math.sin(up*3.14),H[1]+(G1[1]-H[1])*c]}w.G=g;const s=s0+(s1-s0)*up,c=at3(g[0],g[1],s),gr=qr(w.q,[0,GRP,0]);w.p=[c[0]-gr[0],c[1]-gr[1],c[2]-gr[2]]}else{w.p=[...w.tab];w.q=[0,0,0,1]}
 // 손목 각도는 잔 다리가 화면에서 보이는 각도
 {const a=P3s(w.p),t=qr(w.q,[0,GRP,0]),c=P3s([w.p[0]+t[0],w.p[1]+t[1],w.p[2]+t[2]]);w.r=w.held?Math.atan2(c[0]-a[0],a[1]-c[1]):-.05*(w.ph==1?1-f:w.ph==7?f:1)}
 w.E=mixA([175,2560],[455,2375],ssm(0,1,up));w.hold=1}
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
 precision highp float;in vec3 l,N,W;out vec4 o;uniform int m;uniform vec3 cc,mo;uniform vec4 su;uniform float lt,al;uniform sampler2D wt;
 float hs(vec2 p){float r=min(1.,length(p)/1.4);return cc.y+su.x+su.y*p.x+su.z*p.y+mo.x*cos(3.83*r)+(mo.y*(p.x*p.x-p.y*p.y)+mo.z*2.*p.x*p.y)/1.96;}
 vec2 gd(vec2 p){float e=.03;return vec2(hs(p+vec2(e,0.))-hs(p-vec2(e,0.)),hs(p+vec2(0.,e))-hs(p-vec2(0.,e)))/(2.*e);}
 void main(){vec3 C=vec3(0.,24.,0.),V=normalize(C-W),n=normalize(N);float f=abs(dot(n,V));vec3 L=normalize(vec3(.35,.8,.5));vec4 r=vec4(0.);
 if(m==1||m==2){float h=hs(W.xz-cc.xz);if(W.y>h)discard;
  if(m==1){// 수면: 시선이 수면과 만나는 점
   vec3 D=normalize(W-C);float t=(h-C.y)/D.y;vec3 q=C+D*t;for(int i=0;i<2;i++){t=(hs(q.xz-cc.xz)-C.y)/D.y;q=C+D*t;}vec2 g=gd(q.xz-cc.xz);vec3 k=normalize(vec3(-g.x*1.6,1.,-g.y*1.6));float dd=length(W-q);vec3 c=mix(vec3(.62,.07,.16),vec3(.36,.018,.075),smoothstep(0.,.9,dd));c*=.78+.5*dot(k,L);float s=pow(max(0.,dot(reflect(-L,k),V)),22.),F=pow(1.-max(0.,dot(k,V)),3.);c+=vec3(1.,.72,.6)*(s*.55+F*.22);c=mix(c,vec3(.86,.25,.33),smoothstep(.1,.02,dd)*.75);r=vec4(c,.97);}
  else{float e=h-W.y;vec3 c=mix(vec3(.23,.008,.05),vec3(.56,.035,.12),pow(1.-f,1.4));c=mix(c,vec3(.72,.1,.17),smoothstep(.09,.0,e)*.7);c+=vec3(.42,.05,.06)*smoothstep(.55,1.,dot(n,normalize(vec3(-.5,-.35,.75))));c*=mix(1.,.62,smoothstep(.35,.1,f));r=vec4(c,.95);}
  c4:r.rgb*=r.a;}
 else{float e=pow(1.-f,2.6);bool rim=l.y>6.9;float bowl=smoothstep(2.9,3.3,l.y);vec3 tint=vec3(.93,.95,1.);
  float a=m==0?.035+.30*e:.03+.42*e;if(l.y<3.1)a+=.16;if(l.y<.2)a+=m==0?.02:.05;vec3 c=tint*(.72+.3*max(0.,dot(n,L)));
  float ol=smoothstep(.26,.08,f);c=mix(c,vec3(.24,.16,.24),ol*.75);a=mix(a,.72,ol*.8);
  float s=pow(max(0.,dot(reflect(-L,n),V)),60.);
  if(m==3){float an=atan(l.z,l.x),y=l.y;// 창문처럼 비친 빛 두 줄
   vec3 vn=vec3(dot(n,normalize(cross(vec3(0.,1.,0.),V))),0.,0.);float w1=smoothstep(.05,.02,abs(vn.x+.62)-.055)*smoothstep(3.7,4.1,y)*smoothstep(6.5,6.,y),w2=smoothstep(.03,.01,abs(vn.x-.7)-.018)*smoothstep(4.,4.4,y)*smoothstep(6.1,5.6,y);float st=smoothstep(.12,.0,abs(vn.x+.35)-.1)*step(y,2.9)*step(.4,y);float hl=max(max(w1*.62,w2*.42),st*.6);c=mix(c,vec3(1.),hl);a=max(a,hl);
   c+=s;a=max(a,s*.9);}
  if(bowl>.5&&!rim){float an=atan(l.z,l.x)/6.2831853;float w=texture(wt,vec2(an<0.?an+1.:an,(l.y-3.14)/3.84)).r;float k=w*(.22+.4*e)*step(hs(W.xz-cc.xz),W.y);c=mix(c,vec3(.55,.05,.13),k/(k+a+.001));a=a+k*(1.-a);}
  if(rim){c=mix(c,vec3(1.,.97,.95),.75);a=max(a,.55);}
  c*=lt;r=vec4(c*a,a);}
 if(m==1||m==2)r.rgb*=lt;o=r*al;}`.replace('c4:','')));gl.linkProgram(p);if(!gl.getProgramParameter(p,gl.LINK_STATUS))throw gl.getProgramInfoLog(p);const u={};for(const k of['v','iq','ip','m','cc','mo','su','lt','al','wt'])u[k]=gl.getUniformLocation(p,k);
 const lathe=(P,n)=>{const S=[];for(let i=0;i<P.length-1;i++){const a=P[Math.max(0,i-1)],b=P[i],d=P[i+1],e=P[Math.min(P.length-1,i+2)],k=5;for(let j=0;j<k;j++){const t=j/k,f=(a,b,d,e)=>.5*(2*b+(d-a)*t+(2*a-5*b+4*d-e)*t*t+(3*b-a-3*d+e)*t*t*t);S.push([Math.max(0,f(a[0],b[0],d[0],e[0])),f(a[1],b[1],d[1],e[1])])}}S.push(P[P.length-1]);const A=[],I=[];S.forEach((s,i)=>{const a=S[Math.max(0,i-1)],b=S[Math.min(S.length-1,i+1)],dx=b[0]-a[0],dy=b[1]-a[1],h=Math.hypot(dx,dy)||1;for(let j=0;j<=n;j++){const t=j/n*6.2831853,c=Math.cos(t),z=Math.sin(t);A.push(s[0]*c,s[1],s[0]*z,dy/h*c,-dx/h,dy/h*z)}});for(let i=0;i<S.length-1;i++)for(let j=0;j<n;j++){const o=i*(n+1)+j;I.push(o,o+n+1,o+1,o+1,o+n+1,o+n+2)}
  const va=gl.createVertexArray();gl.bindVertexArray(va);gl.bindBuffer(gl.ARRAY_BUFFER,gl.createBuffer());gl.bufferData(gl.ARRAY_BUFFER,new Float32Array(A),gl.STATIC_DRAW);for(const i of[0,1]){gl.enableVertexAttribArray(i);gl.vertexAttribPointer(i,3,gl.FLOAT,false,24,i*12)}gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER,gl.createBuffer());gl.bufferData(gl.ELEMENT_ARRAY_BUFFER,new Uint16Array(I),gl.STATIC_DRAW);gl.bindVertexArray(null);return{va,n:I.length}};
 const t=gl.createTexture();gl.bindTexture(gl.TEXTURE_2D,t);gl.pixelStorei(gl.UNPACK_ALIGNMENT,1);gl.texImage2D(gl.TEXTURE_2D,0,gl.R8,48,32,0,gl.RED,gl.UNSIGNED_BYTE,WN.w8);for(const[a,b]of[[gl.TEXTURE_MIN_FILTER,gl.LINEAR],[gl.TEXTURE_MAG_FILTER,gl.LINEAR],[gl.TEXTURE_WRAP_S,gl.REPEAT],[gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE]])gl.texParameteri(gl.TEXTURE_2D,a,b);RG={p,u,t,O:lathe(GO,56),I:lathe(GI,56)}}
// 잔 그림자와 와인을 지나온 붉은 빛
function glassShade(sha){const w=WN;if(!w.tab)return;const h=Math.max(0,w.p[1]),a=.5*Math.exp(-h*.8);if(a<.02)return;sha([w.p[0]-.1,.003,w.p[2]+.02],2.6,2.6,0,[.03,.03,.04,a],0);sha([w.p[0]-1.5,.003,w.p[2]-.5],4.4,1.7,-.3,[.03,.03,.04,a*.45],0);sha([w.p[0]-1.9,.004,w.p[2]-.62],1.7,.8,-.3,[.5,.05,.1,a*.42*Math.min(1,w.V*3)],0)}
function drawGlass(depth,lt=1,al=1){if(!RG||!WN.tab)return;const w=WN,{p,u,O,I}=RG,c=glassC();if(w.dirty){w.dirty=0;gl.activeTexture(gl.TEXTURE0);gl.bindTexture(gl.TEXTURE_2D,RG.t);gl.pixelStorei(gl.UNPACK_ALIGNMENT,1);gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL,false);gl.texSubImage2D(gl.TEXTURE_2D,0,0,0,48,32,gl.RED,gl.UNSIGNED_BYTE,w.w8)}
 gl.useProgram(p);gl.uniform4f(u.v,V.x,V.y,V.w,V.h);gl.uniform4f(u.iq,...w.q);gl.uniform3f(u.ip,...w.p);gl.uniform3f(u.cc,...c);gl.uniform4f(u.su,w.lv||0,w.sx||0,w.sz||0,0);gl.uniform3f(u.mo,...(w.mm||[0,0,0]));gl.uniform1f(u.lt,lt);gl.uniform1f(u.al,al);gl.activeTexture(gl.TEXTURE0);gl.bindTexture(gl.TEXTURE_2D,RG.t);gl.uniform1i(u.wt,0);if(depth){gl.enable(gl.DEPTH_TEST);gl.depthFunc(gl.LEQUAL);gl.depthMask(false)}gl.enable(gl.CULL_FACE);
 const D=(m,g,f)=>{gl.uniform1i(u.m,m);gl.cullFace(f);gl.bindVertexArray(g.va);gl.drawElements(gl.TRIANGLES,g.n,gl.UNSIGNED_SHORT,0)};gl.frontFace(gl.CCW);D(0,O,gl.FRONT);if(w.V>.004){D(1,I,gl.FRONT);D(2,I,gl.BACK)}D(3,O,gl.BACK);
 gl.disable(gl.CULL_FACE);if(depth){gl.depthMask(true);gl.disable(gl.DEPTH_TEST)}gl.bindVertexArray(null);gl.useProgram(pr)}
// ---- 잔을 든 팔: 위팔과 팔뚝을 따로, 팔꿈치와 손목에서 이어 움직인다 ----
let WM=null;const ASC=1.34,ACE=[178,828],AWR=[530,362],AGR=[846,268],ASH=[470,1995];
async function wineArt(){WM=gridMesh('wa',36,36);await Promise.all(Object.entries(WINE_ART).map(async([k,a])=>{const i=new Image;i.src=a.src;await i.decode();texOf(k,i)}))}
const armPut=(k,f,al)=>{const a=WINE_ART[k],m=WM;gl.uniform4f(uV,1,1,0,0);for(let o=0;o<m.n;o++){const p=f(a.x+a.w*m.T[o*2],a.y+a.h*m.T[o*2+1]);m.P[o*2]=p[0];m.P[o*2+1]=p[1]}gl.uniform1f(uF,al);gl.uniform1f(uD,1);gl.uniform1f(uE,0);gl.bindVertexArray(m.vao);gl.bindBuffer(gl.ARRAY_BUFFER,m.vb);gl.bufferSubData(gl.ARRAY_BUFFER,0,m.P);gl.activeTexture(gl.TEXTURE0);gl.bindTexture(gl.TEXTURE_2D,TX[k]);gl.drawElements(gl.TRIANGLES,m.cnt,gl.UNSIGNED_INT,0)};
function armGeo(){const w=WN,c=Math.cos(w.r),s=Math.sin(w.r),wx=(AWR[0]-AGR[0])*ASC,wy=(AWR[1]-AGR[1])*ASC,Wp=[w.G[0]+c*wx-s*wy,w.G[1]+s*wx+c*wy],l=st.lean.x*LN,E=[w.E[0]+l*.4,w.E[1]-10*br-15*st.sh.x],a0=Math.atan2(AWR[1]-ACE[1],AWR[0]-ACE[0]),L0=Math.hypot(AWR[0]-ACE[0],AWR[1]-ACE[1])*ASC,dx=Wp[0]-E[0],dy=Wp[1]-E[1];return{c,s,Wp,E,a0,L0,a1:Math.atan2(dy,dx),k:Math.hypot(dx,dy)/L0,l}}
function drawArmUp(){const w=WN;if(!w.hold||w.al<=0||!WM)return;const g=armGeo(),S=[ASH[0]+g.l,ASH[1]-10*br-15*st.sh.x],u0=Math.atan2(400-ACE[1],35-ACE[0]),d=[S[0]-g.E[0],S[1]-g.E[1]],ln=Math.hypot(...d),hid=1-ssm(420,600,ln),aS=Math.atan2(d[1],d[0]),a1=aS+(g.a1-.1-aS)*hid,k=Math.max(.2,(ln-235)/(655*ASC))*(1-hid)+.42*hid,C=Math.cos(a1),Z=Math.sin(a1),c0=Math.cos(u0),s0=Math.sin(u0),Dl=Math.min(1,w.al*2);armPut('D1',(x,y)=>{const X=(x-ACE[0])*ASC,Y=(y-ACE[1])*ASC,p=X*c0+Y*s0,q=-X*s0+Y*c0,t=p>0?p*k:p,z=q*(1-.36*ssm(90*ASC,480*ASC,p));return[g.E[0]+t*C-z*Z,g.E[1]+t*Z+z*C]},Dl)}
function drawArmFore(){const w=WN;if(!w.hold||w.al<=0||!WM)return;const g=armGeo(),C=Math.cos(g.a1),Z=Math.sin(g.a1),c0=Math.cos(g.a0),s0=Math.sin(g.a0);armPut('D2',(x,y)=>{const X=(x-ACE[0])*ASC,Y=(y-ACE[1])*ASC,p=X*c0+Y*s0,q=-X*s0+Y*c0,t=p>0?p*g.k:p,fx=g.E[0]+t*C-q*Z,fy=g.E[1]+t*Z+q*C,hx=(x-AWR[0])*ASC,hy=(y-AWR[1])*ASC,X2=g.Wp[0]+g.c*hx-g.s*hy,Y2=g.Wp[1]+g.s*hx+g.c*hy,b=hsm(.72,1.12,p/g.L0);return[fx+(X2-fx)*b,fy+(Y2-fy)*b]},Math.min(1,w.al*2))}
