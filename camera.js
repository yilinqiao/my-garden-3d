// One world. Overview orbits its centre, ground cameras turn about the viewer's eye.
(()=>{
'use strict';
const V=(...a)=>new THREE.Vector3(...a), clamp=(x,l,h)=>Math.max(l,Math.min(x,h));
// Model coordinates, not surveyed centimetres. All walking modes share
// one eye offset. Keep the window and balcony viewpoints independent.
const eyeHeight=51;
globalThis.gardenViews={
 all:['全园',null,null,35], entry:['家门口',[266,128,135],[61,104,135],68,'L01'],
 court:['门左内院',[252,132,149],[171,104,238],69,'L04'],
 living:['客厅窗前',[299,133,239],[215,89,236],65,'S11'],
 trumpet:['窗外坡脚',[306,112,285],[247,100,288],94,'S16'],
 redSlope:['红坡往下',[193,125,298],[222,65,310],66,'L13'],
 porch:['平台俯瞰',[115,283,280],[224,83,201],56,'L07'],
 drive:['车道入口',[-14,153,200],[235,116,108],68,'L23'],
 garage:['车库全景',[126,149,15],[271,122,8],81,'L02'],
 frontBed:['栀子花床',[171,152,36],[240,108,81],70,'S02'],
 drain:['车道回望',[152,151,154],[43,128,148],58,'S23'],
 gate:['后门口',[637,70,343],[759,12,321],77,'L36'],
 returnGate:['回望后门',[733,49,331],[622,36,338],69,'L42'],
 stone:['踏石坡顶',[160,152,142],[163,100,251],75,'L08'],
 courtWide:['篱笆内侧',[171,151,214],[235,115,308],82,'L11'],
 arcBed:['弧形花坛',[180,150,126],[74,115,202],73,'L20'],
 roomLeft:['小窗左侧',[469,58,333],[458,43,450],49,'S25'],
 roomRight:['小窗右侧',[445,53,333],[389,48,402],55,'S49'],
 lane:['百子莲路',[617,88,546],[428,66,435],67,'S24'],
 backSlope:['后门望坡',[614,68,369],[442,48,503],73,'L32'],
 lower:['贴墙低路',[565,64,362],[369,21,365],72,'L31'],
 uphill:['坡路回望',[277,64,305],[260,61,173],75,'L34'],
 hedge:['围挡花带',[663,88,484],[771,67,417],67,'S48'],
 curve:['绣球弯道',[894,82,463],[888,35,353],66,'S41'],
 bend:['弯后花路',[958,72,356],[894,15,238],66,'L44'],
 deck:['木平台',[778,42,254],[633,57,182],83,'L38'],
 // Look back up the gap between the nearest piers and brushwood. L40
 // still gives the transverse view beneath the joists at this level.
 rear:['后院回望',[809,-19,171],[827,-14,302],80,'L40']
};
// Eye positions and gaze targets stay in this one scene. A normalized
// direction spline avoids sudden turns when the focus distance changes.
function makeTrail(labels,keys){
 const frames=keys.map(k=>typeof k==='string'?gardenViews[k].slice(1,4):k);
 const eyes=frames.map(f=>V(...f[0])),dirs=frames.map((f,i)=>V(...f[1]).sub(eyes[i]).normalize());
 const path=new THREE.CatmullRomCurve3(eyes),dir=new THREE.CatmullRomCurve3(dirs,false,'catmullrom',.32);
 const n=keys.length-1,stops={};
 path.arcLengthDivisions=n*60;
 const lengths=path.getLengths();
 keys.forEach((key,i)=>{if(typeof key==='string')stops[key]=lengths[i*60]/lengths.at(-1)});
 return {labels,stops,length:path.getLength(),onGround(u,floorAt){
  const pose=this.sample(u);
  // Sample the actual tread under each foot along the curve. A symmetric
  // triangular window anticipates a riser without lagging on either slope.
  let sum=0,weight=0;
  for(let j=-8;j<=8;j++){
   const point=j===0?pose[0]:path.getPointAt(clamp(u+j/this.length,0,1));
   const h=floorAt(point.x,point.z);
   if(!Number.isFinite(h))continue;
   const w=9-Math.abs(j);sum+=w*h;weight+=w;
  }
  if(weight)pose[0].y=eyeHeight+sum/weight;
  return pose
 },sample(u){
  const t=path.getUtoTmapping(clamp(u,0,1)),i=Math.min(n-1,Math.floor(t*n));
  return [path.getPoint(t),dir.getPoint(t).normalize(),THREE.MathUtils.lerp(frames[i][2],frames[i+1][2],t*n-i)]
 }};
}
globalThis.gardenTrails=[
 makeTrail(['君子兰','白栏杆'],[
  'lower',[[455,54,358],[350,39,370],74],[[370,57,356],[283,40,355],76],
  [[319,60,353],[273,45,317],78],[[289,62,338],[269,46,271],77],
  'uphill',[[278,72,256],[255,66,170],76],[[281,80,213],[259,72,165],82]
 ]),
 makeTrail(['芭蕉','花路尽头'],[
  'hedge',[[730,86,491],[796,51,415],70],[[815,85,503],[856,43,389],71],
  'curve',[[936,76,412],[907,28,315],71],
  'bend',[[965,64,301],[903,-4,190],72],[[957,32,185],[902,-18,101],74],
  [[957,17,120],[902,-14,121],74]
 ])
];
// Ground path only. Window cameras and the survey view remain direct lookups.
// Enter at the front door, leave the paving to the left of the gum, follow
// the outside of the hedge and descend by the pavers to the rear gate.
globalThis.gardenCircuit=makeTrail(['前门','后院'],[
 'entry', [[250,128,135],[205,97,135],75], [[232,128,134],[197,103,140],76],
 [[211,145,135],[144,117,165],74],
 'arcBed',[[149,151,128],[61,117,187],72],[[115,151,133],[36,128,115],70],
 [[79,151,152],[25,125,142],70],[[42,151,179],[-33,127,202],72],
 [[11,151,197],[-12,133,273],73], [[-5,151,205],[34,135,238],72], 'drive',
 [[-25,151,244],[120,125,204],74], [[-24,151,280],[70,119,303],74],
 [[-5,150,307],[82,115,325],74],[[31,150,331],[103,117,346],72],
 [[63,150,364],[139,124,402],73],[[74,149,408],[149,121,427],73],
 [[80,148,466],[145,120,423],75],[[93,146,513],[149,118,438],74],
 [[132,145,542],[169,118,430],74],[[186,142,541],[260,114,467],74],
 [[240,138,532],[326,103,474],74],[[320,133,524],[406,86,456],74],
 [[421,115,543],[484,71,453],72],[[519,100,546],[530,65,439],71],
 [[589,92,546],[641,53,450],73], [[667,89,546],[704,52,417],72],
 [[722,90,534],[758,52,391],72],[[794,85,513],[822,47,410],72],
 [[869,79,477],[886,41,362],70],[[922,76,431],[909,35,330],70],
 'bend',[[965,65,309],[904,9,239],73],[[961,43,224],[901,2,209],73],
 [[961,23,153],[901,-14,137],73],[[954,15,108],[889,-7,116],71],
 [[948,24,157],[895,10,230],72],[[953,60,284],[901,33,362],71],
 [[940,70,369],[850,37,371],72],[[881,78,455],[819,43,379],71],
 [[801,82,491],[742,48,404],70],[[693,90,530],[692,61,399],73],
 [[644,89,515],[609,25,432],74],[[617,82,455],[589,16,388],75],
 [[595,70,398],[480,34,362],74], 'lower',
 [[456,54,357],[363,39,379],73],[[353,57,354],[284,47,345],74],
 [[300,60,344],[264,51,286],74],'uphill',
 [[280,74,251],[247,71,172],76],[[283,82,212],[219,86,166],78],
 [[288,84,193],[181,93,213],78],[[290,80,224],[238,62,306],74],
 [[282,66,308],[311,54,383],71],[[314,60,348],[425,46,405],72],
 [[461,53,355],[579,41,382],73],[[530,58,354],[615,34,345],73],
 [[587,69,352],[645,40,341],75],[[612,70,344],[662,23,336],77],
 [[637,70,343],[685,23,332],77],[[653,68,338],[699,23,331],77],
 [[685,60,333],[755,32,321],76],[[727,49,330],[801,14,297],76],
 [[770,35,327],[824,5,219],74],[[813,19,302],[760,10,211],76],
 [[837,1,248],[727,17,203],75],[[827,-14,202],[731,-22,195],76],
 [[813,-19,181],[749,-20,246],78],'rear'
]);
// Allocate time to turning as well as distance. Integrate the actual spline so
// a bend never causes an instant pan and the slider stays reversible.
{
 const tour=gardenCircuit,n=4800,ms=[0],pts=[],turn=[],pace=[];
 for(let i=0;i<=n;i++){
  const [p,d]=tour.sample(i/n);
  const slow=treadZone(p.x,p.z);
  pace.push(43-21*slow);
  if(i)turn.push(pts.at(-1).angleTo(d));
  pts.push(d)
 }
 function treadZone(x,z){
  const smooth=THREE.MathUtils.smoothstep;
  if(z<156&&x>180&&x<270)return smooth(x,184,209)*(1-smooth(x,240,270));
  if(z>285&&z<370&&x>600)return smooth(x,600,638)*(1-smooth(x,730,809));
  return 0
 }
 for(let i=0;i<n;i++){
  // Approach a corner more slowly, easing out after the change of heading.
  let radians=turn[i];
  for(let j=1;j<26;j++)radians=Math.max(radians,Math.max(turn[i-j]||0,turn[i+j]||0)*(1-j/26));
  ms.push(ms[i]+Math.hypot(tour.length/n/pace[i],radians/1.14)*1000);
 }
 tour.milliseconds=ms[n];
 tour.clockToDistance=u=>{
  let a=0,b=n,t=clamp(u,0,1)*tour.milliseconds;
  while(b-a>1){const m=(a+b)>>1;if(ms[m]<t)a=m;else b=m}
  return (a+(t-ms[a])/(ms[b]-ms[a]))/n
 };
 // Branches around the flower border and under the windows share the
 // journey. Only change the associated photograph after passing a landmark.
 const stops=Object.entries(tour.stops).map(([k,t])=>[t,k]);
 stops.push([.045,'drain'],[.19,'lane'],[.31,'hedge'],[.356,'curve'],[.489,'bend'],[.56,'curve'],[.61,'hedge'],[.66,'backSlope'],[.84,'lower'],[.953,'gate']);
 stops.sort(([a],[b])=>a-b);
 tour.place=u=>stops.reduce((a,b)=>Math.abs(a[0]-u)<Math.abs(b[0]-u)?a:b)[1];
}
// Local overhead views are another camera on this same model. Keep the
// ground heading at the top of the screen, with some room ahead of the feet.
const overheadNear=175,topAngle=Math.PI/2-.0001;
// The owner's A–D sketch follows the short return below the upper deck.
const endMarks={S52:'A 树形双色茉莉',S46:'B 矮株双色茉莉',S44:'C 绣线菊',S45:'C 欧洲木绣球',S43:'D 蓝雪花'};
// At maximum height fit the actual site, including the crown of the gum.
// The vertical/horizontal spans exchange roles after a quarter turn.
function birdFit(world,az,aspect){
 const size=world.extent.getSize(V()),s=Math.abs(Math.sin(az)),c=Math.abs(Math.cos(az));
 const across=(size.x*c+size.z*s)/Math.max(.44,aspect),along=size.x*s+size.z*c;
 return Math.min(5150,315+Math.max(across,along)*1.24)
}
function overheadPose(source,world,record,aspect,automatic){
 const {eyeMode,mode,az,aim,fov,radius,zoomScale}=source;
 const group=mode==='point'&&!automatic&&!!endMarks[record?.id];
 const focus=aim.clone(),heading=group?-2.51:eyeMode?az+Math.PI:az;
 let pin=null;
 if(eyeMode){
  const ground=world.floorAt(aim.x,aim.z,undefined,0,aim.y-eyeHeight);
  if(!source.fixed){
   pin=V(aim.x,ground??aim.y-eyeHeight,aim.z);
   focus.copy(pin).add(V(42*Math.sin(az),0,42*Math.cos(az)));
  }else if(gardenViews[mode]?.[2])focus.set(...gardenViews[mode][2]);
 }
 if(group)focus.set(741,52,49);
 else if(record)focus.set(...record.point);
 const span=group?Math.max(270,330/aspect):automatic&&!eyeMode?Math.max(340,2*radius*Math.tan(fov*Math.PI/360)/zoomScale):
  automatic?294:Math.max(400,355/aspect);
 const lens=46,limit=birdFit(world,heading,aspect);
 const gum=record?.id==='S23';
 const distance=mode==='all'?limit*.94/zoomScale:gum?875:span/(2*Math.tan(lens*Math.PI/360));
 // The drive is directly below S23. Use a temporary cutaway there.
 const clearCanopy=!gum&&mode!=='all'&&Math.hypot((focus.x-44)/164,(focus.z-105)/201)<1;
 return {aim:focus,az:heading,el:topAngle,radius:clamp(distance,overheadNear,limit),limit,fov:lens,pin,clearCanopy}
}
globalThis.gardenOverhead={pose:overheadPose,near:overheadNear,fit:birdFit};
globalThis.createGardenScene=function(container,{onSelect,onExplore,onMessage,onFail,onBird,code,display,limitMobileResolution=false,birdOnZoom=true}={}){
 const T=THREE,renderer=new T.WebGLRenderer({alpha:false,antialias:true,powerPreference:'high-performance',preserveDrawingBuffer:false});
 const gl=renderer.getContext(),ext=gl.getExtension('WEBGL_debug_renderer_info');
 const software=ext&&/swiftshader|llvmpipe|software/i.test(gl.getParameter(ext.UNMASKED_RENDERER_WEBGL));
 const reduce=matchMedia('(prefers-reduced-motion: reduce)').matches;
 const viewer=renderer.domElement,layer=document.createElement('div');
 viewer.tabIndex=0;viewer.setAttribute('aria-label','点击地面行走，拖动环视，滚轮缩放，B 鸟瞰或返回，W A S D 控制方向，Esc 停下或退出鸟瞰，Home 回到全园');
 viewer.style.cssText='display:block;position:absolute;inset:0;touch-action:none;cursor:grab;outline-offset:-3px';
 layer.className='scene-notes';container.append(viewer,layer);
 const scene=new T.Scene(),camera=new T.PerspectiveCamera(35,1,1,8000);
 const pixelRatioLimit=software?1:limitMobileResolution?1.25:1.65;
 renderer.setPixelRatio(Math.min(devicePixelRatio||1,pixelRatioLimit));
 renderer.shadowMap.enabled=true;renderer.shadowMap.type=T.PCFSoftShadowMap;renderer.shadowMap.autoUpdate=false;
 renderer.toneMapping=T.ACESFilmicToneMapping;renderer.toneMappingExposure=1.01;
 const light=new T.DirectionalLight(0xffe2b6,2.55);light.target.position.set(449,39,247);
 const shadowSize=Math.min(renderer.capabilities.maxTextureSize,software||limitMobileResolution?2048:4096);
 light.castShadow=true;light.shadow.mapSize.set(shadowSize,shadowSize);
 Object.assign(light.shadow.camera,{left:-663,right:663,bottom:-663,top:663,near:2,far:2980});
 light.shadow.camera.updateProjectionMatrix();light.shadow.normalBias=.58;light.shadow.bias=-.00016;
 const skyFill=new T.HemisphereLight(0xe7f4ff,0xffdbbb,1.62);
 const edgeLight=new T.DirectionalLight(0xe1f2ff,.68);edgeLight.position.set(380,353,-618);
 scene.add(light,light.target,skyFill,edgeLight);
 const sky=new T.Mesh(new T.SphereGeometry(5400,40,20),new T.ShaderMaterial({side:T.BackSide,depthWrite:false,
 uniforms:{dusk:{value:0},sun:{value:V(-.4,.67,.5).normalize()},nearView:{value:0}},
 vertexShader:'varying vec3 pv;void main(){pv=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
 fragmentShader:`varying vec3 pv;uniform float dusk,nearView;uniform vec3 sun;
 float hash(float x){return fract(sin(x*39.79+12.73)*1528.51);}
 float noise(float u){float f=fract(u);return mix(hash(floor(u)),hash(floor(u)+1.),smoothstep(0.,1.,f));}
 void main(){
 vec3 d=normalize(pv);float y=d.y;
 vec3 haze=mix(vec3(1.13,1.25,1.34),vec3(1.,.78,.56),dusk);
 vec3 top=mix(vec3(.165,.395,.85),vec3(.49,.59,.75),dusk);
 vec3 sky=mix(haze,top,smoothstep(-.07,.65,y));
 float glow=pow(max(0.,dot(d,sun)),13.);sky+=glow*vec3(.28,.20,.10);
 vec2 xy=d.xz/max(.0001,length(d.xz));
 float cirrus=dot(d,vec3(3.6,12.5,-2.3));
 float plumes=noise(cirrus+.53*noise(cirrus*2.))*.65+noise(cirrus*1.76)*.25+noise(cirrus*8.)*.1;
 sky+=smoothstep(.45,.85,plumes)*vec3(.30,.28,.23)*smoothstep(.045,.38,y);
 for(int j=0;j<3;j++){
  float q=float(j);float seed=dot(xy,vec2(14.+4.*q,21.-q));
  float h=.045+noise(seed*.29+q*12.)*.095+noise(seed*1.7+q*7.)*.019+noise(seed*13.)*.004-q*.048;
  float mist=noise(seed*.5+y*7.)*.045+noise(seed*6.+y*56.)*.014;
  sky=mix(sky,mix(vec3(.22,.32,.29),vec3(.067,.105,.057),q*.49)+mist,1.-smoothstep(h-.033,h+.033,y));
 }
 sky=mix(sky,vec3(.115,.135,.091),1.-smoothstep(-.25,-.06,y));
 vec3 studio=mix(vec3(.75,.81,.76),vec3(.94,.96,.90),smoothstep(-1.,-.3,y));
 gl_FragColor=vec4(mix(studio,sky,nearView),1.);
 #include <colorspace_fragment>
 }`}));
 sky.renderOrder=-500;scene.add(sky);
 const beyond=gardenHorizon(T);scene.add(beyond.trees);
 const under=new T.Mesh(new T.PlaneGeometry(2900,2200),new T.ShadowMaterial({opacity:.29,color:0x213b28}));
 under.position.set(455,-76,233);under.rotation.x=-Math.PI/2;under.receiveShadow=true;scene.add(under);
 const controller=new AbortController(),listen=(el,k,fn,o={})=>el.addEventListener(k,fn,{signal:controller.signal,...o});
 let world,fx,post,frame=0,closed=false,width=0,height=0,worldKey='',transparent=false,mode='all',selected,labels=[],activePoint=null,show=true,evening=false;
 let eyeMode=false,aim=V(417,62,233),az=-.41,el=.83,radius=1500,fov=35,zoomScale=1;
 let velocity=[0,0],last=0,lastShadow=0,pulse=0,delay,quality=true;
 const fences=[];
 // A/B/C are reproducible diagnostic stages. Regular visits use the
 // refined surfaces and geometry with progressive capture opt-in.
 const requested=new URLSearchParams(location.search).get('quality');
 const supported=!!globalThis.gardenPost&&renderer.capabilities.isWebGL2&&!!gl.getExtension('EXT_color_buffer_float');
 const limit=software?4:16;
 let ultra=supported&&['ultra','B','C','D'].includes(requested),sample=0;
 const photo=document.createElement('button');
 photo.className='photo-quality';photo.type='button';
 photo.setAttribute('aria-label','摄影画质 Ultra');
 photo.disabled=!supported;container.append(photo);
 function progress(){
  viewer.dataset.quality=ultra?'ultra':'standard';
  viewer.dataset.samples=sample;
  photo.setAttribute('aria-pressed',String(ultra));
  photo.title=!supported?'设备不支持浮点渲染':ultra?'返回实时画质':'静止后逐步提高画质';
  photo.textContent=ultra?'摄影画质 '+(sample===limit?'✓':sample+'/'+limit):'摄影画质';
 }
 function switchPhoto(on){
  ultra=on&&supported;sample=0;
  if(ultra)quality=true;
  post?.dispose();post=null;
  renderer.shadowMap.needsUpdate=true;
  progress();resize();schedule()
 }
 listen(photo,'click',()=>switchPhoto(!ultra));progress();
 let motionPost,lastDetail=-Infinity,lastMoving=false,wheelLog=0,wheelTime=0;
 let gumVisible=true;
 // Keep movement horizontal even while looking down at plants. A short tap
 // advances a single small step, a held key continues at a time-based rate.
 const pad=document.createElement('div'),held=new Map();
 pad.className='walk-pad tools';pad.hidden=true;pad.setAttribute('role','group');
 pad.setAttribute('aria-label','第一人称行走');container.append(pad);
 const directions={A:[-1,0,'向左',-90],W:[0,1,'前进',0],S:[0,-1,'后退',180],D:[1,0,'向右',90]};
 let feet=null,walkTime=0,trip=null,settling=false,settleTimer;
 let bird=null,flight=null;
 const here=document.createElement('div');
 here.className='bird-origin';here.hidden=true;here.setAttribute('aria-hidden','true');
 here.innerHTML='<svg viewBox="0 0 32 32" width="32" height="32"><circle cx="16" cy="16" r="14" fill="#fff" stroke="#174838"/><path d="M16 5 25 24 16 20 7 24Z" fill="#146647"/></svg>';
 container.append(here);
 // A depth-tested cursor belongs to the world. A leaf or wall in front
 // of it occludes it like any other object, even on a sloping path.
 const mark=new T.Group();
 for(const [inner,outer,color,opacity] of [[0,1.08,0x123f37,.66],[.77,1,0xfffff9,1],[0,.29,0xffffff,1]]){
  const o=new T.Mesh(new T.RingGeometry(inner,outer,48),new T.MeshBasicMaterial({color,transparent:true,opacity,depthWrite:false,toneMapped:false}));
  o.renderOrder=20+mark.children.length;mark.add(o)
 }
 mark.visible=false;scene.add(mark);
 function markAt(p){
  if(!p&&!mark.visible)return;
  mark.visible=!!p;
  if(p)mark.position.copy(p).y+=1.55;
  schedule()
 }
 function finishTrip(){
  if(!trip)return;
  // A cut between two independently triangulated strips can be thinner
  // than a stride. Stop on a confirmed surface even mid-interpolation.
  if(world.floorAt(aim.x,aim.z,undefined,0,aim.y-eyeHeight)==null){
   const safe=trip.path[trip.i-1];aim.x=safe.x;aim.z=safe.z
  }
  trip=null;pad.classList.remove('travelling');markAt(null)
 }
 function changeCamera(){
  // Orbiting alone does not move the sun. Keep the existing shadow map
  // through a gesture, then refresh it once the fine foliage settles.
  settling=true;
  clearTimeout(settleTimer);
  settleTimer=setTimeout(()=>{settling=false;schedule()},185);
  schedule()
 }
 function walkTo(p){
  if(!p||!world)return;
  clearBird();
  const fromAbove=!eyeMode||pad.hidden;
  stopWalking();velocity=[0,0];
  const path=fromAbove?null:world.walkPath(aim,p);
  if(!fromAbove&&!path?.length){onMessage?.('这里没有连通的步道，请点近处的地面。');return false}
  mode='explore';activePoint=null;pad.hidden=false;
  if(fromAbove){
   // Place the visitor on the chosen ground, never fly through a roof.
   if(!eyeMode)az+=Math.PI;
   eyeMode=true;fov=72;zoomScale=1;el=-.22;
   aim.copy(p).y+=eyeHeight;
   renderer.shadowMap.needsUpdate=true;
  }else if(path.length>1){
   const distances=[0];
   for(let i=1;i<path.length;i++){
    const a=path[i-1],b=path[i];
    distances.push(distances[i-1]+Math.hypot(b.x-a.x,b.z-a.z))
   }
   if(distances.at(-1)<.3)return true;
   const offset=aim.y-path[0].y;
   trip={path,distances,i:1,offset,travelled:0,speed:0,last:performance.now(),turn:true};
   pad.classList.add('travelling');markAt(path.at(-1));
  }
  onExplore?.(fromAbove);schedule();return true
 }
 // Rejoin from wherever the visitor stopped. Return on the walking
 // surface, then turn through the shortest arc about the current eye.
 function rejoin(trail,u){
  if(bird)returnFromBird(true);
  const [p,d,lens]=trail.onGround?trail.onGround(u,world.floorAt):trail.sample(u);
  const heading=Math.atan2(d.x,d.z),pitch=Math.asin(clamp(d.y,-1,1));
  stopWalking();velocity=[0,0];
  if(Math.hypot(p.x-aim.x,p.z-aim.z)>.3&&!walkTo(p))return false;
  let start=null,elapsed=0;
  return dt=>{
   if(trip)return true;
   if(!start){
    const turn=Math.atan2(Math.sin(heading-az),Math.cos(heading-az));
    start={az,el,y:aim.y,turn,lens:fov/zoomScale,ms:Math.max(280,Math.abs(turn)*490,Math.abs(pitch-el)*460)}
   }
   elapsed+=dt;
   const f=reduce?1:T.MathUtils.smoothstep(elapsed,0,start.ms);
   az=start.az+start.turn*f;el=T.MathUtils.lerp(start.el,pitch,f);
   aim.y=T.MathUtils.lerp(start.y,p.y,f);
   fov=T.MathUtils.lerp(start.lens,lens,f);zoomScale=1;changeCamera();
   return f<1
  }
 }
 function approach(t){
  if(!canWalk()){stopWalking();return}
  const q=trip,dt=clamp((t-q.last)/1000,0,.12);q.last=t;
  const {distances:s,path:a}=q,total=s.at(-1);
  q.speed=Math.min(48,q.speed+dt*164,Math.max(6,Math.sqrt((total-q.travelled)*280)));
  const d=q.travelled=Math.min(total,q.travelled+q.speed*dt);
  while(q.i<s.length-1&&s[q.i]<d)q.i++;
  const i=q.i,f=clamp((d-s[i-1])/Math.max(1e-6,s[i]-s[i-1]),0,1);
  // Average tread elevations over a stride. Preserve exact XZ positions
  // along the validated route so a turn cannot cut across a railing.
  const at=distance=>{
   let j=i;
   while(j>1&&s[j-1]>distance)j--;
   while(j<s.length-1&&s[j]<distance)j++;
   return a[j-1].clone().lerp(a[j],clamp((distance-s[j-1])/Math.max(1e-6,s[j]-s[j-1]),0,1))
  };
  aim.lerpVectors(a[i-1],a[i],f);
  const span=Math.min(5,d,total-d);
  const height=T.MathUtils.lerp(q.offset,eyeHeight,T.MathUtils.smoothstep(d,0,Math.min(30,total)));
  aim.y=height+(2*aim.y+at(d-span).y+at(d+span).y)/4;
  if(!reduce)aim.y+=.18*Math.sin(d*.33)*Math.min(1,span/5);
  if(q.turn&&!reduce){
   const look=at(d+26).sub(aim);
   const angle=Math.atan2(look.x,look.z)-az;
   az+=clamp(Math.atan2(Math.sin(angle),Math.cos(angle))*(1-Math.exp(-dt*4)), -dt*1.75,dt*1.75)
  }
  changeCamera();
  if(d>=total)finishTrip()
 }
 function stopWalking(){
  finishTrip();markAt(null);
  held.clear();feet=null;
  for(const b of pad.querySelectorAll('.down'))b.classList.remove('down');
 }
 function resetWalk(){
  stopWalking();pad.hidden=!eyeMode||['porch','living','trumpet','roomLeft','roomRight'].includes(mode);
 }
 function canWalk(){
  return !pad.hidden&&viewer.offsetWidth>0&&!document.hidden&&!document.querySelector('dialog[open]');
 }
 function advance(length){
  if(!held.size||!world)return;
  if(!canWalk()){stopWalking();return}
  let side=0,forward=0;
  for(const key of new Set(held.values())){
   side+=directions[key][0];forward+=directions[key][1];
  }
  if(!side&&!forward)return;
  changeCamera();
  if(feet==null)feet=world.floorAt(aim.x,aim.z,undefined,0,aim.y-eyeHeight);
  if(feet==null)return;
  const steps=Math.ceil(length/1.7),d=length/(steps*Math.hypot(side,forward));
  const dx=d*(Math.sin(az)*forward-Math.cos(az)*side);
  const dz=d*(Math.cos(az)*forward+Math.sin(az)*side);
  function attempt(x,z){
   if(!x&&!z)return false;
   const y=world.floorAt(aim.x+x,aim.z+z,feet);
   if(y==null||!Number.isFinite(y))return false;
   activePoint=null;aim.set(aim.x+x,aim.y,aim.z+z);feet=y;return true;
  }
  for(let i=0;i<steps;i++){
   if(!attempt(dx,dz)&&!attempt(dx,0)&&!attempt(0,dz))break;
  }
 }
 function walkTick(){
  const now=performance.now(),seconds=clamp((now-walkTime)/1000,0,.32);
  if(seconds>0){advance(seconds*39);walkTime=now}
 }
 function press(source,key){
  if(held.has(source)||!canWalk())return;
  flight=null;
  finishTrip();markAt(null);
  const first=!held.size;
  held.set(source,key);
  pad.querySelector('[data-key="'+key+'"]').classList.add('down');
  if(first){
   advance(4);walkTime=performance.now()+100;
  }
  schedule()
 }
 function releaseWalk(source){
  const key=held.get(source);
  if(!key)return;
  walkTick();held.delete(source);
  if(![...held.values()].includes(key))pad.querySelector('[data-key="'+key+'"]').classList.remove('down');
  schedule()
 }
 pad.innerHTML='<span title="点击地面行走，按住拖动可环视">点地行走</span><button type="button" class="stop-walk" aria-label="停止行走" title="停止行走 · Esc">停止</button>';
 listen(pad.querySelector('.stop-walk'),'click',()=>{stopWalking();viewer.focus({preventScroll:true})});
 for(const [key,[,,name,angle]] of Object.entries(directions)){
  const button=document.createElement('button');button.type='button';button.dataset.key=key;
  button.title=name+' · '+key;button.setAttribute('aria-label',name);button.setAttribute('aria-keyshortcuts',key);
  button.innerHTML='<svg width="15" height="15" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path transform="rotate('+angle+' 8 8)" d="M8 14V2m-5 5 5-5 5 5"/></svg><kbd>'+key+'</kbd>';
  pad.append(button);
  listen(button,'pointerdown',e=>{
   if(e.button!==0)return;
   button.setPointerCapture(e.pointerId);press(e.pointerId,key);
  });
  for(const ev of ['pointerup','pointercancel','lostpointercapture'])listen(button,ev,e=>releaseWalk(e.pointerId));
  listen(button,'click',e=>{if(e.detail===0){press(key,key);releaseWalk(key)}});
 }
 listen(document,'keydown',e=>{
  if(!e.ctrlKey&&!e.altKey&&!e.metaKey&&!e.repeat&&viewer.offsetWidth&&!document.querySelector('dialog[open]')&&
   !e.target.closest?.('input,textarea,select,[contenteditable]')){
   if(e.code==='KeyB'&&mode!=='atlas'){e.preventDefault();toggleBird();return}
   if(e.key==='Escape'&&bird){e.preventDefault();returnFromBird();return}
  }
  if(e.key==='Escape'&&trip){stopWalking();return}
  if(e.ctrlKey||e.altKey||e.metaKey||e.isComposing||e.target.closest?.('input:not(.trail input),textarea,select,[contenteditable]'))return;
  const key=e.code.replace(/^Key/,'');
  if(!Object.hasOwn(directions,key)||!canWalk())return;
  e.preventDefault();if(!e.repeat)press(key,key);
 });
 listen(document,'keyup',e=>releaseWalk(e.code.replace(/^Key/,'')));
 listen(window,'blur',cancelInput);
 listen(document,'visibilitychange',cancelInput);
 listen(document,'focusin',e=>{if(e.target.closest?.('dialog,input,textarea,select,[contenteditable]'))stopWalking()});
 const ray=new T.Raycaster(),pointers=new Map();
 const vecDir=()=>V(0,0,0).setFromSphericalCoords(1,Math.PI/2-el,az);
 function enqueue(){clearTimeout(delay);if(!closed&&!frame)frame=requestAnimationFrame(render)}
 function schedule(){sample=0;enqueue()}
 function lightMode(b){
  beyond.light(b);
  evening=b;sky.material.uniforms.dusk.value=b?1:0;
  light.position.set(...(b?[-550,551,77]:[1235,1080,939]));
  sky.material.uniforms.sun.value.copy(light.position).sub(light.target.position).normalize();
  light.color.setHex(b?0xffb979:0xfff1d7);light.intensity=b?4.25:4.42;
  skyFill.color.setHex(b?0xd6dfff:0xe2edff);skyFill.groundColor.setHex(0xcbc3a5);skyFill.intensity=b?1.28:1.67;
  edgeLight.position.set(-481,380,-372);edgeLight.intensity=b?.29:.46;renderer.shadowMap.needsUpdate=true;schedule()
 }
 lightMode(false);
 function resize(){
  const w=container.clientWidth,h=container.clientHeight;
  const ratio=ultra?Math.min(Math.max(1,devicePixelRatio||1),2,4096/Math.max(1,w,h),
    Math.sqrt((software?1800000:4200000)/Math.max(1,w*h))):Math.min(window.devicePixelRatio||1,pixelRatioLimit);
  if(width===w&&height===h&&renderer.getPixelRatio()===ratio)return;
  width=w;height=h;
  pad.classList.toggle('compact',width<1050);
  if(width&&height){
   renderer.setDrawingBufferSize(width,height,ratio);
   viewer.style.width='100%';viewer.style.height='100%';
   camera.aspect=width/height;refitBird();schedule()
  }
  else stopWalking()
 }
 const observer=new ResizeObserver(resize);observer.observe(container);listen(window,'resize',resize);resize();
 function preset(key){
  clearBird();
  if(key==='atlas'){
   mode='atlas';activePoint=null;velocity=[0,0];eyeMode=false;resetWalk();aim=V(458,52,246);az=0;el=1.5707;radius=3950;fov=14;zoomScale=1;schedule();return
  }
  if(!gardenViews[key])key='all';
  mode=key;activePoint=null;renderer.shadowMap.needsUpdate=true;const [,pos,to,lens]=gardenViews[key];
  velocity=[0,0];eyeMode=!!pos;zoomScale=1;fov=lens;
  resetWalk();
  if(eyeMode){
   aim=V(...pos);const d=V(...to).sub(aim).normalize();az=Math.atan2(d.x,d.z);el=Math.asin(d.y);
   const ground=pad.hidden?null:world?.floorAt(aim.x,aim.z);
   if(Number.isFinite(ground))aim.y=ground+eyeHeight;
  }else{aim=V(417,62,233);az=-.41;el=.83;radius=1500}
  schedule()
 }
 function lookAtRecord(r){
  clearBird();
  activePoint=r.id;mode='point';renderer.shadowMap.needsUpdate=true;eyeMode=false;velocity=[0,0];zoomScale=1;
  aim=V(...r.point);fov=49;radius=282;el=.99;az=-.32;
  if(r.station==='A1'){az=-1.35;el=.62}
  // Face the threshold from the steps. Keep the doormat and side pots
  // visible together without altering the first-person exit direction.
  if(r.id==='L07'){aim.set(262,104,130);az=-1.57;el=.30;radius=91;fov=58}
  if(r.station==='A4'){az=3.12;el=.81}
  if(r.id==='S18'||r.id==='S19'){el=.36;radius=144;aim.y=122}
  if(r.station==='A2'||r.station==='A3'){az=-2.71;el=1.05;radius=215}
  if(r.id==='S16'){az=.79;el=.064;radius=76;aim.set(248,114,299);fov=65}
  // V09 00:52 looks along the narrow verge from the mouth of the drive.
  if(r.id==='L24'){eyeMode=true;aim.set(-9,149,288);az=1.19;el=-.245;fov=69}
  // F03 faces the point. F49 looks along the raised kerb from the drive.
  if(r.id==='L25'){aim.set(170,128,414);az=-.25;el=.13;radius=221;fov=61}
  if(r.id==='L26'){aim.set(157,125,422);az=-1.93;el=.206;radius=123;fov=67}
  if(r.station==='B2'){az=0;el=1.07}
  if(r.station==='B4'){az=.06;el=.86}
  if(r.station.startsWith('D')){az=1.83;el=.98}
  if(r.station==='D3'||r.station==='D4'){az=-1.3;el=.91;radius=225}
  if(r.station==='D4'){
   // From the short boundary, A is next to the lattice and D is
   // nearest the road. Keep the deck edge as a height reference.
   const frame=(eye,target,lens)=>{
    aim.set(...target);
    const d=V(...eye).sub(aim);
    radius=d.length();az=Math.atan2(d.x,d.z);el=Math.asin(d.y/radius);fov=lens;
   };
   if(r.id==='S52')frame([806,21,23],[657,13,48],66);
   else if(r.id==='L41')frame([722,(world.floorAt(722,57)??-63)+eyeHeight,57],[625,-25,63],76);
   else if(r.id==='S46')frame([792,4,32],[717,-34,41],60);
   else if(r.id==='S44')frame([805,6,134],[811,-29,52],54);
   else if(r.id==='S45')frame([789,2,129],[799,-29,52],55);
   else if(r.id==='S43')frame([868,-9,102],[861,-31,50],64);
   else if(r.id==='S47'){az=-2.57;el=.63;radius=236}
  }
  if(r.id==='S33'){aim.y=73;az=.22;el=.18;radius=99;fov=52}
  if(r.station==='B3'){az=.1;el=1.16}
  if(r.id==='S30'||r.id==='S29'){az=2.77;el=.11;radius=84;aim.y=64}
  if(r.id==='S48'){az=-.76;el=.15;radius=175;aim.y=92}
  if(r.id==='S27'){az=-1.;el=.63;radius=111;fov=57;aim.y=51;aim.z=432}
  const fixed=({L02:'garage',S02:'frontBed',L04:'court',L08:'stone',L11:'courtWide',L20:'arcBed',L21:'arcBed',S11:'living',S50:'living',S51:'living',L13:'redSlope',S14:'redSlope',S15:'redSlope',L14:'uphill',S25:'roomLeft',L27:'roomLeft',S49:'roomRight',L31:'lower',L32:'backSlope',L34:'uphill',L35:'gate',L36:'gate',L37:'gate',L42:'returnGate',S41:'curve',L44:'bend'})[r.id];
  if(fixed&&gardenViews[fixed]){preset(fixed);activePoint=r.id}
  // L38 looks in from the path, while the deck preset still looks out
  // from the boards. Stand on the terrain and keep the opening in sight.
  if(r.id==='L38'){
   eyeMode=true;aim=V(752,(world.floorAt(752,339)??-3)+eyeHeight,339);
   az=Math.atan2(-17,-61);el=-.56;fov=83;
  }
  if(r.id==='L40'){eyeMode=true;aim=V(828,-23,184);az=-1.47;el=.10;fov=65}
  resetWalk();
  schedule()
 }
 function clearBird(){
  wheelLog=0;
  flight=null;
  if(!bird)return;
  const restore=bird.hideGum;
  bird=null;here.hidden=true;
  if(restore){world?.setGumVisible(gumVisible);renderer.shadowMap.needsUpdate=true}
  onBird?.(false,false)
 }
 function startFlight(){
  if(reduce||!last)return;
  flight={start:performance.now(),position:camera.position.clone(),rotation:camera.quaternion.clone(),fov:camera.fov}
 }
 function returnFromBird(animate=true){
  if(!bird)return;
  const original=bird.source;
  clearBird();stopWalking();
  ({mode,eyeMode,activePoint,aim,az,el,radius,fov,zoomScale}=original);
  velocity=[0,0];resetWalk();
  if(animate)startFlight();
  renderer.shadowMap.needsUpdate=true;changeCamera()
 }
 function refitBird(){
  if(!bird)return;
  const old=bird.limit;
  bird.limit=birdFit(world,az,camera.aspect);
  if(radius>=old)radius=bird.limit;
  else radius=Math.min(radius,bird.limit);
  onBird?.(true,radius>=bird.limit)
 }
 function toggleBird(automatic=false,animate=true){
  if(bird){returnFromBird();return}
  if(!world||mode==='atlas')return;
  stopWalking();velocity=[0,0];
  const source={mode,eyeMode,activePoint,aim:aim.clone(),az,el,radius,fov,zoomScale,fixed:pad.hidden};
  const record=activePoint&&walkRecords.find(r=>r.id===activePoint);
  const pose=overheadPose(source,world,record,camera.aspect,automatic);
  bird={source,pin:pose.pin,limit:pose.limit,center:world.extent.getCenter(V()),hideGum:pose.clearCanopy&&gumVisible};
  if(bird.hideGum)world.setGumVisible(false);
  bird.center.y=60;
  ({aim,az,el,radius,fov}=pose);
  zoomScale=1;eyeMode=false;mode='bird';resetWalk();
  onBird?.(true,radius>=bird.limit);
  if(animate)startFlight();
  renderer.shadowMap.needsUpdate=true;changeCamera()
 }
 function zoom(k,fromWheel=false){
  if(!fromWheel)wheelLog=0;
  if(!Number.isFinite(k)||k<=0||k===1)return;
  if(!trip)markAt(null);
  if(bird){
   const next=radius/k;
   if(birdOnZoom&&next<overheadNear&&bird.source.mode!=='all'){returnFromBird();return}
   radius=clamp(next,overheadNear,bird.limit);
   onBird?.(true,radius>=bird.limit)
  }else{
   const next=zoomScale*k;
   // Once the lens is wide, gain distance by physically lifting the camera.
   if(birdOnZoom&&k<1&&((eyeMode&&next<fov/96)||(mode==='point'&&next<.55))){
    wheelLog=0;toggleBird(true);return
   }
   zoomScale=clamp(next,eyeMode?fov/96:.55,eyeMode?Math.min(3,fov/24):6)
  }
  changeCamera()
 }
 // Sum high-resolution wheel deltas in log space. Integrate the remainder
 // by elapsed time so a slow frame cannot build a queue of stale steps.
 function wheel(e){
  if(e.ctrlKey||e.metaKey||e.altKey||!e.deltaY||!world||!width)return;
  const pixels=e.deltaY*(e.deltaMode===1?16:e.deltaMode===2?height:1);
  e.preventDefault();
  const amount=-clamp(pixels,-180,180)*.00146;
  velocity=[0,0];
  if(reduce){zoom(Math.exp(amount));return}
  if(!wheelLog||wheelLog*amount<0){wheelLog=0;wheelTime=performance.now()-16}
  wheelLog=clamp(wheelLog+amount,-1.35,1.35);
  changeCamera()
 }
 function wheelStep(t){
  const dt=clamp(t-wheelTime,8,200);wheelTime=t;
  const delta=Math.abs(wheelLog)<.0018?wheelLog:wheelLog*(1-Math.exp(-dt/48));
  wheelLog-=delta;zoom(Math.exp(delta),true)
 }
 function travel(trail,u,keepBird=false){
  const overhead=keepBird&&!!bird;
  clearBird();
  const [position,d,lens]=trail.onGround?trail.onGround(u,world.floorAt):trail.sample(u);
  const entering=mode!=='trail'||!!trip||held.size||feet!==null;
  activePoint=null;mode='trail';eyeMode=true;aim.copy(position);velocity=[0,0];fov=lens;zoomScale=1;
  if(entering)resetWalk();
  az=Math.atan2(d.x,d.z);el=Math.asin(clamp(d.y,-1,1));
  if(overhead)toggleBird(false,false);
  changeCamera()
 }
 function rotate(dx,dy){
  if(trip)trip.turn=false;else markAt(null);
  az+=dx*(eyeMode?.0045:-.005);
  el=clamp(el+dy*.0043,eyeMode?-1.51:bird?.35:mode==='point'?-.32:.09,bird?topAngle:1.54);
  refitBird();changeCamera()
 }
 function shift(dx,dy){
  finishTrip();markAt(null);
  feet=null;
  const u=(eyeMode?169:radius)/zoomScale*1.15/Math.max(width,1);
  if(bird){
   const unit=2*radius*Math.tan(fov*Math.PI/360)/Math.max(height,1);
   const offset=V(-dx*Math.cos(az)-dy*Math.sin(az)/Math.sin(el),0,dx*Math.sin(az)-dy*Math.cos(az)/Math.sin(el));
   aim.addScaledVector(offset,unit);bird.center.addScaledVector(offset,unit);
   changeCamera();return
  }
  aim.addScaledVector(V(1,0,0).applyQuaternion(camera.quaternion),-dx*u);
  aim.addScaledVector(V(0,1,0).applyQuaternion(camera.quaternion),dy*u);changeCamera()
 }
 function tag(id,pos,text,kind){
  const b=document.createElement('button');b.type='button';b.className='tag-'+kind;b.textContent=text;
  b.onclick=()=>onSelect(id);layer.append(b);labels.push({b,id,pos,kind,text})
 }
 function layout(){
  let taken=[];const priority=activePoint||selected;
  if(bird?.pin){
   const p=bird.pin.clone().project(camera),x=(1+p.x)*width*.5,y=(1-p.y)*height*.5;
   here.hidden=!!flight||p.z< -1||p.z>1||x<15||x>width-15||y<15||y>height-15;
   here.style.transform='translate('+x+'px,'+y+'px) translate(-50%,-50%) rotate('+(az-bird.source.az-Math.PI)+'rad)';
   if(!here.hidden)taken.push([x,y,42]);
  }else here.hidden=true;
  labels.sort((a,b)=>Number(b.id===priority)-Number(a.id===priority));
  const local=bird&&bird.source.mode!=='all'&&radius<.8*bird.limit;
  const group=local&&endMarks[activePoint];
  for(const {b,pos,id,kind,text} of labels){
   if(id==='S23'&&!visibleGum()){b.hidden=true;continue}
   const active=priority===id,point=kind==='walk';
   const mark=group&&endMarks[id];
   if(flight||!show||(point?id!==activePoint&&!mark:eyeMode||mode==='point'||local&&!(kind==='plant'&&active)||(kind==='plant'&&width<570))){b.hidden=true;continue}
   const p=pos.clone().project(camera);
   const x=(1+p.x)*width*.5,y=(1-p.y)*height*.5;
   if(p.z>1||p.z< -1||x<12||x>width-12||y<60||y>height-50){b.hidden=true;continue}
   const mini=width<690||kind==='plant';
   const label=mark?(mini?mark[0]:mark):point?text:mini?code(id):code(id)+' '+(walkStations[id]||display(id));
   if(point&&endMarks[id]){
    b.classList.toggle('edge-mark',!!mark);
    b.classList.toggle('edge-lower',!!mark&&id==='S45');
    b.setAttribute('aria-label',mark?mark+' · '+id:text);
   }
   if(b.textContent!==label)b.textContent=label;
   const w=mark?mini?34:33+13*(mark.length-1):mini?52:127;
   const labelY=mark?y+(id==='S45'?32:-32):y;
   if(!active&&taken.some(([a,d,v])=>Math.abs(x-a)<(v+w)/2&&Math.abs(labelY-d)<36)){b.hidden=true;continue}
   taken.push([x,labelY,w]);b.hidden=false;b.setAttribute('aria-pressed',String(active));b.style.left=x+'px';b.style.top=y+'px';
  }
 }
 function render(t){
  frame=0;if(closed||!world||!width||!height||document.hidden||!container.offsetWidth)return;
  // Permit overlap of CPU and GPU work on hardware, but never queue a
  // long trail of obsolete poses. Combine input until there is room.
  while(fences.length&&gl.clientWaitSync(fences[0],0,0)!==gl.TIMEOUT_EXPIRED)gl.deleteSync(fences.shift());
  if(fences.length>=(software||ultra?1:2)){
   if(software)delay=setTimeout(enqueue,16);else enqueue();
   return
  }
  const dt=clamp((t-last)/16.667,.4,software?30:5);last=t;
  if(wheelLog)wheelStep(t);
  const coast=Math.hypot(...velocity)>.18&&!pointers.size;
  if(coast){
   const damp=Math.pow(software?.58:.81,dt),travel=(1-damp)/(software?.42:.19);
   rotate(velocity[0]*travel,velocity[1]*travel);velocity=velocity.map(n=>n*damp)
  }
  if(held.size)walkTick();
  else if(trip)approach(t);
  if(feet!=null&&!trip){
   const rise=feet+eyeHeight-aim.y;
   if(reduce||Math.abs(rise)<.015)aim.y+=rise;
   else{aim.y+=rise*(1-Math.exp(-Math.min(2.5,dt)*.27));schedule()}
  }
  camera.fov=eyeMode?clamp(fov/zoomScale,24,100):fov;
  camera.near=flight||eyeMode?.75:mode==='point'||bird?1.45:9;
  const d=vecDir();
  const dist=(mode==='all'?Math.max(1650+420*Math.abs(Math.sin(az))**4,2360/camera.aspect):mode==='atlas'?Math.max(4340,5530/camera.aspect):radius)/zoomScale;
  if(eyeMode){camera.position.copy(aim);camera.lookAt(aim.clone().add(d))}
  else{
   const center=bird?aim.clone().lerp(bird.center,T.MathUtils.smoothstep(radius,Math.min(650,bird.limit*.56),bird.limit)):aim;
   camera.position.copy(center).addScaledVector(d,dist);camera.lookAt(center)
  }
  if(flight){
   const u=T.MathUtils.smoothstep(t-flight.start,0,465);
   camera.position.lerp(flight.position,1-u);
   camera.quaternion.slerp(flight.rotation,1-u);
   camera.fov=T.MathUtils.lerp(flight.fov,camera.fov,u);
   if(u===1)flight=null;
  }
  camera.updateProjectionMatrix();
  const groundView=eyeMode||mode==='point';
  sky.position.copy(camera.position);sky.material.uniforms.nearView.value=groundView?1:0;
  beyond.trees.visible=groundView;
  for(const o of world.root.children)if(o.userData.scenery)o.visible=groundView;
  const moving=!!(settling||flight||pointers.size||coast||held.size||trip||wheelLog);
  under.visible=!eyeMode;camera.updateMatrixWorld();
  if(!moving||!lastMoving||t-lastDetail>78){world.detail?.(camera,moving,moving);lastDetail=t}
  if(lastMoving&&!moving)renderer.shadowMap.needsUpdate=true;
  lastMoving=moving;
  if(mark.visible){
   const r=mark.position.distanceTo(camera.position)*Math.tan(camera.fov*Math.PI/360)*(trip?37:29)/height;
   mark.quaternion.copy(camera.quaternion);mark.scale.set(r,r*.65,r)
  }
  const wind=!reduce&&!software&&!ultra;
  const refining=ultra&&!moving&&t>=pulse&&!frame;
  if(!refining)sample=0;
  const fine=ultra&&requested!=='B';
  light.shadow.normalBias=fine?.32:.58;
  light.shadow.bias=fine?-.000075:-.00016;
  fx?.sampling?.(fine,refining?sample:0,limit);
  beyond.coverage?.(fine&&refining,sample,limit);
  // A tap's last, faint oscillation must not leak into the exposure.
  if(!refining||!sample)fx?.tick(reduce?0:t*.001,wind);
  if(wind&&!moving&&t-lastShadow>750){renderer.shadowMap.needsUpdate=true;lastShadow=t}
  if(quality&&globalThis.gardenPost){
   const scale=moving?(software?.62:.80)/renderer.getPixelRatio():software?1:Math.max(1,1.28/renderer.getPixelRatio());
   try{
    const preview=moving||(ultra&&!refining);
    const pass=preview?(motionPost??=gardenPost(T,renderer,true)):(post??=gardenPost(T,renderer,false,ultra,fine));
    pass.render(scene,camera,eyeMode?176:dist,fine?0:eyeMode?.112:mode==='point'?.165:0,scale,sample);
    if(refining)sample++;
    if(ultra)progress()
   }
   catch(e){
    if(ultra){console.warn(e);switchPhoto(false);onMessage?.('摄影画质不可用，已恢复实时画质');return}
    console.warn(e);quality=false;renderer.setRenderTarget(null);renderer.render(scene,camera)}
  }else renderer.render(scene,camera);
  layout();
  if(gl.fenceSync){
   const sync=gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE,0);
   if(sync)fences.push(sync);
  }
  if(held.size||trip||flight||wheelLog||coast)schedule();
  else if(wind||t<pulse)delay=setTimeout(schedule,software?144:42);
  else if(refining&&sample<limit&&quality)enqueue()
 }
 listen(document,'visibilitychange',schedule);
 function groundUnder(e){
  const bb=viewer.getBoundingClientRect();
  ray.setFromCamera({x:(e.clientX-bb.x)/width*2-1,y:1-(e.clientY-bb.y)/height*2},camera);
  return world.groundHit?.(ray.ray)
 }
 function hitAt(e){
  const p=groundUnder(e);
  for(let hit of ray.intersectObjects(world.pickable,false)){
   if(transparent&&hit.object.material.userData.ghostable)continue;
   const ref=hit.object.userData.ref||hit.object.userData.refs?.[hit.instanceId];
   const botanical=ref&&(/^S\d/.test(ref)||world.plants.some(o=>o.id===ref));
   // Bricks, gratings and the noses of steps are above the support mesh.
   // Keep foreground specimens and walls clickable, including in overview.
   if(p&&!botanical){
    const riser=ref==='C04'&&Math.hypot(hit.point.x-p.x,hit.point.z-p.z)<1.9&&
      hit.point.y<p.y&&p.y-hit.point.y<11;
    const nearFloor=riser||hit.point.distanceTo(p)<3||hit.distance>=p.distanceTo(camera.position);
    const h=nearFloor?null:world.floorAt(hit.point.x,hit.point.z);
    if(nearFloor||h!=null&&Math.abs(h-hit.point.y)<2.25){
     walkTo(nearFloor?p:V(hit.point.x,h,hit.point.z));return
    }
   }
   finishTrip();markAt(null);
   if(!reduce&&fx){
    const dir=ray.ray.direction.clone();
    dir.addScaledVector(V(1,0,0).applyQuaternion(camera.quaternion),gesture.x*.28);
    dir.addScaledVector(V(0,1,0).applyQuaternion(camera.quaternion),-gesture.y*.28);
    const now=performance.now();
    fx.tick(now*.001,!software&&!ultra);
    fx.poke(hit.point,dir,clamp(.32+pressure*.56+gesture.length()*.07,0,1));pulse=now+1550;schedule()
   }
   if(ref)onSelect(ref,true);return
  }
  if(p)walkTo(p);else finishTrip()
 }
 const pt=e=>new T.Vector2(e.clientX,e.clientY),gesture=new T.Vector2();
 let tap,stamp=0,pressure=0,hoverTimer,hover;
 function clearHover(){
  clearTimeout(hoverTimer);hoverTimer=null;
  if(!trip)markAt(null);
 }
 listen(viewer,'pointerleave',clearHover);
 function cancelInput(){
  stopWalking();clearHover();tap=null;wheelLog=0;velocity=[0,0];
  const ids=[...pointers.keys()];pointers.clear();
  for(const id of ids)if(viewer.hasPointerCapture(id))viewer.releasePointerCapture(id);
  viewer.style.cursor='grab';schedule()
 }
 listen(viewer,'pointerdown',e=>{
  if(e.button===1)e.preventDefault();
  if(e.button>2)return;
  wheelLog=0;clearHover();
  viewer.setPointerCapture(e.pointerId);pointers.set(e.pointerId,pt(e));tap=pointers.size===1&&e.button===0?pt(e):null;
  pressure=e.pressure;gesture.set(0,0);velocity=[0,0];viewer.style.cursor='grabbing';stamp=e.timeStamp;
 });
 listen(viewer,'pointermove',e=>{
  if(!pointers.has(e.pointerId)){
   if(e.pointerType==='mouse'&&world&&!trip&&!held.size&&!pointers.size){
    hover=e;
    if(!hoverTimer)hoverTimer=setTimeout(()=>{
     hoverTimer=null;
     if(world&&!trip&&!held.size&&!pointers.size&&!settling&&viewer.offsetWidth)markAt(groundUnder(hover))
    },68);
   }
   return
  }
  if(e.pointerType==='mouse'&&!e.buttons){cancelInput();return}
  const prev=pointers.get(e.pointerId),next=pt(e),delta=next.clone().sub(prev);
  pointers.set(e.pointerId,next);
  if(tap){
   if(tap.distanceTo(next)<=4)return;
   delta.subVectors(next,tap);tap=null
  }
  if(pointers.size===1){
   if(e.shiftKey||(e.buttons&6)){velocity=[0,0];shift(delta.x,delta.y)}
   else{
    rotate(delta.x,delta.y);const elapsed=Math.max(5,e.timeStamp-stamp);
    const weight=1-Math.exp(-elapsed/28);
    velocity=reduce?[0,0]:[delta.x,delta.y].map((v,i)=>clamp(v*16/elapsed*weight+velocity[i]*(1-weight),-9,9))
   }
  }else if(pointers.size===2){
   const other=[...pointers.values()].find(p=>p!==next);
   const wasEye=eyeMode,wasBird=!!bird;
   zoom(other.distanceTo(next)/Math.max(1,other.distanceTo(prev)));
   if(!wasEye&&!eyeMode&&wasBird===!!bird)shift(delta.x*.5,delta.y*.5)
  }
  stamp=e.timeStamp;
 });
 const release=e=>{
  if(!pointers.delete(e.pointerId))return;
  if(e.type==='pointerup'&&tap&&tap.distanceTo(pt(e))<5){velocity=[0,0];gesture.subVectors(pt(e),tap);hitAt(e)}
  if(e.timeStamp-stamp>95||e.type!=='pointerup')velocity=[0,0];tap=null;viewer.style.cursor='grab';schedule()
 };
 for(let ev of ['pointerup','pointercancel','lostpointercapture'])listen(viewer,ev,release);
 listen(container,'wheel',wheel,{passive:false});
 listen(viewer,'auxclick',e=>{if(e.button===1)e.preventDefault()});
 listen(viewer,'contextmenu',e=>e.preventDefault());
 listen(viewer,'keydown',e=>{
  if(e.ctrlKey||e.metaKey||e.altKey||e.isComposing)return;
  const mv={ArrowLeft:[-22,0],ArrowRight:[22,0],ArrowUp:[0,17],ArrowDown:[0,-17]}[e.key];
  if(mv)(e.shiftKey?shift:rotate)(...mv);
  else if(e.key==='+'||e.key==='=')zoom(1.2);
  else if(e.key==='-')zoom(1/1.2);
  else if(e.key==='Home')document.querySelector('[data-do="reset"]').click();else return;e.preventDefault()
 });
 listen(viewer,'webglcontextlost',e=>{e.preventDefault();onFail?.(new Error('WebGL context lost'))});
 function update(model,id){
  const key=JSON.stringify([model.zones,model.structures,model.plants]);selected=id;
  if(key!==worldKey){
   if(world){scene.remove(world.root);fx?.dispose();world.dispose()}
   stopWalking();world=buildGardenWorld(T,model,'all',!['A','B','C'].includes(requested));worldKey=key;scene.add(world.root);
   world.setGumVisible(visibleGum());
   fx=globalThis.dressGarden?.(T,world,scene,renderer,schedule);world.ghost(transparent);renderer.shadowMap.needsUpdate=true;
   labels=[];layer.replaceChildren();
   for(let z of world.zones)tag(z.id,V(z.label[0],z.y+28,z.label[1]),z.name,'zone');
   for(let [station,x,y,z] of [['D2',694,56,171],['D3',829,49,297],['D1',690,34,335],['D4',773,10,36]])tag(station,V(x,y,z),walkStations[station],'zone');
   for(let p of world.plants)tag(p.id,V(p.x,p.y+(p.referenceOnly?23:p.h+9),p.z),p.id,'plant');
   for(let r of walkRecords)tag(r.id,V(...r.point),r.id+' '+r.name,'walk')
  }
  world.select(id);resize();schedule()
 }
 function ghost(v){if(v!==transparent){transparent=v;world.ghost(v);renderer.shadowMap.needsUpdate=true;schedule()}}
 function visibleGum(){return gumVisible&&!bird?.hideGum}
 function setGumVisible(visible){
  if(visible===visibleGum())return;
  if(bird)bird.hideGum=false;
  gumVisible=visible;world?.setGumVisible(visible);
  renderer.shadowMap.needsUpdate=true;schedule()
 }
 function dispose(){
  for(const sync of fences)gl.deleteSync(sync);
  stopWalking();pad.remove();here.remove();
  clearTimeout(hoverTimer);clearTimeout(settleTimer);motionPost?.dispose();
  for(const o of mark.children){o.geometry.dispose();o.material.dispose()}
  closed=true;clearTimeout(delay);cancelAnimationFrame(frame);observer.disconnect();controller.abort();fx?.dispose();post?.dispose();world?.dispose();
  beyond.dispose();
  for(let a of [sky,under]){a.material.dispose();a.geometry.dispose()}light.shadow.dispose();renderer.dispose();renderer.forceContextLoss();viewer.remove();layer.remove();photo.remove()
 }
 function focusPlant(id){
  const p=world.plants.find(o=>o.id===id);
  if(!p||p.referenceOnly)return;
  clearBird();
  activePoint=null;eyeMode=false;mode='point';velocity=[0,0];zoomScale=1;
  aim=V(p.x,p.y+p.h*.52,p.z);radius=Math.max(p.h*1.6,p.r*3,55);el=.55;az=-.3;fov=49;
  if(id==='T01'&&p.zone==='C01'){radius=Math.max(p.h*2.15,p.r*3.6,70);el=.27;az=.31}
  resetWalk();renderer.shadowMap.needsUpdate=true;schedule()
 }
 return {update,zoom,reset:()=>preset('all'),ghost,dispose,preset,lookAtRecord,lightMode,travel,rejoin,focusPlant,stopWalking,
  toggleBird,get birdActive(){return !!bird},get birdLimit(){return !!bird&&radius>=bird.limit},
  setGumVisible,get gumVisible(){return visibleGum()},
  tags:b=>{show=b;schedule()},quality:b=>{quality=b;schedule()}};
};
})();
