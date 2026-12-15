// Static skylight visibility in garden units. Integrate the leaf volume above
// a point. The cone expands with height so branches soften into one canopy.
// Independent of the seasonal/metric solver. No direct sun is baked here.
globalThis.canopyField=function(T,world){
 const W=144,H=88,L=48;
 // Keep the same sampler bound when S23 is hidden or shown. Only the
 // rendered sky occlusion is refreshed, never the garden's solar data.
 const tex=new T.DataTexture(new Uint8Array(W*H*L),W*8,H*6,T.RedFormat);
 tex.magFilter=tex.minFilter=T.LinearFilter;
 const refresh=()=>fillCanopy(tex,world.pickable,W,H,L);
 refresh();
 world.root.addEventListener('gumvisibility',refresh);
 tex.addEventListener('dispose',()=>world.root.removeEventListener('gumvisibility',refresh));
 return tex;
};
function fillCanopy(tex,objects,W,H,L){
 const layer=W*H,step=8;
 const cover=new Float32Array(layer*L),shadow=new Float32Array(layer),tmp=new Float32Array(layer),map=new Uint8Array(layer*L);
 function splat(x,y,z,s,density){
  const u=x/step+9,v=z/step+8,l=Math.max(0,Math.min(L-1,Math.round((y+72)/step)));
  const r=Math.max(.92,s/step),x1=Math.min(W-1,Math.ceil(u+r)),y1=Math.min(H-1,Math.ceil(v+r));
  for(let j=Math.max(0,Math.floor(v-r));j<=y1;j++)for(let i=Math.max(0,Math.floor(u-r));i<=x1;i++){
   const w=Math.max(0,1-((i-u)**2+(j-v)**2)/(r*r));cover[layer*l+j*W+i]+=density*w
  }
 }
 const opacity={leaf:.18,strap:.078,banana0:.61,banana1:.61,banana2:.61,banana3:.61,umbel:.09,bloomCap:.34,eucalypt:.064,spray:.185,
  pot:.63,bole:.56};
 for(const o of objects){
  if(!o.isInstancedMesh||!o.count||!opacity[o.name])continue;
  const m=o.instanceMatrix.array,k=opacity[o.name];
  for(let j=0;j<o.count;j++){
   const i=16*j,center=o.name==='leaf'||o.name==='strap'||o.name.startsWith('banana')?.48:0;
   const w=Math.hypot(m[i],m[i+1],m[i+2]),d=Math.hypot(m[i+8],m[i+9],m[i+10]);
   // Cover the length of a trunk, not just its midpoint, including the
   // foot of the gum. It follows the existing visibility and disposal hooks.
   if(o.name==='bole'){
    const n=Math.min(32,Math.max(1,Math.ceil(Math.hypot(m[i+4],m[i+5],m[i+6])/step)));
    for(let p=0;p<n;p++){
     const f=(p+.5)/n-.5;
     splat(m[i+12]+f*m[i+4],m[i+13]+f*m[i+5],m[i+14]+f*m[i+6],(w+d)*(.64-.15*f),k*Math.min(1,w*d/45));
    }
   }else{
    splat(m[i+12]+center*m[i+4],m[i+13]+center*m[i+5],m[i+14]+center*m[i+6],(w+d)*.48,k*Math.min(1,w*d/65))
   }
  }
 }
 for(let l=L-1;l>=0;l--){
  for(let j=1;j<H-1;j++)for(let i=1;i<W-1;i++){
   const k=j*W+i,idx=l*layer+k;
   tmp[k]=(.61*shadow[k]+.195*(shadow[k+1]+shadow[k-1]));
   map[idx]=Math.round(255*(1-Math.exp(-.72*shadow[k]-.18*cover[idx])))
  }
  for(let j=1;j<H-1;j++)for(let i=1;i<W-1;i++){
   const k=j*W+i;
   shadow[k]=Math.min(4.4,cover[l*layer+k])+.932*(.61*tmp[k]+.195*(tmp[k-W]+tmp[k+W]))
  }
 }
 // 8 × 6 tiles for WebGL1-compatible trilinear sampling from a 2D texture.
 const pixels=tex.image.data;
 for(let l=0;l<L;l++)for(let j=0;j<H;j++){
  const base=l*layer+j*W;pixels.set(map.subarray(base,base+W),((l>>3)*H+j)*W*8+(l%8)*W)
 }
 tex.needsUpdate=true;
}

// V10 at 00:03. Sample a narrow vertical core inside the gum's trunk.
// Remove low-frequency illumination so the live sun shades the grooves.
// This is height / albedo detail only. No background or silhouette is used.
globalThis.gardenBarkRelief=function(T,schedule){
 const w=128,h=512,bytes=new Uint8Array(w*h);bytes.fill(128);
 const map=new T.DataTexture(bytes,w,h,T.RedFormat);
 map.wrapS=map.wrapT=T.MirroredRepeatWrapping;
 map.magFilter=T.LinearFilter;map.minFilter=T.LinearMipmapLinearFilter;
 map.anisotropy=4;map.generateMipmaps=true;map.needsUpdate=true;
 if(location.protocol==='file:'||typeof img!=='function')return map;
 let live=true;
 map.addEventListener('dispose',()=>{live=false});
 const picture=new Image();picture.src=img('V10_003');
 picture.decode().then(()=>{
  if(!live||picture.naturalWidth!==1280||picture.naturalHeight!==720)return;
  const canvas=document.createElement('canvas');canvas.width=w;canvas.height=h;
  const ctx=canvas.getContext('2d',{willReadFrequently:true});
  ctx.drawImage(picture,519,24,82,351,0,0,w,h);
  const rgba=ctx.getImageData(0,0,w,h).data;
  const luma=new Float32Array(w*h),blur=new Float32Array(w*h);
  for(let i=0;i<luma.length;i++)luma[i]=.25*rgba[4*i]+.6*rgba[4*i+1]+.15*rgba[4*i+2];
  for(let y=0;y<h;y++)for(let x=0;x<w;x++){
   let sum=0;
   for(let dx=-13;dx<=13;dx++)sum+=luma[y*w+Math.max(0,Math.min(w-1,x+dx))];
   blur[y*w+x]=sum/27;
  }
  for(let y=0;y<h;y++)for(let x=0;x<w;x++){
   let sum=0;
   for(let dy=-14;dy<=14;dy+=2)sum+=blur[Math.max(0,Math.min(h-1,y+dy))*w+x];
   bytes[y*w+x]=Math.max(0,Math.min(255,128+2.94*(luma[y*w+x]-sum/15)));
  }
  map.needsUpdate=true;schedule();
 }).catch(()=>{/* Procedural grain remains available offline. */});
 return map;
};

// Read four physical surfaces from the owner's photographs at runtime. The
// source pixels and EXIF stay on the local device. All mapping is world-space.
globalThis.fieldSurfaces=function(T,schedule){
 const n=384,a=new Uint8Array(n*n*4);a.fill(128);
 const atlas=new T.DataTexture(a,n,n,T.RGBAFormat);
 atlas.wrapS=atlas.wrapT=T.MirroredRepeatWrapping;
 atlas.minFilter=T.LinearMipmapLinearFilter;atlas.magFilter=T.LinearFilter;
 atlas.anisotropy=4;atlas.generateMipmaps=true;atlas.needsUpdate=true;
 let live=true;atlas.addEventListener('dispose',()=>{live=false});
 const load=async(name,regions)=>{
  const source=new Image();source.src=img(name);await source.decode();
  if(!live)return;
  const canvas=document.createElement('canvas');canvas.width=canvas.height=n;
  const ctx=canvas.getContext('2d',{willReadFrequently:true});
  for(const [channel,x,y,w,h] of regions){
   ctx.drawImage(source,x,y,w,h,0,0,n,n);
   const d=ctx.getImageData(0,0,n,n).data;
   let s=0,s2=0;
   for(let i=0;i<d.length;i+=4){
    const l=d[i]*.27+d[i+1]*.58+d[i+2]*.15;s+=l;s2+=l*l
   }
   const mean=s/n/n,k=46/Math.max(9,Math.sqrt(s2/n/n-mean**2));
   for(let i=0;i<d.length;i+=4){
    const l=d[i]*.27+d[i+1]*.58+d[i+2]*.15;
    a[i+channel]=Math.min(255,Math.max(0,128+(l-mean)*k))
   }
  }
  atlas.needsUpdate=true;schedule()
 };
 if(location.protocol!=='file:'&&typeof img==='function')Promise.allSettled([
  load('V09_492_full',[[0,268,1445,430,430]]),
  load('ref-gate',[[1,333,720,398,550],[2,641,3360,372,199],[3,32,2871,337,97]])
 ]).then(list=>{if(list.some(x=>x.status==='rejected'))console.warn('部分现场纹理未载入，保留程序化材质')});
 return atlas
};
