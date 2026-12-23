// WebGL2 renderer: no libraries. World: +x right, +y up, forward = -z. Player front bumper is at z=0.
'use strict';
const G={};
const M4={
 persp(fy,a,n,f){const t=1/Math.tan(fy/2),d=1/(n-f);return new Float32Array([t/a,0,0,0,0,t,0,0,0,0,(f+n)*d,-1,0,0,2*f*n*d,0])},
 mul(a,b){const o=new Float32Array(16);for(let c=0;c<4;c++)for(let r=0;r<4;r++){let s=0;for(let k=0;k<4;k++)s+=a[k*4+r]*b[c*4+k];o[c*4+r]=s}return o},
 // camera from position + yaw/pitch/roll
 view(p,yaw,pit,rol){const cy=Math.cos(yaw),sy=Math.sin(yaw),cp=Math.cos(pit),sp=Math.sin(pit),cr=Math.cos(rol),sr=Math.sin(rol);
  const f=[-sy*cp,sp,-cy*cp],r0=[cy,0,-sy],u0=[r0[1]*f[2]-r0[2]*f[1],r0[2]*f[0]-r0[0]*f[2],r0[0]*f[1]-r0[1]*f[0]];
  const r=[0,1,2].map(i=>r0[i]*cr+u0[i]*sr),u=[0,1,2].map(i=>u0[i]*cr-r0[i]*sr),d=(a,b)=>a[0]*b[0]+a[1]*b[1]+a[2]*b[2];
  return new Float32Array([r[0],u[0],-f[0],0,r[1],u[1],-f[1],0,r[2],u[2],-f[2],0,-d(r,p),-d(u,p),d(f,p),1])},
 look(p,t,rol=0){const d=[t[0]-p[0],t[1]-p[1],t[2]-p[2]],l=Math.hypot(...d);return M4.view(p,Math.atan2(-d[0],-d[2]),Math.asin(d[1]/l),rol)},
 inv(m){const o=new Float32Array(16),a=m;const b=[];const A=(i,j)=>a[i*4+j];
  const s0=A(0,0)*A(1,1)-A(1,0)*A(0,1),s1=A(0,0)*A(1,2)-A(1,0)*A(0,2),s2=A(0,0)*A(1,3)-A(1,0)*A(0,3),s3=A(0,1)*A(1,2)-A(1,1)*A(0,2),s4=A(0,1)*A(1,3)-A(1,1)*A(0,3),s5=A(0,2)*A(1,3)-A(1,2)*A(0,3);
  const c5=A(2,2)*A(3,3)-A(3,2)*A(2,3),c4=A(2,1)*A(3,3)-A(3,1)*A(2,3),c3=A(2,1)*A(3,2)-A(3,1)*A(2,2),c2=A(2,0)*A(3,3)-A(3,0)*A(2,3),c1=A(2,0)*A(3,2)-A(3,0)*A(2,2),c0=A(2,0)*A(3,1)-A(3,0)*A(2,1);
  const d=1/(s0*c5-s1*c4+s2*c3+s3*c2-s4*c1+s5*c0);
  o[0]=(A(1,1)*c5-A(1,2)*c4+A(1,3)*c3)*d;o[1]=(-A(0,1)*c5+A(0,2)*c4-A(0,3)*c3)*d;o[2]=(A(3,1)*s5-A(3,2)*s4+A(3,3)*s3)*d;o[3]=(-A(2,1)*s5+A(2,2)*s4-A(2,3)*s3)*d;
  o[4]=(-A(1,0)*c5+A(1,2)*c2-A(1,3)*c1)*d;o[5]=(A(0,0)*c5-A(0,2)*c2+A(0,3)*c1)*d;o[6]=(-A(3,0)*s5+A(3,2)*s2-A(3,3)*s1)*d;o[7]=(A(2,0)*s5-A(2,2)*s2+A(2,3)*s1)*d;
  o[8]=(A(1,0)*c4-A(1,1)*c2+A(1,3)*c0)*d;o[9]=(-A(0,0)*c4+A(0,1)*c2-A(0,3)*c0)*d;o[10]=(A(3,0)*s4-A(3,1)*s2+A(3,3)*s0)*d;o[11]=(-A(2,0)*s4+A(2,1)*s2-A(2,3)*s0)*d;
  o[12]=(-A(1,0)*c3+A(1,1)*c1-A(1,2)*c0)*d;o[13]=(A(0,0)*c3-A(0,1)*c1+A(0,2)*c0)*d;o[14]=(-A(3,0)*s3+A(3,1)*s1-A(3,2)*s0)*d;o[15]=(A(2,0)*s3-A(2,1)*s1+A(2,2)*s0)*d;return o}
};
const LAMP_DX=30, LAMP_X=9.6, LAMP_Y=8.6;
const COMMON=`#version 300 es
precision highp float;precision highp int;
uniform float uT,uS,uNight;uniform vec3 uEye;uniform vec4 uHL;uniform vec3 uFl;
float h21(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}
float vn(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h21(i),h21(i+vec2(1,0)),f.x),mix(h21(i+vec2(0,1)),h21(i+vec2(1,1)),f.x),f.y);}
float fbm(vec2 p){float a=.5,s=0.;for(int i=0;i<4;i++){s+=a*vn(p);p=p*2.03+17.;a*=.5;}return s;}
vec3 sky(vec3 d){float y=max(d.y,0.);float w=pow(max(0.,-d.z*.86+.30*d.x)*.98,3.);
 vec3 z=vec3(.022,.05,.15),m=vec3(.20,.13,.30),o=mix(vec3(.32,.17,.26),vec3(1.7,.60,.20),w);
 vec3 c=mix(o,m,smoothstep(0.,.20,y));c=mix(c,z,smoothstep(.10,.62,y));
 return c;}
vec3 skyC(vec3 d){vec3 c=sky(d);float y=max(d.y,.012);vec2 q=d.xz/(y+.16);float n=fbm(q*vec2(.55,1.9)+3.);float k=smoothstep(.50,.80,n)*smoothstep(.02,.12,d.y)*smoothstep(.75,.2,d.y);
 float w=pow(max(0.,-d.z),2.);return mix(c,mix(vec3(.10,.09,.19),vec3(1.5,.42,.28),w*smoothstep(.5,.05,d.y)),k*.75);}
// analytic environment with street lamps sliding by
vec3 env(vec3 p,vec3 r,float ro){
 vec3 c;if(r.y>0.){c=sky(normalize(vec3(r.x,r.y+ro*.25,r.z)));
  float t=(8.6-p.y)/max(r.y,.04);vec2 q=p.xz+r.xz*t;float zz=q.y-uS;float dz=(fract(zz/30.+.5)-.5)*30.;
  float k=1./(.12+ro*9.);float a=exp(-pow(abs(q.x-7.2)*k*.55,2.)-pow(dz*k,2.))+exp(-pow(abs(q.x+6.2)*k*.55,2.)-pow(dz*k,2.));
  c+=vec3(1.,.66,.34)*a*9.*step(t,120.)/(1.+ro*14.);
 }else c=mix(vec3(.10,.075,.085),vec3(.030,.03,.036),smoothstep(0.,-.35,r.y));
 float e=abs(r.y-.10);float b=smoothstep(.16,.02,e)*(1.-ro);float az=atan(r.x,-r.z)*14.;c+=vec3(1.,.72,.42)*b*smoothstep(.60,.85,vn(vec2(az*4.,r.y*60.)))*.30;
 return c;}
vec3 lampDiff(vec3 p,vec3 n){float zz=p.z-uS;float dz=(fract(zz/30.+.5)-.5)*30.;vec3 s=vec3(0);
 for(int i=0;i<2;i++){vec3 L=vec3((i==0?7.2:-6.2)-p.x,8.6-p.y,-dz);float d2=dot(L,L);s+=vec3(1.,.64,.33)*max(dot(n,L)*inversesqrt(d2),0.)*46./(d2+14.);}return s;}
vec3 headL(vec3 p,vec3 n){vec3 s=vec3(0);for(int i=-1;i<2;i+=2){vec3 L=vec3(float(i)*.62+uHL.x,.62,uHL.z)-p;float d2=dot(L,L);vec3 l=L*inversesqrt(d2);float c=l.z;s+=vec3(1.,.95,.86)*(max(dot(n,l),0.)*.85+.15)*smoothstep(.80,.98,c)*smoothstep(-.0,.10,l.y+.10+.02*sqrt(d2)*0.)*6.5/(d2+7.);}return s*uHL.w;}
vec3 fog(vec3 c,vec3 p){float d=length(p-uEye);vec3 v=(p-uEye)/d;float f=1.-exp(-pow(d*.0036,1.45));return mix(c,sky(normalize(vec3(v.x,abs(v.y)*.4+.02,v.z)))*.50,f);}
`;
const VS_OBJ=COMMON+`
layout(location=0)in vec4 aP;layout(location=1)in vec4 aN;layout(location=2)in vec2 aU;
layout(location=3)in vec4 i0;layout(location=4)in vec4 i1;layout(location=5)in vec4 i2;layout(location=6)in vec4 i3;layout(location=7)in vec4 i4;
uniform mat4 uVP;uniform float uFlip;uniform float uShadow;
out vec3 vP,vN,vC,vL;out vec2 vU;out float vA;out vec4 vK;
vec3 rx(vec3 v,float a){float c=cos(a),s=sin(a);return vec3(v.x,c*v.y-s*v.z,s*v.y+c*v.z);}
vec3 ry(vec3 v,float a){float c=cos(a),s=sin(a);return vec3(c*v.x+s*v.z,v.y,-s*v.x+c*v.z);}
vec3 rz(vec3 v,float a){float c=cos(a),s=sin(a);return vec3(c*v.x-s*v.y,s*v.x+c*v.y,v.z);}
void main(){vec3 p=aP.xyz*(32767./4000.),n=aN.xyz;vL=p;
 if(i3.w>-90.){p=rx(p,i3.w);n=rx(n,i3.w);if(i3.x<0.){p.x=-p.x;n.x=-n.x;}p=ry(p,i4.x);n=ry(n,i4.x);p+=i3.xyz;}
 float sq=i4.y;p*=vec3(1.+sq*.35,1.-sq,1.+sq*.35)*i4.w;
 p=ry(rx(rz(p,i1.y),i1.x),i0.w);n=ry(rx(rz(n,i1.y),i1.x),i0.w);p+=i0.xyz;p.y*=uFlip;n.y*=1.;
 vP=vec3(p.x,p.y*uFlip,p.z);vN=n;vU=aU;vA=aN.w*.5+.5;vA=aN.w;vC=i2.rgb;vK=vec4(i1.z,i1.w,i2.w,i4.z);gl_Position=uVP*vec4(p,1);}`;
const FS_OBJ=COMMON+`
in vec3 vP,vN,vC,vL;in vec2 vU;in float vA;in vec4 vK;uniform sampler2D uA,uB;uniform float uInt;uniform vec3 uRage;layout(location=0)out vec4 o;
void main(){vec4 a=texture(uA,vU),b=texture(uB,vU);vec3 n=normalize(vN),v=normalize(uEye-vP);if(dot(n,v)<-.15)n=-n;
 float paint=a.a,gl=b.a;vec3 alb=mix(a.rgb,vC*mix(1.,a.g*2.,0.),paint);float ao=vA*vA;float aoS=smoothstep(.12,.62,vA);
 float lum=dot(a.rgb,vec3(.33));float chr=(1.-paint)*(1.-gl)*smoothstep(.5,.7,lum)*step(max(a.r,max(a.g,a.b))-min(a.r,min(a.g,a.b)),.12);
 vec3 amb=mix(vec3(.075,.06,.07),vec3(.14,.17,.33),n.y*.5+.5)*1.25+vec3(.42,.17,.08)*pow(max(0.,-n.z*.8+.3),2.)+vec3(.10,.06,.06)*max(n.z,0.);
 vec3 dif=amb*ao+lampDiff(vP,n)*aoS*.75+headL(vP,n)*aoS*uNight+uFl*(.35+.65*max(n.z,0.))*aoS;
 vec3 r=reflect(-v,n);float nv=max(dot(n,v),0.);float F=.04+.96*pow(1.-nv,5.);
 vec3 c;
 if(uInt>.5){float g=vn(vL.xy*420.)*.5+vn(vL.zy*420.)*.5;c=alb*(amb*1.6*ao+lampDiff(vP,n)*.35*aoS+vec3(.14,.09,.07)*ao)*(1.-.08*g)+min(env(vP,r,.8),vec3(.5))*(.03+F*.25)*aoS*(1.-.4*g);c=mix(c,(sky(vec3(r.x,abs(r.y),r.z))*.35+.05)*alb*aoS+alb*lampDiff(vP,n)*.12,chr);c*=1.45;}
 else{
 c=alb*dif*(1.-.35*paint);
 float cc=max(max(paint,gl),b.r+b.g+b.b);cc=clamp(cc,0.,1.);
 vec3 e0=env(vP,r,.04),e1=env(vP,r,.45);
 c+=paint*vC*e1*(.35+.4*F)*aoS;                      // metallic base
 c+=cc*e0*F*mix(1.,1.35,gl)*aoS;
 c+=(1.-cc)*e1*F*.35*aoS;c=mix(c,alb*(e0*.9+.05)*aoS+alb*dif*.25,chr);
 }
 float side=step(0.,vL.x)*2.-1.;float tu=vK.y>1.5?1.:step(.5,vK.y*side);
 vec3 red=vec3(1.,.022,.016),amc=vec3(1.,.36,.03);
 c+=b.r*red*(.40+vK.x*4.6)+b.g*amc*(tu*9.)+b.b*vec3(1.,.93,.82)*(vK.z*(max(-n.z,0.)*7.+1.2));
 c+=uRage*vK.w*(.25+.75*pow(1.-nv,1.5));
 o=vec4(uInt>.5?c:fog(c,vP),1);}`;
G.init=function(cv){
 const gl=G.gl=cv.getContext('webgl2',{antialias:false,alpha:false,powerPreference:'high-performance',preserveDrawingBuffer:!!G.keep});if(!gl)return false;
 G.hdr=!!gl.getExtension('EXT_color_buffer_float')||!!gl.getExtension('EXT_color_buffer_half_float');gl.getExtension('OES_texture_float_linear');
 G.aniso=gl.getExtension('EXT_texture_filter_anisotropic');return true};
G.prog=function(vs,fs){const gl=G.gl,p=gl.createProgram();for(const[t,s]of[[gl.VERTEX_SHADER,vs],[gl.FRAGMENT_SHADER,fs]]){const h=gl.createShader(t);gl.shaderSource(h,s);gl.compileShader(h);if(!gl.getShaderParameter(h,gl.COMPILE_STATUS))throw new Error(gl.getShaderInfoLog(h)+s.split('\n').slice(0,3));gl.attachShader(p,h)}
 gl.linkProgram(p);if(!gl.getProgramParameter(p,gl.LINK_STATUS))throw new Error(gl.getProgramInfoLog(p));const u={},n=gl.getProgramParameter(p,gl.ACTIVE_UNIFORMS);for(let i=0;i<n;i++){const a=gl.getActiveUniform(p,i),k=a.name.replace('[0]','');u[k]=gl.getUniformLocation(p,a.name)}return{p,u}};
G.tex=function(w,h,data,srgb,mip=true,wrap){const gl=G.gl,t=gl.createTexture();gl.bindTexture(gl.TEXTURE_2D,t);gl.texImage2D(gl.TEXTURE_2D,0,srgb?gl.SRGB8_ALPHA8:gl.RGBA8,w,h,0,gl.RGBA,gl.UNSIGNED_BYTE,data);
 gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,mip?gl.LINEAR_MIPMAP_LINEAR:gl.LINEAR);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MAG_FILTER,gl.LINEAR);const W=wrap?gl.REPEAT:gl.CLAMP_TO_EDGE;gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_S,W);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_T,W);
 if(mip){gl.generateMipmap(gl.TEXTURE_2D);if(G.aniso)gl.texParameterf(gl.TEXTURE_2D,G.aniso.TEXTURE_MAX_ANISOTROPY_EXT,4)}return t};
const IST=20; // floats per instance
G.loadModels=async function(prog){
 const gl=G.gl,raw=new Uint8Array(await(await fetch(window.MESHBIN)).arrayBuffer());window.MESHBIN=null;
 const bin=await new Response(new Blob([raw]).stream().pipeThrough(new DecompressionStream('deflate-raw'))).arrayBuffer();
 G.models={};const names=Object.keys(MODELS);let k=0;
 for(const nm of names){const m=MODELS[nm];const im=new Image();im.src=m.tex;await im.decode();m.tex=null;const w=im.width,h=im.height/3,c=document.createElement('canvas');c.width=w;c.height=im.height;const x=c.getContext('2d',{willReadFrequently:true});x.drawImage(im,0,0);
  const d=x.getImageData(0,0,w,h*3).data,n=w*h*4,A=d.slice(0,n),B=d.slice(n,2*n);for(let i=0;i<n;i+=4){A[i+3]=d[2*n+i];B[i+3]=d[2*n+i+1]}
  const o={...m,A:G.tex(w,h,A,true),B:G.tex(w,h,B,false),lods:m.lods.map(l=>{const vao=gl.createVertexArray();gl.bindVertexArray(vao);const vb=gl.createBuffer();gl.bindBuffer(gl.ARRAY_BUFFER,vb);gl.bufferData(gl.ARRAY_BUFFER,new Uint8Array(bin,l.v[0],l.v[1]*16),gl.STATIC_DRAW);
    gl.vertexAttribPointer(0,4,gl.SHORT,true,16,0);gl.vertexAttribPointer(1,4,gl.BYTE,true,16,8);gl.vertexAttribPointer(2,2,gl.UNSIGNED_SHORT,true,16,12);for(let i=0;i<3;i++)gl.enableVertexAttribArray(i);
    const ib=gl.createBuffer();gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER,ib);gl.bufferData(gl.ELEMENT_ARRAY_BUFFER,new Uint8Array(bin,l.i[0],l.i[1]*2),gl.STATIC_DRAW);
    const nb=gl.createBuffer();gl.bindBuffer(gl.ARRAY_BUFFER,nb);for(let i=0;i<5;i++){gl.enableVertexAttribArray(3+i);gl.vertexAttribPointer(3+i,4,gl.FLOAT,false,IST*4,i*16);gl.vertexAttribDivisor(3+i,1)}
    return{vao,nb,n:l.i[1],data:new Float32Array(IST*64),c:0,cap:0}})};
  G.models[nm]=o;if(prog)prog(++k/names.length)}
 gl.bindVertexArray(null)};
// push one instance: pose + lights + paint
G.push=function(nm,lod,x,y,z,yaw=0,pit=0,rol=0,br=0,tu=0,col=[1,1,1],hd=0,off,spin,steer=0,sq=0,gl_=0,sc=1){const m=G.models[nm],l=m.lods[Math.min(lod,m.lods.length-1)];if((l.c+1)*IST>l.data.length){const d=new Float32Array(l.data.length*2);d.set(l.data);l.data=d}
 const d=l.data,i=l.c++*IST;d[i]=x;d[i+1]=y;d[i+2]=z;d[i+3]=yaw;d[i+4]=pit;d[i+5]=rol;d[i+6]=br;d[i+7]=tu;d[i+8]=col[0];d[i+9]=col[1];d[i+10]=col[2];d[i+11]=hd;if(off){d[i+12]=off[0];d[i+13]=off[1];d[i+14]=off[2];d[i+15]=spin}else{d[i+12]=d[i+13]=d[i+14]=0;d[i+15]=-100}d[i+16]=steer;d[i+17]=sq;d[i+18]=gl_;d[i+19]=sc};
G.clearInst=function(){for(const k in G.models)for(const l of G.models[k].lods)l.c=0};
G.upInst=function(){const gl=G.gl;for(const k in G.models)for(const l of G.models[k].lods)if(l.c){gl.bindBuffer(gl.ARRAY_BUFFER,l.nb);gl.bufferData(gl.ARRAY_BUFFER,l.data.subarray(0,l.c*IST),gl.DYNAMIC_DRAW)}};
G.drawInst=function(P){const gl=G.gl;for(const k in G.models){const m=G.models[k];let b=0;for(const l of m.lods)if(l.c){if(!b){gl.activeTexture(gl.TEXTURE0);gl.bindTexture(gl.TEXTURE_2D,m.A);gl.activeTexture(gl.TEXTURE1);gl.bindTexture(gl.TEXTURE_2D,m.B);b=1}gl.bindVertexArray(l.vao);gl.drawElementsInstanced(gl.TRIANGLES,l.n,gl.UNSIGNED_SHORT,0,l.c)}}gl.bindVertexArray(null)};
