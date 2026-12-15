// Surface treatment for the visual model only. All values used for the solar
// calculation stay in the undeformed site geometry. No external textures.
(()=>{
 'use strict';
 // A seamless, reproducible set of noise octaves in one mipmapped sampler.
 // R = broad patches, G = granular aggregate, B = fibres, A = small flecks.
 function makeGrain(T){
  let s=73127;
  const random=()=>((s=Math.imul(s,1664525)+1013904223>>>0)/4294967296);
  const n=256,pixels=new Uint8Array(n*n*4);
  const source=Float32Array.from({length:n*n},random);
  const mix=(a,b,t)=>a+(b-a)*t;
  function noise(x,z,count,rows=count){
   const k=count-1,m=rows-1,ix=Math.floor(x),iz=Math.floor(z),fx=x-ix,fz=z-iz;
   const x0=ix&k,x1=(ix+1)&k,z0=(iz&m)*n,z1=((iz+1)&m)*n;
   const t=fx*fx*(3-2*fx);
   return mix(mix(source[z0+x0],source[z0+x1],t),mix(source[z1+x0],source[z1+x1],t),fz*fz*(3-2*fz));
  }
  for(let j=0;j<n;j++)for(let i=0;i<n;i++){
   const u=i/n,v=j/n,f=k=>noise(u*k,v*k,k),a=4*(j*n+i);
   const root=f(4),pebble=f(32),fine=f(128),r=source[a/4];
   const warp=.029*root+.011*f(8)+.003*pebble;
   const fibre=noise(8*u,128*(v+warp),8,128);
   pixels[a]=255*(.53*root+.24*f(8)+.16*f(16)+.07*pebble);
   pixels[a+1]=255*(.26*pebble+.27*f(64)+.24*fine+.23*r);
   pixels[a+2]=255*(.69*fibre+.22*fine+.09*r);
   pixels[a+3]=r*255;
  }
  const t=new T.DataTexture(pixels,n,n,T.RGBAFormat);
  t.wrapS=t.wrapT=T.RepeatWrapping;
  t.magFilter=T.LinearFilter;t.minFilter=T.LinearMipmapLinearFilter;
  t.anisotropy=2;t.generateMipmaps=true;t.needsUpdate=true;
  return t;
 }
 const wind=`
  uniform float gClock;
  uniform float gElapsed;
  uniform float gFlex;
  uniform vec4 gTap[3],gPush[3];
  vec3 gardenImpulse(vec3 p) {
   // Low frequency gusts travel through a group. Ripple and curl vary along
   // individual shoots. Repeated touches add independently and then decay.
   float a=dot(p,vec3(.021,.007,.013))-1.83*gClock;
   float b=dot(p,vec3(-.043,.022,.057))-2.57*gClock;
   float wave=sin(a)+.43*sin(b);
   vec3 offset=vec3(wave,.12*wave,.36*wave+.39*sin(.64*a-.87*b));
   for(int i=0;i<3;i++){
    if(gPush[i].w>0.0){
     vec3 delta=p-gTap[i].xyz;
     float r=length(delta);
     float age=gElapsed-gTap[i].w-r*.006;
     float mask=1.-smoothstep(2.,38.+30.*gPush[i].w,r);
     if(age>0.0 && mask>0.0){
      float response=sin(12.*age)*exp(-3.45*age);
      vec3 push=gPush[i].xyz+.20*delta/max(r,1.);
      offset+=push*(12.0*gPush[i].w*mask*response);
     }
    }
   }
   return offset*gFlex;
  }
 `;
 // Shared profile ids let flowers and stem tips sample the same displacement.
 const profile={
  leaf:'blade',strap:'blade',spray:'spray',eucalypt:'spray',grass:'blade',banana0:'blade',banana1:'blade',banana2:'blade',banana3:'blade',trumpet:'head',cup:'head',bloomCap:'head',umbel:'head',twig:'twig'
 };
 function motion(kind){
  let anchor='gP.xyz',weight='smoothstep(.015,1.,length(position.yz))';
  if(kind==='bell')weight='.38';
  if(kind==='spray')weight='smoothstep(.015,.85,length(position))';
  if(kind==='head'){anchor='gOrigin';weight='1.'}
  if(kind==='twig'){anchor='gOrigin+.5*gAxis';weight='clamp(position.y+.5,0.,1.)'}
  return `
   vec4 gP=vec4(transformed,1.);
   vec3 gOrigin=modelMatrix[3].xyz;
   vec3 gAxis=modelMatrix[1].xyz;
   #ifdef USE_INSTANCING
    gP=instanceMatrix*gP;
    gOrigin=(modelMatrix*instanceMatrix[3]).xyz;
    gAxis=mat3(modelMatrix)*instanceMatrix[1].xyz;
   #endif
   gP=modelMatrix*gP;
   float gWeight=${weight};
   vec3 gShift=gardenImpulse(${anchor})*gWeight;
   gP.xyz+=gShift;
   vec4 mvPosition=viewMatrix*gP;
   gl_Position=projectionMatrix*mvPosition;
  `;
 }
 function moveVertex(src,kind,depth){
  const head=wind+(depth?'':'varying float gTip;\n');
  const after=depth?'':`
   gTip=gWeight;
   #ifndef FLAT_SHADED
    vNormal=normalize(vNormal+mat3(viewMatrix)*(gShift*.024));
   #endif
  `;
  return src.replace('#include <common>','#include <common>\n'+head)
    .replace('#include <project_vertex>',motion(kind)+after)
    .replace('#include <worldpos_vertex>','vec4 worldPosition=gP;');
 }
 const skyAccess=`
  uniform sampler2D gCover,gNoise;
  uniform float gPhoto;
  uniform vec2 gShadowOffset;
  // Broken sunlight from peripheral tree cover in the ground photographs.
  // Project this soft gobo along the light, independent of screen or camera.
  float screenedSun(vec3 world,vec3 sunDir){
   vec2 w=world.xz;
   float margin=max(1.-smoothstep(100.,245.,w.x),smoothstep(340.,516.,w.y));
   vec2 p=(w-world.y*sunDir.xz/max(.29,sunDir.y))*.00267;
   vec2 a=texture2D(gNoise,p).rg;
   vec2 b=texture2D(gNoise,mat2(.86,1.57,-1.57,.86)*p+.16*a.r).rg;
   float cover=.71*a.x+.29*b.x+.46*(a.y-.5)+.28*(b.y-.5);
   return 1.-.55*margin*smoothstep(.47,.62,cover);
  }
  float gardenShade(vec3 site){
   vec2 p=clamp((site.xz*.125+vec2(9.5,8.5))/vec2(144.,88.),vec2(.013),vec2(.987));
   float h=clamp((site.y+72.)*.125,0.,46.999);
   vec2 a=vec2(mod(floor(h),8.),floor(h/8.));
   vec2 b=vec2(mod(floor(h)+1.,8.),floor((h+1.)/8.));
   return mix(texture2D(gCover,(p+a)/vec2(8.,6.)).r,texture2D(gCover,(p+b)/vec2(8.,6.)).r,fract(h));
  }
 `;
 const translucent=`
  // Occlude *sky* illumination only. A lit leaf in a dense crown should
  // still read as a sunfleck. Direct beam already contains the shadow map.
  vec3 gOffset=-vViewPosition*mat3(viewMatrix);
  float gShade=gardenShade(cameraPosition+gOffset);
  float gThin=(.55+.45*gTip)*gSoft;
  vec3 gIndirect=reflectedLight.indirectDiffuse;
  vec3 gAmbient=mix(vec3(1.08,1.09,1.10),vec3(.54,.66,.62),gShade);
  outgoingLight+=gIndirect*((gAmbient-1.)*(1.-.30*gFlower));
  // The leaf underside gets a broad sky lobe even when the sun is occluded.
  // A small fraction of light from the opposite hemisphere scatters
  // through the blade. Keep the twig's material opaque.
  float gY=inverseTransformDirection(normal,viewMatrix).y;
  float gSky=(1.-.69*gShade)*(.55-.45*gY);
  outgoingLight+=diffuseColor.rgb*vec3(.14,.17,.13)*gSky*gThin;
  #if NUM_DIR_LIGHTS > 0
   vec3 gL=directionalLights[0].direction;
   float gBack=max(0.,(.23-dot(normal,gL))/1.23);
   float gWrap=max(0.,-dot(geometryViewDir,gL));
   float gThrough=gBack*(.142+.20*gWrap*gWrap)*gThin;
   vec3 gTint=mix(vec3(1.32,1.07,.62),vec3(1.06,.97,.93),gFlower);
   outgoingLight+=diffuseColor.rgb*gTint*gardenBeam*gThrough;
   float gGraze=clamp(1.-abs(dot(normal,geometryViewDir)),0.,1.);
   float sheen=gGraze*gGraze*gGraze*max(0.,dot(normal,gL));
   outgoingLight+=vec3(.015,.017,.016)*gardenBeam*sheen*gThin;
   // Diffuse sky reflected from grazing leaves. Suppress deep-crown glints.
   outgoingLight+=vec3(.015,.020,.024)*gGraze*gGraze*(1.-gShade)*gThin*(.68+.32*gY);
  #endif
  if(gPhoto>0. && gSoft>0.){
    // Thin tissue scatters some incident flux across both lobes. Blend
    // with irradiance, preserving occlusion and the petal's base colour.
    vec3 albedo=diffuseColor.rgb;
    vec3 bounce=albedo*(vec3(.52,.58,.64)*(1.-.58*gShade)+.17*gardenBeam);
    outgoingLight=mix(outgoingLight,bounce,.12+.19*gFlower);
    float lum=dot(outgoingLight,vec3(.2126,.7152,.0722));
    outgoingLight=mix(outgoingLight,vec3(lum),.052+.085*gFlower);
    outgoingLight*=mix(vec3(.95,.96,.91),vec3(1.105,1.095,1.08),gFlower);
  }
  outgoingLight*=.94+.11*gTip;
 `;
 const leafFinish=`
  // Vein relief and changing blade orientation broaden distant specular
  // highlights. Use the differential of the actual perturbed normal.
  vec3 gDx=dFdx(normal),gDy=dFdy(normal);
  float gVar=min(.20,.19*(dot(gDx,gDx)+dot(gDy,gDy)));
  roughnessFactor=clamp(sqrt(roughnessFactor*roughnessFactor+gVar)-.046*gTip*gSoft,.44,.95);
  // Avoid a single flat tint across a shoot. The tint follows the blade from
  // the petiole to its outer end. Blossom and twig colours stay intact.
  diffuseColor.rgb*=mix(vec3(1.),mix(vec3(.77,.87,.87),vec3(1.16,1.08,.97),gTip),gSoft*(1.-gFlower));
 `;
 const worldCoord=`
  vec4 gP=vec4(transformed,1.);
  #ifdef USE_INSTANCING
   gP=instanceMatrix*gP;
  #endif
  gSite=(modelMatrix*gP).xyz;
 `;
 const surfaceHeader='varying vec3 gSite;\nuniform sampler2D gTexture;\nuniform float gGrain,gTimber,gKind;uniform sampler2D gField,gBarkMap;\n';
 const finish=`
  vec3 gN=inverseTransformDirection(normal,viewMatrix);
  // Combined horizontal and upright projection with no per-object texture jumps.
  vec3 gp=gSite;
  vec2 gUV=gp.xz+gp.y*vec2(.631,.947);
  vec4 gA=texture2D(gTexture,gUV*.0098)-.5;
  vec4 gB=texture2D(gTexture,mat2(.019,.009,-.009,.019)*gUV)-.5;
  float gEarth=(1.-step(.5,gKind))*smoothstep(.036,.085,diffuseColor.r-diffuseColor.b)*smoothstep(.58,.94,gN.y);
  // The bank rising towards the upper deck is too steep for planar XZ
  // projection. Use its height along the slope instead of stretching it.
  float bank=(1.-step(.5,gKind))*smoothstep(622.,635.,gp.x)*(1.-smoothstep(764.,801.,gp.x))*
   (1.-smoothstep(57.,75.,gp.z))*(1.-smoothstep(9.,16.,gp.y))*smoothstep(.024,.065,diffuseColor.r-diffuseColor.b);
  gEarth=max(gEarth,bank);
  float gMineral=.18*gA.r+.13*gB.r+.28*gA.g+.13*gB.a;
  float gDelta=gMineral;
  float gRelief=.044*gMineral;
  // Projection of the mulch, stones, brushwood and timber in the site photos.
  // Two rotated samplings avoid mirrored repeats along a wall or road.
  vec2 plane=mix(gp.xz+.53*gp.y,gp.xz,bank);
  vec4 grit=texture2D(gField,plane*.032+.13*gA.rg)-.5;
  if(gKind>4.5){
   // Mixed aggregate under a weathered binder. Extend the shaded edge
   // toward the opposite tree line so the road recedes at ground level.
   vec2 uv=gp.xz;
   float stone=texture2D(gTexture,mat2(.046,.022,-.022,.046)*uv).g-.5;
   float bank=max(max(-uv.x-88.,uv.y-624.),uv.x-1130.);
   float damp=smoothstep(-32.,90.,bank+38.*gA.r+21.*gB.r);
   float stain=smoothstep(.035,.24,gA.r+.37*gB.r-.16*grit.b);
   diffuseColor.rgb*=mix(vec3(.74,.75,.84),vec3(.52,.53,.56),stain);
   diffuseColor.rgb*=mix(vec3(1.),vec3(.40,.49,.55),damp);
   gDelta+=.71*stone+.52*gB.g+.34*grit.b+.24*gA.r;
   gRelief+=.076*stone+.064*gB.g+.042*grit.b;
  }else if(gKind>3.5){
   // Fieldstone. Layered aggregate and patchy moss favour upper faces.
   vec2 face=vec2(gp.x+gp.z,gp.y+.26*(gp.z-gp.x));
   vec4 chips=texture2D(gField,face*.066+gA.r*.046)-.5;
   float moss=smoothstep(.05,.31,gA.r+.47*gB.g+.24*gN.y+.28*chips.r);
   diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.096,.105,.047),moss*.74);
   float strata=texture2D(gTexture,vec2(face.x*.017,gp.y*.054+gA.r*.029)).b-.5;
   gDelta+=chips.b*.86+chips.r*.48+gA.g*.43+gB.a*.29+.39*strata;
   gRelief=.31*chips.b+.16*strata+.22*gA.g+.13*gB.r;
  }else if(gEarth>.01){
   float fines=texture2D(gField,mat2(.040,.022,-.022,.040)*plane).r-.5;
   gDelta+=gEarth*(.44*gB.g+1.12*grit.r+.66*fines+.48*gB.r+.21*gA.a);
   gRelief+=gEarth*(.35*grit.r+.22*fines+.091*gB.g);
   float bark=step(gp.x,216.)*step(147.,gp.x)*step(166.,gp.z)*step(96.,gp.y);
   diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.192,.141,.101)+gA.r*vec3(.052,.071,.032),(.53-.41*bark)*gEarth);
   // The lower, street-facing end of the brushwood bed has dark bark
   // mulch in the owner's photos. Blend out toward the bare gate end.
   float brushBed=smoothstep(815.,902.,gp.x+11.*gA.r)*smoothstep(26.,111.,gp.z);
   diffuseColor.rgb*=mix(vec3(1.),vec3(.46,.49,.56)+.18*gB.g,brushBed);
   diffuseColor.rgb*=mix(vec3(1.),vec3(.83,.88,.83)+.22*gA.g,bank);
   float rootShade=1.-smoothstep(1.,9.,length(gp.xz-vec2(657.,35.)));
   diffuseColor.rgb*=1.-.56*rootShade*bank;
   gRelief+=brushBed*.19*grit.a;
   // Shade the mulch under the stone toe and the sheltered strip at the
   // house. The trodden centre is finer and catches more diffuse light.
   if(gp.x>310.&&gp.x<620.&&gp.z>319.&&gp.z<392.){
    float toe=smoothstep(367.,391.,gp.z+gA.r*8.);
    float base=1.-smoothstep(321.,332.,gp.z);
    float moss=smoothstep(.016,.24,gB.r+.34*gA.g)*toe;
    diffuseColor.rgb*=vec3(.87,.86,.88)*(1.-.37*toe-.43*base);
    diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.061,.071,.028),moss*.51);
    gDelta+=.34*grit.g+.43*gB.r;
   }
  }else if(gKind<1.5){
   gDelta+=grit.b*.39;
   gRelief+=.053*grit.b;
   #if defined(USE_COLOR) && !defined(USE_INSTANCING)
    // Real chamfered brick courses at the garage. The weathered clay has
    // a pale sandy bloom, with extra iron staining in the darker pits.
    if(gKind>.5&&gp.x<274.1&&gp.z<248.){
     float bloom=smoothstep(.015,.245,gA.r+.52*gB.r+.28*grit.b);
     diffuseColor.rgb*=mix(vec3(.74,.83,.9),vec3(.94,1.14,1.29),bloom);
     gDelta+=.44*gB.g+.31*gA.r+.24*grit.r;
     gRelief+=.073*gB.g+.04*gA.g+.031*grit.r;
    }
   #endif
   if(gKind>.5&&gp.x>619.&&gp.z>314.&&gp.z<367.&&gp.y<23.&&diffuseColor.r<.3){
    gDelta+=.9*(texture2D(gField,vec2(gp.z*.043,gp.x*.19+gp.y*.10)).a-.5);
   }
  }else if(gKind<2.5&&gp.x>598.&&gp.z>315.){
   vec2 fence=vec2((gp.x+gp.z)*.083,gp.y*.047);
   gDelta+=1.04*(texture2D(gField,fence+gA.r*.063).g-.5);
  }
  // Painted masonry: sub-pixel mortar courses are averaged at distance.
  if(abs(gN.y)<.1 && diffuseColor.r>.44 && gp.x>307. && gp.x<622. && gp.z<325.){
   float row=(gp.y+.064*gA.r)/2.89;
   float col=(gp.x+gp.z+gB.r*.081)/8.63+.5*mod(floor(row),2.);
   vec2 uv=vec2(col,row),w=max(fwidth(vec2((gp.x+gp.z)/8.63,row)),vec2(.006));
   vec2 halfLine=vec2(.008,.028),d=abs(fract(uv+.5)-.5);
   vec2 line=clamp((halfLine+.5*w-d)/w,0.,1.)*min(vec2(1.),2.*halfLine/w);
   float mortar=max(line.x,line.y)*(1.-smoothstep(.23,.65,w.y));
   gDelta-=mortar*.19;
   gRelief-=mortar*.044;
  }
  float deckY=gp.x<676.?28.:1.;
  // V09 07:12, ochre weathering on the return beside the lattice.
  // Project only on the masonry face, never on the foliage or drain.
  if(gKind>.5&&gKind<1.5&&gp.x>619.7&&gp.x<620.3&&gp.z>22.&&gp.z<72.&&gp.y<18.){
   float streak=texture2D(gField,vec2(gp.z*.074,gp.y*.009)).g-.5;
   float damp=(1.-smoothstep(-40.,15.,gp.y-32.*streak+8.*gA.r))*
    smoothstep(11.,39.,gp.z+gB.g*6.);
   diffuseColor.rgb*=mix(vec3(1.),vec3(1.11,.51,.23),damp);
   gDelta+=.35*streak+.25*gB.r;
  }
  float gUnder=1.-smoothstep(deckY-9.,deckY,gp.y);
  vec2 gDist=abs(gp.xz-vec2(702.,191.))-vec2(82.,119.);
  float gDeck=1.-smoothstep(-2.,3.,max(gDist.x,gDist.y));
  float gBoard=gDeck*(1.-smoothstep(.6,2.,abs(gp.y-deckY)));
  if(gKind>.5&&gKind<1.5&&gp.x>620.&&gp.x<676.&&gp.z>49.&&gp.z<162.&&gp.y>15.&&gp.y<27.){
   // Exposed underside at A. The joists span the short dimension,
   // perpendicular to the planks. Suppress grain on the rail above.
   vec2 along=gp.y>26.3?gp.zx:vec2(gp.x,gp.z+gp.y);
   float fibre=texture2D(gField,along*vec2(.033,.255)).g-.5;
   diffuseColor.rgb*=mix(vec3(1.),vec3(.87,.71,.53),max(0.,-gN.y));
   gDelta+=.67*fibre+.31*grit.g;
   gRelief+=.07*fibre;
  }
  // Deep timber grain on the undersides, warm streaks and damp mortar
  // near the pier footings. Restrict the treatment to the deck frame.
  if(gKind>.5&&gKind<1.5&&gp.x>674.&&gp.x<786.&&gp.z>70.&&gp.z<310.&&gp.y<0.){
   if(gp.y> -11.5){
    vec2 beam=gp.y> -5.55?vec2(gp.x,gp.y+gp.z):vec2(gp.z,gp.y+gp.x);
    float grain=texture2D(gField,beam*vec2(.023,.39)).g-.5;
    gDelta+=.68*grain+.39*gA.g;
    gRelief+=.071*grain;
   }else{
    float stain=smoothstep(.01,.34,gB.r+gA.g*.57);
    diffuseColor.rgb*=mix(vec3(1.),vec3(.54,.65,.48),stain*.76);
    gDelta+=.69*grit.r+.31*gB.g;
    gRelief=.032*grit.r+.022*gA.g;
   }
  }
  if(gBoard>.01 || gTimber>.5){
   vec2 gAxis=mix(vec2(gp.y,gp.x+gp.z),gp.xz,gBoard);
   float gFibre=texture2D(gTexture,gAxis*vec2(.006,.018)).b-.5;
   gDelta=mix(gDelta,.52*gFibre+.21*gA.r,.84);
   gDelta+=gBoard*(texture2D(gField,gAxis*vec2(.027,.16)).a-.5)*.62;
   if(gTimber>1.5){
    // Bark from V10. Blend upright projections around forks rather than
    // stretching one stripe along the silhouette. Secondary warp breaks
    // symmetry from the mirrored texture at the edge of the crop.
    vec3 bUV=gp*vec3(.041,-.010,.041)+vec3(.109*gA.r,.037*gB.r,.102*gA.r);
    float tx=texture2D(gBarkMap,bUV.xy).r-.5;
    float tz=texture2D(gBarkMap,bUV.zy+vec2(.41,.25)).r-.5;
    float ridges=mix(tx,tz,smoothstep(.06,.94,gN.x*gN.x));
    float flake=smoothstep(.01,.15,gA.r+.48*gB.g+.21*gFibre);
    diffuseColor.rgb*=mix(vec3(.73,.82,.97),vec3(.98,.97,.92),flake);
    gDelta+=1.26*ridges+.29*gB.g+.21*gFibre;
    gRelief=.19*ridges+.068*gFibre+.13*gB.g;
   }else{
    gRelief=.065*gFibre+.024*grit.a;
   }
  }
  // Gentle contact darkening under the elevated deck and at the near side of the house.
  vec2 gToWall=abs(gp.xz-vec2(465.,160.))-vec2(155.,160.);
  float gBase=(1.-smoothstep(.7,16.,max(gToWall.x,gToWall.y)))*max(0.,gN.y);
  float gOcclusion=1.-.30*gDeck*gUnder-.18*gBase*(1.-smoothstep(100.,130.,gp.y));
  if(gPhoto>0.){
    // Preserve broad mineral / moisture variation but limit the contrast
    // and slope of the fine height field. Do this before lighting.
    float barkMask=step(1.5,gTimber);
    float strength=mix(.69,.87,barkMask)-.14*gEarth;
    gDelta=gDelta*strength+.24*gA.r+.105*gB.r;
    // A larger patch from the soil channel bridges the fine grit and
    // the broad variation in earth colour without raising the white noise.
    vec2 earthUV=mat2(.009,.006,-.006,.009)*plane;
    float loam=texture2D(gField,earthUV+.036*gA.rr).r-.5;
    gDelta+=gEarth*(.37*loam+.13*grit.r+.23*gA.r);
    gRelief+=.09*gEarth*loam;
    gRelief*=mix(.45,.73,barkMask);
    diffuseColor.rgb*=mix(vec3(1.),vec3(.89,.95,1.01),gEarth);
  }
  diffuseColor.rgb*=clamp(1.+gDelta*gGrain,.30,1.89)*gOcclusion;
  // Screen derivatives of the *mip-filtered* height field, converted
  // to a bounded surface gradient in view units. No extra render pass.
  vec3 gX=-dFdx(vViewPosition),gY=-dFdy(vViewPosition);
  vec3 gR1=cross(gY,normal),gR2=cross(normal,gX);
  float gDet=dot(gX,gR1);
  vec3 gSlope=(gR1*dFdx(gRelief)+gR2*dFdy(gRelief))*sign(gDet)/max(.00001,abs(gDet));
  gSlope*=inversesqrt(1.+11.*dot(gSlope,gSlope));
  float gFade=1.-smoothstep(.39,1.85,max(length(gX),length(gY)));
  normal=normalize(normal-gSlope*gFade);
  roughnessFactor=clamp(roughnessFactor+.095*gA.r+.08*gDelta,.24,1.);
  float gShelter=gardenShade(gp);
 `;
 const reflection=`
  vec3 gN=inverseTransformDirection(normal,viewMatrix);
  vec3 gEye=inverseTransformDirection(geometryViewDir,viewMatrix);
  vec3 gRay=reflect(-gEye,gN);
  float gRim=1.-clamp(dot(gN,gEye),0.,1.);
  float gFres=.12+.68*gRim*gRim*gRim*gRim*gRim;
  // Site tree V09 01:22. Map the reflected direction continuously across mullions.
  float h=clamp(gRay.y*.62+.49+.0004*(gSite.y-82.),.31,.994);
  float u=.42+.86*(gN.x*gRay.z-gN.z*gRay.x)+.0015*(gN.x*gSite.z-gN.z*gSite.x);
  vec3 trees=texture2D(gTrees,vec2(u,h)).rgb;
  vec3 sky=mix(vec3(.29,.37,.4),vec3(.11,.23,.39),smoothstep(.26,.98,h));
  vec3 gEnv=mix(sky,trees,.77*gLoaded);
  vec3 gGlass=outgoingLight*vec3(.34,.39,.41);
  outgoingLight=mix(gGlass,gEnv,.36+.43*gFres);
 `;
 globalThis.dressGarden=function(T,world,scene,renderer,schedule=()=>{}){
  const cover=canopyField(T,world),field=fieldSurfaces(T,schedule);
  const barkMap=gardenBarkRelief(T,schedule);
  const lights='vec3 gardenBeam=vec3(0.);\n'+T.ShaderChunk.lights_fragment_begin.replace(
   /directLight\.color \*= .*getShadow\( directionalShadowMap[^\n]*;/,
   line=>line.replace('vDirectionalShadowCoord[ i ]','(vDirectionalShadowCoord[ i ] + vec4(gShadowOffset / directionalLightShadow.shadowMapSize,0.,0.))')+'\n#if UNROLLED_LOOP_INDEX == 0\n directLight.color*=screenedSun(cameraPosition-vViewPosition*mat3(viewMatrix),directLight.direction*mat3(viewMatrix));\n gardenBeam=directLight.color;\n#endif\n');
  const grain=makeGrain(T),clock={value:0};
  const loaded={value:0},trees=location.protocol==='file:'||typeof img!=='function'?grain:
   new T.TextureLoader().load(img('V09_082'),()=>{if(!disposed){loaded.value=1;schedule()}});
  if(trees!==grain){trees.wrapS=T.MirroredRepeatWrapping;trees.colorSpace=T.SRGBColorSpace}
  const vec4s=()=>Array.from({length:3},()=>new T.Vector4(0,0,0,0));
  const taps=vec4s(),pushes=vec4s();
  const elapsed={value:0};
  const uniforms={gClock:clock,gElapsed:elapsed,gTap:{value:taps},gPush:{value:pushes}};
  const photo={value:0},shadowOffset={value:new T.Vector2()};
  const filters=new Map();
  const materials=new Map(),depths=new Map(),depthUsers=[];
  let current=0,disposed=false;
  function install(m,style,kind,depth=false){
   if(materials.has(m))return;
   const before=m.onBeforeCompile,key=m.customProgramCacheKey,roughness=m.roughness;
   materials.set(m,{before,key,roughness});
   const priorKey=key.call(m);
   const name=depth?'depth-'+style:style;
   m.customProgramCacheKey=()=>priorKey+'-garden-v3-'+name+(kind==='trumpet'?'-bell':'');
   if(style==='glass')m.roughness=.22;
   m.onBeforeCompile=function(shader,r){
    before.call(this,shader,r);
    let vs=shader.vertexShader,fs=shader.fragmentShader;
    if(!depth){
     shader.uniforms.gPhoto=photo;
     shader.uniforms.gShadowOffset=shadowOffset;
     shader.uniforms.gCover={value:cover};
     shader.uniforms.gNoise={value:grain};
     fs=fs.replace('#include <common>','#include <common>\n'+skyAccess);
    }
    if(profile[kind]){
     Object.assign(shader.uniforms,uniforms,{gFlex:{value:kind==='twig'?.8:(m.userData.sway||.8)}});
     vs=moveVertex(vs,kind==='trumpet'?'bell':style,depth);
     if(!depth){
      shader.uniforms.gFlower={value:style==='head'?1:0};
      shader.uniforms.gSoft={value:kind==='twig'?0:1};
      fs=fs.replace('#include <common>','#include <common>\nvarying float gTip;\nuniform float gFlower,gSoft;')
       .replace('#include <normal_fragment_maps>','#include <normal_fragment_maps>\n'+leafFinish)
       .replace('#include <lights_fragment_begin>',lights)
       .replace('#include <opaque_fragment>',translucent+'\n#include <opaque_fragment>');
     }
    }else{
     vs=vs.replace('#include <common>','#include <common>\nvarying vec3 gSite;')
      .replace('#include <project_vertex>',worldCoord+'\n#include <project_vertex>');
     fs=fs.replace('#include <common>','#include <common>\n'+surfaceHeader);
     shader.uniforms.gTexture={value:grain};
     if(style==='glass'){
      shader.uniforms.gTrees={value:trees};shader.uniforms.gLoaded=loaded;
      fs='uniform sampler2D gTrees; uniform float gLoaded;\n'+fs;
      fs=fs.replace('#include <opaque_fragment>',reflection+'\n#include <opaque_fragment>');
     }else{
      shader.uniforms.gKind={value:kind==='solid'?0:kind==='cube'?1:kind==='tube'?2:kind==='asphalt'?5:kind.startsWith('rubble')?4:3};
      shader.uniforms.gField={value:field};
      shader.uniforms.gBarkMap={value:barkMap};
      shader.uniforms.gTimber={value:kind==='bole'||kind==='knuckle'?2:kind==='stem'?1:0};
      shader.uniforms.gGrain={value:kind==='lip'||kind==='pot'?.33:kind==='cube'?.67:1};
      fs=fs.replace('#include <lights_fragment_begin>',lights)
       .replace('#include <normal_fragment_maps>','#include <normal_fragment_maps>\n'+finish)
       .replace('#include <lights_fragment_end>','#include <lights_fragment_end>\n reflectedLight.indirectDiffuse*=mix(vec3(1.),vec3(.49,.57,.67),gShelter);');
     }
    }
    shader.vertexShader=vs;shader.fragmentShader=fs;
   };
   m.needsUpdate=true;
  }
  world.root.traverse(obj=>{
   const m=obj.material;
   if(!obj.isMesh||!m?.isMeshStandardMaterial)return;
   const kind=m.name||obj.name||obj.geometry.name||'solid';
   const style=profile[kind]||(kind==='glass'?'glass':'solid');
   install(m,style,kind);
   // Same displacement in the directional shadow pass. The renderer controls
   // when that map is refreshed. Leave any caller-supplied depth pass intact.
   if(profile[kind]&&!obj.customDepthMaterial&&obj.castShadow){
    if(!depths.has(m)){
     const depth=new T.MeshDepthMaterial({depthPacking:T.RGBADepthPacking,side:m.side});
     depth.userData.sway=m.userData.sway;
     install(depth,style,kind,true);depths.set(m,depth);
    }
    obj.customDepthMaterial=depths.get(m);depthUsers.push(obj);
   }
  });
  return {
   sampling(enabled,index,count){
    if(photo.value!==Number(enabled)){
     photo.value=Number(enabled);
     if(!filters.size){
      const remember=t=>{if(t?.generateMipmaps)filters.set(t,t.anisotropy)};
      for(const t of [field,grain,barkMap,trees])remember(t);
      for(const m of materials.keys()){remember(m.map);remember(m.normalMap)}
     }
     for(const [t,base] of filters){
      t.anisotropy=enabled?Math.min(8,renderer.capabilities.getMaxAnisotropy()):base;
      t.needsUpdate=true;
     }
    }
    // Integrate a bounded disk of PCF lookups over the same sun map.
    const radius=enabled?1.6*Math.sqrt((index+.5)/count):0,a=index*2.399963;
    shadowOffset.value.set(Math.cos(a)*radius,Math.sin(a)*radius);
   },
   tick(seconds,breeze=true){
    if(disposed||!Number.isFinite(seconds))return;
    clock.value=breeze?seconds:0;
    elapsed.value=seconds;
    for(let i=0;i<3;i++)if(seconds-taps[i].w>2.1||seconds<taps[i].w)pushes[i].w=0;
   },
   poke(point,direction,strength=1){
    if(disposed||!point||!direction||!Number.isFinite(strength))return;
    const n=Math.hypot(direction.x,direction.y,direction.z);
    if(!Number.isFinite(n)||![point.x,point.y,point.z].every(Number.isFinite)||strength<=0)return;
    const i=current++%3;
    taps[i].set(point.x,point.y,point.z,elapsed.value);
    if(n>.00001)pushes[i].set(direction.x/n,direction.y/n,direction.z/n,Math.min(1,strength));
    else pushes[i].set(1,0,0,Math.min(1,strength));
   },
   dispose(){
    if(disposed)return;
    disposed=true;
    for(const [m,old] of materials){
     m.onBeforeCompile=old.before;m.customProgramCacheKey=old.key;
     if(old.roughness!=null)m.roughness=old.roughness;
     m.needsUpdate=true;
    }
    for(const obj of depthUsers)obj.customDepthMaterial=undefined;
    for(const m of depths.values())m.dispose();
    if(trees!==grain)trees.dispose();grain.dispose();cover.dispose();field.dispose();barkMap.dispose();materials.clear();depths.clear();depthUsers.length=0;
   }
  };
 };
})();
