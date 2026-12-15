// Foliage forms traced to the habit in V09 00:13, 01:44, 02:16, 02:31–46
// and 03:26–29. The measurements here are local proportions of a unit plant.
// The same stem, blade, tear and flower positions survive changes of detail.
const cornerBloomForms={};
globalThis.buildBotany=function({T,V,unit,primitives,sway,refine=true}){
 const pi=Math.PI,tau=pi*2,{sin,cos,pow,abs,sqrt,max,min}=Math;
 const bell=t=>max(0,sin(pi*t)),phi=pi*(3-sqrt(5));
 const axis=V(0,1,0);
 const forms={},group={},motionForms=new WeakMap();
 const motionKinds=new Set(['spray','eucalypt','strap','grass','leaf','bloomCap']);
 function frame(n){
  const x=(abs(n.y)<.97?axis:V(0,0,1)).clone().cross(n).normalize(),z=n.clone().cross(x);
  return a=>x.clone().multiplyScalar(cos(a)).addScaledVector(z,sin(a));
 }
 function make(key,form,lod,draw,motion=false){
  const pos=[],rgb=[],uv=[],ix=[],smooth=[];
  // Average the two tangent directions along each parametric patch only.
  // Unlike triangle area weighting this doesn't favour alternating diagonals
  // or drag the tiny tip normals around with the large basal triangles.
  function smoothSheet(start,cols,rows){
   const stride=cols+1;
   for(let y=0;y<=rows;y++)for(let x=0;x<=cols;x++){
    const i=start+y*stride+x;
    const tangent=(before,after)=>V().fromArray(pos,after*3).sub(V().fromArray(pos,before*3));
    const u=tangent(x?i-1:i,x<cols?i+1:i);
    const v=tangent(y?i-stride:i,y<rows?i+stride:i);
    const n=u.cross(v);
    if(n.lengthSq()>1e-16)smooth.push(i,n.normalize());
   }
  }
  function point(p,t,u=.23,v=.27){
   pos.push(p.x,p.y,p.z);uv.push(u,v);
   if(Array.isArray(t))rgb.push(...t);else rgb.push(t,t,t);
   return pos.length/3-1
  }
  // Rectangular patches work for folded leaves, radial petals and flower tubes.
  // Ring and surface shade values are linear reflectance multipliers.
  function sheet(cols,rows,sample,cut){
   // For blades below the ordinary far threshold, sample the same 3D
   // curves with fewer cross sections. Every blade and stem stays in place.
   if(motion){
    if(key==='strap'||key==='leaf'){
     cols=1;rows=key==='strap'?5:4;
    }else if(key==='grass'){
     const start=point(...sample(0,0),0,0);
     point(...sample(1,0),1,0);
     point(...sample(0,.55),0,.55);point(...sample(1,.55),1,.55);
     point(...sample(.5,1),.5,1);
     ix.push(start,start+1,start+2,start+2,start+1,start+3,start+2,start+3,start+4);
     return start;
    }else if((key==='bloomCap'&&cols===2&&rows===2)||
             ((key==='bloomCap'||key==='spray')&&cols===1&&rows===3)){
     // Keep each floret and each of its petals, including the curved tip.
     const start=point(...sample(.5,0),.5,0);
     for(const v of [.35,.74])for(const u of [0,1])point(...sample(u,v),u,v);
     point(...sample(.5,1),.5,1);
     ix.push(start,start+2,start+1,start+1,start+2,start+3,
             start+3,start+2,start+4,start+3,start+4,start+5);
     return start;
    }
   }
   const start=pos.length/3,step=cols+1;
   for(let j=0;j<=rows;j++){
    for(let i=0;i<=cols;i++){
     const u=i/cols,v=j/rows;
     const [p,t,tx=u,ty=v]=sample(u,v,i,j);
     const k=point(p,t,tx,ty);
     if(i&&j&&!cut?.(i,j)){
      if((i+j)%2)ix.push(k-1-step,k-step,k-1,k-1,k-step,k);
      else ix.push(k-1-step,k-step,k,k-1-step,k,k-1)
     }
    }
   }
   if(refine&&!motion&&['leaf','spray','eucalypt','bloomCap'].includes(key)&&rows>1)smoothSheet(start,cols,rows);
   return start;
  }
  function stalk(a,b,r,s,tone,bend){
   const d=b.clone().sub(a).normalize(),cross=frame(d);
   const layers=lod>0&&bend?3:1,number=lod===2?5:lod===1?3:1;
   sheet(number,layers,(u,v)=>{
    let q=a.clone().lerp(b,v);
    if(bend)q.addScaledVector(bend,bell(v));
    q.addScaledVector(cross(u*(number===1?pi:tau)),r+(s-r)*v);
    return [q,tone,.23,.27]
   })
  }
  draw({sheet,smoothSheet,stalk,point,ix,form,lod,motion});
  const g=unit(new T.BufferGeometry());
  g.setAttribute('position',new T.Float32BufferAttribute(pos,3));
  if(!['umbel','cup'].includes(key))g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));
  g.setAttribute('color',new T.Float32BufferAttribute(rgb,3));g.setIndex(ix);
  g.computeVertexNormals();
  for(let i=0;i<smooth.length;i+=2){
   const n=smooth[i+1];
   g.attributes.normal.setXYZ(smooth[i],n.x,n.y,n.z)
  }
  g.computeBoundingSphere();g.name=key;
  if(!motion&&lod===0&&motionKinds.has(key)){
   const far=make(key,form,0,draw,true);
   // Both resolutions share a conservative bound. Switching during a
   // drag then requires no rescan of every transform in the far batches.
   g.boundingSphere.union(far.boundingSphere);
   far.boundingSphere.copy(g.boundingSphere);
   motionForms.set(g,far);
  }
  return g
 }
 function define(key,flex,count,draw,detail=[0,1,2]){
  sway[key]=flex;
  group[key]=Array.from({length:count},(_,i)=>detail.map(d=>make(key,i,d,draw)));
  forms[key]=count;primitives[key]=group[key][0][0]
 }
 // Explicit variants reuse the parent material, wind and LOD behaviour. Keep
 // them outside the random choices for the other beds and their older photos.
 function variants(key,count,draw){
  return Array.from({length:count},(_,i)=>group[key].push([0,1,2].map(d=>make(key,i,d,draw)))-1);
 }
 // Petioles are narrower than the lamina. The two sides of the leaf roll up
 // around the midrib, then turn towards the light at different angles.
 define('leaf',.59,5,({sheet,form:f,lod:l})=>{
  const round=f===3,slim=f===4,turn=[.31,-.47,.17,-.20,.43][f],arch=[.19,.143,.26,.106,.205][f];
  const rows=[7,18,44][l],cols=[2,5,10][l];
  sheet(cols,rows,(u,v,i,j)=>{
   const a=2*u-1,s=abs(a),t=max(0,(v-.098)/.902),d=bell(t);
   const shape=round?bell(t**1.32)**.46:slim?d**.76:bell(t**.86)**.72;
   const crinkle=sin(t*15.2+f*2.22+a*2.6)*.036+sin(t*24+f*7-a)*.021;
   const notch=l===2&&!round?((j%2)-.5)*(.041+.017*cos(f*7+a*3+t*17)):0;
   const width=.008+.483*shape*(.98+crinkle+(refine?.46:1)*notch+.066*a*sin(t*4+f));
   const tw=turn*(v-.49)*1.8;
   const cross=a*width,fold=shape*(.065*s*s+.044*(refine?sqrt(s*s+.016)-.126:s)-.045*s*s*v+.018*sin(12*v+f+a)*s*s);
   const secondary=cos((v-.173*s+.064*s*s)*tau*8.2+f);
   const ripple=shape*s*(refine?.004*secondary+.023*sin(t*12+f+a*2.1)*s*s:.009*secondary+.046*sin(t*16+f+a*3)*s*s);
   const p=V(.066*sin(f*4+v*2.6)*v+cross*cos(tw)-sin(tw)*fold,v+.017*sin(6*v+f+a)*s*d,
    -arch*bell(v**1.15)+(.068+.112*sin(f*3.6+1))*v**4+cross*sin(tw)+fold+ripple);
   const tone=(.48+.55*v+.055*sin(7*v+f)+.097*s+.024*secondary*s)*(i===cols/2?1.09:1);
   return [p,[tone*(1+.07*v),tone,tone*(.87+.12*s)]]
  })
 });
 // Strap leaves have a longitudinal trough and a supple arc. Place the width
 // in the local moving tangent frame so the curved tips retain their thickness.
 define('strap',.57,6,({sheet,form:f,lod:l})=>{
  const broad=f===5,turn=[-.67,.43,.83,-.34,.24,.43][f],a=[1.68,1.94,2.31,2.69,2.85,2.38][f];
  sheet([2,4,8][l],[9,18,37][l],(u,v)=>{
   const m=u*2-1,s=abs(m),tw=turn*(v**1.37)+.12*sin(5*v+f);
   const w=(.235+.185*bell(v**.84)+.08*v)*(broad?(1-.969*v**16)**.45:(1-.988*v**5)**.62);
   const q=m*w,d=.066*abs(m)**1.32*(1-.86*v)+.016*m*m*sin(v*7+f);
   const bendAngle=a*v,dy=.13*tw*q+d;
   const p=V(q*cos(tw)+turn*.68*v**1.8,
    sin(bendAngle)+dy*sin(bendAngle)+.022*bell(v)*sin(f+v*4),
    (1-cos(bendAngle))/(1-cos(a))*1.19+.1*v-dy*cos(bendAngle));
   const k=.42+.46*sin(pi*.68*v)+.18*v+.087*s;
   const dry=(f===2||f===4)?v**22:.017;
   return [p,[k*(1+.95*dry),k*(1-.24*dry),k*(.90-.48*dry)]]
  })
 });
 // C02 in the uphill photographs. New leaves in the centre form a narrow
 // folded spear. Older ones roll sideways and hang down beyond the arch.
 const bank={};
 function fanLeaf({sheet,form:f,lod:l},broad){
  const turn=[-.44,.76,-.92,.63][f],arc=(broad?[1.49,1.87,2.49]:[1.34,1.87,2.36,3.05])[f];
  sheet([2,4,8][l],[9,17,32][l],(u,v)=>{
   const m=2*u-1,edge=abs(m),s=sin(v*arc),c=cos(v*arc);
   const width=(.28+.21*bell(v**.77)+.103*v)*(1-.999*v**(broad?17:6))**(broad?.42:.57);
   const roll=turn*v**1.56+.11*sin(f+6*v);
   const fold=.045*edge**1.3*(1-.8*v)+.061*m*sin(roll)+.009*m*m*sin(7*v+f);
   const p=V(.66*turn*v*v+m*width*cos(roll),s+fold*s+.026*bell(v)*sin(f+5*v),
    .61*(1-c)/(1-cos(arc))+.45*v-fold*c);
   const k=.36+.65*sin(2.02*v)+.09*edge+.032*sin(13*v+f+m);
   const dry=f===3?v**17:f===2?.31*v**22:0;
   return [p,[k*(1+2.4*dry),k*(1-.26*dry),k*(.94-.58*dry)]]
  })
 }
 bank.lily=variants('strap',4,b=>fanLeaf(b,false));
 bank.clivia=variants('strap',3,b=>fanLeaf(b,true));
 // Branchlets carry alternating individual leaves. A local roll around
 // each petiole changes the sky reflection continuously along its blade.
 function sprays(key,n,len,wide,forms){
  define(key,.65,forms,({sheet,smoothSheet,stalk,point,ix,form:f,lod:l,motion})=>{
   const euc=key==='eucalypt',ground=!euc&&f===3;
   for(let j=0;j<n;j++){
    const a=j*phi+.42*sin(13*j+f),dx=cos(a),dz=sin(a),side=V(-dz,0,dx);
    const d=V(dx,.36+.68*sin(j*8.31+f*2.4+1.2)-j/n*.46,dz).normalize();
    const r=.99-.23*j/n+.14*sin(a+f*3.4);
    const branch=t=>d.clone().multiplyScalar(r*t).addScaledVector(side,.092*bell(t)*sin(j+f))
     .add(V(0,.11*bell(t)+.12*t*t*cos(f+j),0));
    if(l===0)stalk(branch(0),branch(.87),.014,.004,[.48,.42,.24]);
    else for(let k=0;k<3;k++)stalk(branch(.29*k),branch(.29*(k+1)),.013-.0025*k,.0105-.0025*k,[.43,.36,.27]);
    const count=euc?5:7;
    for(let i=0;i<count;i++){
     const seed=36*i+17*j+f*19,b=branch(.085+i*.79/(count-1)+.029*sin(i*9+f)),sign=i===count-1?.08:i%2?1:-1;
     const dir=d.clone().addScaledVector(side,(.86+.34*sin(seed))*sign).addScaledVector(axis,.28*cos(seed*2.67)).normalize();
     const turn=V(-dir.z,.42*sin(seed*2.84),dir.x).normalize();
     const size=len*(.9+.22*cos(seed)+.07*sin(2.1*i))*(i===count-1?.76:1),phase=sin(117*seed),fall=(euc?.54:.13)+.21*sin(seed*8.6);
     const tint=.58+.061*i+.15*sin(7*i+4*j+f);
     const bladeSample=(u,v)=>{
      const m=u*2-1,blade=.005+bell(v**(ground?1.2:.94))**(ground?.49:.74);
      const p=b.clone().addScaledVector(dir,v*size).addScaledVector(turn,wide*m*blade*size);
      p.y+=size*(.132*bell(v)-fall*v*v-(refine?.062:.095)*blade*m*m+(refine?.14:.21)*m*v*blade*phase+.021*m*sin(seed+11*v)*blade);
      p.x+=.082*size*phase*v*v;
      const t=tint*(.78+.29*v+.10*abs(m)*blade);
      const fresh=(i===count-1?.28:.06)*v;
      return [p,[t*(.87+.15*v+.08*phase+fresh),t*(1+fresh*.47),t*(1.02-.13*v)],u,v]
     };
     if(motion){
      // A tapered five-point blade in the original petiole frame. Alternate
      // the longer edge to retain the rolled habit on both sides of a stem.
      const start=point(...bladeSample(.5,0)),edge=(i+j)%2;
      point(...bladeSample(edge,.31));
      point(...bladeSample(1-edge,.50));
      point(...bladeSample(edge,.72));
      point(...bladeSample(.5,1));
      if(edge)ix.push(start,start+1,start+2,start+2,start+1,start+3,start+2,start+3,start+4);
      else ix.push(start,start+2,start+1,start+1,start+2,start+3,start+3,start+2,start+4);
     }else if(!l){
      // A small continuous fold preserves the midrib at distance without
      // two collapsed triangles at either end of every leaf.
      const start=point(...bladeSample(.5,0));
      for(const v of [.33,.7])for(const u of [0,.5,1])point(...bladeSample(u,v));
      if(refine)smoothSheet(start+1,2,1);
      point(...bladeSample(.5,1));
      for(const j of [0,1])ix.push(start,start+2+j,start+1+j,
        start+1+j,start+2+j,start+4+j,start+4+j,start+2+j,start+5+j,
        start+4+j,start+5+j,start+7);
     }else sheet(l===1?2:4,l===1?5:9,bladeSample)
    }
   }
  })
 }
 sprays('spray',3,.412,.30,4);
 sprays('eucalypt',4,.55,.102,2);
 define('grass',.46,3,({sheet,form:f,lod:l})=>{
  for(let j=0;j<12;j++){
   const a=phi*j+.27*sin(f+4*j),r=.24+.63*sin(75*j+11+f)**2,h=.4+.6*sin(13.14*j+1+f)**2;
   const slope=.14+.42*sin(f*9+j)**2;
   sheet(l===2?2:1,[3,5,10][l],(u,v)=>{
    const w=(.04+.036*cos(f+j)**2)*(u-.5)*(1-.97*v**1.43),b=r*(.41+.59*v*v),tw=a+.9*v*sin(j*.95+f);
    const p=V(sin(a)*b+w*cos(tw),h*v*(1-slope*v*v)+.022*abs(u-.5)*bell(v),cos(a)*b-w*sin(tw));
    const light=.31+v*.89,dry=sin(j*46+f*17)>.79?v*v:.015;
    return [p,[light*(1+.66*dry),light*(1-.21*dry),light*(.92-.33*dry)]]
   })
  }
 });
 // The lower sheaths roll round the petiole and separate in dry, tapering
 // strips. The living rim is a single furrowed arc from the corm to the rib.
 define('petiole',0,4,({sheet,form:f})=>{
  const phase=1.68*f,slant=u=>.51+.21*sin(tau*u+phase);
  function core(u,v,edge){
   const a=tau*u+.49*v+phase;
   const r=(.34+.54*(1-v)+.06*bell(v))*(1+.033*sin(9*a+.4*v)+.046*cos(2*a))+edge;
   return V(r*cos(a)+.74*bell(v)*cos(phase),v*1.016-.512,r*sin(a)+.38*bell(v)*sin(phase))
  }
  sheet(24,28,(u,v)=>{
   const speckle=.5+.27*cos(31*u+phase)+.11*sin(21*u-12*v);
   const dry=max(0,min(1,(slant(u)-.22-v+.092*speckle)*5.63));
   const luma=(.69+.42*v+.13*speckle)*(1-.24*dry);
   return [core(u,v,0),[luma,luma*(1-.57*dry),luma*(.83-.46*dry)]]
  });
  for(let j=0;j<3;j++){
   sheet(16,13,(u,v)=>{
    const q=u*.375+j*.33,height=v*(.067+(.17+.135*cos(4*j+phase))*bell(u)**.64+.13*(1-u));
    const raised=.045+.17*(1-bell(u))+.191*bell(u)*v**4;
    const stripe=.44+.23*v+.21*abs(sin(u*17+j))+.12*cos(u*39+v);
    return [core(q,height,raised),[stripe*1.5,stripe*.62,stripe*.55]]
   })
  }
 },[2]);
 // Each tear follows a secondary vein and narrows toward the rib.
 // Vertices on its two lips drift in opposite directions.
 for(let k=0;k<4;k++)define('banana'+k,.3,k===3?1:3,({sheet,form:f})=>{
  const juvenile=k===3,H=94,W=22,phase=f*2.27+k*.64;
  const sweep=[.31,.9,1.34,.18][k]+.064*sin(phase),tilt=[.135,.56,1.38,.08][k]+.073*cos(phase*2.3);
  const centre=v=>V(.074*sin(v*3.5+phase)*v,v-tilt*v**2.42,sweep*v**1.63);
  const tears=[];
  if(!juvenile)for(let i=0;i<4+k*4;i++){
   const row=Math.round(H*(.14+.74*(i+.12*sin(i*3.23+phase))/(4+k*4)));
   tears.push({row,side:(i+f)%2===0?1:-1,reach:.119+.48*(.5+.5*cos(i*7.65+phase)),sag:.013+.038*sin(i*11.53+phase)**2})
  }
  function blade(u,v,i,j){
   const a=u*2-1,t=abs(a);
   const w=(.004+.505*bell(v**.94)**.474)*(1+.021*sin(38*v+phase+1.3*a)+.024*a*cos(8*v+phase));
   const s=min(1,v+.078*t*bell(v)),p=centre(s);
   const fold=sin(v*119+phase+4*t)+.48*cos(v*239+2.1*t+phase);
   const angle=.32*v*sin(phase+v*2.6),wrinkle=juvenile?.19:1;
   const lift=.016*fold*wrinkle*t*t+.086*t**1.5+.068*a*sin(4*v+phase)+.038*t**3*sin(21*v+phase+a*1.9);
   const down=2.42*tilt*s**1.42-1,forward=1.63*sweep*s**.63;
   const len=max(.01,Math.hypot(down,forward));
   let tear=0,shade=0;
   for(const cut of tears){
    if(cut.side*a<=0||t<cut.reach)continue;
    const delta=j-cut.row;
    if(abs(delta)>6)continue;
    const span=(t-cut.reach)/(1-cut.reach);
    tear+=cut.sag*(delta<0?-1:1)*span**1.18*(1-abs(delta+.5)/7)**1.72;
    if(delta===0||delta===-1)shade+=.16*span
   }
   p.x+=w*(a*cos(angle)-lift*sin(angle));
   const depth=w*(lift*cos(angle)+sin(angle)*a);
   p.y+=depth*forward/len+tear*.44;
   p.z+=depth*down/len+tear;
   const old=k===2?(.55*abs(sin(v*13+f))**4*t**14+shade):0;
   const color=(.82+.16*v+.023*fold*wrinkle+.105*t+.07*sin(v*5+phase+a))*(1-shade);
   return [p,[color*(1+.92*old),color*(1-.21*old),color*(1.06-.66*old)],u,v]
  }
  sheet(W,H,blade,(i,j)=>tears.some(cut=>cut.row===j&&cut.side*((i-.5)*2/W-1)>cut.reach));
  sheet(8,H,(u,v)=>{
   const p=centre(v),r=.022*(1-.88*v);
   const angle=tau*u;
   p.x+=r*cos(angle);p.z+=r*.41*sin(angle);
   return [p,[2.2,1.54,.6],.5,v]
  })
 },[2]);

 function dot(sheet,p,ray,n,r,tone,l){
  sheet([4,5,7][l],l===0?1:3,(u,v)=>{
   const d=l===0?1-v:cos(v*pi*.5);
   return [p.clone().addScaledVector(ray(u*tau),d*r).addScaledVector(n,r*sin(v*pi*.5)),tone]
  })
 }
 // Individual florets follow a phyllotactic distribution, with unequal stalks.
 // The oldest face outward, smaller ones close to the axis are still opening.
 define('bloomCap',.79,3,({sheet,stalk,form:f,lod:l})=>{
  const count=[54,61,45][f],foot=V(0,-.325,0),radius=[.254,.228,.277][f];
  for(let i=0;i<count;i++){
   const a=phi*i+.126*sin(7.1*i+f),y=.997-i*1.62/count,r=sqrt(1-y*y);
   const pole=V(cos(a)*r,y,sin(a)*r),n=pole.clone().add(V(.13*sin(3*i),.17,.17*cos(7*i))).normalize();
   const p=pole.clone().multiplyScalar(.734+.086*sin(17*i+f)+.058*cos(a*4));p.y=(.78+.092*f)*p.y+.12;
   const maturity=sin(i*4.1+f),young=i<9&&maturity<-.48;
   const ray=frame(n),width=radius*(1+.145*cos(i*12.2+2*f))*(young?.64:1);
   stalk(foot,p,.013,.006,[.52,.64,.29],pole.clone().multiplyScalar(.041));
   const number=i%9===7?5:4;
   for(let j=0;j<number;j++){
    const t=a+j*tau/number+.09*sin(14*i+j*2),dx=ray(t),dz=ray(t+pi*.5);
    const span=width*(1.01+.13*cos(i+3*j)),curl=.084+.116*cos(9*i+4*j);
    sheet([2,refine?4:3,6][l],[2,4,8][l],(u,v)=>{
     const q=2*u-1;
     // The old end row collapsed laterally while its height still varied,
     // leaving a vertical splinter. Use a rounded rim of finite width and
     // a shared shallow cup across the four sepals.
     const length=refine?v*(1-.19*q*q):v;
     const across=refine?q*(.025+.66*bell(.90*v**1.18)**.59)*(.98+.06*sin(a+j)):
       (.022+bell(v**1.25)**.51)*q*(.608+.056*sin(a+j));
     const rise=refine?length*(young?.79:.17+.10*maturity)+.58*curl*bell(length)+.27*across*across+
       .047*q*bell(length)+(.043*sin(a+q*3)+.018*cos(i+q*5))*length**4:
       v*(young?.89:.24+.16*maturity)+curl*bell(v)+.31*across*across+.079*q*bell(v)+(.087*sin(a+q*4)+.045*cos(i+q*9))*v**4;
     const out=p.clone().addScaledVector(dx,length*span).addScaledVector(dz,across*span).addScaledVector(n,rise*span);
     const light=(.54+.54*v+.086*abs(q)+.081*sin(a+3*j)+.17*y)*(.96+.125*maturity);
     const fresh=young?.34:.068*(1-v),warm=.095*sin(i*3.32+f);
     return [out,[light*(1+.05*v+warm-fresh),light*(1+.061*maturity+fresh*.29),light*(1.02-.083*maturity-warm-fresh*1.4)]]
    })
   }
   dot(sheet,p.clone().addScaledVector(n,.024),ray,n,.027,[.85,.75,.41],l);
   if(l===2)for(let j=0;j<4;j++){
    const o=p.clone().addScaledVector(n,.058).addScaledVector(ray(a+j*pi*.5),.032);
    dot(sheet,o,ray,n,.009,[1.21,1.06,.64],0)
   }
  }
 });
 // C01, PXL_20260910_035056479 and V05 00:16. A ray of narrow, cupped
 // petals surrounds one dark disc. Reuse the head's wind and petal shading.
 // Only the corner bed requests these variants. Keep other beds unchanged.
 cornerBloomForms.head=variants('bloomCap',3,({sheet,lod:l,form:f})=>{
  const ray=frame(axis),n=[14,17,11][f],opening=[.04,.22,.75][f];
  for(let j=0;j<n;j++){
   const a=j*tau/n+.036*sin(7.71*j+f),out=ray(a),side=ray(a+pi*.5);
   const length=(.795+.069*cos(8.5*j+f))*(f===2?.55:1),curl=opening+.122*sin(4*j+f);
   sheet([1,2,4][l],[3,4,8][l],(u,v)=>{
    const q=u*2-1,b=bell(v**1.28),w=(.022+.164*b**.52)*(1+.09*cos(j*8+f));
    const p=out.clone().multiplyScalar(.178+length*v).addScaledVector(side,q*w+.032*sin(j)*v*v);
    p.y=.041+(j%2)*.037+curl*v+.103*b-.121*v**4+.065*b*q*q+.061*q*v*sin(5*j);
    const light=(.42+.64*sqrt(v)+.083*abs(q)*b)*(.96+.08*sin(4*j+f));
    return [p,[light,light*(.85+.16*v),light*(1.06-.052*v)]]
   });
  }
  // Raised ring of anthers and a deep violet centre. Keep the silhouette
  // at a distance and resolve individual florets only on approach.
  sheet([9,14,24][l],[3,5,9][l],(u,v)=>{
   const p=ray(u*tau).multiplyScalar(.24*(1-v));
   p.y=.027+.138*sin(v*2.22)+.039*bell(v*2);
   const gold=bell(v*2)**2;
   return [p,[.056+.95*gold,.027+.52*gold,.069+.024*gold],.5,.5]
  });
  if(l===2)for(let j=0;j<20;j++){
   const p=ray(j*tau/20).multiplyScalar(.178+.01*sin(5*j));p.y=.14+.012*cos(j*3);
   dot(sheet,p,ray,axis,.027,[1.28,.77,.067],0)
  }
 });
 // Slender, branching stems with alternating, slightly lobed leaves. The
 // centre shoot ends at (0,1,0), the identical anchor at every detail level.
 cornerBloomForms.shoot=variants('spray',2,({sheet,stalk,form:f,lod:l})=>{
  const ray=frame(axis);
  for(let j=0;j<3;j++){
   const a=f*2.27+j*phi,base=V(0,j*.135,0);
   const top=j?ray(a).multiplyScalar(.292+.054*f).add(V(0,.64+.045*j,0)):axis;
   stalk(base,top,j?.009:.013,.005,[.68,.86,.36]);
   const count=j?5:9;
   for(let k=0;k<count;k++){
    const phase=k*phi+a+.21*sin(k+f),dir=ray(phase),side=ray(phase+pi*.5);
    const t=(k+.42)/count,foot=base.clone().lerp(top,t*(j?1:.78));
    const len=(.32-.15*t+.049*sin(4*k+j+f))*(j?.88:1);
    sheet([1,2,3][l],[3,5,9][l],(u,v)=>{
     const q=2*u-1,b=bell(v**1.18),lobes=1+.178*sin(24*v+j+f)*b;
     const p=foot.clone().addScaledVector(dir,v*len).addScaledVector(side,len*q*.20*lobes*(.021+b**.66));
     p.y+=len*(v*(.46+.58*t)-v*v*(.64+.19*sin(k*8+f))+.14*b-.09*q*q*b+.096*q*v*cos(k+f));
     const light=(.48+.51*foot.y+.18*v+.11*sin(3*j+7*k+f))*(.91+.18*abs(q));
     return [p,[light*(.91+.29*t),light,light*(1-.15*v)]]
    })
   }
  }
 });
 define('cup',.8,2,({sheet,stalk,form:f,lod:l})=>{
  const n=V(0,1,0),ray=frame(n);
  for(let j=0;j<15;j++){
   const a=j*phi+f*.64,side=ray(a+pi*.5),dir=ray(a),w=j>7?.66:1,tip=.19+.11*sin(j*14+f);
   sheet([2,4,6][l],[3,5,8][l],(u,v)=>{
    const q=2*u-1;
    const s=w*(.98+.083*sin(3*j))*v;
    const p=dir.clone().multiplyScalar(s).addScaledVector(side,w*.38*q*(.014+bell(v**1.35)**.52));
    p.y=v*tip+.21*bell(v)+.11*q*q*bell(v)+.043*cos(j+4*q)*v*v+(j>7?.11:0);
    const k=.68+.38*v+.08*abs(q);
    return [p,[k*1.09,k,k*(1+.07*v)]]
   })
  }
  dot(sheet,V(0,.2,0),ray,n,.172,[1.12,1.07,.40],l);
  if(l>0)for(let k=0;k<9;k++){
   const b=ray(k*phi).multiplyScalar(.168);b.y=.35+.08*sin(k*7.3);
   stalk(V(0,.15,0),b,.015,.013,[1.25,1.17,.43]);
   dot(sheet,b,ray,n,.045,[1.36,1.22,.34],0)
  }
 });
 // A closed agapanthus head is held inside a pair of overlapping bracts.
 // On opening they peel away from the flower stems in opposite directions.
 function bracts(sheet,l,f,open){
  for(const side of [-1,1]){
   const length=(1+.12*side)*(open?.59:1);
   sheet([4,7,12][l],[5,10,17][l],(u,v)=>{
    const angle=(u-.5)*3.74+v*.33+.14*f;
    const r=.024*(1-v)+(.18+.022*side)*bell(v**.78)**.77;
    const split=open?v**1.84*.54:.014*v**6;
    const p=V(side*(r*cos(angle)+split)+.062*v*v,v*length-(open?.44*v**3:0),
      side*r*sin(angle)+.052*v*v*side);
    const k=.58+.37*v+.11*cos(angle*4)+.24*abs(2*u-1)**8;
    return [p,[k*(.32+.25*v),k*(.54+.17*v),k*(.122+.074*v)]]
   })
  }
 }
 function umbel({sheet,stalk,form:f,lod:l},stage){
  const white=stage==='white',count=white?15:stage?[22,28][f]:[37,43,34][f];
  if(stage)bracts(sheet,l,f,true);
  for(let j=0;j<count;j++){
   const a=j*phi+.106*sin(j*3+f),y=.995-j*(white?.66:1.58)/count,r=sqrt(1-y*y),axis=V(cos(a)*r,y,sin(a)*r);
   const n=axis.clone().add(V(.07*sin(j),(stage?-.06:.32)+.15*cos(j*8),.09*cos(j))).normalize();
   const p=axis.clone().multiplyScalar((stage?.55:.484)+(stage?.115:.069)*cos(a*11+f));
   const tip=p.clone().addScaledVector(n,.256+.066*sin(j*9+f)),ray=frame(n);
   const light=.94+.15*cos(f+j*3.1);
   stalk(V(0,0,0),p,.012,.008,stage?[.26,.45,.105]:[.44,.62,.24],V(.024*sin(a),-.052,.024*cos(a)));
   if(white?j%4!==1:stage?j%5===f:j%9===f){
    sheet(l===0?4:8,l===0?3:6,(u,v)=>{
     const b=p.clone().lerp(tip,white?v*1.58:v).addScaledVector(ray(u*tau),.012+(white?.061:.032)*bell(v**1.4));
     return [b,white?[.45+.49*v,.61+.31*v,.22+.58*v]:[.44+.40*v,.65+.20*v,.31+.71*v]]
    });
    continue;
   }
   sheet(l===0?6:12,l===0?1:4,(u,v)=>{
    const b=p.clone().lerp(tip,v).addScaledVector(ray(u*tau),.027+.045*v*v);
    return [b,[.54+.24*v,.63+.17*v,.64+.35*v]]
   });
   for(let k=0;k<6;k++){
    const a0=a+k*pi/3,dir=ray(a0),side=ray(a0+pi*.5);
    sheet([2,3,5][l],[3,5,8][l],(u,v)=>{
     const q=2*u-1,b=tip.clone().addScaledVector(dir,.060+.129*v**1.4)
       .addScaledVector(side,q*(.039*(1-v)+.045*bell(v)**.61))
       .addScaledVector(n,.228*sin(v*1.67)-.075*v**4+.026*q*q*bell(v));
     const c=light*(.64+.38*v+.13*abs(q))*(1-.24*max(0,1-abs(q*5)));
     return [b,[c*1.02,c,c*.78+.33]]
    })
   }
   if(l>0)for(let k=0;k<(l===1?3:6);k++){
    const anther=tip.clone().addScaledVector(n,.233+.034*sin(k+j*5)).addScaledVector(ray(pi*k/3),.068);
    stalk(tip,anther,.005,.003,[1.38,1.3,1.12]);dot(sheet,anther,ray,n,.012,[1.21,.98,.55],0)
   }
  }
 }
 define('umbel',.78,3,umbel);
 bank.bud=variants('umbel',2,({sheet,lod,form})=>bracts(sheet,lod,form,false));
 bank.white=variants('umbel',1,b=>umbel(b,'white'));
 bank.blue=variants('umbel',2,b=>umbel(b,'blue'));
 // Explicit cultivar cues, then stable variation within each planting group.
 const select=(kind,id,i)=>{
  if(kind==='leaf'&&(id==='L32'||id==='C06'))return 3;
  if(kind==='leaf'&&['S16','S29','T01'].includes(id))return 4;
  if(kind==='strap'&&id==='S26')return i%3===0?1:5;
  if(kind==='spray'&&['C03','L32'].includes(id))return 3;
  const n=({leaf:3,strap:5,spray:3})[kind]||forms[kind];
  return Math.floor(n*(.5+.49999*sin(i*757.433+37.2)))
 };
 return {group,select,bank,motionForms}
};

// Generate continuous, mipmapped colour and tangent normal maps once. The
// veins are baked in blade coordinates, so wind and camera motion keep them
// fixed to each surface. Multiple scales separate ridges from pigment.
globalThis.plantVeinMaps=function(T){
 const {sin,cos,floor,min,max,abs,exp,sqrt}=Math;
 const tau=Math.PI*2,mix=(a,b,k)=>a+(b-a)*k;
 let seed=11657;
 const grid=Float32Array.from({length:65536},()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296)-.5);
 function noise(x,y){
  const i=floor(x),j=floor(y),u=x-i,v=y-j,k=u*u*(3-2*u),t=v*v*(3-2*v);
  const a=(i&255),b=(i+1)&255,row=(j&255)<<8,prev=((j+1)&255)<<8;
  return mix(mix(grid[row+a],grid[row+b],k),mix(grid[prev+a],grid[prev+b],k),t)
 }
 function map(data,w,h){
  const t=new T.DataTexture(data,w,h,T.RGBAFormat);
  t.magFilter=T.LinearFilter;t.minFilter=T.LinearMipmapLinearFilter;t.generateMipmaps=true;t.anisotropy=4;t.needsUpdate=true;
  return t
 }
 function make(kind,w,h){
  const pos=new Float32Array(w*h),rgba=new Uint8ClampedArray(w*h*4),norm=new Uint8ClampedArray(w*h*4);
  const parallel=kind==='strap'||kind==='grass',banana=kind==='banana';
  const ridge=(d,s)=>exp(-d*d*s*s);
  for(let j=0;j<h;j++)for(let i=0;i<w;i++){
   const x=i/(w-1),u=abs(x*2-1),v=j/(h-1),p=j*w+i,k=p*4;
   const fleck=grid[p%65536];
   const grain=noise(72*x,143*v),shades=noise(4*x,6*v)+.54*noise(13*x,14*v)+.29*noise(37*x,46*v);
   const mid=ridge(u,banana?52:33)*(1-.59*v);
   let line,thread,channel;
   if(kind==='petal'){
    const t=u*(.58-.28*v)+.052*shades;
    line=.46*sin(tau*(t*6+.073*grain))+.25*noise(29*t,2*v);
    thread=sin(tau*(t*19+.031*grain));channel=noise(t*49,v*8);
   }else if(parallel){
    const t=x+.008*shades+.011*sin(7*v);
    line=noise(t*24,v*2.5);thread=noise(t*85,v*8);
    channel=sin(t*48*tau);
   }else if(banana){
    const t=v-.034*u+.018*u*u+.0027*shades+.0014*grain;
    const s=t*43+.52*x;
    line=.62*noise(x*5,s)+.4*sin(tau*s);
    thread=.50*cos(tau*s*3.8)+noise(x*12,t*166);
    channel=sin(tau*(t*26+x*.21));
   }else{
    const t=v-.20*u+.076*u*u+.018*shades+.004*grain+.014*(x<.5?1:0);
    const s=t*8.7+.26*sin(v*7);
    const branch=abs(s-floor(s+.5));
    const fork=(v+.21*u+.042*shades-.09*u*u)*38;
    line=ridge(branch,23)*.66-.17;
    thread=ridge(abs(fork-floor(fork+.5)),11)*.63+noise(x*44,v*79);
    channel=sin(tau*s-.84);
   }
   const edge=ridge(1-u,55),base=kind==='petal'?.94+.06*shades+.038*line+.036*thread:
    .835+.158*shades+.083*grain+.054*fleck+.236*line+.076*thread+.064*channel;
   const warm=noise(x*5.2+74,v*6.8)*.086;
   const nearRib=edge*.41+mid;
   rgba[k]=255*(base+nearRib*.68+warm+.042*line);
   rgba[k+1]=255*(base+nearRib*.49+.012*line);
   rgba[k+2]=255*(base-.16*nearRib-warm-.041*line);
   rgba[k+3]=255;
   pos[p]=(.17*shades+.041*grain+.012*fleck+.15*line+.047*thread+.14*channel+.48*mid)*(banana?1.22:1);
  }
  for(let j=0;j<h;j++)for(let i=0;i<w;i++){
   const p=j*w+i,k=p*4;
   const dx=pos[i?p-1:p]-pos[i===w-1?p:p+1],dy=pos[j?p-w:p]-pos[j===h-1?p:p+w];
   const n=127/sqrt(1+dx*dx+dy*dy);
   norm[k]=128+dx*n;norm[k+1]=128+dy*n;norm[k+2]=128+n;norm[k+3]=255;
  }
  return {map:map(new Uint8Array(rgba.buffer),w,h),normalMap:map(new Uint8Array(norm.buffer),w,h)}
 }
 const maps={leaf:make('leaf',256,384),banana:make('banana',384,768),strap:make('strap',96,256),grass:make('grass',48,128),petal:make('petal',80,96)};
 return {
  apply(m,key){
   const type=key==='bloomCap'?'petal':key.startsWith('banana')?'banana':key==='spray'?'leaf':key==='eucalypt'?'strap':key;
   const pair=maps[type];if(!pair)return;
   m.map=pair.map;m.normalMap=pair.normalMap;
   m.normalScale.setScalar(type==='petal'?.29:type==='banana'?.56:type==='leaf'?.61:.36);
   m.roughness=type==='petal'?.78:type==='banana'?.57:type==='grass'?.79:.59;
  },
  dispose(){for(const pair of Object.values(maps)){pair.map.dispose();pair.normalMap.dispose()}}
 }
};

// The caller owns the C01 binding and seed. Use absolute flower sizes so
// wider clumps add shoots, rather than inflating each flower with the clump.
globalThis.makeCornerBlooms=function({T,inst,range,tint,choose}){
 const {sin,cos,sqrt,atan2,hypot,PI}=Math,golden=PI*(3-sqrt(5));
 return (x,y,z,r,tone=0xfffaf3)=>{
  const colour=new T.Color(tone),pink=colour.b>colour.g*1.15;
  const phase=range(0,2*PI),h=(10.5+.68*r)*range(.94,1.04),hue=choose([0x709336,0x5d8131,0x68882c,0x508034]);
  const n=Math.round((r*1.6+3)*range(.93,1.1)),width=range(.79,1.06);
  for(let j=0;j<n;j++){
   const a=phase+j*golden+range(-.29,.29),u=sqrt((j+.35)/n),d=r*u*range(.68,.92);
   const tx=sin(a)*d,tz=cos(a)*d*width,foot=range(.14,.45),flower=j%5!==4;
   const rise=h*(1-.24*u*u)*range(.86,1.06)*(flower?1:.77),run=hypot(tx,tz)*(1-foot);
   const spread=range(9,13.5);
   inst('spray',x+tx*foot,y-.74,z+tz*foot,spread,hypot(run,rise),spread,tint(hue,range(.76,1.27)),
    [atan2(run,rise),atan2(tx,tz),0,'YXZ'],choose(cornerBloomForms.shoot));
   if(!flower)continue;
   const form=j%9===7?2:j%2,size=range(1.32,1.93)*(pink?.83:1);
   const c=colour.clone().lerp(new T.Color(0xffeee1),range(0,.12)).multiplyScalar(range(.84,1.13));
   inst('bloomCap',x+tx,y-.74+rise,z+tz,size,size,size,c,
    [range(.09,.76)+.46*u,a+range(-.65,.65),range(-.31,.31),'YXZ'],cornerBloomForms.head[form]);
  }
 }
};
