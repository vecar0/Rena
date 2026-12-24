# 장면 + 엔진 + 진행 -> 레나.html
import re,base64,subprocess,tempfile,os
os.chdir(os.path.dirname(os.path.abspath(__file__)))
m=open('scene.html').read();S=tempfile.mkdtemp()+'/'
def r(a,b,c=1):
    global m
    assert m.count(a)==c,(m.count(a),a[:90]);m=m.replace(a,b)
G=open('phys.js').read()+'\n'+open('game.js').read();U=open('ui.html').read();C=open('ui.css').read();E=open('engine.js').read();G+='\n'+open('hand.js').read()+'\n'+open('cards_art.js').read()+open('cards.js').read()+'\n'+open('hand_art.js').read()+open('roll_flow.js').read()+open('wine_art.js').read()+open('glass.js').read()+open('flip.js').read()+'\n'+open('light.js').read()
i=m.index('<div id="t">');j=m.index('<script>');m=m[:i]+U+'<script>'+open('vendor/rapier.js').read()+'</script>'+m[j:]
txt=''.join(sorted(set(U+G+C+E)|set(map(chr,range(32,127)))));open(S+'gl.txt','w').write(txt);ff=''
for fam,w,p in[('Batang',w,'fonts/gowun-batang-%s-'+str(w)+'-normal.woff2') for w in(400,700)]:
    for s in('latin','korean'):
        subprocess.run(['pyftsubset',p%s,'--text-file='+S+'gl.txt','--flavor=woff2','--output-file='+S+'o.woff2'],check=True);rng='U+0-24FF' if s=='latin' else 'U+2500-FFFF'
        ff+='@font-face{font-family:%s;font-weight:%d;src:url(data:font/woff2;base64,%s)format("woff2");unicode-range:%s;font-display:block}'%(fam,w,base64.b64encode(open(S+'o.woff2','rb').read()).decode(),rng)
r('</style>',ff+C+'</style>');r('<title>레나 포커 테이블</title>','<title>Rena</title>'+open('icon/head.html').read())
k=m.index('function size(){');m=m[:k]+E+G+'\n'+m[k:]
k=m.index('function point(e){');j=m.index('\n',k);m=m[:k]+'function point(e){cam.tx=e.clientX/innerWidth-.5}'+m[j:]
r('meButtons();','boot();')
import json
for a,b in json.load(open('iris_art.json')).values():r(a,b)
r('cur.gx/m.tw,cur.gy/m.th','cur.gx*2.15/m.tw,cur.gy*1.65/m.th')
# 눈동자: 잔동작의 폭과 횟수를 조금만 늘린다
r("MK=[{gx:-6,gy:1,","MK=[{gx:-8,gy:1,");r("{gx:4,gy:6,p:.35,arm","{gx:5.5,gy:7,p:.35,arm");r("{gx:6,gy:-1,lean","{gx:8,gy:-1.5,lean");r("{gx:0,gy:0,sh:.5,p:-.3}","{gx:4,gy:-2.5,sh:.5,p:-.3}");r("{gx:-3,gy:6,p:.3","{gx:-5,gy:7,p:.3");r("{gx:3,gy:-2,p:-.35","{gx:5,gy:-3,p:-.35")
r("-.5)*2.6;","-.5)*4.4;");r("-.5)*1.6;mS=","-.5)*2.4;mS=");r("mT=mE+.45+hsh(mN+.7)*.9","mT=mE+.4+hsh(mN+.7)*.7")
r('function tick(dt){time+=dt;','function tick(dt){time+=dt;gameTick(dt);');r('const live=time-ptr<3.5;','const live=true;');r('if(!live&&time>nextI)','if(time>nextI)')
# 화면 범위와 소품
r('const h=2900,w=h*a;return{x:1216+Math.min(430,w*.075)-w/2,y:130,w,h,wide:1}','const h=innerHeight<480?3760:3640,w=h*a;return{x:1216+Math.min(480,w*.08)-w/2,y:120,w,h,wide:1}')
r('if(a>1.15)','if(a>1.45)');r('Math.max(2440,2900*a*.86)','Math.max(2440,5330*a)')
k=m.index('const PL={');j=m.index('function props(z)');m=m[:k]+"const PL={wide:[['candle',-620,2850,235,1,0]],tall:[]};\n"+m[j:]
r('sw=Math.max(V.w*1.08,6200)','sw=Math.max(V.w*1.05+Math.abs(V.x+V.w/2-1216)*2.1,6200)')
# 원래의 그림 칩은 빼고, 카드 두 장은 부채로
r("draw('chB');draw('chR');draw('chipG');if(Math.abs(st.hp.x)<1600)draw('heap');","");r("draw('stB');draw('stR');draw('rufL');","draw('rufL');")
k=m.index('function render()');j=m.index('front()}',k);R=m[k:j]
for z in('cardL','cardR'):R=R.replace("draw('%s'"%z,"herFan('%s'"%z)
R=R.replace("SH=1;","SH=0;").replace("herFan('cardL',null,.5*ss(.8,1,e),0);herFan('cardR',null,.5*ss(.8,1,e),0);","");m=m[:k]+R+m[j:]
r("if(hn=='F')draw('cF');","");r("if(hn=='P')draw('cP');","");r("if(hn!='K')draw('arm'+(hn||'L'));","if(WN.on&&(WN.ph<2||WN.ph>6)){herLight(0);pass3([],{pre:glassShade});drawGlass(0);herLight(1)}if(hn!='K'&&!(WN.hold&&WN.ph&&WN.ma<=0))draw('arm'+(hn||'L'),null,WN.hold&&WN.ph?WN.ma:1);drawArmUp();");r("draw('rufL');front()}","draw('rufL');if(WN.on&&WN.ph>1&&WN.ph<7){herLight(0);pass3([],{pre:glassShade});drawGlass(0);herLight(1)}drawArmFore();front()}")
k=m.index('function front(){');j=m.index(' stars(1);',k);m=m[:k]+'function front(){if(DK.x<=.01)props(1);if(DK.x>.01){PA=DK.x;tableDraw(0)}PA=1;drawTable();drawFan();nightDraw();if(DK.x>.01){silDraw();PA=DK.x;props(0);PA=1;if(!WN.held)drawGlass(0,1,DK.x)}if(G.phase==`door`)drawHand();if(DK.x<.4)\n'+m[j:]
r("window.model={tick,","window.model={WN,drink,G,HN,HD,P3,W3,R3:()=>R3,PO,P3s,fanAt,homeAt,hit,commit,best,EX,askHer,choices,LY,get V(){return V},get time(){return time},cur,tick,")
r("V.w*.75,V.h*1.1),.06)","V.w*.75,V.h*1.1),.06*(1-DK.x))")
r('function put(tex,f,al=1,dk=1,vr=null){const m=G1;','let PA=1;function put(tex,f,al=1,dk=1,vr=null){al*=PA;const m=G1;')
# 팔을 들면 소매 자락도 바깥으로 따라 들린다
r(" if(k=='bowc'){const z=m.sw*.35"," if(k=='rufL'&&WN.on&&WN.u>0){const g=ss(0,1,WN.u);for(let o=0;o<n;o++){const h=ss(1960,2300,Y[o]),q=.1*g*h,C=Math.cos(q),S=Math.sin(q),a=P[o*2]-455,b=P[o*2+1]-1960;P[o*2]=455+C*a-S*b;P[o*2+1]=1960+S*a+C*b-20*g*h}}\n if(k=='armL'&&MA)tpsRun(MA,P,n);\n if(k=='bowc'){const z=m.sw*.35")
# 와인 마시는 입 그림
_j=m.index('const D=')+8;_D,_e=__import__('json').JSONDecoder().raw_decode(m[_j:]);_D['tex'].update(__import__('json').load(open('sip_art.json')));m=m[:_j]+__import__('json').dumps(_D,ensure_ascii=False,separators=(',',':'))+m[_j+_e:]
# 어둠 속 흐린 레나
r("lampY=top+bh*s*.43;","lampY=top+bh*s*.43;LMP.a=[lampX+c*46,lampY];LMP.b=[cx-W2/2+W2*.888+c*46,top+bh*s*.14];LMP.c=[cx-W2/2+W2*.694+c*46,top+bh*s*.225];")
r("put('vig',box(V.x,V.y,V.w,V.h),.75);setCam()","put('vig',box(V.x,V.y,V.w,V.h),.75*Math.min(1,DK.x/.7)+.3*(1-Math.min(1,DK.x/.7)));setCam()")
r('function render(){back();','function render(){if(!SIL&&DK.x>.01)silPass();back();')
r("back();draw('sheet');tableDraw(1);","back();if(!SIL)lightDraw();herLight(1);draw('sheet');herLight(0);tableDraw(1);if(!SIL)lightDraw(1);")
# 레나에게는 배경보다 약하게: 그리는 순간 불빛 자리대로 색만 살짝 곱한다
r("uniform float e,f,d;void main(){if(e>.5)","uniform float e,f,d;uniform vec4 hv,hc;uniform vec3 hq;float hg(vec2 p,vec2 c,vec2 r){vec2 q=(p-c)/r;return exp(-dot(q,q));}void main(){if(e>.5)")
r("o=vec4(o.rgb*d,o.a)*f;}`","o=vec4(o.rgb*d,o.a)*f;if(hq.x>0.){vec2 p=hv.xy+vec2(gl_FragCoord.x/hq.y,1.-gl_FragCoord.y/hq.z)*hv.zw;vec3 L=vec3(.52,.44,.55)+vec3(.42,.47,.38)*hg(p,vec2(1210.,900.),vec2(780.,900.))+vec3(.42,.29,.18)*smoothstep(1350.,2150.,p.x)+vec3(.55,.36,.21)*hg(p,hc.xy,vec2(1500.,900.))*hc.z;o.rgb*=mix(vec3(1.),L,hq.x);}}`")
r("props(0);draw('armSh'","props(0);herLight(1);draw('armSh'")
r("drawArmFore();front()}","drawArmFore();herLight(0);front()}")
r('function back(){','function back(){if(SIL)return silBack();')
for z in('tableDraw(rail){','props(z){','front(){','drawGlass(depth,lt=1,al=1){','herFan(k){'):r('function '+z,'function '+z+'if(SIL)return;')
open('../index.html','w').write(m);print(len(m)//1024,'KB, 글꼴',len(ff)//1024,'KB')
