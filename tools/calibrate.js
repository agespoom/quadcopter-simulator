// Published data -> physical parameters. What is not published is estimated, then tuned until the simulated drone matches.
// To add a drone, append a row to L, run this script and paste its line into MODELS in js/engine.js.
const fs=require('fs'),RHO=1.225,G=9.80665;
const L=[
//key,name,group,form,m,wb,D,B,cells,Ah,hover,v,tiltV,tilt,climb,rate,kp,ka,Jr,TW,KV,pay,av,Ct,J0,dim,h,cam,tough,nogps,est
['m350','DJI Matrice 350 RTK','survey','heavy',6.47,.895,.533,2,12,11.76,50,23,28,30,6,150,10,4,7e-4,2.4,0,2.73,18,.11,.85,[.81,.67,.43],.27,-10,4,0,'hover, motors'],
['m4e','DJI Matrice 4E','survey','fold',1.219,.4388,.274,2,4,6.741,42,21,31.5,35,10,200,15,6,5e-5,2.7,0,.2,10,.11,.85,[.307,.3875,.1495],.075,-10,5,0,'motors'],
['m3e','DJI Mavic 3 Enterprise','survey','fold',.915,.3801,.239,2,4,5,38,21,31.5,35,8,200,16,6,3.2e-5,2.7,0,.135,9,.11,.85,[.3475,.283,.1077],.055,-10,5,0,'motors'],
['p4r','DJI Phantom 4 RTK','survey','shell',1.391,.35,.239,2,4,5.87,28,16.1,31.5,35,6,150,16,6,4e-5,2.3,0,.15,9,.11,.85,[.29,.29,.196],.13,-10,5,0,'hover, motors'],
['mini4','DJI Mini 4 Pro','mini','fold',.249,.247,.152,2,2,2.59,30,16,31.5,35,5,200,20,7,3e-6,2.4,0,.04,4,.11,.85,[.298,.373,.101],.035,-10,5,0,'wheelbase, props, motors'],
['neo','DJI Neo','mini','guard',.135,.115,.0508,3,2,1.435,18,16,42,45,3,350,24,8,1.6e-7,2.6,0,.02,2,.15,.95,[.13,.157,.0485],.022,-5,8,0,'wheelbase, motors'],
['tello','Ryze Tello','mini','guard',.08,.115,.0762,2,1,1.1,11.5,8,23,25,2,200,20,7,2.4e-7,1.9,0,.02,1,.11,.85,[.098,.0925,.041],.02,-5,8,1,'wheelbase, hover, motors'],
['avata2','DJI Avata 2','fpv','duct',.377,.15,.07566,3,4,2.15,21,27,62,40,9,500,24,8,9e-7,4,0,.05,4,.15,1.1,[.185,.212,.064],.03,10,8,0,'wheelbase, motors'],
['naz5','iFlight Nazgul Evoque F5','fpv','frame',.695,.225,.13,3,6,1.4,8,52.8,76,55,12,650,28,9,6.5e-6,0,1750,.4,4,.165,1.45,[.19,.136,.036],.028,30,7,0,'resistance'],
['met75','BETAFPV Meteor75 Pro','micro','whoop',.0453,.0808,.045,3,1,.55,6.5,15,60,45,5,600,32,10,4e-8,0,22000,.01,.6,.17,1.1,[.105,.105,.045],.014,25,10,1,'speed'],
['met65','BETAFPV Meteor65 Pro','micro','whoop',.031,.066,.035,3,1,.3,4.5,12,58,45,4,600,32,10,1.7e-8,0,19500,.006,.6,.19,1.1,[.082,.082,.04],.012,25,10,1,'battWeight, speed'],
['cf21','Bitcraze Crazyflie 2.1','micro','board',.027,.092,.045,2,1,.25,7,5,20,25,1.5,250,22,8,4.5e-8,2,0,.015,.4,.12,.85,[.092,.092,.029],.012,-5,9,1,'props, speed, motors']];
const M={};
for(const [k,name,g,form,m,wb,D,B,cells,Ah,hov,v,tv,tilt,climb,rate,kp,ka,Jr,TW,KV,pay,av,Ct,J0,dim,h,cam,tough,nogps,est] of L){
 const V=cells*3.8,A=wb/2,nh=Math.sqrt(m*G/4/(Ct*RHO*D**4)),Ia=av/V,Ih=Ah*60/hov; // mean hover current from the published endurance
 const Pel=(Ih-Ia)*V, lossRb=0; let Cp=.05,Kt,R,I0,Imax,w;
 for(let i=0;i<60;i++){const kQ=RHO*Cp/(2*Math.PI)*D**5/(4*Math.PI**2),kT=RHO*Ct*D**4/(4*Math.PI**2);
  if(KV){Kt=60/(2*Math.PI*KV);w=.68*V/Kt}else{w=Math.sqrt(TW*m*G/4/kT);Kt=.78*V/w}
  const Ci=.798*Ct**1.5,cap=Ci/(B===3?.5:.55);if(i<59&&Cp>cap)Cp=cap;I0=i?I0:.05*Ih/4;const Im=kQ*w*w/Kt+I0;R=(V-Kt*w)/Im;Imax=1.35*Im;
  const wh=2*Math.PI*nh,ih=kQ*wh*wh/Kt+I0,P=4*(Kt*wh+R*ih)*ih;const k=Math.max(.8,Math.min(1.25,(Pel/P)**.7));if(Cp>=cap*.999&&k>1)I0*=k;else if(I0>.051*Ih/4&&k<1)I0*=k;else Cp*=k}
 M[k]={name,group:g,form,m,arm:A,h,I:k==='cf21'?[1.4e-5,1.44e-5,2.17e-5]:[.25*m*A*A,.28*m*A*A,.45*m*A*A],D,Ct,Cp,B,KV:30/Math.PI/Kt,R,I0,Imax,Jr,J0,cells,Ah,Rb:.025*V/Ih,Ia,ch:.1,CdA:[1,1.15,1.8].map(x=>x*.012*m),vmax:v,climb,tilt,rate,kp,ka,pay,dim,cam,tough,hover:hov,nogps:!!nogps,est:est.split(', '),_tv:tv};
}
const r=x=>+x.toPrecision(4),clean=()=>{for(const p of Object.values(M))for(const a in p)if(typeof p[a]==='number')p[a]=r(p[a]);else if(['I','CdA'].includes(a))p[a]=p[a].map(r)};
clean();module.exports=M;
if(require.main===module){
 const E=require('../js/engine.js');for(const k in E.MODELS)delete E.MODELS[k];Object.assign(E.MODELS,M);
 for(const k in M){const p=M[k],vt=p.vmax; // tune the drag: at the published top speed the tilt must be the expected one
  const speed=c=>{const o=E.MODELS[k];o.CdA=[c,1.15*c,1.8*c];const sv=[o.tilt,o.climb];o.tilt=p._tv;const q=new E.Quad(k);q.reset([0,0,300],0,true);const P=new E.Pilot(q);P.mode='angle';P.stick.pitch=1;for(let i=0;i<14000;i++)q.step(P.step(.001));[o.tilt]=sv;return q.s[2]<100||q.crash?-1:q.s[3]};
  let lo=1e-6,hi=.2;const s0=speed(1e-6);if(s0<vt*1.15){p.ch=.015}
  const s1=speed(1e-6);for(let i=0;i<14;i++){const c=Math.sqrt(lo*hi);speed(c)>vt?lo=c:hi=c}const c=Math.sqrt(lo*hi),s=speed(c);p.CdA=[r(c),r(1.15*c),r(1.8*c)];
  console.log(k.padEnd(7),'KV',p.KV,'R',p.R,'Imax',p.Imax,'Cp',p.Cp,'Ct',p.Ct,'CdA',p.CdA[0],'ch',p.ch,'no-drag speed',s0.toFixed(1),s1.toFixed(1),'v',s.toFixed(1),'/',vt)}
 const GPS={neo:8,avata2:16,naz5:20,met75:8,met65:7}; // speed limit in GPS mode, where lower than the top speed
 for(const k in M){const p=M[k];delete p._tv;p.top=p.vmax;p.vmax=GPS[k]||p.vmax}
 fs.writeFileSync(__dirname+'/models.json',JSON.stringify(M).replace(/},"/g,'},\n"'));console.log('tools/models.json');
}
