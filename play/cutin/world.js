// road, river, apartments, street lights, noise barrier, signs, sky, post-processing
'use strict';
const CH=240;
(function(){
const FSQ=`#version 300 es
out vec2 q;void main(){vec2 p=vec2(gl_VertexID%2*4-1,gl_VertexID/2*4-1);q=p*.5+.5;gl_Position=vec4(p,.99999,1);}`;
const FS_SKY=COMMON+`in vec2 q;uniform mat4 uI;layout(location=0)out vec4 o;uniform float uFlip;
void main(){vec4 a=uI*vec4(q*2.-1.,1,1);vec3 d=normalize(a.xyz/a.w-vec3(uEye.x,uEye.y*uFlip,uEye.z));d.y*=uFlip;vec3 c=skyC(vec3(d.x,abs(d.y),d.z));
 // sun just under the horizon and first stars
 vec2 s=vec2(atan(d.x,-d.z)-.16,d.y-.015);c+=vec3(2.6,1.0,.32)*exp(-dot(s*vec2(5.,9.),s*vec2(5.,9.)));
 vec2 g=vec2(atan(d.x,-d.z)*60.,d.y*60.);vec2 i=floor(g);float h=h21(i);c+=smoothstep(.985,1.,h)*smoothstep(.09,.0,length(fract(g)-.5))*smoothstep(.30,.6,d.y)*.8;o=vec4(c,1);}`;
const VS_W=COMMON+`layout(location=0)in vec3 aP;layout(location=1)in vec3 aN;layout(location=2)in vec4 aC;layout(location=3)in vec4 aU;uniform mat4 uVP;uniform float uFlip,uOff;out vec3 vP,vN;out vec4 vC;out vec4 vU;
void main(){vec3 p=aP;p.z+=uOff;vP=p;vN=aN;vC=aC;vU=aU;gl_Position=uVP*vec4(p.x,p.y*uFlip,p.z,1);}`;
const FS_W=COMMON+`in vec3 vP,vN;in vec4 vC,vU;uniform sampler2D uSign;layout(location=0)out vec4 o;
void main(){vec3 n=normalize(vN),v=normalize(uEye-vP);if(dot(n,v)<0.)n=-n;float ty=vC.a;vec3 c;
 vec3 amb=mix(vec3(.05,.04,.055),vec3(.13,.15,.30),n.y*.5+.5)+vec3(.5,.20,.09)*pow(max(0.,-n.z*.8+.3),2.)+vec3(.06,.045,.06)*max(n.z,0.);
 if(ty<.5){c=vC.rgb*(amb+lampDiff(vP,n)*.8+headL(vP,n)*uNight+uFl*.4);vec3 r=reflect(-v,n);c+=env(vP,r,.4)*(.03+.5*pow(1.-max(dot(n,v),0.),5.));}
 else if(ty<1.5){ // apartment facade: 1 unit = bay 3.6m x floor 2.8m
  vec2 g=vec2(vU.x/3.6,vU.y/2.8),i=floor(g),f=fract(g);vec2 fw=fwidth(g);float far=smoothstep(.25,.9,max(fw.x,fw.y));
  float h=h21(i+vU.z*7.),h2=h21(i+vU.z*13.+5.);
  float w=smoothstep(.07-fw.x,.07+fw.x,f.x)*smoothstep(.93+fw.x,.93-fw.x,f.x)*smoothstep(.30-fw.y,.30+fw.y,f.y)*smoothstep(.90+fw.y,.90-fw.y,f.y);
  float mull=1.-(1.-smoothstep(.015,.015+fw.x*1.5,abs(f.x-.5)))*.7;w*=mull;float on=step(.52,h);
  vec3 wall=vC.rgb*(.92+.08*vn(vP.xy*2.));wall*=1.-.35*smoothstep(.12,.0,f.y);
  float curt=mix(.55,1.,step(h2,.6))*(.65+.35*smoothstep(.3,.9,f.y));vec3 lit=mix(vec3(1.,.62,.28),vec3(.85,.95,1.),step(.78,h2))*curt*(.8+h2*.9);
  if(h>.94)lit=vec3(.35,.55,1.)*(.6+.4*sin(uT*(3.+h2*7.))*sin(uT*5.));
  vec3 r=reflect(-v,n);vec3 gls=vec3(.02,.025,.035)+env(vP,r,.1)*.22;
  c=mix(wall*(amb+lampDiff(vP,n)*.25),mix(gls,lit*1.15,on),mix(w,.42,far)*(1.-far*.2));}
 else if(ty<2.5)c=vC.rgb*9.;
 else if(ty<3.5){vec4 t=texture(uSign,vU.xy);c=t.rgb*t.rgb*(vU.z+amb*1.2+headL(vP,n)*1.4*uNight+.10);}
 else if(ty<4.5){ // river
  vec2 q=vP.xz*vec2(.35,.10)+uT*.12;float wf=1./(1.+length(vP-uEye)*.022);n=normalize(vec3(((vn(q*3.)-.5)*.22+(vn(q*9.)-.5)*.14)*wf,1.,(vn(q*3.+9.)-.5)*.30*wf));vec3 r=reflect(-v,n);r.y=abs(r.y);c=sky(r)*mix(.10,.62,pow(1.-abs(v.y),4.))+vec3(.004,.008,.014);
  float az=vP.z*.09;float li=step(.55,h21(vec2(floor(az*3.),4.)));c+=vec3(1.,.6,.25)*li*smoothstep(-40.,-150.,vP.x)*smoothstep(.45,.0,abs(fract(az*3.)-.5+(n.x)*1.2))*.45;}
 else {float a=vU.x;c=mix(vC.rgb*(amb+lampDiff(vP,n)*.6),sky(-v)*.8,.55)+vec3(.02,.04,.04);} // translucent barrier
 o=vec4(fog(c,vP),1);}`;
const FS_ROAD=COMMON+`in vec3 vP,vN;in vec4 vC,vU;uniform sampler2D uRef;uniform vec2 uRes;uniform vec4 uBL[10];uniform vec4 uSh[14];uniform float uRefOn;layout(location=0)out vec4 o;
void main(){vec3 p=vP;float s=uS-p.z;vec2 q=vec2(p.x,s);float d=length(p-uEye);
 float n1=fbm(q*vec2(.35,.12)),n2=fbm(q*2.3),gr=vn(q*38.)*.6+vn(q*91.)*.4;gr=mix(gr,.5,smoothstep(6.,30.,d));
 vec3 a=vec3(.055,.054,.060)*(.70+.35*n2+.45*gr);float tr=exp(-pow((abs(abs(p.x-round(p.x/3.3)*3.3)-.78))*3.2,2.));a*=1.-.22*tr;
 // tar seams and patches
 float seam=smoothstep(.05,.02,abs(p.x-1.05-.12*sin(s*.31)-.05*sin(s*1.7)))*step(.55,vn(vec2(1.,s*.05)));a*=1.-.5*seam;
 float fw=fwidth(p.x)+.004;float lw=0.;vec3 lc=vec3(.62,.63,.62);
 for(int i=0;i<2;i++){float x=i==0?-1.65:1.65;lw+=smoothstep(.075+fw,.075-fw,abs(p.x-x))*smoothstep(.52,.50,abs(fract(s/8.)-.5)*1.45)*step(fract(s/8.),.42);}
 lw+=smoothstep(.08+fw,.08-fw,abs(p.x-4.95));float ye=smoothstep(.08+fw,.08-fw,abs(p.x+4.75));lw+=smoothstep(.075+fw,.075-fw,abs(p.x+9.6))*step(fract(s/8.),.42)+smoothstep(.08+fw,.08-fw,abs(p.x+12.9));
 float wear=smoothstep(.18,.5,vn(q*7.)+.25);a=mix(a,lc,clamp(lw,0.,1.)*wear*.85);a=mix(a,vec3(.75,.42,.05),ye*wear*.85);
 float wet=smoothstep(.36,.62,n1+.10*n2)*.85+.15;wet=mix(wet,.6,smoothstep(20.,80.,d));
 vec3 nn=normalize(vec3((gr-.5)*.10*(1.-wet)+(n2-.5)*.03,1.,(vn(q*5.)-.5)*.04));vec3 v=normalize(uEye-p);
 vec3 c=a*(vec3(.16,.16,.26)+lampDiff(p,nn)*1.1+headL(p,vec3(0,.45,.9))*.75*uNight+uFl*.6);
 float sh=0.;for(int i=0;i<14;i++){vec4 b=uSh[i];if(b.z>0.){vec2 e=abs(p.xz-b.xy)-b.zw+.25;float k=length(max(e,0.))+min(max(e.x,e.y),0.);sh=max(sh,smoothstep(.55,-.25,k));}}
 c*=1.-.82*sh;
 for(int i=0;i<10;i++){vec4 b=uBL[i];if(b.w!=0.){vec3 L=b.xyz-p;float d2=dot(L,L);float z=b.w>0.?smoothstep(-.3,.9,-L.z):1.;c+=a*(b.w>0.?vec3(1.,.05,.03):vec3(.05,.2,1.))*abs(b.w)*z*4.5*L.y*inversesqrt(d2)/(d2*.6+.5);}}
 float F=.03+.97*pow(1.-max(dot(nn,v),0.),5.);vec2 uv=gl_FragCoord.xy/uRes;
 vec3 r;if(uRefOn>.5){vec2 j=vec2((n2-.5)*.012+(gr-.5)*.018*(1.-wet),0.);float bl=mix(.075,.022,wet)*min(1.,6./d+.25);float lod=mix(3.2,.8,wet);r=vec3(0);float W=0.;for(int i=-3;i<=3;i++){float t=float(i)/3.;float w=exp(-t*t*1.5);r+=textureLod(uRef,uv+j+vec2((h21(gl_FragCoord.xy+float(i))-.5)*.004,t*bl),lod).rgb*w;W+=w;}r/=W;}
 else r=env(p,reflect(-v,nn),mix(.35,.08,wet));
 c+=r*(F*mix(.55,1.25,wet)+.05*wet)*(1.-.45*sh);
 o=vec4(fog(c,p),1);}`;
const VS_P=COMMON+`layout(location=0)in vec4 aP;uniform mat4 uVP;uniform float uPx;uniform vec3 uWind;out float a;void main(){vec3 p=aP.xyz*vec3(14.,9.,26.);p.x=mod(p.x+uWind.x+sin(uT*.8+aP.w*40.)*.35,14.)-7.;p.y=mod(p.y-uT*(1.0+aP.w*.7),9.)-1.;p.z=mod(p.z+uWind.z,26.)-24.;p+=vec3(uEye.x,uEye.y-2.,uEye.z);gl_Position=uVP*vec4(p,1);gl_PointSize=clamp(uPx*(.012+aP.w*.014)/gl_Position.w,1.,uPx*.02);a=smoothstep(.6,1.6,gl_Position.w)*(.25+.5*aP.w);}`;
const FS_P=`#version 300 es
precision mediump float;in float a;out vec4 o;void main(){float r=length(gl_PointCoord-.5);o=vec4(vec3(.8,.85,1.)*smoothstep(.5,.1,r)*a*.55,0);}`;
const FS_DN=`#version 300 es
precision highp float;in vec2 q;uniform sampler2D uT0;uniform vec2 uPx;uniform float uTh;out vec4 o;vec3 g(vec2 d){vec3 c=min(texture(uT0,q+d*uPx).rgb,vec3(24.));if(uTh>0.){float l=max(c.r,max(c.g,c.b));c*=smoothstep(uTh,uTh*2.2,l);}return c;}
void main(){o=vec4(g(vec2(0))*.25+(g(vec2(-1,-1))+g(vec2(1,-1))+g(vec2(-1,1))+g(vec2(1,1)))*.125+(g(vec2(0,1.4))+g(vec2(0,-1.4))+g(vec2(1.4,0))+g(vec2(-1.4,0)))*.0625,1);}`;
const FS_UP=`#version 300 es
precision highp float;in vec2 q;uniform sampler2D uT0;uniform vec2 uPx;uniform float uK;out vec4 o;void main(){vec3 c=vec3(0);for(int i=0;i<8;i++){float a=float(i)*.7854;c+=texture(uT0,q+vec2(cos(a),sin(a))*uPx*1.4).rgb;}o=vec4((c+texture(uT0,q).rgb*2.)*.1*uK,1);}`;
const FS_FIN=`#version 300 es
precision highp float;in vec2 q;uniform sampler2D uT0,uT1;uniform float uTm,uFlash,uGrey,uRageV,uLens;uniform vec2 uRes;uniform vec3 uShock;out vec4 o;
float h(vec2 p){return fract(sin(dot(p,vec2(12.99,78.23))+uTm)*43758.5);}
vec3 aces(vec3 x){return clamp((x*(2.51*x+.03))/(x*(2.43*x+.59)+.14),0.,1.);}
void main(){vec2 c=q-.5;float asp=uRes.x/uRes.y;vec2 e=c*vec2(asp,1.);float r2=dot(e,e);vec2 uv=.5+c*(1.+uLens*(r2-.25)*.16);
 if(uShock.z>0.){vec2 g=(q-uShock.xy)*vec2(asp,1.);float l=length(g),R=uShock.z*1.4;float w=exp(-pow((l-R)*9.,2.))*(1.-uShock.z);uv-=normalize(g+1e-5)*w*.09/vec2(asp,1.);}
 float ab=.0014*uLens*(.3+r2*2.);vec3 x=vec3(texture(uT0,uv+c*ab).r,texture(uT0,uv).g,texture(uT0,uv-c*ab).b);x+=texture(uT1,uv).rgb;
 x=aces(x*.80);x=mix(x,x*x*(3.-2.*x),.35);x=pow(x,vec3(.4545));float v=1.-smoothstep(.30,1.05,r2*1.35)*.55;x*=v;
 x=mix(x,x*vec3(1.12,.72,.66)+vec3(.10,0.,0.)*smoothstep(.1,.9,r2),uRageV);x=mix(x,vec3(dot(x,vec3(.3,.6,.1)))*vec3(.9,.95,1.),uGrey);x+=(h(q*uRes)-.5)*.018;x=mix(x,vec3(1),uFlash);o=vec4(x,1);}`;
// ---------- static scenery
const B=[];const q4=(a,b,c,d,n,col,ty,uvs)=>{const U=uvs||[[0,0,0,0],[1,0,0,0],[1,1,0,0],[0,1,0,0]];for(const i of[0,1,2,0,2,3])B.push(...[a,b,c,d][i],...n,...col,ty,...U[i])};
const box=(x0,x1,y0,y1,z0,z1,c,ty=0)=>{q4([x0,y0,z1],[x1,y0,z1],[x1,y1,z1],[x0,y1,z1],[0,0,1],c,ty);q4([x1,y0,z0],[x0,y0,z0],[x0,y1,z0],[x1,y1,z0],[0,0,-1],c,ty);q4([x1,y0,z1],[x1,y0,z0],[x1,y1,z0],[x1,y1,z1],[1,0,0],c,ty);q4([x0,y0,z0],[x0,y0,z1],[x0,y1,z1],[x0,y1,z0],[-1,0,0],c,ty);q4([x0,y1,z1],[x1,y1,z1],[x1,y1,z0],[x0,y1,z0],[0,1,0],c,ty)};
// sweep a round section along a 3D path (smooth normals)
const tube=(path,rad,col,ty=0,N=10)=>{const P=path.length,rg=[];for(let i=0;i<P;i++){const a=path[Math.max(0,i-1)],b=path[Math.min(P-1,i+1)];let d=[b[0]-a[0],b[1]-a[1],b[2]-a[2]];const l=Math.hypot(...d);d=d.map(v=>v/l);const up=Math.abs(d[2])<.9?[0,0,1]:[0,1,0];let u=[d[1]*up[2]-d[2]*up[1],d[2]*up[0]-d[0]*up[2],d[0]*up[1]-d[1]*up[0]];const m=Math.hypot(...u);u=u.map(v=>v/m);const w=[d[1]*u[2]-d[2]*u[1],d[2]*u[0]-d[0]*u[2],d[0]*u[1]-d[1]*u[0]];const r=typeof rad==='function'?rad(i/(P-1)):rad;rg.push([...Array(N+1)].map((_,k)=>{const t=k/N*6.2832,c=Math.cos(t),s=Math.sin(t),n=[0,1,2].map(j=>u[j]*c+w[j]*s);return[path[i].map((v,j)=>v+n[j]*r),n]}))}
 for(let i=0;i<P-1;i++)for(let k=0;k<N;k++){const v=[rg[i][k],rg[i][k+1],rg[i+1][k+1],rg[i+1][k]];for(const j of[0,1,2,0,2,3])B.push(...v[j][0],...v[j][1],...col,ty,0,0,0,0)}};
// extrude an (x,y) profile along z with smooth normals
const extr=(prof,z0,z1,col,ty=0,sharp)=>{const n=prof.length,N=prof.map((p,i)=>{const a=prof[Math.max(0,i-1)],b=prof[Math.min(n-1,i+1)],dx=b[0]-a[0],dy=b[1]-a[1],l=Math.hypot(dx,dy);return[dy/l,-dx/l,0]});for(let i=0;i<n-1;i++){const[a,b]=[prof[i],prof[i+1]];let n0=N[i],n1=N[i+1];if(sharp){const l=Math.hypot(b[0]-a[0],b[1]-a[1]);n0=n1=[(b[1]-a[1])/l,-(b[0]-a[0])/l,0]}const V=[[[...a,z1],n0],[[...b,z1],n1],[[...b,z0],n1],[[...a,z0],n0]];for(const j of[0,1,2,0,2,3])B.push(...V[j][0],...V[j][1],...col,ty,i/n,0,0,0)}};
const lathe=(cx,cy,cz,prof,col,ty=0,N=14)=>{for(let i=0;i<prof.length-1;i++)for(let k=0;k<N;k++){const f=(p,t)=>[cx+p[0]*Math.cos(t),cy+p[1],cz+p[0]*Math.sin(t)];const a=prof[i],b=prof[i+1],t0=k/N*6.2832,t1=(k+1)/N*6.2832,l=Math.hypot(b[0]-a[0],b[1]-a[1])||1,nr=(b[1]-a[1])/l,ny=-(b[0]-a[0])/l;const n=t=>[nr*Math.cos(t),ny,nr*Math.sin(t)];const V=[[f(a,t0),n(t0)],[f(b,t0),n(t0)],[f(b,t1),n(t1)],[f(a,t1),n(t1)]];for(const j of[0,1,2,0,2,3])B.push(...V[j][0],...V[j][1],...col,ty,0,0,0,0)}};
let sd=7;const rn=()=>(sd=(sd*16807)%2147483647)/2147483647;
const SG={w:1024,h:1024};
function signs(){const c=document.createElement('canvas');c.width=c.height=1024;const x=c.getContext('2d');const F=s=>`900 ${s}px KR,"Noto Sans KR",sans-serif`;x.textBaseline='middle';
 const pan=(X,Y,w,h,bg)=>{x.fillStyle=bg;x.beginPath();x.roundRect(X+4,Y+4,w-8,h-8,18);x.fill();x.strokeStyle='#e9f3ee';x.lineWidth=6;x.beginPath();x.roundRect(X+13,Y+13,w-26,h-26,12);x.stroke();x.fillStyle='#f4fbf7'};
 x.fillStyle='#0a0b0c';x.fillRect(0,0,1024,1024);
 pan(0,0,620,250,'#0b6b43');x.font=F(74);x.fillText('우리집',50,85);x.font=F(58);x.fillText('이불 속',50,180);x.font=F(80);x.textAlign='right';x.fillText('4km',560,85);x.font=F(64);x.fillText('4.1km',560,180);x.textAlign='left';
 pan(620,0,404,250,'#1452a8');x.font=F(62);x.textAlign='center';x.fillText('야근',822,85);x.font=F(54);x.fillText('← 회사 복귀',822,175);
 // variable message sign
 x.fillStyle='#07080a';x.fillRect(0,250,1024,190);x.fillStyle='#ffb02a';x.font=F(82);x.fillText('전 구간 정체',330,345);x.fillStyle='#ff4a30';x.fillText('희망 없음',800,345);x.globalCompositeOperation='destination-out';x.globalAlpha=.55;for(let i=0;i<1024;i+=5)x.fillRect(i,250,1.6,190);for(let j=250;j<440;j+=5)x.fillRect(0,j,1024,1.6);x.globalAlpha=1;x.globalCompositeOperation='destination-over';x.fillStyle='#07080a';x.fillRect(0,250,1024,190);x.globalCompositeOperation='source-over';
 // apartment end walls
 ['101','102','103','104','105','106'].forEach((t,i)=>{const X=i*170;x.fillStyle=['#8d8a92','#857f86','#8f8b88'][i%3];x.fillRect(X,440,170,300);x.fillStyle='#4d6f86';x.fillRect(X,440,28,300);x.fillStyle='#f3efe8';x.font=F(68);x.textAlign='center';x.fillText(t,X+98,520);x.font=F(26);x.fillText('막힘마을',X+98,580)});
 // billboard
 const g=x.createLinearGradient(0,740,0,1024);g.addColorStop(0,'#ffb347');g.addColorStop(1,'#d8342c');x.fillStyle=g;x.fillRect(0,740,560,284);x.fillStyle='#fff';x.font=F(76);x.fillText('지금 이 차 안에서',280,825);x.font=F(92);x.fillText('저녁 드세요',280,940);
 x.fillStyle='#102a5c';x.fillRect(560,740,464,284);x.fillStyle='#fff';x.font=F(60);x.fillText('걸어가면',792,820);x.fillStyle='#ffd54a';x.font=F(84);x.fillText('38분 빠름',792,925);
 return G.tex(1024,1024,x.getImageData(0,0,1024,1024).data,false)}
function build(){
 const con=[.36,.35,.36],met=[.42,.44,.47],dk=[.10,.11,.12];
 // median: jersey barrier + right W-beam rail + left rail
 const J=x=>[[x+.30,0],[x+.29,.08],[x+.17,.32],[x+.13,.5],[x+.10,.86],[x+.08,.9],[x-.08,.9],[x-.10,.86],[x-.13,.5],[x-.17,.32],[x-.29,.08],[x-.30,0]];
 for(let z=0;z<CH;z+=6){extr(J(-5.45),-z-5.96,-z,con);box(-5.50,-5.40,.9,1.02,-z-3.05,-z-2.95,[.9,.5,.05])}
 const Wb=(x,s)=>[[0,.44],[.035,.47],[.035,.52],[-.03,.57],[-.03,.63],[.035,.68],[.035,.73],[0,.76]].map(p=>[x-p[0]*s,p[1]]);
 for(const[x,s]of[[8.1,1],[-13.5,-1]]){extr(Wb(x,s),-CH,0,[.55,.57,.6]);for(let z=0;z<CH;z+=3)tube([[x+.09*s,0,-z],[x+.09*s,.82,-z]],.05,met,0,8)}
 // noise barrier on the right: curved ribs + translucent panels
 const cur=[...Array(9)].map((_,i)=>{const t=i/8;return[9.7-Math.pow(Math.max(0,t-.55)/.45,2)*1.0,.6+t*3.6]});
 extr([[9.45,0],[9.45,.62],[9.7,.62]],-CH,0,con,0,1);extr(cur,-CH,0,[.30,.42,.40],5);
 for(let z=0;z<CH;z+=4){tube(cur.map(p=>[p[0]-.03,p[1],-z]),.055,[.5,.52,.54],0,8)}for(const i of[0,3,6,8])tube([[cur[i][0]-.03,cur[i][1],0],[cur[i][0]-.03,cur[i][1],-CH]],.03,[.5,.52,.54],0,6);
 // street lights every 30 m
 const arm=(x,dir,z)=>{const p=[];for(let i=0;i<=10;i++){const t=i/10;p.push([x+dir*(2.0*Math.pow(t,1.6)),6.6+2.05*Math.sin(t*1.45),z])}tube([[x,0,z],[x,3,z],[x,6.6,z],...p.slice(1)],t=>.095-.05*t,met,0,10);const hx=x+dir*2.35,hy=8.63;
  const n=10;for(let i=0;i<n;i++){const u0=-1+2*i/n,u1=-1+2*(i+1)/n,w=u=>.13*Math.sqrt(Math.max(0,1-Math.pow(Math.abs(u),3.2))),h=u=>.10*Math.sqrt(Math.max(0,1-u*u)),X=u=>hx+u*.46;
   for(let k=0;k<6;k++){const a0=k/6*Math.PI,a1=(k+1)/6*Math.PI,P=(u,a)=>[X(u),hy+Math.sin(a)*h(u),z+Math.cos(a)*w(u)];q4(P(u0,a0),P(u1,a0),P(u1,a1),P(u0,a1),[0,Math.sin((a0+a1)/2),Math.cos((a0+a1)/2)],met,0)}
   if(i>0&&i<n-1)q4([X(u0),hy-.01,z-w(u0)*.8],[X(u1),hy-.01,z-w(u1)*.8],[X(u1),hy-.01,z+w(u1)*.8],[X(u0),hy-.01,z+w(u0)*.8],[0,-1,0],[1,.66,.34],2)}
  lathe(x,0,z,[[.2,0],[.2,.05],[.15,.3],[.10,.42]],met)};
 for(let z=0;z<CH;z+=30){arm(9.2,-1,-z);arm(-5.45,-1,-z)}
 // gantries with signs
 for(const[z,k]of[[-70,0],[-190,1]]){for(const o of[-.45,.45]){tube([[9.1,0,z+o],[9.1,7.0,z+o]],.12,met);tube([[-5.45,.8,z+o],[-5.45,7.0,z+o]],.12,met);tube([[-5.5,7.0,z+o],[9.1,7.0,z+o]],.09,met);tube([[-5.5,6.1,z+o],[9.1,6.1,z+o]],.09,met);
   for(let i=0;i<12;i++){const a=-5.45+i*1.213,b=a+1.213;tube([[a,i%2?7:6.1,z+o],[b,i%2?6.1:7,z+o]],.035,met,0,6)}}
  const sg=(x0,x1,y0,y1,u0,v0,u1,v1,e)=>{q4([x0,y0,z+.62],[x1,y0,z+.62],[x1,y1,z+.62],[x0,y1,z+.62],[0,0,1],[1,1,1],3,[[u0,v1,e,0],[u1,v1,e,0],[u1,v0,e,0],[u0,v0,e,0]]);box(x0-.04,x1+.04,y0-.04,y1+.04,z+.50,z+.60,dk)};const u=1/1024;
  if(k){sg(-3.6,5.4,5.7,7.35,0,250*u,1,440*u,1.0)}else{sg(-1.9,3.3,5.55,7.65,0,0,620*u,250*u,.28);sg(4.2,7.6,5.55,7.65,620*u,0,1,250*u,.28)}}
 // apartments on the right
 let i=0;for(let z=-6;z>-CH+10;z-=40){const x0=22+rn()*7,d=13,L=26+rn()*7,H=2.8*(17+Math.floor(rn()*11)),x1=x0+d,z1=z,z0=z-L,s=rn()*99,c=[[.50,.47,.47],[.46,.46,.50],[.54,.49,.44]][i%3];
  const U=(L)=>[[0,0,s,0],[L,0,s,0],[L,H,s,0],[0,H,s,0]];q4([x0,0,z0],[x0,0,z1],[x0,H,z1],[x0,H,z0],[-1,0,0],c,1,U(L));
  const u0=(i%6)*170/1024,u1=u0+168/1024;q4([x0,0,z1],[x1,0,z1],[x1,H,z1],[x0,H,z1],[0,0,1],[1,1,1],3,[[u0,739/1024,.02,0],[u1,739/1024,.02,0],[u1,441/1024,.02,0],[u0,441/1024,.02,0]]);
  q4([x0,H,z1],[x1,H,z1],[x1,H,z0],[x0,H,z0],[0,1,0],c,0);
  for(let y=2.8;y<H;y+=2.8)box(x0-.75,x0,y-.12,y+.10,z0+.3,z1-.3,[c[0]*1.1,c[1]*1.1,c[2]*1.1]);for(let zz=z0+3.6;zz<z1-1;zz+=7.2)box(x0-.75,x0,0,H,zz-.1,zz+.1,c);
  box(x0-.2,x1+.2,H,H+.9,z0-.2,z1+.2,c);box(x0+3,x1-3,H+.9,H+4.4,z1-10,z1-4,c);box(x0+3,x1-3,H+.9,H+4.4,z0+4,z0+10,c);lathe((x0+x1)/2,H+4.4,z1-7,[[1.2,0],[1.2,1.8],[.9,2.2],[0,2.3]],[.5,.52,.55]);lathe((x0+x1)/2,H+6.7,z1-7,[[.14,0],[.2,.14],[.14,.28],[0,.3]],[1,.04,.03],2,8);tube([[x0+4,H+4.4,z0+7],[x0+4,H+9,z0+7]],.05,met,0,6);i++}
 for(let z=-10;z>-CH;z-=30){const x0=56+rn()*30,H=2.8*(22+Math.floor(rn()*14)),L=18+rn()*8,s=rn()*99,c=[.40,.38,.42];q4([x0,0,z-L],[x0,0,z],[x0,H,z],[x0,H,z-L],[-1,0,0],c,1,[[0,0,s,0],[L,0,s,0],[L,H,s,0],[0,H,s,0]]);q4([x0,0,z],[x0+16,0,z],[x0+16,H,z],[x0,H,z],[0,0,1],c,1,[[0,0,s+3,0],[16,0,s+3,0],[16,H,s+3,0],[0,H,s+3,0]])}
 // billboard on the river side
 {const z=-128,u=1/1024;tube([[-16.4,-4,z],[-16.4,7,z]],.32,met);box(-20.6,-12.4,6.4,10.9,z-.35,z+.25,dk);q4([-20.4,6.6,z+.27],[-12.6,6.6,z+.27],[-12.6,10.7,z+.27],[-20.4,10.7,z+.27],[0,0,1],[1,1,1],3,[[0,1,1.0,0],[559*u,1,1.0,0],[559*u,741*u,1.0,0],[0,741*u,1.0,0]])}
 {const z=-30,u=1/1024;tube([[-16.4,-4,z],[-16.4,7,z]],.32,met);box(-20.2,-12.8,6.4,11.0,z-.35,z+.25,dk);q4([-20,6.6,z+.27],[-13,6.6,z+.27],[-13,10.8,z+.27],[-20,10.8,z+.27],[0,0,1],[1,1,1],3,[[561*u,1,1.0,0],[1,1,1.0,0],[1,741*u,1.0,0],[561*u,741*u,1.0,0]])}
 extr([[-13.75,.0],[-13.8,-.1],[-14.3,-1.2],[-16.5,-4.05]],-CH,0,[.24,.24,.23],0,1);
 // river + far bank
 q4([9.8,-.02,0],[260,-.02,0],[260,-.02,-CH],[9.8,-.02,-CH],[0,1,0],[.05,.05,.055],0);
 q4([-420,-4,0],[-16,-4,0],[-16,-4,-CH],[-420,-4,-CH],[0,1,0],[0,0,0],4);
 for(let z=0;z>-CH;z-=17){const x=-230-rn()*50,H=2.8*(7+Math.floor(rn()*rn()*34)),W=13+rn()*9,s=rn()*99,c=[.30,.28,.34];q4([x,-4,z],[x,-4,z-W],[x,H,z-W],[x,H,z],[1,0,0],c,1,[[0,0,s,0],[W,0,s,0],[W,H,s,0],[0,H,s,0]]);q4([x-16,-4,z],[x,-4,z],[x,H,z],[x-16,H,z],[0,0,1],c,1,[[0,0,s+1,0],[16,0,s+1,0],[16,H,s+1,0],[0,H,s+1,0]])}
 const f=new Float32Array(B);B.length=0;return f}
G.initWorld=function(){const gl=G.gl;G.pObj=G.prog(VS_OBJ,FS_OBJ);G.pW=G.prog(VS_W,FS_W);G.pR=G.prog(VS_W,FS_ROAD);G.pSky=G.prog(FSQ,FS_SKY);G.pP=G.prog(VS_P,FS_P);G.pDn=G.prog(FSQ,FS_DN);G.pUp=G.prog(FSQ,FS_UP);G.pFin=G.prog(FSQ,FS_FIN);
 const mk=f=>{const a=gl.createVertexArray();gl.bindVertexArray(a);const b=gl.createBuffer();gl.bindBuffer(gl.ARRAY_BUFFER,b);gl.bufferData(gl.ARRAY_BUFFER,f,gl.STATIC_DRAW);[[0,3,0],[1,3,12],[2,4,24],[3,4,40]].forEach(([i,n,o])=>{gl.enableVertexAttribArray(i);gl.vertexAttribPointer(i,n,gl.FLOAT,false,56,o)});return{a,n:f.length/14}};
 G.wMesh=mk(build());const R=[];const N=24;for(let i=0;i<N;i++){const z0=12-Math.pow(i/N,2.2)*420,z1=12-Math.pow((i+1)/N,2.2)*420;q4([-13.8,0,z0],[9.5,0,z0],[9.5,0,z1],[-13.8,0,z1],[0,1,0],[0,0,0],0)}q4([-13.8,0,420],[9.5,0,420],[9.5,0,12],[-13.8,0,12],[0,1,0],[0,0,0],0);G.rMesh=mk(new Float32Array(B));B.length=0;
 const sn=new Float32Array(420*4).map(Math.random);G.sn=gl.createVertexArray();gl.bindVertexArray(G.sn);const b=gl.createBuffer();gl.bindBuffer(gl.ARRAY_BUFFER,b);gl.bufferData(gl.ARRAY_BUFFER,sn,gl.STATIC_DRAW);gl.enableVertexAttribArray(0);gl.vertexAttribPointer(0,4,gl.FLOAT,false,0,0);gl.bindVertexArray(null);G.sign=signs();G.empty=gl.createVertexArray()};
function rt(w,h,mip,depth,ms){const gl=G.gl,f=gl.createFramebuffer(),t=gl.createTexture();gl.bindTexture(gl.TEXTURE_2D,t);const[I,T]=G.hdr?[gl.RGBA16F,gl.HALF_FLOAT]:[gl.RGBA8,gl.UNSIGNED_BYTE];const lv=mip?5:1;gl.texStorage2D(gl.TEXTURE_2D,lv,I,w,h);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,mip?gl.LINEAR_MIPMAP_LINEAR:gl.LINEAR);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MAG_FILTER,gl.LINEAR);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE);
 gl.bindFramebuffer(gl.FRAMEBUFFER,f);gl.framebufferTexture2D(gl.FRAMEBUFFER,gl.COLOR_ATTACHMENT0,gl.TEXTURE_2D,t,0);const o={f,t,w,h,del:[()=>gl.deleteTexture(t),()=>gl.deleteFramebuffer(f)]};
 if(ms){o.mf=gl.createFramebuffer();gl.bindFramebuffer(gl.FRAMEBUFFER,o.mf);const c=gl.createRenderbuffer(),d=gl.createRenderbuffer();const n=ms<2?0:Math.min(ms,(gl.getInternalformatParameter(gl.RENDERBUFFER,I,gl.SAMPLES)||[0])[0]);gl.bindRenderbuffer(gl.RENDERBUFFER,c);gl.renderbufferStorageMultisample(gl.RENDERBUFFER,n,I,w,h);gl.framebufferRenderbuffer(gl.FRAMEBUFFER,gl.COLOR_ATTACHMENT0,gl.RENDERBUFFER,c);gl.bindRenderbuffer(gl.RENDERBUFFER,d);gl.renderbufferStorageMultisample(gl.RENDERBUFFER,n,gl.DEPTH_COMPONENT24,w,h);gl.framebufferRenderbuffer(gl.FRAMEBUFFER,gl.DEPTH_ATTACHMENT,gl.RENDERBUFFER,d);o.del.push(()=>{gl.deleteRenderbuffer(c);gl.deleteRenderbuffer(d);gl.deleteFramebuffer(o.mf)})}
 else if(depth){const d=gl.createRenderbuffer();gl.bindRenderbuffer(gl.RENDERBUFFER,d);gl.renderbufferStorage(gl.RENDERBUFFER,gl.DEPTH_COMPONENT24,w,h);gl.framebufferRenderbuffer(gl.FRAMEBUFFER,gl.DEPTH_ATTACHMENT,gl.RENDERBUFFER,d);o.del.push(()=>gl.deleteRenderbuffer(d))}
 return o}
G.resize=function(w,h,q){if(G.R)for(const k of[G.R.main,G.R.ref,...G.R.bl])k.del.forEach(f=>f());const bl=[];let a=w>>1,b=h>>1;for(let i=0;i<5;i++){bl.push(rt(Math.max(2,a),Math.max(2,b)));a>>=1;b>>=1}G.R={w,h,main:rt(w,h,false,true,q>1?4:q>0?2:1),ref:rt(Math.max(16,w*(q>1?.5:.36)|0),Math.max(16,h*(q>1?.5:.36)|0),true,true),bl}};
const setC=(P,F)=>{const gl=G.gl,u=P.u;gl.useProgram(P.p);gl.uniform1f(u.uT,F.t);gl.uniform1f(u.uS,F.s);gl.uniform1f(u.uNight,1);gl.uniform3fv(u.uEye,F.eye);gl.uniform4fv(u.uHL,F.hl);gl.uniform3fv(u.uFl,F.fl||[0,0,0]);return u};
function scene(F,VP,flip){const gl=G.gl;gl.bindVertexArray(G.empty);
 gl.depthMask(false);gl.disable(gl.DEPTH_TEST);let u=setC(G.pSky,F);gl.uniformMatrix4fv(u.uI,false,M4.inv(VP));gl.uniform1f(u.uFlip,flip);gl.drawArrays(gl.TRIANGLES,0,3);gl.depthMask(true);gl.enable(gl.DEPTH_TEST);
 u=setC(G.pObj,F);gl.uniformMatrix4fv(u.uVP,false,VP);gl.uniform1f(u.uFlip,flip);gl.uniform1f(u.uInt,0);gl.uniform3f(u.uRage,1,1,1);gl.uniform1i(u.uA,0);gl.uniform1i(u.uB,1);G.drawInst();
 u=setC(G.pW,F);gl.uniformMatrix4fv(u.uVP,false,VP);gl.uniform1f(u.uFlip,flip);gl.activeTexture(gl.TEXTURE0);gl.bindTexture(gl.TEXTURE_2D,G.sign);gl.uniform1i(u.uSign,0);gl.bindVertexArray(G.wMesh.a);
 const b=((F.s%CH)+CH)%CH;for(let i=F.back?-2:-1;i<(F.back?1:2);i++){gl.uniform1f(u.uOff,b-i*CH);gl.drawArrays(gl.TRIANGLES,0,G.wMesh.n)}}
G.frame=function(F){const gl=G.gl,R=G.R,asp=R.w/R.h;const P=M4.persp(F.fov,asp,.08,900),V=M4.view(F.eye,F.yaw,F.pit,F.rol),VP=M4.mul(P,V);G.VP=VP;gl.disable(gl.BLEND);gl.disable(gl.CULL_FACE);
 F.world();G.upInst();
 if(F.refl){gl.bindFramebuffer(gl.FRAMEBUFFER,R.ref.f);gl.viewport(0,0,R.ref.w,R.ref.h);gl.clear(gl.DEPTH_BUFFER_BIT);scene(F,VP,-1);gl.bindTexture(gl.TEXTURE_2D,R.ref.t);gl.generateMipmap(gl.TEXTURE_2D)}
 gl.bindFramebuffer(gl.FRAMEBUFFER,R.main.mf);gl.viewport(0,0,R.w,R.h);gl.clear(gl.DEPTH_BUFFER_BIT);scene(F,VP,1);
 let u=setC(G.pR,F);gl.uniformMatrix4fv(u.uVP,false,VP);gl.uniform1f(u.uFlip,1);gl.uniform1f(u.uOff,0);gl.uniform2f(u.uRes,R.w,R.h);gl.uniform4fv(u.uBL,F.bl);gl.uniform4fv(u.uSh,F.sh);gl.uniform1f(u.uRefOn,F.refl?1:0);gl.activeTexture(gl.TEXTURE0);gl.bindTexture(gl.TEXTURE_2D,R.ref.t);gl.uniform1i(u.uRef,0);gl.bindVertexArray(G.rMesh.a);gl.drawArrays(gl.TRIANGLES,0,G.rMesh.n);
 gl.enable(gl.BLEND);gl.blendFunc(gl.ONE,gl.ONE);gl.depthMask(false);u=setC(G.pP,F);gl.uniformMatrix4fv(u.uVP,false,VP);gl.uniform1f(u.uPx,R.h);gl.uniform3f(u.uWind,0,0,F.wind||0);gl.bindVertexArray(G.sn);gl.drawArrays(gl.POINTS,0,420);gl.depthMask(true);gl.disable(gl.BLEND);
 if(F.over){gl.clear(gl.DEPTH_BUFFER_BIT);G.clearInst();const OP=M4.persp(F.ofov,asp,.02,6);F.over();G.upInst();const F2={...F,eye:[0,0,0]};u=setC(G.pObj,F2);gl.uniformMatrix4fv(u.uVP,false,OP);gl.uniform1f(u.uFlip,1);gl.uniform1f(u.uInt,1);gl.uniform3fv(u.uRage,F.rageC);gl.uniform1i(u.uA,0);gl.uniform1i(u.uB,1);G.drawInst()}
 gl.bindFramebuffer(gl.READ_FRAMEBUFFER,R.main.mf);gl.bindFramebuffer(gl.DRAW_FRAMEBUFFER,R.main.f);gl.blitFramebuffer(0,0,R.w,R.h,0,0,R.w,R.h,gl.COLOR_BUFFER_BIT,gl.NEAREST);
 gl.disable(gl.DEPTH_TEST);gl.bindVertexArray(G.empty);gl.activeTexture(gl.TEXTURE0);
 let src=R.main;gl.useProgram(G.pDn.p);R.bl.forEach((b,i)=>{gl.bindFramebuffer(gl.FRAMEBUFFER,b.f);gl.viewport(0,0,b.w,b.h);gl.bindTexture(gl.TEXTURE_2D,src.t);gl.uniform2f(G.pDn.u.uPx,1/src.w,1/src.h);gl.uniform1f(G.pDn.u.uTh,i?0:(G.hdr?1.05:.8));gl.drawArrays(gl.TRIANGLES,0,3);src=b});
 gl.useProgram(G.pUp.p);gl.enable(gl.BLEND);gl.blendFunc(gl.ONE,gl.ONE);for(let i=R.bl.length-2;i>=0;i--){const a=R.bl[i+1],b=R.bl[i];gl.bindFramebuffer(gl.FRAMEBUFFER,b.f);gl.viewport(0,0,b.w,b.h);gl.bindTexture(gl.TEXTURE_2D,a.t);gl.uniform2f(G.pUp.u.uPx,1/a.w,1/a.h);gl.uniform1f(G.pUp.u.uK,.72);gl.drawArrays(gl.TRIANGLES,0,3)}gl.disable(gl.BLEND);
 gl.bindFramebuffer(gl.FRAMEBUFFER,null);gl.viewport(0,0,gl.canvas.width,gl.canvas.height);gl.useProgram(G.pFin.p);u=G.pFin.u;gl.bindTexture(gl.TEXTURE_2D,R.main.t);gl.activeTexture(gl.TEXTURE1);gl.bindTexture(gl.TEXTURE_2D,R.bl[0].t);gl.uniform1i(u.uT0,0);gl.uniform1i(u.uT1,1);gl.uniform1f(u.uTm,F.t%7);gl.uniform1f(u.uFlash,F.flash||0);gl.uniform1f(u.uGrey,F.grey||0);gl.uniform1f(u.uRageV,F.rageV||0);gl.uniform1f(u.uLens,F.lens??1);gl.uniform2f(u.uRes,R.w,R.h);gl.uniform3fv(u.uShock,F.shock||[0,0,0]);gl.drawArrays(gl.TRIANGLES,0,3)};
})();
