// ==== 규칙: 진 러미 + 칩 (화면과 무관) ====
const suit=c=>c/13|0,rk=c=>c%13,pip=c=>Math.min(10,c%13+1);
// 가능한 묶음 전부: 같은 숫자 3~4장, 같은 무늬 연속 3장 이상 (A는 1로만)
function meldsOf(cs){const n=cs.length,out=[],by={},at={};cs.forEach((c,i)=>{(by[rk(c)]??=[]).push(i);at[c]=i});for(const g of Object.values(by)){if(g.length>=3)out.push(g);if(g.length==4)for(let i=0;i<4;i++)out.push(g.filter((_,j)=>j!=i))}
 for(let s=0;s<4;s++)for(let a=0;a<11;a++){const r=[];for(let k=a;k<13&&at[s*13+k]!==undefined;k++){r.push(at[s*13+k]);if(r.length>=3)out.push([...r])}}return out.map(g=>({g,m:g.reduce((a,i)=>a|1<<i,0),v:g.reduce((a,i)=>a+pip(cs[i]),0)}))}
// 묶음 고르기: 남는 카드 합이 가장 작게. each가 있으면 모든 조합을 넘겨 준다
function best(cs,each){const M=meldsOf(cs),tot=cs.reduce((a,c)=>a+pip(c),0);let b={dw:tot,s:[]};const go=(i,m,v,s)=>{if(each)each(m,s);if(tot-v<b.dw)b={dw:tot-v,s:[...s]};for(let j=i;j<M.length;j++)if(!(M[j].m&m)){s.push(M[j]);go(j+1,m|M[j].m,v+M[j].v,s);s.pop()}};go(0,0,0,[]);const u=new Set(b.s.flatMap(x=>x.g));return{dw:b.dw,melds:b.s.map(x=>x.g.map(i=>cs[i])),rest:cs.filter((_,i)=>!u.has(i))}}
// 상대가 노크했을 때: 내 남는 카드를 상대 묶음에 붙인다
function defend(cs,km){let b=null;best(cs,(m,s)=>{let left=cs.filter((_,i)=>!(m>>i&1)),K=km.map(g=>[...g]),lay=[],ch=true;while(ch){ch=false;for(const c of left){const g=K.find(g=>rk(g[0])==rk(g[1])?g.length<4&&rk(c)==rk(g[0]):suit(c)==suit(g[0])&&(rk(c)==rk(g[0])-1||rk(c)==rk(g[g.length-1])+1));if(g){if(rk(g[0])!=rk(g[1])&&rk(c)<rk(g[0]))g.unshift(c);else g.push(c);lay.push(c);left=left.filter(x=>x!=c);ch=true;break}}}const dw=left.reduce((a,c)=>a+pip(c),0);if(!b||dw<b.dw)b={dw,melds:s.map(x=>x.g.map(i=>cs[i])),rest:left,lay}});return b}
// 판마다 뒤집는 특별 규칙
const RULES=[{n:'기본 판',d:'남는 점수가 10 이하면 노크'},{n:'깐깐한 노크',d:'처음 펼친 카드의 숫자 이하여야 노크'},{n:'두 배 판',d:'점수로 받는 칩이 두 배'},{n:'짧은 판',d:'카드 일곱 장, 7점 이하면 노크'},{n:'한 장 공개',d:'서로 카드 한 장을 보여 주고 시작'},{n:'배짱 판',d:'시작 판돈이 두 배'}];
const EX=(cs,x)=>cs.filter(c=>c!=x);
class Table{
 constructor(rnd=Math.random){this.r=rnd;this.st=[1000,1000];this.no=0;this.rule=0;this.first=rnd()<.5?0:1}
 shuf(d){for(let i=d.length-1;i>0;i--){const j=Math.floor(this.r()*(i+1));[d[i],d[j]]=[d[j],d[i]]}return d}
 get ante(){return[50,60,100,160,240,400][Math.min(5,Math.floor((this.no-1)/3))]}
 get unit(){return this.ante/8}
 get pot(){return this.put[0]+this.put[1]}
 newHand(){this.no++;{let k=0;if(this.no>1&&this.r()<.72)do{k=1+Math.floor(this.r()*5)}while(k==this.rule);this.rule=k}this.size=this.rule==3?7:10;if(this.no>1)this.first^=1;this.deck=this.shuf([...Array(52).keys()]);this.cards=[[],[]];for(let i=0;i<this.size;i++)for(const p of[0,1])this.cards[p].push(this.deck.pop());this.disc=[this.deck.pop()];this.took=-1;this.known=[[],[]];this.turns=0;this.cube=-1;this.up=0;this.done=null;this.put=[0,0];this.lim=this.rule==1?pip(this.disc[0]):this.rule==3?7:10;this.open=[-1,-1];if(this.rule==4)for(const p of[0,1]){const c=this.cards[p][Math.floor(this.r()*this.size)];this.open[p]=c;this.known[p].push(c)}const n=Math.min(this.ante*(this.rule==5?2:1),...this.st);for(const p of[0,1])this.pay(p,n);this.toAct=this.first;this.mode='draw'}
 pay(p,n){n=Math.min(n,this.st[p]);this.st[p]-=n;this.put[p]+=n;return n}
 // 올리기: 마지막에 올린 쪽은 상대가 다시 올리기 전엔 못 올린다
 limits(p){const max=Math.min(this.pot,...this.st),min=Math.min(this.ante,max);return{ok:this.mode=='draw'&&p==this.toAct&&this.cube!=p&&this.up==0&&max>0,min,max}}
 raise(p,n){const L=this.limits(p);if(!L.ok)throw Error('지금은 올릴 수 없음');n=Math.max(L.min,Math.min(L.max,n));this.pay(p,n);this.up=n;this.cube=p;this.mode='answer';this.toAct=1-p;return n}
 answer(p,yes){if(this.mode!='answer'||p!=this.toAct)throw Error('답할 차례 아님');if(yes){this.pay(p,this.up);this.mode='draw';this.toAct=1-p;return}this.st[1-p]+=this.up;this.put[1-p]-=this.up;this.finish(1-p,'fold')}
 draw(p,pile){if(this.mode!='draw'||p!=this.toAct)throw Error('가져올 차례 아님');this.up=0;let c;if(pile){c=this.disc.pop();this.took=c;this.known[p].push(c)}else{c=this.deck.pop();this.took=-1}this.cards[p].push(c);this.mode='discard';return c}
 canKnock(p,c){return c!=this.took&&best(EX(this.cards[p],c)).dw<=this.lim}
 discard(p,c,knock){if(this.mode!='discard'||p!=this.toAct||!this.cards[p].includes(c)||c==this.took)throw Error('버릴 수 없음');if(knock&&!this.canKnock(p,c))throw Error('노크 불가');this.cards[p]=EX(this.cards[p],c);this.known[p]=EX(this.known[p],c);this.disc.push(c);this.turns++;if(knock){this.show(p);return}if(this.deck.length<=2){this.finish(-1,'empty');return}this.mode='draw';this.toAct=1-p}
 show(p){const o=1-p,a=best(this.cards[p]),gin=a.dw==0,b=gin?best(this.cards[o]):defend(this.cards[o],a.melds),R=[];R[p]=a;R[o]=b;let w,pts,why;if(gin){w=p;pts=b.dw+25;why='gin'}else if(a.dw<b.dw){w=p;pts=b.dw-a.dw;why='knock'}else{w=o;pts=a.dw-b.dw+25;why='under'}this.R=R;this.knocker=p;this.finish(w,why,pts)}
 fine(from,n){n=Math.max(0,Math.min(n,this.st[from]));this.st[from]-=n;this.st[1-from]+=n;return n}
 finish(w,why,pts=0){const pot=this.pot;let ex=0;if(w<0){this.st[0]+=this.put[0];this.st[1]+=this.put[1]}else{this.st[w]+=pot;ex=Math.min(this.st[1-w],Math.ceil(pts*this.unit*(this.rule==2?2:1)/10)*10);this.st[1-w]-=ex;this.st[w]+=ex}this.done={w,why,pts,pot,ex};this.put=[0,0];this.mode='done';this.toAct=-1}
}
// 레나
const MOODS=[{name:'신중한 레나',bl:.45,talk:.16,lie:.3,mim:.1,brave:.05},{name:'배짱 좋은 레나',bl:1.7,talk:.24,lie:.45,mim:.13,brave:-.07},{name:'수다스러운 레나',bl:1,talk:.42,lie:.5,mim:.13,brave:0},{name:'흉내쟁이 레나',bl:1.1,talk:.28,lie:.4,mim:.32,brave:0}];
class Rena{
 constructor(rnd=Math.random,lv=0){this.r=rnd;this.lv=lv;this.mood=Math.floor(rnd()*4);Object.assign(this,MOODS[this.mood]);this.big=0;this.words=0;this.lies=0;this.said='';this.bluff=0;this.faced=0;this.folds=0;this.sus=0;this.tm=[];this.habit=Math.floor(rnd()*4)}
 get bluffRate(){return(this.bluff+1)/(this.big+3)}get foldRate(){return(this.folds+1)/(this.faced+3)}
 // 내가 한 말을 얼마나 믿는지: 들통난 거짓말이 쌓이면 거꾸로 듣는다
 get trust(){return 1-2*(this.lies+.5)/(this.words+2)}
 hear(lie){this.words++;if(lie)this.lies++}
 learn(weak){this.big++;if(weak)this.bluff++}
 clock(s){const a=this.tm.length?this.tm.reduce((x,y)=>x+y)/this.tm.length:5;this.sus=this.tm.length<3||s<3?0:Math.max(0,Math.min(1,(s/a-1.5)*.8));this.tm.push(Math.min(s,25));if(this.tm.length>12)this.tm.shift();return this.sus}
 // 가망 0~1: 내 남는 점수 대 이맘때 상대의 보통 점수. 상대가 가져간 카드가 많으면 낮춘다
 edge(T){const d=best(T.cards[1]).dw,o=(T.size==7?.7:1)*Math.max(9,46*Math.exp(-T.turns*.062)-T.known[0].length*3.5+(this.said=='near'?-10:this.said=='far'?9:0)*this.trust);return 1/(1+Math.exp((d-o)/9))}
 wantPile(T){const h=T.cards[1],c=T.disc[T.disc.length-1],a=best(h).dw,n=[...h,c];let b=99,inM=false;for(const x of h){const q=best(EX(n,x));if(q.dw<b){b=q.dw;inM=q.melds.flat().includes(c)}}return b<=T.lim&&a>T.lim||inM&&b<a}
 pickOut(T){const h=T.cards[1];let b=1e9,k=h[0];for(const c of h){if(c==T.took)continue;const l=EX(h,c),q=best(l);let v=q.dw*1.0;for(const o of T.known[0])if(rk(o)==rk(c)||suit(o)==suit(c)&&Math.abs(rk(o)-rk(c))<=2)v+=this.lv?4.5:1.5;const m=q.melds.flat();for(const x of l){if(m.includes(x))continue;for(const y of l)if(x<y&&!m.includes(y)&&(rk(x)==rk(y)||suit(x)==suit(y)&&y-x<=2))v-=2.1}v+=this.r()*(this.lv?.8:4);if(v<b){b=v;k=c}}return k}
 wantKnock(T,c){if(!T.canKnock(1,c))return false;const d=best(EX(T.cards[1],c)).dw;if(d==0)return true;if(T.turns<14)return this.r()<.93;return d<=5?this.r()<.92:this.r()<.62}
 wantRaise(T){const L=T.limits(1);if(!L.ok)return 0;const e=this.edge(T),r=this.r(),R=x=>Math.max(L.min,Math.min(L.max,Math.round(x/10)*10));if(e>.72&&r<.34)return R(T.pot*(e>.85?.8:.5));if(e<.42&&T.turns>3&&r<(.035+.13*this.foldRate)*this.bl)return R(T.pot*.6);return 0}
 answer(T){const e=this.edge(T)+.32*(this.bluffRate-.33)+.18*this.sus,need=T.up/(T.pot+T.up);return e>need*.92+this.brave+(this.r()-.5)*.1}
 claim(T){if(this.r()>this.talk||T.turns<2)return null;const d=best(T.cards[1]).dw,near=d<=T.lim+3,bad=d>=22,lie=this.r()<this.lie;if(near)return{k:lie?'bad':'near',lie,d};if(bad)return{k:lie?'near':'bad',lie,d};return null}
 number(T){const d=best(T.cards[1]).dw,lie=this.r()<this.lie+.12;let n=d;if(lie)n=d<=12?d+9+Math.floor(this.r()*12):Math.max(2,Math.floor(this.r()*11));return{n,lie,d}}
 // 말과 버릇: 거짓말이면 진짜 버릇이 자주, 참말이어도 가끔
 tell(lie,p=.86-.05*Math.min(4,this.lv),q=this.mim){if(this.r()<(lie?p:q))return this.habit;const o=[0,1,2,3].filter(x=>x!=this.habit);return this.r()<.55?o[Math.floor(this.r()*3)]:-1}
}
if(typeof module!='undefined')module.exports={suit,rk,pip,best,defend,meldsOf,Table,Rena,EX,RULES,MOODS};
