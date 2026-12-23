'use strict';
const cv=document.getElementById('c'),rnd=(a,b)=>a+Math.random()*(b-a),cl=(v,a=0,b=1)=>v<a?a:v>b?b:v,mix=(a,b,t)=>a+(b-a)*t,ez=t=>t*t*(3-2*t),pick=a=>a[Math.random()*a.length|0];
const LX=3.3,TRIP=330,KM=4.0;
const COL=[[.62,.63,.66],[.86,.86,.86],[.03,.035,.045],[.16,.17,.19],[.04,.08,.20],[.40,.42,.45],[.30,.04,.05],[.75,.74,.70],[.09,.16,.14]];
const VC={compact:[.86,.66,.60],suv:[.045,.05,.065],taxi:[.80,.27,.015],bus:[.04,.22,.55],van:[.88,.88,.88],truck:[.05,.15,.50],coupe:[.72,.012,.012],sedan:[.86,.86,.86]};
// need = gap (m) that lets them in, ag = how fast, pt = patience (s)
const VT={compact:{need:2.7,ag:.50,pt:4.6,sig:1,nm:'초보운전',say:['저… 들어가도 돼요?','죄송해요 ㅠㅠ'],no:['히잉…','다음에 들어갈게요'],th:'감사합니다~!'},
 suv:{need:2.2,ag:.72,pt:5,sig:0,nm:'노깜빡이 SUV',say:['깜빡이? 그게 뭐지','좀 들어갑시다'],no:['에이씨','야박하네'],th:'땡큐~'},
 taxi:{need:1.75,ag:.95,pt:4.8,sig:0,nm:'머리부터 택시',say:['손님이 급하시대','대가리부터!'],no:['허 참…','운전 살벌하네'],th:'수고하십쇼~'},
 truck:{need:2.5,ag:.8,pt:5,sig:1,nm:'1톤 트럭',say:['배달 늦었슈','쪼매만 비켜봐유'],no:['인심 봐라','돌아가야것네'],th:'고맙슈~'},
 bus:{need:2.5,ag:1.15,pt:5.6,sig:1,nm:'들이대는 버스',say:['버스 들어갑니다','난 그냥 들어가'],no:['빵—!!','배차시간 늦었네'],th:'승객 일동 감사~'},
 van:{need:3.0,ag:1.2,pt:9,sig:0,nm:'구급차'},coupe:{need:0,ag:0,pt:0,sig:0,nm:'갓길 스포츠카'}};
const SEQ=[['compact',1],['suv',1],['compact',-1],['taxi',1],['van',1],['bus',1],['suv',-1],['truck',1],['taxi',-1],['bus',1],['suv',1],['taxi',1]];
let S,st='load',T=0,tS=0,best={b:0,km:0},tut=true;try{best=JSON.parse(localStorage.getItem('cutin1'))||best;tut=!best.p}catch(e){}
const In={a:0,b:0,h:0,hp:0};const M=m=>MODELS[m],FR=c=>c.s-M(c.m).zf*c.k,RR=c=>c.s-M(c.m).zr*c.k;
const mk=(m,x,s,o)=>({m,x,s,v:3,yaw:0,rol:0,k:1,col:COL[Math.random()*COL.length|0],br:0,tu:0,sp:0,xo:0,...(m=='taxi'||m=='bus'||m=='van'?{col:VC[m]}:0),...o});
const TM=['sedan','sedan','suv','compact','sedan','taxi','suv','truck','sedan','bus'];
function reset(demo){S={demo,me:{s:0,v:3,a:0,br:0},L:[[],[],[]],lv:[3,3,3],tv:[5,5,5],lt:[0,.8,1.6],rage:0,strike:0,block:0,km:0,delay:0,wi:0,cool:2.4,V:[],pops:[],shake:0,fl:0,flash:0,shock:[0,0,0],ch:0,fly:null,t:0,slow:1,ts:1,moses:0,combo:0,pit:0,grey:0,amb:0,hist:[],over:null,fin:0,best1:0,dog:{r:0,p:0,vr:0,vp:0},tight:0,hornCd:0,maxkm:0};
 [-LX,0,LX].forEach((x,i)=>{let s=i==1?5.5:rnd(5,9);for(let j=0;j<9;j++){const c=mk(i==1&&j<2?['sedan','suv'][j]:pick(TM),x,0);s-=M(c.m).zf*-1*0;c.s=s+M(c.m).zr;s=FR(c)+rnd(1.8,3.2);S.L[i].push(c)}});}
const pop=(t,y=.33,s=30,o={})=>S.pops.push({t,y,s,l:0,d:1.5,...o});
function spawn(){const[m,sd]=S.wi<SEQ.length?SEQ[S.wi]:[pick(['suv','taxi','bus','truck','taxi']),pick([1,1,-1])];S.wi++;const t=VT[m];const c=mk(m,sd*LX,S.me.s-9,{col:VC[m],sd,v:S.me.v+6,st:'in',p:0,pt:t.pt*(1+Math.min(.25,S.wi*.02)),t:0,say:0});if(m=='suv'&&S.wi>2)c.col=pick([[.80,.80,.82],[.10,.11,.13],[.18,.03,.04]]);S.V.push(c);S.L[sd+1]=S.L[sd+1].filter(o=>RR(o)>S.me.s+.5);if(m=='van'){A.siren(.5);pop('구급차! 비켜주세요',.27,30,{c:'#8fd0ff',d:2.6})}}
function lead(){return S.L[1][0]}
function step(dt){S.t+=dt;const me=S.me,lv=cl(S.t/70);S.hornCd-=dt;
 // --- lane flow
 for(let i=0;i<3;i++){S.lt[i]-=dt;if(S.lt[i]<=0){const slow=S.tv[i]>2.5;if(slow){S.tv[i]=Math.random()<.45?0:rnd(.5,2.2);S.lt[i]=rnd(.7,1.9)}else{S.tv[i]=rnd(4.6,7+lv*2);S.lt[i]=rnd(1.5,3.3-lv*.6)}}}
 for(let i=0;i<3;i++){const L=S.L[i];if(!L.length)continue;const f=L[0];let tv=S.tv[i];
  if(i==1){const g=RR(f)-me.s;if(g>4.2&&!S.V.length)tv=Math.min(tv,.9);else if(g>8)tv*=.45;if(f.force>0){tv=Math.max(tv,me.v+3);f.force-=dt}}
  else{const vv=S.V.find(v=>v.sd==i-1&&v.st!='gone');const lim=vv?Math.max(FR(vv)+1.6,me.s+4):me.s-14;const g=RR(f)-lim;if(vv&&g<2.5)tv=Math.max(tv,me.v+(2.5-g)*2.2);if(!vv&&g>26)tv*=.4;if(RR(f)<me.s-12){L.shift();continue}}
  const a=cl((tv-f.v)*2.2,-3.3-lv*.8,2.1+lv*.5);f.a=a;f.v=Math.max(0,f.v+a*dt);f.s+=f.v*dt;
  for(let j=1;j<L.length;j++){const c=L[j],b=L[j-1],des=FR(b)+1.5+.42*b.v+(c.r??=rnd(0,1.1));const e=des-RR(c);const v=cl(b.v+e*1.6,0,13);c.a=(v-c.v)/Math.max(dt,.001);c.v=v;c.s+=v*dt;if(RR(c)<FR(b)+.5)c.s+=FR(b)+.5-RR(c)}
  while(L.length<9||FR(L[L.length-1])<me.s+62){const b=L[L.length-1],c=mk(pick(TM),(i-1)*LX,0);c.s=FR(b)+2+M(c.m).zr;c.v=b.v;L.push(c)}
  if(L.length>14)L.length=14;
  for(const c of L){const on=c.a<-.5||c.v<.12;c.br+=((on?1:.0)-c.br)*Math.min(1,dt*14);c.sp-=c.v*dt/.335;c.xo+=((S.moses?(i==0?-.95:i==2?1.0:-1.45):0)-c.xo)*Math.min(1,dt*3.2)}}
 // --- me
 const L0=lead();let gap=RR(L0)-me.s;
 if(!S.demo){let a;if(In.b)a=-8.2;else if(In.a)a=me.v<9?4.4:1;else a=me.v>1.1?-1.3:me.v<.9?.8:0;
  const cm=S.V.find(v=>v.st=='cut');if(cm||S.hold>0){const g=cm?Math.min(gap,RR(cm)-me.s):gap;const safe=Math.max(0,(g-.7)*2.2);if(me.v>safe)a=Math.min(a,(safe-me.v)*9);S.hold-=dt}
  if(In.b&&me.v>3&&!me.sk){A.fx('skid');me.sk=1}if(!In.b)me.sk=0;
  me.a+=(a-me.a)*Math.min(1,dt*16);me.v=Math.max(0,me.v+me.a*dt);if(me.v==0&&me.a<0)me.a*=.8;me.s+=me.v*dt;gap=RR(L0)-me.s;
  if(gap<.02&&!S.V.some(v=>v.st=='cut')){const rv=me.v-L0.v;me.s=RR(L0)-.03;if(rv>2.1&&!(S.hold>0))return gameover('crash');if(rv>.25&&S.t>(S.bumpT||0)){S.bumpT=S.t+1;A.fx('bump');S.shake=.5;S.rage*=.5;me.v=Math.max(0,L0.v-1);pop('톡! 살살요…',.36,28,{c:'#ffd9c9'});S.dog.vp+=9}me.v=Math.min(me.v,L0.v)}}
 else{me.v+=cl((gap-2.2)*1.4+(L0.v-me.v)*1.6,-6,3)*dt;me.v=Math.max(0,me.v);me.s+=me.v*dt;if(gap<.6)me.s=RR(L0)-.6}
 me.sp=(me.sp||0)-me.v*dt/.335;S.gap=gap;S.pit+=((-me.a*.0042)-S.pit)*Math.min(1,dt*9);
 const d=S.dog;d.vp+=(-d.p*90-d.vp*3.2+me.a*3.2)*dt;d.p+=d.vp*dt;d.vr+=(-d.r*70-d.vr*2.6+Math.sin(S.t*2.2)*me.v*.6)*dt;d.r+=d.vr*dt;
 if(S.demo)return;
 // --- rage from tailgating
 const act=S.V.some(v=>v.st=='try');S.tight=gap<.95?2:gap<1.8?1:0;let rr=gap<.95?13:gap<1.8?7.5:gap<3?2.2:0;rr*=(act?1.15:.55)*(me.v>.3||act?1:.5);S.rage=cl(S.rage+rr*dt,0,100);
 // --- cutters
 for(const v of S.V){v.t+=dt;const t=VT[v.m],len=FR(v)-RR(v);v.sp-=v.v*dt/.335;v.tu=0;const bl=(S.t*2.9%1)<.5;
  if(v.st=='in'){const e=me.s+.15-FR(v);v.v=me.v+cl(e*2.4,-3,9);v.s+=v.v*dt;v.br=0;if(e<.5){v.st='try';v.t=0;v.say=2.1;v.line=v.m=='van'?'삐뽀삐뽀!':pick(t.say);if(v.m!='van')A.fx('warn')}if(t.sig&&bl)v.tu=-v.sd}
  else if(v.st=='try'){v.say-=dt;if(t.sig&&bl)v.tu=-v.sd;if(t.sig&&bl!=v.bl){v.bl=bl;A.fx(bl?'tick':'tock')}
   const ex=gap-t.need;let dp=ex>0?t.ag*(.35+.65*cl(ex/1.4))*(1+lv*.25):-(.55+.5*cl(-ex))*.9;if(v.m=='bus')dp*=v.p>.25&&dp>0?1.25:1;v.p=cl(v.p+dp*dt,0,1);
   if(v.m!='van'&&(v.p<.55||ex<0))v.pt-=dt*(ex<0?1.15:.35);
   v.pp=(v.pp??0)+(v.p-(v.pp??0))*Math.min(1,dt*7);const n=mix(.15,Math.max(.3,Math.min(gap-.25,3.1)),ez(v.pp)),yaw=Math.atan(1.55*v.pp/(len-1));v.yaw=yaw*v.sd;const tx=v.sd*(LX-1.0*v.pp);v.x=tx;const tf=me.s+n,fc=v.s-M(v.m).zf*Math.cos(yaw);v.v=me.v+cl((tf-fc)*5,-4,5);v.s+=v.v*dt;v.br=v.v<.3?1:0;
   if(v.p>=1){v.st='cut';v.t=0;v.fx=v.x;v.fy=v.yaw;v.say=0;lead().force=1.6;A.fx(v.m=='van'?'thanks':'breach')}
   else if(v.m=='van'){if(v.t>t.pt)return gameover('amb')}
   else if(v.pt<=0){v.st='fail';v.t=0;v.say=1.6;v.line=pick(t.no);S.block++;S.combo++;S.rage=cl(S.rage+12,0,100);A.fx('block');pop(S.combo>1?`철벽 방어 x${S.combo}`:'막았다!',.30,40,{c:'#ffe25a'});S.cool=mix(1.9,.9,lv)}}
  else if(v.st=='cut'){const k=ez(cl(v.t/1.05));v.x=mix(v.fx,0,k);v.yaw=v.fy*(1-k)*(1+.6*Math.sin(cl(v.t/1.05)*3.14));const tf=me.s+.75;const e=tf-RR(v);v.v=Math.max(me.v,me.v+cl(e*3.2,0,9));v.s+=v.v*dt;v.br=0;const need=FR(v)+1.0-RR(L0);if(need>0){L0.s+=Math.min(need,9*dt);L0.v=Math.max(L0.v,v.v)}
   if(v.t>1.08){v.yaw=0;v.x=0;
    if(v.m=='van'){v.st='amb';v.t=0;S.moses=1;v.say=2;v.line='고맙습니다!';S.saved=1;S.hold=1.2;pop('길 터주기 성공',.30,34,{c:'#8fffc0'});A.fx('block');S.rage=cl(S.rage+15,0,100)}
    else{v.st='gone';S.L[1].unshift(v);v.r=0;v.a=0;v.xo=0;S.br={v,t:0,w:v.m=='coupe'?4.2:2.7,fin:v.m=='coupe'};S.combo=0;if(!S.br.fin){S.strike++;S.delay+=3;S.rage=cl(S.rage+18,0,100)}S.hold=9;A.fx('thanks');A.muffle(900,.35);S.fl=.25;if(!In.h)S.ch=0;else{In.h=0;A.hornOff();S.ch=0}}}}
  else if(v.st=='amb'){v.x+=(1.25-v.x)*Math.min(1,dt*3);v.v=Math.min(16,v.v+9*dt);v.s+=v.v*dt;A.siren(cl(.5-v.t*.12));if(v.t>4){v.st='gone';S.moses=0;A.siren(0)}}
  else if(v.st=='fail'){v.say-=dt;v.x+=(v.sd*LX-v.x)*Math.min(1,dt*5);v.yaw*=1-Math.min(1,dt*6);v.v=Math.max(0,me.v-2.8);v.s+=v.v*dt;v.br=1;if(FR(v)<me.s-7)v.st='gone'}
  else if(v.st=='side'){v.v=Math.min(19,v.v+12*dt);v.s+=v.v*dt;v.x=6.55;if(v.t>.3&&!v.w){v.w=1;A.fx('whoosh')}if(RR(v)>me.s+2.2){v.st='cut';v.t=0;v.fx=v.x;v.fy=.42;v.v=me.v+4;L0.force=2.2;A.fx('breach')}}}
 S.V=S.V.filter(v=>v.st!='gone');
 // --- schedule
 if(!S.br&&!S.V.length){S.cool-=dt;const p=me.s/TRIP;if(p>=1){if(!S.fin){S.fin=1;S.cool=1.4;pop('집이 코앞!',.28,40,{c:'#ffe25a'})}else if(S.fin==1&&S.cool<=0){S.fin=2;S.L[2]=S.L[2].filter(c=>RR(c)>me.s+13);for(const c of S.L[2])c.s+=0;S.V.push(mk('coupe',6.55,me.s-16,{col:VC.coupe,sd:1,v:15,st:'side',t:0,p:1,pt:9}));pop('갓길로 37대 제치고 온 차',.28,27,{c:'#ff9a8a',d:2.6})}}
  else if(S.cool<=0&&(gap<2.6||S.cool<-5))spawn()}
 // --- revenge window
 if(S.br){const b=S.br;b.t+=dt/S.ts*1;if(b.t>b.w&&!In.h){S.br=null;S.hold=.6;A.muffle(20000,.55);S.cool=1.5;if(b.fin)return ending();if(S.strike>=3)return gameover('strike')}}}
function hornDown(){if(st!='play'||In.h)return;In.h=1;A.hornOn();S.ch=0;S.hk=0;if(!S.br&&S.hornCd<=0){const v=S.V.find(v=>v.st=='try');S.hornCd=.9;if(v&&v.m!='van'&&S.rage>=10&&v.p>.12){S.rage-=10;v.p=Math.max(0,v.p-.38);v.pt-=.5;S.shock=[.5,.55,.001];pop('빵!!',.40,44,{c:'#ff7a4a',d:.7});S.dog.vp+=6}}}
function hornUp(){if(!In.h)return;In.h=0;A.hornOff();if(st=='play'&&S.br&&S.ch>.06)launch()}
function launch(){const b=S.br,c=b.v,pw=b.fin?Math.max(35,S.rage):Math.max(6,S.rage*S.ch);const full=S.ch>.97;S.rage=b.fin?0:Math.max(0,S.rage-pw);let km=b.fin?20+S.block*4.1+pw*.35+(3-S.strike)*5:.15+Math.pow(pw/100,1.35)*4.6+(full&&pw>30?.4:0);km=Math.round(km*10)/10;S.km+=km;S.maxkm=Math.max(S.maxkm,km);S.L[1].shift();c.st='fly';
 S.fly={c,t:0,km,fin:b.fin,D:b.fin?900:90+km*95,T:b.fin?4.6:2.0+Math.min(1.8,km*.42),r:rnd(2.5,4.5)*(Math.random()<.5?-1:1),s0:c.s-S.me.s,ph:0,py:0};S.br=null;S.ch=0;S.hold=1.4;{const f=S.fly,cs=((S.me.s-f.D-8)%240+240)%240,tg=[100,230,-10].reduce((a,b)=>Math.abs(b-cs)<Math.abs(a-cs)?b:a);f.D+=cs-tg;if(f.D<60)f.D+=240}st='fly';S.flash=.85;S.shake=1.6;S.shock=[.5,.42,.002];S.dog.vp+=26;S.dog.vr+=12;A.fx('blast');A.fx('whoosh');A.muffle(20000,.08,.05);S.stopSt=A.sting('fly');if(navigator.vibrate)try{navigator.vibrate(120)}catch(e){}}
function endFly(){const f=S.fly;S.fly=null;if(S.stopSt)S.stopSt();if(f.fin){ending();return}if(S.strike>=3)return gameover('strike');st='play';A.muffle(20000,.55);S.cool=1.6;const L=lead();const g=RR(L)-S.me.s;if(g>7)L.s-=0;S.hold=.8}
function gameover(k){st='over';tS=0;S.over=k;A.siren(0);A.hornOff();In.h=In.a=In.b=0;S.V.forEach(v=>v.say=0);if(k=='crash'){A.fx('crash');S.shake=2;S.flash=.5}A.muffle(500,.3);setTimeout(()=>{if(st=='over')A.sting('sad')},k=='crash'?700:300);save()}
function ending(){st='end';tS=0;A.siren(0);A.hornOff();In.h=In.a=In.b=0;A.muffle(20000,.45);S.win=1;save()}
function save(){best={b:Math.max(best.b,S.block),km:Math.max(best.km,Math.round(S.km*10)/10),p:1};tut=false;try{localStorage.setItem('cutin1',JSON.stringify(best))}catch(e){}}
function begin(){reset();st='play';tS=0;A.muffle(20000,.55);A.fx('ui')}
// ------------------------------------------------ drawing
let W=1,H=1,dpr=1,q=2,rs=1,lay={};
function layout(){W=innerWidth;H=innerHeight;dpr=Math.min(devicePixelRatio||1,2);cv.width=W*dpr|0;cv.height=H*dpr|0;const k=Math.min(q>1?1.5:q>0?1.15:.8,dpr*1.0)*rs;const mx=q>1?1500:1100,z=Math.min(1,mx/(H*k),mx/(W*k));G.resize(Math.max(64,W*k*z|0),Math.max(64,H*k*z|0),q);U.flush();
 const por=H>W,ch=cl(H*.27,150,260);lay={por,ch,wx:W/2,wy:H-ch*.34,wr:Math.min(W*.27,ch*(por?.60:.50)),bx:por?W*.145:Math.max(80,W/2-ch*1.5),ax:por?W*.865:Math.min(W-70,W/2+ch*1.5),py:H-ch*.37,ps:Math.min(W*.24,ch*.46),fov:por?1.36:.92,u:Math.min(W,H*.62)/390}}
const lodD=[14,46];
function car(c,z,far){const m=M(c.m),d=Math.hypot(c.x-CE[0],z-CE[2]),l=(d<lodD[0]?0:d<lodD[1]?1:2)+(q<1?1:0),x=c.x+(c.xo||0);G.push(c.m,l,x,c.y||0,z,c.yaw,c.pitch||0,c.rol||0,c.br,c.tu,c.col,c.hd??1,0,0,0,c.sq||0,0,c.k);
 if(d<60)for(const a of m.ax)for(const s of[-1,1])G.push('wheel',Math.min(2,l),x,c.y||0,z,c.yaw,c.pitch||0,c.rol||0,0,0,[1,1,1],0,[s*(m.W-.13),m.wr,a],c.sp,a<0?(c.str||0):0,c.sq||0,0,c.k)}
let CE=[0,1.4,2.7];const BL=new Float32Array(40),SH=new Float32Array(56);const hh=(a,b)=>{const x=Math.sin(a*127.1+b*311.7)*43758.5;return x-Math.floor(x)};
function lights(list){BL.fill(0);SH.fill(0);list.sort((a,b)=>a.d-b.d);let i=0,j=0;for(const o of list){const c=o.c,m=M(c.m);if(j<14&&!(c.y>1.2))SH.set([c.x+(c.xo||0),o.z+(m.zr+m.zf)/2,m.W*(1-(c.y||0)*.3),(m.zr-m.zf)/2],j++*4);if(i<9&&c.y===undefined){const w=.10+c.br*.9;BL.set([c.x+(c.xo||0)-.65,.8,o.z+m.zr+.05,w,c.x+(c.xo||0)+.65,.8,o.z+m.zr+.05,w],i*4);i+=2}}}
const HERO=[.05,.10,.17];
function opp(s0,add){ // free-flowing opposite lanes, just to rub it in
 for(let k=0;k<7;k++){const sp=17+k%3*2,per=230;let z=((k*per/7+T*sp+s0)%per+per)%per-205;const m=['sedan','suv','compact','taxi','truck','sedan','coupe'][k];add({m,x:k%2?-8:-11.2,yaw:Math.PI,k:1,col:m=='taxi'?VC.taxi:COL[k%8],br:0,tu:0,sp:-T*sp*3,rol:0,hd:1.3},z)}}
function draw(dt){const F={t:T,s:S.me.s,hl:[0,0,.05,1],rol:0,refl:q>0,bl:BL,sh:SH,rageC:[1.0,.05,.02],ofov:.7,lens:1,flash:S.flash,shock:S.shock,grey:S.grey,rageV:0,fl:[0,0,0]};const list=[];const add=(c,z)=>{list.push({c,z,d:Math.hypot(c.x-CE[0],z-CE[2])})};
 const sk=S.shake,j=()=>(Math.random()-.5)*sk;let cockpit=false;
 if(st=='menu'||st=='load'){const a=.42+Math.sin(T*.11)*.16;F.eye=[4.9+Math.sin(T*.09)*1.0,2.15+Math.sin(T*.13)*.35,8.6];F.yaw=a*.9;F.pit=lay.por?.02:-.05;F.fov=lay.por?.98:.70;F.lens=.6;CE=F.eye;F.hl=[0,0,.05,.8];
  S.L.forEach(L=>L.forEach(c=>add(c,-(c.s-S.me.s))));opp(S.me.s,add);const hc={m:'sedan',x:0,yaw:0,rol:0,k:1,col:HERO,br:S.me.v<1?1:.1,tu:0,sp:S.me.sp,hd:1};add(hc,2.4);let z=8.4;for(let i=0;i<3;i++){add({m:['suv','taxi','compact'][i],x:-LX,yaw:0,rol:0,k:1,col:[COL[1],VC.taxi,VC.compact][i],br:.3,tu:0,sp:S.me.sp,hd:1},2+i*6.4-1)}}
 else if(S.fly){const f=S.fly,c=f.c,u=cl(f.t/f.T);
  if(f.ph==0&&f.t<.62){ // still inside my car: they go up and over
   cockpit=true;const k=f.t/.62;c.y=.15+k*k*8.5;c.pitch=-k*2.3;c.rol=f.r*.12*k;c.sq=Math.max(0,.4-f.t*3);F.eye=[j()*.12,1.6+j()*.12,3.4];F.yaw=0;F.pit=-.115+k*.32;F.fov=lay.fov;CE=F.eye;S.L.forEach(L=>L.forEach(o=>add(o,-(o.s-S.me.s))));opp(S.me.s,add);add(c,-f.s0+k*k*1.6)}
  else{let z0=mix(3,f.D,1-Math.pow(1-u,1.25)),y=f.D*.085*(f.fin?.9:1.15)*4*u*(1-u)+(1-u)*3;c.x=mix(0,f.fin?0:0,u);if(f.ph==0){c.y=Math.max(0,y);c.pitch=-2.3-f.t*f.r;c.rol=f.t*f.r*.55;c.yaw=f.t*.6;c.sq=0}else{const b=f.t-f.T;c.y=Math.abs(Math.sin(b*6.2))*Math.exp(-b*3.6)*1.7;c.pitch=Math.sin(b*9)*.25*Math.exp(-b*3);c.rol=Math.sin(b*8)*.18*Math.exp(-b*3);c.yaw=.35*Math.exp(-b*2);c.sq=.38*Math.exp(-b*7)*Math.cos(b*16);z0=f.D}
   F.s=S.me.s-z0;const big=Math.max(1,(M(c.m).zr-M(c.m).zf)/4.8);const lnd=f.ph?1:u>.5?ez(cl(1-c.y/9)):0,up=f.ph?ez(cl((f.t-f.T)*1.4)):0;const far=(f.fin?mix(9,15,ez(u)):9)*big;F.eye=[mix(1.7,2.7,lnd)+j()*.3,Math.max(1.0,mix(c.y+3.4*big,1.9+big*.4-.4,lnd))+j()*.3,mix(far,8.2*(.35+.65*big),lnd)];const tx=c.x,ty=mix(c.y+.1,.9,lnd),tz=0,dx=tx-F.eye[0],dy=ty-F.eye[1],dz=tz-F.eye[2];F.yaw=Math.atan2(-dx,-dz);F.pit=Math.atan2(dy,Math.hypot(dx,dz))+(lay.por?-.02:0);F.rol=Math.sin(f.t*3)*.05*(1-lnd);F.fov=lay.por?1.12:.86;F.hl=[0,0,30,0];F.lens=1.3;F.wind=-z0;CE=F.eye;
   for(let l=0;l<3;l++)for(let n=Math.floor((z0-f.D+1)/7.4)-0;;n++){const zz=f.D-9.0-n*7.4-l*1.7-hh(n,l)*1.4-z0;if(n<0)continue;if(zz<-150)break;if(zz>22)continue;const h=hh(n*3.1,l+5),m=TM[h*10|0];add({m,x:(l-1)*LX,yaw:0,k:1,rol:0,col:m=='taxi'||m=='bus'?VC[m]:COL[hh(n,l+9)*9|0],br:hh(n+Math.floor(T*1.3+h*5),l)>.35?1:.1,tu:0,sp:0,hd:1},zz)}
   opp(S.me.s-z0,add);add(c,0);if(f.fin&&u>.0)F.lens=1.6}}
 else{cockpit=true;const v=S.me.v;F.eye=[j()*.10+Math.sin(T*1.7)*.003*v,1.60+j()*.10+Math.sin(T*9)*.0011*v,3.4];CE=F.eye;{const c=S.V.find(v=>v.st=='try'||v.st=='cut'),t=c?-c.sd*.13*Math.min(1,.35+(c.pp||0))*(c.st=='cut'?Math.max(0,1-c.t):1):0;S.look=(S.look||0)+(t-(S.look||0))*Math.min(1,dt*4)}F.yaw=S.look;F.pit=-.115+S.pit;F.fov=lay.fov+(In.a?.012:0)+(S.br?-.10*ez(cl(S.br.t*2)):0);F.wind=S.me.s;F.rageV=(S.br?.55+.45*S.ch*(S.rage/100):Math.pow(S.rage/100,3)*.35);
  S.L.forEach(L=>L.forEach(c=>add(c,-(c.s-S.me.s))));S.V.forEach(v=>add(v,-(v.s-S.me.s)));opp(S.me.s,add);if(S.br){const b=(S.br.t*2.4%1)<.5;S.br.v.tu=b?2:0}}
 lights(list.slice());const amb=S.V.find(v=>v.m=='van');if(amb&&st=='play'){const k=(T*3%1)<.5;BL.set([amb.x,2.2,-(amb.s-S.me.s),k?-2.2:0],36);F.fl=k?[.02,.05,.34]:[.30,.02,.02]}
 F.world=()=>{G.clearInst();for(const o of list)if(o.z<CE[2]+14)car(o.c,o.z);if(cockpit)G.push('hood',0,0,0,2.4,S.pit*.3,0,0,0,0,HERO)};
 if(cockpit)F.over=()=>over3d(F.ofov);G.frame(F);S.vp=G.VP}
function over3d(fv){const t=Math.tan(fv/2)*2/H,asp=0;const at=(m,px,py,d,sc,yaw=0,pit=0,rol=0,g=0,dz=0,col=[1,1,1])=>G.push(m,0,(px-W/2)*t*d,-(py-H/2)*t*d,-d-dz,yaw,pit,rol,0,0,col,0,0,0,0,0,g,sc);
 const l=lay,wsc=l.wr*t*.95/.185;const kd=Math.max(.87,W/H*.62),dd=1/(1-.4*Math.min(kd,1.9));at('dash',W/2,H-l.ch*.98,dd,kd*dd);
 const st_=Math.sin(T*1.3)*.012+(S.shake?(Math.random()-.5)*.06*S.shake:0);at('swheel',l.wx,l.wy,.95,wsc,0,-.22,st_);const pr=In.h?.010+S.ch*.012:0;at('hornpad',l.wx,l.wy,.95,wsc*(1+(S.br&&!In.h?.05*Math.sin(T*14):0)),0,-.22,st_,S.br?.25+.35*Math.abs(Math.sin(T*9))+S.ch*.8:S.rage/100*.18,pr);
 const ps=l.ps*t*.72;at('pbrake',l.bx,l.py+(In.b?5:0),.72,ps/.132*(In.b?.95:1),0,-.30-In.b*.30);at('paccel',l.ax,l.py-l.ch*.04+(In.a?5:0),.72,ps/.132*(In.a?.95:1),0,-.30-In.a*.32);
 const px=l.por?W*.115:Math.max(64,W/2-l.ch*2.35),py=H-l.ch*.955,s=(l.por?.92:1.0)*(l.ch*t*.80*.60/.085),r=S.rage/100,hp=.056*s;const d=S.dog,buzz=r>.7?(Math.random()-.5)*.05*(r-.6)*4:0;at('pupbody',px,py,.80,s,.32,0,0,Math.pow(r,2)*.10);const o=['puphead',S.br||r>.55||st=='over'?'pupmad':'pupcalm'];for(const n of o)G.push(n,0,(px-W/2)*t*.8,-(py-H/2)*t*.8+hp,-.80,.32+buzz,cl(d.p*.10,-.5,.5),cl(d.r*.10,-.4,.4)+buzz,0,0,[1,1,1],0,0,0,0,0,n=='puphead'?Math.pow(r,1.6)*.42:0,s)}
const proj=(x,y,z)=>{const v=S.vp,w=v[3]*x+v[7]*y+v[11]*z+v[15];if(w<.1)return null;return[((v[0]*x+v[4]*y+v[8]*z+v[12])/w*.5+.5)*W,(-(v[1]*x+v[5]*y+v[9]*z+v[13])/w*.5+.5)*H,w]};
const clock=m=>{const t=18*60+4+m;return`${(t/60|0)}:${String(t%60|0).padStart(2,'0')}`};
const btns=[];const hit=(id,x,y,w,h)=>btns.push({id,x,y,w,h});
function ui(){const u=lay.u,top=10*u+(lay.por?6:0);btns.length=0;const X=U.text;
 if(st=='menu'){const y=H*(lay.por?.17:.20);U.shape(2,W/2,y+30*u,W*1.5,330*u,[.05,.02,.10],.62);X('끼어들기',W/2,y,66*u,{ol:7*u,c:'#fff',sh:5*u,rot:-.035});X('절대 안 돼',W/2,y+76*u,66*u,{ol:7*u,c:'#ff4a2b',sh:5*u,rot:-.035});X('퇴근길 분노 방어전',W/2,y+136*u,20*u,{ol:3*u,c:'#ffe25a'});
  const by=H-86*u;U.button('시동 걸기',W/2,by,230*u,62*u,28*u,{dn:Math.sin(T*4)*.5+.5});if(best.km)X(`최고 기록  ${best.b}대 방어 · ${best.km}km`,W/2,by-54*u,16*u,{ol:3*u});snd(u,top);return}
 if(st=='play'||st=='fly'&&S.fly.ph==0&&S.fly.t<.62){
  // dashcam overlay
  const rec=(T%1)<.6;if(rec)U.shape(0,18*u,top+12*u,11*u,11*u,[1,.12,.1],1,5.5*u);X('REC',29*u,top+12*u,14*u,{al:0,ol:2*u});X(`2026-12-23  ${clock(S.t*.95+S.delay)}`,64*u,top+12*u,14*u,{al:0,ol:2*u});X(`${String(Math.round(S.me.v*3.6)).padStart(2,'0')} km/h`,12*u,top+33*u,20*u,{al:0,ol:2.5*u});
  // way home
  const p=cl(S.me.s/TRIP),bw=W-24*u-(lay.por?0:W*.4),bx=W/2,by=top+60*u;U.shape(0,bx,by,bw,9*u,[.05,.03,.09],.62,4.5*u);U.shape(0,bx-bw/2+bw*p/2,by,Math.max(9*u,bw*p),9*u,[1,.80,.25],1,4.5*u);X(`집까지 ${(KM*(1-p)).toFixed(1)}km`,bx+bw/2,by-17*u,15*u,{al:1,ol:2.5*u});
  for(let i=0;i<3;i++)U.img(U.make('cone'+(i<S.strike),24*u,24*u,g=>{g.scale(u,u);g.lineCap='round';g.lineWidth=i<S.strike?5:4;g.strokeStyle='rgba(8,6,14,.8)';const d=()=>{g.beginPath();if(i<S.strike){g.moveTo(5,5);g.lineTo(19,19);g.moveTo(19,5);g.lineTo(5,19)}else g.arc(12,12,6.5,0,7);g.stroke()};g.lineWidth+=3;d();g.lineWidth-=3;g.strokeStyle=i<S.strike?'#ff4330':'rgba(255,255,255,.8)';d()}),W-(74-i*25)*u,by+22*u);X('뚫림',W-94*u,by+22*u,13*u,{al:1,ol:2*u});
  // gap meter on the road
  const v=S.V.find(v=>v.st=='try');if(!S.br&&!S.fly&&S.gap<14){const c=S.gap<.95?'#ff5a3c':v&&S.gap>VT[v.m].need?(v.m=='van'?'#7dffb0':'#ff3b3b'):S.gap<1.8?'#ffd23e':'#d8e2ff',a=proj(0,.0,-Math.max(.2,S.gap/2));const gy=lay.por?H-lay.ch-24*u:lay.wy-lay.wr-46*u;X(S.gap<9.95?`${S.gap.toFixed(1)}m`:'멀다!',W/2,gy,(S.gap<.95?27:23)*u,{c,ol:4*u,sc:S.gap<.95?1+.06*Math.sin(T*18):1});if(S.gap<.95)X('초근접! 분노 충전 x2',W/2,gy-25*u,14*u,{c:'#ffb59f',ol:3*u});else if(S.gap>4.5&&!(S.hold>0))X('벌어졌다! 붙어!',W/2,gy-25*u,16*u,{c:'#ffb59f',ol:3*u})}
  for(const v of S.V){const z=-(v.s-S.me.s),m=M(v.m);if(v.st=='try'){const sx=v.sd>0?W-46*u:46*u,sy=H*(lay.por?.30:.27),a=v.m=='van'?[.4,.75,1]:[1,.30,.18];
    U.shape(1,sx,sy,74*u,74*u,[.05,.03,.08],.7,9*u,1,1);U.shape(1,sx,sy,74*u,74*u,a,1,9*u,v.m=='van'?1-cl(v.t/VT.van.pt):cl(v.p),1);X(v.m=='van'?'양보':v.p>.55?'위험':'버텨',sx,sy-5*u,18*u,{ol:3*u,c:v.p>.55&&v.m!='van'?'#ff7a5c':'#fff',sc:v.p>.55?1+.1*Math.sin(T*20):1});if(v.m!='van')X(`${Math.max(0,v.pt).toFixed(1)}초`,sx,sy+14*u,13*u,{ol:2.5*u,c:'#ffe9b0'});X(VT[v.m].nm,cl(sx,U.tw(VT[v.m].nm,14*u)/2+8*u,W-U.tw(VT[v.m].nm,14*u)/2-8*u),sy+50*u,14*u,{ol:3*u})}
   if(v.say>0&&v.line){const f=proj(v.x-v.sd*.3,m.yt+.12,z+m.zf*.35);const s=15*u,hw=U.tw(v.line,s)/2+s;const bx=f?cl(f[0],hw+6,W-hw-6):v.sd>0?W-hw-6:hw+6,byy=f?cl(f[1],H*(lay.por?.42:.49),H*.52):H*.5;U.bubble(v.line,bx,byy,s,{sc:Math.min(1,v.say*5,1)})}}
  // rage gauge around the wheel
  const R=lay.wr*2+26*u,r=S.rage/100;U.shape(1,lay.wx,lay.wy,R,R,[.05,.02,.07],.72,11*u,1,.55);U.shape(1,lay.wx,lay.wy,R,R,[1,mix(.78,.10,r),mix(.18,.06,r)],1,11*u,S.br&&In.h?r*(1-S.ch):r,.55);X(r>=.995?'분노 MAX':`분노 ${S.rage|0}`,lay.wx,lay.wy-R/2-9*u,(r>=.995?18:15)*u,{ol:3*u,c:r>.6?'#ff9a7a':'#ffe9c9',sc:r>=.995?1+.08*Math.sin(T*16):1});
  const la=tut||S.t<9?1:.55;X('브레이크',lay.bx,H-13*u,14*u,{ol:3*u,a:la});X('엑셀',lay.ax,H-13*u,14*u,{ol:3*u,a:la});
  if(S.t<7.5&&!S.br&&S.wi<2){const a=cl(S.t*2)*cl((7.5-S.t)*2);U.bubble(S.t<3.8?'앞차에 바짝 붙어서\n끼어들 틈을 주지 마!':'붙을수록 분노가 쌓인다\n박으면 끝!',W/2,H*.50,18*u,{a})}
  if(S.br){const b=S.br,c=b.v,f=proj(0,M(c.m).yt+.1,-(c.s-S.me.s));if(f)U.bubble(b.fin?'ㅋㅋㅋ 느림보들~':VT[c.m].th,W/2,cl(f[1],H*.26,H*.46),19*u,{sc:Math.min(1,b.t*6)});const y=H-lay.ch-46*u;X(In.h?(S.ch>=1?'지금 놔!!':'모으는 중…'):'경적 꾹 → 놓기!',W/2,y,(In.h&&S.ch>=1?38:30)*u,{ol:5*u,c:In.h?'#ffe25a':'#fff',sc:1+.05*Math.sin(T*15)});U.shape(0,W/2,y+27*u,190*u,8*u,[.05,.03,.08],.7,4*u);U.shape(0,W/2,y+27*u,190*u*cl(1-b.t/b.w),8*u,[1,.35,.2],1,4*u);if(In.h){const g=180*u+S.ch*120*u;U.shape(2,lay.wx,lay.wy,g,g,[1,.35,.08],.35+.5*S.ch)}}
  snd(u,top)}
 if(st=='fly'&&!(S.fly.ph==0&&S.fly.t<.62)){const f=S.fly,k=f.ph?f.km:f.km*cl((f.t-.3)/(f.T-.3));U.shape(0,W/2,0,W*1.2,H*.15,[0,0,0],.9);U.shape(0,W/2,H,W*1.2,H*.15,[0,0,0],.9);const s=(f.ph?1+.35*Math.exp(-(f.t-f.T)*9):1);X(`${k.toFixed(1)}km`,W/2,H*.215,74*u,{ol:8*u,c:'#ffe25a',sc:s,sh:5*u});X(f.fin?(f.ph?'지평선 너머로 보냈다':'모은 분노 전부 방출!!'):(f.ph?'맨 뒷줄로 보냈다!':'뒤로 뒤로 뒤로…'),W/2,H*.215+58*u,24*u,{ol:4*u});if(f.ph&&f.t-f.T>.35){const p=proj(0,M(f.c.m).yt+.25,0);if(p)U.bubble(f.fin?'…여기 부산이에요?':'…여기가 어디야',cl(p[0],100*u,W-100*u),Math.max(p[1],H*.36),19*u,{})}}
 for(const p of S.pops){const a=cl((p.d-p.l)*4),s=1+.5*Math.exp(-p.l*14);if(st=='play')X(p.t,W/2,H*p.y-p.l*8*u,Math.min(p.s*u,W*.9/U.tw(p.t,100)*100),{ol:5*u,c:p.c||'#fff',a,sc:s})}
 if(st=='over')endCard(u,{crash:['접촉사고!','앞차 아저씨가 내리고 있어요','#ff5a3c'],strike:['세 대나 뚫렸다','호구 소문이 도로 전체에 퍼졌어요','#ffb02a'],amb:['구급차를 막다니!','그건 분노가 아니라 민폐예요','#6fc3ff']}[S.over]);
 if(st=='end')endCard(u,null)}
function snd(u,top){const x=W-22*u,y=top+14*u;U.img(U.make('snd'+A.on,26*u,26*u,g=>{g.scale(u,u);for(const[w,c]of[[5,'rgba(8,6,14,.75)'],[2.2,'#fff']]){g.strokeStyle=g.fillStyle=c;g.lineWidth=w;g.lineCap=g.lineJoin='round';g.beginPath();g.moveTo(4,10);g.lineTo(8,10);g.lineTo(13,5);g.lineTo(13,21);g.lineTo(8,16);g.lineTo(4,16);g.closePath();g.stroke();g.fill();g.beginPath();if(A.on){g.arc(13,13,5,-.8,.8);g.moveTo(19.3,6.7);g.arc(13,13,9,-.8,.8)}else{g.moveTo(17,10);g.lineTo(23,16);g.moveTo(23,10);g.lineTo(17,16)}g.stroke()}}),x,y);hit('snd',x,y,48*u,44*u)}
function endCard(u,o){const a=cl((tS-.5)*3);if(a<=0)return;U.shape(0,W/2,H/2,W*1.3,H*1.3,[.03,.01,.06],.66*a);const w=Math.min(W-28*u,350*u),win=!o,mins=clock(S.t*.95+S.delay),h=(win?404:330)*u,cy=H*.44+(1-ez(a))*60*u;
 const save_=3-Math.min(2,S.strike),rows=[['막아낸 끼어들기',`${S.block}대`],['뚫린 횟수',`${S.strike}번`],['뒤로 보낸 거리',`${S.km.toFixed(1)}km`],win?['집 도착',mins]:['집까지 남은 거리',`${(KM*(1-cl(S.me.s/TRIP))).toFixed(1)}km`]];
 const e=U.make('end'+st+S.t+w,w+10,h+14,g=>{g.translate(5,4);g.fillStyle='rgba(0,0,0,.45)';g.beginPath();g.roundRect(0,7,w,h,18*u);g.fill();g.fillStyle='#f7f1e4';g.beginPath();g.roundRect(0,0,w,h,18*u);g.fill();g.save();g.clip();g.fillStyle='#231a35';g.fillRect(0,0,w,(win?62:104)*u);g.restore();g.textBaseline='middle';g.fillStyle='#fff';if(win){g.font=U.F(26*u);g.fillText('오늘의 퇴근 기록',20*u,32*u)}else{g.fillStyle=o[2];g.font=U.F(36*u);g.fillText(o[0],20*u,40*u);g.fillStyle='#d9cfe8';g.font=U.F(15*u);g.fillText(o[1],20*u,78*u)}
  rows.forEach((r,i)=>{const y=(win?96:140)*u+i*41*u;g.fillStyle='#6b6076';g.font=U.F(17*u);g.textAlign='left';g.fillText(r[0],20*u,y);g.fillStyle='#231a35';g.font=U.F(25*u);g.textAlign='right';g.fillText(r[1],w-20*u,y);g.strokeStyle='#ddd2bf';g.lineWidth=1.5*u;g.beginPath();g.moveTo(20*u,y+20*u);g.lineTo(w-20*u,y+20*u);g.stroke()});g.textAlign='center';
  if(win){g.fillStyle='#6b6076';g.font=U.F(16*u);g.fillText('그렇게 싸워서 단축한 시간',w/2,272*u);g.fillStyle='#d82a18';g.font=U.F(46*u);g.fillText(`${save_}분`,w/2,316*u)}});U.img(e,W/2,cy,a);
 if(win){const t=tS-2.4;if(t>0){if(!S.stp){S.stp=1;A.fx('stamp');A.stopMusic();A.sting('sad');S.shake=.6}const s=1+1.6*Math.exp(-t*12);U.img(U.make('stamp',270*u,64*u,g=>{g.strokeStyle='#d82a18';g.fillStyle='rgba(247,241,228,.94)';g.lineWidth=5*u;g.beginPath();g.roundRect(4*u,4*u,262*u,56*u,10*u);g.fill();g.stroke();g.fillStyle='#d82a18';g.font=U.F(33*u);g.textAlign='center';g.textBaseline='middle';g.fillText('주차 자리 없음',135*u,34*u)}),W/2,cy+h*.5-32*u,cl(t*8),s,-.07)}}
 if(tS>(win?3.4:1.3)){const by=cy+h/2+58*u;U.button(win?'한 번 더 퇴근하기':'다시 출발',W/2,by,240*u,60*u,25*u);hit('again',W/2,by,260*u,80*u)}}
// ------------------------------------------------ loop + input
function tick(dt){T+=dt;tS+=dt;S.shake=Math.max(0,S.shake-dt*2.6*(.4+S.shake));S.flash=Math.max(0,S.flash-dt*3.2);if(S.shock[2]>0){S.shock[2]+=dt*1.5;if(S.shock[2]>1)S.shock[2]=0}for(const p of S.pops)p.l+=dt;S.pops=S.pops.filter(p=>p.l<p.d);
 S.grey+=((st=='over'?.75:0)-S.grey)*Math.min(1,dt*4);
 if(st=='menu')step(dt);
 else if(st=='play'){S.ts+=((S.br?.38:1)-S.ts)*Math.min(1,dt*10);if(In.h&&S.br){S.ch=Math.min(1,S.ch+dt/.85);A.hornBend(S.ch);S.shake=Math.max(S.shake,S.ch*.35);S.hk+=dt;if(S.hk>1.9)hornUp()}step(dt*S.ts)}
 else if(st=='fly'){const f=S.fly;f.t+=dt;if(f.ph==0&&f.t>=f.T){f.ph=1;A.fx('thud',1);S.shake=1.2;if(f.fin)A.fx('twinkle')}if(f.ph&&!f.b2&&f.t-f.T>.5){f.b2=1;A.fx('thud',.5);S.shake=.5}if(f.t>f.T+(f.fin?2.4:1.25))endFly()}
 A.engine(S.me.v,In.a?1:0,st=='play'||st=='menu')}
let last=0,ft=16,fn=0;function loop(t){requestAnimationFrame(loop);if(document.hidden)return;const raw=t-last;last=t;const dt=Math.min(.05,raw/1000);if(raw<200){ft+=(raw-ft)*.04;if(++fn>100&&ft>27&&!window.TEST){fn=0;if(rs>.72)rs-=.15;else if(q>0){q--;rs=1}else return go(dt);ft=16;layout()}}go(dt)}
function go(dt){tick(dt);draw(dt);U.begin(W,H,dpr);ui();U.end()}
const P=new Map();function sync(){let a=0,b=0,h=0;for(const p of P.values()){if(p.z=='a')a=1;if(p.z=='b')b=1;if(p.z=='h')h=1}In.a=a||K.a?1:0;In.b=b||K.b?1:0;(h||K.h)?hornDown():hornUp()}
const K={a:0,b:0,h:0};const zone=(x,y)=>{if(Math.hypot(x-lay.wx,y-lay.wy)<lay.wr*1.08||S.br&&Math.abs(x-W/2)<W*.3&&y>H*.5)return'h';return x<W/2?'b':'a'};
function press(x,y){A.start();const b=btns.find(b=>Math.abs(x-b.x)<b.w/2&&Math.abs(y-b.y)<b.h/2);if(b){if(b.id=='snd')A.toggle();if(b.id=='again'){A.fx('ui');A.music('bgm');begin()}return null}
 if(st=='menu'){A.music('bgm');begin();return null}if(st=='fly'){if(S.fly.ph&&S.fly.t>S.fly.T+.5)endFly();return null}if(st=='play')return zone(x,y);return null}
cv.addEventListener('pointerdown',e=>{e.preventDefault();try{cv.setPointerCapture(e.pointerId)}catch(_){}const z=press(e.clientX,e.clientY);if(z){P.set(e.pointerId,{z});sync()}});
cv.addEventListener('pointermove',e=>{const p=P.get(e.pointerId);if(p&&p.z!='h'&&st=='play'){const z=e.clientX<W/2?'b':'a';if(z!=p.z&&Math.abs(e.clientX-W/2)>24){p.z=z;sync()}}});
for(const n of['pointerup','pointercancel'])cv.addEventListener(n,e=>{if(P.delete(e.pointerId))sync()});
cv.addEventListener('contextmenu',e=>e.preventDefault());cv.addEventListener('touchstart',e=>e.preventDefault(),{passive:false});
const KM_={ArrowUp:'a',ArrowRight:'a',KeyW:'a',KeyD:'a',ArrowDown:'b',ArrowLeft:'b',KeyS:'b',KeyA:'b',Space:'h'};
addEventListener('keydown',e=>{const k=KM_[e.code];if(e.code=='KeyM')A.toggle();if(!k&&e.code!='Enter')return;e.preventDefault();if(e.repeat)return;A.start();if(st!='play'){const ag=btns.find(b=>b.id=='again');if(st=='menu')press(1,1);else if(ag)press(ag.x,ag.y);else if(st=='fly')press(1,1);return}if(k){K[k]=1;sync()}});
addEventListener('keyup',e=>{const k=KM_[e.code];if(k){K[k]=0;sync()}});
addEventListener('blur',()=>{K.a=K.b=K.h=0;P.clear();if(S)sync()});addEventListener('resize',()=>{if(G.R)layout()});document.addEventListener('visibilitychange',()=>A.pause(document.hidden));
// loading screen is drawn in the canvas too
async function boot(){const F=new FontFace('KR',`url(${FONT})`,{weight:'900'});try{await F.load();document.fonts.add(F)}catch(e){}
 if(!G.init(cv)){document.title='WebGL2 필요';const x=cv.getContext('2d');cv.width=innerWidth;cv.height=innerHeight;if(x){x.fillStyle='#fff';x.font='20px sans-serif';x.fillText('이 브라우저는 3D 화면을 지원하지 않아요',20,60)}return}
 U.init();const bar=p=>{W=innerWidth;H=innerHeight;dpr=Math.min(devicePixelRatio||1,2);if(cv.width!=(W*dpr|0)){cv.width=W*dpr|0;cv.height=H*dpr|0}const gl=G.gl;gl.bindFramebuffer(gl.FRAMEBUFFER,null);gl.viewport(0,0,cv.width,cv.height);gl.clearColor(.07,.045,.13,1);gl.clear(gl.COLOR_BUFFER_BIT);U.begin(W,H,dpr);U.text('퇴근 준비 중…',W/2,H/2-24,20);U.shape(0,W/2,H/2+10,200,8,[1,1,1],.15,4);U.shape(0,W/2-100+100*p,H/2+10,Math.max(8,200*p),8,[1,.4,.2],1,4);U.end()};bar(.05);
 q=/Mobi|Android|iPhone|iPad/.test(navigator.userAgent)||navigator.maxTouchPoints>2?1:2;if(window.TEST?.q!=null)q=TEST.q;
 await G.loadModels(p=>bar(.05+p*.85));G.initWorld();reset(true);st='menu';A.want='bgm';layout();if(!window.TEST)requestAnimationFrame(t=>{last=t;loop(t)})}
// test hooks
window.game={get S(){return S},get st(){return st},set st(v){st=v},In,tick,go,begin,press,hornDown,hornUp,launch,spawn,gameover,ending,reset,layout,
 bot(sk=1){if(st!='play')return;const v=S.V.find(v=>v.st=='try'),L=S.L[1][0];if(S.br){if(!In.h){if(S.br.t>.35)hornDown()}else if(S.ch>=1)hornUp();return}if(In.h)hornUp();const tg=v&&v.m=='van'?5.4:sk;const rel=S.me.v-L.v,stop=rel>0?rel*rel/9:0;const e=S.gap-stop*1.1-tg-rel*.18;In.b=e<-.12&&rel>-.4||S.gap<.45&&rel>-.2?1:0;In.a=!In.b&&e>.12?1:0}};
window.ready=boot();
