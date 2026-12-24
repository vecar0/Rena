// ==== 조명: 배경과 테이블만 불빛 자리대로 밝히고 어둡게 한다. 레나를 그리기 전에 입혀서 레나 색은 건드리지 않는다 ====
const LMP={};let LT=null;
function lightInit(){const mk=(t,s)=>{const o=gl.createShader(t);gl.shaderSource(o,s);gl.compileShader(o);if(!gl.getShaderParameter(o,gl.COMPILE_STATUS))throw Error(gl.getShaderInfoLog(o));return o},
 pg=(f,...n)=>{const p=gl.createProgram();gl.attachShader(p,mk(gl.VERTEX_SHADER,'#version 300 es\nout vec2 u;void main(){vec2 q=vec2(gl_VertexID==1?3.:-1.,gl_VertexID==2?3.:-1.);u=q*.5+.5;gl_Position=vec4(q,0.,1.);}'));gl.attachShader(p,mk(gl.FRAGMENT_SHADER,'#version 300 es\nprecision highp float;in vec2 u;out vec4 o;'+f));gl.linkProgram(p);const r={p};for(const k of n)r[k]=gl.getUniformLocation(p,k);return r};
 // 번짐: 1/8 크기로 줄이며 밝은 곳만 남긴다
 const B=pg('uniform sampler2D t;uniform vec2 d;void main(){vec3 s=vec3(0.);for(int i=0;i<4;i++)for(int j=0;j<4;j++)s+=min(texture(t,u+(vec2(i,j)-1.5)*d).rgb,1.);s/=16.;float l=max(s.r,max(s.g,s.b));o=vec4(s*smoothstep(.5,1.,l),1.);}','t','d'),
 L=pg(`uniform sampler2D t,b;uniform vec4 v,la,lb;uniform vec3 cn;uniform vec2 k;uniform float w;
 float g(vec2 p,vec2 c,vec2 r){vec2 q=(p-c)/r;return exp(-dot(q,q));}
 void main(){vec3 s=texture(t,u).rgb,c=s;vec2 p=v.xy+vec2(u.x,1.-u.y)*v.zw;
  float cx=mix(1216.,1420.,w),tb=smoothstep(2500.,2760.,p.y);
  // 자줏빛 어둠 -> 테이블 위 등의 빛 웅덩이, 레나를 비추는 빛, 내 패 위의 빛
  vec3 L=mix(vec3(.47,.37,.55),vec3(.36,.31,.42),tb);
  L+=vec3(.66,.60,.47)*g(p,vec2(cx,3080.),vec2(mix(1500.,2050.,w),620.))*tb;
  float bd=min(1.,1.25*g(p,vec2(1216.,1450.),vec2(900.,1500.)))*(1.-tb);L+=vec3(.42,.50,.38)*g(p,vec2(1230.,1050.),vec2(860.,1000.))*(1.-tb);
  L+=mix(vec3(.62,.63,.55),vec3(.34,.33,.31),w)*g(p,vec2(cx+mix(0.,350.,w),v.y+v.w*mix(.82,1.,w)),vec2(1700.,mix(900.,620.,w)));
  // 왼쪽은 서늘하게, 스탠드 쪽은 따뜻하게
  L*=mix(vec3(.96,.93,1.09),vec3(1.05,.99,.91),smoothstep(500.,2100.,p.x));
  float ca=g(p,cn.xy,vec2(900.,760.))*cn.z*k.y,l1=g(p,la.xy,vec2(1050.)),l2=g(p,la.zw,vec2(620.)),l3=g(p,lb.xy,vec2(520.));{float q=1.-.8*bd;l1*=q;l2*=q;l3*=q;ca*=1.-.45*bd;}
  L+=vec3(.95,.50,.17)*ca*.75+vec3(.80,.53,.30)*(l1*.75+l2*.6+l3*.5);
  c*=L;
  // 불빛 번짐과 공기 중에 뜬 옅은 빛
  vec3 bl=textureLod(b,u,1.).rgb*.30+textureLod(b,u,2.5).rgb*.34+textureLod(b,u,4.).rgb*.42;
  c+=bl*mix(vec3(.62,.44,.40),vec3(1.,.66,.36),clamp(l1+l2+l3+ca,0.,1.))*.5*(1.-.88*bd)*(1.-.6*tb);
  c+=vec3(.080,.040,.016)*(l1+l2*.7+l3*.6)+vec3(.085,.036,.010)*ca;
  // 색: 어두운 곳은 자줏빛, 밝은 곳은 호박빛, 대비는 살짝
  float y=dot(c,vec3(.3,.59,.11));c+=vec3(.014,.004,.022)*(1.-smoothstep(0.,.35,y));c*=mix(vec3(1.),vec3(1.03,1.,.95),smoothstep(.3,.9,y));c=mix(c,.80+.20*(1.-exp(-(c-.80)/.20)),step(.80,c));c=clamp(c,0.,1.);c=mix(c,c*c*(3.-2.*c),.24);
  vec2 q=(u-.5)*vec2(1.05,1.);c*=1.-.42*smoothstep(.36,.78,length(q));
  c+=(fract(sin(dot(gl_FragCoord.xy,vec2(12.9898,78.233)))*43758.5453)-.5)/255.;
  o=vec4(mix(s,c,k.x),1.);}`,'t','b','v','la','lb','cn','k','w');
 const tx=m=>{const t=gl.createTexture();gl.bindTexture(gl.TEXTURE_2D,t);for(const[a,b]of[[gl.TEXTURE_MIN_FILTER,m],[gl.TEXTURE_MAG_FILTER,gl.LINEAR],[gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE],[gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE]])gl.texParameteri(gl.TEXTURE_2D,a,b);return t};
 gl.activeTexture(gl.TEXTURE4);const a=tx(gl.LINEAR);gl.activeTexture(gl.TEXTURE5);const b=tx(gl.LINEAR_MIPMAP_LINEAR);LT={B,L,a,b,f:gl.createFramebuffer(),va:gl.createVertexArray(),w:0,h:0}}
function lightDraw(rail){const k=Math.max(0,Math.min(1,(.7-DK.x)/.7));if(k<=0)return;if(!LT)lightInit();const T=LT,W=cv.width,H=cv.height,w=Math.max(2,W>>3),h=Math.max(2,H>>3);
 gl.activeTexture(gl.TEXTURE4);gl.bindTexture(gl.TEXTURE_2D,T.a);if(T.w!=W||T.h!=H){gl.texImage2D(gl.TEXTURE_2D,0,gl.RGB8,W,H,0,gl.RGB,gl.UNSIGNED_BYTE,null);gl.activeTexture(gl.TEXTURE5);gl.bindTexture(gl.TEXTURE_2D,T.b);gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA8,w,h,0,gl.RGBA,gl.UNSIGNED_BYTE,null);gl.bindFramebuffer(gl.FRAMEBUFFER,T.f);gl.framebufferTexture2D(gl.FRAMEBUFFER,gl.COLOR_ATTACHMENT0,gl.TEXTURE_2D,T.b,0);gl.bindFramebuffer(gl.FRAMEBUFFER,null);T.w=W;T.h=H;gl.activeTexture(gl.TEXTURE4)}
 gl.copyTexSubImage2D(gl.TEXTURE_2D,0,0,0,0,0,W,H);gl.disable(gl.BLEND);gl.bindVertexArray(T.va);
 gl.activeTexture(gl.TEXTURE5);if(rail)gl.bindTexture(gl.TEXTURE_2D,T.b);else{gl.bindTexture(gl.TEXTURE_2D,null);gl.bindFramebuffer(gl.FRAMEBUFFER,T.f);gl.viewport(0,0,w,h);gl.useProgram(T.B.p);gl.uniform1i(T.B.t,4);gl.uniform2f(T.B.d,2/W,2/H);gl.drawArrays(gl.TRIANGLES,0,3);gl.bindFramebuffer(gl.FRAMEBUFFER,null);gl.viewport(0,0,W,H);gl.bindTexture(gl.TEXTURE_2D,T.b);gl.generateMipmap(gl.TEXTURE_2D)}
 // 난간 띠: 레나의 몸을 가리는 곳만
 if(rail){const y=q=>Math.round(H*(1-(q-V.y)/V.h));gl.enable(gl.SCISSOR_TEST);gl.scissor(0,y(2690),W,y(2599)-y(2690))}
 const L=T.L,c=PL[V.wide?'wide':'tall'].find(q=>q[0]=='candle');gl.useProgram(L.p);gl.uniform1i(L.t,4);gl.uniform1i(L.b,5);gl.uniform4f(L.v,V.x,V.y,V.w,V.h);gl.uniform4f(L.la,...LMP.a,...LMP.b);gl.uniform4f(L.lb,...LMP.c,0,0);gl.uniform3f(L.cn,c?c[1]:0,c?c[2]-250:0,c?1:0);gl.uniform2f(L.k,k,.72+.32*fl());gl.uniform1f(L.w,V.wide);gl.drawArrays(gl.TRIANGLES,0,3);gl.disable(gl.SCISSOR_TEST);
 gl.bindTexture(gl.TEXTURE_2D,null);gl.activeTexture(gl.TEXTURE4);gl.bindTexture(gl.TEXTURE_2D,null);gl.activeTexture(gl.TEXTURE0);gl.enable(gl.BLEND);gl.useProgram(pr)}

// 레나가 받는 빛의 세기: 배경보다 약하다
const HERL=.88;let HU=null;
function herLight(on){if(SIL)return;HU??=Object.fromEntries(['hv','hc','hq'].map(k=>[k,gl.getUniformLocation(pr,k)]));gl.useProgram(pr);const k=on?HERL*Math.max(0,Math.min(1,(.7-DK.x)/.7)):0;gl.uniform3f(HU.hq,k,cv.width,cv.height);if(k){const c=PL[V.wide?'wide':'tall'].find(q=>q[0]=='candle');gl.uniform4f(HU.hv,V.x,V.y,V.w,V.h);gl.uniform4f(HU.hc,c?c[1]:0,c?c[2]-250:0,c?.75+.28*fl():0,0)}}
