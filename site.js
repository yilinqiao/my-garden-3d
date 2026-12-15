// Single continuous garden in local illustration units. No metric dimensions are inferred here.
'use strict';
globalThis.makeGround=function(ctx){
 const {T,model,inst,segment,plate,mesh,V,seed,rand,range,tint,choose,pot,lily,hydrangea,bloom,petals,foliage,fittedCrown,bind}=ctx;
 const clamp=(x,l,h)=>Math.min(h,Math.max(l,x)),lerp=(a,b,t)=>a+(b-a)*t;
 const box=(x,y,z,w,h,d,c,rot)=>inst('cube',x,y,z,w,h,d,c,rot);
 const rect=(x,z,w,d)=>[[x,z],[x+w,z],[x+w,z+d],[x,z+d]];
 // Only registered terrain and treads support a walking camera. This keeps
 // foliage, the roof, tiny tile joints and the bottom of the cutaway out.
 const floors=[],stepsXZ=[],walls=[];
 const tread=(x,z,w,d,y,overhead=false)=>stepsXZ.push([x,z,x+w,z+d,y,overhead]);
 const barrier=(x,z,u,v,r=3,overhead=false)=>walls.push([x,z,u-x,v-z,r*r,overhead]);
 const solid=(p,y,c,lo=-60)=>{
  const surface=plate(p,lo,y,c);
  if(lo===-60)floors.push(surface);
  return surface;
 };
 const pole=(a,b,r,c,k='tube')=>segment(V(...a),V(...b),r,c,k);
 const earth=0x715446,soil=0x614330,wood=0x805e44,iron=0x4a4a41,chalk=0xeeeade;
 const garden=0x847059,cream=0xcbb59a;
 const get=(key)=>model.structures.filter(s=>s.type===key),stairs=get('step');
 const top=stairs.at(-1),rise=top.y+top.h,drive=76+rise;
 const [ca,cb,cc,cd,ce,cf]=model.zones,upper=ce.y+76,arc=cf.y+76;
 const low=cb.y,edge=cc.y+34;
 const wallZ=x=>250+x*.46;
 const groundColor=0x645544;
 // The street pavement wraps the hedge and slopes down towards the woven gate.
 function strip(left,right,ystart,yend,color,base=-60,curb=false){
  const verts=[],sides=[];
  const add=(a,b,c)=>verts.push(...a,...b,...c);
  const a=left.map(([x,z],i)=>[x,ystart(i),z]),b=right.map(([x,z],i)=>[x,yend(i),z]);
  const f=p=>[p[0],curb?p[1]-4:base,p[2]];
  const apron=(p,q)=>{
   const a=f(p),b=f(q),u=[p[0],base,p[2]],v=[q[0],base,q[2]];
   sides.push(...a,...b,...v,...a,...v,...u)
  };
  for(let i=1;i<a.length;i++){
   const quad=(u,v,w,q)=>{add(u,v,w);add(w,q,u)};
   // Consistent upward normals keep the shadow bias outside the road.
   const u=a[i-1],v=a[i],w=b[i];
   if((v[2]-u[2])*(w[0]-u[0]) < (v[0]-u[0])*(w[2]-u[2]))quad(u,b[i-1],w,v);
   else quad(u,v,w,b[i-1]);
   quad(f(b[i-1]),b[i-1],b[i],f(b[i]));quad(a[i-1],f(a[i-1]),f(a[i]),a[i]);
   if(curb){apron(a[i-1],a[i]);apron(b[i-1],b[i])}
  }
  for(let n of [0,a.length-1]){add(a[n],b[n],f(b[n]));add(a[n],f(b[n]),f(a[n]))}
  const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(verts,3));g.computeVertexNormals();
  const o=mesh(g,color,!curb);o.material.side=T.DoubleSide;
  if(left!==right)floors.push(o);
  if(curb){
   apron(a[0],b[0]);apron(a.at(-1),b.at(-1));
   const side=new T.BufferGeometry();side.setAttribute('position',new T.Float32BufferAttribute(sides,3));side.computeVertexNormals();
   mesh(side,0x94745b,false).material.side=T.DoubleSide;
  }
 }
 bind(null);
 // V06 00:01–00:24 follows the same bed from the grey bag, around
 // the screen and onto its rear return. Distances are drawing units.
 // The gate stays on the short, perpendicular wall path farther inside.
 // Keep the deck at x=784. Across its long edge the owner estimates a
 // 2–3 m gap to the INSIDE of the screen. Use the 51-unit walking eye
 // as a local visual reference only. The bed stops before the D4 return.
 const rearEdge=881;
 const screenPath=new T.CatmullRomCurve3([
  [703,380],[766,379],[798,376],[836,367],[860,352],[874,330],
  [880,301],[rearEdge,264],[rearEdge,165],[rearEdge,0]
 ].map(([x,z])=>V(x,0,z)));
 const run=screenPath.getLength();
 const widthAt=d=>48+88*(1-T.MathUtils.smoothstep(d,-53,294));
 function bend(d){
  const t=clamp(d/run,0,1),p=screenPath.getPointAt(t),u=screenPath.getTangentAt(t);
  const fall=Math.max(0,d-100);
  // The street drops past the deck in V06 and in the cross-street
  // photograph. Set this relative fall by the visible X railing at
  // the low end. Keep road, roots, drip line and screen on one grade.
  const y=edge+(low+37-edge)*(1-T.MathUtils.smoothstep(d,0,71))
   -.14*fall*fall/(110+fall)-38*T.MathUtils.smoothstep(d,109,421);
  const point=w=>[p.x-u.z*w,p.z+u.x*w];
  return {d,y,point,width:widthAt(d)};
 }
 const nBend=Math.ceil(run/9);
 const sweep=Array.from({length:nBend+1},(_,i)=>bend(run*i/nBend));
 // V09 00:35–00:53 and V10 00:00–00:06. The street meets the brick
 // drive beside the arched bed. It does not cross the front-door axis.
 // F03 / F49, V09 00:54–01:12. The raised kerb ends at the point
 // of C01. The long low edge on the other side follows the private drive.
 // V05 00:00–00:09 and V09 00:52–01:02. The kerb first follows
 // the hedge, then turns away around the head of the cul-de-sac.
 const approach=[[0,247],[1,259],[3,269],[7,277],[13,284],[21,291],
  [32,296],[44,302],[55,308],[65,315],[74,323],[82,333],[89,344],
  [95,357],[100,372],[104,389],[107,408],[110,430],[113,456],[115,483],[117,510]];
 const tip=approach.length;
 const corner=[...approach,[121,512],[127,512],[165,508],[227,501],[311,493]];
 const bankStart=corner.length;
 const street=[[0,170],...corner,[410,508],[510,516],[615,518],[674,516]];
 // A rounded cut through the asphalt, not a surveyed far kerb. Independent
 // cross sections keep the wider outside of the turn from folding over.
 const pavement=street.map(([x,z],i)=>{
  if(!i)return [-62,170];
  if(i<=tip){
   const a=lerp(-1.17,1.77,i/tip);
   return [-158*Math.cos(a),359+205*Math.sin(a)];
  }
  if(i===tip+1)return [65,569];
  if(i===tip+2)return [104,572];
  return [x,z+60];
 });
 const turningArea=[...street.slice(0,tip+3),...pavement.slice(0,tip+3).reverse()];
 const west=Math.floor(Math.min(...turningArea.map(p=>p[0])));
 // Grade down the private drive. The final section meets the C02 slope.
 const elev=x=>lerp(drive-3,low+81,clamp((x-81)/230,0,1));
 const heights=street.map(([x],i)=>i<bankStart?elev(x)+1:low+[82,68,52,40,37][i-bankStart]);
 function sampleLine(points,x,k=1){
  for(let i=1;i<points.length;i++)if(x<=points[i][0]){
   const a=points[i-1],b=points[i];
   return lerp(a[k],b[k],clamp((x-a[0])/(b[0]-a[0]),0,1));
  }
  return points.at(-1)[k];
 }
 const rim=street.slice(bankStart).map(([x,z],i)=>[x,z,heights[i+bankStart]]);
 const curbZ=x=>sampleLine(rim,x),roadY=x=>sampleLine(rim,x,2);
 const kerbStart=street.length-1;
 for(const {y,point,width} of sweep){
  // Include the narrow outside strip under the bend camera in the
  // cutaway too. The border itself follows exactly the same curb.
  const inside=point(width),extra=18*T.MathUtils.smoothstep(inside[0],740,963);
  street.push(inside);pavement.push(point(width+60+extra));heights.push(y);
 }
 strip(street,pavement,i=>heights[i],i=>heights[i]-.65,0x71716e,-65,true);
 // Continue the pavement beyond the cutaway only for ground-level cameras.
 // No managed land, shadow casters or pick targets are added here.
 const verge=[];
 for(let i=1;i<street.length;i++){
  const [xx,zz]=street[i];
  const vertex=(k,w)=>[pavement[k][0]+(pavement[k][0]-478)*w,heights[k]-.65-w*8,pavement[k][1]+(pavement[k][1]-139)*w];
  const p=vertex(i-1,0),q=vertex(i,0),r=vertex(i,.57),t=vertex(i-1,.57);
  verge.push(...p,...t,...r,...p,...r,...q)
  if(i===street.length-1){
   // Keep the diorama cut at the property edge in the overview, but
   // continue the road into the distant trees at eye level.
   const end=[xx,heights[i],zz],far=heights[i]-36;
   const a=[xx-70,far,-395],b=[xx-10,far-1,-395],c=[r[0],far-6,-395];
   verge.push(...end,...q,...b,...end,...b,...a,...q,...r,...c,...q,...c,...b);
  }
 }
 // The rolled concrete lip and shallow gutter in V06 00:13 continue
 // around the turn. Shared cross sections avoid gaps on the outer radius.
 const lip=[[-.08,-.2,.82],[.02,2.23,.87],[.39,2.49,1],[2.33,2.5,1],
  [2.9,2.29,.98],[3.46,1.68,.93],[4.04,.75,.87],[4.61,.31,.77],
  [5.6,.12,.64],[6.9,.12,.74],[10.9,.15,.82],[11.4,-.25,.5]];
 const kerb=[],faces=[],shades=[];
 let kerbLength=0;
 for(let i=1;i<street.length;i++){
  if(i>tip&&i<bankStart)continue;
  const [x,z]=street[i],a=street[i-1],b=i===tip?street[i]:street[i+1]||street[i];
  const normal=V(a[1]-b[1],0,b[0]-a[0]).normalize();
  const join=i>1&&i!==bankStart;
  kerbLength=join?kerbLength+Math.hypot(x-a[0],z-a[1]):0;
  const profile=i===1?.16:i<=tip?1.32:i<kerbStart?.31:.67;
  for(const [j,[w,h,light]] of lip.entries()){
   const k=kerb.length/3;
   kerb.push(x+normal.x*w,heights[i]+(h>.31?h*profile:h),z+normal.z*w);
   const shade=light*(.988+.043*Math.sin(i*1.697+j*.23));
   shades.push(shade,shade,shade);
   if(join&&j>0){
    const prev=k-lip.length;
    faces.push(prev-1,prev,k,k,k-1,prev-1);
   }
   if(kerbLength>=39&&j>0&&j<lip.length-1){
    const v=p=>V().fromArray(kerb,p*3).add(V(0,.025,0));
    segment(v(k-1),v(k),.043,0x756657);
   }
  }
  // The rounded lip has an exposed cross section where the two roads meet.
  if(i===tip||i===bankStart){
   const first=kerb.length/3-lip.length;
   const knots=lip.map(([w,h])=>new T.Vector2(w,h>.31?h*profile:h));
   for(const face of T.ShapeUtils.triangulateShape(knots,[]))faces.push(...face.map(k=>first+k));
  }
  if(kerbLength>=39)kerbLength=0;
 }
 const gutter=new T.BufferGeometry();
 gutter.setAttribute('position',new T.Float32BufferAttribute(kerb,3));
 gutter.setAttribute('color',new T.Float32BufferAttribute(shades,3));
 gutter.setIndex(faces);gutter.computeVertexNormals();
 const concrete=mesh(gutter,0xa69d93,false).material;
 concrete.flatShading=false;concrete.vertexColors=true;
 const gRoad=new T.BufferGeometry();
 gRoad.setAttribute('position',new T.Float32BufferAttribute(verge,3));gRoad.computeVertexNormals();
 const road=mesh(gRoad,0x71716e,false);road.material.side=T.DoubleSide;road.material.name='asphalt';road.userData.scenery=true;road.visible=false;
 // Round the far shoulder behind the planted nose in V10. These background
 // strips do not extend the clickable lot or bridge the door to the street.
 const streetRounding=[],streetBase=[];
 // Link the verge below the last flowers to the distant road. This
 // shoulder is visible at eye level only, outside the editable garden.
 const endKerb=street.at(-1),vergeLevel=heights.at(-1);
 const endBank=[endKerb[0],vergeLevel,endKerb[1]],farBank=[endKerb[0]-70,vergeLevel-36,-395];
 streetBase.push(...endBank, ...farBank, 711,vergeLevel-30,-395,
  ...endBank,711,vergeLevel-30,-395, 711,vergeLevel-10,0);
 const streetEdge=[[0,170],[-20,169],[-43,162],[-62,148],[-93,135],[-144,116],[-224,99],[-356,69]];
 for(let i=1;i<streetEdge.length;i++){
  const section=([x,z])=>{
   const y=drive-2+.65*Math.max(-1,x/62)+Math.min(0,x+62)*8/540;
   return [[x,y,170+Math.max(0,-62-x)*.057],[x,y+.05,z],[x,y+2,-40]]
  };
  const [a,b,c]=section(streetEdge[i-1]),[d,e,f]=section(streetEdge[i]);
  streetRounding.push(...a,...b,...e,...a,...e,...d);
  streetBase.push(...b,...c,...f,...b,...f,...e)
 }
 for(const [positions,color] of [[streetRounding,0x71716e],[streetBase,0x635240]]){
  const g=new T.BufferGeometry();
  g.setAttribute('position',new T.Float32BufferAttribute(positions,3));g.computeVertexNormals();
  const obj=mesh(g,color,false);
  obj.material.side=T.DoubleSide;obj.userData.scenery=true;obj.visible=false
 }
 // The bend camera and the bend slider extend a few steps beyond the
 // cutaway on the visible continuation of the roadway.
 floors.push(road);
 // Leave room for the low slope under the deck. Never show the top
 // of the cutaway plinth through the soil when it falls below -60.5.
 plate([[0,-18],...street.slice(1).reverse()],-65,-60.5,groundColor,true,[rect(619.9,19,298.1,228)]);
 bind('C04');seed('entry');
 // F44–45, V08 00:15 and V10. Cut the gardenia bed out of the brick
 // apron. Both the channel at the top and the grille at the garage sill
 // are recessed in the clay paving. Heights are relative, not surveyed.
 const courtEdge=x=>x>=157?174-(x-157)*8/42:x>=91?163+(x-91)/6:x>=45?183-(x-45)*20/46:248-x*65/45;
 const apronHeight=x=>drive-12*clamp((x-199)/72,0,1);
 // Looking out through the dark door (x=274, z≈134), right is –Z.
 // The planted nose runs around the gum, bending the exit to the left.
 // The station coordinates are proportional to the footage, not surveyed.
 const gumX=43,gumZ=105;
 const island=[[0,170],[14,159],[31,140],[43,123],[57,112],[74,95],[92,71],[105,45],[114,17],[123,-16]];
 const soilEdge=x=>sampleLine(island,x);
 const paving=[...island,[274,-16],[274,76.4],[199,76.4],[199,166],[157,174],[91,163],[45,183],[0,248]];
 const surfacePoints=[...island.map(p=>p[0]),45,91,157,199].sort((a,b)=>a-b);
 const apron=(pts,z)=>strip(pts.map(x=>[x,soilEdge(x)]),pts.map(x=>[x,z(x)]),
  i=>apronHeight(pts[i])-.22,i=>apronHeight(pts[i])-.22,0x664a40);
 apron(surfacePoints,courtEdge);
 apron([199,271,274],()=>76.4);
 bind('L22');
 solid([[0,-16],...island],drive-.72,0x524233);
 barrier(gumX,gumZ,gumX,gumZ,14.5);
 bind('C04');
 barrier(273,-16,273,163,3);
 // A single indexed, chamfered herringbone mesh. Splitting bricks only at
 // the two slot drains prevents the dark seams turning into stepped edges.
 function pavers(neighbour){
  const xyz=[],colors=[],indices=[],cell=3.3;
  function brick(x0,x1,z0,z1){
   if(x1-x0<.28||z1-z0<.28)return;
   const c=tint(choose([0xba7b62,0xb6795f,0xba8268,0xb6806b,0xae755e,0xad6e56]),range(.78,1.13));
   const h=range(-.017,.018),k=xyz.length/3;
   for(const gap of [.052,.129]){
    const a=x0+gap,b=x1-gap;
    const shade=gap>.06?1:.49;
    for(const [u,v] of [[a,z0+gap],[a,z1-gap],[b,z1-gap],[b,z0+gap]]){
     xyz.push(u,apronHeight(u)+h+(gap>.06?0:-.2),v);
     colors.push(c.r*shade,c.g*shade,c.b*shade);
    }
   }
   indices.push(k+4,k+5,k+6,k+6,k+7,k+4);
   for(let n=0;n<4;n++){
    const a=k+n,b=k+(n+1)%4;
    indices.push(a,b,b+4,b+4,a+4,a);
   }
  }
  for(let j=neighbour?-44:-1;j<(neighbour?0:81);j++)for(let i=-2;i<83;i++){
   if((i+j)%2)continue;
   const v=((i+j)&2)!==0,u=1+i*cell,w=-16+j*cell;
   const start=Math.max(neighbour?142:0,u),end=Math.min(274,u+cell*(v?1:2));
   const z=Math.max(neighbour?-155:-16,w),q=Math.min(neighbour?-16:248,w+cell*(v?2:1));
   if(q<=z||end<=start)continue;
   const edge=z<109.4?[149.5,152.8,199,266.9,270.2,end]:[199,end];
   let a=start;
   for(const split of edge){
    const b=Math.min(split,end);
    if(b<=a)continue;
    if(z<109.4&&a>=149.5&&b<=152.8){a=b;continue}
    if(!neighbour&&a>=266.9&&b<=270.2&&z<76.4){a=b;continue}
    const limit=a>=199?76.4:Math.min(courtEdge(a),courtEdge(b));
    brick(a,b,neighbour?z:Math.max(z,soilEdge((a+b)/2)),Math.min(limit,q));a=b;
   }
  }
  const g=new T.BufferGeometry();
  g.setAttribute('position',new T.Float32BufferAttribute(xyz,3));
  g.setAttribute('color',new T.Float32BufferAttribute(colors,3));g.setIndex(indices);g.computeVertexNormals();
  const obj=mesh(g,0xfffcfb,false);
  obj.material.vertexColors=true;obj.material.name='cube';
  obj.userData.scenery=neighbour;obj.visible=!neighbour;
 }
 pavers(false);
 // Only the visible shared apron continues outside the cutaway. No
 // registration, picking, walking surface or cast shade beyond the edge.
 bind(null);pavers(true);
 const infill=new T.BufferGeometry();
 const infillPos=[];
 for(const [a,b] of [[142,199],[199,274]]){
  const p=(x,z)=>[x,apronHeight(x)-.24,z];
  infillPos.push(...p(a,-155),...p(a,-16),...p(b,-16),...p(b,-16),...p(b,-155),...p(a,-155));
 }
 infill.setAttribute('position',new T.Float32BufferAttribute(infillPos,3));infill.computeVertexNormals();
 const apronBacking=mesh(infill,0x694a40,false);
 apronBacking.userData.scenery=true;apronBacking.visible=false;
 function channel(x,start,end,c){
  const roll=x>199?Math.atan2(-12,72):0;
  const length=end-start,y=apronHeight(x),z=(start+end)/2;
  const rail=(u,w,h,d,z0=z)=>box(u,apronHeight(u)+h,z0,w,.12,d,c,[0,0,roll]);
  box(x,y-.15,z,3.23,.12,length,0x272423,[0,0,roll]);
  for(const u of [-1.48,0,1.48])rail(x+u,.19,.006,length);
  for(let t=start+.27;t<end;t+=.78)rail(x,3.02,-.022,.23,t);
 }
 bind('L02');
 channel(151.15,-16,109.4,0x3e403e);
 channel(268.55,-13,75.9,0x817f77);
 bind(null);
 const drainExtension=mesh(new T.BoxGeometry(3.2,.22,138.9).translate(151.15,drive+.04,-85.46),0x373734,false);
 drainExtension.userData.scenery=true;drainExtension.visible=false;
 // Individual curved gum leaves catch in the grate and along the wall.
 seed('court litter');bind('C04');
 for(let i=0;i<480;i++){
  const x=range(5,267),z=i%4?range(-13,163):range(2,77);
  if(!Garden.inside([x,z],paving))continue;
  const a=rand()*6.28,r=range(1.3,5.1),tintLeaf=tint(choose([0xc59b6c,0x955b40,0xcd9c6a,0xd3af82,0x987444]));
  const local=(u,w)=>V(x+Math.sin(a)*u+Math.cos(a)*w,0,z+Math.cos(a)*u-Math.sin(a)*w);
  const leaf=(t)=>{const p=local((t-.5)*r,r*.108*Math.sin(Math.PI*t));p.y=apronHeight(p.x)+.09+.11*Math.sin(3.142*t);return p};
  for(let k=0;k<3;k++)segment(leaf(k/3),leaf((k+1)/3),.079,tintLeaf,'twig',r*(k===1?.108:.067));
 }
 // Ground growth around the existing gum. The edge vegetation belongs to
 // the scene only and is not counted as independent managed specimens.
 bind('L22');seed('gum verge');
 for(let i=0;i<92;i++){
  const x=range(3,114),z=soilEdge(x)-range(2,23);
  if(Math.hypot(x-gumX,z-gumZ)<15)continue;
  const r=range(4,9);
  if(Math.abs(x-gumX)<17)lily(x,drive-.76,z,r);
  else foliage(x,drive-.5,z,r,choose([0x486939,0x5b7b42,0x436038,0x709455]));
 }
 for(let i=0;i<6;i++){
  const x=range(62,100),z=soilEdge(x)-range(17,27),h=range(18,54);
  segment(V(x,drive,z),V(x-3,drive+h,z),.93,0x806349,'stem');
  for(let j=0;j<29;j++){
   const a=j*2.4,b=j/29;
   inst('strap',x-3,drive+h,z,1.14,24-17*b,3+16*b,tint(0x758257),[.15,a,.08,'YXZ'],j%3);
  }
 }
 bind('C04');seed('entry');
 // F06, F08, F24, F26. Short tiled porch below the drive but OVER the
 // lower path. The guard follows the stair rake, then levels at the return.
 const porchY=76;
 solid(rect(208,98,66,66),porchY,0x968470);
 for(let i=0;i<6;i++)for(let j=0;j<8;j++)
  box(230+8*i,76.29,102.3+j*8.25,7.82,.59,8.05,tint(0xc79e78,.93+rand()*.12));
 // V03 00:04–00:06, V08 00:06–00:09 and 01:46. The last strip
 // is a narrow course of bricks. Both grey treads have deeper tops.
 // Keep the tile boundary, editable number of rises and total rise.
 const n=stairs.length,lipWidth=n===3?5:27/n,head=199+lipWidth;
 const w=n===1?27:(226-head)/(n-1);
 const stair=i=>[i===0?199:head+w*(i-1),i===0?lipWidth:w,drive-rise*i/n];
 barrier(173,164,273,164);
 seed('porch stone');
 for(let i=0;i<n;i++){
  const [x,depth,y]=stair(i),cx=x+depth*.5;
  tread(x,99,depth,66,y);
  box(cx,y-13.17,132,depth+.012,26,66,i===0?0x895d50:0x736b67);
  if(!i){
   for(let j=0;j<20;j++){
    box(cx+.14,y-.91,100.65+j*3.3,depth+.28,2.36,3.23,tint(0xb77e65,range(.77,1.1)));
    box(cx+depth*.5+.075,y-2.42,100.65+j*3.3,.18,.22,3.24,0x704c42)
   }
  }else{
   // Exposed dark joint beneath the projecting stone nosing.
   box(cx+.07,y-.67,132,depth+.14,1,65.98,0x524947);
   const top=new T.Shape();
   top.moveTo(x+.04,-99);top.lineTo(x+depth+.38,-99);
   top.lineTo(x+depth+.38,-165);top.lineTo(x+.04,-165);top.closePath();
   const slab=new T.ExtrudeGeometry(top,{depth:.67,bevelSegments:3,bevelThickness:.105,bevelSize:.095});
   slab.rotateX(-Math.PI/2);slab.translate(0,y-.51,0);mesh(slab,0x958e8d);
  }
  // Curled, pale gum leaves on the stone and beside the flowerpots.
  for(let j=0;j<Math.ceil(depth*1.7);j++){
   const px=range(x+.19*depth,x+.81*depth),pz=range(101,163);
   const theta=rand()*6.28,r=range(.6,2.18),k=range(-.52,.52);
   const tone=choose([0xd0b888,0xb39463,0xd6c9a4,0xb2a17a,0x825b3c]);
   const point=t=>V(px+Math.sin(theta)*t*r+Math.cos(theta)*k*(1-t*t),
    y+.36+.15*t*t,pz+Math.cos(theta)*t*r-Math.sin(theta)*k*(1-t*t));
   for(let s=0;s<4;s++)segment(point(s*.5-1),point(s*.5-.5),.062,tone,'twig',s===0||s===3?.084:.169);
  }
 }
 bind('L06');
 box(237,73.4,164.8,74,5,3.6,cream);
 box(240,51,164.1,67,40,1,0x392f25);
 for(let x=210;x<274;x+=3.55)box(x,51,165.2,1.17,40,1.3,0x846349);
 for(let y=31;y<72;y+=3.55)box(240,y,165.9,67,1.05,1,0x755942);
 for(let [x,y] of [[173,drive],[head,drive],[226,76],[250,76],[273,76]]){
  box(x,y+14.9,164,1.86,30,1.86,chalk);box(x,y+30.1,164,2.25,.62,2.25,cream)
 }
 for(const [x,u,y,v] of [[173,head,drive,drive],[head,226,drive,76],[226,250,76,76],[250,273,76,76]]){
  if(u<=x)continue;
  const at=(t,h)=>[lerp(x,u,t),lerp(y,v,t)+h,164];
  for(let h of [3.3,27.9,29.5])pole(at(0,h),at(1,h),h===29.5?1.65:1.08,chalk,'cube');
  for(const sign of [1,-1]){
   const gap=4.12/Math.hypot(u-x,v-y+sign*24);
   for(const [a,b] of [[0,.5-gap],[.5+gap,1]])pole(at(a,15.6+sign*24*(a-.5)),at(b,15.6+sign*24*(b-.5)),.94,chalk,'cube');
  }
  const ring=new T.TorusGeometry(4.12,.49,10,54);
  ring.translate(...at(.5,15.6));mesh(ring,chalk);
 }
 // S02, F44. Soil is below the adjacent bricks for the entire run.
 // The tiled entry sits lower still. Only the inner retaining face is seen
 // from the porch, with no cap rising out of the driveway.
 bind('S02');seed('three gardenias');
 const backBed=x=>apronHeight(x)-5.4;
 strip([[199,76.4],[271,76.4],[274,76.4]],[[199,99],[271,99],[274,99]],i=>backBed(i?271:199),i=>backBed(i?271:199),0x614735);
 for(let i=0;i<8;i++){
  const x=203.65+i*9.33,y=apronHeight(x)-1.7;
  box(x,(y+74)/2,98.3,9.21,y-74,1.4,tint(0xae9680),[0,0,-.154]);
 }
 for(const [x,z,r] of [[210.6,88,11.3],[232.7,87.4,12.8],[254.2,87.7,11.4]]){
  const y=backBed(x),root=V(x,y-.3,z),h=r*1.64;
  const phase=rand()*6.28;
  for(let k=0;k<35;k++){
   const a=k*2.4+phase,f=(k+.37)/35,m=Math.sqrt(1-f*f);
   const p=V(x+Math.cos(a)*m*r*.86,y+3+(h-4)*f,z+Math.sin(a)*m*r*.84);
   const s=range(4.5,7.1),tone=choose([0x4f6c2f,0x5b781e,0x36562e,0x658132,0x768c38]);
   segment(root,p,.28,0x6e563e,'twig');
   for(let j=0;j<3;j++){
    const b=a+2.4*j;
    inst('spray',p.x,p.y,p.z,s,s*.95,s,tint(tone,.64+.44*f+range(-.08,.15)),[.46*Math.sin(b),b,.41*Math.cos(b),'YXZ']);
   }
   if(k<8||k%2)continue;
   const end=V(p.x+2*Math.cos(a),p.y+3.6,p.z+2*Math.sin(a));
   segment(p,end,.11,0x66703e,'twig');
   const fresh=k%6===0;
   for(let j=0;j<7;j++){
    const b=a+j*2.4,s=(fresh?1.25:.81)*(1-j*.058);
    inst('leaf',end.x,end.y,end.z,s,s,s*.52,tint(fresh?0xfefae5:0x986d47),[1.36-j*.12,b,.12,'YXZ']);
   }
   inst('tuft',end.x,end.y+.22,end.z,.4,.48,.4,fresh?0xffebb5:0x9e7346)
  }
 }
 // Dark domed garden light nestled between the shrubs, V08 00:31.
 bind('L03');
 const lampY=apronHeight(230)+10;
 pole([230,backBed(230),89],[230,lampY,89],.52,0x242625);
 inst('tube',230,lampY-1.15,89,1.9,2.46,1.9,0xc4b68f);
 inst('tuft',230,lampY+.18,89,2.82,1.27,2.82,0x414344);
 inst('tube',230,lampY-.24,89,2.9,.42,2.9,0x252727);
 // The green-lidded bin appears in both door-facing shots. It is a
 // removable object in the photographs, not a structural boundary.
 bind('L02');
 {
  const x=186,z=87,y=drive;
  const body=0x363231,lid=0x24785e;
  box(x,y+18,z,17.5,30.2,16.6,body);
  box(x,y+33.7,z,18.5,2.2,17.7,0x232423);
  box(x,y+35.3,z,19.7,1.33,19.1,lid);
  box(x,y+36.1,z,15.3,.86,14.9,0x32906d);
  for(const s of [-1,1]){
   box(x-7.45,y+36.42,z+s*5.8,4.7,.83,1.33,0x287858);
   inst('tube',x-6.8,y+2.94,z+s*8.76,3,1.7,3,0x222123,[1.571,0,0]);
   inst('tube',x-6.8,y+2.94,z+s*9.5,1.45,.46,1.45,0x424041,[1.571,0,0]);
  }
  pole([x-9.55,y+34.1,z-8.5],[x-9.55,y+34.1,z+8.5],.71,0x282725);
 }
 // V03 00:00–00:10 and the reverse view V08 01:46 put the white
 // climber on the gardenia side of the doorway, the black support pot
 // at the opposite corner. Keep each ID pickable, including the stakes.
 seed('V08 porch plants');
 const tileY=porchY+.58;
 const tray=(x,y,z,d,w,h,color)=>{
  box(x,y+h*.42,z,d-.47,h*.84,w-.47,color);
  for(let j of [-1,1]){
   box(x,y+h*.89,z+j*(w-.46)*.5,d,h*.22,.46,tint(color,1.08));
   box(x+j*(d-.46)*.5,y+h*.89,z,.46,h*.22,w-.73,tint(color,1.04));
  }
  box(x,y+h*.85,z,d-.88,.19,w-.88,0x3d2e20);
  for(let i=0;i<16;i++){
   const q=range(.12,.34);
   inst('tuft',x+range(-.38,.38)*d,y+h*.85+.12,z+range(-.38,.38)*w,q,.16,q*1.6,tint(0x63523d),i*2.4);
  }
 };
 // Trumpet with five spiralling, overlapping lobes and a warm throat.
 // This variant is exclusive to S01 and shares the other petals' wind.
 {
  const xyz=[],rgb=[],ix=[],rows=14,cols=14;
  for(let j=0;j<5;j++)for(let y=0;y<=rows;y++)for(let x=0;x<=cols;x++){
   const u=x/cols-.5,v=y/rows,t=T.MathUtils.smoothstep(v,.33,1);
   const a=(j+u*(1.05+t*.35)+.48*t)*Math.PI*.4;
   const r=.083+.15*v+.80*t*(1-.71*u*u)+.019*t*Math.sin(6*a);
   const h=.72*(1-(1-v)**2.8)+t*(.14*u+.065*Math.sin(a*5+v*2)+.058*Math.sin(a*2));
   const k=xyz.length/3,s=T.MathUtils.smoothstep(v,.28,.59);
   xyz.push(Math.cos(a)*r,h,Math.sin(a)*r);rgb.push(.65+.39*v,.29+.74*s,.042+.94*s);
   if(x&&y)ix.push(k-cols-2,k-1,k,k-cols-2,k,k-cols-1)
  }
  const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(xyz,3));
  g.setAttribute('color',new T.Float32BufferAttribute(rgb,3));g.setIndex(ix);g.computeVertexNormals();
  ctx.registerForm('cup',9,g)
 }
 function staked(x,z,h,frame){
  const top=tileY+10;
  segment(V(x,tileY+8,z),V(x+.7,top+h+2,z),.36,0x996738,'stem');
  let prev=V(x,top-.8,z);
  for(let i=0;i<16;i++){
   const a=.71*i,b=top+h*(i+.43)/16,tip=V(x+.72*Math.cos(a)+.68*i/16,b,z+.68*Math.sin(a));
   segment(prev,tip,.19,0x638037,'twig');prev=tip;
   if(i%6===2)pole([x-.81,b,z],[x+1.34,b+.24,z],.22,0x478059);
   if(!frame&&i%3===0)continue;
   for(let j=0;j<(frame?3:1);j++){
    const theta=i*2.38+2*j+range(-.18,.18);
    const len=range(2.95,5.31)*(1-.021*i);
    const e=tip.clone().add(V(Math.sin(theta)*len*.63,range(.1,1.95),Math.cos(theta)*len*.63));
    segment(tip,e,.108,0x749141,'twig');
    for(let s of [-1,1])inst('leaf',e.x,e.y,e.z,.65*len,len,len,
     tint(frame?0x396334:0x629441,i>12?1.68:range(.75,1.19)),[range(.78,1.72),theta+s*.87,.2*s,'YXZ'],s===1?3:1);
    if(frame&&j===0&&i%3===1){
     const dir=V(Math.sin(theta),range(-.07,.64),Math.cos(theta)).normalize(),end=e.clone().addScaledVector(dir,1.57);
     segment(e,end,.16,0xc9bb6b,'twig');
     inst('cup',end.x,end.y,end.z,1.77,2.12,1.77,0xfffaf7,new T.Quaternion().setFromUnitVectors(V(0,1,0),dir),9)
    }
   }
  }
 }
 bind('S01');
 tray(265,tileY,106,10.3,10.5,11.1,0xb4a58d);
 staked(265,106,42,true);
 bind('S03');
 if(n>1)for(let i=1;i<Math.min(n,3);i++){
  const [x,d,y]=stair(i),r=Math.min(5.28,d*.464),px=x+d/2;
  pot(px,y+.27,106,r,1.39*r,i===1?0x85898a:0x343537);
  if(i===1)for(let f of [.3,.89])inst('lip',px,y+.27+r*f,106,r*(f>.5?.94:.83),r*.94,r*(f>.5?.94:.83),0x363232);
  for(let k=0;k<6;k++){
   const a=k*2.4,s=r*range(.44,.94);
   inst('leaf',px+Math.sin(a)*r*.4,y+.23+1.27*r,106+Math.cos(a)*r*.44,.63*s,s,s,tint(0x86a34a),[range(.44,1.46),a,.1,'YXZ'],3);
  }
 }
 // Sparse strap leaves in the small translucent pots on the floor.
 bind('S04');
 for(let [x,z] of [[229,103],[230,109],[232,115],[236,105]]){
  pot(x,tileY,z,2.7,4.7,0xb6ae9a);
  for(let j=0;j<4;j++)inst('strap',x,tileY+4.2,z,1.21,range(4,9),range(1,5),tint(0x649638),[.19,j*2.97+x,.17,'YXZ'],j%3);
 }
 bind('S05');
 pot(247,tileY,110,5.56,6.5,0xd0ae8d);
 foliage(247,tileY+5.4,110,7.9,0x628635);
 for(let i=0;i<18;i++){
  const a=i*2.4,d=range(2.1,6.1),x=247+Math.sin(a)*d,z=110+Math.cos(a)*d;
  const y=tileY+range(12.4,17)-.31*d,s=range(.99,1.73);
  segment(V(247,tileY+5,110),V(x,y,z),.12,0x5f843f,'twig');
  inst('cup',x,y,z,s,s,s,tint(choose([0xee2474,0xd53682,0xb64096,0xfa3987])),[range(.21,1.36),a,.24,'YXZ']);
 }
 bind('S06');
 pot(254,tileY,103,3.73,6.15,0x44554d);
 pole([254,82,103],[254,113,103],.28,0x816047);
 for(let i=0;i<11;i++){
  const a=2.4*i,s=range(1.7,3.95);
  inst('leaf',254,82.2+i*2.51,103,s*.85,s,s,tint(0x618b42),[1.1,a,.13,'YXZ'],1);
 }
 bind('S07');
 pot(264,tileY,156,5.49,11.4,0x292e30);staked(264,156,43,false);
 bind('L06');
 tray(247,tileY,156,17.5,9.4,7.62,0x5b493c);
 for(let y of [80,82])box(247,y,151.42,16.94,.17,.14,0x372e27);
 for(let i=0;i<5;i++)foliage(240+i*3.3,83.1,156,range(1.5,3.1),0x729250);
 pot(231.7,tileY,155,4.67,5.98,0xdad3c0);foliage(231.7,82,155,6.98,0x74942c);
 if(n>1)for(let i=1;i<Math.min(n,3);i++){
  const [x,d,y]=stair(i),r=Math.min(d*.45,4.93);
  pot(x+d*.5,y+.27,155,r,r*1.48,i===1?0xb67f54:0x40777a);
  foliage(x+d*.5,y+.24+r*1.25,155,r*(i===1?.65:1.58),i===1?0x6c9a37:0x578333);
 }
 // V08 01:40–01:44 shows two pairs of folded pocket planters,
 // both hung across the high horizontal rail, above the propagation trays.
 for(let j=0;j<4;j++){
  const x=177+j*6.8,tone=j<2?0xc9876b:0x994e65;
  const y=drive+19.1+Math.sin(j*2.17)*.27;
  box(x,y+5.4,162.9,6.57,10.86,.37,tone);box(x,y+10.8,164,6.57,.34,2.65,tone);
  const xyz=[],ix=[];
  for(let v=0;v<=9;v++)for(let u=0;u<=18;u++){
   const a=u*Math.PI/18,t=v/9,fold=Math.sin(8*a+.65*j+3*t);
   const f=Math.sin(a),k=xyz.length/3;
   xyz.push(x+(3.18-.23*t+.17*fold)*Math.cos(a),y+.45+t*6.4+1.56*(1-f)-.22*t*fold,
    162.8-f*(.57+3.09*t**.55+.18*fold));
   if(v&&u)ix.push(k-20,k-19,k,k,k-1,k-20);
  }
  const cloth=new T.BufferGeometry();cloth.setAttribute('position',new T.Float32BufferAttribute(xyz,3));
  cloth.setIndex(ix);cloth.computeVertexNormals();
  Object.assign(mesh(cloth,tone).material,{side:T.DoubleSide,flatShading:false});
  inst('tube',x,y+6.19,161.4,2.73,.32,1.53,0x513b2b);
  for(let k=0;k<6;k++)inst('strap',x,y+6.32,161.4,.42,range(2,6),range(1,2.4),tint(0x819450),[0,2.4*k,.24,'YXZ'],1);
 }
 tray(196,drive,155.5,12.3,11,6.11,0x524338);
 tray(180.5,drive,155.8,12.4,8.6,5.21,0xd6d7cc);
 for(let i=0;i<12;i++){
  const x=i<6?196:180.5;
  foliage(x+range(-4.4,4.4),drive+(i<6?5:4.2),155.8+range(-2.4,2.4),range(1.63,2.92),0x86a442);
 }
 seed('court after the gate');
 bind('C06');solid([[0,244],[44,177],[90,160],[125,167],[125,308],[0,253]],arc,0x77543e);
 // The bank drops ACROSS the walk. Along its length the path has no risers.
 // Each station gives both edges, path height and the height of the stone lip.
 const walkSections=[
  [259,166,310,166,36,60],[258,195,310,195,32,59],
  [260,226,310,226,27,55],[258,255,310,255,22,51],
  [260,287,310,287,17,49],[262,313,310,314,13,46],
  [265,333,310,320,11,44],[269,350,311,321,10,43],
  [274,363,316,322,9,43],[294,375,322,322,8,41],
  [321,391,334,320,7,39],[369,391,369,320,4,35],
  [427,391,427,320,1,19],[468,391,468,320,0,4],[493,391,493,320,0,0]
 ];
 const left=walkSections.map(s=>s.slice(0,2)),right=walkSections.map(s=>s.slice(2,4));
 const pathY=i=>low+walkSections[i][4],crest=i=>low+walkSections[i][5];
 bind('C02');
 strip(left,right,pathY,pathY,0x88715e);
 // F35–F43 / F48. Seen from the living room +Z runs to the left.
 // The four pads share the level of the driveway. The curved stone edging
 // below the pots turns away from the house to leave the red slope open.
 bind('C05');
 const bedRim=[[201,166],[202,195],[200,226],[192,255],[171,287],[143,313],[125,308]];
 const barkBed=[[125,167],[157,174],...bedRim];
 solid(barkBed,upper,0x924432);
 // Stations across the garden: upper rim, middle planting, front face of
 // the stones under the agapanthus and lower earth beside the path.
 const edgeX=[201,202,200,192,171,143,186,222,258,288,312];
 const frontX=[227,230,234,232,224,221,223,235,267,292,312];
 const innerZ=[166,195,226,255,287,313,333,350,363,375,391];
 const innerTop=[88,87,84,79,78,77,66,58,52,47,44];
 const midTop=[84,83,81,77,65,54,51,48,45,43,41];
 const below=[66,63,60,58,55,54,51,48,45,43,41];
 const innerProfile=innerZ.map((z,i)=>[z,edgeX[i],low+innerTop[i],frontX[i],low+midTop[i],low+below[i],left[i][0],crest(i)]);
 function courtY(x,z,level='auto'){
  const p=n=>sampleLine(innerProfile,z,n),a=p(1),b=p(3);
  if(level==='top'||(level==='auto'&&x<a&&z<313))return upper;
  if(x<b&&level!=='foot'){
   const u=clamp((x-a)/Math.max(.01,b-a),0,1);
   return lerp(p(2),p(4),u)+4*u*(1-u)*(.8*Math.sin(z*.16)+1.1*Math.sin(.27*x+.1*z));
  }
  return lerp(p(5),p(7),clamp((x-b)/Math.max(.01,p(6)-b),0,1));
 }
 // Both ends of each ribbon follow the same stations as the adjacent walk.
 function soilRibbon(near,far,yNear,yFar,n,colour,middle=false){
  const verts=[],tri=[];
  for(let k=0;k<=60;k++){
   const i=Math.min(9,Math.floor(k/6)),v=k/6-i;
   const sample=values=>lerp(values[i],values[i+1],v);
   const z=sample(innerZ);
   for(let j=0;j<=n;j++){
    const t=j/n,x=lerp(sample(near),sample(far),t);
    let y=lerp(sample(yNear),sample(yFar),t);
    if(middle)y+=4*t*(1-t)*(.8*Math.sin(z*.16)+1.1*Math.sin(.27*x+.1*z));
    const p=verts.length/3;verts.push(x,y,z);
    if(j&&k)tri.push(p-n-2,p-1,p,p-n-2,p,p-n-1);
   }
  }
  const g=new T.BufferGeometry();
  g.setAttribute('position',new T.Float32BufferAttribute(verts,3));g.setIndex(tri);g.computeVertexNormals();
  const bed=mesh(g,colour);bed.material.flatShading=false;bed.material.side=T.DoubleSide;
  bed.userData.court=middle?'planting':'lower';floors.push(bed);
 }
 const levels=a=>a.map(y=>low+y);
 soilRibbon(edgeX,frontX,levels(innerTop),levels(midTop),14,0x844730,true);
 soilRibbon(frontX,left.slice(0,11).map(p=>p[0]),levels(below),innerZ.map((z,i)=>crest(i)),9,0x725642);
 // Close the earth beneath the hedge where both borders turn the corner.
 strip([[125,308],[143,313],[186,333],[222,350],[258,363],[288,375],[312,391]],
       [[125,314],[143,321],[186,344],[222,365],[258,382],[288,395],[312,409]],
       i=>low+[77,77,66,58,52,47,44][i],()=>low+36,0x6c513f);
 solid([[292,385],[321,391],[321,421],[301,422]],low+35,earth);
 seed('stone below red mulch');
 function coping(path,hi,lo,regular){
  const top=path.map((p,i)=>hi(i)),base=path.map((p,i)=>lo(i)),face=[];
  for(let i=1;i<path.length;i++){
   const [x,z]=path[i-1],[xx,zz]=path[i],a=V(x,top[i-1],z),b=V(xx,top[i],zz);
   const c=V(x,base[i-1]-.4,z),d=V(xx,base[i]-.4,zz);
   face.push(...a.toArray(),...c.toArray(),...d.toArray(),...a.toArray(),...d.toArray(),...b.toArray());
   const len=Math.hypot(xx-x,zz-z),angle=Math.atan2(xx-x,zz-z);
   for(let j=0;j<3;j++)for(let s=0;s<len;){
    let w=Math.min(len-s,range(8,15));if(len-s-w<4)w=len-s;
    const t=(s+w/2)/len,p=a.clone().lerp(b,t),y=lerp(c.y,d.y,t),h=(p.y-y)/3;
    s+=w;if(h<.56)continue;
    const stone=tint(choose(regular?[0xbd9c7c,0xb08d74,0xa88466]:[0x827463,0x6c584b,0x94806d,0x786450]));
    inst('rubble'+(i+j+Math.floor(s))%4,p.x+range(-.6,.6),y+(j+.51)*h,p.z,range(2.4,3.4),h*.56,w*.525,
     stone,[range(-.12,.12),angle,range(-.13,.11),'YXZ']);
    if(rand()<.52)inst('spray',p.x+2,y+(j+.6)*h,p.z,3,2.3,4,tint(0x476333),rand()*6);
   }
  }
  const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(face,3));g.computeVertexNormals();
  mesh(g,0x5e4939).material.side=T.DoubleSide;
 }
 bind('L16');coping(bedRim.slice(0,6),()=>upper,i=>low+innerTop[i],true);
 bind('L05');coping(frontX.slice(0,6).map((x,i)=>[x,innerZ[i]]),i=>low+midTop[i],i=>low+below[i],false);
 // V08 02:41–02:52, F40. A flexible black fluted edge only at the foot
 // of the red mulch. Its exposed height is illustrative (owner: about 10 cm).
 bind('L13');
 const border=t=>{
  const z=287+50*t,x=sampleLine(innerProfile,z,3)-1.8+1.1*Math.sin(t*11);
  return V(x,courtY(x,z,'mid'),z);
 };
 for(let i=0;i<80;i++){
  const p=border(i/80),q=border((i+1)/80),h=3.32+.19*Math.sin(i*1.83);
  const centre=p.clone().lerp(q,.5);
  box(centre.x,centre.y+h*.37,centre.z,.49,h*1.4,p.distanceTo(q)*1.05,0x272727,Math.atan2(q.x-p.x,q.z-p.z));
  segment(p.add(V(0,h,0)),q.add(V(0,h,0)),.21,0x171a18);
 }
 // The compacted lower shelf is mostly bare in F08/F35. Keep the path
 // behind its stone edge free all the way to the lattice.
 seed('lower shelf');bind('L05');
 for(let k=0;k<910;k++){
  const z=range(170,333),x=range(sampleLine(innerProfile,z,3)+2,sampleLine(innerProfile,z,6)-1);
  const y=courtY(x,z);
  inst('ball',x,y+.15,z,range(.12,.42),.16,range(.37,1.85),tint(choose([0x574333,0xb68b62,0x88735d,0x775342])),rand()*6);
  if(k%17===0)inst('spray',x,y,z,range(2,5),range(1,4),3,tint(0x456b36),rand()*6);
 }
 for(let i=0;i<10;i++){
  const x=i<5?252-i*3:range(241,255),z=i<5?177+i*2:range(182,209);
  let p=V(x,courtY(x,z),z);
  for(let k=0;k<(i<5?8:5);k++){
   const b=p.clone().add(V(range(-2,2),range(4,8),range(-2,2)));
   segment(p,b,.34,0x654631,'twig');
   inst('spray',b.x,b.y,b.z,range(6,10),6,7,tint(0x345934),rand()*6);p=b;
  }
 }
 bind('C06');
 const gardenWall=(points,lo,hi,depth=8)=>{
  for(let i=1;i<points.length;i++){
   const [x,z]=points[i-1],[xx,zz]=points[i],len=Math.hypot(xx-x,zz-z),rot=-Math.atan2(zz-z,xx-x);
   let rows=Math.max(1,Math.round((hi-lo)/10));
   for(let j=0;j<rows;j++){
    let count=Math.ceil(len/range(16,24)),h=(hi-lo)/rows;
    for(let k=0;k<count;k++){
     let q=(k+.5)/count;
     box(lerp(x,xx,q),lo+h*(j+.5),lerp(z,zz,q),len/count-.45,h-.47,depth+rand()*1.5,tint(0x735a46,range(.68,1.17)),rot);
    }
   }
  }
 };
 gardenWall([[7,237],[44,178],[91,162],[152,173]],arc-6,arc+2.2,4.3);
 // Dry-laid irregular masonry. Each course follows the grade around the
 // outside of the elbow. The joints are staggered rather than painted on.
 seed('rock wall');
 for(let i=1;i<left.length;i++){
  const [x,z]=left[i-1],[u,v]=left[i],len=Math.hypot(u-x,v-z);
  const dx=(u-x)/len,dz=(v-z)/len,heading=-Math.atan2(dz,dx);
  bind(i<7?'L05':'L33');
  const courses=Math.min(4,Math.ceil(Math.max(crest(i-1)-pathY(i-1),crest(i)-pathY(i))/9));
  for(let j=0;j<courses;j++){
   for(let d=0;d<len;){
    let size=Math.min(len-d,range(10,18));
    if(len-d-size<5)size=len-d;
    let t=(d+size*.5)/len,h0=lerp(pathY(i-1),pathY(i),t),h1=lerp(crest(i-1),crest(i),t);
    if(h1-h0<2.5){d+=size;continue}
    let h=(h1-h0)/courses,y=h0+(j+.5)*h;
    const px=x+dx*(d+size*.5),pz=z+dz*(d+size*.5);
    const tone=tint(choose([0x9d8066,0x846857,0x796655,0xa08d76,0x847860]),range(.79,1.13));
    const a=heading+range(-.08,.08);
    inst('rubble'+(Math.floor(d+j+i)%4),px,y,pz,size*.517,h*range(.52,.58),range(3,4.7),tone,[range(-.09,.09),a,range(-.14,.14),'YXZ']);
    if(rand()<.41){
     inst('ball',px+dz*3,y+.33*h,pz-dx*3,size*.38,.7,1.21,tint(0x67613c),a);
     if(j===courses-1)inst('spray',px,h1,pz,3.8,3,3.6,0x547935,rand()*6);
    }
    d+=size;
   }
  }
  bind('C02');
  for(let k=0;k<len*1.15;k++){
   let t=rand(),f=rand()**2*.87+.07;
   let px=lerp(lerp(x,u,t),lerp(right[i-1][0],right[i][0],t),f);
   let pz=lerp(lerp(z,v,t),lerp(right[i-1][1],right[i][1],t),f);
   inst('ball',px,lerp(pathY(i-1),pathY(i),t)+.18,pz,range(.23,.66),.21,range(.54,2.28),tint(choose([0x927156,0xb09977,0x563f26,0x87623c])),rand()*6);
  }
 }
 // The four stepping stones sit flush with the mulch. F06/F07 show the
 // slight change in direction towards the shrub on the left of the bowl.
 bind('L08');
 const pads=[[158,184,9.1,8.4],[160,211,10.3,8.8],[166,246,9.6,8.2],[163,270,8.8,7.9]];
 for(const [x,z,rx,rz] of pads){
  const shape=Array.from({length:11},(_,i)=>{
   const a=i*2*Math.PI/11,r=range(.81,1.12);return [x+Math.cos(a)*rx*r,z+Math.sin(a)*rz*r]
  });
  const g=new T.ExtrudeGeometry(new T.Shape(shape.map(([x,z])=>new T.Vector2(x,-z))),{depth:1,bevelSegments:3,bevelThickness:.51,bevelSize:.72});
  g.rotateX(-Math.PI/2);g.translate(0,upper-.38,0);mesh(g,0x8a827e);
 }
 const basin=new T.LatheGeometry([[0,0],[9,0],[9,2],[7,4],[5.6,26],[7,28],[8,29],[8,31],[11,32],[13,34],[13,37],[11,37.4],[10.3,35],[7,34],[0,33.5]].map(p=>new T.Vector2(...p)),42);
 basin.translate(135,upper,259);mesh(basin,0xae9f89);
 inst('tube',135,upper+35,259,9.8,.42,9.8,0x4d594e);
 bind('L04');
 for(let i=0;i<2680;i++){
  let x=range(126,225),z=range(170,332);
  const inside=Garden.inside([x,z],barkBed);
  if(!inside&&(z<250||x<sampleLine(innerProfile,z,1)||x>border(clamp((z-287)/50,0,1)).x-1))continue;
  if(pads.some(([a,b,w,h])=>((x-a)/w)**2+((z-b)/h)**2<1))continue;
  const y=inside?upper:courtY(x,z);
  inst('ball',x,y+.18,z,range(.18,.65),range(.09,.34),range(.54,2.1),tint(choose([0x803329,0x99432e,0xba5533,0x663426,0x9a341f])),rand()*6);
 }
 for(let k=0;k<24;k++){
  const x=k%2?range(129,143):range(177,192),z=range(179,254);
  if(pads.some(([a,b])=>Math.hypot(x-a,z-b)<15))continue;
  foliage(x,upper,z,range(4.1,7),choose([0x599243,0x536b35,0x478c45]));
  for(let j=0;j<4;j++)inst('cup',x+range(-3,3),upper+range(5,8),z+range(-3,3),1.6,1.6,1.6,k%3?0xf5e9da:0xe4739b,[rand(),j,0,'YXZ']);
 }
 // F41/F48. Leave gaps between small groups near the steps and the basin.
 for(const [x,z,r,h,c] of [[191,183,7,9,0x674439],[185,197,5.2,6.7,0x544a40],
   [193,204,4,4.5,0x9d6754],[181,232,6,7.4,0x894933],[182,245,4.3,6,0x524235]]){
  pot(x,upper,z,r,h,c);lily(x,upper+h-.3,z,r*1.43);
 }
 // F41. The opening between the pot ledge and the agapanthus is narrow.
 // A few clay pots remain at the turn. The fern fans below use the same
 // pinnate mesh as the reference fronds by the back gate.
 bind('L08');
 pot(171,upper,261,7.1,11,0xb36347);
 for(let j=0;j<6;j++)inst('spray',171,upper+11+j*2,261,9+j,7,12,tint(0x688c3b),j*2.4);
 seed('arched bed');
 bind('S22');
 // V09 00:09–00:30. Leave breathing room around the black nursery pot
 // and the small border hydrangea. Strap leaves mass under the camellia.
 for(let i=0;i<30;i++){
  const x=range(103,120),z=range(201,wallZ(x)-9);
  lily(x,arc,z,range(7,13));
 }
 bind('S19');hydrangea(43,arc,217,21,petals.pink);
 for(const [id,x,z,r,palette,heads] of [
  ['S17',95,227,13,[0xf2edde,0xd9d1a5],4],
  ['S18',77,219,10,[0xd2ad7e,0xc8b485,0xe1cfaa],4],
  ['S20',72,183,8,[0xed9bc1,0xda83ac],3]
 ]){
  bind(id);
  const inPot=id==='S18',y=arc+(inPot?8:0),root=V(x,y,z);
  if(inPot)pot(x,arc,z,6.5,8.7,0x2c3031);
  for(let k=0;k<heads+5;k++){
   const a=k*2.4+range(-.22,.22),run=r*range(.26,.72);
   const tip=V(x+run*Math.sin(a),y+r*(k<heads?range(.94,1.4):range(.59,.95)),z+run*Math.cos(a));
   segment(root,tip,r*.022,0x6e7039,'twig');
   for(let j=0;j<3;j++){
    const p=root.clone().lerp(tip,.34+.24*j);
    for(const sign of [0,Math.PI]){
     const len=r*range(.37,.56);
     inst('leaf',p.x,p.y,p.z,len*.68,len,len,tint(j===2?0x648f40:0x426d36),
       [range(1.43,2.01)-j*.14,a+sign+1.53*j,range(-.31,.31),'YXZ']);
    }
   }
   if(k<heads)bloom(tip.x,tip.y,tip.z,r*range(.29,.36),palette);
  }
 }
 // F42–F43. The low dark edge is mostly covered. Strap leaves reach the
 // paving, with a loose scattering of white heads, species left open.
 seed('F43 verge');bind('S22');
 for(const [x,z,r] of [[116,183,15],[107,188,16],[113,200,13],[97,182,14],[102,196,16],[85,187,11]]){
  ctx.bankLily(x,arc-.24,z,r,'bare');
  for(let i=0;i<12;i++){
   const a=i*2.4+rand(),h=range(7,15),l=range(9,17);
   const rotation=[range(.12,.53),a,range(-.23,.23),'YXZ'];
   inst('strap',x,arc,z,2.45,h,l,tint(0x64813c),rotation,3);
   inst('strap',x,arc+.085,z,.42,h,l,tint(0xdbe298),rotation,3);
  }
 }
 bind('L20');
 for(let i=0;i<56;i++){
  const x=range(66,139),z=courtEdge(x)+range(3,12),height=range(2,6);
  const base=V(x,x>125?upper:arc,z);
  inst('spray',x,base.y+height*.45,z,range(4,7),height,5,tint(choose([0x52763e,0x729343,0x4e6934])),i*2.4);
  if(x<92||i%3===0)continue;
  const p=base.clone().add(V(range(-3,3),range(9,21),range(-3,2)));
  segment(base,p,.106,0x658040,'twig');
  const a=i*2.4,tilt=range(.13,.78),s=range(.94,1.84);
  const head=new T.Quaternion().setFromEuler(new T.Euler(tilt,a,0,'YXZ'));
  for(let j=0;j<13;j++){
   const q=head.clone().multiply(new T.Quaternion().setFromEuler(new T.Euler(range(1.16,1.58),j*.483,0,'YXZ')));
   inst('leaf',p.x,p.y,p.z,s*.47,s,s*.52,tint(0xfff9ee),q,3);
  }
  inst('tuft',p.x,p.y+.1,p.z,.37*s,.24*s,.37*s,0xdeb64a,head);
 }
 // F48: one mature mound spilling over the low stone face. Only isolated
 // flower stalks rise above the much denser canopy of strap leaves.
 seed('window bank');bind('S11');
 for(let i=0;i<54;i++){
  const t=i*2.39996,d=Math.sqrt((i+.3)/54);
  const z=242+28*d*Math.sin(t),x=219+12*d*Math.cos(t)+2*Math.sin(z*.22);
  const r=(1.42-.56*d)*range(13,18.8),y=courtY(x,z)-.41;
  const kind=[11,30].includes(i)?'blue':[13,18,27,33,38].includes(i)?'bud':'bare';
  ctx.bankLily(x,y,z,r,kind);
  if(x<221)continue;
  for(let j=0;j<10;j++){
   const a=Math.PI*.51+range(-.93,.93),l=range(10,18);
   inst('strap',x,y,z,range(1.8,3.1),range(9,16),l,tint(choose([0x5c782f,0x547139,0x49622b,0x7b8539])),
    [range(.33,.89),a,range(-.11,.13),'YXZ']);
  }
 }
 for(const [x,z] of [[210,273],[209,281],[213,286],[211,292],[218,294]]){
  ctx.bankLily(x,courtY(x,z)-.42,z,range(10,14),z===286?'blue':'bare');
 }
 // Variegated, arching leaves under the tree ferns (S50, F48).
 seed('spider plant');bind('S50');
 for(let n=0;n<10;n++){
  const x=range(221,231),z=range(177,208),y=courtY(x,z)-.3;
  for(let j=0;j<15;j++){
   const rot=[range(.15,.89),j*2.4+n,range(-.21,.21),'YXZ'];
   const h=range(5.1,12.5),l=range(6.3,13.8);
   inst('strap',x,y,z,1.14,h,l,tint(0x557342),rot,3);
   inst('strap',x,y+.09,z,.46,h,l,tint(0xccd898),rot,3);
  }
 }
 seed('left of agapanthus');bind('S09');
 const lilac=[0xafa2e5,0xb8b4ea,0xcaafdf,0xad9cd6];
 hydrangea(195,courtY(195,279),279,14.3,lilac);
 hydrangea(200,courtY(200,268),268,10.8,lilac);
 bind('S12');foliage(202,courtY(202,308),308,10,0x436544);
 for(let k=0;k<4;k++){
  const y=courtY(202,308);
  let a=V(202,y,308),b=V(202+range(-7,7),y+range(12,18),308+range(-6,6));
  segment(a,b,.34,0x704c64,'twig');
  for(let j=0;j<6;j++)inst('cup',b.x+rand(),b.y-j*1.4,b.z,1.4,1.6,1.5,tint(0x9160c4),[.6,j,0])
 }
 // Owner linked both of the small plants in F40 to the V08 records.
 // Keep them separate and vegetative, as in the December photograph.
 for(let [ref,x,z] of [['S14',228,329],['S15',229,304]]){
  const y=courtY(x,z);
  bind(ref);
  const sage=ref==='S14',root=V(x,y-.18,z);
  // F40 shows low, green shoots. Opposite pairs on the salvia and
  // broad divided leaves on petioles for the windflower, without blooms.
  for(let k=0;k<14;k++){
   const a=k*2.4,d=Math.sqrt((k+.3)/14),h=range(8,12)-4*d;
   const p=V(x+Math.sin(a)*d*6,y+h,z+Math.cos(a)*d*5);
   segment(root,p,.106,sage?0x958160:0x839451,'twig');
   const tone=sage?choose([0x678762,0x518055,0x739c69]):choose([0x6c9a45,0x749538,0x539442]);
   if(sage)for(let j=0;j<3;j++){
    const q=root.clone().lerp(p,.36+j*.32);
    for(const side of [0,Math.PI]){
     const l=range(2.7,4.5)-j*.5;
     inst('leaf',q.x,q.y,q.z,l*.58,l,l,tint(tone,.78+j*.22),[1.19-j*.21,a+j*1.57+side,range(-.23,.23),'YXZ'],1);
    }
   }else for(const j of [-1,0,1]){
    const l=range(3.7,5.1)-Math.abs(j)*1.2;
    inst('leaf',p.x,p.y,p.z,l*.78,l,l,tint(tone,range(1,1.42)),[range(.83,1.58),a+j*1.04,range(-.3,.3),'YXZ'],j?3:2);
   }
  }
 }
 seed('court crowns');
 for(let [id,x,z,y,r,h] of [['S21',109,237,arc,23,66],['S08',154,289,upper,16,43],['S13',203,326,courtY(203,326),14,53]]){
  bind(id);fittedCrown({x,z,y,r,h,type:'tree'});
 }
 // V08 02:57. Forks terminate in a rosette, with bells hanging clear below.
 bind('S16');
 {
  const root=V(249,courtY(249,299),299),fork=V(248,low+82,299),bark=0x938971;
  segment(root,fork,1.63,bark,'stem');
  const xyz=[],rgb=[],ix=[],sides=80,rings=26;
  for(let i=0;i<13;i++){
   const a=i*2.4,dx=Math.sin(a),dz=Math.cos(a),y=low+range(114,143);
   const tip=V(248+dx*(i<10?25:9),y+(i>=10?9:0),299+dz*(i<10?23:8));
   const elbow=V(248+dx*16,lerp(fork.y,tip.y,.54),299+dz*14);
   const foot=i===0?root:fork.clone().lerp(root,(i%3)*.105);
   segment(foot,elbow,i===0?1.34:.86,bark,'stem');
   segment(elbow,tip,.69,0x969071,'stem');
   for(let j=0;j<9;j++){
    const ang=a+2.4*j,size=17.8-j*.88+1.3*Math.sin(i+j);
    const bud=tip.clone().lerp(elbow,.024*j);
    const end=bud.clone().add(V(2*Math.sin(ang),1.2,2*Math.cos(ang)));
    segment(bud,end,.19,0x83944b,'twig');
    inst('leaf',end.x,end.y,end.z,size*.51,size,size,j<3?0x94b948:0x689441,
     [1.04+j*.119+.22*Math.sin(i*2+j),ang,.31*Math.sin(j+a),'YXZ']);
   }
   if(i%2===0)inst('spray',elbow.x,elbow.y,elbow.z,10,13,9,0x68934d,a);
   // A green calyx transitions to a fluted tube. A cream or peach lip curls
   // upwards at the tips. All the bells share one indexed, two-sided mesh.
   const start=xyz.length/3,len=18.4+2.8*Math.sin(a+1);
   const colour=new T.Color([0xffcf96,0xfff6d9,0xffe197,0xffe8c5][i%4]);
   for(let k=0;k<=rings;k++){
    const s=k/rings,flare=s**5,roll=s**12;
    for(let j=0;j<sides;j++){
     const t=a+2*Math.PI*j/sides+.35*s,lobe=.5+.5*Math.cos(5*t-1.43*s);
     const vein=Math.cos(15*t-4*s);
     const r=(.50+1.34*s+flare*(2.71+1.72*lobe**3))*(1+.038*vein+.08*s*Math.sin(3*t+i)+.024*roll*Math.sin(27*t));
     const c=new T.Color(0x859945).lerp(colour,clamp(2.4*s-.32,0,1));
     c.multiplyScalar(.85+.16*lobe+.14*flare+.051*vein+.025*Math.sin(30*t));
     xyz.push(tip.x+2*dx*s+r*Math.cos(t),tip.y-len*s+roll*(2.78*lobe**4+.59*Math.sin(t*3+i)),tip.z+1.7*dz*s+r*Math.sin(t));
     rgb.push(c.r,c.g,c.b);
     if(k){
      const p=start+(k-1)*sides+j,q=start+(k-1)*sides+(j+1)%sides;
      ix.push(p,q,q+sides,p,q+sides,p+sides);
     }
    }
   }
  }
  const bells=new T.BufferGeometry();
  bells.setAttribute('position',new T.Float32BufferAttribute(xyz,3));
  bells.setAttribute('color',new T.Float32BufferAttribute(rgb,3));
  bells.setIndex(ix);bells.computeVertexNormals();
  Object.assign(mesh(bells,0xfffffe).material,{name:'trumpet',side:T.DoubleSide,vertexColors:true,flatShading:false,roughness:.57});
 }
 // The tall hedge turns from the drive towards the house. All of it is visible from both sides.
 seed('hedge');
 function hedging(x,z,u,v,b,h,ref,rad=17){
  barrier(x,z,u,v,rad*.57);
  bind(ref,true);
  const length=Math.hypot(u-x,v-z),n=Math.ceil(length/(rad*.85));
  const tx=(u-x)/length,tz=(v-z)/length;
  for(let j=0;j<=n;j++){
   let a=lerp(x,u,j/n),d=lerp(z,v,j/n),height=h*range(.955,1.045);
   pole([a,b,d],[a,b+height*.84,d],1.42,wood,'stem');
   for(let m=0;m<3;m++){
    // A shaded interior, staggered shoots on each clipped face and an
    // extra return at either exposed end. Leave the forked bases visible.
   const y=b+height*(.247+.277*m);
   // F42 and F43 show almost no sky through the clipped face. Offset
   // inner shoots to fill the centre without widening its walking boundary.
   if(ref==='L11'&&j<n){
    const side=Math.sin(j*2.11+m);
    inst('spray',a+tx*rad*.41+side*tz*3,y+height*.053,d+tz*rad*.41-side*tx*3,rad*1.29,height*.207,rad*1.28,
     [0x274328,0x2e532b,0x406133][m],[.63*side,j*1.16-m,.48,'YXZ'],m%2);
   }
    const hue=[0x466f3e,0x547f40,0x709447][m];
    inst('spray',a,y,d,rad*1.04,height*.205,rad*1.04,tint(0x355d34),rand()*6.28);
    for(let k=0;k<8;k++){
     const t=rand()*6.28,side=k%2?1:-1;
     const along=rad*(.26*Math.sin(t*2)+.14*side),out=side*rad*(.76+.13*Math.cos(t));
     const level=y+height*((Math.floor(k/2)-1.5)*.067+range(-.022,.022));
     const px=a+along*tx-out*tz,pz=d+along*tz+out*tx;
     pole([a,level-height*.075,d],[px,level,pz],.43,0x796e50,'twig');
     const outer=side===1?.74:1;
     inst('spray',px,level,pz,rad*.85*outer,height*.149*outer,rad*.84*outer,tint(hue),[.44*Math.cos(t),t,.38*Math.sin(t),'YXZ']);
    }
    if(!j||j===n){
     for(let k=0;k<6;k++){
      const s=j?1:-1,t=2.4*k+m,across=rad*.43*(k%2?1:-1);
      const px=a+s*rad*.71*tx-across*tz,pz=d+s*rad*.71*tz+across*tx;
      const level=y+height*((k-2.5)*.044+.012*Math.cos(t));
      inst('spray',px,level,pz,rad*.85,height*.145,rad*.83,tint(hue,.96+.14*Math.cos(t)),[.36,t,-.19,'YXZ']);
     }
    }
   }
  }
  bind(ref);
 }
 const hedgeHeight=get('hedge');
 hedging(17,257,210,345,Math.min(arc,upper)-11,hedgeHeight[1].h+13,'L11');
 // The L26 return thickens towards the private drive, keeping the
 // inner hedge and wall-side path in place. F03 / V05 00:26–00:33.
 const returnLine=[[208,344],[226,377],[253,420],[277,432],[301,438]];
 const hedgeZ=x=>x<=208?wallZ(x):sampleLine(returnLine,x);
 hedging(208,344,299,384,45,hedgeHeight[0].h+42,'L26');
 seed('private road return');
 hedging(208,344,253,420,54,hedgeHeight[0].h+36,'L26');
 hedging(253,420,301,438,51,hedgeHeight[0].h+36,'L26');
 // Fill the short triangular return between the two clipped faces.
 bind('L26',true);
 for(let x=242;x<301;x+=9){
  for(let y=76;y<182;y+=12){
   const z=(hedgeZ(x)+wallZ(x))*.5;
   inst('spray',x,y,z,16,15,22,tint(0x34572e),rand()*6.28);
  }
 }
 // Smaller leaves on the clipped, sunlit street face. F03 has a dense
 // upper outline and a few gaps exposing the wood nearer the roots.
 seed('street hedge face');
 for(let j=0;j<44;j++){
  const x=18+6.4*j,inner=x<209;
  const foot=inner?Math.min(arc,upper)-11:45;
  const h=inner?hedgeHeight[1].h+13:hedgeHeight[0].h+42;
  bind(inner?'L11':'L26',true);
  const rows=inner?12:18;
  if(!inner)for(let m=0;m<9;m++){
   const y=foot+h*(.16+.09*m);
   inst('spray',x,y,hedgeZ(x)+8.5,12.6,15,12.4,tint(0x2d4929),[.5*Math.sin(j),j*1.27+m,.3,'YXZ']);
  }
  for(let k=0;k<rows;k++){
   const t=(k+range(.08,.98))/rows;
   if(t<.17&&rand()<.41)continue;
   const px=x+range(-3,3),y=foot+h*(.10+.89*t)+1.75*Math.sin(.065*x);
   const z=hedgeZ(px)+range(19,23)-5*(t**9),r=range(6.2,9.7);
   const c=t<.36?0x37572e:t<.78?0x3e662e:0x567a38;
   inst('spray',px,y,z,r,r*1.05,r,tint(c,range(.76,1.34)),[range(-.43,.43),range(0,6.28),range(-.64,.64),'YXZ']);
  }
 }
 // The street side garden drops gradually, unlike the retaining wall behind it.
 bind('C01');
 const flank=corner;
 // Shortest clearance to either section of the actual kerb, even where
 // its direction turns through ninety degrees. Used for clumps and hoses.
 function insideKerb(x,z){
  if(x<0||x>311||z>sampleLine(flank,x))return -1;
  let d=Infinity;
  for(let i=1;i<flank.length;i++){
   const [a,b]=flank[i-1],dx=flank[i][0]-a,dz=flank[i][1]-b;
   const t=clamp(((x-a)*dx+(z-b)*dz)/(dx*dx+dz*dz),0,1);
   d=Math.min(d,Math.hypot(x-a-t*dx,z-b-t*dz));
  }
  return d
 }
 const innerLine=flank.map(([x,z])=>[x,Math.min(z-10,wallZ(x)-3)]);
 innerLine.at(-1)[1]=391;
 const shoulderY=x=>elev(x)-41*clamp((x-227)/84,0,1);
 function flankY(x,z){
  const t=clamp((x-227)/84,0,1),diagonal=lerp(innerLine.at(-2)[1],493,t);
  return elev(x)-41*clamp((diagonal-z)/102,0,t);
 }
 strip(innerLine,flank,i=>shoulderY(flank[i][0]),i=>elev(flank[i][0]),garden);
 solid([[274,373],[310,391],[312,466],[310,491]],low+35,earth);
 function frontCorner(){
  const flowers=makeCornerBlooms(ctx),white=0xfffaf3,pink=0xe56b9e,yellow=0xffd061;
  // F03 shows small flat daisies spilling over each edge, with the pink
  // drift around the point. These are visual groups, not individual IDs.
  seed('C01 corner');
  // The driveway strip carries mostly short greenery. Keep the flower
  // drifts around the point, leaving the single row at the sign clear.
  const clusters=[
   [100,343,8,yellow],[113,366,10],[123,391,12],[124,422,9],
   [132,448,12],[131,471,11],[128,493,11,pink],[142,496,12,pink],
   [151,484,13,pink],[145,449,14],[155,468,12],[167,488,15],
   [181,484,14],[193,459,14],[210,448,13],[226,481,11],[224,465,9],
   [133,358,10],[146,380,11],[169,396,14],[185,421,11,yellow],
   [199,401,11],[207,471,10]
  ];
  for(const [x,z,r,c=white] of clusters)flowers(x,flankY(x,z),z,r,c);
  for(let i=0;i<640;i++){
   const x=range(12,239),z=range(276,510);
   if(z<hedgeZ(x)+17||z>sampleLine(flank,x)-5)continue;
   const d=Math.hypot(x-145,z-417),y=flankY(x,z);
   if(d<6||Math.hypot(x-176,z-439)<15)continue;
   const r=Math.min(range(5,12),.89*insideKerb(x,z));
   if(r>2)foliage(x,y,z,r,choose([0x69883c,0x517535,0x5f8733,0x869549,0x385d32]));
  }
  // A few shoots reach over the concrete lip. The gutter stays clear.
  for(let x=13;x<98;x+=range(1.4,3.6)){
   const z=sampleLine(flank,x)-range(3,9),y=flankY(x,z);
   const r=range(3.4,6.8);
   inst('spray',x,y+2.8,z,r,range(4,8),r,tint(choose([0x619544,0x769441,0x659332])),rand()*6.28);
   if(rand()<.55)inst('grass',x,y,z,r,range(3,7),r,tint(0x739044),rand()*6.28);
  }
  // Wind-blown debris collects along the low point of the gutter.
  for(let j=2;j<approach.length;j++){
   const [x,z]=approach[j-1],[a,b]=approach[j],len=Math.hypot(a-x,b-z);
   for(let k=0;k<len*.47;k++){
    const u=rand(),w=range(5.8,10.3),d=range(1.45,4.6);
    const px=lerp(x,a,u)-(b-z)*w/len,pz=lerp(z,b,u)+(a-x)*w/len;
    inst('leaf',px,lerp(elev(x),elev(a),u)+1.24,pz,d*.18,d,d*.19,
     tint(choose([0xb9a883,0x997644,0xc8b076,0x94684a])),[1.565,range(-3,3),.042,'YXZ'],4);
   }
  }
  // Low growth at the foot of the white flowers connects the clumps.
  for(const [x,z,r] of clusters)for(let j=0;j<8;j++){
   const a=j*2.4+x,d=r*range(.67,1.24);
   const u=x+d*Math.cos(a),v=z+d*Math.sin(a);
   if(insideKerb(u,v)<3||u>240)continue;
   inst('spray',u,flankY(u,v)+range(2,6),v,7,range(5,10),8,tint(choose([0x4c7428,0x79983e,0x64822d])),[.4,a,.66,'YXZ']);
  }
  // Small cover and brown drip lines in F49/V05. Follow the sloping soil.
  box(176,elev(176)+.72,439,21,1.55,22,0x969383,[0,.16,0]);
  for(const inset of [10,33]){
   let last;
   for(let i=2;i<flank.length-1;i++){
    const [x,z]=flank[i],prev=flank[i-1],next=flank[i+1];
    const dx=next[0]-prev[0],dz=next[1]-prev[1];
    const length=Math.hypot(dx,dz),w=inset+1.45*Math.sin(x*.08);
    const px=x+w*dz/length,pz=z-w*dx/length;
    if(pz<hedgeZ(px)+10||insideKerb(px,pz)<4){last=null;continue}
    const p=V(px,flankY(px,pz)+.47,pz);
    if(last)segment(last,p,.36,0x573524);
    last=p;
   }
  }
  for(let x=121;x<240;x+=2.07){
   const z=sampleLine(flank,x)-1.15,h=range(2.5,4.2);
   inst('tube',x,elev(x)+h*.5-.5,z,1,h,1,tint(0x836945),[.07,.1,.035]);
  }
  // V05 00:28 and V09 01:34: one row of agapanthus, already part of
  // S24. Stop the timber before the hedge-end clumps. No second drift.
  seed('private verge S24');bind('S24');
  for(const [x,inset,r,kind] of [
   [247,18,15,'bare'],[257,16,17,'bud'],[265,19,19,'blue'],[274,18,18,'bare'],
   [282,15,17,'blue'],[293,18,20,'blue'],[303,17,18,'bud'],[312,19,17,'blue']
  ]){
   const z=sampleLine(flank,x)-inset;
   ctx.bankLily(x,flankY(x,z)-.42,z,r,kind);
  }
  bind('C01');
  // The two-post green sign gives a second height cue in both photographs.
  const x=221,z=457,y=flankY(x,z);
  for(const dx of [-11,11]){
   box(x+dx,y+16,z,1.84,34,2.2,0x98bdb3);
   box(x+dx,y+33,z,2.13,1.6,2.48,0xbfd4bb);
  }
  box(x,y+28,z+1.5,29,10,1.14,0x649d8a);
  if(globalThis.document?.createElement){
   const canvas=document.createElement('canvas');
   canvas.width=768;canvas.height=264;
   const c=canvas.getContext('2d');
   if(c?.fillText){
    c.fillStyle='#699b89';c.fillRect(0,0,768,264);
    c.strokeStyle='#c8decc';c.lineWidth=6;c.strokeRect(6,6,756,252);
    c.fillStyle='#f9faf4';c.textAlign='center';c.font='bold 90px Arial';
    c.fillText('PRIVATE ROAD',384,115);
    c.font='bold 47px Arial';c.fillText('AUTHORISED ENTRY ONLY',384,211);
    const map=new T.CanvasTexture(canvas);map.colorSpace=T.SRGBColorSpace;map.anisotropy=4;
    const face=mesh(new T.PlaneGeometry(29,10).translate(x,y+28,z+2.12),0xfffef9,false);
    Object.assign(face.material,{map,name:'sign',roughness:.82});
    face.material.addEventListener('dispose',()=>map.dispose());
   }
  }
 }
 frontCorner();
 // A high gum above the driveway. Only its relative position is known.
 // V10. The brick apron ends in an uneven belt of mixed greenery.
 // These unnamed shoots are only the visual edge, not specimen records.
 seed('gum understory');bind('L22');
 for(let i=0;i<86;i++){
  const x=range(2,110),z=range(-14,soilEdge(x)-8);
  if(Math.hypot(x-gumX,z-gumZ)<23)continue;
  const h=range(12,32)+clamp((soilEdge(x)-z-19)*.52,0,31);
  const base=V(x,drive-.86,z),c=choose([0x446840,0x557632,0x294937,0x699043,0x465731]);
  for(let j=0;j<7;j++){
   const a=j*2.39+i,r=range(5,13),tip=V(x+r*Math.sin(a),drive+h*range(.3,1),z+r*Math.cos(a));
   segment(base,tip,.32,0x776b50,'twig');
   inst('spray',tip.x,tip.y,tip.z,r+4,range(6,14),12,tint(c,range(.76,1.27)),[.5,a,.15,'YXZ']);
  }
 }
 // The garden wraps left past the trunk before the street becomes visible.
 for(let i=0;i<15;i++){
  const x=range(2,19),z=range(122,soilEdge(x)-3),h=range(13,29);
  const tone=choose([0x546747,0x46643a,0x627a40,0x597840]);
  for(let j=0;j<5;j++){
   const a=j*2.4+i,r=range(6,12),tip=V(x+6*Math.sin(a),drive+h*range(.5,1),z+7*Math.cos(a));
   segment(V(x,drive-.75,z),tip,.36,0x665536,'twig');
   inst('spray',tip.x,tip.y,tip.z,r,range(7,14),r,tint(tone),[.42,a,.21,'YXZ']);
  }
 }
 // Ground litter and low clumps partly cover the rough brick-to-earth seam.
 for(let i=0;i<335;i++){
  const x=range(1,114),d=range(-4,12),z=soilEdge(x)-d;
  const y=drive+(d<0?.1:-.47);
  if(i%4===0&&d>.5){
   const r=range(2,6);
   inst('grass',x,y-.39,z,r,r*.78,r,tint(0x809350),i);
  }else{
   const r=range(1.7,4.4);
   inst('leaf',x,y,z,r*.23,r,.16*r,tint(choose([0xb9a883,0xa68261,0x967951,0x856041])),[1.54,range(-3,3),range(-.38,.38),'YXZ'],4);
  }
 }
 for(let i=0;i<26;i++){
  const a=range(-.85,2.34),x=gumX+Math.sin(a)*range(15,19),z=Math.min(soilEdge(x)-.7,gumZ+Math.cos(a)*17);
  for(let k=0;k<9;k++)inst('strap',x,drive-.74,z,range(.85,1.75),range(7,15),range(4,9),
   tint(choose([0x714c3d,0x5c2d27,0x5c5f30,0x773f2b])),[.1,k*2.4+a,.3,'YXZ'],k%3);
 }
 seed('entry gum');bind('S23',true);
 // V10 00:03. A flared foot, low buttresses and a long clear stem.
 // Keep all associated wood and foliage in S23's isolated instance batches.
 const gum=(x,y,z)=>V(gumX+x,drive+y,gumZ+z);
 const trunk=gum(0,-2,0),joint=gum(-6,119,-7);
 // Taper the trunk in its own local coordinate system. Roots expand out
 // of the same rings as the trunk and thin to uneven, wandering flutes.
 // The common bark shader still projects the V10 surface over the bends.
 {
  const n=88,rows=52,pos=[],tri=[];
  for(let k=0;k<=rows;k++){
   const v=k/rows,t=Math.pow(v,1.4),y=121*t-2;
   const x=-6*t+2.1*Math.sin(t*Math.PI)+.62*Math.sin(t*8);
   const z=-7*t+1.84*Math.sin(t*6.28);
   const foot=Math.exp(-t*10.2),taper=13.63-5.4*t+1.74*foot;
   for(let j=0;j<n;j++){
    const a=j*2*Math.PI/n;
    const phase=a+.096*Math.sin(t*7+a*3)+.06*Math.cos(t*11-a*4);
    const lobe=.42*Math.sin(phase*5+t*5)+.56*Math.cos(phase*7+2);
    const crease=.21*Math.sin(19*phase+Math.sin(t*9))+.12*Math.sin(33*a+t*18);
    const root=3.1*foot*Math.max(0,lobe+.21)**2;
    const r=(taper+.64*lobe+root+crease+.32*Math.cos(phase*3-t*4))*(1-.992*T.MathUtils.smoothstep(t,.955,1));
    pos.push(x+r*Math.cos(a),y,z+r*Math.sin(a)*.965);
    if(k){
     const a0=(k-1)*n+j,a1=(k-1)*n+(j+1)%n;
     tri.push(a0,a0+n,a1,a1,a0+n,a1+n);
    }
   }
  }
  const g=new T.BufferGeometry();
  g.setAttribute('position',new T.Float32BufferAttribute(pos,3));g.setIndex(tri);g.computeVertexNormals();
  ctx.registerForm('bole',1,g);
  inst('bole',gumX,drive,gumZ,1,1,1,0x99887e,0,1);
 }
 for(let n=0;n<9;n++){
  const a=n*2.39996,dx=Math.cos(a),dz=Math.sin(a),w=range(2.05,3.95);
  const len=range(16,22);
  const lo=gum(dx*len,-1.92,dz*len),mid=gum(dx*13,2.82,dz*13),hi=gum(dx*8.4,range(9,21),dz*8.4);
  const tone=tint(0x8e7b6b,range(.91,1.11));
  segment(mid,lo,w,tone,'bole');segment(mid,hi,w,tone,'bole');
  inst('knuckle',mid.x,mid.y,mid.z,w,w*1.25,w,tone);
 }
 for(let j=0;j<9;j++){
  const a=j*2.4,u=range(62,134),tip=gum(-8+Math.sin(a)*u,range(202,287),1+Math.cos(a)*u);
  const fork=trunk.clone().lerp(joint,1-(j%4)*.118);
  const elbow=fork.clone().lerp(tip,.53);elbow.y+=range(9,24);elbow.x+=range(-12,12);
  const reach=elbow.clone().lerp(tip,.52).add(V(range(-8,8),range(-7,6),range(-7,8)));
  const bark=tint(0xb7aa9d),radius=range(4.6,6.8);
  segment(fork,elbow,radius,bark,'bole');segment(elbow,reach,radius*.72,bark,'bole');segment(reach,tip,radius*.54,bark,'bole');
  for(const [node,r] of [[elbow,radius*.74],[reach,radius*.55]])inst('knuckle',node.x,node.y,node.z,r,r,r,bark);
  for(let k=0;k<8;k++){
   const q=tip.clone().add(V(range(-39,39),range(-13,37),range(-46,46)));
   const shoulder=reach.clone().lerp(tip,range(.22,1));
   const twig=shoulder.clone().lerp(q,.64).add(V(range(-5,5),range(0,9),range(-4,4)));
   segment(shoulder,twig,1.35,0xb5a08e,'twig');segment(twig,q,.8,0xa19084,'twig');
   for(let t=0;t<7;t++){
    const s=q.clone().add(V(range(-16,16),range(-11,15),range(-16,16))),r=range(16,31);
    if(t%2===0)segment(q,s,.35,0x968477,'twig');
    inst('eucalypt',s.x,s.y,s.z,r,r*range(1,1.45),r,tint(0x637e65,range(.75,1.31)),[range(-.5,.5),rand()*6,range(-.5,.4),'YXZ']);
   }
  }
 }
 // B01–B03, V09 01:44–02:16 and 03:18. One continuous bank, shared by
 // both plant groups. Its lower edge follows the surviving corner masonry
 // and dies into the walk. The upper edge meets the inclined road.
 const foot=walkSections.slice(10).map(s=>[s[0],low+s[4],low+s[5]]);
 foot.unshift([311,low+8,low+40]);
 foot.push([593,low+19,low+19],[625,low+19,low+19]);
 const laneY=x=>sampleLine(foot,x);
 // F46, V09 01:55–02:16. Only the bare pocket containing S25 is
 // locally flatter. Its short terracotta edge follows the uphill side.
 const pocketEdge=x=>472.6-.057*(x-460)+.59*Math.sin((x-445)*.108);
 const inPocket=(x,z)=>Math.hypot((x-460)/30,(z-452)/24)<1;
 function bankY(x,z){
  const t=clamp((z-391)/(curbZ(x)-391),0,1),f=4*t*(1-t);
  const toe=sampleLine(foot,x,2),top=roadY(x)-1;
  // Roll off at the kerb. Small humps are damped at every shared edge.
  const variation=1.39*Math.sin(x*.084+z*.068)+.87*Math.sin(z*.147-x*.112)+.41*Math.cos(x*.28+z*.21);
  const slope=lerp(toe,top,t)+f*clamp((x-311)/24,0,1)*(2.25+variation);
  if(x<421||x>499||z<414||z>500)return slope;
  const dx=x-460,dz=z-pocketEdge(x),smooth=T.MathUtils.smoothstep;
  const weight=(1-smooth(Math.abs(dx),18,39))*smooth(z,414,440)*(1-smooth(dz,5,24));
  const bench=low+34.6-.18*dx+.064*(z-450)+.22*variation+4.85*smooth(dz,-3.8,3.8);
  return lerp(slope,bench,weight);
 }
 const paverPath=[[593,391],[594,412],[603,434],[616,454],[628,477],[638,501],[642,517]];
 const paverW=[23,22,22,20,19,17,17];
 const banks=paverPath.map(([x,z],i)=>[x-paverW[i],z]);
 banks.at(-1)[1]=curbZ(banks.at(-1)[0]);
 // Loft across the bank in cross sections. Share vertices and smooth
 // normals even where the bend at the stepping bricks changes direction.
 bind('C02');
 {
  const pos=[],indices=[],seam=[];
  const knots=[311,321,369,410,427,468,493,510,545];
  const spans=(a,b)=>Math.ceil((b-a)/3.5);
  const cols=knots.slice(1).flatMap((x,i)=>{
   const n=spans(knots[i],x);
   return Array.from({length:n},(_,j)=>lerp(knots[i],x,j/n));
  });
  const rows=[];
  for(let k=1;k<banks.length;k++){
   const [x0,z0]=banks[k-1],[x1,z1]=banks[k],n=spans(z0,z1);
   for(let j=0;j<n;j++)rows.push([lerp(x0,x1,j/n),lerp(z0,z1,j/n)]);
  }
  rows.push(banks.at(-1));
  const nx=cols.length+24;
  for(const [k,[xEnd,zEnd]] of rows.entries()){
   const t=(zEnd-391)/(curbZ(xEnd)-391);
   for(let j=0;j<=nx;j++){
    const x=cols[j]??lerp(545,xEnd,(j-cols.length)/24);
    const z=lerp(391,curbZ(x),t),y=bankY(x,z),p=pos.length/3;
    pos.push(x,y,z);
    if(j&&k)indices.push(p-nx-2,p-1,p,p-nx-2,p,p-nx-1);
    if(!k)seam.push([x,y,z]);
   }
  }
  const g=new T.BufferGeometry();
  g.setAttribute('position',new T.Float32BufferAttribute(pos,3));g.setIndex(indices);g.computeVertexNormals();
  const bank=mesh(g,0x76604c);
  bank.material.flatShading=false;
  bank.userData.bank='C02';
  floors.push(bank);
  // Close only the short exposed cut behind the stonework.
  const cut=[],side=new T.BufferGeometry();
  for(let j=1;seam[j][0]<=493;j++){
   const a=seam[j-1],b=seam[j];
   const foot=p=>[p[0],laneY(p[0])-.3,p[2]];
   cut.push(...a,...b,...foot(b),...foot(b),...foot(a),...a);
  }
  side.setAttribute('position',new T.Float32BufferAttribute(cut,3));side.computeVertexNormals();
  mesh(side,0x6a503b).material.side=T.DoubleSide;
 }
 // Short, weathered brick ends are exposed only in the clearing. Tilt
 // each one with the soil along the bed. Both extremities sink into it.
 seed('F46 terracotta edging');bind('L27');
 for(const [a,b] of [[432,440],[440,449.5],[449.5,459],[459,468],[468,477.5],[477.5,485]]){
  const x=(a+b)/2,z=pocketEdge(x),y=bankY(x,z),dz=pocketEdge(b)-pocketEdge(a);
  const dy=bankY(b,pocketEdge(b))-bankY(a,pocketEdge(a));
  const worn=1.45*T.MathUtils.smoothstep(Math.abs(x-460),15,25);
  const tilt=[range(-.078,.048),-Math.atan2(dz,b-a),Math.atan2(dy,b-a),'YXZ'];
  box(x,y-.52-worn,z,b-a-.12,5.45,3.5,tint(choose([0xb67655,0xba7d63,0xc58b67,0xa96447])),tilt);
 }
 // A handful of uneven drifts, leaving the sparse soil pockets of B02
 // between them. Mixed fringes follow neither a constant Z nor a contour.
 seed('C02 leaf drifts');
 const clusters=[];
 for(const [cx,cz,rx,rz,n] of [
  [344,475,33,19,9],[395,469,43,32,14],[444,490,33,22,11],
  [487,464,35,41,14],[538,484,37,29,10],[536,442,16,20,4],
  [517,426,24,24,4],[579,489,20,24,3]
 ]){
  for(let tries=0,k=0;tries<80&&k<n;tries++){
   const a=rand()*6.283,r=Math.sqrt(rand()),x=cx+rx*r*Math.cos(a),z=cz+rz*r*Math.sin(a);
   if(z>curbZ(x)-5||x<319||clusters.some(([u,v])=>Math.hypot(x-u,z-v)<11))continue;
   clusters.push([x,z]);k++;
  }
 }
 bind('S24');
 for(const [x,z] of clusters){
  const full=clamp((z-410)/72,0,1),r=range(12.4,19.5)+full*2.1-(x>553?2.1:0);
  const u=rand(),kind=u<.35?'bare':u<.76?'bud':u<.86?'white':'blue';
  if(inPocket(x,z))continue;
  // Mature, open blue umbels cluster above the little window. The plants
  // nearer the back gate in B02/B03 still carry more unopened spathes.
  const open=(x>347&&x<506&&z>445&&u>.21&&u<.84)||(z<445&&kind==='white');
  const verge=curbZ(x)-z<32;
  const stage=verge&&u>.35&&u<.52?'bare':open?'blue':kind;
  ctx.bankLily(x,bankY(x,z)-.44,z,r*(verge?.93:1),stage);
  if(x<545&&Math.cos(z*5+x*3)>.03){
   const u=x+3.2*Math.sin(z),v=z-4.1;
   ctx.bankLily(u,bankY(u,v)-.32,v,r*(.68+.19*Math.sin(x)),'bare');
  }
 }
 for(const [x,z,r,kind] of [[433,439,15,'blue'],[485,441,15,'blue'],[485,422,13,'blue'],
  [454,482,16,'blue'],[555,420,14,'bare'],[561,403,12,'bare'],[549,414,13,'bud'],[572,468,13,'bud'],[598,504,10,'bare'],
  // The taller, pale heads at the bag end are set back from the kerb.
  [532,465,17,'white'],[542,478,16,'white'],[556,469,17,'white'],[586,467,16,'white']]){
  ctx.bankLily(x,bankY(x,z)-.4,z,r,kind);
 }
 seed('C02 fans');bind('S26');
 const fans=[];
 for(const [cx,cz,rx,rz,n] of [
  [336,423,22,21,6],[366,437,20,15,5],[408,418,21,26,8],
  [449,411,32,22,12],[483,405,31,13,7],[508,428,22,18,5],[534,405,19,10,3]
 ]){
  for(let k=0,tries=0;tries<80&&k<n;tries++){
   const a=rand()*6.283,r=Math.sqrt(rand()),x=cx+rx*r*Math.cos(a),z=cz+rz*r*Math.sin(a);
   if(z<394||inPocket(x,z)||[...fans,...clusters].some(([u,v])=>Math.hypot(u-x,v-z)<10.8))continue;
   fans.push([x,z]);k++;
   const room=x>446&&x<475&&z>410;
   ctx.bankLily(x,bankY(x,z)-.4,z,range(10.8,16.7)*(room?.72:1),'clivia');
  }
 }
 // F47 and V09 03:18–03:22: a skirt of wide older blades spills down
 // in front of the lower stone face, leaving the bend itself visible.
 for(const [x,z,r] of [[404,395,15],[415,396,16],[426,400,18],[443,394,14],[463,395,15],[476,399,17]]){
  const y=bankY(x,z)-.36;
  ctx.bankLily(x,y,z,r,'clivia');
  for(let i=0;i<9;i++){
   const a=Math.PI+range(-1.17,1.17);
   inst('strap',x,y,z,range(2.8,4.2),r*.83,r*range(.88,1.27),
    tint(choose([0x48632b,0x457034,0x4e6024,0x335528])),[range(.58,.88),a,range(-.14,.14),'YXZ'],5);
  }
 }
 // The low arched stems visible in V09 02:16 run through an opening
 // around S25. The dripper line lies on the grade, between the fans.
 seed('bank understory');bind('C02');
 const hosePoint=x=>{
  const z=438+3.7*Math.sin((x-340)*.054)-3*Math.cos((x-457)*.027);
  return V(x,bankY(x,z)+.35,z);
 };
 for(let x=384;x<520;x+=2)segment(hosePoint(x),hosePoint(x+2),.35,0x312e2a);
 for(const [cx,cz,w] of [[382,425,18],[509,449,19],[581,471,17],[534,463,22],[424,473,13],[338,448,12]]){
  for(let k=0;k<50;k++){
   const a=rand()*6.283,r=Math.sqrt(rand())*w,x=cx+r*Math.cos(a),z=cz+.67*r*Math.sin(a);
   const s=range(2.3,5.7);
   inst('spray',x,bankY(x,z)+.27,z,s,s*.6,s,tint(choose([0x648339,0x778e35,0x587133,0x77a241])),a);
  }
 }
 // B03: finely divided fronds break the outline of the darker, broad blades.
 // Build the individual pinnae as folded tapered sheets along an arching rib.
 function frondGroup(roots,height){
  const pos=[],color=[],ix=[];
  for(const [x,z,r] of roots){
   const base=V(x,height(x,z)-.3,z);
   for(let i=0;i<10;i++){
    const a=i*2.4+range(-.28,.28),u=V(Math.sin(a),0,Math.cos(a)),v=V(-u.z,0,u.x);
    const l=r*range(.74,1.22),h=l*range(.78,1.38),sag=.26+.72*i/10;
    const p=t=>base.clone().addScaledVector(u,l*t*(.34+.91*i/10)).add(V(0,h*(1.53*t-sag*t*t),0));
    const shade=new T.Color(choose([0x618533,0x89a246,0x719142,0x6b8438]));
    for(let j=1;j<=10;j++)segment(p((j-1)/10),p(j/10),.119-j*.006,0x86944d,'twig');
    for(let j=0;j<38;j++){
     const t=.23+.76*j/38,b=p(t),d=(j%2?1:-1),n=pos.length/3;
     const width=l*(.038+.192*Math.pow(Math.sin(Math.PI*(t-.22)/.78),.76))*range(.77,1.09);
     const tip=b.clone().addScaledVector(v,d*width).addScaledVector(u,width*.52);
     tip.y+=width*range(-.31,.19);
     for(let a=0;a<=4;a++)for(let k=-1;k<=1;k++){
      const f=a/4,leaf=b.clone().lerp(tip,f).addScaledVector(u,k*(.01+.038*Math.sin(Math.PI*f))*l);
      leaf.y+=l*(.044*Math.sin(f*3.14)-.016*Math.abs(k));
      pos.push(...leaf.toArray());color.push(...shade.clone().multiplyScalar(.64+.37*t+.31*f+.1*k).toArray());
      if(a&&k>-1){const m=n+3*a+k+1;ix.push(m-4,m-3,m,m-4,m,m-1)}
     }
    }
   }
  }
  const g=new T.BufferGeometry();
  g.setAttribute('position',new T.Float32BufferAttribute(pos,3));
  g.setAttribute('color',new T.Float32BufferAttribute(color,3));g.setIndex(ix);g.computeVertexNormals();
  const fronds=mesh(g,0xfffffa);
  Object.assign(fronds.material,{side:T.DoubleSide,flatShading:false,vertexColors:true,roughness:.72});
 }
 frondGroup([[559,433,16],[538,396,10],[416,430,12],[423,408,9],[495,443,10]],bankY);
 seed('fronds below pots');bind('S51');
 frondGroup([[216,178,13],[218,188,18],[213,196,17],[217,206,15],[210,218,9],[224,204,11]],courtY);
 bind('C02');
 // Dark soft-sided container at the foot of the slope, left of the fern
 // when facing uphill. The open rim and hoops follow its uneven silhouette.
 {
  const x=568,z=448,y=bankY(x,z)-3.6;
  const pos=[],ix=[],pt=(u,t)=>{
   const a=u*2*Math.PI,s=12.2+.75*t+.42*Math.sin(7*a+t)+.21*Math.cos(21*a-t)+.36*Math.sin(4*a+13*t);
   return V(x+s*Math.sin(a)+1.3*t,y+t*(24+.53*Math.cos(3*a)-1.5*Math.sin(a)),z+s*Math.cos(a)*.93);
  };
  for(let j=0;j<=14;j++)for(let i=0;i<=64;i++){
   const b=pt(i/64,j/14),n=pos.length/3;pos.push(...b.toArray());
   if(j&&i)ix.push(n-66,n-65,n,n-66,n,n-1);
   if(i&&[2,8,14].includes(j))segment(pt((i-1)/64,j/14),b,j===14?.47:.34,0x242424);
  }
  const g=new T.BufferGeometry();
  g.setAttribute('position',new T.Float32BufferAttribute(pos,3));g.setIndex(ix);g.computeVertexNormals();
  const bag=mesh(g,0x4c483d);
  Object.assign(bag.material,{side:T.DoubleSide,flatShading:false});
  inst('tube',x,y+4,z,12,8,11,0x31291f);
  for(const a of [.1,.6])for(let i=0;i<10;i++){
   const handle=t=>pt(a+t*.14,.88).add(V(3*Math.sin(t*Math.PI),-8*Math.sin(t*Math.PI),0));
   segment(handle(i/10),handle((i+1)/10),.46,0x302b26);
  }
 }
 bind('S25');
 {
  const base=V(460,bankY(460,450)-.15,450);
  for(let i=0;i<19;i++){
   const tip=base.clone().add(V(range(-4.8,4.8),range(3.7,6.7),range(-4.6,4.6)));
   segment(base,tip,.12,0x71823c,'twig');
   inst('spray',tip.x,tip.y-2,tip.z,3,4,3,tint(0x588039),i);
   if(i%7)continue;
   const link=tip.clone();
   tip.set(460+3.4*Math.cos(i*.37),base.y+7.7+.92*Math.sin(i),450+2.5*Math.sin(i*.37));
   segment(link,tip,.094,0x6b8338,'twig');
   for(let j=0;j<11;j++){
    const a=j*.571;
    inst('leaf',tip.x,tip.y,tip.z,.57,1.51,.37,i%2?0xf49fba:0xfff9e6,[1.14+.23*Math.cos(a),a,0,'YXZ']);
   }
   inst('tuft',tip.x,tip.y+.16,tip.z,.48,.33,.48,0xfabb45);
  }
 }
 // V09 03:26–03:29. Keep the open, woody framework and yellow-green tips
 // low enough to see the upright young blade behind them from the lower walk.
 seed('S29');bind('S29');
 const osmanthus=V(384,bankY(384,400),400);
 for(let i=0;i<7;i++){
  const a=i*2.4,r=range(11,21),h=i===3?42:range(20,34);
  const fork=osmanthus.clone().add(V(Math.sin(a)*r*.58,h*.42,Math.cos(a)*r*.44));
  const tip=osmanthus.clone().add(V(Math.sin(a)*r,h,Math.cos(a)*r*.72));
  segment(osmanthus,fork,.72,0x847455,'stem');segment(fork,tip,.49,0x8c7e51,'twig');
  // The small tree in F47 has several bare upright leaders amid the
  // longer side shoots. Keep a window through to the banana behind it.
  if(i===3||i===5){
   const prong=tip.clone().add(V(-2,3,1));
   segment(tip,prong,.26,0xa08867,'twig');
   if(i===3)continue;
  }
  for(let j=0;j<4;j++){
   let b=fork.clone().lerp(tip,.17+j*.255),t=a+2.4*j;
   let end=b.clone().add(V(7*Math.cos(t),range(3,8),6*Math.sin(t)));
   segment(b,end,.24,0x738344,'twig');
   for(let k=0;k<4;k++)for(const side of [0,Math.PI]){
    const o=b.clone().lerp(end,.35+.21*k),l=range(3.7,6);
    inst('leaf',o.x,o.y,o.z,l*.51,l,l,tint(choose([0x567033,0x749438,0x83a243,0x527033]),.73+j*.11+k*.05),[range(.44,1.46),t+k*1.48+side,range(-.31,.31),'YXZ']);
   }
  }
 }
 // V09 02:31–02:46. The large upright fan has a much lower offshoot
 // towards the kerb. Petiole and blade directions are independent:
 // the broad faces turn towards the light, the old split ends hang down.
 function bananaFan(x,y,z,blades){
  for(const [form,dx,h,dz,az,pitch,roll,width,length,depth,color] of blades){
   const foot=V(x+dx*.18,y-.5,z+dz*.19),tip=V(x+dx,y+h,z+dz);
   const sheath=width*.072;
   segment(foot,tip,sheath,tint(form===2?0x94944f:0xa4b56a),'stem');
   inst('banana'+form,tip.x,tip.y,tip.z,width,length,depth,tint(color),[pitch,az,roll,'YXZ']);
  }
 }
 seed('S48');bind('S48');
 bananaFan(744,edge,398,[
  [0, -3,57,  2, -.38, .13, .16,18,53,39,0x759878],
  [1,  7,51,  2,  .61,-.25,-.33,23,56,39,0x7b9e8d],
  [0, -8,44, -1,-1.08, .39, .24,22,48,38,0x739475],
  [1, 12,42,  3, 1.36,-.16,-.18,21,49,38,0x89a89a],
  [1,-13,40,  2,-1.39,-.12, .19,20,44,33,0x648670],
  [2, -7,35,  8, -.81, .09, .26,19,37,25,0x55765b]
 ]);
 bananaFan(741,edge,404,[
  [0, 5,25, 3,1.08, .46,-.12,14,31,24,0x80a18b],
  [1,-7,18, 4,-.8, .13, .3,16,27,21,0x739577],
  [2, 4,18, 6, .87,-.16,-.3,14,23,17,0x769253]
 ]);
 segment(V(741,edge-.4,398),V(726,edge+24,404),1.23,0xb3a56a,'stem');
 // F47, V09 03:26. Just one dominant new blade is visible above S29.
 seed('S30');bind('S30');
 bananaFan(395,bankY(395,416),416,[
  [3, 0,29, 1, 3.05,-.06,-.12,15,32,16,0x9bc050],
  [3,-3,19, 2,-1.19, .28, .19,10,20,13,0x8eae45],
  [1, 3,16, 2, 1.44,-.1,-.16,10,18,14,0x6e923b]
 ]);
 // F47, V09 03:22 and 03:26. The grey-green trailing leaves and tubular
 // red blooms are in front of S29 and hang over the top stones.
 seed('scarlet foliage');bind('S49');
 for(let i=0;i<43;i++){
  const x=i===0?390:range(367,410),z=i===0?396:range(392,403),y=bankY(x,z)-.35;
  const hanging=i%4===1&&z<399,base=V(x,y,z);
  const elbow=base.clone().add(V(range(-2,2),hanging?5:range(5,9),hanging?385-z:range(-3,1)));
  const t=i===0?V(390,y+17,395):elbow.clone().add(V(range(-5,5),hanging?-range(7,13):range(4,12),hanging?-1:range(-3,2)));
  segment(base,elbow,.24,0x657956,'twig');segment(elbow,t,.17,0x667e52,'twig');
  const phase=range(0,6.28);
  for(let j=0;j<10;j++){
   const c=j<4?base.clone().lerp(elbow,.21+.2*j):elbow.clone().lerp(t,.154*(j-3));
   for(let s=0;s<2;s++){
    const a=phase+j*1.51+s*Math.PI,w=range(2.8,5.2)*(1.16-.034*j);
    const colour=tint(choose([0x779473,0x748d77,0x8ca685,0x65846c]),range(.81,1.17));
    inst('leaf',c.x,c.y,c.z,w*.81,w,w,colour,[range(.86,1.65)+(hanging?.48:0),a,range(-.29,.29),'YXZ'],3);
   }
  }
  if(!hanging&&i%2===0)for(let j=0;j<6;j++){
   const a=j*2.4+phase,reach=range(.49,2.3);
   const tip=t.clone().add(V(reach*Math.sin(a),range(1.7,3.6),reach*Math.cos(a)));
   const flare=tip.clone().lerp(t,.32);
   segment(t,flare,.124,tint(0xd54924),'twig');
   segment(flare,tip,.21,0xe55739,'twig');
   inst('cup',tip.x,tip.y,tip.z,.44,.54,.44,tint(0xff6842),[.53,a,.15,'YXZ'])
  }
 }
 // Unidentified foliage on the right in F47 and V09 03:22 remains part
 // of the bed, with no species or independent plant record inferred.
 bind('C02');seed('F47 stone shoulder');
 for(const [x,z,h] of [[348,399,21],[357,396,26]]){
  const y=bankY(x,z);
  segment(V(x,y,z),V(x+1,y+h,z),.45,0x7a5344,'stem');
  for(let i=0;i<6;i++){
   const l=range(9,15),a=i*2.7;
   inst('leaf',x+i*.17,y+h*(.41+.106*i),z,l*.48,l,l,tint(choose([0x59632e,0x684939,0x67652d])),[range(.37,1.12),a,.16,'YXZ']);
  }
 }
 for(let i=0;i<18;i++){
  const x=range(343,373),z=range(392,401),y=bankY(x,z);
  inst('spray',x,y+.7,z,5,5.8,6,tint(0x588338),i);
  if(i%3===0)inst('cup',x,y+3.3,z,1.4,1.6,1.42,tint(0xdd738f),[.89,i,.05,'YXZ']);
 }
 // The bend leads from the kerb down to the wall. The hinged panel spans
 // the end of the wall-side path; the street-facing screen turns the corner
 // away from that gate. V09 02:29–03:03, 04:04–04:16 and 08:02–08:15.
 const landing=low+19;
 const fenceScale=get('fence')[0].h/85;
 const gateTop=landing+64*fenceScale;
 bind('C02');
 strip([[493,320],[593,320],[620,320]],[[493,391],[593,391],[620,391]],i=>i?landing:low,i=>i?landing:low,0x927d6b);
 bind('C03');
 const exteriorRim=[[620,391],[631,411],[638,433],[651,454],[665,477],[669,501],[674,516]];
 const bedRise=[landing,low+23,low+27,low+30,edge,edge+1,roadY(674)];
 const shoulder=[[621,378],...exteriorRim],start=sweep[0];
 strip(shoulder,shoulder.map(([,z])=>start.point(start.width*(z-378)/138)),
  i=>i?bedRise[i-1]:landing,()=>start.y,earth);
 strip(sweep.map(s=>s.point(0)),sweep.map(s=>s.point(s.width)),
  i=>sweep[i].y,i=>sweep[i].y,earth);
 // Low diagonal path tying the street-side stepping bricks into the wall path.
 bind('L28');
 const paverYs=banks.map(([x,z],i)=>i?bankY(x,z):landing);
 const other=paverPath.map(([x,z],i)=>[x+paverW[i],z]);
 other.at(-1)[1]=curbZ(other.at(-1)[0]);
 // Subdivide the brick-path shoulder in sync with the loft. Otherwise a
 // straight chord between two bricks leaves a slit in the undulating bank.
 const bankEdge=[],brickEdge=[],brickLevel=[];
 for(let k=1;k<banks.length;k++){
  const n=Math.ceil((banks[k][1]-banks[k-1][1])/3.5);
  for(let j=0;j<n;j++){
   const along=line=>line[k].map((p,i)=>lerp(line[k-1][i],p,j/n));
   bankEdge.push(along(banks));brickEdge.push(along(other));
   brickLevel.push(lerp(paverYs[k-1],paverYs[k],j/n));
  }
 }
 bankEdge.push(banks.at(-1));brickEdge.push(other.at(-1));brickLevel.push(paverYs.at(-1));
 strip(bankEdge,brickEdge,i=>bankY(...bankEdge[i]),i=>brickLevel[i],0x76604d);
 strip(other,exteriorRim,i=>paverYs[i]-.2,i=>bedRise[i],0x94775e);
 // Apply the smaller details once the sloping surfaces are indexed.
 function finishLane(){
  seed('V09 ground at the turn');
  const ground=(x,z)=>floorAt(x,z)??laneY(x);
  const ribbon=(points,r,c)=>points.slice(1).forEach((b,i)=>segment(points[i],b,r,c));
  bind('L28');
  // V09 02:30–03:00, 08:12. Six separate, nearly buried treads.
  for(const [x,z,a] of [[592,405,-.22],[603,426,.34],[611,448,-.44],[626,469,-.31],[634,489,-.03],[641,506,.09]]){
   const slope=(dx,dz)=>(ground(x+dx,z+dz)-ground(x-dx,z-dz))/8;
   const u=Math.cos(a)*4,v=Math.sin(a)*4;
   box(x,ground(x,z)-.44,z,12.1,1.84,6.7,tint(0xcf8d70),[-Math.atan(slope(v,u)),a,Math.atan(slope(u,-v)),'YXZ']);
  }
  for(let j=0;j<6;j++){
   const x=568+j*9.1,z=391.4+Math.sin(j)*.4;
   box(x,ground(x,z)-1.06,z,8.97,2.9,4.26,tint(0xb47257),[.015,range(-.053,.053),x<593?.17:0,'YXZ']);
  }
  const hose=[];
  for(let i=0;i<=41;i++){
   const x=549+i*1.8,z=395+.86*Math.cos(i*.29)-6*T.MathUtils.smoothstep(i,31,41);
   hose.push(V(x,ground(x,z)+.49,z))
  }
  ribbon(hose,.38,0x242421);
  // Flexible fabric pots, contrasting rolled seam, two loose strap handles.
  function sack(x,z,r,salad){
   const y=ground(x,z),h=r*1.08,pts=[],faces=[],n=50;
   const rings=[[-.24,.81],[.09,.96],[.69,1],[.97,1],[1,1.017],[1.025,1],[1,.967],[.66,.965]];
   const edge=(a,t,m)=>{
    const waviness=.042*Math.cos(5*a+1)+.025*Math.sin(9*a-2*t)+.018*Math.cos(13*a+t);
    const w=m*r*(1+waviness*t);
    return V(x+w*Math.cos(a),y+h*t*(1+.024*Math.sin(3*a)+.041*Math.cos(5*a+.6)),z+w*Math.sin(a))
   };
   for(const [j,[t,m]] of rings.entries())for(let i=0;i<n;i++){
    const k=j*n+i,l=j*n+(i+1)%n;
    pts.push(...edge(i*2*Math.PI/n,t,m).toArray());
    if(j>0)faces.push(k-n,k,l,l,l-n,k-n);
   }
   const g=new T.BufferGeometry();
   g.setAttribute('position',new T.Float32BufferAttribute(pts,3));g.setIndex(faces);g.computeVertexNormals();
   const cloth=mesh(g,0x6d788d).material;cloth.flatShading=false;cloth.side=T.DoubleSide;
   inst('tube',x,y+h*.69,z,.954*r,h*.12,.954*r,0x38291f);
   for(const a of [1.3,1.3+Math.PI]){
    const grip=Array.from({length:13},(_,i)=>edge(a+(i-6)*.092,.81-.156*Math.sin(i*Math.PI/12),1.02+.08*Math.sin(i*Math.PI/12)));
    for(let i=1;i<grip.length;i++)segment(grip[i-1],grip[i],1.29,0x252428,'cube',.61);
   }
   for(let i=0;i<65;i++){
    const a=i*2.4,d=r*range(.16,.93);
    inst('ball',x+d*Math.sin(a),y+.748*h,z+d*Math.cos(a),.5,.25,.38,tint(choose([0x675040,0x4a321e,0x956f58])),a)
   }
   for(let i=0;i<(salad?9:3);i++){
    const a=i*2.4,d=i?.59*r:0,s=salad?range(2.7,4.2):range(1.8,3.2);
    const xx=x+Math.cos(a)*d,zz=z+Math.sin(a)*d;
    for(let j=0;j<13;j++){
     const theta=j*2.4+a,u=.27*s*(1-j/13);
     inst('leaf',xx+u*Math.sin(theta),y+.74*h,zz+u*Math.cos(theta),s*.63,s*range(.92,1.29),s*.84,
      tint(j<6?0x589335:0x9fc851),[1.24-j*.066,theta,range(-.38,.38),'YXZ']);
    }
   }
  }
  sack(607,493,10,false);
  bind('S28');sack(600,335,9,true);
  bind('S31');
  const yFig=ground(571,336);
  pot(571,yFig-1.48,336,13.5,17,0x95533b);
  // Five-lobed leaves on curved, independently lit blades. The light
  // palmate ribs radiate from the petiole rather than a conifer spray.
  const leaves=[],leafColors=[],indices=[];
  for(let i=0;i<7;i++){
   const a=i*2.4,b=V(571,yFig+13,336),s=Math.sin(a),c=Math.cos(a);
   const height=range(9,16),reach=i?range(4,11):2;
   const root=b.clone().add(V(s*reach,height,c*reach));
   segment(b,root,.41,0x74693e,'twig');
   for(let j=0;j<5;j++){
    const angle=a+j*2.4,ss=Math.sin(angle),cc=Math.cos(angle);
    const start=b.clone().lerp(root,.55+j*.105),hub=start.clone().add(V(2.6*ss,range(2,5),2.6*cc));
    segment(start,hub,.142,0x91a44e);
    const len=range(5.6,8.1),tilt=range(-.53,.69),base=leaves.length/3,n=60;
    const leafColor=new T.Color(choose([0x4c882f,0x629738,0x36722f,0x66943b]));
    const append=(p,t)=>{leaves.push(...p.toArray());leafColors.push(...leafColor.clone().multiplyScalar(t).toArray())};
    append(hub,1.24);
    for(let k=0;k<n;k++){
     const theta=(k-n/2)*Math.PI*2/n,cos=Math.cos(theta);
     const radius=len*(.74+.26*cos)*(.57+.43*Math.pow(.5+.5*Math.cos(theta*5),.56))*(1+.038*Math.sin(23*theta));
     const u=radius*Math.sin(theta)*.78,v=radius*cos+.18*len;
     const at=t=>hub.clone().add(V((v*ss+u*cc)*t,(v*tilt+.12*Math.abs(u))*t-.23*radius*t*t,(v*cc-u*ss)*t));
     append(at(.53),1.02);append(at(1),.84+.11*cos);
     const p=base+1+2*k,q=base+1+2*((k+1)%n);
     indices.push(base,p,q,p,p+1,q,q,p+1,q+1);
     if((k-6)%12===0)segment(hub,at(.53),.039,0xadb85d);
    }
   }
  }
  const fig=new T.BufferGeometry();
  fig.setAttribute('position',new T.Float32BufferAttribute(leaves,3));fig.setAttribute('color',new T.Float32BufferAttribute(leafColors,3));
  fig.setIndex(indices);fig.computeVertexNormals();
  const figMat=mesh(fig,0xfefffc).material;figMat.vertexColors=true;figMat.side=T.DoubleSide;figMat.flatShading=false;
  // V09 03:08–03:39. Let the rock toe and low runners spill onto
  // the shoulder, leaving the actual walking line clear and unstepped.
  bind('C02');seed('V09 path shoulder');
  for(let x=386;x<562;){
   const r=range(2,6),z=385+2.3*Math.sin(.17*x)+range(-2,2),y=ground(x,z);
   if(rand()<.66)inst('rubble'+Math.floor(rand()*4),x,y-.62,z,r,r*.49,r*.73,
    tint(choose([0x735949,0x9f866e,0x827265,0x756356])),[range(-.4,.4),range(-.59,.52),range(-.2,.27),'YXZ']);
   if(x<536&&rand()<.72)inst('spray',x,y+.4,z+2,range(4,9),range(2,6),range(5,11),tint(0x4d692d),range(0,6.28));
   x+=r+range(2,8)
  }
  // Scattered clover-sized leaves flank the diagonal bricks. Do not
  // introduce any new plant identities for this background cover.
  bind('L28');
  for(let i=0;i<135;i++){
   const z=range(412,513),center=592+(z-405)*.49,x=center+(rand()<.42?-1:1)*range(9,38);
   if(Math.hypot(x-607,z-493)<12||x<579||x>674||z<454&&rand()<.81)continue;
   const r=range(2,8);
   for(let j=0;j<19;j++){
    const a=j*2.4,d=r*Math.sqrt(rand()),u=x+Math.cos(a)*d,v=z+Math.sin(a)*d;
    if(v>=curbZ(u)-.4||Math.abs(u-center)<7.5)continue;
    const size=range(.43,1.3),p=ground(u,v);
    inst('tuft',u,p+range(.14,.57),v,size,.155,size*.84,tint(choose([0x86a732,0x538231,0x9ab640,0x649034])),[range(-.55,.2),a,range(-.23,.26),'YXZ']);
   }
  }
  // Baked clusters of dry bark, grass blades and curled gum leaves.
  // All vertices sit on the same slope as the feet. No extra walk mesh.
  bind(null);seed('V09 litter');
  const litter=[],colors=[];
  for(let i=0;i<2550;i++){
   const kerb=i<590,turn=i>=590&&i<1020;
   const x=kerb?range(320,674):turn?range(573,667):range(318,606);
   const z=kerb?curbZ(x)+range(4.5,10.6):turn?range(395,513):rand()<.68?range(371,391):range(326,387);
   if(turn&&Math.abs(x-592-(z-405)*.49)<7)continue;
   const y=floorAt(x,z);
   if(y==null)continue;
   const a=range(0,6.28),sa=Math.sin(a),ca=Math.cos(a);
   const len=range(.32,kerb?2.35:1.96),width=len*range(.039,.208),curl=range(-.36,.36)*len;
   const col=new T.Color(choose([0x704d37,0xab815b,0x826453,0x534033,0xbc9663,0x947461,0xd0b487]));
   const pt=(t,w)=>{
    const offset=(1-t*t)*(curl+w*width);
    const u=x+t*len*sa+offset*ca,v=z+t*len*ca-offset*sa,h=floorAt(u,v);
    return [u,(h!=null&&Math.abs(h-y)<1.6?h:y)+(kerb?.37:.097)+.11*t*t+.06*w*w,v]
   };
   const a0=pt(-1,0),end=pt(1,0),mid=pt(0,0);
   for(const sign of [-1,1]){
    const e=pt(0,sign),c=col.clone().multiplyScalar(sign===1?1:.64);
    litter.push(...a0,...e,...mid,...mid,...e,...end);
    for(let n=0;n<6;n++)colors.push(c.r,c.g,c.b);
   }
  }
  const bark=new T.BufferGeometry();
  bark.setAttribute('position',new T.Float32BufferAttribute(litter,3));bark.setAttribute('color',new T.Float32BufferAttribute(colors,3));bark.computeVertexNormals();
  const scatter=mesh(bark,0xfffefa,false);
  Object.assign(scatter.material,{vertexColors:true,side:T.DoubleSide});
  scatter.raycast=()=>{}; // Loose litter must never mask a click on the path.
 }
 // Two separate green plants near the banana. S27 is the more upright
 // replacement by the irrigation hose, beyond the lower rosette at its foot.
 seed('curve');
 bind('C03');
 hydrangea(679,edge+5,451,8,[0xffebe1,0xf4d9df,0xfff4ee]);
 hydrangea(707,bend(4).y-.4,444,8.6,null);
 hydrangea(744,edge,435,8.7,null);
 bind('S27');hydrangea(787,edge,421,14,null);
 // Small leaf rosettes precede the large mopheads. Cluster spacing and
 // fading colours vary around the turn (V09 08:26–end, V06 00:13–00:24).
 // One existing group ID; clumps do not imply a surveyed plant count.
 bind('S41');
 const flowerEnd=run-92; // Distance along the curved screen, not across D3.
 const heads=[[109,6.5],[134,5.5],[159,8],[183,12],[207,16],[231,10],[253,13],
  [271,12],[289,16],[309,10],[331,14],[357,16],[380,12],[400,10],[flowerEnd-7,14]];
 const faded=[0xd4a58e,0xed9db3,0xda8ba9,0xc2ba85];
 const rose=[0xea72b2,0xe680b9,0xf5a6d4,0xd95e9f];
 const shrubs=[];
 for(let [d,r] of heads){
  const {point,y,width}=bend(d),[x,z]=point(width*.45+range(-3.5,3.5));
  shrubs.push([d,r,V(x,y,z)]);
  hydrangea(x,y,z,r,d<150?null:d===159?faded:r>=12?rose:petals.pink);
 }
 bind('L29');
 const hoseOffset=d=>widthAt(d)*.275+Math.sin(d*.05)*2;
 function hoseAt(d,w=hoseOffset(d),h=.55){
  const {point,y}=bend(d),[x,z]=point(w);
  return [x,y+h,z]
 }
 for(let d=0;d<flowerEnd;d+=5)
  pole(hoseAt(d),hoseAt(Math.min(d+5,flowerEnd)),.47,0x2e2a27);
 // V09 02:42–02:49 shows a thinner lateral passing the low rosette
 // and S27, distinct from the dark line beside the screen.
 const drip=d=>{
  const t=T.MathUtils.smoothstep(d,0,32)*(1-T.MathUtils.smoothstep(d,135,170));
  return hoseAt(d,lerp(hoseOffset(d),widthAt(d)*.43+2.1*Math.sin(.045*d),t),.36);
 };
 for(let d=0;d<170;d+=5)pole(drip(d),drip(d+5),.31,0x493e34);
 for(let d=18;d<flowerEnd;d+=53){
  const w=widthAt(d)*.8,post=hoseAt(d,w,.1),tip=hoseAt(d,w,14);
  pole(post,tip,.21,0x24211f);
  pole(tip,hoseAt(d,w,14.8),.52,0x867f70);
  // The fine drip tubes loop from the main hose out to individual stakes.
  const elbow=hoseAt(d+4,(hoseOffset(d)+w)*.5,.43);
  pole(hoseAt(d),elbow,.15,0x292724);pole(elbow,post,.15,0x292724);
  pole(post,hoseAt(d+1.3,w,7),.12,0x292724);
  pole(hoseAt(d+1.3,w,7),tip,.12,0x292724);
 }
 // Brushwood, not a rigid bamboo rail. Vary the spacing, bends and colours
 // of the fine wands. The upper roll of horizontal twigs is wired in place.
 bind('L35',true);
 const brushCore=[];
 function hurdle(ax,az,bx,bz,bottom0,bottom1,top0,top1){
  barrier(ax,az,bx,bz,4);
  const len=Math.hypot(ax-bx,az-bz),ux=(bx-ax)/len,uz=(bz-az)/len;
  const p=(u,d,h)=>[lerp(ax,bx,u)-uz*d,h,lerp(az,bz,u)+ux*d];
  // V09 04:48. Follow the same ripples through every panel joint, even
  // where the long brush roll changes direction at the bend.
  const crest=t=>{
   const x=lerp(ax,bx,t),z=lerp(az,bz,t);
   return lerp(top0,top1,t)+.74*Math.sin(.16*x-.19*z)+.32*Math.sin(.43*x-.35*z);
  };
  const count=Math.ceil(len/6);
  for(let i=0;i<count;i++){
   const u=i/count,v=(i+1)/count;
   const a=p(u,0,lerp(bottom0,bottom1,u)),b=p(v,0,lerp(bottom0,bottom1,v));
   const c=p(v,0,crest(v)-.8),d=p(u,0,crest(u)-.8);
   brushCore.push(...a,...b,...c,...a,...c,...d);
   pole(p(u,0,crest(u)),p(v,0,crest(v)),1.54,0x453c36);
   for(let j=0;j<16;j++){
    const end=t=>{
     const wave=.37*(lerp(ax,bx,t)-lerp(az,bz,t))+j*2.4;
     const angle=j*Math.PI/8+.24*Math.sin(wave);
     return p(t,1.93*Math.cos(angle),crest(t)+1.52*Math.sin(angle)+.2*Math.sin(1.8*wave));
    };
    pole(end(u),end(v),.32+.07*Math.cos(j*7),tint(0x635953,.77+.39*Math.sin(j*5.7)));
   }
   for(const f of [.11,.28,.43,.61,.76,.91])for(const side of [-1,1]){
    const wire=t=>p(t,1.53*side,lerp(lerp(bottom0,bottom1,t),crest(t),f));
    pole(wire(u),wire(v),.112,0x79766e);
   }
  }
  // Two faces of slender, slightly forked brush. Use open tapered twigs
  // amongst the thicker wands, with a dark core behind the fine gaps.
  for(let i=0;i<len;i+=range(.27,.47)){
   const t=i/len,d=choose([-1,1])*range(.52,1.23),b=lerp(bottom0,bottom1,t);
   const h=crest(t),r=range(.13,.35),c=tint(choose([0x746861,0x73665e,0x81746a,0x60564e,0x574e46]),range(.6,1.16));
   const mid=p(t+range(-2.2,2.2)/len,d+range(-.34,.34),lerp(b,h,range(.34,.74)));
   pole(p(t,d,b+range(-1,1)),mid,r,c);
   pole(mid,p(t+range(-1.8,1.8)/len,d+range(-.27,.27),h+range(-1.65,.72)),r,c,'twig');
   if(rand()<.39)pole(mid,p(t+range(-3.7,3.7)/len,d*1.18,lerp(mid[1],h,range(.32,.92))),r*.61,c,'twig');
  }
  for(let i=4;i<len;i+=15){
   const u=i/len,b=crest(u),loop=a=>p(u+.26*Math.sin(a)/len,2.29*Math.cos(a),b+2*Math.sin(a));
   for(let j=0;j<10;j++)pole(loop(j*Math.PI/5),loop((j+1)*Math.PI/5),.103,0x85847c);
  }
 }
 hurdle(620,321,659,321.8,landing+1,landing+1,gateTop,gateTop);
 hurdle(621,363,621,378,landing-2,landing-2,gateTop,gateTop);
 const screenTop=d=>bend(d).y+(56-15*T.MathUtils.smoothstep(d,36,325))*fenceScale;
 hurdle(621,378,703,380,-11,-11,gateTop,screenTop(0));
 const screenEnd=flowerEnd+3;
 for(let d=0;d<screenEnd;){
  const next=Math.min(screenEnd,d+(d<58||d>211?29:9));
  const a=bend(d),b=bend(next);
  hurdle(...a.point(0),...b.point(0),Math.max(-83,a.y-99),Math.max(-83,b.y-99),screenTop(d),screenTop(next));
  d=next;
 }
 // V09 06:16–06:26 looks past D towards a woven corner, then back
 // along the low wall. Only the screen continues past the last flowers.
 const end=bend(screenEnd).point(0),cap=-57+52*fenceScale;
 hurdle(...end,rearEdge,2,-74,-63,screenTop(screenEnd),cap);
 hurdle(rearEdge,2,817,2,-63,-63,cap,cap+2);
 // V09 07:09–07:15. Only the low, rolled section just behind A is
 // visible. Do not extrapolate a tall fence across the whole return.
 seed('jasmine short screen');
 hurdle(621,3,703,3,-61,-61,-58+34*fenceScale,-59+30*fenceScale);
 const brush=new T.BufferGeometry();
 brush.setAttribute('position',new T.Float32BufferAttribute(brushCore,3));brush.computeVertexNormals();
 mesh(brush,0x4e453f).material.side=T.DoubleSide;
 for(let z of [321,363])pole([621,landing,z],[621,gateTop,z],1.19,0x777877);
 for(let y of [landing+47,landing+41]){
  pole([657,y,322],[657,y,325],.27,0x443931);
  pole([657,y,325],[660,y,325],.27,0x443931)
 }
 pole([660,landing+41,325],[660,landing+47,325],.27,0x443931);
 // One sloping ground mesh. The foot of the gate is level with the high
 // walkway, whereas the beam seats approach the soil when climbing toward
 // the short side of the deck. No columns are hidden by camera tricks.
 bind('D1');
 const lowerDeckGrade=(x,z)=>{
  // V09 05:19–06:06 and the reverse pass 07:45–07:59. The garden keeps
  // descending along the exposed deck edge, past the white pot.
  const east=clamp(x-622,0,178),down=clamp(323-z,0,160);
  const bench=landing-2.2-.159*east-.046*clamp(x-800,0,135);
  const outer=T.MathUtils.smoothstep(x,634,780);
  // Keep earth against the front fascia. Diagonal mouse routes brush
  // this corner from either direction, just outside the last sleeper.
  const apron=1-(1-T.MathUtils.smoothstep(x,713,780))*(1-T.MathUtils.smoothstep(down,9,19));
  const fall=down*(.06+.328*outer*apron);
  const inset=T.MathUtils.smoothstep(x,638,686)*(1-T.MathUtils.smoothstep(x,750,789));
  const lip=Math.max(0,bench-(landing-18.8))*T.MathUtils.smoothstep(x,659,674)*T.MathUtils.smoothstep(down,4,12);
  const cut=lip+inset*(12*T.MathUtils.smoothstep(down,12,26)+18*T.MathUtils.smoothstep(down,18,66));
  const ripple=(.79*Math.sin(.084*x+.044*z)+.51*Math.cos(.063*x-.027*z))*T.MathUtils.smoothstep(x,679,778);
  const slope=bench-fall-cut+ripple;
  // Leave a soft apron of earth around the foot of the masonry piers.
  const toe=landing-76+.82*Math.sin(x*.051-z*.017)+.46*Math.cos(z*.116);
  // V09 05:58–06:09. Standing at the low return the lens can see the
  // underside of the bearers. Carry the fall past the corner, fading to
  // zero before the rear planting and at every edge of the cutaway.
  const lowReturn=T.MathUtils.smoothstep(x,655,731)*(1-T.MathUtils.smoothstep(x,820,rearEdge))*
   T.MathUtils.smoothstep(z,24,108)*(1-T.MathUtils.smoothstep(z,152,241));
  return Math.max(toe,slope)-16.5*lowReturn;
 };
 const rearY=(x,z)=>{
  const lower=lowerDeckGrade(x,z);
  if(z>=326||x>=748&&z>=58)return lower;
  const verge=landing-75.6-.036*clamp(x-620,0,110)+.22*Math.sin(.101*x+.046*z)+.14*Math.cos(.137*z-.052*x);
  // The owner confirmed that the soil along the wall is only slightly
  // above the soil under C, even inside the pier line. Follow the same
  // longitudinal grade, rejoining the entrance apron at the far end.
  const adjacent=lowerDeckGrade(738,z);
  const upper=adjacent+3.15+.26*Math.cos(x*.13-z*.08);
  const wallGrade=lerp(verge,upper,T.MathUtils.smoothstep(z,38,91));
  const wallWeight=(1-T.MathUtils.smoothstep(x,707,748))*(1-T.MathUtils.smoothstep(z,289,326));
  const grade=lerp(lower,wallGrade,wallWeight);
  // Meet the thin model base along the open end, also underneath the
  // brushwood. Walking, planting, pier feet and soil use this same field.
  return lerp(-59.98,grade,T.MathUtils.smoothstep(z,-4,58))
 };
 // Keep the soil and its picking surface behind the curved screen, even
 // under the bend. A rectangular sheet here creates a second walkable
 // surface underneath the street. Keep the ground under the house fixed.
 const rearBankEdge=sweep.map(s=>s.point(0)).filter(([,z])=>z>=270);
 const bankLimit=x=>x<703?380:sampleLine(rearBankEdge,x);
 const ground=new T.PlaneGeometry(rearEdge-620,383,58,65);
 ground.rotateX(-Math.PI/2);ground.translate((620+rearEdge)/2,0,191.5);
 const pos=ground.getAttribute('position');
 for(let k=0;k<pos.count;k++){
  const x=pos.getX(k),v=pos.getZ(k);
  const z=v-(383-bankLimit(x))*T.MathUtils.smoothstep(v,190,383);
  pos.setXYZ(k,x,rearY(x,z),z);
 }
 ground.computeVertexNormals();
 const lawn=mesh(ground,0x79694e);lawn.material.side=T.DoubleSide;floors.push(lawn);
 const skirtVertices=[];
 for(const [start,pitch,n] of [[0,1,58],[58,59,65],[59*66-1,-1,58],[59*65,-59,65]]){
  for(let k=0;k<n;k++){
   const a=V().fromBufferAttribute(pos,start+pitch*k),b=V().fromBufferAttribute(pos,start+pitch*(k+1));
   const footA=Math.min(a.y,-61),footB=Math.min(b.y,-61);
   if(footA===a.y&&footB===b.y)continue;
   skirtVertices.push(a.x,a.y,a.z,b.x,b.y,b.z,b.x,footB,b.z,a.x,a.y,a.z,b.x,footB,b.z,a.x,footA,a.z)
  }
 }
 const skirt=new T.BufferGeometry();
 skirt.setAttribute('position',new T.Float32BufferAttribute(skirtVertices,3));skirt.computeVertexNormals();
 mesh(skirt,0x6e5640).material.side=T.DoubleSide;
 // The sleeper path is transverse to the entrance screen, with separate
 // concrete pavers on each earthen bench. Number and rise are approximate.
 bind('L37');
 // On the reverse pass at 07:57–08:03 the first three long sleepers have
 // square concrete flags toward the deck side. They give way to bare soil
 // and creeping plants before the outside corner. These are image fits.
 seed('rear flags');
 const rearSteps=[
  // x range, soil elevation relative to landing, edges, stone centre z
  [620,642,-.12,312,361,342],
  [642,668,-2.23,312,357,331],
  [668,688,-7.44,312,356,329],
  [688,713,-12.1,312,351,327]
 ];
 function gateFlag(x,z,y,w,d,col,angle){
  // Worn bevel, coarse matrix and slight staining in the lower corners.
  const points=[],colour=[],idx=[],s=Math.sin(angle),c=Math.cos(angle);
  const edge=[[-1,-.96],[-1,.94],[-.94,1],[.96,1],[1,.93],[1,-.97],[.95,-1],[-.95,-1]];
  for(const [lift,trim,shade] of [[-.3,0,.39],[1,0,.72],[1.21,.25,1]]){
   for(const [u,v] of edge){
    const i=points.length/3,a=u*(w*.5-trim),b=v*(d*.5-trim);
    points.push(x+a*c-b*s,y+lift+range(-.038,.038),z+a*s+b*c);
    const tone=tint(col,shade*range(.85,1.15));
    colour.push(tone.r,tone.g,tone.b);
    if(i>=8){const j=i%8===7?i-7:i+1;idx.push(i-8,j-8,j,j,i,i-8)}
   }
  }
  for(let j=1;j<7;j++)idx.push(16,16+j,17+j);
  const g=new T.BufferGeometry();
  g.setAttribute('position',new T.Float32BufferAttribute(points,3));
  g.setAttribute('color',new T.Float32BufferAttribute(colour,3));g.setIndex(idx);
  g.computeVertexNormals();
  const p=mesh(g,0xfffefd);p.material.vertexColors=true;p.material.side=T.DoubleSide;
  p.material.name='aggregate'; // keep the aggregate grain without the mulch tint
  tread(x-w/2,z-d/2,w,d,y+1.21);
  // Irregular grit caught at the edge of the stone. Leave the worn
  // central surface clear, as in the reverse view through the gate.
  for(let j=0;j<w*1.8;j++){
   const side=j%2?-1:1;
   const a=j%3?side*(w*.5-range(.48,1.7)):range(-.41,.41)*w;
   const b=j%3?range(-.41,.41)*d:side*(d*.5-range(.48,1.7));
   inst('ball',x+a*c-b*s,y+1.23,z+a*s+b*c,range(.08,.26),.068,range(.15,.49),
    tint(choose([0x817363,0x80614c,0x635644,0xb3a697])),rand()*6);
  }
 }
 for(const [i,[a,b,drop,l,r,mid]] of rearSteps.entries()){
  const y=landing+drop,z=(l+r)/2,side=r-l;
  const stone=i===0?10:i===1?18.7:i===2?16.7:16.1;
  gateFlag(b-stone*.5-.19,mid,y,stone,stone+.48,[0x736b63,0xb0a89e,0xa09990,0xa49a8a][i],[.032,-.019,.035,-.073][i]);
  if(i===0)gateFlag(636.8,353,y,10.4,10.4,0x625853,-.069);
  if(i===1||i===3)gateFlag(b-stone*.42,mid+13.6,y,6.1,5.84,0xc1a777,.14);
  tread(a,l,b-a,side,y);
  const lo=rearY(b,l)-2,depth=Math.max(4,y-lo);
  // Keep the fill inside the exposed timber at the front of each rise.
  const platform=plate(rect(a,l,b-a-.99,side),y-depth,y,0x736251);
  platform.material.side=T.DoubleSide;
  const h=i===0?3:5.9,front=b-.62;
  box(front,y-h/2+.31,z,1.86,h,side+1.78,tint(i%2?0x69554a:0x574437));
  for(let t of [-1,1]){
   inst('tube',front,y+.38,z+t*(side/2-2),.27,.14,.27,0x504239);
   inst('tube',b+.75,y-h*.47,z+t*(side/2-4.5),.22,h+1.37,.22,0x6d4936)
  }
  for(let k=0;k<15;k++){
   const span=range(5,side*.7);
   box(b+.32,y-range(.15,h-.5),range(l+span*.5,r-span*.5),.068,range(.045,.155),span,tint(k%4===0?0x8c795e:0x3c2e25),[range(-.023,.023),0,0])
  }
  for(let k=0;k<67;k++){
   const xx=range(a,b-.71),zz=range(l,r);
   if(Math.abs(zz-mid)<stone*.54&&xx>b-stone-.7)continue;
   const len=range(1.1,3.6);
   inst('leaf',xx,y+.17,zz,.44*len,len,.19*len,tint(choose([0x6e4122,0x956745,0xb19363,0x81633c])),[1.56,rand()*6,.08,'YXZ'])
  }
 }
 // Do not extrapolate a row of slabs to the bottom. A separate timber
 // edge lies across the slope below the clipped deck corner (07:49).
 const crossZ=296;
 for(let i=0;i<6;i++){
  const x=787+i*7,y=rearY(x,crossZ);
  box(x,y+.3,crossZ,7.09,2.47,2.26,tint(0x695544),[0,.018,-.014]);
 }
 // Patchy round-leaved ground cover from the gate photograph. Keep the
 // broad patches low, leaving a clear passage over dirt at the corner.
 for(let j=0;j<163;j++){
  const x=range(643,812),z=range(311,358);
  const bench=rearSteps.find(([a,b,,l,r])=>x>=a&&x<b&&z>l&&z<r);
  if((bench&&Math.abs(z-bench[5])<10&&x>bench[1]-19)||(x>718&&Math.abs(z-329)<6&&j%4))continue;
  const y=bench?landing+bench[2]:rearY(x,z);
  for(let k=0;k<10;k++){
   const theta=k*2.4+j,r=Math.sqrt(k)*1.3;
   const u=x+Math.cos(theta)*r,v=z+Math.sin(theta)*r;
   const h=bench?y:rearY(u,v);
   if(bench&&(u<bench[0]||u>bench[1]||v<bench[3]||v>bench[4])||!bench&&u<711&&v<311)continue;
   const size=range(1.18,2.63);
   inst('leaf',u,h+.52,v,size*1.15,size,size,tint(choose([0x55782d,0x66963d,0x709c37,0x5a8531])),[range(1.04,1.47),theta,.23,'YXZ'],1)
  }
 }
 bind('L36');
 // Low, discontinuous runners wrap round the foot of the white pot at
 // the corner. They are not a continuous lawn or a new plant record.
 seed('foot of rear sleepers');
 for(let j=0;j<79;j++){
  const x=range(716,810),z=range(301,355);
  if((z<313&&x+z<1064)||Math.abs(z-329)<5&&j%3)continue;
  const clr=choose([0x648534,0x7f983a,0x789238,0x638331]);
  for(let k=0;k<12;k++){
   const a=j+k*2.3999,r=Math.sqrt(k)*1.39;
   const u=x+r*Math.sin(a),v=z+r*Math.cos(a),h=rearY(u,v);
   const len=range(.82,1.83);
   inst('leaf',u,h+.36,v,1.16*len,len,len,tint(clr),[range(.91,1.41),a,.1,'YXZ'],1)
  }
 }
 seed('deck-litter');
 for(let j=0;j<1100;j++){
  const x=range(624,rearEdge-6),z=range(66,366),y=rearY(x,z);
  if(z>bankLimit(x)-5||(x<753&&z>314&&z<365)||(x<711&&z<282))continue;
  if(j%4===0){
   const r=range(3,8);
   inst('spray',x,y+.8,z,r,r*.5,r,tint(0x618049),rand()*6)
  }else inst('barkChip',x,y+.18,z,range(.8,2.2),.31,range(1.5,3.8),tint(choose([0x806340,0xa4824a,0x9a753c,0xb8a782])),rand()*6)
 }
 seed('gate-side');
 // V09 04:48–06:04. Keep the side open between individual plants.
 // A continuous tall green wall here used to cover the bare brushwood.
 seed('shaded return');bind('D4');
 // Retain the irregular low foliage seen behind C without engulfing D.
 hedging(784,13,821,13,-56,48,'D4',10);
 for(let j=0;j<260;j++){
  const x=range(636,873),z=range(8,69),y=rearY(x,z);
  if(j%4===0){
   const r=range(3,7.5);
   inst('spray',x,y+.7,z,r,r*.58,r*.88,tint(choose([0x6d8639,0x587337,0x516c34])),rand()*6.28);
  }else{
   const a=range(-.4,.4),tilt=Math.atan2(rearY(x+1,z)-rearY(x-1,z),2);
   inst('leaf',x,y+.38,z,range(.59,1.35),range(1.2,2.9),1,tint(choose([0x805530,0xa5804e,0x775337,0x624734])),[1.46+a,rand()*6.28,tilt,'ZYX']);
  }
 }
 bind('D3');
 for(let i=0;i<48;i++){
  const x=range(786,rearEdge-12),z=range(20,356);
  if((x<837&&z<315)||z>bankLimit(x)-13)continue;
  inst('spray',x,rearY(x,z)+1,z,range(6,13),range(5,13),10,tint(0x51733e),rand()*6);
 }
 for(let [id,x,z,r,h] of [
  ['S32',691,355,31,181],['S32',785,338,30,171],['S47',843,78,41,214],
  ['S36',830,305,21,89],['S37',854,293,22,82],['S40',862,266,16,64]
 ]){
  bind(id,h>100);fittedCrown({x,y:rearY(x,z),z,h,r,type:h>100?'tree':'shrub',id});
 }
 // V09 05:08 and 05:31 show a young pink plant only a little higher than
 // the irrigation line. Keep the original group link and individual mark.
 for(let [id,x,z,r,p] of [
  ['S38',836,339,7.8,petals.pink],['S35',812,326,7,null]
 ]){
  bind(id);hydrangea(x,rearY(x,z),z,r,p);
 }
 // V09 06:16–07:13 and the owner's A–D sketch. This bed follows the
 // SHORT return under the platform. The lower, long side stays open.
 // Heights are relative to the two decks (landing +9 and landing -18).
 // A and B are seen at arm's length. A narrow throat opens into five
 // rounded, lightly pleated lobes, with the rim turned back unevenly.
 {
  const xyz=[],rgb=[],ix=[],rows=10,cols=12;
  for(let j=0;j<5;j++)for(let y=0;y<=rows;y++)for(let x=0;x<=cols;x++){
   const u=x/cols-.5,v=y/rows,open=T.MathUtils.smoothstep(v,.26,1);
   const a=(j+u*(1.01+.6*open)+.23*open)*Math.PI*.4;
   const r=.067+.074*v+.85*open*(1-.96*u*u+.036*Math.sin(j*7));
   const h=.56*(1-(1-v)**3)-.105*open*open+open*(.2*u+.05*Math.sin(a*5+v)+.026*Math.sin(a*15));
   const k=xyz.length/3,eye=1-T.MathUtils.smoothstep(v,.32,.54);
   const tint=.81+.18*v+.067*Math.sin(16*u+1.7*j+v);
   xyz.push(Math.cos(a)*r,h,Math.sin(a)*r);
   rgb.push(tint+.64*eye,tint+.37*eye,tint-.27*eye);
   if(x&&y)ix.push(k-cols-2,k-1,k,k-cols-2,k,k-cols-1)
  }
  const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(xyz,3));
  g.setAttribute('color',new T.Float32BufferAttribute(rgb,3));g.setIndex(ix);g.computeVertexNormals();
  ctx.registerForm('cup',10,g);
 }
 function fiveLobes(p,tone,size,a){
  const face=V(.58*Math.cos(a),.63,.64).normalize();
  const u=V(0,1,0).cross(face).normalize(),v=face.clone().cross(u);
  for(let i=0;i<5;i++){
   const theta=a+i*2*Math.PI/5;
   const q=p.clone().addScaledVector(u,size*.46*Math.sin(theta)).addScaledVector(v,size*.46*Math.cos(theta));
   inst('tuft',q.x,q.y,q.z,size*.39,size*.43,size*.12,tint(tone),
    new T.Quaternion().setFromUnitVectors(V(0,0,1),face));
  }
  inst('ball',p.x,p.y+.055,p.z+.06,size*.21,size*.2,size*.2,0xffefc9);
 }
 function endPlant(id,x,z,h,r,count,ink,leaf,aspect){
  seed('deck-return-'+id);
  const tree=id==='S52',blue=id==='S43',jasmine=tree||id==='S46';
  bind(id,tree);
  const root=V(x,rearY(x,z)-.6,z),offset=(p,a,d,y)=>p.clone().add(V(Math.sin(a)*d,y,Math.cos(a)*d));
  // V09 07:09–07:15: a low, off-centre fork and several rising leaders.
  // Keep the curved wood in a single local instance attached to S52.
  const forks=[];
  if(tree){
   const wood=ctx.branchWood(),node=(x,f,z)=>V(x,h*f,z);
   const trunk=wood.stem([V(0,-.48,0),node(-.4,.065,.4),node(-1.9,.154,1.3),
    node(.2,.237,2.1),node(.8,.396,4.4),node(-1,.5,5.9),node(.6,.64,8.4)],
    [2.72,1.83,1.71,1.47,1.14,.86,.5],20);
   forks.push({a:0,tip:root.clone().add(trunk.getPoint(1))});
   for(const [a,t,dx,dz,rise,radius] of [
    [2.9,.255,6,-14,.47,1.37],[5.16,.34,-13,7,.54,1.24],
    [1.36,.53,14,3,.59,.95],[4.16,.59,-9,-9,.62,.85]
   ]){
    const joint=trunk.getPointAt(t),end=node(dx,rise,dz);
    const bend=joint.clone().lerp(end,.38).add(V(.24*dz,-2.4,-.16*dx));
    const turn=joint.clone().lerp(end,.72).add(V(.2*dx,1.57,.24*dz));
    wood.stem([joint,bend,turn,end],[radius,.82*radius,.65*radius,.48*radius],14);
    forks.push({a,tip:end.clone().add(root)});
   }
   ctx.registerForm('bole',2,wood.geometry());
   inst('bole',root.x,root.y,root.z,1,1,1,0x7a674e,0,2);
  }
  for(let i=0;i<count;i++){
   const a=i*2.39996+range(-.23,.23),rad=Math.sqrt((i+.3)/count);
   const spread=r*rad*range(.84,1.06);
   const top=offset(root,a,spread,h*(1-.34*rad**2)*range(.88,1));
   const start=tree?forks.reduce((b,c)=>Math.cos(c.a-a)>Math.cos(b.a-a)?c:b).tip:root;
   const joint=offset(start.clone().lerp(top,.49),a+1.3,range(-.13,.13)*r,range(-.04,.05)*h);
   segment(start,joint,tree?.52:.34,tree?0x846d55:0x786443,'stem');
   segment(joint,top,tree?.3:.19,0x768048,'twig');
   for(let k=0;k<4;k++){
    const angle=a+k*2.4,at=joint.clone().lerp(top,.18+k*.25);
    const end=offset(at,angle,range(.13,.29)*r,range(-.02,.105)*h);
    segment(at,end,.105,0x69733a,'twig');
    const l=leaf*range(.82,1.13);
    inst('spray',end.x,end.y,end.z,l*aspect,l,l*.9,tint(ink,range(.68,1.25)+k*.064),
     [range(-.35,.4),angle,range(-.43,.43),'YXZ']);
    for(let j=0;j<3;j++){
     const sit=at.clone().lerp(end,.48+j*.25),len=l*range(.52,.84);
     const hue=j===2?tint(ink,1.34):tint(ink,range(.71,1.12));
     inst('leaf',sit.x,sit.y,sit.z,len*(id==='S44'?.36:.61),len,len,hue,
      [range(1.02,1.99),angle+j*2.4,range(-.38,.38),'YXZ']);
    }
    // V09 shows scattered small blue and violet flowers. C is in leaf.
    if(k===3&&(blue&&i%3===0||jasmine&&i%6===2)){
     const tip=offset(end,angle,leaf*.52,leaf*.6);
     segment(end,tip,.087,0x769352,'twig');
     for(let f=0;f<(blue?5:2);f++){
      const floret=offset(tip,f*2.4,f?1.22:0,f*.26);
      if(f)segment(tip,floret,.048,0x849c50,'twig');
      if(blue)fiveLobes(floret,choose([0x7798ed,0x759ce1,0x9bb8f8]),.84,a+f);
      else{
       const s=1+.12*Math.cos(a*3+f),n=V(.6+.54*Math.cos(a+f),.61,.49*Math.sin(a-f)).normalize();
       inst('cup',floret.x,floret.y,floret.z,s,s,s,choose([0xa17bd5,0x9256bf,0xf3e9ff]),
        new T.Quaternion().setFromUnitVectors(V(0,1,0),n),10);
      }
     }
    }
   }
  }
 }
 endPlant('S52',657,35,135,33,32,0x78963d,6.7,1);
 endPlant('S46',719,38,42,24,29,0x58913a,6.7,1.14);
 endPlant('S45',798,57,48,17,15,0x628445,4.5,1.02);
 endPlant('S44',816,54,54,19,18,0x719648,4.1,.8);
 endPlant('S43',861,50,47,20,24,0x467839,4.9,1.12);
 seed('rear azalea');bind('S39');
 foliage(854,rearY(854,321),321,11,0x879633);
 for(let j=0;j<9;j++){
  const a=j*2.4,r=3+2*Math.sin(j),h=9+4*Math.cos(j);
  const top=V(854+r*Math.sin(a),rearY(854,321)+h,321+r*Math.cos(a));
  segment(V(854,rearY(854,321),321),top,.13,0x72643c,'twig');
  inst('spray',top.x,top.y,top.z,5.7,6,5,tint(0x95a237),a)
 }
 // V09 04:48 and the owner's street photos. One patch of star jasmine
 // climbs from inside the gate end. Only its trailing tips cross the roll.
 seed('rear screen');bind('S33',true);
 for(let i=0;i<24;i++){
  const d=range(-22,32),[x,z]=d<0?[703+d,380+2*d/82]:bend(d).point(0);
  const h=d<0?lerp(screenTop(0),gateTop,-d/82):screenTop(d);
  const rootX=705+d*.44,rootZ=z-range(4,8);
  let stem=V(rootX,rearY(rootX,rootZ)-.45,rootZ);
  const foot=stem.clone(),phase=rand()*6.28,drop=range(7,33)*(1-.42*Math.abs(d-5)/27);
  for(let j=1;j<=18;j++){
   const climb=Math.min(1,j/11),over=clamp((j-11)/2,0,1),trail=Math.max(0,(j-13)/5);
   const tip=V(lerp(foot.x,x,climb)+2.37*Math.sin(.88*j+phase),
    lerp(foot.y,h+3.8,climb)+1.41*Math.sin(phase+j)-drop*trail,
    z-4.4+8.9*over+1.13*Math.cos(phase+.7*j));
   segment(stem,tip,.26-.008*j,j<7?0x62503d:0x52613d,'twig');
   stem=tip;
   if(j<3||j>14&&rand()<.25)continue;
   const size=range(4.3,6.7)*(1-.42*trail);
   inst('spray',tip.x,tip.y,tip.z,size,size,size*.84,
    tint(choose([0x355742,0x30543a,0x476639,0x4e733c])),[range(-.6,.6),rand()*6.28,range(-.9,.9),'YXZ']);
   if(j>=12&&rand()<.24){
    const sign=j===12?-1:1;
    const flower=tip.clone().add(V(range(-1.9,1.9),range(-1.3,1.3),sign*size*.62));
    segment(tip,flower,.068,0x77904f,'twig');
    for(let k=0;k<5;k++){
     inst('leaf',flower.x,flower.y,flower.z,.28,.48,.33,0xfffae7,
      [.21,sign*.53,k*Math.PI*.4+phase,'ZXY'],3);
    }
    inst('ball',flower.x,flower.y,flower.z,.105,.105,.117,0xedcc72);
   }
  }
 }
 bind('D1');
 for(let i=0;i<430;i++){
  const x=range(695,820),z=range(242,370);
  if(x<745&&z>314&&z<355)continue;
  const y=rearY(x,z);
  inst('grass',x,y,z,6,range(2.8,7),6,tint(choose([0x608740,0x6a8431,0x8f9845])),rand()*6);
 }
 // V09 04:53–05:00. The dark green compost bag is resting on its side.
 // Light folds along the seam and a flattened contact patch follow gravity.
 bind('L39');
 const sack=new T.CylinderGeometry(10,9.6,22,39,12),cloth=sack.getAttribute('position');
 for(let i=0;i<cloth.count;i++){
  const a=cloth.getX(i),b=cloth.getY(i),c=cloth.getZ(i),f=Math.atan2(c,a);
  const swell=1.09+.057*Math.cos(6*f+b*.23)+.03*Math.cos(4*f-b*1.22)-.17*(b/11)**6;
  cloth.setXYZ(i,a*swell,b+.48*Math.sin(3*f),Math.min(8.32,c*swell*.95))
 }
 const compostY=rearY(803,355)+8.01;
 sack.computeVertexNormals();sack.rotateX(Math.PI/2);sack.rotateZ(-.07);sack.rotateY(.32);
 sack.translate(803,compostY,355);
 const textile=mesh(sack,0x26433b);textile.material.flatShading=false;textile.material.roughness=.59;
 for(const z of [-8,8]){
  const band=new T.TorusGeometry(10.05,.22,5,48);
  band.scale(1,.92,1);band.translate(0,0,z);band.rotateY(.32);band.translate(803,compostY,355);
  mesh(band,0x213c36)
 }
 // Tall, asymmetric leaves on a slender cane and a few pendulous flowers.
 // This plant is S34 (begonia), not another cluster of hydrangeas.
 seed('rear begonia');bind('S34');
 for(let i=0;i<3;i++){
  const base=V(792,rearY(792,348),348),top=base.clone().add(V([2,-4,1][i],[34,26,19][i],[0,2,-4][i]));
  segment(base,top,.43,0x806342,'twig');
  for(let j=0;j<10;j++){
   const b=base.clone().lerp(top,.24+.08*j),a=j*2.4+i*2;
   const l=range(6.1,10.7)*(1-.4*(j/10)**4);
   const elbow=b.clone().add(V(1.8*Math.sin(a),.37,1.8*Math.cos(a)));
   segment(b,elbow,.13,0x955c4a,'twig');
   inst('leaf',elbow.x,elbow.y,elbow.z,l*range(.35,.51),l,l,tint(choose([0x807c39,0x808345,0x8d913c,0x5e762b])),[range(1.75,2.39),a,.17,'YXZ'])
  }
  if(i!==2){
   const bud=top.clone().add(V(-3.7,-1.68,-1.96));
   segment(top,bud,.14,0xa54737,'twig');bloom(bud.x,bud.y,bud.z,2.61,petals.red)
  }
 }
 // Rust-coloured round cover and drip line beside the small pink plant
 // (05:31, 05:37). Neither is a second path or a new numbered plant.
 bind('D3');
 const lidY=rearY(830,326),lidSlope=(rearY(837,326)-rearY(823,326))/14;
 for(const [r,y,col] of [[8.92,-.34,0xac9180],[7.24,-.08,0x574236],[6.86,.09,0x866456]]){
  const lid=new T.CylinderGeometry(r,r,1.56,38);
  lid.rotateZ(lidSlope);lid.translate(830,lidY+y,326);mesh(lid,col);
 }
 for(let i=0;i<20;i++){
  const line=t=>{
   const x=805+2.81*t,z=334+7*Math.sin(t*.21)-.024*t*t;
   return V(x,rearY(x,z)+.23,z)
  };
  segment(line(i),line(i+1),.24,0x2c2f29)
 }
 bind('S42');foliage(851,rearY(851,342),342,12,0x757d37);
 for(let j=0;j<10;j++)inst('spray',850+range(-6,6),rearY(850,344)+range(5,29),344,8,12,8,tint(j%4===0?0xab623a:0x7b8838),rand()*6);
 // Small-scale ground cover, with a gradient down the masonry and dry leaf litter.
 seed('mulch');bind('C02');
 for(let i=0;i<2800;i++){
  const x=range(315,600),z=range(339,curbZ(x)-1);
  if(x>568&&z<410+(x-568)*2.11||z<391&&rand()<.78)continue;
  const bed=z>=391,y=bed?bankY(x,z):laneY(x);
  const a=rand()*6.28,s=range(.6,3.9),dx=Math.sin(a)*s*.5,dz=Math.cos(a)*s*.5;
  const h=bed?bankY(x+dx,z+dz)-bankY(x-dx,z-dz):laneY(x+dx)-laneY(x-dx);
  inst('ball',x,y+.16,z,s*range(.04,.19),range(.055,.17),s*.59,
   tint(choose([0x927860,0x977045,0xb49265,0x634b37,0x765b45,0x483320])),[-Math.atan2(h,s),a,0,'YXZ']);
 }
 // Paving litter is placed on the graded driveway alongside the drain.
 // In V06 00:13–00:24 many heads hang below the upper, leafy shoots.
 // Trace each stem from its shrub. The street side turns with the fence.
 seed('road-side-growth');bind('S41');
 for(const [d,r,base] of shrubs){
  const {point}=bend(d),[u,v]=point(0),[x,z]=point(1);
  const toward=Math.atan2(x-u,z-v),phase=range(-.46,.46);
  const n=d<150?3:d<180?5:r>13?10:7;
  for(let i=0;i<n;i++){
   const a=toward+phase+i*2.4,s=Math.sin(a),c=Math.cos(a);
   const low=d>=180&&(i===0||(i===5&&d%3!==0)||i===8);
   const reach=r*(low?range(.94,1.22):range(.39,.89));
   const h=r*(low?range(.43,.64):range(.88,1.46));
   const mid=base.clone().add(V(s*reach*.42,low?h+.23*r:h*.56,c*reach*.42));
   const tip=base.clone().add(V(s*reach,h,c*reach));
   segment(base,mid,.023*r,0x866348,'twig');
   segment(mid,tip,.018*r,0x78904f,'twig');
   for(let j=0;j<3;j++){
    const joint=mid.clone().lerp(tip,j*.46);
    for(const side of [0,Math.PI]){
     const len=r*range(.46,.71)*(j===2?.82:1);
     const color=j===2&&!low?choose([0x7caa50,0x93ad49,0x76a254]):choose([0x578538,0x507c45,0x619450]);
     inst('leaf',joint.x,joint.y,joint.z,.73*len,len,len,tint(color),
      [range(1.3,2.04)-.24*j+(low?.38:0),a+j*1.52+side,range(-.43,.43),'YXZ']);
    }
   }
   if(low)bloom(tip.x,tip.y,tip.z,r*range(.209,.30),i===8?faded:rose);
  }
 }
 // Low round leaves gather at the foot of S48 and beside the loose
 // bricks. The strip immediately beyond S27 has much more bare litter.
 seed('screen fringe');bind('C03');
 for(const [d,w,r] of [[11,44,15],[29,28,16],[36,94,21],[44,76,22],[55,66,15],[59,49,12]]){
  for(let i=0;i<68;i++){
   const a=rand()*6.28,l=Math.sqrt(rand())*r;
   const {point,y}=bend(d+Math.cos(a)*l),[x,z]=point(w+Math.sin(a)*l);
   const size=range(2.5,5.6);
   inst('spray',x,y+.74,z,size,range(.95,2.2),size,tint(choose([0x93ad42,0xa5b938,0x6f9b38])),rand()*6.28,3);
  }
 }
 seed('groundcover');bind('C03');
 for(let i=0;i<77;i++){
  const d=i<45?range(9,74):range(80,run-9),w=range(9,widthAt(d)-9);
  for(let j=0;j<11;j++){
   const along=d+range(-9,9),offset=w+range(-7,7);
   if(offset>widthAt(along)-4||Math.abs(offset-hoseOffset(along))<3.4)continue;
   if(along>60&&along<130&&offset>20&&i%3)continue;
   const {point,y}=bend(along),[x,z]=point(offset);
   const s=range(3,7)*(along<58?1:along<150?.53:.71),leaf=tint(choose([0x718f43,0x527343,0x97ad3e,0x789744]));
   inst('spray',x,y+.65,z,s,range(1,3),s,leaf,rand()*6);
   if(j===0)inst('grass',x,y,z,s,range(3,7),s,tint(0x728849),rand()*6);
  }
 }
 for(let i=0;i<2080;i++){
  const {point,y,width}=bend(range(0,run)),[x,z]=point(range(2,width-2));
  if(i%2===0){
   const w=range(.8,3.1);
   inst('leaf',x,y+.19,z,w*.83,w,.23*w,tint(choose([0x6d573a,0x837442,0x84563d,0x58422c,0x7c6d53])),[1.56,rand()*6.28,.07,'YXZ']);
   continue;
  }
  inst('barkChip',x,y+.21,z,range(.2,.87),.18,range(.6,2.9),tint(choose([0x907054,0xa08065,0x543f35,0x665342])),rand()*6)
 }
 // Keep the old grass patch footprint within the new outline. Changing
 // this seeded sequence also moves unrelated wisps along the rear paths.
 const grassPatch=[[7,252],[294,381],[311,493],[227,474],[148,449],[91,419],[36,374],[10,317]];
 seed('soft-edge');
 for(let i=0;i<1100;i++){
  const x=range(18,957),z=range(15,506);
  let y=null;
  if(x>776&&z<375){y=rearY(x,z);bind('D3')}
  if(x>623&&x<775&&z>280&&z<370&&(x<647||x>714)){y=rearY(x,z);bind('L36')}
  if(x<305&&Garden.inside([x,z],grassPatch)){y=flankY(x,z);bind('C01')}
  if(x>318&&x<571&&z>396&&z<486){y=bankY(x,z);bind('C02')}
  if(y===null)continue;
  const r=range(4,11);
  for(let j=0;j<4;j++){
   const px=x+range(-6,6),pz=z+range(-6,6);
   const h=range(3,9),c=tint(choose([0x69923e,0x9aa551,0x617a42,0x99a72c])),rotation=rand()*6;
   if(x>776&&(px>rearEdge-4||pz>bankLimit(px)-3))continue;
   if(x<305&&(px>239||insideKerb(px,pz)<4))continue;
   inst('grass',px,x>318&&x<571?bankY(px,pz)-.6:y,pz,r,h,r,c,rotation)
  }
 }
 // Distant ground beyond the open end of the section is scenery only.
 // Hide the edge of the cutaway from the low return under the joists.
 bind(null);seed('shade beyond joists');
 {
  const points=[];
  for(let i=0;i<ground.parameters.widthSegments;i++){
   const x=pos.getX(i),x1=pos.getX(i+1);
   const side=(u,d)=>[u,lerp(rearY(u,0),-40+6*Math.sin(u*.092)+4*Math.sin(d*.111),T.MathUtils.smoothstep(d,0,68)),-d];
   for(let d=0;d<104;d+=8){
    points.push(...side(x,d),...side(x1,d),...side(x1,d+8),...side(x,d),...side(x1,d+8),...side(x,d+8));
   }
  }
  const g=new T.BufferGeometry();
  g.setAttribute('position',new T.Float32BufferAttribute(points,3));g.computeVertexNormals();
  const bank=mesh(g,0x504b35,false);
  bank.material.side=T.DoubleSide;bank.visible=false;bank.userData.scenery=true;
  // Soft understory at the edge of the model, kept out of the plant
  // catalogue. The actual rear boundary and its planting are unmeasured.
  for(let i=0;i<92;i++){
   const x=range(628,793),z=range(8,21),y=rearY(x,z),r=range(3,9);
   if(Math.sin(x*.117+z*.06)<-.49)continue;
   inst('spray',x,y+.5,z,r,r*range(.58,1.15),r*.68,
    tint(choose([0x415938,0x324930,0x49602c,0x5a7041])),rand()*6.28)
  }
  // V09 07:00–07:10, scattered growth in the soil by the lattice.
  for(let i=0;i<850;i++){
   const x=range(625,716),z=range(7,101),h=rearY(x,z);
   if(x>666&&z>72)continue;
   if(Math.hypot(x-657,z-35)<3)continue;
   const patch=Math.sin(x*.23-z*.13)+Math.cos(z*.28)+.8*Math.sin(x*.32+z*.12);
   const edge=x<639&&z>53;
   if(patch<-.35&&!edge)continue;
   const clump=edge||i%5===0,r=range(2.6,6.4);
   const shade=tint(choose([0x84aa46,0x749232,0x89a542,0x5b7625,0x94a658]));
   inst(clump?'spray':'grass',x,h-.18,z,r,clump?r*.73:range(5,11),r,shade,rand()*6.28)
  }
  // A separate, sunlit fringe reaches the foot of the C pier.
  for(let i=0;i<173;i++){
   const x=range(660,717),z=range(59,99);
   if((x>667&&x<680&&z>74&&z<88)||Math.sin(x*.29+z*.12)+Math.sin(.42*z)<-.18)continue;
   const h=rearY(x,z),r=range(2.9,6.3);
   inst(i%4?'grass':'spray',x,h-.32,z,r,range(3.5,9.5),r,tint(choose([0x7d9a40,0x628735,0x628033])),rand()*6.28)
  }
  // Keep the sparse patches broken up by fallen leaves and bark.
  for(let i=0;i<255;i++){
   const x=range(625,714),z=range(8,78),h=rearY(x,z);
   const n=V(rearY(x-1,z)-rearY(x+1,z),2,rearY(x,z-1)-rearY(x,z+1)).normalize();
   const rot=new T.Quaternion().setFromUnitVectors(V(0,1,0),n)
    .multiply(new T.Quaternion().setFromAxisAngle(V(0,1,0),rand()*6.28));
   inst('barkChip',x,h+.14,z,range(.4,1.2),.23,range(.8,2.35),
    tint(choose([0x907344,0xa58865,0x92744c,0xb9a27b])),rot)
  }
  // The black drip line shows through the grass in V09 07:12.
  const drip=x=>{
   const z=48+3.8*Math.sin(x*.12)+2.21*Math.cos(x*.052);
   return [x,rearY(x,z)+.38,z]
  };
  for(let x=621;x<723;x+=2){
   pole(drip(x),drip(x+2),.32,0x242422);
  }
 }
 bind(null);buildHome({...ctx,rearY,landing,tread,barrier,drive});
 // Bucket the static, world-space terrain triangles in XZ. A path can
 // require thousands of height probes. Reuse the original triangles for
 // both keyboard and pointer movement, including the slopes between steps.
 const tile=12,columns=Math.ceil((1110-west+1)/tile),rows=Math.ceil((584+17)/tile);
 const cells=Array.from({length:columns*rows},()=>({walls:[],steps:[],faces:[]}));
 const col=x=>Math.floor((x-west)/tile),row=z=>Math.floor((z+17)/tile);
 function indexBounds(x0,z0,x1,z1,key,value){
  const endX=Math.min(columns-1,col(x1)),endZ=Math.min(rows-1,row(z1));
  for(let j=Math.max(0,row(z0));j<=endZ;j++)for(let i=Math.max(0,col(x0));i<=endX;i++)cells[j*columns+i][key].push(value)
 }
 for(const wall of walls){
  const [x,z,dx,dz,r2]=wall,r=Math.sqrt(r2)+.2;
  indexBounds(Math.min(x,x+dx)-r,Math.min(z,z+dz)-r,Math.max(x,x+dx)+r,Math.max(z,z+dz)+r,'walls',wall)
 }
 for(const step of stepsXZ)indexBounds(step[0],step[1],step[2],step[3],'steps',step);
 for(const {geometry:g,material} of floors){
  const pos=g.attributes.position,index=i=>g.index?g.index.getX(i):i;
  const a=V(),b=V(),c=V(),u=V(),v=V(),normal=V();
  for(let k=0;k<(g.index?.count??pos.count);k+=3){
   a.fromBufferAttribute(pos,index(k));b.fromBufferAttribute(pos,index(k+1));c.fromBufferAttribute(pos,index(k+2));
   u.subVectors(b,a);v.subVectors(c,a);normal.crossVectors(u,v);
   if(Math.abs(normal.y)<=.37*normal.length()||(material.side===T.FrontSide&&normal.y<0))continue;
   const det=-normal.y;
   indexBounds(Math.min(a.x,b.x,c.x),Math.min(a.z,b.z,c.z),Math.max(a.x,b.x,c.x),Math.max(a.z,b.z,c.z),
    'faces',{x:a.x,z:a.z,y:a.y,ux:v.z/det,uz:-v.x/det,vx:-u.z/det,vz:u.x/det,uy:u.y,vy:v.y})
  }
 }
 // A long strip can meet several shorter ones at the same edge. Float32
 // rounding of the intermediate vertices leaves sub-pixel cracks between
 // them. Allow a few millionths of a triangle in the ground test only.
 const barycentricSlack=4e-6;
 function floorAt(x,z,previousY,clearance=0,level=previousY){
  if(!Number.isFinite(x)||!Number.isFinite(z)||x<west||x>1110||z< -17||z>584)return null;
  if(x< -62&&!Garden.inside([x,z],turningArea))return null;
  if(x>=307&&x<=623&&z>=-3&&z<=323)return null;
  const cell=cells[row(z)*columns+col(x)];
  // A and the soil at B share XZ coordinates. Pick the layer the
  // visitor is on. A railing overhead must not obstruct the ground.
  const below=Number.isFinite(level)?level<landing-7:z<72;
  for(const [u,v,dx,dz,r2,overhead] of cell.walls){
   if(overhead&&below)continue;
   const t=clamp(((x-u)*dx+(z-v)*dz)/(dx*dx+dz*dz||1),0,1);
   if((x-u-t*dx)**2+(z-v-t*dz)**2<=r2+clearance*(2*Math.sqrt(r2)+clearance))return null;
  }
  let y=-Infinity;
  for(const [a,b,c,d,h,overhead] of cell.steps){
   if(overhead&&below)continue;
   if(x>=a&&x<c&&z>=b&&z<d){y=h;break}
  }
  if(y===-Infinity)for(const f of cell.faces){
   const dx=x-f.x,dz=z-f.z,u=dx*f.ux+dz*f.uz;
   if(u< -barycentricSlack||u>1+barycentricSlack)continue;
   const v=dx*f.vx+dz*f.vz;
   if(v>=-barycentricSlack&&u+v<=1+barycentricSlack)y=Math.max(y,f.y+u*f.uy+v*f.vy)
  }
  return y===-Infinity||Number.isFinite(previousY)&&Math.abs(y-previousY)>11?null:y;
 }
 // Cast against ground only. Board tops and stair treads are registered
 // separately because their strongly bevelled display meshes have gaps.
 const probe=new T.Raycaster(),hits=[];
 function groundHit(ray){
  const {origin:o,direction:d}=ray;
  if(d.y>=-1e-6)return null;
  let best=Infinity,landingPoint=null;
  // From the lower porch a ray can strike the vertical face between
  // two treads without meeting either top. Step just behind its nosing.
  if(d.x<-.00001)for(let i=0;i<n;i++){
   const [x,depth,y]=stair(i),t=(x+depth-o.x)/d.x;
   if(t<0||t>=best)continue;
   const h=o.y+t*d.y,z=o.z+t*d.z;
   if(z<99||z>=165||h<y-rise/n||h>y)continue;
   const u=x+depth-Math.min(.82,depth*.25);
   if(floorAt(u,z)===y){best=t;landingPoint=V(u,y,z)}
  }
  for(const [a,b,c,e,h] of stepsXZ){
   const t=(h-o.y)/d.y;
   if(t<0||t>=best)continue;
   const x=o.x+d.x*t,z=o.z+d.z*t;
   if(x>=a&&x<c&&z>=b&&z<e&&floorAt(x,z,undefined,0,h)===h){best=t;landingPoint=null}
  }
  probe.ray.copy(ray);probe.far=best;hits.length=0;
  for(const {point:p,face} of probe.intersectObjects(floors,false,hits)){
   if(Math.abs(face.normal.y)<=.37)continue;
   const y=floorAt(p.x,p.z,undefined,0,p.y);
   if(y===null)return null;
   if(Math.abs(y-p.y)<.01)return V(p.x,y,p.z);
  }
  return landingPoint??(best<Infinity?ray.at(best,V()):null)
 }
 // Validate the whole segment, not just its ends. This also prevents
 // diagonal shortcuts through the fence, railings or high retaining walls.
 function trace(a,b,out){
  const dx=b.x-a.x,dz=b.z-a.z,n=Math.ceil(Math.hypot(dx,dz)/1.65);
  let y=a.y;
  for(let i=1;i<=n;i++){
   const x=i===n?b.x:a.x+dx*i/n,z=i===n?b.z:a.z+dz*i/n;
   const previous=y;
   y=floorAt(x,z,y,i<n ? .2 : 0);
   if(y===null)return false;
   // Near a stair corner a diagonal may cross the lower soil between
   // two overlapping sets of treads. Never skip that drop in one stride.
   if(Math.abs(y-previous)>3){
    const mid=floorAt(x-.5*dx/n,z-.5*dz/n,previous);
    if(mid===null||Math.abs(y-mid)>11)return false
   }
   if(out)out.push(V(x,y,z))
  }
  return Math.abs(y-b.y)<.01
 }
 function walkPath(from,to){
  const support=p=>V(p.x,floorAt(p.x,p.z,undefined,0,p.y),p.z);
  const a=support(from),b=support(to);
  if(a.y===null||b.y===null)return null;
  const direct=[a];
  if(trace(a,b,direct))return direct;
  // Bounded, slightly goal-biased A*. Only use the lattice for detours.
  // Join the exact click and start positions, then prune the grid bends.
  const queue=[],seen=new Map(),pitch=6;
  const directions=[[1,0],[-1,0],[0,1],[0,-1],[1,1],[-1,-1],[-1,1],[1,-1]];
  function offer(parent,x,z){
   const y=floorAt(x,z,undefined,.2,parent.p.y);
   if(y===null)return;
   const key=x+z*2048+(y<landing-7?2097152:0),g=parent.g+Math.hypot(x-parent.p.x,z-parent.p.z);
   const known=seen.get(key);
   if(known&&(known.closed||known.g<=g+.0001))return;
   const p=V(x,y,z);
   if(!trace(parent.p,p))return;
   const h=Math.hypot(b.x-x,b.z-z),node={p,g,h,key,parent,score:g+1.16*h};
   seen.set(key,node);
   let lo=0,hi=queue.length;
   while(lo<hi){
    const m=(lo+hi)>>1;
    if(queue[m].score>node.score)lo=m+1;else hi=m
   }
   queue.splice(lo,0,node)
  }
  const start={p:a,g:0},sx=Math.round(a.x/pitch)*pitch,sz=Math.round(a.z/pitch)*pitch;
  offer(start,sx,sz);
  for(const [dx,dz] of directions)offer(start,sx+dx*pitch,sz+dz*pitch);
  // Enough space to detour around the entire long hedge from either end.
  for(let budget=11000;queue.length&&budget>0;){
   const n=queue.pop();
   if(seen.get(n.key)!==n)continue;
   n.closed=true;budget--;
   if(n.h<=13&&trace(n.p,b)){
    const way=[b],out=[a];
    for(let q=n;q;q=q.parent)way.push(q.p);
    for(let i=way.length-1;i>0;){
     let j=i-1;
     while(j>0&&trace(way[i],way[j-1]))j--;
     if(!trace(way[i],way[j],out))return null;
     i=j
    }
    return out
   }
   for(const [dx,dz] of directions)offer(n,n.p.x+dx*pitch,n.p.z+dz*pitch)
  }
  return null
 }
 // Preserve the editable zone and specimen IDs by mapping local survey coordinates
 // into their corresponding places in the combined view.
 const labels=[[160,427],[496,479],[810,426],[249,133],[181,226],[74,200]];
 finishLane();bind(null);
 const surfaces=[flankY(...labels[0]),bankY(...labels[1]),edge,76,upper,arc];
 const zones=model.zones.map((z,i)=>({...z,label:labels[i],y:surfaces[i]}));
 const plants=model.plants.map(p=>{
  const i=zones.findIndex(z=>z.id===p.zone),poly=Garden.polygons[i],xs=poly.map(a=>a[0]),zs=poly.map(a=>a[1]);
  const norm=(a,v)=>clamp((v-Math.min(...a))/(Math.max(...a)-Math.min(...a)),0,1);
  const u=norm(xs,p.x),v=norm(zs,p.z);
  if(i===2){
   // Keep roots inside the bed at the shared seam with the sloping approach.
   const {point,y,width}=bend(lerp(run/nBend,flowerEnd,u)),[x,z]=point(5+(width-10)*v);
   return {...p,x,z,y};
  }
  const cornerX=61+203*u;
  const near=hedgeZ(cornerX)+24,far=sampleLine(flank,cornerX)-9;
  const [x,z]=[[cornerX,lerp(Math.min(near,far),far,Math.sqrt(v))],
   [320+245*u,397+87*v],null,[267-36*u,106+51*v],[204-45*u,251-60*v],[135-108*u,231-53*v]][i];
  const y=i===0?flankY(x,z):i===1?bankY(x,z):i===4?courtY(x,z):surfaces[i];
  const size=p.id==='T04'?.43:1;
  return {...p,x,z,y,r:p.r*size,h:p.h*size};
 });
 return {zones,plants,floorAt,groundHit,walkPath};
};
