// UI is drawn as textured quads inside the game canvas (no HTML elements)
'use strict';
const U={W:0,H:0,k:1};
(function(){let P,Q,vao,cache=new Map();
const VS=`#version 300 es
uniform vec4 uR,uT;uniform vec2 uS;out vec2 q;void main(){vec2 p=vec2(gl_VertexID&1,gl_VertexID>>1);q=p;vec2 d=(p-.5)*uR.zw;float c=cos(uT.x),s=sin(uT.x);d=vec2(c*d.x-s*d.y,s*d.x+c*d.y);vec2 v=(uR.xy+d)/uS*2.-1.;gl_Position=vec4(v.x,-v.y,0,1);}`;
U.init=()=>{const gl=G.gl;P=G.prog(VS,`#version 300 es
precision highp float;in vec2 q;uniform sampler2D uX;uniform vec4 uC;out vec4 o;void main(){vec4 t=texture(uX,q);o=vec4(t.rgb*uC.rgb,t.a)*uC.a;}`);
 Q=G.prog(VS,`#version 300 es
precision highp float;in vec2 q;uniform vec4 uC,uV;uniform vec4 uR;out vec4 o;
float box(vec2 p,vec2 b,float r){vec2 d=abs(p)-b+r;return length(max(d,0.))+min(max(d.x,d.y),0.)-r;}
void main(){vec2 p=(q-.5)*uR.zw;float a;if(uV.x<.5){a=clamp(.5-box(p,uR.zw*.5-1.,uV.y),0.,1.);}
 else if(uV.x<1.5){float r=length(p),R=uR.z*.5-uV.y*.5-2.;a=clamp(uV.y*.5+.5-abs(r-R),0.,1.);float t=atan(p.x,-p.y)/3.14159;float e=(t/uV.w+1.)*.5;a*=step(abs(t),uV.w)*step(e,uV.z);float s=fract(e*30.);a*=smoothstep(.04,.10,s)*smoothstep(.98,.92,s);}
 else{float r=length(p)/(uR.z*.5);a=pow(max(0.,1.-r),2.);}
 o=vec4(uC.rgb,1.)*uC.a*a;}`);vao=gl.createVertexArray()};
U.begin=(W,H,k)=>{U.W=W;U.H=H;U.k=k;const gl=G.gl;gl.bindVertexArray(vao);gl.enable(gl.BLEND);gl.blendFunc(gl.ONE,gl.ONE_MINUS_SRC_ALPHA);gl.disable(gl.DEPTH_TEST);gl.activeTexture(gl.TEXTURE0)};
U.end=()=>G.gl.disable(G.gl.BLEND);
U.shape=(kind,x,y,w,h,c,a=1,p=0,v=0,sp=0,rot=0)=>{const gl=G.gl;gl.useProgram(Q.p);gl.uniform4f(Q.u.uR,x,y,w,h);gl.uniform4f(Q.u.uT,rot,0,0,0);gl.uniform2f(Q.u.uS,U.W,U.H);gl.uniform4f(Q.u.uC,...c,a);gl.uniform4f(Q.u.uV,kind,p,v,sp);gl.drawArrays(gl.TRIANGLE_STRIP,0,4)};
// cached canvas drawing -> texture
U.make=(key,w,h,fn)=>{let e=cache.get(key);if(e)return e;const gl=G.gl,k=U.k,c=document.createElement('canvas');c.width=Math.ceil(w*k);c.height=Math.ceil(h*k);const x=c.getContext('2d');x.scale(k,k);fn(x,w,h);const t=gl.createTexture();gl.bindTexture(gl.TEXTURE_2D,t);gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL,true);gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,c);gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL,false);for(const[a,b]of[[gl.TEXTURE_MIN_FILTER,gl.LINEAR],[gl.TEXTURE_MAG_FILTER,gl.LINEAR],[gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE],[gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE]])gl.texParameteri(gl.TEXTURE_2D,a,b);e={t,w,h};cache.set(key,e);
 if(cache.size>170){const[k0,v]=cache.entries().next().value;gl.deleteTexture(v.t);cache.delete(k0)}return e};
U.flush=()=>{for(const v of cache.values())G.gl.deleteTexture(v.t);cache.clear()};
U.img=(e,x,y,a=1,sc=1,rot=0,c=[1,1,1])=>{const gl=G.gl;gl.useProgram(P.p);gl.bindTexture(gl.TEXTURE_2D,e.t);gl.uniform4f(P.u.uR,x,y,e.w*sc,e.h*sc);gl.uniform4f(P.u.uT,rot,0,0,0);gl.uniform2f(P.u.uS,U.W,U.H);gl.uniform4f(P.u.uC,...c,a);gl.drawArrays(gl.TRIANGLE_STRIP,0,4)};
const mc=document.createElement('canvas').getContext('2d');U.F=(s)=>`900 ${s}px KR,"Noto Sans KR","Apple SD Gothic Neo",sans-serif`;U.tw=(t,s)=>{mc.font=U.F(s);return mc.measureText(t).width};
// text label with optional outline
U.text=(t,x,y,s,o={})=>{const{c='#fff',ol=0,oc='rgba(8,6,14,.85)',al=.5,a=1,sc=1,rot=0,sh=0}=o;const w=U.tw(t,s)+ol*2+sh+6,h=s*1.5+ol*2;const e=U.make('t'+t+s+c+ol+oc+sh,w,h,(g)=>{g.font=U.F(s);g.textBaseline='middle';g.lineJoin='round';if(ol){g.strokeStyle=oc;g.lineWidth=ol*2;if(sh){g.strokeText(t,ol+3,h/2+sh)}g.strokeText(t,ol+3,h/2)}g.fillStyle=c;g.fillText(t,ol+3,h/2)});U.img(e,x+(.5-al)*w*sc,y,a,sc,rot)};
U.bubble=(t,x,y,s,o={})=>{const{bg='#fffdf6',c='#1b1520',a=1,sc=1}=o,L=t.split('\n'),w=Math.max(...L.map(l=>U.tw(l,s)))+s*1.5,h=L.length*s*1.25+s*.9,H=h+s*.7;const e=U.make('b'+t+s+bg+c,w+8,H+8,g=>{g.translate(4,4);g.fillStyle='rgba(10,5,20,.35)';g.beginPath();g.roundRect(0,3,w,h,s*.6);g.fill();g.fillStyle=bg;g.beginPath();g.roundRect(0,0,w,h,s*.6);g.fill();g.beginPath();g.moveTo(w/2-s*.45,h-1);g.lineTo(w/2+s*.45,h-1);g.quadraticCurveTo(w/2+s*.1,h+s*.3,w/2-s*.1,H);g.quadraticCurveTo(w/2-s*.1,h+s*.3,w/2-s*.45,h-1);g.fill();g.fillStyle=c;g.font=U.F(s);g.textAlign='center';g.textBaseline='middle';L.forEach((l,i)=>g.fillText(l,w/2,s*.45+s*1.25*(i+.5)+1))});U.img(e,x,y-e.h/2*sc,a,sc)};
U.button=(t,x,y,w,h,s,o={})=>{const{bg=['#ff5a36','#d82a18'],c='#fff',dn=0}=o;const e=U.make('B'+t+w+h+bg,w+10,h+16,g=>{g.translate(5,4);g.fillStyle='rgba(20,4,10,.55)';g.beginPath();g.roundRect(0,7,w,h,h*.3);g.fill();const q=g.createLinearGradient(0,0,0,h);q.addColorStop(0,bg[0]);q.addColorStop(1,bg[1]);g.fillStyle=q;g.beginPath();g.roundRect(0,0,w,h,h*.3);g.fill();g.fillStyle='rgba(255,255,255,.22)';g.beginPath();g.roundRect(h*.14,h*.09,w-h*.28,h*.30,h*.16);g.fill();g.fillStyle=c;g.font=U.F(s);g.textAlign='center';g.textBaseline='middle';g.fillText(t,w/2,h/2+2)});U.img(e,x,y+dn*4)};
})();
