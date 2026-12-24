// ==== 카드 앞면: 전통 트럼프 도안 ====
const CIMG={},CPIP={};
async function cardArt(){for(const k in PIPS)CPIP[k]=new Path2D(PIPS[k]);await Promise.all(Object.entries(COURT).map(async([k,s])=>{const i=new Image;i.src=s;await i.decode();CIMG[k]=i}))}
const PIPAT=(()=>{const c=(...y)=>y.flatMap(y=>[[-1,y],[1,y]]),m=(...y)=>y.map(y=>[0,y]),t=1/3;return[[],m(0,1),m(0,.5,1),c(0,1),[...c(0,1),...m(.5)],c(0,.5,1),[...c(0,.5,1),...m(.25)],[...c(0,.5,1),...m(.25,.75)],[...c(0,t,2*t,1),...m(.5)],[...c(0,t,2*t,1),...m(t/2,1-t/2)]]})();
function faceCard(k,n){const su=n/13|0,rk=n%13,s='SHDC'[su],z=document.createElement('canvas');z.width=530;z.height=740;const c=z.getContext('2d'),col=su==1||su==2?'#b4242f':'#1f161b',pip=(x,y,w,f)=>{c.save();c.translate(x,y);if(f)c.rotate(Math.PI);c.scale(w/1000,w/1000);c.fillStyle=col;c.fill(CPIP[s]);c.restore()};
 c.beginPath();c.roundRect(4,4,522,732,30);c.fillStyle='#fffdf7';c.fill();c.lineWidth=4;c.strokeStyle='#2a1b22';c.stroke();
 if(rk>9){c.drawImage(CIMG[s+'jqk'[rk-10]],112,129,306,482)}
 else if(rk)for(const[x,y]of PIPAT[rk])pip(265+x*96,144+y*452,rk>7?116:142,y>.5);
 else if(su)pip(265,370,250);
 else{c.save();c.translate(265,370);c.scale(.36,.36);c.lineJoin='round';const P=CPIP.S,L=(w,q)=>{c.lineWidth=w;c.strokeStyle=q;c.stroke(P)};L(120,'#1f161b');L(88,'#fffdf7');L(36,'#1f161b');c.fillStyle='#1f161b';c.fill(P);c.scale(.66,.66);c.translate(0,38);L(20,'#d8a94e');c.scale(.34,.34);c.translate(0,130);c.fillStyle='#fffdf7';c.fill(P);c.restore()}
 for(const f of[0,1]){c.save();if(f){c.translate(530,740);c.rotate(Math.PI)}c.fillStyle=col;c.textAlign='center';c.textBaseline='alphabetic';c.font='bold 116px Georgia,"Times New Roman","Noto Serif",serif';const t=RK[rk],w=c.measureText(t).width;c.save();c.translate(61,122);c.scale(Math.min(1,80/w),1);c.fillText(t,0,0);c.restore();pip(61,176,74);c.restore()}
 texOf(k,z)}
