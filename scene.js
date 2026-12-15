// Continuous garden. The measured survey layer stays independent of this illustrative transform.
// The plants scattered around the referenced specimens represent the visible flower bands.
(function(){
'use strict';
const V=(x,y,z)=>new THREE.Vector3(x,y,z), tau=2*Math.PI;
const clamp=(x,lo,hi)=>Math.min(hi,Math.max(lo,x));
const surfaces={
  house:0xf0e7d5, fence:0x936b43, hedge:0x396343, wall:0xc1ac8d,
  road:0xb3b4af, tile:0xdfd4c0, brick:0xc2947a, step:0xb5b2a9, stone:0x656b68, cover:0xc1b8a7
};
const petals={
  pink:[0xfab3c5,0xf1a0bc,0xe681aa,0xffc0ca],
  violet:[0x9387d0,0xb1acf2,0xb8b9fa,0xa19ddd], cream:[0xfffaf1,0xf7eecb,0xfbf6f6],
  red:[0xe45f51,0xeb586a,0xf39367], yellow:[0xffdf78,0xffbb52,0xf8ca49]
};
function buildWorld(T,model,focus,refine=true){
  const root=new T.Group(), geometries=new Set(), materials=new Set();
  const mat=new Map(), batches=new Map(), outlines=new Map(), pickable=[];
  let gumVisible=true,ghosted=false;
  const unit=geometry=>{geometries.add(geometry);return geometry};
  const potSegments=model.plants.filter(p=>p.type==='pot').length>32?10:24;
  const primitives={
    bole:unit(new T.CylinderGeometry(.715,1,1,14,5)),knuckle:unit(new T.SphereGeometry(1,12,7)),
    glass:unit(new T.BoxGeometry()), cube:unit(new T.BoxGeometry()), ball:unit(new T.IcosahedronGeometry(1,0)),
    tuft:unit(new T.IcosahedronGeometry(1,1)), tube:unit(new T.CylinderGeometry(1,1,1,8)),
    stem:unit(new T.CylinderGeometry(.63,1,1,8)), twig:unit(new T.CylinderGeometry(.6,1,1,5,1,true)),
    pot:unit(new T.LatheGeometry([[.64,0],[.7,.04],[.7,.1],[.77,.14],[.94,.85],[.96,.98],[.86,.98],[.84,.76]]
      .map(([x,y])=>new T.Vector2(x,y)),potSegments)),
    lip:unit(new T.TorusGeometry(.948,.053,potSegments===10?4:6,potSegments).rotateX(Math.PI/2))
  };
  // Small curled pieces of bark instead of faceted spheres flattened onto
  // the soil. Preserve the existing individual placements and scales.
  if(refine){
    const bark=unit(new T.SphereGeometry(1,7,5)),p=bark.attributes.position;
    bark.rotateX(Math.PI/2);
    for(let i=0;i<p.count;i++){
      const x=p.getX(i),y=p.getY(i),z=p.getZ(i);
      const w=.57+.09*Math.sin(6*z+2*x)+.12*z;
      p.setXYZ(i,w*x+.27*z*z-.13,.37*y+.69*x*x+.66*z*z-.49+.35*x*z,.89*z+.07*x);
    }
    bark.computeVertexNormals();primitives.barkChip=bark;
  }else primitives.barkChip=primitives.ball;
  // Weathered sandstone with broad split faces and eroded corners.
  // Radius in an Lp ball pushes the surface towards a roughly rectangular
  // profile without seams. Rock height stays local to each sloping course.
  for(let i=0;i<4;i++){
    const block=unit(new T.BoxGeometry(2,2,2,7,5,5));
    const p=block.attributes.position;
    for(let j=0;j<p.count;j++){
      const x=p.getX(j),y=p.getY(j),z=p.getZ(j);
      const e=4.3+i,grain=Math.sin(x*5.7+y*11.3+z*7.3+i*5);
      const n=Math.sin(y*3+x*3.1+i)*.044+Math.cos(z*2.55-y*5+i)*.031+grain*.027;
      const r=(1+n)/Math.pow(Math.abs(x)**e+Math.abs(y)**e+Math.abs(z)**e,1/e);
      p.setXYZ(j,x*r+.104*y*Math.sin(i+z),y*r+.093*x*Math.cos(i),z*r+.1*x*Math.sin(i+y));
    }
    block.computeVertexNormals();primitives['rubble'+i]=block;
  }
  const knots=primitives.bole.attributes.position;
  for(let i=0;i<knots.count;i++){
    const h=knots.getY(i)+.5,t=Math.atan2(knots.getZ(i),knots.getX(i));
    const r=1+.047*Math.sin(t*5+h*3)+.11*(1-h)**8;
    knots.setXYZ(i,knots.getX(i)*r+.32*Math.sin(h*Math.PI),h-.5,knots.getZ(i)*r+.15*Math.sin(h*tau))
  }
  primitives.bole.computeVertexNormals();
  // Each reusable spray or flower head is a single indexed mesh. Vertex tints
  // shade folds and throats; the instance colour sets the individual plant hue.
  const sway={leaf:.6,strap:.67,spray:.6,umbel:.8,bloomCap:.8,cup:.8};
  const golden=Math.PI*(3-Math.sqrt(5));
  const botany=buildBotany({T,V,unit,primitives,sway,refine});
  const leafMaps=plantVeinMaps(T);
  let rng=2381;
  function rand(){rng=(Math.imul(rng,1664525)+1013904223)>>>0;return rng/4294967296}
  // Keep decorative clusters fixed when changing route, selecting or editing an object.
  function seed(key){
    rng=2381;
    for(const ch of String(key))rng=(Math.imul(rng,31)+ch.codePointAt(0))>>>0;
    rand();rand();
  }
  const range=(a,b)=>a+(b-a)*rand(), choose=arr=>arr[Math.floor(rand()*arr.length)];
  const tint=(c,amt=range(.79,1.15))=>new T.Color(c).multiplyScalar(amt);
  const vec=V, up=vec(0,1,0), dummy=new T.Object3D();
  let id, tall=false,rootRotation=null;
  function material(color,alternate=false,kind=''){
    const key=color+':'+alternate+':'+kind;
    if(!mat.has(key)){
      const organic=!!sway[kind]||kind==='petiole',ceramic=kind==='pot'||kind==='lip';
      const m=new T.MeshStandardMaterial({color,roughness:organic?.78:ceramic?.58:.94,flatShading:!kind||kind==='cube',
        vertexColors:organic,side:organic||kind==='twig'?T.DoubleSide:T.FrontSide});
      m.name=kind;m.userData.sway=sway[kind]||0;
      if(organic)leafMaps.apply(m,kind);
      m.userData.ghostable=alternate;
      materials.add(m);mat.set(key,m);
    }
    return mat.get(key);
  }
  function mesh(geometry,color,shadow=true){
    const obj=new T.Mesh(unit(geometry),material(color,tall));
    obj.castShadow=shadow;obj.receiveShadow=true;
    obj.userData.ref=id;root.add(obj);if(id)pickable.push(obj);return obj;
  }
  function inst(k,x,y,z,w,h,d,c,rot=0,form){
    if(!refine&&k==='barkChip')k='ball';
    if(id==='S16'&&k==='leaf'){
      // Older trumpet leaves are sparse and hang down beyond their axils.
      const roll=Math.sin(6*x+7*y+z),hang=Math.cos(3*x+4*y+z);
      w*=.79+.12*roll;h*=.91+.11*hang;
      rot=[rot[0]+.24+.22*hang,rot[1]+.16*roll,rot[2]+.27*roll,'YXZ'];
    }
    if(id==='S30'&&k==='banana0'){k='banana3';w*=.82;h*=.66}
    if(id==='S48'&&k==='banana1'&&Array.isArray(rot))rot[0]+=.16*Math.sin(x*1.2);
    const variant=form??(botany.group[k]?botany.select(k,id,Math.floor(3*x+11*y+17*z+29*w+67*d)):0);
    // Keep references and detail levels intact but give the renderer local
    // bounding spheres. A near view can then skip entire beds behind the eye.
    const tile=botany.group[k]&&['spray','leaf','strap','umbel','bloomCap','grass'].includes(k)
      ?':'+Math.floor(x/190)+':'+Math.floor(z/175):'';
    // Give the driveway gum its own batches, including twigs and trunk
    // shared by other species. Visibility must not change their materials.
    const name=k+'@'+variant+(tall?'-ghost':'')+tile+(id==='S23'?':S23':'');
    let b=batches.get(name);
    if(!b){b={k,tall,variant,matrices:[],colors:[],refs:[]};batches.set(name,b)}
    dummy.position.set(x,y,z);dummy.scale.set(w,h,d);
    if(rot?.isQuaternion)dummy.quaternion.copy(rot);
    else if(Array.isArray(rot))dummy.rotation.set(...rot);
    else dummy.rotation.set(0,rot,0);
    dummy.updateMatrix();
    if(rootRotation)dummy.matrix.premultiply(rootRotation);
    b.matrices.push(dummy.matrix.clone());b.refs.push(id);
    b.colors.push(c.isColor?c:new T.Color(c));
  }
  function segment(a,b,r,c,k='tube',width=r){
    const dir=b.clone().sub(a),m=a.clone().lerp(b,.5);
    if((id==='S48'||id==='S30')&&k==='stem'){
      k='petiole';
    }
    if(dir.length()>.01)inst(k,m.x,m.y,m.z,r,dir.length(),width,c,new T.Quaternion().setFromUnitVectors(up,dir.normalize()));
  }
  function plate(poly,lo,hi,c,shadow=true,voids=[]){
    const shape=new T.Shape(poly.map(([x,z])=>new T.Vector2(x,-z)));
    for(const ring of voids)shape.holes.push(new T.Path(ring.map(([x,z])=>new T.Vector2(x,-z))));
    const g=new T.ExtrudeGeometry(shape,{depth:Math.max(.15,hi-lo),bevelEnabled:false});
    g.rotateX(-Math.PI/2);g.translate(0,lo,0);
    return mesh(g,c,shadow);
  }
  function edge(poly,y,r,c,closed=false){
    for(let i=1;i<poly.length+(closed?1:0);i++){
      let a=poly[i-1],b=poly[i%poly.length];
      segment(vec(a[0],y,a[1]),vec(b[0],y,b[1]),r,c);
    }
  }
  function pot(x,y,z,r,h,c=0xb46748){
    inst('pot',x,y,z,r,h,r,c);
    inst('lip',x,y+.94*h,z,r,Math.min(1.3*h,r),r,tint(c,1.15));
    inst('lip',x,y+.09*h,z,.75*r,.55*h,.75*r,tint(c,.62));
    inst('tube',x,y+.91*h,z,.87*r,.05*h,.87*r,0x392b21);
  }
  function foliage(x,y,z,r,clr=0x50844b){
    const phase=range(0,tau);
    for(let i=0;i<7;i++){
      const a=phase+i*golden,d=Math.sqrt(i/7)*r*.53;
      inst('spray',x+d*Math.cos(a),y+(.56-.05*i)*r,z+d*Math.sin(a),
        r*.62,r*.73,r*.63,tint(clr,range(.78,1.28)),[range(-.28,.28),a,.08,'YXZ']);
    }
  }
  function lily(x,y,z,r,c){
    const phase=range(0,tau),agapanthus=id==='S24'||id==='S11',clivia=id==='S26';
    for(let i=0;i<15;i++){
      // Inner leaves are upright; outer ones bow back down towards the soil.
      const t=phase+i*golden,f=i/15,delta=.13*Math.sin(i*32.47+phase);
      const width=r*range(.115,.188)*(clivia?1.48:1),height=r*range(1.2,1.63)*(1-.52*f+delta);
      const length=r*(.13+f*.89+.12*Math.sin(i+phase));
      const palette=agapanthus?[0x5a7a2e,0x637b30,0x647a36,0x87a341,0x91a349]:
        clivia?[0x416625,0x618337,0x698633,0x44652c]:[0x3d7437,0x568037,0x6d8c3d,0x749144];
      inst('strap',x,y,z,width,height,length,tint(choose(palette)),[delta*.65,t,range(-.19,.19),'YXZ']);
    }
    if(!c)return;
    const b=vec(x+range(-.25,.25)*r,y+r*range(2.06,2.8),z+range(-.27,.27)*r);
    segment(vec(x,y,z),b,.027*r,0x608047,'twig');
    const w=r*range(.36,.47);
    const shade=c===petals.violet?[0x9296ec,0x9d9ef2,0xbab7fe,0xb0b2ef]:c;
    inst('umbel',b.x,b.y,b.z,w,w*.98,w,tint(choose(shade),1.02),[range(-.23,.23),phase,.11,'YXZ']);
  }
  // Each clump on the C02 incline shares a surveyed reference and one local
  // ground height. Changes in the foliage must not rearrange nearby clumps.
  function bankLily(x,y,z,r,kind='bare'){
    const saved=rng;seed(id+'-fan-'+x+'-'+z);
    const clivia=kind==='clivia',forms=clivia?botany.bank.clivia:botany.bank.lily;
    // F46/F47: the oldest outer blades have broad, pale straw ends.
    // Keep the dried tissue on the blade as it sways and changes LOD.
    const lower=id==='S26'&&clivia,upper=id==='S24';
    if(lower&&botany.bank.weathered===undefined){
      const old=botany.group.strap[forms.at(-1)].map(src=>{
        const g=unit(src.clone()),{uv,color:p,position}=g.attributes;
        for(let j=0;j<uv.count;j++){
          const u=uv.getX(j),v=uv.getY(j);
          const edge=.075*Math.sin(7*u)+.022*Math.cos(27*u);
          const dry=T.MathUtils.smoothstep(v+edge,.72,.895);
          const tip=T.MathUtils.smoothstep(v+edge,.91,1.01);
          p.setXYZ(j,p.getX(j)*(1+dry*4.35)*(1-.44*tip),
            p.getY(j)*(1+dry*.76)*(1-.69*tip),p.getZ(j)*(1-.41*dry));
          position.setY(j,position.getY(j)-.24*v**5);
        }
        g.computeVertexNormals();g.computeBoundingSphere();return g;
      });
      botany.bank.weathered=botany.group.strap.push(old)-1;
    }
    const phase=rand()*tau,other=phase+range(.77,2.21);
    const palette=clivia?[0x375628,0x416435,0x4c7132,0x46672c]:[0x345736,0x385a2c,0x466b39,0x416342,0x526c33];
    const colour=new T.Color(choose(palette)),count=Math.round(clivia?range(15,23):range(22,31));
    for(let i=0;i<count;i++){
      // Opposing ranks of blades, with a smaller offset fan of new growth.
      const younger=i%4>=2,f=i/count,turn=(younger?other:phase)+i%2*Math.PI;
      const a=turn+range(-.44,.44)*(clivia?.78:1.4),size=r*(younger?.83:1);
      const width=size*(lower?range(.204,.293):clivia?range(.171,.254):range(.083,.139));
      const height=size*range(1.14,1.79)*(1-.42*f),spread=size*(.14+f*range(.88,1.38));
      const bend=clamp(Math.floor((f*.86+range(-.22,.16))*forms.length),0,forms.length-1);
      const hue=colour.clone().lerp(new T.Color(choose(palette)),.48).multiplyScalar(range(.76,1.26));
      if(id==='S11')hue.multiplyScalar(1.37+.33*Math.cos(i*2.4+phase));
      const worn=lower&&f>.6&&Math.sin(i*7+phase)>(z<410?-.19:.37);
      if(lower)hue.lerp(new T.Color(0x25482c),.27);
      else if(clivia&&f>.72&&Math.sin(i*7+phase)>.74)hue.lerp(new T.Color(0xa08046),.41);
      if(f<.17)hue.lerp(new T.Color(0x83a855),.22);
      const droop=lower?f*f*(.24-.2*Math.cos(a)):0;
      inst('strap',x,y,z,width,height,spread,hue,[range(-.06,.24)+droop,a,range(-.33,.33),'YXZ'],
        worn?botany.bank.weathered:forms[bend]);
    }
    if(!clivia&&kind!=='bare'){
      const closed=kind==='bud',blue=kind==='blue',lean=rand()<.13?.38:.17;
      const tall=upper&&kind==='white'&&x>515;
      const rise=upper&&!tall?(closed?.84:.925):1;
      const b=V(x+r*range(-lean,lean),y+r*(range(2.36,3.17)*rise+(tall?.3:0)),z+r*range(-lean,lean));
      const stalk=r*range(.016,.024)*(upper?.77:1),stem=tint(choose([0x62834c,0x74965a,0x698a5d]));
      const base=V(x,y,z);
      if(upper){
        const arc=V(Math.cos(phase),0,Math.sin(phase)).multiplyScalar(.047*r);
        const mid=base.clone().lerp(b,.44).add(arc),neck=base.clone().lerp(b,.84).addScaledVector(arc,.53);
        segment(base,mid,stalk*1.11,stem,'twig');segment(mid,neck,stalk,stem,'twig');segment(neck,b,.84*stalk,stem,'twig');
      }else segment(base,b,stalk,stem,'twig');
      const size=r*(closed?range(.148,.22):blue?range(.24,.32):tall?range(.23,.29):range(.193,.26))*
        (upper?(closed?.66:blue?.825:.92):1);
      const tone=blue?choose([0x908de1,0x9a9fee,0xabb2f7]):closed?0xb9d59a:0xfffce3;
      // The globes by the window have mostly opened. A few cream
      // umbels at the other end are still emerging from their bracts.
      const open=upper&&!closed&&(blue?Math.cos(phase)>.03:tall&&(x>550||Math.sin(phase)>.1));
      inst('umbel',b.x,b.y,b.z,size,size*range(.92,1.17),size,tint(tone,range(.92,1.12)),
        [range(-.19,.19),phase,range(-.12,.12),'YXZ'],choose(open?[0,1,2]:botany.bank[kind]));
    }
    rng=saved;
  }
  function bloom(x,y,z,r,palette){
    const t=range(0,tau);
    const small=palette===petals.red||palette===petals.yellow||id==='C01';
    if(!small){
      const hue=tint(choose(palette),range(.92,1.08)).lerp(new T.Color(0xfcf4ec),.15+.125*Math.sin(t));
      if(id==='S18'||id==='S17')hue.lerp(new T.Color(0xdfbf81),id==='S18'?.43:.19);
      if(id==='S19')hue.lerp(new T.Color(0xf8e7f7),.73);
      if(id==='S41'&&Math.sin(t*2.5)>.47)hue.lerp(new T.Color(0xd4a768),.53);
      const loose=.10*Math.sin(t*7+x*.53);
      inst('bloomCap',x,y,z,r*(1+loose),r*range(.96,1.15),r*(1-loose),hue,
        [range(.06,.53),t,.28*Math.cos(t+y),'YXZ']);
      return;
    }
    // Lower mixed borders have smaller open blooms rather than mopheads.
    const hue=choose(palette);
    for(let j=0;j<4;j++){
      const a=t+golden*j,d=r*Math.sqrt(j/4)*.69,size=r*range(.32,.55);
      const o=vec(x+d*Math.cos(a),y+range(-.27,.29)*r,z+d*Math.sin(a));
      segment(vec(x,y-r*.51,z),o,.045*r,0x689049,'twig');
      inst('cup',o.x,o.y,o.z,size,size,size,tint(hue),[range(0,.73),a,.1,'YXZ']);
    }
  }
  // Irregular flanking growth in the curved bed, V09 00:13–00:25. This is
  // secondary foliage within the same marked plant, not additional records.
  function sideShoots(x,y,z,r,palette,clr,phase){
    const keep=rng;seed(id+'-lateral-'+x+'-'+z);
    const large=id==='S17'||id==='S19',count=large?13:id==='S18'?6:id==='S20'?4:3;
    for(let k=0;k<count;k++){
      const a=phase+k*golden+range(-.21,.21),dx=Math.sin(a),dz=Math.cos(a),q=range(.53,.91)*r;
      const b=V(x+q*dx,y+range(.57,1.16)*r,z+q*dz),foot=V(x,y,z);
      const elbow=foot.clone().lerp(b,.5).add(V(.086*r*dx,-.08*r,.086*r*dz));
      segment(foot,elbow,r*.021,0x6e5b3a,'twig');
      segment(elbow,b,r*.016,tint(clr,.76),'twig');
      for(let j=0;j<4;j++){
        const c=elbow.clone().lerp(b,.02+.293*j);
        for(const sign of [0,Math.PI]){
          const len=range(.31,.48)*r*(1-.28*(j/3)**3);
          inst('leaf',c.x,c.y,c.z,.68*len,len,len,tint(clr,range(.73,1.13)*(.8+j*.092)),
            [range(1.38,2.12)-j*.18,a+1.53*j+sign+range(-.21,.21),range(-.37,.37),'YXZ']);
        }
      }
      if(k%3!==2){
        const tone=k===3&&large?[0xe2bf86,0xe9d0a3]:palette;
        bloom(b.x,b.y,b.z,r*range(.15,.268),tone)
      }
    }
    rng=keep
  }
  function groundCover(zones){
    // C02 ground cover is placed alongside its changing slope in site.js.
    const arc=zones[5].y;
    seed('curved bed');bind('C06');
    for(let i=0;i<138;i++){
      const x=range(32,137),z=range(187+Math.max(0,65-x)*.65,242);
      const scale=range(4,11);
      inst('spray',x,arc+1,z,scale,scale*.67,scale,tint(choose([0x5e963d,0x5b8e30,0x6e8734,0x739a4b])),rand()*tau);
      if(i%2===0)for(let j=0;j<4;j++){
        const s=range(5,12);
        inst('leaf',x,arc+.27,z,s*.53,s,s,tint(choose([0x50793d,0x678c3e,0x496c34])),[range(.54,1.37),x+j*golden,.04,'YXZ'])
      }
    }
    bind(null)
  }
  function hydrangea(x,y,z,r,palette){
    const phase=range(0,tau),clr=choose([0x498042,0x52834c,0x628f45,0x437747]);
    const count=rand()>.38?3:4;
    // The newly planted panicle hydrangea in V09 02:42 has exposed internodes,
    // one taller upright leader and two short shoots. It is not yet in flower.
    if(id==='S27'){
      const saved=rng;
      for(let i=0;i<3;i++){
        const a=phase+i*golden,run=i===0?.114:.23;
        const base=vec(x,y,z),tip=vec(x+r*run*Math.sin(a),y+r*[1.57,.82,.58][i],z+r*run*Math.cos(a));
        segment(base,tip,r*(i===0?.022:.016),0x99a344,'twig');
        const pairs=[6,3,2][i];
        for(let j=0;j<pairs;j++){
          const v=.17+.82*j/(pairs-1),b=base.clone().lerp(tip,v);
          for(let k=0;k<2;k++){
            const len=r*(i===0?.503:.345)*range(.83,1.11)*(j===pairs-1?.70:1);
            const colour=j===pairs-1?0xa7bf49:v>.59?0x83a032:0x7f9b41;
            inst('leaf',b.x,b.y,b.z,len*.685,len,len,tint(colour,range(.88,1.27)),
              [range(1.3,1.66)-.82*v**4,a+k*Math.PI+j*1.52,range(-.32,.32),'YXZ']);
          }
        }
      }
      rng=saved;return;
    }
    const focal=['S17','S18','S19','S20','S41'].includes(id);
    if(palette&&focal)sideShoots(x,y,z,r,palette,clr,phase);
    for(let i=0;i<4;i++){
      const theta=i*golden+phase,dx=Math.sin(theta),dz=Math.cos(theta);
      const q=range(.21,.68)*r,stalk=vec(x+dx*q,y+r*range(.88,1.48),z+dz*q);
      const foot=vec(x,y,z);
      const kink=foot.clone().lerp(stalk,.58).add(V(dx*.084*r,0,dz*.084*r));
      segment(foot,kink,.026*r,0x74613f,'twig');
      segment(kink,stalk,.019*r,tint(clr,.79),'twig');
      for(let j=0;j<7;j++){
        const u=.27+.207*Math.floor(j/2)+.012*(j%2),a=theta+Math.floor(j/2)*1.62+Math.PI*(j%2);
        const b=u<.58?foot.clone().lerp(kink,u/.58):kink.clone().lerp(stalk,(u-.58)/.42);
        const len=range(.49,.72)*r*(1-.31*u**3)*(focal?.85:1);
        inst('leaf',b.x,b.y,b.z,len*range(.61,.78),len,len,tint(clr,range(.57,1.06)+u*.25),
          [range(1.4,2.09)-.51*u,a,range(-.39,.39),'YXZ']);
      }
      if(palette&&i<count)bloom(stalk.x,stalk.y,stalk.z,r*range(.245,.38)*(focal?.87:1),palette);
    }
  }
  // F03 and F49 show the bare forks, V05 00:16 and V09 01:09 the leaf
  // clusters. The low pink flowers below are separate bedding plants.
  function frangipani(p,base,age){
    const {x,y,z,h,r}=p,depth=h-base;
    const at=(dx,t,dz)=>V(x+dx*r,y+t,z+dz*r);
    const thick=Math.min(.055*r,h*.021),wood=0x938673;
    function limb(a,b,size){
      segment(a,b,size,tint(wood,range(.83,1.1)),'stem');
      inst('knuckle',b.x,b.y,b.z,.72*size,.85*size,.72*size,wood);
    }
    const fork=at(-.05,base*.22,.04);
    limb(at(0,-h*.01,0),fork,thick);
    if(depth<=0)return;
    // One upright leader and two unequal secondary forks.
    const twigs=[
      [[-.32,.78,.10],[[-.52,.43,.18],[-.27,.72,-.25]]],
      [[-.06,.98,-.09],[[.04,.83,-.12],[-.22,.6,.33]]],
      [[.34,.7,.06],[[.52,.59,-.17],[.38,.33,.38]]]
    ];
    for(const [[bx,by,bz],tips] of twigs){
      const joint=at(bx,by*base,bz);
      limb(fork,joint,thick*.76);
      for(const [tx,t, tz] of tips){
        const tip=at(tx,base+depth*t,tz),elbow=joint.clone().lerp(tip,.52);
        elbow.x+=r*range(-.08,.08);elbow.z+=r*range(-.07,.07);
        limb(joint,elbow,thick*.55);limb(elbow,tip,thick*.44);
        const count=Math.round(range(9,13)*age**.6),phase=range(0,tau);
        for(let j=0;j<count;j++){
          const u=j/count,ang=phase+golden*j+range(-.15,.15);
          const tilt=1.99-1.27*u+range(-.19,.19);
          const reach=Math.max(.05,1-Math.hypot(tx,tz));
          const len=Math.min(r*reach*range(.86,1.1),r*range(.43,.59)*(1-.38*u**3),
            (y+h-tip.y)/Math.max(.22,Math.cos(tilt)+.075),
            (tip.y-y-base)/Math.max(.18,-Math.cos(tilt)+.23));
          const color=new T.Color(0x638e51).lerp(new T.Color(0xa2bc5c),u*u);
          inst('leaf',tip.x,tip.y-(1-u)*.047*depth,tip.z,len*range(.244,.317),len,len*range(.49,.91),
            tint(color,range(.85,1.17)),[tilt,ang,range(-.22,.22),'YXZ'],4);
        }
      }
    }
  }
  // Ring profiles follow the parallel-transport frames of a single spline
  // through the crotch. Only the roots flare. No stacked cylinder joints.
  function branchWood(){
    const positions=[],indices=[],colours=[];
    const stem=(points,radii,facets)=>{
      const path=new T.CatmullRomCurve3(points),steps=points.length*7;
      const frames=path.computeFrenetFrames(steps,false);
      for(let j=0;j<=steps;j++){
        const v=j/steps,c=path.getPointAt(v),s=v*(radii.length-1),i=Math.min(Math.floor(s),radii.length-2);
        const thickness=T.MathUtils.lerp(radii[i],radii[i+1],s-i);
        for(let k=0;k<facets;k++){
          const u=tau*k/facets;
          const rib=Math.sin(5*u+v*1.9)+.45*Math.sin(9*u-v*.77);
          const radius=thickness*(1+(.044+.082*(1-v)**11)*rib);
          const p=c.clone().addScaledVector(frames.normals[j],Math.cos(u)*radius)
            .addScaledVector(frames.binormals[j],Math.sin(u)*radius);
          const light=(.62+.38*Math.min(1,v*8))*(1+.077*rib);
          const a=positions.length/3,b=k+1===facets?a-facets+1:a+1;
          positions.push(...p.toArray());colours.push(light,light,light);
          if(j)indices.push(a-facets,b-facets,b,a-facets,b,a);
        }
      }
      return path
    };
    const geometry=()=>{
      const g=new T.BufferGeometry();
      g.setAttribute('position',new T.Float32BufferAttribute(positions,3));
      g.setAttribute('color',new T.Float32BufferAttribute(colours,3));
      g.setIndex(indices);g.computeVertexNormals();
      return g
    };
    return {stem,geometry}
  }
  function treeFramework(x,y,z,h,r,bark,rad){
    const scaffold=[],{stem,geometry}=branchWood();
    const spine=Array.from({length:8},(_,i)=>V(x+r*.105*(Math.sin(1.11*i)-.043*i),y+h*(.097*i-.017),
      z+r*.101*(Math.sin(.88*i)+i*.044)));
    const leader=stem(spine,[1.47,1.04,.96,.88,.79,.68,.51,.23].map(t=>t*rad),21);
    for(let k=0;k<5;k++){
      const a=x*.07+2.4*k,origin=leader.getPointAt(.30+.116*k),run=r*(.31+.08*Math.cos(a));
      const elbow=origin.clone().add(V(Math.sin(a)*run,h*(.194-.026*k),Math.cos(a)*run));
      const kink=origin.clone().lerp(elbow,.49).add(V(2*Math.sin(a+1.3),-2.54,1.8*Math.cos(a+1.3)));
      const base=rad*(.57-.048*k);
      stem([origin,kink,elbow],[base,base*.81,base*.58],13);
      scaffold.push({elbow,a})
    }
    const obj=mesh(geometry(),bark);
    obj.material.name='bole';obj.material.flatShading=false;obj.material.vertexColors=true;
    return scaffold
  }
  function fittedCrown(p){
    const {x,y,z,h,r,type}=p;
    if(h<=0||r<=0)return;
    const tree=type==='tree',open=tree&&p.id==='T01';
    const soil=type==='pot'?.305*h/(p.previewHeightFactor||1):0;
    const fraction=Number.isFinite(p.crownBase)&&p.height>0
      ? clamp(p.crownBase/p.height,0,1) : open?.61:tree?.37:0;
    const base=Math.max(soil,h*fraction),depth=h-base;
    const age=Number.isFinite(p.ageFactor)?clamp(p.ageFactor,.4,2.4):1;
    if(open)return frangipani(p,base,age);
    const trunk=Math.min(r*.1,h*(tree?.031:.037));
    const hue=tree?(p.id==='T03'?0x3a6948:0x487340):0x53813a;
    const smooth=p.id==='S32'||p.id==='S47';
    const bark=smooth?0xcaa488:0x705842;
    const rootPt=vec(x,y+soil,z),fork=vec(x-.04*r,y+soil+(base-soil)*.78,z+.02*r);
    const scaffold=smooth?treeFramework(x,y,z,h,r,bark,trunk):[];
    if(!smooth)segment(rootPt,fork,trunk,bark,'stem');
    if(depth<=0)return;
    const phase=range(0,tau);
    // Keep very large future inventories responsive. Small stands receive
    // three tiers of branching, with spaces between the foliage masses.
    const crowded=model.plants.length>36,dense=model.plants.length>100;
    const sizeIndex=clamp(Math.sqrt((r+depth*.34)/(tree?48:25)),.72,1.18);
    const spread=age**.48*sizeIndex;
    const arms=Math.max(3,Math.round((dense?3:crowded?6:tree?13:8)*spread));
    const tips=dense?1:crowded?2:Math.round((tree?5:4)*age**.34);
    for(let i=0;i<arms;i++){
      const t=phase+i*golden+range(-.19,.19),u=i/arms;
      const d=r*Math.sqrt(u)*.66,a=vec(x+d*Math.sin(t),y+base+depth*(.78-.56*u),z+d*Math.cos(t));
      const start=smooth?scaffold.reduce((prev,cur)=>Math.cos(cur.a-t)>Math.cos(prev.a-t)?cur:prev).elbow:fork;
      const mid=start.clone().lerp(a,range(.4,.7));
      mid.x+=Math.sin(t+.42)*r*.094;mid.z+=Math.cos(t+.42)*r*.094;
      const thickness=trunk*(smooth?.232:.45);
      segment(start,mid,thickness,bark,smooth?'bole':'stem');
      segment(mid,a,thickness*.73,tint(bark,1.12),'twig');
      const size=crowded?.54:tree?.32:.41;
      for(let j=0;j<tips;j++){
        const theta=t+j*golden;
        const dist=j>0?r*range(.11,.21):0;
        const b=vec(a.x+Math.cos(theta)*dist,a.y+depth*range(-.112,.114),a.z+Math.sin(theta)*dist);
        if(j>0)segment(a,b,thickness*.43,0x86765b,'twig');
        const w=Math.min(r*size*range(.84,1.15),r-Math.hypot(b.x-x,b.z-z));
        const v=Math.min(depth*size*.78,y+h-b.y,(b.y-y-base)*2);
        inst('spray',b.x,b.y,b.z,w,v,w,tint(hue,range(.65,1.16)+.31*(1-u)),
          [range(-.39,.39),theta,range(-.32,.32),'YXZ']);
      }
    }
  }
  function specimen(p){
    const {x,y,z,h,r,type}=p;
    seed(p.id);
    id=p.id;tall=true;
    // In plan view +Z points down. Rotate all instance origins and local
    // bases about this plant's own root, keeping the position and ID stable.
    if(Number.isFinite(p.rotation)&&p.rotation%360){
      rootRotation=new T.Matrix4().makeTranslation(x,0,z)
        .multiply(new T.Matrix4().makeRotationY(-p.rotation*Math.PI/180))
        .multiply(new T.Matrix4().makeTranslation(-x,0,-z));
    }
    if(type==='pot')pot(x,y,z,r*.61/(p.previewWidthFactor||1),h*.32/(p.previewHeightFactor||1),0xb77959);
    if(!p.referenceOnly)fittedCrown(p);
    rootRotation=null;tall=false;
    const group=new T.Group();root.add(group);outlines.set(p.id,group);
    const height=y+.6, path=Array.from({length:49},(_,i)=>vec(x+Math.sin(tau*i/48)*r,height,z+Math.cos(tau*i/48)*r));
    trace(group,path,p.id==='T01');
  }
  function trace(group,path,subtle){
    const m=new T.MeshBasicMaterial({color:0xffe48b,transparent:true,opacity:subtle?.7:.93,depthTest:subtle,depthWrite:false});
    materials.add(m);
    const g=unit(new T.TubeGeometry(new T.CatmullRomCurve3(path,false,'catmullrom',.02),path.length*3,subtle?.39:2.3,5));
    const line=new T.Mesh(g,m);line.renderOrder=8;group.add(line);group.visible=false;
  }
  const floor=-65;
  const bind=(ref,ghost=false)=>{id=ref;tall=ghost};
  // Landmark shapes can keep the original material and instance selection
  // while replacing the shared geometry for just one registered variant.
  const siteForms=new Map();
  const registerForm=(kind,variant,geometry)=>siteForms.set(kind+'@'+variant,[unit(geometry)]);
  const {zones,plants,floorAt,groundHit,walkPath}=makeGround({T,model,inst,segment,plate,mesh,V,seed,rand,range,tint,choose,pot,lily,bankLily,hydrangea,bloom,petals,foliage,fittedCrown,bind,registerForm,branchWood});
  groundCover(zones);
  plants.forEach(specimen);
  // Each instanced form has one material and only the visible resolution is
  // drawn. Distance is measured per plant in world space. Hysteresis prevents
  // popping around the switch plane while panning or breathing at eye level.
  const groups=[];
  function fill(batch){
    const {matrices,colors,refs,meshes,level,transforms,tones}=batch;
    for(const m of meshes){m.count=0;m.userData.refs.length=0}
    for(let i=0;i<level.length;i++){
      const m=meshes[level[i]],j=m.count++;
      if(transforms){
        // Repack in source order without visiting one Matrix4 and Color
        // object per leaf. The picking reference moves with the same slot.
        const dst=m.instanceMatrix.array,rgb=m.instanceColor.array;
        for(let k=0;k<16;k++)dst[j*16+k]=transforms[i*16+k];
        for(let k=0;k<3;k++)rgb[j*3+k]=tones[i*3+k];
      }else{
        m.setMatrixAt(j,matrices[i]);m.setColorAt(j,colors[i]);
      }
      m.userData.refs.push(refs[i])
    }
    for(const m of meshes){
      m.visible=m.count>0&&(gumVisible||!m.userData.gum);
      if(m.count){
        m.instanceMatrix.needsUpdate=true;m.instanceColor.needsUpdate=true;
        m.computeBoundingSphere();m.boundingSphere.radius+=6;
      }
    }
  }
  for(const b of batches.values()){
    const forms=siteForms.get(b.k+'@'+b.variant)||botany.group[b.k]?.[b.variant]||[primitives[b.k]];
    b.meshes=forms.map(g=>{
      let o=new T.InstancedMesh(g,material(0xffffff,b.tall,b.k),b.matrices.length);
      o.castShadow=true;o.receiveShadow=true;o.userData.refs=[];
      o.userData.gum=b.refs[0]==='S23';
      o.name=b.k;o.userData.sway=sway[b.k]||0;
      if(forms.length>1)o.instanceMatrix.setUsage(T.DynamicDrawUsage);
      root.add(o);pickable.push(o);return o
    });
    b.level=new Uint8Array(b.matrices.length);
    if(forms.length>1){
      // Keep projection inputs contiguous. In an orbit only the eye and
      // lens change, not the translation of each leaf in its model matrix.
      const count=b.matrices.length;
      b.far=forms[0];b.motionFar=botany.motionForms.get(b.far);
      b.centers=new Float32Array(3*count);
      b.size=new Float32Array(count);
      b.still=new Uint8Array(count);
      for(let i=0;i<count;i++){
        const matrix=b.matrices[i],e=matrix.elements,j=3*i;
        b.centers[j]=e[12];b.centers[j+1]=e[13];b.centers[j+2]=e[14];
        b.size[i]=matrix.getMaxScaleOnAxis()**2;
      }
      const bounds=({umbel:[.044,.164],bloomCap:[.044,.132],cup:[.045,.143],
        leaf:[.078,.235],eucalypt:[.136,.345],spray:[.114,.35],strap:[.095,.31],grass:[.09,.23]})[b.k];
      b.near=bounds[1]**2;b.mid=bounds[0]**2;
      groups.push(b)
    }
    fill(b)
    if(forms.length>1){
      // The initial fill puts all instances in level zero, in the original
      // order. These immutable copies have the same precision as the GPU.
      b.transforms=b.meshes[0].instanceMatrix.array.slice();
      b.tones=b.meshes[0].instanceColor.array.slice();
      for(const mesh of b.meshes){
        if(!mesh.instanceColor)mesh.setColorAt(0,b.colors[0]);
        mesh.instanceColor.setUsage(T.DynamicDrawUsage);
      }
      b.matrices=null;b.colors=null;
    }
  }
  const eye=new T.Vector3(Infinity,Infinity,Infinity);
  let lastFocal=0,wasMoving=false,wasLight=false;
  function detail(camera,moving=false,light=false){
    moving=!!moving;
    light=moving&&!!light;
    const focal=camera.projectionMatrix.elements[5]**2;
    if(moving===wasMoving&&light===wasLight&&eye.distanceToSquared(camera.position)<.25&&Math.abs(focal-lastFocal)<.001)return;
    const switchFar=light!==wasLight;
    lastFocal=focal;wasMoving=moving;wasLight=light;eye.copy(camera.position);
    // The temporary bias is smaller than the spacing between adjacent
    // LODs. Preserve close-up detail and the settled hysteresis history
    // so an unchanged pose comes back to exactly the same meshes.
    const projection=focal*(moving?.32:1);
    for(const b of groups){
      let changed=false;
      const m=b.centers,history=moving?b.level:b.still;
      for(let i=0;i<b.level.length;i++){
        const j=3*i;
        const d2=(eye.x-m[j])**2+(eye.y-m[j+1])**2+(eye.z-m[j+2])**2;
        const projected=b.size[i]*projection/Math.max(.01,d2),current=history[i];
        const level=projected>b.near*(current===2?.77:1.14)?2:projected>b.mid*(current?.77:1.14)?1:0;
        if(!moving)b.still[i]=level;
        if(b.level[i]!==level){b.level[i]=level;changed=true}
      }
      if(switchFar&&b.motionFar)b.meshes[0].geometry=light?b.motionFar:b.far;
      if(changed)fill(b)
    }
  }
  const extent=new T.Box3();for(const o of root.children)if(o.visible)extent.expandByObject(o);
  const isGum=o=>o.userData.gum||o.userData.ref==='S23';
  const gum=pickable.filter(isGum),withoutGum=pickable.filter(o=>!isGum(o));
  return {root,zones,plants,extent,detail,floorAt,groundHit,walkPath,
    // Raycaster also intersects invisible objects. Exclude the tree before
    // raycasting so a click goes straight to the plant behind it.
    get pickable(){return gumVisible?pickable:withoutGum},
    setGumVisible(visible){
      if(visible===gumVisible)return;
      gumVisible=visible;
      for(const o of gum){
        o.visible=visible&&(!o.isInstancedMesh||o.count>0);
        o.castShadow=visible&&!ghosted;
      }
      root.dispatchEvent({type:'gumvisibility'});
    },
    select(key){outlines.forEach((o,k)=>{o.visible=k===key})},
    ghost(active){
      ghosted=active;
      for(const m of materials)if(m.userData.ghostable){
        m.transparent=active;m.opacity=active ? .13 : 1;m.depthWrite=!active;m.needsUpdate=true;
      }
      for(const o of root.children)if(o.material?.userData.ghostable)o.castShadow=!active&&(gumVisible||!isGum(o));
    },
    dispose(){
      root.children.forEach(o=>{if(o.isInstancedMesh)o.dispose()});
      leafMaps.dispose();materials.forEach(m=>m.dispose());geometries.forEach(g=>g.dispose());root.clear();
    }
  }
}

globalThis.buildGardenWorld=buildWorld;
})();
