// V08 01:45, 03:25 and V09 00:44, 01:43, 03:38, 04:28, 06:03, 08:02.
// These are visual proxies in drawing units, never survey data or solar inputs.
'use strict';
globalThis.buildHome=function({T,inst,segment,mesh,V,seed,range,tint,pot,lily,bind,landing,rearY,tread,barrier,drive=100}){
 seed('house-v09');
 bind(null,true);
 const box=(x,y,z,w,h,d,col,rot)=>inst('cube',x,y,z,w,h,d,col,rot);
 const beam=(a,b,size,c,d=size)=>segment(V(...a),V(...b),size,c,'cube',d);
 const bar=(a,b,r,c)=>segment(V(...a),V(...b),r,c);
 const ink=0x373c3c, drain=0x4a4a44, cream=0xece5d4, chalk=0xf8f4e9,
       render=0xe1dbc6, stone=0xb9b8a5, timber=0x665344, slate=0x424448;
 // A local facade uses the horizontal wall coordinate, elevation, outward offset.
 function facade(axis,plane,sign){
  return (s,y,out,w,h,d,c,k='cube')=>axis==='x'
   ?inst(k,plane+sign*out,y,s,d,h,w,c)
   :inst(k,s,y,plane+sign*out,w,h,d,c);
 }
 const front=facade('x',310,-1),side=facade('z',320,1),back=facade('x',620,1),far=facade('z',0,-1);
 box(465,84,160,310,152,320,render);
 // Carry the plinth down to the foot of the lattice at the short side.
 box(465,-26.25,160,309.8,69.5,319.8,stone);
 box(614,-68.88,143,11.8,16.24,246,stone);
 box(465,11,160,312,3,322,0xd7d2bd);
 for(let i=-54;i<=6;i+=10)box(465,i,160,310,.52,320,0x888976);
 for(const y of [-64,-74])back(143,y,0,245.9,.46,.12,0x888976);
 box(465,155,160,311,7,321,0xc2bca8);
 // Pale reveals and dark slide tracks set the position of each pane. The
 // reflected surfaces deliberately stay behind the white aluminium profiles.
 function windowAt(f,s,y,w,h,n,blind=false){
  f(s,y,.5,w+6,h+6,1.55,0xc9c5b7);
  f(s,y,1.2,w+5,h+5,1.5,cream);
  f(s,y,2,w+1,h+1,.73,ink);
  const pitch=w/n;
  for(let i=0;i<n;i++){
   const a=s-w/2+(i+.5)*pitch;
   f(a,y,2.5,pitch-.9,h-.8,.64,i%2?0x667778:0x536566,'glass');
   if(blind){
    for(let b=-h*.43;b<h*.48;b+=2.5)f(a,y+b,3,pitch-1,.73,.48,0xe5e3de);
   }
   if(i)f(a-pitch*.5,y,3.22,1.45,h,1.15,0xf5f1e8);
  }
  for(const sign of [-1,1]){
   f(s+sign*w*.5,y,3.15,1.74,h+2.3,1.68,chalk);
   f(s,y+sign*h*.5,3.15,w+2,1.62,1.75,chalk);
  }
  f(s,y-h*.5-1.95,2.85,w+7,1.6,6.7,0xd6d1c2);
  f(s,y+h*.5+1.58,2.6,w+5,.65,2.65,0xb1ab9c);
 }
 // F44, F45 and V10. The broad garage panel shares the entrance wall
 // datum. Only the neighbour on the left has a round vent in a gable.
 const garage=facade('x',274,-1),sill=drive-12;
 const doorHeight=150-sill;
 box(293,79,41.5,38,161,113,render);
 box(288,157.7,42,48,4.65,115,0xd5cdbd);
 garage(32,(sill+150)/2,.97,94,doorHeight+1,1.9,0x685f51);
 garage(32,(sill+150)/2,2.09,92,doorHeight,1,0x9d9b92);
 for(let j=0;j<4;j++){
  const h=doorHeight/4,y=sill+h*(j+.5);
  garage(32,y,2.71,91.3,h-.25,.64,tint(0xe8e5de,1-j*.031));
  for(let i=0;i<7;i++){
   const u=32+(i-3)*12.98;
   garage(u,y,3.1,11.58,h*.68,.26,0xcfcac2);
   garage(u,y-.08,3.23,11.04,h*.638,.33,0xf2f1ec);
   garage(u,y+.06,3.41,10.35,h*.573,.14,0xdcd9d2);
  }
 }
 for(let z of [-15.1,79.1])garage(z,(sill+150)/2,3.55,2.48,doorHeight+2,7.1,cream);
 garage(32,151.7,3.47,97.2,3.22,6.88,cream);
 garage(32,sill+.21,3.1,91,.56,1.89,0x55534c);
 // Tap, coiled black hose and blue watering can at the right jamb.
 bar([271,sill,82],[271,sill+19,82],.56,0x594a3e);
 bar([271,sill+18,82],[267,sill+18,82],.61,0x596064);
 bar([267,sill+18,81],[267,sill+18,84],.48,0x873e28);
 for(let n=0;n<5;n++){
  const coil=new T.TorusGeometry(3.55+.32*Math.sin(n*3.3),.39,6,34);
  coil.scale(1,1.36,1);coil.rotateY(-Math.PI/2);coil.translate(270-n*.42,sill+10.7,83+.31*Math.cos(n));
  mesh(coil,0x242523);
 }
 inst('tube',263,sill+3.95,81,2.1,5.9,2.1,0xdfdfd0);
 bar([263,sill+4,81],[260,sill+8.4,79],.54,0xd3d4c9);
 inst('tuft',260,sill+8.6,79,1.14,.9,1.1,0x4484ba);
 // The adjacent frontage is a ground-view backdrop, excluded from the
 // inventory, the walking mesh and the shadow map. No inferred rear volume.
 {
  const xyz=[],rgb=[];
  function face(a,b,c,d,col){
   const tone=new T.Color(col);
   for(let p of (d?[a,b,c,c,d,a]:[a,b,c])){xyz.push(...p);rgb.push(tone.r,tone.g,tone.b)}
  }
  const panel=(u,y,w,h,x,col)=>face([x,y-h/2,u-w/2],[x,y-h/2,u+w/2],[x,y+h/2,u+w/2],[x,y+h/2,u-w/2],col);
  const mid=-84;
  panel(mid,(sill+162)/2,138,164-sill,274,0xe3dcc7);
  panel(mid,(sill+150)/2,103,doorHeight+4,273.3,0xb5ad9c);
  panel(mid,(sill+150)/2,98,doorHeight+1.2,273,0x6c6560);
  for(let j=0;j<4;j++){
   const h=doorHeight/4,y=sill+h*(j+.5);
   panel(mid,y,96,h-.37,272.7,0xe1dfd8);
   for(let i=0;i<7;i++){
    const u=mid+(i-3)*13.5;
    panel(u,y,12.15,h*.68,272.48,0xbebcb3);
    panel(u,y-.05,11.42,h*.62,272.27,0xf5f2e9);
    panel(u,y+.09,10.61,h*.56,272.07,0xdbd8d2);
   }
  }
  face([272,161,mid-69],[272,161,mid+69],[272,199,mid],null,0xe2dbc7);
  for(let s of [-1,1]){
   const e=mid+70*s;
   face([260,162,e],[260,201,mid],[312,201,mid],[312,162,e],0x5e5650);
   face([260,158,e],[260,197,mid],[260,201,mid],[260,162,e],0x413d39);
   face([260,158,e],[260,197,mid],[272,197,mid],[272,158,e],0xd4ccba);
   for(let j=1;j<12;j++){
    const z=e-70*s*j/12,y=162+39*j/12;
    face([260,y,z],[260,y+.57,z-s],[312,y+.57,z-s],[312,y,z],0x473e37);
   }
  }
  for(let j=0;j<36;j++){
   const p=(a,r)=>[270,175+Math.cos(a*.174533)*r,mid+Math.sin(a*.174533)*r];
   face(p(j,8),p(j+1,8),p(j+1,6),p(j,6),0xbcb19a);
   face(p(j,6),p(j+1,6),p(j,0),null,0x504c48);
  }
  for(let j=-5;j<=5;j++)panel(mid,175+j,2*Math.sqrt(36-j*j),.53,269.8,0xbdb8ab);
  const shape=new T.BufferGeometry();
  shape.setAttribute('position',new T.Float32BufferAttribute(xyz,3));shape.setAttribute('color',new T.Float32BufferAttribute(rgb,3));shape.computeVertexNormals();
  const neighbour=mesh(shape,0xfffefb,false);neighbour.userData.scenery=true;neighbour.visible=false;
  Object.assign(neighbour.material,{vertexColors:true,side:T.DoubleSide});
 }
 // F08 and V09 03:36. The threshold projects into the courtyard. Its
 // return and the recessed front wall meet above the path at right angles.
 const door=facade('x',274,-1),reveal=facade('z',166,1);
 box(292,89,132,36,142,68,render);
 box(290,158.8,132,47,4,73,0xd3cab5);
 door(130,112,1.4,44,74,3.4,0xd5cbb8);
 door(130,111.5,2.93,38.6,70.4,1.92,0x1f2223);
 door(135,111.7,4.12,26.4,66.85,.94,0x222327);
 // Two narrow panes and the dark leadwork are visible on either side of
 // the entrance in F44. Keep them behind the recessed front trim.
 for(const z of [116,139]){
  door(z,117,4.83,7.3,46,1.1,0x141616);
  door(z,117,5.07,5.96,44,.82,0x3f4746,'glass');
  for(const s of [-1,1]){
   door(z+s*1.93,117,5.59,.22,44,.28,ink);
   for(const d of [-1,1])bar([268.22,117+d*5.9,z],[268.22,117,z+s*2.74],.183,ink)
  }
  for(let h=98;h<=136;h+=9.5)door(z,h,5.6,5.9,.16,.34,ink);
 }
 for(const z of [111.1,121.2,149])door(z,111.6,5.27,1.13,70.1,1.72,ink);
 door(130,146.5,4,39,1.8,1.8,ink);
 door(124,108,5.74,1.07,10,1.16,0x89816d);
 door(94.8,121.5,.76,.8,5.5,.97,0x544f47);
 door(94.8,119,.8,2.01,.52,.97,0x544f47);
 bar([273,124,94.8],[273,123.1,93.65],.33,0x544f47);
 door(100.4,111,1,1.2,2.6,1.09,0xc8c1a8);
 door(100.4,111,1.59,.73,.86,.62,0x6d675a);
 door(130,76.64,5,38,1.22,9,0xb79e77);
 door(130,76.31,14,28,.6,12,0x343538);
 door(130,76.66,14,25,.18,9,0x4b483e);
 windowAt(reveal,292,111,26,42,2);
 windowAt(front,215,111,61,43,3);
 windowAt(front,283,111,48,43,3);
 // Small meter and dark service piping at the foot of the grille.
 reveal(284,54,2,8,10,4.5,0xc7c0af);
 reveal(284,56,4.5,5.6,2,1,0x696856);
 for(let x of [278,290]){
  bar([x,33,168],[x,61,168],.49,drain);
  bar([x,61,168],[284,61,168],.48,drain);
 }
 bar([284,61,168],[284,57,168],.55,drain);
 // Gable bay on the side facing the sloping flower strip, with two rows of windows.
 side(470,85,2.1,96,153,4.25,cream);
 side(470,-10,2.1,96,38,4.25,stone);
 side(470,11,2.2,97,3,6,0xd7d2bd);
 const bay=facade('z',324.25,1);
 windowAt(side,372,111,48,44,2);
 windowAt(bay,470,112,57,43,2);
 windowAt(side,565,111,49,44,2);
 // V09 01:53–02:15 shows the louvred opening uphill of the glass
 // sliders. The two pots at the gate stand against solid masonry.
 windowAt(side,383,38,48,32,2,true);
 windowAt(bay,470,38,58,32,2);
 side(569,16.7,.54,101,9.6,1.05,0xd2d1c3);
 side(569,21.5,1.12,101,.55,1.9,0xaaa99f);
 side(569,22,1.23,101,.72,2.1,0xe2e1d1);
 windowAt(far,405,113,48,40,2,true);
 windowAt(far,546,113,45,40,2);
 for(const [f,u,y] of [[side,564,73],[bay,470,73],[back,167,128]]){
  f(u,y,1.2,7,5,2.4,0x918f83);
  for(let i=-2;i<=2;i++)f(u,y+i,2.75,7.2,.48,2,cream);
 }
 // The fan faces the inner garden alongside the corner window.
 const ac=(s,y,d,w,h,l,c)=>front(283+s,y+20,d,w,h,l,c);
 ac(0,12,8,33,21,14,0xd3d3c9);
 ac(0,22.8,8,34,1.04,14.6,0xedebe1);
 ac(-3,12,15.15,24,18,.6,0x8d968e);
 inst('tube',294.4,32,280,8.2,.52,8.2,0x707c76,[0,0,Math.PI/2]);
 for(let k=0;k<10;k++)ac(-3,4.2+k*1.7,16.2,24.5,.53,.66,0xced0c5);
 for(const u of [-15,-9,3,9])ac(u,12,16.6,.48,18,.53,0xc3c7be);
 ac(13.4,17,15.28,4,2,.5,0x758c92);
 for(const u of [-12,11])ac(u,.2,8,2.9,3.6,14.3,0x62665c);
 ac(0,-2.45,8,35,3.3,16,0x968878);
 ac(19,17,1.5,2.6,26,2.7,0xcac9bf);
 ac(18,5.2,4.6,4.8,2.5,5.5,0xcac9bf);
 // Multi-hip tiled roof. Each tile meets its neighbour along a clipped
 // sloping row, including partial tiles at hips. Shared buffers keep draw calls low.
 const batches=new Map();
 function surface(a,b,c,d,col){
  if(!batches.has(col))batches.set(col,[]);
  const points=batches.get(col);
  points.push(...a,...b,...c);
  if(d)points.push(...a,...c,...d);
 }
 const tileColors=[0x65574e,0x726357,0x6a5c50,0x615448,0x706158,0x695b51];
 function shingle(A,B,C,D,n){
  // A and B are at the eave. D and C are at the ridge. Parameter x is horizontal.
  const w=Math.hypot(B[0]-A[0],B[2]-A[2]);
  const ux=(B[0]-A[0])/w,uz=(B[2]-A[2])/w;
  const l=(D[0]-A[0])*ux+(D[2]-A[2])*uz,r=(C[0]-A[0])*ux+(C[2]-A[2])*uz;
  function point(u,t,lift){
   u=Math.max(l*t,Math.min(w+(r-w)*t,u))-l*t;
   return [A[0]+ux*u+(D[0]-A[0])*t,A[1]+(D[1]-A[1])*t+lift,A[2]+uz*u+(D[2]-A[2])*t];
  }
  surface(A,B,C,D,0x463c35);
  for(let i=0;i<n;i++){
   const a=i/n,b=(i+1)/n,pitch=9.7,offset=i%2?4.85:0;
   for(let x=-offset;x<w;x+=pitch){
    if(x+pitch<=Math.min(a*l,b*l)||x>=Math.max(w+a*(r-w),w+b*(r-w)))continue;
    const u=x+.14,v=x+pitch-.14,c=tileColors[Math.floor(range(0,6))];
    const h=range(1.05,1.45),p=point(u,a,h),q=point(v,a,h);
    surface(p,q,point(v,b,.15),point(u,b,.15),c);
    surface(point(u,a,.05),point(v,a,.05),q,p,0x4d433b);
   }
  }
 }
 box(465,160.8,160,332,4,341,0xd3cab5);
 const hip=[[299,164,-10],[631,164,-10],[631,164,330],[299,164,330]],
       west=[437,226,160],east=[493,226,160];
 shingle(hip[0],hip[1],east,west,19);
 shingle(hip[1],hip[2],east,east,16);
 shingle(hip[2],hip[3],west,east,19);
 shingle(hip[3],hip[0],west,west,16);
 for(let i=0;i<4;i++){
  const a=hip[i],b=hip[(i+1)%4];
  beam([a[0],161.5,a[2]],[b[0],161.5,b[2]],4.8,drain);
  bar(a,b,1.25,0x554a42);
  bar(a,i===0||i===3?west:east,2.26,0x78685a);
 }
 bar(west,east,2.65,0x796959);
 // Extend the tiled eaves above the garage apron up to the entry gable.
 // The main hip stays recessed at the living-room windows.
 shingle([262,163,-17],[262,163,107],[356,191,101],[353,191,-15],12);
 box(282,160.9,44,41,3.38,124,0xd4cbbd);
 beam([262,161.6,-17],[262,161.6,104],4.18,slate);
 bar([262,164,-17],[262,164,104],1.11,0x534a44);
 bar([264,sill,-15],[264,162,-15],1.18,0xd9d5c5);
 // Cross gables slope back into the hip. The small front gable shades the door.
 function gable(face,center,width,peak,run){
  const p=(s,y,d)=>face==='front'?[262+d,y,center+s]:[center+s,y,337-d];
  const half=width/2;
  function triangle(d,base,top,w,col){
   surface(p(-w,base,d),p(w,base,d),p(0,top,d),null,col);
  }
  triangle(4.7,157,peak-1,half-2,render);
  triangle(3.9,159,peak-4,half-6,cream);
  for(const sign of [-1,1]){
   shingle(p(sign*half,162,0),p(sign*half,162,run),p(0,peak,run),p(0,peak,0),6);
   beam(p(sign*half,161,0),p(0,peak-1,0),3.6,drain);
   beam(p(sign*(half-2),158.8,1),p(0,peak-3,1),2.5,cream);
   beam(p(sign*half,160.6,0),p(sign*half,160.6,run),3.6,ink);
   surface(p(sign*(half-3),157,4),p(sign*(half-3),161,4),p(sign*(half-3),161,22),p(sign*(half-3),157,22),render);
  }
  bar(p(0,peak,.2),p(0,peak,run),2,0x78685a);
 }
 gable('front',132,79,184,88);
 inst('tuft',264.9,160,132,1.1,2.1,3.14,0x74716c);
 inst('tuft',264.2,160,132,.72,1.54,2.47,0xe3deca);
 for(const z of [131,133])bar([263.35,158.53,z],[263.35,161.47,z],.12,slate);
 gable('side',470,111,186,70);
 for(const [col,positions] of batches){
  const g=new T.BufferGeometry();
  g.setAttribute('position',new T.Float32BufferAttribute(positions,3));
  g.computeVertexNormals();
  mesh(g,col).material.side=T.DoubleSide;
 }
 for(const [x,z,dx,dz,base] of [[312,-2,0,-8,95],[308,252,-9,0,21],[414,322,0,8,5],[614,322,0,8,0],[622,24,9,0,rearY(622,24)-1.2]]){
  bar([x,base,z],[x,147,z],1.63,0xb9b6a7);
  bar([x,147,z],[x+dx,156,z+dz],1.66,0xb9b6a7);
  bar([x+dx,156,z+dz],[x+dx,161,z+dz],1.66,0xb9b6a7);
  for(let y=base+14;y<145;y+=57)box(x,y,z,3.9,1.62,3.9,0x918e81);
 }
 // Gate-side split deck. The limestone path hugs the end of the high
 // landing. The lower platform is reached both from the house steps and
 // across its clipped corner. See V09 04:25–04:37, 06:00, 07:45–08:06.
 bind('L38',true);
 const deck=0x55545a,rail=0x46474d,upper=landing+9,lower=upper-27;
 const oak=0x79644d;
 function railRun(x,z,xx,zz,n,level,sharedStart=false,overhead=false){
  barrier(x,z,xx,zz,3,overhead);
  const p=(t,y)=>[x+t*(xx-x),level+y,z+t*(zz-z)];
  for(let k=sharedStart?1:0;k<=n;k++)beam(p(k/n,-4),p(k/n,29.7),2.42,rail);
  beam(p(0,29.4),p(1,29.4),2.23,rail,3.08);
  beam(p(0,3.21),p(1,3.21),2.1,rail);
  for(let i=0;i<n;i++)for(let s of [-1,1]){
   const a=p(i/n,16.33+s*12.44),b=p((i+1)/n,16.33-s*12.44);
   beam(a,b,1.67,rail,1.39)
  }
 }
 function pier(x,z,top,w,course=5.24){
  const base=Math.min(rearY(x,z),rearY(x+w*.5,z),rearY(x-w*.5,z),rearY(x,z+w*.5),rearY(x,z-w*.5))-.8;
  if(top<=base)return;
  box(x,base+.47,z,w+2.1,2.7,w+2.1,0x8d8675);
  box(x,(base+top)/2,z,w-.19,top-base,w-.19,0x776e5f);
  for(let y=top,j=0;y>base;y-=course,j++){
   const h=Math.min(course,y-base),col=tint(0xb7b2a4,range(.8,1.07)*(.74+.26*T.MathUtils.smoothstep(y-base,0,19)));
   if(h<.17)continue;
   box(x,y-h*.5,z,w,h-.15,w,col);
   const d=j%2?1:-1;
   box(x+w*.5,y-h*.5,z+d*1.72,.07,h-.18,.103,0x928972)
  }
 }
 function skirt(x,z0,z1){
  const h=upper-lower-6;
  box(x-1.2,lower+h*.5,(z0+z1)/2,.6,h,z1-z0,0x302a26);
  for(let z=z0;z<=z1;z+=2.73)box(x,lower+h*.5,z,.67,h,1.22,tint(0xb1a694));
  for(let y=lower+1;y<=upper-4;y+=2.33)box(x+.43,y,(z0+z1)/2,.71,.95,z1-z0,tint(0xb9ad97));
 }
 // Upstairs balcony with an openwork circle in each pair of diagonal rails.
 const balcony=105.2;
 box(642,balcony-1.6,223,44,3.2,161,0xd2cabc);
 box(663,balcony,223,2.4,1.55,162,0xc2b9a8);
 box(663.5,balcony-1.37,223,2.17,1.25,161.4,0xc6b99e);
 box(663.98,balcony-2.5,223,.76,.49,161,0x746e61);
 for(let z=143;z<=302;z+=3.26)box(664.68,balcony-.52,z,.18,2.66,.11,0x7c776b);
 box(639,balcony-4,223,36,1.58,158,0xbdb6a7);
 box(650,balcony+22,303,23,44,2.3,0xded4c1);
 for(let i=0;i<=6;i++){
  const z=143+i*26.65;
  box(664,balcony+11,z,1.18,23,1.32,0xb49f7c);
  if(i===6)continue;
  const mid=z+13.33;
  for(let s of [-1,1])for(let t of [-1,1]){
   bar([664,balcony+11+s*9,mid+t*12.28],[664,balcony+11+s*1.6,mid+t*1.99],.27,0xa6967c)
  }
  for(let k=0;k<15;k++){
   const circle=j=>[664,balcony+11+2.55*Math.sin(j*Math.PI*2/15),mid+2.55*Math.cos(j*Math.PI*2/15)];
   bar(circle(k),circle(k+1),.34,0xa9977a);
  }
 }
 for(let h of [1.6,20.6,22.5])box(664,balcony+h,223,1.28,1.16,160,0xb5a384);
 // Two glazed levels are independently visible from the lower deck.
 back(220,55,1.7,53,57,2,0x978e82);
 windowAt(back,220,55,47,53,3);
 windowAt(back,281,60,28,32,2,true);
 windowAt(back,129,59,35,32,2,true);
 windowAt(back,111,119,43,38,2);
 // White fanlight over the right-hand window.
 const archPoint=t=>[623.27,138+12.6*Math.sin(t),111+21.5*Math.cos(t)];
 for(let i=0;i<32;i++){
  const a=i*Math.PI/32,b=(i+1)*Math.PI/32;
  const p=archPoint(a),q=archPoint(b);
  beam(p,q,1.7,chalk,1.6);
  back((p[2]+q[2])*.5,138+6.3*Math.sin(.5*(a+b)),2.48,p[2]-q[2]+.03,12.6*Math.sin(.5*(a+b)),.65,0x69716f,'glass');
  if(i%8===0&&i)bar([623.25,138,111],p,.69,chalk)
 }
 windowAt(back,212,129,48,43,3);
 windowAt(back,271,129,37,41,2);
 for(let y=24;y<101;y+=7.65)back(286,y,.26,67,.22,.61,0xaba797);
 back(220,85.4,3,3.4,3.8,2.5,0x393931);
 back(220,84.45,5.1,2.1,1.7,2.74,0xeee0c4);
 for(let z of [213,225])back(z,53,3.56,1.17,9.1,1.58,0x57564f);
 for(let z of [137,178]){
  back(z,82,1.4,2.41,114,3.47,0xc6bfb2);
  back(z,82,3.25,1.45,114,.49,0xf0e9df)
 }
 // Narrow upper terrace with the walls screened by timber lattice at the
 // lower level. The deep open frame only carries the downhill end.
 // The boards at A project past C. The return is accessible beneath
 // them as well. Offset estimated from V09, not a measured dimension.
 const nose=72-5*238/55;
 tread(620,nose,56,108-nose,upper,true);
 tread(620,108,56,202,upper);
 for(let i=0;i<14;i++){
  const x=622+4*i;
  for(const [a,b] of [[nose,159],[159,238],[238,310]]){
   box(x,upper-.8,(a+b)*.5,3.78,1.53,b-a-.08,tint(0x777376,range(.9,1.045)));
  }
 }
 box(648,upper-3.9,309.5,55,6.8,2.42,deck);
 box(675,upper-3.8,191,2.42,6.43,237,deck);
 box(675,upper-3.8,(72.5+nose)*.5,2.42,6.43,72.5-nose,deck);
 for(let x of [632,671])for(let z of [163,238,306])pier(x,z,upper-6.7,7);
 // V09 07:02–07:13, owner A/B/C. One masonry support between the
 // levels. The outside joist on the high deck rests on the same pier.
 pier(674,81,upper-6.7,10,3.12);
 box(671,upper-4.1,(307.5+nose)*.5,4.74,5.51,307.5-nose,oak);
 box(632,upper-4.1,234.5,4.74,5.51,146,oak);
 // A — exposed underside and ledger. The narrow slots above the joists
 // are the actual gaps between the upper floorboards.
 box(622,upper-5.63,(163+nose)*.5,4.1,8.2,163-nose,0x75614b);
 for(let z=nose+3.8;z<307;z+=11.6)box(646.31,upper-4.12,z,44.78,5.25,2.32,0x88745f);
 for(let z of [81,159])box(646,upper-8.46,z,46,3.49,3.84,0x73604c);
 skirt(676,73,183);skirt(676,221,309);
 box(648,upper-3.42,nose+.33,56,6.34,2.13,deck);
 // B — the grille runs along the house face, perpendicular to the
 // short fascia. Keep the entire span between the pier and wall open.
 const grilleTop=upper-17,grilleStart=40,grilleEnd=130;
 const grilleBottom=Math.min(...Array.from({length:31},(_,i)=>rearY(622,grilleStart+i*3)))-1;
 box(620.55,(grilleTop+grilleBottom)*.5,(grilleStart+grilleEnd)*.5,.68,grilleTop-grilleBottom,grilleEnd-grilleStart,0x393128);
 for(let z=grilleStart;z<=grilleEnd;z+=3){
  const bottom=rearY(622,z)-.83;
  box(622,(grilleTop+bottom)*.5,z,.74,grilleTop-bottom,1.15,0xada48d)
 }
 for(let y=grilleTop-.48;y>grilleBottom;y-=3.02)
  box(622.67,y,(grilleStart+grilleEnd)*.5,.71,1.04,grilleEnd-grilleStart+1.1,0xbdb199);
 // Small loose section leaning against that same grille at 07:12.
 const panel=(u,v)=>[627.3-.26*v,rearY(627,47+u)-.6+v,47+u+.035*v];
 for(let i=0;i<7;i++)beam(panel(i*2.8,0),panel(i*2.8,14.9),.75,0x968774,.55);
 for(let i=0;i<6;i++){
  const v=i*2.58+.92,p=panel(-.6,v),q=panel(17.4,v);
  p[0]+=.48;q[0]+=.48;
  beam(p,q,.78,0xafa086,.49)
 }
 railRun(622,309,675,309,1,upper);
 railRun(675,309,675,222,2,upper);
 railRun(675,183,675,73,3,upper);
 railRun(675,73,675,nose+1,1,upper,true,true);
 railRun(675,nose+1,621,nose+1,1,upper,true,true);
 box(674.75,lower+10.25,202.5,1.12,22.3,40,0x362f29);
 // The five short, open treads are fully separate from the garden path.
 for(let j=0;j<5;j++){
  const y=upper-(j+1)*4.5,x=676+j*7.38;
  tread(x,183.62,7.381,37.76,y);
  box(x+3.67,y-.84,202.5,7.77,1.67,37.76,tint(0x797679));
  box(x+3.6,y-1.73,202.5,7.4,.44,36.3,0x423b33)
 }
 for(let z of [184,221]){
  barrier(675,z,714,z);
  beam([675,upper-4.5,z],[714,lower-1.5,z],4.8,rail,2.94);
  beam([675,upper+29.3,z],[714,lower+29.3,z],2.25,rail,2.94);
  beam([714,lower-2,z],[714,lower+29.5,z],2.8,rail)
 }
 // Narrow supports and solid joists meet the actual sloping surface.
 bind('L40',true);
 // C — the front lower bearer meets the broad side of the shared pier.
 box(706,lower-9.17,81,54.2,6.56,5.66,0x8e7762);
 for(let x of [690,729,773]){
  for(let z of [82,166,254])if(x!==690||z!==82)pier(x,z,lower-12.4,8.2);
  const start=x===690?83.8:73,finish=x>752?267:273;
  box(x,lower-9.17,(start+finish)*.5,5.52,6.56,finish-start,0x8e7762);
  const end=x>752?267:273;
  for(let j=0;j<8;j++){
   const d=range(.057,.21),z=range(87,end-26),len=Math.min(end-z,range(17,57));
   box(x+2.775,lower-6.86-.68*j,z+len*.5,.052,d,len,tint(0x806756,range(.64,1.36)))
  }
  for(let z=75;z<end;z+=14.1){
   box(x+2.82,lower-6.17,z,.34,4.6,1.36,0x544237);
   for(let u of [-1,1])bar([x+2.71,lower-6+u,z],[x+3.15,lower-6+u,z],.29,0x87796b)
  }
 }
 for(let j=0;j<17;j++){
  const z=75+j*14.1,w=108-Math.max(0,z-270)*1.08;
  box(676+w*.5,lower-4.08,z,w,4.82,2.8,tint(0x8c765e));
 }
 // Hardware visible from below in V09 06:01. A short loose black
 // loop passes over the outside bearer rather than hanging in the path.
 const loop=new T.CatmullRomCurve3([[765,-3,128],[774,-5,128],[777,-9,127],
  [775,-13,126],[771,-14.7,124],[769,-12,123],[766,-6,122]].map(p=>V(...p)));
 const cable=loop.getPoints(21);
 for(let j=1;j<cable.length;j++)segment(cable[j-1],cable[j],.31,0x292729);
 seed('beneath-deck');
 for(let k=0;k<740;k++){
  const x=range(664,828),z=range(74,293),y=rearY(x,z);
  if(y>=lower-10||Math.abs(rearY(x+1,z)-rearY(x-1,z))>1.5)continue;
  const wide=range(.36,2.47);
  inst('ball',x,y+.054,z,wide*.61,wide*range(.19,.56),wide,tint([0x8a7e6b,0x605843,0x7a694b,0xb7a275,0x645541][k%5]),range(-3,3));
  if(k%10===0)inst('spray',x,y+.32,z,4.55,2.8,4.55,tint(0x538147),range(-3,3))
 }
 // Weathered stones and low vegetation emerge beyond the deepest shade.
 for(let k=0;k<158;k++){
  const x=range(688,794),z=range(71,213),y=rearY(x,z);
  if(k%8===0)inst('rubble'+((k/8)%4),x,y,z,3,1.8,4,tint(0x796c56),range(0,6));
  else if(z<112||x>772)inst('spray',x,y+.34,z,range(2,5),range(2,4),range(2,6),tint(0x517339),range(0,6));
 }
 bind('L38',true);
 // V09 04:25 and the return pass: the decking is cut flush with the
 // diagonal fascia, not a staircase of square-cut plank ends.
 const boardCorner=[],boardTones=[];
 const template=new T.BoxGeometry(1,1,1).toNonIndexed().attributes.position;
 for(let i=0;i<54;i++){
  const z=72+(i+.5)*238/54,w=108-Math.max(0,z-269);
  // Include the tiny air gap between adjacent boards in the footprint.
  tread(676,72+i*238/54,w,238/54+.001,lower);
  const tone=tint(0x79777a,range(.93,1.052));
  if(z<267)box(676+w*.5,lower-.85,z,w,1.62,238/54-.161,tone);
  else for(let j=0;j<template.count;j++){
   const v=z+template.getZ(j)*(238/54-.161);
   boardCorner.push(template.getX(j)<0?676:784-Math.max(0,v-269),lower-.85+template.getY(j)*1.62,v);
   boardTones.push(tone.r,tone.g,tone.b);
  }
 }
 const cornerBoards=new T.BufferGeometry();
 cornerBoards.setAttribute('position',new T.Float32BufferAttribute(boardCorner,3));
 cornerBoards.setAttribute('color',new T.Float32BufferAttribute(boardTones,3));
 cornerBoards.computeVertexNormals();
 const mitre=mesh(cornerBoards,0xfdfdfa);mitre.material.vertexColors=true;mitre.material.name='cube';
 box(784,lower-3.8,170,2.17,7.17,197,deck);
 box(730,lower-3.8,72,108,7.17,2.34,0x827e76);
 box(710,lower-3.8,310,68,7.17,2.3,deck);
 box(763.5,lower-3.7,289.5,59.16,7.17,2.32,deck,[0,Math.PI/4,0]);
 box(763.5,lower-.39,289.5,59.21,.72,2.43,0x646167,[0,Math.PI/4,0]);
 // The X railing wraps around the clipped corner, sharing the post by
 // the white pot. Only the straight edge parallel to the gate-side fence
 // is open to the path. Keep it free of invisible walk barriers too.
 railRun(677,72,783,72,3,lower);
 railRun(783,72,783,269,5,lower,true);
 railRun(783,269,743,309,1,lower,true);
 // Small objects observed on the video. Their positions can change.
 for(const [x,z,r,h,c,deckY] of [[630,285,4,5,0xa7947e,upper],[630,275,4,6,0x44484a,upper],[629,263,4,6,0x7d8d8a,upper],[628,251,4,6,0xc4967c,upper],[669,299,5.9,7.6,0x47474a,upper],[774,265,5.2,4.8,0xf1eee9,lower],[774,223,6.83,9,0x383637,lower]]){
  pot(x,deckY,z,r,h,c);lily(x,deckY+h,z,r*.84)
 }
 pot(652,upper,278,7.5,9.87,0x857a6e);
 for(let i=0;i<7;i++){
  const a=2.399*i,x=650+11.4*Math.sin(a),z=278+12.5*Math.cos(a),h=upper+35+3*Math.sin(a);
  bar([652,upper+9,278],[650,upper+27,279],.62,0x7d6657);
  bar([650,upper+27,279],[x,h,z],.37,0x796146);
  inst('spray',x,h,z,8,5.4,7.5,tint(0x547e4c),a);
 }
 bar([777,lower,216],[777,lower+52,216],.57,0x56595b);
 const oval=new T.CylinderGeometry(1,.95,.84,48);
 oval.scale(7.3,1,9.32);oval.applyQuaternion(new T.Quaternion().setFromEuler(new T.Euler(.19,.12,1.3)));
 oval.translate(778,lower+53,216);mesh(oval,0xacb4bf);
 bar([777,lower+51,216],[778,lower+53,216],.88,0x62635e);
 // The hose, nozzle and fabric bag tie the upper terrace back to the gate.
 bind('L42',false);
 bar([625,landing,319],[625,landing+17,319],.6,0x44544f);
 bar([625,landing+17,319],[629,landing+17,319],.86,0x3c927d);
 bar([648,upper+16.1,311],[648,upper+16.1,307],1.21,0x18747a);
 bar([648,upper+16.1,311],[648,upper+16.1,313.5],.93,0x243c3f);
 bar([648,upper+16.1,307],[648,upper+16.1,303],.91,0x579086);
 // The apron sits just below the first flag in ref-gate.
 // A short perforated drain lies *alongside* it, against the timber fascia.
 for(const [x,y,len] of [[658,landing-1.49,19],[678,landing-6.78,18.8]]){
  box(x,y-.39,315.3,len,.94,3.22,0x4c4943);
  for(const s of [-1,1])box(x,y+.12,315.3+s*1.44,len,.24,.38,0x938f89);
  for(let j=0;j<19;j++)box(x+(j-9)*len/19,y+.11,315.3,.43,.28,2.74,0x939293);
 }
 const bag=new T.CylinderGeometry(7.9,6.8,20,36,8,true),attr=bag.getAttribute('position');
 const rim=[];
 for(let k=0;k<attr.count;k++){
  const x=attr.getX(k),y=attr.getY(k),z=attr.getZ(k),a=Math.atan2(x,z),w=1+.081*Math.sin(5*a+y*.22)+.04*Math.cos(9*a-y*.45);
  attr.setXYZ(k,x*w+.16*y,y+1.04*Math.sin(4*a+y*.11)-.13*x,z*w*.59-.075*y);
  if(k<36)rim.push(V().fromBufferAttribute(attr,k));
 }
 const fabric=landing+8.1;
 bag.computeVertexNormals();bag.translate(664.6,fabric,316.6);
 mesh(bag,0x257a70).material.side=T.DoubleSide;
 const seam=new T.TubeGeometry(new T.CatmullRomCurve3(rim,true),60,.28,6,true);
 mesh(seam.translate(664.6,fabric,316.6),0x306e67);
 inst('tube',665,fabric+5,316,7,.32,4.16,0x153b32);
 for(let sign of [-1,1]){
  const pts=[];
  for(let j=0;j<=12;j++){
   const t=j*Math.PI/12;
   pts.push(V(666+3.9*Math.cos(t),fabric+9.4+3.5*Math.sin(t),316+sign*4))
  }
  mesh(new T.TubeGeometry(new T.CatmullRomCurve3(pts),16,.38,6),0x285a53);
 }
 // The slack braided hose passes around the open panel and drapes over
 // the risers, leaving the pavers and the route through the gate clear.
 const route=[[629,17,319],[631,10,318],[636,.3,317],[646,-1.74,318],[655,-1.76,318],
  [662,.05,321],[661,-.51,324],[653,-.54,330],[655,-.54,335],[663,-.56,335],
  [667,-.39,332],[668.6,-1.08,331],[670.8,-5.74,329],[677,-5.72,324],[685,-5.73,326],
  [687.8,-5.55,326],[689,-6.13,325],[692,-10.72,322],[703,-10.4,320],[708,-10.33,323],
  [706,-10.35,325],[697,-10.35,323],[691,-10.62,320],[688,-6.76,318],[680,-6.98,318],
  [672,-5.15,320],[669,2.2,322],[661,18.45,322],[655,24.56,317],[648,25.1,313]];
 const hose=new T.TubeGeometry(new T.CatmullRomCurve3(route.map(([x,y,z])=>V(x,y+landing,z))),380,.42,8);
 const yarn=[];
 for(let k=0;k<hose.attributes.uv.count;k++){
  const a=hose.attributes.uv.getX(k)*177,b=hose.attributes.uv.getY(k)*4;
  const c=new T.Color((a+b)%2<.59?0x409caa:0x253338);
  yarn.push(c.r,c.g,c.b);
 }
 hose.setAttribute('color',new T.Float32BufferAttribute(yarn,3));
 const braid=mesh(hose,0xfefdfb);braid.material.vertexColors=true;braid.material.flatShading=false;
 bind(null,false);
};
