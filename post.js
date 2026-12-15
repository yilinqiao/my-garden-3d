// Three r160. Linear scene colour + depth, half-resolution contact shadows,
// then a depth-aware composite and the renderer's own display transform.
globalThis.gardenPost = function gardenPost(T, renderer, interactive, reference, fine) {
  'use strict';
  const gl = renderer.getContext();
  const fallback = {render:(scene,camera)=>renderer.render(scene,camera),dispose(){}};
  if (!renderer.capabilities.isWebGL2 || renderer.capabilities.logarithmicDepthBuffer) return fallback;

  const premul = gl.getContextAttributes()?.premultipliedAlpha !== false;
  const hdr = !!gl.getExtension('EXT_color_buffer_float');
  const samples = fmt => Array.from(gl.getInternalformatParameter(gl.RENDERBUFFER,fmt,gl.SAMPLES)||[]);
  const depths = samples(gl.DEPTH_COMPONENT24);
  const colours = samples(hdr ? gl.RGBA16F : gl.RGBA8);
  if(reference&&!hdr)throw Error('Ultra requires a floating point framebuffer');
  const msaa = interactive||reference?0:([4,2].find(n=>depths.includes(n)&&colours.includes(n)) || 0);
  const depth = new T.DepthTexture(1,1,T.UnsignedIntType);
  const target = new T.WebGLRenderTarget(1,1,{
    type:hdr ? T.HalfFloatType : T.UnsignedByteType, depthTexture:depth,
    colorSpace:T.LinearSRGBColorSpace, depthBuffer:true, stencilBuffer:false, samples:msaa
  });
  const mask = new T.WebGLRenderTarget(1,1,{
    depthBuffer:false, stencilBuffer:false, format:T.RedFormat,
    minFilter:T.NearestFilter, magFilter:T.NearestFilter
  });
  const size = new T.Vector2(), inv = new T.Matrix4();
  const uniforms = {
    uPhase:{value:0},uZ:{value:depth}, uC:{value:target.texture}, uAO:{value:mask.texture},
    uPixel:{value:new T.Vector2()}, uGrid:{value:new T.Vector2()},
    uInv:{value:inv}, uFocus:{value:1}, uLens:{value:0}, uRadius:{value:12}
  };
  const vertexShader = `
    varying vec2 vUV;
    void main(){
      vUV = position.xy*.5+.5;
      gl_Position = vec4(position.xy,0.,1.);
    }`;
  const shared = `
    varying vec2 vUV;
    uniform sampler2D uZ;
    uniform vec2 uPixel;
    uniform mat4 uInv;
    uniform float uRadius,uPhase;
    vec3 viewAt(vec2 coord){
      // Depth uses nearest filtering. At half resolution, reconstruct the
      // actual texel centre, including when a sample sits on a pixel edge.
      coord=(floor(coord/uPixel)+.5)*uPixel;
      vec4 p = uInv*vec4(coord*2.-1.,textureLod(uZ,coord,0.).r*2.-1.,1.);
      return p.xyz/p.w;
    }`;
  const contact = new T.ShaderMaterial({
    depthTest:false, depthWrite:false, toneMapped:false, uniforms, vertexShader,
    fragmentShader:shared+`
    const int STEPS=${fine?20:12};
    void main(){
      if(texture2D(uZ,vUV).r>=.999999){gl_FragColor=vec4(1.);return;}
      vec2 centre=(floor(vUV/uPixel)+.5)*uPixel;
      vec3 p = viewAt(centre);
      vec2 h = vec2(uPixel.x,0.), v = vec2(0.,uPixel.y);
      vec3 r=viewAt(centre+h)-p, l=p-viewAt(centre-h);
      vec3 t=viewAt(centre+v)-p, b=p-viewAt(centre-v);
      vec3 dx=abs(r.z)<abs(l.z)?r:l;
      vec3 dy=abs(t.z)<abs(b.z)?t:b;
      vec3 n=cross(dx,dy);
      n*=inversesqrt(max(1e-12,dot(n,n)));
      float scale=max(.0001,min(length(dx),length(dy)));
      float spread=clamp(uRadius/scale,4.,${fine?56:33}.);
      // A stratified, time-invariant sample kernel. Keep neighbouring
      // rotations close enough that fine blades do not acquire noisy halos.
      float phi=uPhase+1.5707963*fract(dot(mod(gl_FragCoord.xy,4.),vec2(.25,.5625)));
      vec2 dir=vec2(cos(phi),sin(phi));
      float occ=0.;
      for(int j=0;j<STEPS;j++){
        dir=mat2(-.737369,.675490,-.675490,-.737369)*dir;
        float s=(float(j)+.5)/float(STEPS);
        vec3 d=viewAt(centre+dir*uPixel*(1.6+spread*s*s))-p;
        float len2=max(.000001,dot(d,d));
        float facing=(dot(n,d)-.23*scale)*inversesqrt(len2);
        occ+=max(0.,facing-.10)*(1.-smoothstep(.03,1.,len2/(uRadius*uRadius)));
      }
      gl_FragColor=vec4(1.-min(.41,occ*${fine?.103:.185}));
    }`
  });
  const composite = new T.ShaderMaterial({
    depthTest:false, depthWrite:false, toneMapped:true, uniforms, vertexShader,
    defines:premul ? {GARDEN_PREMUL:1} : {},
    fragmentShader:shared+`
    uniform sampler2D uC,uAO;
    uniform vec2 uGrid;
    uniform float uFocus,uLens;
    float shadowAt(float z){
      vec2 px=vUV*uGrid-.5, base=floor(px), a=fract(px);
      float weight=.001, sum=.001;
      for(int j=0;j<4;j++){
        vec2 offset=vec2(mod(float(j),2.),floor(float(j)*.5));
        vec2 coord=(base+.5+offset)/uGrid;
        vec2 blend=mix(1.-a,a,offset);
        float dz=(z+viewAt(coord).z)/uRadius;
        float w=blend.x*blend.y/(1.+dz*dz*26.);
        weight+=w;
        sum+=textureLod(uAO,coord,0.).r*w;
      }
      return sum/weight;
    }
    void main(){
      vec4 c=texture2D(uC,vUV);
      float z=-viewAt(vUV).z;
      // Keep the normal walking range sharp. The former ten-tap blur
      // covered nearly all foliage in a close-up. Use it only outside the
      // useful focal interval and fade in continuously as the camera moves.
      float radius=clamp(uLens,0.,1.)*5.*(1.-smoothstep(.065,.24,z/max(uFocus,.01)));
      radius+=uLens*10.0*smoothstep(411.,1095.,z);
      if(radius>.28&&texture2D(uZ,vUV).r<.999999){
        vec4 sum=c;
        float weight=1.;
        vec2 dir=vec2(1.,0.);
        for(int i=0;i<10;i++){
          dir=mat2(-.737369,.675490,-.675490,-.737369)*dir;
          vec2 offset=dir*sqrt((float(i)+.5)*.1)*radius*uPixel;
          float other=-viewAt(vUV+offset).z;
          float w=1.-smoothstep(.01,mix(.075,.5,smoothstep(460.,930.,z)),abs(other-z)/max(z,.01));
          sum+=textureLod(uC,vUV+offset,0.)*w;
          weight+=w;
        }
        c=mix(c,sum/weight,smoothstep(.28,.68,radius));
      }
      if(c.a>.0001)c.rgb/=c.a;
      if(texture2D(uZ,vUV).r<.999999){
        float ao=${fine?'texture2D(uAO,vUV).r':'shadowAt(z)'};
        float lum=dot(c.rgb,vec3(.2126,.7152,.0722));
        float sunlit=smoothstep(.095,.53,lum);
        // The small-scale AO term modulates diffuse sky fill most
        // strongly in shade, preserving sun flecks on the foliage.
        c.rgb*=mix(vec3(.986,1.,1.047),vec3(1.025,1.01,.991),sunlit);
        c.rgb*=mix(ao,1.,.33*sunlit);
        c.rgb+=vec3(.0038,.0046,.0068)*(1.-sunlit);
        // Roll off the outer field a little at eye level. Maps stay flat.
        vec2 r=(vUV-.5)*vec2(1.2,.97);
        c.rgb*=1.-.112*dot(r,r)*smoothstep(0.,.1,uLens);
      }
      gl_FragColor=c;
      #include <tonemapping_fragment>
      #include <colorspace_fragment>
      #ifdef GARDEN_PREMUL
        gl_FragColor.rgb*=gl_FragColor.a;
      #endif
    }`
  });
  const geo=new T.BufferGeometry();
  geo.setAttribute('position',new T.Float32BufferAttribute([-1,-1,0,3,-1,0,-1,3,0],3));
  const screen=new T.Scene(), eye=new T.Camera(), tri=new T.Mesh(geo,contact);
  tri.frustumCulled=false;
  screen.add(tri);
  // Integrate scene radiance, including contact occlusion, before the single
  // ACES/sRGB transform. One additive half-float buffer, no history reprojection.
  const sum=reference&&new T.WebGLRenderTarget(1,1,{
    type:T.HalfFloatType,depthBuffer:false,colorSpace:T.LinearSRGBColorSpace
  });
  const resolve=reference&&new T.ShaderMaterial({
    vertexShader,depthTest:false,depthWrite:false,toneMapped:true,
    uniforms:{history:{value:sum.texture},weight:{value:1}},
    fragmentShader:`
      varying vec2 vUV;
      uniform sampler2D history;
      uniform float weight;
      void main(){
        gl_FragColor=texture2D(history,vUV)*weight;
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }`
  });
  if(reference){
    composite.transparent=true;
    composite.blending=T.CustomBlending;
    composite.blendSrc=T.OneFactor;composite.blendDst=T.OneFactor;
    composite.toneMapped=false;
  }
  // Balanced subpixel pairs. Every row and column is sampled once.
  const sequence=[5,10,1,14,7,8,3,12,4,11,0,15,6,9,2,13];
  const projection=new T.Matrix4();
  let unavailable=false, released=false;
  function render(scene,camera,focusDistance,blurAmount=0,scale=1,index=0){
    const previous=renderer.getRenderTarget();
    if(previous||unavailable||released)return renderer.render(scene,camera);
    renderer.getDrawingBufferSize(size);
    if(!size.x||!size.y)return;
    const k=reference?1:Math.min(scale,1920/Math.max(size.x,size.y),Math.sqrt(1650000/(size.x*size.y)));
    const w=Math.max(2,Math.round(size.x*k)), h=Math.max(2,Math.round(size.y*k));
    const resize=target.width!==w||target.height!==h;
    target.setSize(w,h);
    mask.setSize(fine?w:Math.ceil(w/2),fine?h:Math.ceil(h/2));
    uniforms.uPhase.value=fine?index*2.399963:0;
    uniforms.uPixel.value.set(1/w,1/h);
    uniforms.uGrid.value.set(mask.width,mask.height);
    uniforms.uLens.value=Number.isFinite(blurAmount)?blurAmount:0;
    uniforms.uFocus.value=Number.isFinite(focusDistance)?Math.max(.01,focusDistance):1;
    if(reference){
      sum.setSize(w,h);
      projection.copy(camera.projectionMatrix);
      const p=camera.projectionMatrix.elements;
      p[8]+=(sequence[index]-7.5)/(8*w);
      p[9]+=([1,14,9,6,11,4,0,15,7,8,3,12,13,2,10,5][index]-7.5)/(8*h);
      camera.projectionMatrixInverse.copy(camera.projectionMatrix).invert();
    }
    inv.copy(camera.projectionMatrixInverse);
    const clear=renderer.autoClear;
    try{
      renderer.setRenderTarget(target);
      if(resize&&gl.checkFramebufferStatus(gl.FRAMEBUFFER)!==gl.FRAMEBUFFER_COMPLETE){
        renderer.setRenderTarget(null);target.dispose();target.samples=0;
        renderer.setRenderTarget(target);
        if(gl.checkFramebufferStatus(gl.FRAMEBUFFER)!==gl.FRAMEBUFFER_COMPLETE)throw Error('Unsupported framebuffer');
      }
      if(!renderer.autoClear)renderer.clear();
      renderer.render(scene,camera);
      renderer.setRenderTarget(mask);
      tri.material=contact;renderer.render(screen,eye);
      tri.material=composite;
      if(reference){
        renderer.setRenderTarget(sum);
        if(!index){
          if(gl.checkFramebufferStatus(gl.FRAMEBUFFER)!==gl.FRAMEBUFFER_COMPLETE)throw Error('Ultra framebuffer unavailable');
          gl.clearBufferfv(gl.COLOR,0,[0,0,0,0]);
        }
        renderer.autoClear=false;
        renderer.render(screen,eye);
        renderer.autoClear=clear;
        resolve.uniforms.weight.value=1/(index+1);
        tri.material=resolve;
      }
      renderer.setRenderTarget(null);
      renderer.render(screen,eye);
    }catch(err){
      if(reference)throw err;
      unavailable=true;renderer.setRenderTarget(previous);
      console.warn('Garden post-processing disabled',err);
      renderer.render(scene,camera);
    }finally{
      renderer.autoClear=clear;
      if(reference){
        camera.projectionMatrix.copy(projection);
        camera.projectionMatrixInverse.copy(projection).invert();
      }
      if(renderer.getRenderTarget()!==previous)renderer.setRenderTarget(previous);
    }
  }
  function dispose(){
    if(released)return;
    released=true;
    if(reference){sum.dispose();resolve.dispose()}
    target.dispose();mask.dispose();contact.dispose();composite.dispose();geo.dispose();
  }
  return {render,dispose};
};
