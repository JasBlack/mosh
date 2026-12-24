/* The built-in demos. Each is draw(g, W, H, t) and depends on nothing but t, so an export repeats exactly.
   Colours stay in the family's near-black, green and violet. */
(() => {
'use strict';
const TAU=Math.PI*2,S=Math.sin,C=Math.cos,GR='#39ff88',VI='#8b6cff',MA='#c855f5',BO='#ecebe4',INK='#0c0d12';
const mix=(a,b,k)=>{const p=h=>[1,3,5].map(i=>parseInt(h.substr(i,2),16)),x=p(a),y=p(b);return`rgb(${x.map((v,i)=>Math.round(v+(y[i]-v)*k))})`};
const ramp=(k,L=[GR,'#22c9c0',VI,MA])=>{k=Math.max(0,Math.min(.9999,k))*(L.length-1);const i=k|0;return mix(L[i],L[i+1],k-i)};
const dot=(g,x,y,r,c)=>{g.fillStyle=c;g.beginPath();g.arc(x,y,r,0,TAU);g.fill()};
const poly=(g,p,c)=>{g.fillStyle=c;g.beginPath();p.forEach((q,i)=>i?g.lineTo(q[0],q[1]):g.moveTo(q[0],q[1]));g.closePath();g.fill()};

function eye(g,W,H,t){ // the family eye, looking around
  const cx=W/2+S(t*.6)*46,cy=H/2+C(t*.8)*18,k=12.9*(1+S(t*1.7)*.03);
  g.fillStyle='#120d24';g.fillRect(0,0,W,H);for(let i=0;i<18;i++){const a=i/18*TAU+t*.16,b=a+TAU/36;poly(g,[[cx,cy],[cx+C(a)*1100,cy+S(a)*1100],[cx+C(b)*1100,cy+S(b)*1100]],i%3?'#23184a':'#10392f')}
  for(let r=1;r<7;r++){g.strokeStyle=r&1?'#3a2a78':'#1b5a48';g.lineWidth=9;g.beginPath();g.arc(cx,cy,((r*105+t*48)%660)+235,0,TAU);g.stroke()}
  g.save();g.translate(cx,cy);g.scale(k,k);const gr=g.createLinearGradient(-28,28,28,-28);gr.addColorStop(.12,'#9a37ff');gr.addColorStop(.42,MA);gr.addColorStop(.72,'#3dfea0');gr.addColorStop(1,'#a5ffd2');
  g.lineCap='round';for(let i=0;i<6;i++){g.save();g.rotate((30+i*60)/360*TAU+S(t*1.1)*.5+S(t*2.3+i*1.4)*.13);const c=S(t*2.6+i)*1.6;g.beginPath();g.moveTo(0,-14.5);g.bezierCurveTo(-2-c,-20.5,.5,-26,4.8+c,-25.2);g.bezierCurveTo(8.4+c,-24.4,8.2+c,-20,5+c,-19.8);g.strokeStyle='#0c0818';g.lineWidth=5.6;g.stroke();g.restore()}
  for(let i=0;i<6;i++){g.save();const R=(30+i*60)/360*TAU+S(t*1.1)*.5+S(t*2.3+i*1.4)*.13;const c=S(t*2.6+i)*1.6;g.rotate(R);const l2=g.createLinearGradient(-28*C(R)+28*S(R),28*S(R)+28*C(R),28*C(R)-28*S(R),-28*S(R)-28*C(R));for(const[o,q]of[[.12,'#9a37ff'],[.42,MA],[.7,'#3dfea0'],[1,'#a5ffd2']])l2.addColorStop(o,q);g.beginPath();g.moveTo(0,-14.5);g.bezierCurveTo(-2-c,-20.5,.5,-26,4.8+c,-25.2);g.bezierCurveTo(8.4+c,-24.4,8.2+c,-20,5+c,-19.8);g.strokeStyle=l2;g.lineWidth=3.8;g.stroke();g.restore()}
  g.fillStyle='#0c0818';g.beginPath();g.arc(0,0,15.6,0,TAU);g.fill();g.strokeStyle='#5b46b8';g.lineWidth=.9;g.stroke();
  const bl=(t+.9)%3.4,op=bl<.26?Math.abs(1-bl/.13):1,o=1.5+12*op,al=()=>{g.beginPath();g.moveTo(-13.6,0);g.quadraticCurveTo(0,-o*1.35,13.6,0);g.quadraticCurveTo(0,o*1.35,-13.6,0);g.closePath()};
  al();g.fillStyle='#f3efff';g.fill();g.save();al();g.clip();const st=Math.floor(t*.9),e=Math.min(1,(t*.9-st)*5),P=n=>[S(n*2.4)*5,C(n*3.7)*2.2],a=P(st),b=P(st+1),ix=a[0]+(b[0]-a[0])*e*e*(3-2*e),iy=a[1]+(b[1]-a[1])*e*e*(3-2*e);
  g.fillStyle='#160b2e';g.beginPath();g.arc(ix,iy,7.3,0,TAU);g.fill();for(let i=0;i<28;i++){const A=i/28*TAU+t*.5;g.strokeStyle=ramp((S(A-.8)+1)/2,['#922cff',MA,'#3dfea0','#b4ffd9']);g.lineWidth=1.05;g.beginPath();g.moveTo(ix+C(A)*3,iy+S(A)*3);g.lineTo(ix+C(A)*6.7,iy+S(A)*6.7);g.stroke()}
  dot(g,ix,iy,3.4+S(t*2)*.5,'#050506');dot(g,ix+2.5,iy-2.6,1.5,'#fff');g.restore();al();g.strokeStyle='#fff';g.lineWidth=1.5;g.lineJoin='round';g.stroke();g.restore();
}
function rings(g,W,H,t){ // a tumbling ring of rings with a ball through it: FAULT's demo, turned into a solid
  g.fillStyle='#0d0e1a';g.fillRect(0,0,W,H);g.lineWidth=5;for(let i=-2;i<20;i++){const x=i*80+(t*30)%80;g.strokeStyle='#2c2466';g.beginPath();for(let y=0;y<=H;y+=40)g.lineTo(x+S(y*.012+t*1.2)*22,y);g.stroke()}for(let j=-1;j<11;j++){const y=j*80+(t*20)%80;g.strokeStyle='#17463c';g.beginPath();for(let x=0;x<=W;x+=40)g.lineTo(x,y+S(x*.009+t)*18);g.stroke()}
  const rx=-.55+S(t*.8)*.5,ry=S(t*.62)*.85,cx=W/2+S(t*.7)*60,cy=H/2,rot=(x,y,z)=>{let a=y*C(rx)-z*S(rx),b=y*S(rx)+z*C(rx);const X=x*C(ry)+b*S(ry),Z=-x*S(ry)+b*C(ry),k=1150/(1150+Z);return[cx+X*k,cy+a*k,Z,k]};
  const items=[],N=40;for(let i=0;i<N;i++){const a=i/N*TAU+t*.35,p=[];let z=0;for(let j=0;j<=26;j++){const b=j/26*TAU,r=222+C(b)*108,q=rot(C(a)*r,S(a)*r,S(b)*108);p.push(q);z+=q[2]}
    for(let h=0;h<2;h++){const s=p.slice(h*13,h*13+14);items.push([s.reduce((u,q)=>u+q[2],0)/14,()=>{g.strokeStyle='#0a0914';g.lineWidth=24;g.beginPath();s.forEach(q=>g.lineTo(q[0],q[1]));g.stroke();const zz=s[7][2];g.strokeStyle=mix(['#39ff88','#22c9c0','#8b6cff','#c855f5'][i%4],'#120f26',Math.max(0,Math.min(.72,(zz+140)/430)));g.lineWidth=17;g.stroke()}])}}
  const ba=t*1.5,q=rot(222+C(ba)*222,0,S(ba)*222);items.push([q[2],()=>{const r=70*q[3],G=g.createRadialGradient(q[0]-r*.35,q[1]-r*.4,r*.1,q[0],q[1],r);G.addColorStop(0,'#fff');G.addColorStop(.35,'#e9ff9a');G.addColorStop(.8,GR);G.addColorStop(1,'#0f8a4c');g.fillStyle=G;g.beginPath();g.arc(q[0],q[1],r,0,TAU);g.fill()}]);
  g.lineCap='round';g.lineJoin='round';items.sort((a,b)=>b[0]-a[0]).forEach(i=>i[1]());
}
function night(g,W,H,t){ // the dancer, in a dark club
  const hz=H*.74;g.fillStyle='#141029';g.fillRect(0,0,W,hz);
  for(let i=0;i<26;i++)for(let j=0;j<7;j++){const v=(S(i*.7+t*2.2)+S(j*1.1-t*1.7+i*.2)+2)/4;g.fillStyle=mix('#1a1436',(i+j)%5?'#3b2a86':'#176b4e',v);g.beginPath();g.roundRect(i*52-30+S(t*.5)*24,j*78-14,42,66,9);g.fill()}
  for(const[x,s,c]of[[.12,1,GR],[.5,1.35,MA],[.88,.8,VI]]){const a=S(t*s+x*9)*.5,px=W*x,L=760;g.globalAlpha=.36;poly(g,[[px-14,-10],[px+14,-10],[px+S(a+.15)*L,C(a+.15)*L],[px+S(a-.15)*L,C(a-.15)*L]],c);g.globalAlpha=1}
  g.fillStyle='#0c0a18';g.fillRect(0,hz,W,H-hz);for(let j=0;j<5;j++){const y0=hz+(H-hz)*(j/5)**1.35,y1=hz+(H-hz)*((j+1)/5)**1.35,f=y=>.5+(y-hz)/(H-hz)*.75;for(let i=-9;i<9;i++){const v=S(i*2.1+j*1.7+Math.floor(t*2.2)*1.3);if((i+j)&1)poly(g,[[W/2+i*120*f(y0),y0],[W/2+(i+1)*120*f(y0),y0],[W/2+(i+1)*120*f(y1),y1],[W/2+i*120*f(y1),y1]],v>.45?GR:v>-.2?VI:'#33256e')}}
  const b=t*4.4,X=W*.47+S(t*1.1)*150,bob=Math.abs(S(b))*34,hy0=H*.575-bob,ln=S(b*.5)*.2,s=S(b),c=C(b),sx=X+S(ln)*-160,sy=hy0-158;
  g.save();g.translate(X,H*.93);g.scale(1.06,1.06);g.translate(-X,-H*.93);const limb=(x,y,a1,l1,a2,l2,w,c1,c2,st)=>{const kx=x+S(a1)*l1,ky=y+C(a1)*l1,ex=kx+S(a2)*l2,ey=ky+C(a2)*l2;g.lineCap='round';g.lineJoin='round';g.lineWidth=w;g.strokeStyle=c1;g.beginPath();g.moveTo(x,y);g.lineTo(kx,ky);g.stroke();g.strokeStyle=c2;g.lineWidth=w*.86;g.beginPath();g.moveTo(kx,ky);g.lineTo(ex,ey);g.stroke();if(st){g.strokeStyle=st;g.lineWidth=w*.2;g.beginPath();g.moveTo(x,y);g.lineTo(kx,ky);g.lineTo(ex,ey);g.stroke()}return[ex,ey]};
  const shoe=f=>{g.fillStyle=GR;g.beginPath();g.roundRect(f[0]-22,f[1]-12,66,28,[14,20,6,6]);g.fill();g.fillStyle='#fff';g.fillRect(f[0]-22,f[1]+10,66,9)};
  let h=limb(sx+44,sy+20,1.5+s*1.2,84,2.4+c*.9,76,38,'#c9c6dc','#c9c6dc',VI);dot(g,h[0],h[1],18,'#7d4627');
  shoe(limb(X-28,hy0,-.32+s*.7,106,-.1-Math.max(0,s)*.9,104,50,'#5a3fd0','#5a3fd0',BO));shoe(limb(X+28,hy0,.32+s*.7,106,.1-Math.max(0,-s)*.9,104,50,VI,VI,BO));
  g.save();g.translate(X,hy0);g.rotate(-ln);g.beginPath();g.roundRect(-64,-182,128,204,42);g.clip();g.fillStyle=BO;g.fillRect(-90,-200,180,240);g.fillStyle=GR;g.fillRect(-90,-122,180,40);g.fillStyle='#15131f';g.fillRect(-90,-82,180,18);g.fillStyle=MA;g.fillRect(-90,-64,180,18);g.restore();
  h=limb(sx-46,sy+20,-1.5+c*1.1,84,-2.5+s*.9,76,38,BO,BO,VI);dot(g,h[0],h[1],19,'#a35d36');
  const hx=sx+s*8,hy=sy-48;g.fillStyle='#a35d36';g.beginPath();g.ellipse(hx,hy,43,52,ln,0,TAU);g.fill();for(let i=0;i<9;i++){const a=Math.PI*(1.02+i*.12);dot(g,hx-3+C(a)*42,hy-16+S(a)*42+Math.abs(S(b+i))*-4,21,i&1?'#1d1430':'#2a1c47')}dot(g,hx-3,hy-34,34,'#241840');
  const v=g.createLinearGradient(hx-18,0,hx+48,0);v.addColorStop(0,GR);v.addColorStop(1,'#d7ffe7');g.fillStyle='#08070d';g.beginPath();g.roundRect(hx-24,hy-15,74,30,10);g.fill();g.fillStyle=v;g.beginPath();g.roundRect(hx-18,hy-9,64,18,7);g.fill();g.restore();
}
function koi(g,W,H,t){ // two koi circling
  g.fillStyle='#0a2329';g.fillRect(0,0,W,H);for(let i=0;i<15;i++){g.strokeStyle=i%3?'#124650':'#2a2c74';g.lineWidth=13;g.beginPath();for(let x=-20;x<=W+20;x+=32)g.lineTo(x,i*56-30+S(x*.011+t*1.1+i*1.9)*24+S(x*.023-t*.8+i)*12);g.stroke()}
  for(let r=0;r<3;r++){const q=(t*.34+r/3)%1;g.globalAlpha=1-q;g.strokeStyle='#7fe9d4';g.lineWidth=7;g.beginPath();g.ellipse(W*(.2+.3*r),H*(.3+.2*((r*2)%3)),q*230,q*190,0,0,TAU);g.stroke()}g.globalAlpha=1;
  for(const[x,y,r,a]of[[.1,.82,96,.4],[.91,.2,112,2.6],[.8,.93,70,4]]){const px=W*x+S(t*.6+a)*14,py=H*y+C(t*.5+a)*10;g.fillStyle='#0f6a49';g.beginPath();g.moveTo(px,py);g.arc(px,py,r,a+S(t*.4)*.2,a+5.75+S(t*.4)*.2);g.fill();g.strokeStyle='#1fae72';g.lineWidth=6;for(let i=1;i<8;i++){const A=a+S(t*.4)*.2+i*.72;g.beginPath();g.moveTo(px,py);g.lineTo(px+C(A)*r*.86,py+S(A)*r*.86);g.stroke()}}
  const fish=(ph,body,patch,fin)=>{const N=26,P=[],path=u=>{const a=t*1.02+ph-u*1.85;return[W*.5+C(a)*(292+S(a*2)*26),H*.5+S(a)*(196+S(a*3)*14)]};for(let i=0;i<=N;i++){const u=i/N,p=path(u),q=path(u+.01),l=Math.hypot(p[0]-q[0],p[1]-q[1])||1,nx=-(p[1]-q[1])/l,ny=(p[0]-q[0])/l,w=S(t*7-u*5.2)*30*u*u,r=80*Math.pow(S(Math.PI*Math.min(1,(u*.955+.035))),.6)*(1-u*.42);P.push([p[0]+nx*w,p[1]+ny*w,nx,ny,r,(p[0]-q[0])/l,(p[1]-q[1])/l])}
    const at=(i,s,k=1,b=0)=>[P[i][0]+P[i][2]*P[i][4]*s*k-P[i][5]*b,P[i][1]+P[i][3]*P[i][4]*s*k-P[i][6]*b];
    const flap=S(t*5+ph)*18;for(const s of[-1,1]){const a=at(6,s,.7),b=at(8,s,1),A=P[7];g.fillStyle=fin;g.beginPath();g.moveTo(...a);g.quadraticCurveTo(A[0]+A[2]*s*188,A[1]+A[3]*s*188,A[0]+A[2]*s*(158+flap)-A[5]*92,A[1]+A[3]*s*(158+flap)-A[6]*92);g.quadraticCurveTo(A[0]+A[2]*s*70-A[5]*60,A[1]+A[3]*s*70-A[6]*60,...b);g.fill();const d=at(15,s,.7),D=P[15];g.beginPath();g.moveTo(...d);g.lineTo(D[0]+D[2]*s*84-D[5]*62,D[1]+D[3]*s*84-D[6]*62);g.lineTo(...at(18,s,.7));g.fill()}
    const T=P[N],sw=S(t*7-5.6)*46;for(const s of[-1,1]){g.fillStyle=fin;g.beginPath();g.moveTo(...at(N-3,s*.5));g.quadraticCurveTo(T[0]-T[5]*60+T[2]*(s*62+sw*.5),T[1]-T[6]*60+T[3]*(s*62+sw*.5),T[0]-T[5]*150+T[2]*(s*78+sw),T[1]-T[6]*150+T[3]*(s*78+sw));g.quadraticCurveTo(T[0]-T[5]*70+T[2]*sw*.5,T[1]-T[6]*70+T[3]*sw*.5,T[0],T[1]);g.fill()}
    const out=()=>{g.beginPath();for(let i=0;i<=N;i++)g.lineTo(...at(i,1));for(let i=N;i>=0;i--)g.lineTo(...at(i,-1));g.closePath()};out();g.fillStyle=body;g.fill();g.save();out();g.clip();for(const[i,s,r]of[[2,.1,44],[8,.55,50],[10,-.5,40],[15,.1,46],[20,-.2,30]])dot(g,...at(i,s),r,patch);g.strokeStyle='#00000030';g.lineWidth=4;for(let i=6;i<N-2;i++)for(const s of[-.75,-.25,.25,.75]){const q=at(i,s+(i&1?.25:0));g.beginPath();g.arc(q[0],q[1],13,Math.atan2(P[i][6],P[i][5])-1.2,Math.atan2(P[i][6],P[i][5])+1.2);g.stroke()}g.restore();
    g.strokeStyle='#ffffffaa';g.lineWidth=9;g.lineCap='round';g.beginPath();for(let i=5;i<21;i++)g.lineTo(...at(i,0));g.stroke();for(const s of[-1,1]){dot(g,...at(3,s,.72),10,'#07080c');dot(g,...at(3,s,.76),3.6,'#fff')}};
  fish(0,BO,VI,'#b9a8ff');fish(Math.PI,GR,'#123a5c','#a6ffcf');
}
function head(g,W,H,t){ // a head cut into slices that slide apart
  g.fillStyle='#17122f';g.fillRect(0,0,W,H);for(let i=-3;i<17;i++){const x=i*106+S(t*.5)*70;poly(g,[[x,0],[x+50,0],[x+50-130,H],[x-130,H]],i%3?'#241b4d':'#123f35')}
  const cx=W*.5+S(t*1.3)*95,yaw=S(t*1.7)*.85+.12,til=.2+S(t*.6)*.05,G=(x,m,s)=>Math.exp(-((x-m)**2)/(2*s*s));
  const N=46,J=88,wr=a=>Math.atan2(S(a),C(a)),lin=(v,p)=>{for(let k=1;k<p.length;k++)if(v<=p[k][0]){const q=(v-p[k-1][0])/(p[k][0]-p[k-1][0]),e=q*q*(3-2*q);return p[k-1][1]+(p[k][1]-p[k-1][1])*e}return p[p.length-1][1]};
  // half width, front and back of each slice, from the crown to the shoulders
  const WD=[[0,.3],[.1,.72],[.26,.94],[.42,.93],[.56,.82],[.68,.62],[.755,.42],[.8,.45],[.9,.47],[1,1.05]],FR=[[0,.28],[.1,.78],[.26,1.05],[.42,1.0],[.56,1.02],[.68,1.0],[.755,.82],[.79,.4],[.9,.36],[1,.5]],BK=[[0,.3],[.1,.86],[.26,1.22],[.42,1.24],[.56,1.0],[.68,.7],[.755,.55],[.8,.52],[.9,.55],[1,.62]];
  const Lx=-.45,Lz=.89;for(let i=N-1;i>=0;i--){const v=i/(N-1),w=lin(v,WD),fr=lin(v,FR),bk=lin(v,BK),slide=S(t*2.6-i*.24)*46*Math.max(.25,S(t*1.1))+S(t*2.7+i*.5)*3,y=H*.075+v*H*.95,th=H*.95/N,A=yaw+S(t*1.3+i*.12)*.1,P=[];
    for(let j=0;j<J;j++){const a=j/J*TAU,q=wr(a);let x=S(a)*w,z=C(a)*(C(a)>0?fr:bk);if(C(a)>0){z+=G(q,0,.13)*(.3*G(v,.52,.026)+.24*G(v,.475,.04)+.12*G(v,.41,.04))+G(Math.abs(q),.17,.06)*.12*G(v,.525,.018)+G(q,0,.3)*(.13*G(v,.592,.013)+.12*G(v,.628,.014)+.12*G(v,.71,.028))+G(q,0,.62)*.09*G(v,.355,.022);z-=G(Math.abs(q),.36,.13)*.24*G(v,.425,.03)}x+=Math.sign(x)*G(Math.abs(q),1.62,.1)*.2*G(v,.47,.05);x*=212;z*=212;P.push([cx+slide+x*C(A)+z*S(A),y+(z*C(A)-x*S(A))*til,z*C(A)-x*S(A)])}
    const eyeR=Math.abs(v-.43)<.024,lip=Math.abs(v-.61)<.03,brow=Math.abs(v-.365)<.013;
    for(let j=0;j<J;j++){const p=P[j],q=P[(j+1)%J],dx=q[0]-p[0],dz=q[2]-p[2];if(dx<=0)continue;const l=Math.hypot(dx,dz)||1,sh=Math.max(0,(-dz/l)*.5+(dx/l)*.86),m=wr((j+.5)/J*TAU),am=Math.abs(m);
      g.fillStyle=eyeR&&am>.2&&am<.56?(Math.abs(am-.37-S(t*1.3)*.05)<.07?'#0b0918':'#f3efff'):lip&&am<.3-(Math.abs(v-.61)*4)?(Math.abs(v-.61)<.008?'#2a0f3f':MA):brow&&am>.16&&am<.62?'#120d26':SH(v,sh);
      g.beginPath();g.moveTo(p[0]-.6,p[1]);g.lineTo(q[0]+.6,q[1]);g.lineTo(q[0]+.6,q[1]+th*.8);g.lineTo(p[0]-.6,p[1]+th*.8);g.fill()}
    g.fillStyle='#0d0a1c';g.beginPath();P.forEach(p=>g.lineTo(p[0],p[1]));g.fill();if(i)continue;g.fillStyle='#e6fff1';g.fill()}
}
const hx=c=>'#'+c.match(/\d+/g).map(n=>(+n).toString(16).padStart(2,'0')).join(''),SHC={},SH=(v,s)=>{const k=Math.round(v*45)+'_'+Math.round(s*14);return SHC[k]??=mix('#140f2c',hx(ramp(v,['#c9ffe2',GR,'#22c9c0',VI,MA])),Math.min(1,.06+Math.round(s*14)/14))};
function type(g,W,H,t){ // rows of the name, sliding against each other
  const R=[[INK,GR],[VI,INK],[GR,INK],[INK,BO]],h=H/4*1.02;g.textBaseline='alphabetic';g.textAlign='left';
  R.forEach(([bg,fg],j)=>{const y=j*H/4;g.fillStyle=bg;g.fillRect(0,y,W,h);g.save();g.beginPath();g.rect(0,y,W,H/4);g.clip();g.fillStyle=fg;g.font='800 208px Archivo,"Arial Black",Arial,sans-serif';const L='MOSH',w=[...L].map(c=>g.measureText(c).width+14),T=w.reduce((a,b)=>a+b)+70,sp=[130,-190,165,-110][j];let x=-T*1.5+(((t*sp+j*170)%T)+T)%T;while(x<W+50){[...L].forEach((c,i)=>{const p=t*3.1+i*.9+j*1.7+x*0,sy=1+S(p)*.2,dy=S(p*.5+j)*8;g.save();g.translate(x,y+H/4-15+dy);g.scale(1,sy);g.fillText(c,0,0);g.restore();x+=w[i]});dot(g,x+18,y+H/8,20+S(t*4+j)*7,j===3?MA:fg);x+=70}g.restore()});
}
window.MoshDemos = { eye, rings, night, koi, head, type }; // the first one is what opens
})();
