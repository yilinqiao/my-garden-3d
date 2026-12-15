// Distant verge only. Two instance batches, no shadows, inventory,
// collision, picking or solar geometry. Placed outside the street.
globalThis.gardenHorizon=function(T){
 const trees=new T.Group(),up=new T.Vector3(0,1,0),tau=Math.PI*2;
 let seed=7163;
 const rand=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
 const wiggle=k=>(2*rand()-1)*k, v=(...a)=>new T.Vector3(...a);
 const materials=[],stems=[],sprays=[];
 // A tip fans out into three separate bent shoots. Paint their little
 // twigs from the centre out, leaving negative space between leaf groups.
 // The atlas is generated once and never changes with camera motion.
 const atlas=document.createElement('canvas');atlas.width=atlas.height=768;
 const pen=atlas.getContext('2d');
 const path=(x,y,u,w,diam,shade)=>{
  pen.strokeStyle=shade;pen.lineWidth=diam;
  pen.beginPath();pen.moveTo(x,y);
  pen.quadraticCurveTo(.58*x+.42*u+wiggle(8),.53*y+.47*w+wiggle(7),u,w);pen.stroke();
 };
 const clamp=x=>Math.min(255,Math.max(16,Math.round(x)));
 for(let n=0;n<3;n++){
  const cx=192+384*(n%2),cy=192+384*(n>>1);
  for(let j=0;j<10;j++){
   const a=2.4*j+wiggle(.65),side=Math.sin(a),h=Math.cos(a);
   const x=cx+side*(74+rand()*43),y=cy-h*85-23;
   path(cx,cy+33,x,y,2.7,'#765748');
   for(let k=0;k<7;k++){
    const t=.23+k*.119,angle=a+(k%2?1:-1)*(.31+rand()*.96);
    const bx=cx+(x-cx)*t,by=cy+33+(y-cy-33)*t;
    const tx=Math.max(cx-143,Math.min(cx+143,bx+Math.sin(angle)*(30+rand()*44)));
    const ty=Math.max(cy-144,Math.min(cy+144,by-Math.cos(angle)*(22+rand()*44)+n*9));
    const light=.73+wiggle(.25)+.24*(cy-ty)/155;
    path(bx,by,tx,ty,1.15,'#805f40');
    for(let i=0;i<24;i++){
     const u=rand(),ax=tx*(1-u)+bx*u+wiggle(16),ay=ty*(1-u)+by*u+wiggle(11);
     const blade=(n===2?7:4.6)+rand()*6;
     const tilt=wiggle(n===2?.6:1.48)+.28*side;
     const g=clamp((light+wiggle(.27))*254);
     pen.fillStyle='rgb('+clamp(g*(.72+g*.00145))+','+g+','+clamp(g*(1.26-.00173*g))+')';
     pen.beginPath();pen.ellipse(ax,ay,blade*(.145+rand()*.26),blade,tilt,0,tau);pen.fill();
    }
   }
  }
 }
 const map=new T.CanvasTexture(atlas);
 map.anisotropy=2;map.premultiplyAlpha=true;
 const p=[],c=[],idx=[],uv=[];
 for(let j=0;j<3;j++){
  const a=j*tau/3;
  for(let row=0;row<=3;row++)for(let col=0;col<=3;col++){
   // Trim the transparent corners of the three leaf cards. Follow the
   // same cut in UV space so the branch silhouettes never get squashed.
   const corners=(row===0||row===3)&&(col===0||col===3);
   const k=p.length/3,f=corners?.72:.926,u=(col-1.5)*f,t=(row-1.5)*f;
   const x=u*.75,y=-t*.56;
   const z=.26*Math.sin(j*4+col)+.21*y*y+.55*y;
   p.push(x*Math.cos(a)+z*Math.sin(a),y-.19*x*x+wiggle(.10),z*Math.cos(a)-x*Math.sin(a));
   const l=1.05+y*.62+wiggle(.2);c.push(l*(1.06+.23*y),l,l*(.98-.22*y));
   uv.push(((j%2)+.5+u/3)*.5,1-((j>>1)+.5+t/3)*.5);
   if(row&&col)idx.push(k-5,k-4,k,k,k-1,k-5);
  }
 }
 const leaves=new T.BufferGeometry();
 leaves.setAttribute('position',new T.Float32BufferAttribute(p,3));
 leaves.setAttribute('uv',new T.Float32BufferAttribute(uv,2));
 leaves.setAttribute('color',new T.Float32BufferAttribute(c,3));leaves.setIndex(idx);
 const obj=new T.Object3D(),tone=(hex,l=1)=>new T.Color(hex).multiplyScalar(l);
 const foliage=[0x495f48,0x546940,0x3f5e4a,0x515e3a,0x5d7354,0x4d684a];
 function stem(from,to,r,bark){
  const axis=to.clone().sub(from);
  obj.position.lerpVectors(from,to,.5);obj.scale.set(r,axis.length()+r*.69,r);
  obj.quaternion.setFromUnitVectors(up,axis.normalize());
  obj.updateMatrix();stems.push([obj.matrix.clone(),bark]);
 }
 function canopy(o,w,col,h=.85){
  obj.position.copy(o);obj.scale.set(w,w*h*(.78+rand()*.47),w*.92);
  obj.rotation.set(wiggle(.34),rand()*tau,wiggle(.45));
  obj.updateMatrix();sprays.push([obj.matrix.clone(),col]);
 }
 // Redistribute branch tips in broken tiers. Carry every visible fork
 // toward a terminal spray with a tapering secondary branch.
 function tree(x,y,z,h,spread,n,far=false){
  const bark=tone([0x78685b,0x675c57,0x776e61,0x4f443e][n%4]);
  const ink=foliage[n%foliage.length],w=h*(.015+rand()*.009);
  const base=v(x,y-32,z),lean=v(wiggle(.12*h),0,wiggle(.1*h));
  const spine=[base];
  for(let j=1;j<=6;j++){
   const t=j/6;
   const end=v(x+lean.x*t+wiggle(.025*h),y+h*t*.88,z+lean.z*t+wiggle(.02*h));
   stem(spine[j-1],end,w*(1.07-.84*t),bark);
   spine.push(end);
  }
  const count=far?8:10;
  for(let i=0;i<count;i++){
   const t=i/(count-1),a=i*2.4+n+wiggle(.49),d=spread*(.24+.78*t+wiggle(.15));
   const root=spine[6-Math.floor(t*4.8)];
   const end=v(x+lean.x+Math.cos(a)*d,y+h*(1.02-.46*t+wiggle(.093)),z+lean.z+Math.sin(a)*d);
   const mid=root.clone().lerp(end,.55).add(v(wiggle(d*.25),wiggle(h*.064),wiggle(d*.18)));
   const r=w*(.23+.23*t);
   stem(root,mid,r,bark);stem(mid,end,r*.62,bark);
   for(let k=0;k<4;k++){
    const angle=a+2.4*k+wiggle(.5);
    const b=mid.clone().lerp(end,k===0?1:rand());
    const target=b.clone().add(v(Math.sin(angle)*spread*.31,h*(.04+wiggle(.079)),Math.cos(angle)*spread*.34));
    stem(b,target,r*.27,bark);
    const heat=.96+rand()*.68-.49*t+.36*Math.sin(angle+.69);
    const s=spread*(.21+rand()*.28);
    canopy(target,s,tone(ink,heat),.68);
    if(!far||k===1)canopy(target.clone().add(v(wiggle(.71*s),wiggle(.4*s),wiggle(.61*s))),s*.71,tone(ink,heat*1.21),.82);
   }
  }
 }
 // A continuous distant understorey hides the cutaway below the horizon.
 // Vary the height separately from the taller open eucalypts to retain sky.
 for(let i=0;i<35;i++){
  const a=tau*(i+wiggle(.32))/35,d=1200+wiggle(96),x=460+Math.sin(a)*d,z=245+Math.cos(a)*d;
  const floor=26+46*Math.cos(a+1.6);
  tree(x,floor,z,270+wiggle(102),128+wiggle(44),i,true);
  for(let j=0;j<8;j++){
   const w=105+wiggle(28);
   canopy(v(x+wiggle(111),floor+wiggle(95),z+wiggle(107)),w,tone(foliage[i%6],.54+rand()*.29),1.42);
  }
 }
 function thicket(x,y,z,r,h,i){
  const ink=foliage[i%6];
  // Shaded, irregular base and progressively finer sun-catching tips.
  for(let k=0;k<8;k++){
   const t=k/7,a=k*2.4+i;
   const width=r*(1.07-.46*t),reach=r*rand()*.94;
   const pt=v(x+Math.sin(a)*reach,y+h*(t-.24)+wiggle(r*.28),z+Math.cos(a)*reach);
   canopy(pt,width,tone(ink,(.52+rand()*.47)*(.68+t*.78)),1.18);
  }
 }
 // Match the bend of the exterior kerb. Each point gives x, elevation and
 // z on the *opposite* verge. Keep the street free of tree trunks.
 function verge(points,spacing,r){
  let n=0;
  for(let j=1;j<points.length;j++){
   const a=v(...points[j-1]),b=v(...points[j]);
   const count=Math.ceil(a.distanceTo(b)/spacing);
   for(let k=0;k<count;k++,n++){
    const p=a.clone().lerp(b,k/count);
    const f=.74+.16*Math.cos(n*.34)+.16*Math.sin(n*.77);
    thicket(p.x+wiggle(r*.25),p.y,p.z+wiggle(r*.29),r*(.89+rand()*.32),r*(.89+f+wiggle(.46)),n);
   }
  }
 }
 verge([[-256,93,133],[-271,91,263],[-208,87,441],[-85,91,537],[127,84,648],[342,76,686],[592,44,716],[857,35,661],[1080,22,588],[1222,-8,405],[1240,-41,15],[1192,-65,-358]],34,41);
 verge([[-323,95,-191],[-258,100,69],[-255,98,145]],27,43);
 verge([[-218,69,-164],[121,77,-189],[489,12,-168],[806,-13,-223],[874,-32,-422],[1224,-61,-435]],41,45);
 // Peripheral vegetation behind the gum in V10. All shoots stay to the
 // far side of the driveway. No stems on or across the entrance paving.
 verge([[-187,94,-72],[-46,99,-42],[117,99,-47]],20,27);
 verge([[-163,97,115],[-79,101,98],[-72,100,-56]],19,29);
 // A few taller trunks set back from each shrub line, with clear breaks
 // between their outer branches, as seen in the street and window photos.
 for(const [i,[x,y,z,h,r]] of [
  [-339,94,182,202,82],[-409,81,369,246,109],[-244,84,-18,199,89],
  [-125,72,607,311,110],[132,63,755,182,104],[467,42,777,329,132],
  [609,19,816,193,125],[1002,12,713,267,103],[1322,-38,329,295,123],
  [1399,-39,134,249,115],[1320,-60,-212,152,94],[803,-53,-388,202,104],
  [327,-3,-307,217,127],[58,74,-144,203,89],[-112,81,-193,264,78],
  // Lower receding crowns bridge gaps at the entry and lower window.
  // Set them behind the open, taller branches, well outside the property.
  [-512,52,61,261,123],[104,-12,-391,287,154],[-287,62,-327,236,122],
  [-528,54,610,241,139]
 ].entries())tree(x,y,z,h,r,i+33);
 // The drive curves away past low uneven bushes, with a few open
 // gaps between these shrubs and the trees on the opposite side.
 verge([[-204,94,74],[-128,95,94],[-79,99,116],[-36,98,132],[-2,96,127]],21,24);
 // Scenery beyond the last clump. The lower bend is closer to the deck
 // now. Keep this background off the plot and below the end of the road.
 verge([[748,-63,-39],[830,-62,-25],[884,-57,-24],[869,-71,-180],[827,-88,-368]],21,29);
 tree(815,-58,-53,212,82,61);
 tree(854,-68,-176,268,98,63);
 // Continue the neighbouring understory downhill behind the lattice.
 // It belongs to the backdrop only. Leave the strip inside the plot clear.
 verge([[486,32,-71],[575,23,-73],[631,8,-65],[692,-14,-61],[771,-51,-63]],21,36);
 verge([[561,14,-42],[633,-4,-33],[679,-27,-35],[738,-56,-33]],16,22);
 tree(573,-13,-70,169,61,79);
 tree(672,-25,-87,162,56,81);
 function batch(geo,list,ink){
  if(!ink){
   const attr=geo.attributes.position,shade=[];
   for(let i=0;i<attr.count;i++){
    const k=.72-.24*attr.getX(i)+.24*attr.getZ(i)+wiggle(.085);
    shade.push(k,k,k);
   }
   geo.setAttribute('color',new T.Float32BufferAttribute(shade,3));
  }
  const m=new T.MeshBasicMaterial({vertexColors:true,side:ink?T.DoubleSide:T.FrontSide,map:ink?map:null,alphaTest:ink?.27:0,alphaToCoverage:ink});
  // Unassociate prefiltered branch colours. Without this, the transparent
  // margins become black outlines on subpixel twigs against the sky.
  m.onBeforeCompile=shader=>{
   if(ink)shader.fragmentShader=shader.fragmentShader.replace('#include <map_fragment>',
    'vec4 sprig=texture2D(map,vMapUv); diffuseColor*=vec4(sprig.rgb/max(.16,sprig.a),sprig.a);');
   shader.fragmentShader=shader.fragmentShader.replace('#include <opaque_fragment>',
    'float layerFog=smoothstep(340.,1790.,1./gl_FragCoord.w);outgoingLight=mix(outgoingLight,vec3(.18,.25,.31)*diffuse,.28*layerFog);\n#include <opaque_fragment>');
  };
  const mesh=new T.InstancedMesh(geo,m,list.length);
  list.forEach(([matrix,color],i)=>{mesh.setMatrixAt(i,matrix);mesh.setColorAt(i,color)});
  // Depth-test against the built garden before the many cut-out leaves.
  mesh.renderOrder=ink?42:41;
  materials.push(m);trees.add(mesh);
 }
 batch(new T.CylinderGeometry(.67,1,1,6,1,true),stems,false);batch(leaves,sprays,true);
 return {trees,coverage(active,index,count){
  // All samples are opaque depth-tested fragments. Vary the cutout threshold
  // across the subpixel sequence to integrate filtered branch coverage.
  const m=materials[1];
  m.alphaTest=active?((index*5)%count+.5)/count:.27;
  m.alphaToCoverage=!active;
 },light(sunset){
  for(const m of materials)m.color.setHex(sunset?0xf0b594:0xf6fffd);
 },dispose(){
  for(const o of trees.children){o.geometry.dispose();o.material.dispose();o.dispose()}
  map.dispose();trees.clear();
 }};
};
