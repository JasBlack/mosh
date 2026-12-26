/* MOSH engine: a small video codec's motion half, run on the graphics card (WebGL2).
   Every tick does what a decoder does with a P-frame, except nobody ever sends it a clean picture:
     1. estimate: for every block size from 2 to 128 px, find where each block came from (hierarchical block matching)
     2. field:    turn those vectors into the ones used (pixel size per spot, gain, turn, push, hand, glide)
     3. mosh:     new = moved old picture + (new detail × detail) ; only inside the mask, the rest stays live
   Texel row 0 is the TOP of the picture everywhere; only the last draw to the canvas flips. */
(() => {
'use strict';
const LV = 7;                                    // block levels 1..7 = 2,4,8,16,32,64,128 px (level 0 = single pixels)
const HEAD = `#version 300 es
precision highp float; precision highp sampler2D; precision highp int;
uniform vec2 R; out vec4 o;
float hash(vec3 p){p=fract(p*vec3(.1031,.1030,.0973));p+=dot(p,p.yxz+33.33);return fract((p.x+p.y)*p.z);}
`;
const VS = `#version 300 es
void main(){vec2 p=vec2((gl_VertexID<<1)&2,gl_VertexID&2);gl_Position=vec4(p*2.-1.,0,1);}`;

// settings live in slots: 0 is the console, 1..8 belong to selections with a look of their own (the mask's blue says which)
const SLOTS = 9, ROWS = 6;
// which block size this pixel uses: the mask can carry its own size, "mix" breaks some blocks into smaller ones
const LEVEL = `
uniform sampler2D uMask; uniform float uTick; uniform vec4 uQ[${SLOTS * ROWS}];
float uSize,uMix,uSoft,uGain,uTurn,uGate,uGlide,uZoom,uSpin,uSwirl,uSwirlSize,uScat,uPushOn,uReach,uDetail,uCrush,uHeal,uLoss,uFresh,uChroma,uEdge; vec2 uPush;
void load(vec2 p){ int s=int(texelFetch(uMask,ivec2(clamp(p,vec2(0),R-1.)),0).b*255.+.5)*${ROWS}; vec4 q=uQ[s]; uSize=q.x;uMix=q.y;uSoft=q.z;uGain=q.w; q=uQ[s+1]; uTurn=q.x;uGate=q.y;uGlide=q.z;uZoom=q.w;
  q=uQ[s+2]; uSpin=q.x;uSwirl=q.y;uSwirlSize=q.z;uScat=q.w; q=uQ[s+3]; uPush=q.xy;uPushOn=q.z;uReach=q.w; q=uQ[s+4]; uDetail=q.x;uCrush=q.y;uHeal=q.z;uLoss=q.w; q=uQ[s+5]; uFresh=q.x;uChroma=q.y;uEdge=q.z; }
float levelAt(vec2 p){
  float g=texelFetch(uMask,ivec2(clamp(p,vec2(0),R-1.)),0).g*255.;
  float L=g>.5?floor(g/16.+.5)-1.:uSize;
  for(int i=0;i<3;i++){ if(L<2.)break; vec2 b=floor(p/exp2(L)); if(hash(vec3(b,L*7.+3.))<uMix) L-=1.; else break; }
  return L;
}
vec2 blockAt(vec2 p,float L){float s=exp2(L);return (floor(p/s)+.5)*s;}
`;

// after a cut the new clip takes over patch by patch: th is when a patch's turn comes, 0..1
const TAKE = `
float tn(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(hash(vec3(i,5.)),hash(vec3(i+vec2(1,0),5.)),f.x),mix(hash(vec3(i+vec2(0,1),5.)),hash(vec3(i+1.,5.)),f.x),f.y);}
float turnOf(vec2 p,float bs){vec2 b=floor(p/bs);return .02+.96*smoothstep(.12,.88,tn((b+.5)*bs/R.y*6.)*.72+hash(vec3(b,8.))*.28);}
`;

const SH = {
fit: `uniform sampler2D uT; uniform vec4 uCrop; uniform vec4 uBg; uniform float uFlipX; uniform vec2 V;
void main(){vec2 u=gl_FragCoord.xy/(V.x>0.?V:R); if(uFlipX>.5)u.x=1.-u.x; vec2 q=uCrop.xy+u*uCrop.zw;
 if(any(lessThan(q,vec2(0)))||any(greaterThan(q,vec2(1)))){o=uBg;return;} vec4 c=texture(uT,q); o=vec4(mix(uBg.rgb,c.rgb,c.a),1);}`,
copy: `uniform sampler2D uT; void main(){o=texelFetch(uT,ivec2(gl_FragCoord.xy),0);}`,

// block matching. uCell: block size, uLod: how blurred a copy to compare on, uTop: first (widest) search
estimate: `uniform sampler2D uC,uP,uPar; uniform vec2 S; uniform float uCell,uLod,uTop,uUp,uBias,uReach,uFine;
vec3 cs[16]; vec2 os[16];
float sad(vec2 c,vec2 v){float s=0.;for(int i=0;i<16;i++){vec3 d=abs(cs[i]-textureLod(uP,(c+os[i]-v)/S,uLod).rgb);s+=d.r*.35+d.g*.45+d.b*.35;}return s/16.;}
void main(){
  vec2 c=gl_FragCoord.xy*uCell; float sp=max(uCell,8.)/4.;
  for(int i=0;i<16;i++){os[i]=(vec2(i&3,i>>2)-1.5)*sp;cs[i]=textureLod(uC,(c+os[i])/S,uLod).rgb;}
  vec2 b=vec2(0); float z=sad(c,b), bc=z-uBias;
  if(uTop>.5){ for(int y=-4;y<=4;y++)for(int x=-4;x<=4;x++){vec2 v=vec2(x,y)*uReach;float k=sad(c,v)+length(v)*.00012;if(k<bc){bc=k;b=v;}} }
  else { ivec2 ps=textureSize(uPar,0); vec2 pp=uUp>.5?gl_FragCoord.xy*2.:gl_FragCoord.xy*.5;
    for(int i=0;i<5;i++){ vec2 q=uUp>.5?vec2(i&1,i>>1)*1.-.5:vec2(i==1?1:i==2?-1:0,i==3?1:i==4?-1:0);
      vec2 v=texelFetch(uPar,clamp(ivec2(pp+q),ivec2(0),ps-1),0).xy; float k=sad(c,v)+(i==0?0.:.0015); if(k<bc){bc=k;b=v;} } }
  if(uUp<.5){ float st=uTop>.5?uReach*.5:uCell/4.; vec2 b0=b; bool moved=true;
    for(int r=0;r<4;r++){ if(float(r)>=uFine)break; vec2 bb=b;
      for(int i=0;i<8;i++){ int j=i<4?i:i+1; vec2 v=bb+vec2(j%3-1,j/3-1)*st; float k=sad(c,v)+.0008; if(k<bc){bc=k;b=v;} } st*=.5; } }
  o=vec4(b,bc,z);
}`,

// two inputs moving one picture: xy = both movements added up, zw = the first one alone (its new detail still belongs there)
sum: `uniform sampler2D uT,uP; void main(){ivec2 p=ivec2(gl_FragCoord.xy);vec2 a=texelFetch(uT,p,0).xy;o=vec4(a+texelFetch(uP,p,0).xy,a);}`,

field: LEVEL + `uniform sampler2D F1,F2,F3,F4,F5,F6,F7,uOld;
uniform sampler2D uWide; uniform float uTime,uOwn,uBoth,uHandR,uHandF,uScatPx,uK; uniform vec4 uHand;
vec4 near(float L,vec2 p){ivec2 i=ivec2(p/exp2(max(L,1.)));
 if(L<1.5)return texelFetch(F1,i,0);if(L<2.5)return texelFetch(F2,i,0);if(L<3.5)return texelFetch(F3,i,0);if(L<4.5)return texelFetch(F4,i,0);if(L<5.5)return texelFetch(F5,i,0);if(L<6.5)return texelFetch(F6,i,0);return texelFetch(F7,i,0);}
vec4 lin(float L,vec2 p){float s=exp2(max(L,1.));
#define T(F) texture(F,p/s/vec2(textureSize(F,0)))
 if(L<1.5)return T(F1);if(L<2.5)return T(F2);if(L<3.5)return T(F3);if(L<4.5)return T(F4);if(L<5.5)return T(F5);if(L<6.5)return T(F6);return T(F7);}
float n2(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);float t=floor(uTime),u=fract(uTime);u=u*u*(3.-2.*u);
 #define H(a,b,c) hash(vec3(i+vec2(a,b),t+c))
 float a=mix(mix(H(0,0,0.),H(1,0,0.),f.x),mix(H(0,1,0.),H(1,1,0.),f.x),f.y),b=mix(mix(H(0,0,1.),H(1,0,1.),f.x),mix(H(0,1,1.),H(1,1,1.),f.x),f.y);return mix(a,b,u);}
void main(){
  vec2 p=floor(gl_FragCoord.xy)*2.+1.; p=min(p,R-1.);
  load(p); float L=levelAt(p); vec2 c=mix(blockAt(p,L),p,uSoft);
  vec4 f=near(L,p); if(L<.5)f=lin(1.,p); else if(uSoft>0.)f=mix(f,lin(L,p),uSoft);
  vec2 raw=f.xy; float sp=length(raw);
  vec2 mv=sp<uGate?vec2(0):raw;
  if(uReach>0.){ // movement reaches the still parts around it, every block a bit differently
    vec2 id=floor(p/exp2(max(L,1.))),w=texture(uWide,p/R).xy; float h=hash(vec3(id,floor(uTick/24.+hash(vec3(id,5.))*6.)));
    mv+=w*uReach*(1.-smoothstep(.3,2.5,sp))*mix(max(0.,h-.5)*3.2,.6,uSoft); }
  vec2 v=mv*uGain; float ct=cos(uTurn),st=sin(uTurn); v=mat2(ct,st,-st,ct)*v*uOwn;
  vec2 q=(c-R*.5)/R.y;
  vec2 e=uPush;
  if(uScat>0.){ // every block gets its own share of the push and a direction of its own, held for a second or so
    vec2 id=floor(p/exp2(max(L,1.))); float t0=floor(uTick*uK/28.+hash(vec3(id,3.))*7.),h1=hash(vec3(id,t0)),h2=hash(vec3(id+31.,t0)); e*=mix(1.,h1*2.2,min(1.,uScat*1.5));
    float a=floor(h2*8.)*.7854; if(hash(vec3(id+57.,t0))<uScat*.8)e+=vec2(cos(a),sin(a))*uScat*uScatPx*(.3+h1); }
  e+=q*uZoom+vec2(-q.y,q.x)*uSpin;
  if(uSwirl>0.){vec2 w=c/R.y*uSwirlSize;float h=.02;e+=vec2(n2(w+vec2(0,h))-n2(w-vec2(0,h)),n2(w-vec2(h,0))-n2(w+vec2(h,0)))/(2.*h)*uSwirl*.8;}
  if(uPushOn>1.5)e*=smoothstep(.4,3.,sp);
  v+=e;
  if(uHandF>0.){vec2 a=uHand.xy,d=uHand.zw;float l=max(dot(d,d),1e-3),t=clamp(dot(c-a,d)/l,0.,1.);float w=1.-smoothstep(uHandR*.55,uHandR,length(c-a-d*t));v+=d*w*uHandF;}
  vec2 old=texelFetch(uOld,ivec2(gl_FragCoord.xy),0).xy*uGlide;
  if(dot(old,old)>dot(v,v))v=old;
  o=vec4(clamp(v,-400.,400.),uBoth>.5?f.zw:raw);
}`,

mosh: LEVEL + TAKE + `uniform sampler2D uS,uC,uM,uMP,uField,uFb; uniform float uKeep,uFbL,uTakeA,uTakeB;
uniform float uSpill,uFreeze,uAmt,uJit,uFirst,uSnap;
vec2 wrap(vec2 p){ if(uEdge>1.5){vec2 m=mod(p,2.*R);return min(m,2.*R-m-1e-3);} if(uEdge>.5)return mod(p,R); return clamp(p,vec2(0),R-.01); }
vec4 cat(vec2 p){ // Catmull-Rom, so soft smears stay crisp for hundreds of ticks
  vec2 t=floor(p-.5)+.5,f=p-t,w0=f*(-.5+f*(1.-.5*f)),w1=1.+f*f*(-2.5+1.5*f),w2=f*(.5+f*(2.-1.5*f)),w3=f*f*(-.5+.5*f),w12=w1+w2;
  vec2 a=(t-1.)/R,b=(t+w2/w12)/R,c=(t+2.)/R;
  vec4 s=texture(uS,vec2(b.x,a.y))*w12.x*w0.y+texture(uS,vec2(a.x,b.y))*w0.x*w12.y+texture(uS,b)*w12.x*w12.y+texture(uS,vec2(c.x,b.y))*w3.x*w12.y+texture(uS,vec2(b.x,c.y))*w12.x*w3.y;
  return s/(w12.x*w0.y+w0.x*w12.y+w12.x*w12.y+w3.x*w12.y+w12.x*w3.y); }
vec4 old(vec2 p,vec2 v){ if(uSoft>.5)return max(cat(wrap(p-v)),0.); return texelFetch(uS,ivec2(wrap(p-floor(v+uJit))),0); }
const mat3 Y=mat3(.299,-.169,.5,.587,-.331,-.419,.114,.5,-.081);
const mat3 I=mat3(1,1,1,0,-.344,1.772,1.402,-.714,0);
void main(){
  vec2 p=gl_FragCoord.xy; load(p); float L=levelAt(p); vec2 bc=blockAt(p,L), bid=floor(p/exp2(max(L,1.)));
  vec4 cur=texelFetch(uC,ivec2(p),0);
  if(uFirst>.5){o=vec4(cur.rgb,0);return;}
  vec2 mp=uSnap>.5?clamp(bc,vec2(0),R-1.):p;
  float m=texelFetch(uMask,ivec2(mp),0).r; if(uSnap>.5)m=step(.5,m); m*=uAmt;
  vec4 f=uSoft>.5?texture(uField,p*.5/vec2(textureSize(uField,0))):texelFetch(uField,ivec2(p*.5),0);
  vec4 s=old(p,f.xy);
  if(uChroma!=0.){ vec3 k=Y*old(p,f.xy*(1.+uChroma*2.)+vec2(uChroma*3.,0)*step(.5,length(f.xy))).rgb; s.rgb=I*vec3((Y*s.rgb).x,k.yz); }
  // what the clip changed that motion alone doesn't explain: a real P-frame sends this on top
  float dl=uCrush*min(5.,max(L-1.,1.)); vec2 u=p/R,pv=uSoft>.5?f.zw:floor(f.zw+uJit),up=(p-pv)/R;
  if(uCrush>0.&&L>1.){float ss=exp2(floor(dl+.5));vec2 g=(floor(p/ss)+.5)*ss;u=mix(u,g/R,step(1.5,ss));up=u-pv/R;}
  vec3 r=textureLod(uM,u,dl).rgb-textureLod(uMP,up,dl).rgb;
  float q=uCrush*.16; if(q>0.)r=sign(r)*floor(abs(r)/q+.45)*q;
  if(hash(vec3(bid,uTick*.37+L))<uLoss)r=vec3(0);
  vec3 n=s.rgb+r*uDetail*(1.-uFreeze);
  n=mix(n,cur.rgb,uHeal);
  if(hash(vec3(bid+9.,uTick*.61+L))<uFresh)n=cur.rgb;
  if(uKeep>0.){ // two inputs: the first one keeps playing, so its blocks are sent again, often where the second is still and rarely where it pushes
    float bs=exp2(max(L,3.)); vec2 kb=floor(p/bs); float w=length(texelFetch(uFb,ivec2(clamp((kb+.5)*bs,vec2(0),R-1.)/exp2(uFbL)),0).xy);
    if(hash(vec3(kb+23.,uTick*.47+L))<uKeep*mix(1.,.18,smoothstep(.3,1.5,w)))n=cur.rgb; }
  if(uTakeB>uTakeA){ float th=turnOf(p,exp2(max(L,4.))); if(th>uTakeA&&th<=uTakeB)n=cur.rgb; }
  float a=max(m,s.a*uSpill); if(a<.004)a=0.;
  o=vec4(clamp(mix(cur.rgb,n,a),-.05,1.05),a);
}`,

// the movement around every spot, weighted towards what moves most; it lingers for a moment
wide: `uniform sampler2D uT,uOld; uniform float uKeep; void main(){ivec2 s=textureSize(uT,0),p=ivec2(gl_FragCoord.xy);vec2 a=vec2(0);float w=0.;
 for(int y=-7;y<=7;y++)for(int x=-7;x<=7;x++){ivec2 q=p+ivec2(x,y);if(any(lessThan(q,ivec2(0)))||any(greaterThanEqual(q,s)))continue;vec2 v=texelFetch(uT,q,0).xy;float l=min(length(v),40.),g=exp(-float(x*x+y*y)/16.)*l;a+=v*g;w+=g;}
 vec2 n=w>1e-4?a/w*(1.-exp(-w*.05)):vec2(0),o1=texelFetch(uOld,p,0).xy*uKeep; if(dot(o1,o1)>dot(n,n))n=o1; o=vec4(n,0,1);}`,
// how fast things move, small enough to read back
speed: `uniform sampler2D uT; uniform float uPx; void main(){vec2 s=vec2(textureSize(uT,0));float a=0.;for(int y=0;y<4;y++)for(int x=0;x<4;x++)a+=min(length(texelFetch(uT,ivec2((gl_FragCoord.xy-.5+(vec2(x,y)+.5)/4.)/vec2(16,9)*s),0).xy)/uPx,16.);o=vec4(a/256.);}`,
// what the real codec is shown so that it makes the movement asked for: the live picture, moved by everything the clip itself doesn't do
drive: `uniform sampler2D uC,uField; uniform float uSub; void main(){vec2 p=gl_FragCoord.xy;vec4 f=texelFetch(uField,ivec2(p*.5),0);vec2 m=mod(p-f.xy+f.zw*uSub,2.*R);o=vec4(texture(uC,min(m,2.*R-m)/R).rgb,1);}`,
comp: TAKE + `uniform sampler2D uC,uD,uMask; uniform float uAmt,uTakeB,uBs; void main(){ivec2 p=ivec2(gl_FragCoord.xy);float m=texelFetch(uMask,p,0).r*uAmt;if(uTakeB>0.&&turnOf(gl_FragCoord.xy,uBs)<=uTakeB)m=0.;o=vec4(mix(texelFetch(uC,p,0).rgb,texture(uD,gl_FragCoord.xy/R).rgb,m),m);}`,

// ── masks: one pass makes a part's raw shape, then blur (feather / grow), then it is added, cut or kept ──
maskKey: `uniform sampler2D uC,F2,uT; uniform float uKind,uTol,uFeather,uLo,uHi,uN,uSat; uniform vec3 uPick[6];
vec3 lab(vec3 c){c=pow(max(c,0.),vec3(2.2));vec3 l=mat3(.4122,.2119,.0883,.5363,.6807,.2817,.0514,.1074,.6300)*c;l=pow(max(l,0.),vec3(1./3.));
 return mat3(.2105,1.9780,.0259,.7936,-2.4286,.7828,-.0041,.4506,-.8087)*l;}
void main(){ vec2 p=gl_FragCoord.xy*2.,u=p/R; float m=0.; vec3 c=textureLod(uC,u,1.).rgb;
  if(uKind<.5){ vec3 a=lab(c); float d=9.; for(int i=0;i<6;i++){if(float(i)>=uN)break;vec3 b=lab(uPick[i]);vec3 e=a-b;e.x*=uSat;d=min(d,length(e));} m=1.-smoothstep(uTol,uTol+uFeather+.004,d); if(uN<.5)m=0.; }
  else if(uKind<1.5){ float y=dot(c,vec3(.299,.587,.114)); float s=uFeather+.004; m=smoothstep(uLo-s,uLo,y)*(1.-smoothstep(uHi,uHi+s,y)); if(uLo<=0.)m=1.-smoothstep(uHi,uHi+s,y); if(uHi>=1.)m=uLo<=0.?1.:smoothstep(uLo-s,uLo,y); }
  else if(uKind<2.5){ float k=length(texture(F2,u).xy); m=smoothstep(uLo,uLo*1.6+.35,k); }
  else m=texture(uT,u).r;
  o=vec4(m);}`,
carry: `uniform sampler2D uT,F3,F4; void main(){vec2 p=gl_FragCoord.xy*2.;vec2 v=mix(texture(F4,p/16./vec2(textureSize(F4,0))).xy,texture(F3,p/8./vec2(textureSize(F3,0))).xy,.5);o=vec4(texture(uT,(p-v)/R).r);}`,
hold: `uniform sampler2D uT,uOld; uniform float uKeep; void main(){ivec2 p=ivec2(gl_FragCoord.xy);o=vec4(max(texelFetch(uT,p,0).r,texelFetch(uOld,p,0).r*uKeep));}`,
blur: `uniform sampler2D uT; uniform vec2 uDir; uniform float uRad; void main(){vec2 s=vec2(textureSize(uT,0));float a=0.,w=0.;for(int i=-8;i<=8;i++){float t=float(i)/8.,g=exp(-t*t*2.5);a+=texture(uT,(gl_FragCoord.xy+uDir*t*uRad)/s).r*g;w+=g;}o=vec4(a/w);}`,
maskAdd: `uniform sampler2D uT,uAcc; uniform float uOp,uGrow,uHard,uInv,uLevel,uSlot;
void main(){vec2 u=gl_FragCoord.xy/R;vec4 a=texelFetch(uAcc,ivec2(gl_FragCoord.xy),0);float m=texture(uT,u).r;
 float w=mix(.5,.04,uHard),t=.5-uGrow*.47; m=smoothstep(t-w,t+w,m); if(uInv>.5)m=1.-m;
 float r=uOp<.5?max(a.r,m):uOp<1.5?a.r*(1.-m):a.r*m; float g=a.g,b=a.b; if(uOp<.5&&m>=.5){ if(uLevel>=0.)g=(uLevel+1.)*16./255.; else if(uSlot>0.)g=0.; if(uSlot>=0.)b=uSlot/255.; } o=vec4(r,g,b,1);}`,
fill: `uniform vec4 uV; void main(){o=uV;}`,
thin: `uniform sampler2D uT; uniform vec2 V; void main(){o=vec4(texture(uT,gl_FragCoord.xy/V).r);}`,
inv: `uniform sampler2D uT; void main(){vec4 a=texelFetch(uT,ivec2(gl_FragCoord.xy),0);o=vec4(1.-a.r,a.g,a.b,1);}`,

diff: `uniform sampler2D uC,uP; void main(){vec2 u=gl_FragCoord.xy/R;o=vec4(abs(textureLod(uC,u,6.).rgb-textureLod(uP,u,6.).rgb),1);}`,

show: `uniform sampler2D uT,uC,uMask,uField; uniform float uView,uSplit,uT0; uniform vec2 V;
vec3 hue(float h){return clamp(abs(mod(h*6.+vec3(0,4,2),6.)-3.)-1.,0.,1.);}
void main(){ vec2 u=gl_FragCoord.xy/V; u.y=1.-u.y; vec3 c=texture(uT,u).rgb; vec3 s=texture(uC,u).rgb; vec2 p=u*R;
  if(uView>.5&&uView<1.5){ float m=texture(uMask,u).r; float ch=mod(floor(gl_FragCoord.x/6.)+floor(gl_FragCoord.y/6.),2.);
    float g=dot(s,vec3(.3,.6,.1)); vec3 off=vec3(g*.32+.02); c=mix(off,mix(s,vec3(.224,1.,.533),.34),m);
    vec2 e=1.5/R; float ed=abs(texture(uMask,u+vec2(e.x,0)).r-texture(uMask,u-vec2(e.x,0)).r)+abs(texture(uMask,u+vec2(0,e.y)).r-texture(uMask,u-vec2(0,e.y)).r); c=mix(c,vec3(.224,1.,.533),clamp(ed*1.4,0.,1.)); }
  else if(uView>1.5){ vec2 v=texelFetch(uField,ivec2(p*.5),0).xy; float l=length(v)*720./R.y; c=mix(vec3(dot(s,vec3(.3,.6,.1))*.25),hue(atan(v.y,v.x)/6.2832+.5),clamp(l/10.,0.,.95)); }
  if(uSplit>=0.){ if(u.x<uSplit)c=s; if(abs(u.x-uSplit)*V.x<max(1.,V.y/720.))c=vec3(.224,1.,.533); }
  o=vec4(c,1);}`
};

class Engine {
  constructor(canvas) {
    this.canvas = canvas;
    const gl = this.gl = canvas.getContext('webgl2', { alpha: false, antialias: false, preserveDrawingBuffer: true, powerPreference: 'high-performance' });
    if (!gl) throw new Error('nogl');
    if (!gl.getExtension('EXT_color_buffer_float') && !gl.getExtension('EXT_color_buffer_half_float')) throw new Error('nofloat');
    gl.getExtension('OES_texture_float_linear');
    this.vao = gl.createVertexArray(); gl.bindVertexArray(this.vao);
    this.prog = {}; this.tick = 0; this.W = this.H = 0; this.time = 0; this.diffAvg = { A: .02, B: .02 }; this.needFirst = true; this.holdTex = new Map();
    gl.disable(gl.BLEND); gl.disable(gl.DEPTH_TEST); gl.pixelStorei(gl.UNPACK_ALIGNMENT, 1);
  }
  program(n) {
    if (this.prog[n]) return this.prog[n];
    const gl = this.gl, sh = (t, s) => { const x = gl.createShader(t); gl.shaderSource(x, s); gl.compileShader(x); if (!gl.getShaderParameter(x, gl.COMPILE_STATUS)) throw new Error(n + ': ' + gl.getShaderInfoLog(x)); return x; };
    const p = gl.createProgram(); gl.attachShader(p, sh(gl.VERTEX_SHADER, VS)); gl.attachShader(p, sh(gl.FRAGMENT_SHADER, HEAD + SH[n])); gl.linkProgram(p);
    if (!gl.getProgramParameter(p, gl.LINK_STATUS)) throw new Error(n + ': ' + gl.getProgramInfoLog(p));
    const u = {}; for (let i = 0, k = gl.getProgramParameter(p, gl.ACTIVE_UNIFORMS); i < k; i++) { const a = gl.getActiveUniform(p, i), nm = a.name.replace('[0]', ''); u[nm] = { l: gl.getUniformLocation(p, a.name), t: a.type, n: a.size }; }
    return this.prog[n] = { p, u };
  }
  tex(w, h, half, mips, near) {
    const gl = this.gl, t = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, t);
    gl.texStorage2D(gl.TEXTURE_2D, mips ? Math.floor(Math.log2(Math.max(w, h))) + 1 : 1, half ? gl.RGBA16F : gl.RGBA8, w, h);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, mips ? gl.LINEAR_MIPMAP_NEAREST : near ? gl.NEAREST : gl.LINEAR); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, near ? gl.NEAREST : gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    const f = gl.createFramebuffer(); gl.bindFramebuffer(gl.FRAMEBUFFER, f); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, t, 0);
    gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT);
    return { t, f, w, h };
  }
  drop(x) { if (x) { this.gl.deleteTexture(x.t); this.gl.deleteFramebuffer(x.f); } }
  pass(name, out, un) {
    const gl = this.gl, { p, u } = this.program(name); gl.useProgram(p);
    gl.bindFramebuffer(gl.FRAMEBUFFER, out ? out.f : null); gl.viewport(0, 0, out ? out.w : this.canvas.width, out ? out.h : this.canvas.height);
    let unit = 0; const set = (k, v) => { const a = u[k]; if (!a || v == null) return;
      if (a.t === gl.SAMPLER_2D) { gl.activeTexture(gl.TEXTURE0 + unit); gl.bindTexture(gl.TEXTURE_2D, v.t || v); gl.uniform1i(a.l, unit++); }
      else if (a.t === gl.FLOAT) gl.uniform1f(a.l, v); else if (a.t === gl.FLOAT_VEC2) gl.uniform2fv(a.l, v); else if (a.t === gl.FLOAT_VEC3) gl.uniform3fv(a.l, v); else gl.uniform4fv(a.l, v); };
    set('R', [this.W, this.H]); for (const k in un) set(k, un[k]);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
  }
  resize(W, H) {
    if (W === this.W && H === this.H) return;
    for (const k of ['A', 'B']) if (this[k]) { this.drop(this[k].cur); this.drop(this[k].prev); }
    for (const x of [...(this.F || []), ...(this.F2 || []), ...(this.Fs || []), ...(this.S || []), ...(this.Fl || []), ...(this.acc || []), ...(this.h || []), this.small, this.tiny, this.out, this.dr, ...(this.Wd || []), ...[...this.holdTex.values()].flat()]) this.drop(x);
    this.holdTex.clear(); this.W = W; this.H = H;
    const T = (w, h, ...a) => this.tex(Math.max(1, Math.ceil(w)), Math.max(1, Math.ceil(h)), ...a);
    this.A = { cur: T(W, H, 0, 1), prev: T(W, H, 0, 1), n: 0 }; this.B = { cur: T(W, H, 0, 1), prev: T(W, H, 0, 1), n: 0 };
    this.F = [null]; for (let l = 1; l <= LV; l++) this.F.push(T(W / 2 ** l, H / 2 ** l, 1));
    this.Wd = null; this.dr = null; this.calm = null;
    this.F2 = this.Fs = null; // made when two inputs move the picture together
    this.S = [T(W, H, 1), T(W, H, 1)]; this.Fl = [T(W / 2, H / 2, 1), T(W / 2, H / 2, 1)];
    this.acc = [T(W, H, 0, 0), T(W, H, 0, 0)]; this.h = [T(W / 2, H / 2, 0), T(W / 2, H / 2, 0), T(W / 2, H / 2, 0)];
    this.small = T(16, 9, 0); this.tiny = T(48, 27, 0); this.out = T(W, H, 0); this.mask = this.acc[0]; this.needFirst = true; this.pass('fill', this.mask, { uV: [1, 0, 0, 1] });
  }
  // the part of a source that fills the picture: [x, y, w, h], 0..1. zoom 1 just covers it; px, py -1..1 slide it from edge to edge
  static crop(sw, sh, W, H, { zoom = 1, px = 0, py = 0 } = {}) { const a = sw / sh, b = W / H, w = Math.min(1, b / a) / zoom, h = Math.min(1, a / b) / zoom; return [(1 - w) * (px + 1) / 2, (1 - h) * (py + 1) / 2, w, h]; }
  // upload a picture / video / canvas into channel 'A' (on air) or 'B' (the next input). o: mirror, zoom, px, py
  frame(ch, src, sw, sh, o = {}) {
    const gl = this.gl, c = this[ch]; if (!c) return;
    if (!this.up) { this.up = {}; }
    let t = this.up[ch]; if (!t) { t = this.up[ch] = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, t); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE); }
    gl.bindTexture(gl.TEXTURE_2D, t); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, src);
    const big = sw > this.W * 1.5; if (big) gl.generateMipmap(gl.TEXTURE_2D); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, big ? gl.LINEAR_MIPMAP_LINEAR : gl.LINEAR);
    [c.cur, c.prev] = [c.prev, c.cur];
    this.pass('fit', c.cur, { uT: t, uCrop: Engine.crop(sw, sh, this.W, this.H, o), uBg: [0, 0, 0, 1], uFlipX: o.mirror ? 1 : 0, V: [0, 0] });
    gl.bindTexture(gl.TEXTURE_2D, c.cur.t); gl.generateMipmap(gl.TEXTURE_2D);
    if (!c.n++) { this.pass('copy', c.prev, { uT: c.cur }); gl.bindTexture(gl.TEXTURE_2D, c.prev.t); gl.generateMipmap(gl.TEXTURE_2D); }
  }
  // how different two frames in a row are: a jump much bigger than usual is a cut
  cutCheck(ch) {
    const gl = this.gl, c = this[ch]; this.pass('diff', this.small, { uC: c.cur, uP: c.prev });
    const n = 16 * 9 * 4, d = this.px || (this.px = new Uint8Array(n)); gl.readPixels(0, 0, 16, 9, gl.RGBA, gl.UNSIGNED_BYTE, d);
    let s = 0; for (let i = 0; i < n; i += 4) s += d[i] + d[i + 1] + d[i + 2]; s /= 16 * 9 * 3 * 255;
    const cut = s > .028 && s > this.diffAvg[ch] * 4; if (!cut) this.diffAvg[ch] += (s - this.diffAvg[ch]) * .12; this.lastDiff = s; return cut;
  }
  still(ch) { const c = this[ch]; this.pass('copy', c.prev, { uT: c.cur }); this.gl.bindTexture(this.gl.TEXTURE_2D, c.prev.t); this.gl.generateMipmap(this.gl.TEXTURE_2D); }
  // min: the smallest block size anything needs (as a level). The small levels are by far the slowest, so they are only worked out when used
  estimate(ch, min = 1, F = this.F) {
    if (min > 7) return;
    const c = this[ch], S = [this.W, this.H];
    for (let l = 6; l >= Math.min(6, min); l--) this.pass('estimate', F[l], { uC: c.cur, uP: c.prev, uPar: l < 6 ? F[l + 1] : F[1], S, uCell: 2 ** l, uLod: Math.max(l - 2, 0), uTop: l === 6 ? 1 : 0, uUp: 0, uBias: .006, uReach: 16, uFine: l >= 3 ? 4 : 2 });
    this.pass('estimate', F[7], { uC: c.cur, uP: c.prev, uPar: F[6], S, uCell: 128, uLod: 5, uTop: 0, uUp: 1, uBias: .006, uReach: 0 });
  }
  // the movement of A and of B, kept apart in F and F2, added up in Fs
  estimateBoth(min) {
    if (min > 7) return; if (!this.F2) { const G = () => this.F.map(x => x && this.tex(x.w, x.h, 1)); this.F2 = G(); this.Fs = G(); }
    this.estimate('A', min); this.estimate('B', min, this.F2); for (let l = Math.min(6, min); l <= LV; l++) this.pass('sum', this.Fs[l], { uT: this.F[l], uP: this.F2[l] });
  }
  // the movement as it spreads (for reach), and how calm the clip is: 1 hardly anything moves, 0 everything does
  spread(F, min, k = 1) {
    const l = Math.max(Math.min(6, min), Math.max(3, Math.min(7, Math.round(Math.log2(this.H / 22))))), f = F[l]; if (!this.Wd || this.Wd[0].w !== f.w) { (this.Wd || []).forEach(x => this.drop(x)); this.Wd = [this.tex(f.w, f.h, 1), this.tex(f.w, f.h, 1)]; }
    this.pass('wide', this.Wd[1], { uT: f, uOld: this.Wd[0], uKeep: .9 ** k }); this.Wd.reverse();
    if (this.tick % 3 === 0 && this.A.n > 2) { this.pass('speed', this.small, { uT: f, uPx: this.H / 720 * k }); const gl = this.gl, d = this.ps || (this.ps = new Uint8Array(16 * 9 * 4)); gl.readPixels(0, 0, 16, 9, gl.RGBA, gl.UNSIGNED_BYTE, d); let s = 0; for (let i = 0; i < d.length; i += 4) s += d[i]; s = s / 144 / 255 * 16; this.speed = s; const t = Math.min(1, Math.max(0, (s - .35) / 2)), c = 1 - t * t * (3 - 2 * t); this.calm = this.calm == null ? c : this.calm + (c - this.calm) * .12; }
  }
  // parts: [{id, kind:'colour'|'light'|'motion'|'paint'|'shape'|'object'|'person', op:0 add|1 cut|2 keep, inv, grow, soft, tol, lo, hi, picks, size, tex, ...}]
  buildMask(parts, invert, carry = true, rest = false) { // rest: what isn't selected is moshed too, with the console's settings
    const KIND = { colour: 0, light: 1, motion: 2 }, h = this.h; let a = this.acc[0], b = this.acc[1];
    const on = parts.filter(p => p.on !== false); const base = on.length && on[0].op === 0 && !rest ? 0 : 1;
    this.pass('fill', a, { uV: [on.length ? base : 1, 0, 0, 1] });
    for (const p of on) {
      const k = KIND[p.kind] ?? 3; let src = p.kind === 'colour' || k < 3 ? null : p.tex; if (k === 3 && !src) { if (p.op === 2) this.pass('fill', a, { uV: [0, 0, 0, 1] }); continue; }
      if (p.follow && k === 3 && src) { // painted parts can ride on the clip's own motion
        let t = this.holdTex.get('f' + p.id); if (!t) { t = [this.tex(h[0].w, h[0].h, 0), this.tex(h[0].w, h[0].h, 0)]; this.holdTex.set('f' + p.id, t); p.fresh = true; }
        if (p.fresh) { this.pass('thin', t[0], { uT: src, V: [t[0].w, t[0].h] }); p.fresh = false; } else if (carry) { this.pass('carry', t[1], { uT: t[0], F3: this.F[3], F4: this.F[4] }); t.reverse(); }
        src = t[0];
      }
      const picks = new Float32Array(18); (p.picks || []).slice(0, 6).forEach((c, i) => picks.set(c, i * 3));
      this.pass('maskKey', h[0], { uC: this.A.cur, F2: this.F[3], uT: src, uKind: k, uTol: p.tol ?? .1, uFeather: p.fade ?? .05, uLo: p.lo ?? 0, uHi: p.hi ?? 1, uN: (p.picks || []).length, uSat: 1 - (p.shade ?? .5), uPick: picks });
      let cur = h[0];
      if (p.linger > 0) { let t = this.holdTex.get(p.id); if (!t) { t = this.tex(h[0].w, h[0].h, 0); this.holdTex.set(p.id, t); } this.pass('hold', h[1], { uT: h[0], uOld: t, uKeep: p.linger }); this.pass('copy', t, { uT: h[1] }); this.pass('copy', h[0], { uT: h[1] }); }
      const rad = Math.max(p.soft || 0, Math.abs(p.grow || 0) * .75) * this.H * .06 + (k < 2 ? 1 + (p.tidy || 0) * 9 : k < 3 ? 1.5 : .6);
      this.pass('blur', h[1], { uT: cur, uDir: [1, 0], uRad: rad }); this.pass('blur', h[2], { uT: h[1], uDir: [0, 1], uRad: rad });
      this.pass('maskAdd', b, { uT: h[2], uAcc: a, uOp: p.op, uGrow: p.grow || 0, uHard: 1 - Math.min(1, (p.soft || 0) * 2.2 + .08), uInv: p.inv ? 1 : 0, uLevel: p.size ?? -1, uSlot: p.slot || 0 }); [a, b] = [b, a];
    }
    if (invert) { this.pass('inv', b, { uT: a }); [a, b] = [b, a]; }
    this.mask = a; this.acc = [a, b];
  }
  // settings → what the shaders read. k: this tick's length in 1/30 s, so 24, 30 and 60 fps come out alike
  slots(list, st) {
    const q = new Float32Array(SLOTS * ROWS * 4), k = st.k || 1, px = this.H / 720 * k, per = p => 1 - (1 - Math.min(1, p)) ** k;
    list.slice(0, SLOTS).forEach((P, i) => { const a = P.pushDir * Math.PI / 180, on = P.pushMode === 'bloom' ? (st.bloom ? 1 : 0) : 1;
      q.set([P.size, P.mix, P.size < .5 ? 1 : P.soft, P.gain * (st.bloom ? P.bloomForce : 1),
        P.turn * Math.PI / 180, P.gate * px, st.bloom || this.needFirst ? 0 : P.glide ** k, P.zoom * on * px,
        P.spin * on * px, P.swirl * on * px, P.swirlSize, (P.scatter || 0) * on,
        Math.cos(a) * P.push * on * px, -Math.sin(a) * P.push * on * px, P.pushMode === 'moving' ? 2 : 1, P.reach || 0,
        st.skip ? 0 : P.detail, P.crush, per(P.heal), P.loss, per(P.fresh), P.chroma, P.edge, 0], i * ROWS * 4); });
    return q;
  }
  // the movement used this tick, from every control. A bloom repeats one P-frame: worked out on its first tick, then held
  move(uQ, st) {
    const both = st.motion === 'both', F = both ? this.Fs : this.F; this.tick++; this.time += (st.swirlSpeed ?? .5) / 15 * (st.k || 1); this.lv = { uMask: this.mask, uTick: this.tick % 4096, uQ };
    if (!(st.bloom && this.held)) {
      this.pass('field', this.Fl[1], { ...this.lv, F1: F[1], F2: F[2], F3: F[3], F4: F[4], F5: F[5], F6: F[6], F7: F[7], uOld: this.Fl[0], uWide: this.Wd?.[0] || this.Fl[0], uOwn: st.skip ? 0 : 1, uBoth: both ? 1 : 0, uTime: this.time, uScatPx: 7 * this.H / 720 * (st.k || 1), uK: st.k || 1,
        uHand: st.hand ? [st.hand.x, st.hand.y, st.hand.dx, st.hand.dy] : [0, 0, 0, 0], uHandR: st.hand?.r || 0, uHandF: st.hand ? 1 : 0 });
      this.Fl.reverse(); }
    this.held = !!st.bloom;
  }
  // one P-frame. list: the settings, one per slot; st: {bloom, clean, skip (a cut: keep the old picture), motion:'A'|'B'|'both', hand, k, spill, snap, take:[from,to]}
  step(list, st) {
    if (st.clean) this.needFirst = true; const M = this[st.motion === 'B' && this.B.n ? 'B' : 'A'], both = st.motion === 'both', fb = Math.max(3, Math.min(6, Math.round(list[0].size))), t = st.take || [0, 0];
    this.move(this.slots(list, st), st);
    this.pass('mosh', this.S[1], { ...this.lv, uS: this.S[0], uC: this.A.cur, uM: M.cur, uMP: M.prev, uField: this.Fl[0], uSpill: st.spill || 0, uFreeze: st.bloom ? 1 : 0, uAmt: 1, uJit: (this.tick * .61803399) % 1, uFirst: this.needFirst ? 1 : 0, uSnap: st.snap ? 1 : 0, uKeep: both && !st.bloom && !st.skip ? 1 - .89 ** (st.k || 1) : 0, uFbL: fb, uFb: both ? this.F2[fb] : null, uTakeA: t[0], uTakeB: t[1] });
    this.S.reverse(); this.needFirst = false; this.shown = this.S[0];
  }
  // the picture that makes a real codec produce this movement, drawn on the canvas for a moment so it can be copied: grab() runs before anything is shown
  drive(list, st, grab) { this.move(this.slots(list, st), st); if (!this.dr) this.dr = this.tex(this.W, this.H, 0); this.pass('drive', this.dr, { uC: this.A.cur, uField: this.Fl[0], uSub: st.motion === 'B' ? 0 : 1 });
    const was = this.shown; this.shown = this.dr; this.show(0); grab(this.canvas); this.shown = was; this.show(0); }
  // the real codec's decoded frame, shown through the mask
  codecFrame(src, take = 0) { const gl = this.gl; if (!this.up.D) { this.up.D = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, this.up.D); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR); }
    gl.bindTexture(gl.TEXTURE_2D, this.up.D); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, src.width < this.W * .8 ? gl.NEAREST : gl.LINEAR); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, src);
    this.pass('comp', this.out, { uC: this.A.cur, uD: this.up.D, uMask: this.mask, uAmt: 1, uTakeB: take, uBs: Math.max(16, 16 * this.W / src.width) }); this.shown = this.out; }
  coverage() { const gl = this.gl, t = this.tiny; this.pass('thin', t, { uT: this.mask, V: [t.w, t.h] }); const d = this.pt || (this.pt = new Uint8Array(t.w * t.h * 4)); gl.readPixels(0, 0, t.w, t.h, gl.RGBA, gl.UNSIGNED_BYTE, d); let s = 0; for (let i = 0; i < d.length; i += 4) s += d[i]; return s / (t.w * t.h * 255); }
  readFollow(id) { const t = this.holdTex.get('f' + id); if (!t) return null; const gl = this.gl, x = t[0], d = new Uint8ClampedArray(x.w * x.h * 4); gl.bindFramebuffer(gl.FRAMEBUFFER, x.f); gl.readPixels(0, 0, x.w, x.h, gl.RGBA, gl.UNSIGNED_BYTE, new Uint8Array(d.buffer)); for (let i = 3; i < d.length; i += 4) d[i] = 255; return new ImageData(d, x.w, x.h); }
  readLive(w, h) { const gl = this.gl, t = this.tex(w, h, 0); this.pass('fit', t, { uT: this.A.cur, uCrop: [0, 0, 1, 1], uBg: [0, 0, 0, 1], uFlipX: 0, V: [w, h] }); const d = new Uint8Array(w * h * 4); gl.bindFramebuffer(gl.FRAMEBUFFER, t.f); gl.readPixels(0, 0, w, h, gl.RGBA, gl.UNSIGNED_BYTE, d); this.drop(t); return d; }
  bypass() { this.shown = this.A.cur; }
  maskTexture(old, src) { const gl = this.gl, t = old || gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, t); if (!old) { gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR); }
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, src); return t; }
  freeTexture(t) { if (t) this.gl.deleteTexture(t); }
  colourAt(x, y) { // average of a small patch of the live picture: 0..1 each
    const gl = this.gl, n = 5, d = new Uint8Array(n * n * 4), px = Math.max(0, Math.min(this.W - n, Math.round(x * this.W) - 2)), py = Math.max(0, Math.min(this.H - n, Math.round(y * this.H) - 2));
    gl.bindFramebuffer(gl.FRAMEBUFFER, this.A.cur.f); gl.readPixels(px, py, n, n, gl.RGBA, gl.UNSIGNED_BYTE, d); const c = [0, 0, 0]; for (let i = 0; i < d.length; i += 4) for (let j = 0; j < 3; j++) c[j] += d[i + j]; return c.map(v => v / (n * n * 255)); }
  show(view = 0, split = -1) { this.pass('show', null, { uT: this.shown || this.A.cur, uC: this.A.cur, uMask: this.mask, uField: this.Fl[0], uView: view, uSplit: split, V: [this.canvas.width, this.canvas.height] }); }
}
window.MoshEngine = Engine;
})();
