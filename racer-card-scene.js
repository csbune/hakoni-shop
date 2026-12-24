import {buildReferenceTruck} from "./racer-reference-body.js?v=reference-r20";
// Mounted only on request in the V3 Racer card. Photo reference geometry with the approved motion-lab path.
// The opening and moving frames use one shared, rear-open model.
export function mountRacer(host, hooks) {
  const T=window.THREE;
  if(!T||!host)throw new Error('Racer renderer unavailable');
  let disposed=false;
  let renderer;
  // The locked photographic palette is display-space sRGB. Both engines
  // apply this same matte shading to that palette; the GPU decodes/encodes
  // sources exactly once, not PBR-lighting values mistaken for linear RGB.
  const shadeAxis=[-.35,.89,.40], shadeNorm=Math.hypot(...shadeAxis);
  const shadeDirection=shadeAxis.map(x=>x/shadeNorm), matteFill=.76, matteKey=.28;
  // Canvas2D fallback: draw the same moving 3D geometry and camera, not warped video frames.
  // This also renders on preview browsers that intentionally disable WebGL.
  function canvasRenderer() {
    const domElement=document.createElement('canvas');
    const ctx=domElement.getContext('2d',{alpha:false});
    if(!ctx)throw new Error('No Canvas2D');
    let cached=null, ratio=1, width=1,height=1,rw=1,rh=1,pixels,depth;
    const textureCache=new WeakMap();
    function sourceTexture(mat){
      const tex=mat.map,image=tex&&tex.image;
      if(!image||!image.getContext)return null;
      if(!textureCache.has(tex)){
        const {width:w,height:h}=image;
        const bytes=image.getContext('2d').getImageData(0,0,w,h).data;
        textureCache.set(tex,{w,h,bytes,repeatX:tex.repeat.x,repeatY:tex.repeat.y});
      }
      return textureCache.get(tex);
    }
    const raster=document.createElement('canvas');
    const rasterCtx=raster.getContext('2d');
    function triangle(ax,ay,az,bx,by,bz,cx,cy,cz,mat,light,u,v,j,k,l,ia,ib,ic) {
      const x0=Math.max(0,Math.floor(Math.min(ax,bx,cx)));
      const y0=Math.max(0,Math.floor(Math.min(ay,by,cy)));
      const x1=Math.min(rw-1,Math.ceil(Math.max(ax,bx,cx)));
      const y1=Math.min(rh-1,Math.ceil(Math.max(ay,by,cy)));
      const a0=by-cy,a1=cx-bx,b0=cy-ay,b1=ax-cx;
      const denominator=a0*(ax-cx)+a1*(ay-cy);
      if(denominator>=-.015)return;
      const inv=1/denominator;
      const data=pixels.data, tex=mat.tex;
      const r=mat.rgb[0]*light,g=mat.rgb[1]*light,b=mat.rgb[2]*light;
      const ul=tex?u.getX(l)*ic:0,vl=tex?v.getY(l)*ic:0;
      const ua=tex?u.getX(j)*ia-ul:0,ub=tex?u.getX(k)*ib-ul:0,va=tex?v.getY(j)*ia-vl:0,vb=tex?v.getY(k)*ib-vl:0;
      const wa=ia-ic,wb=ib-ic;
      for(let y=y0;y<=y1;y++){
        let a=(a0*(x0+.5-cx)+a1*(y+.5-cy))*inv;
        let w=(b0*(x0+.5-cx)+b1*(y+.5-cy))*inv;
        const da=a0*inv,dw=b0*inv;
        for(let x=x0,i=y*rw+x0;x<=x1;x++,i++,a+=da,w+=dw){
          if(a<-.00001||w<-.00001||a+w>1.00001)continue;
          const z=cz+a*(az-cz)+w*(bz-cz);
          if(z>=depth[i])continue;
          depth[i]=z;
          const px=i*4;
          if(tex){
            const q=(wa===0&&wb===0&&ic===1)?1:1/(ic+a*wa+w*wb);
            const tx=(ul+a*ua+w*ub)*q*tex.repeatX,ty=(vl+a*va+w*vb)*q*tex.repeatY;
            const ix=Math.min(tex.w-1,(tx-Math.floor(tx))*tex.w|0);
            const iy=Math.min(tex.h-1,(1-(ty-Math.floor(ty)))*tex.h|0);
            const off=4*(iy*tex.w+ix),src=tex.bytes;
            data[px]=src[off]*light;data[px+1]=src[off+1]*light;data[px+2]=src[off+2]*light;
          }else{
            data[px]=r;data[px+1]=g;data[px+2]=b;
          }
          data[px+3]=255;
        }
      }
    }
    const n=new T.Matrix3(), mv=new T.Matrix4(), project=new T.Matrix4();
    const lamp=new T.Vector3(...shadeDirection);
    const raw=document.createElement('canvas');
    raw.width=raw.height=128;const sg=raw.getContext('2d');
    const gr=sg.createRadialGradient(64,64,5,64,64,61);gr.addColorStop(0,'rgba(65,65,65,.23)');gr.addColorStop(1,'rgba(65,65,65,0)');
    sg.fillStyle=gr;sg.fillRect(0,0,128,128);
    const projected=new T.Vector3();
    function point(cam,x,y,z) {
      projected.set(x,y,z).project(cam);
      return [(projected.x+1)*width/2,(1-projected.y)*height/2];
    }
    function shadow(cam,x,z,w,d,opacity) {
      const a=point(cam,x,0,z),b=point(cam,x+w,0,z),c=point(cam,x,0,z+d);
      ctx.save();ctx.globalAlpha=opacity;
      ctx.transform(b[0]-a[0],b[1]-a[1],c[0]-a[0],c[1]-a[1],a[0],a[1]);
      ctx.drawImage(raw,-1,-1,2,2);ctx.restore();
    }
    function castShadow(cam) {
      // A soft, neutral cast shadow on white, using the same vehicle transform.
      const points=[];
      for(const x of [-1.97,1.98])for(const y of [.69,1.42])for(const z of [-.46,.74]){
        projected.set(x,y,z).applyMatrix4(truck.matrixWorld);
        points.push(point(cam,projected.x+projected.y*.167,0,projected.z-projected.y*.133));
      }
      const cross=(a,b,c)=>(b[0]-a[0])*(c[1]-a[1])-(b[1]-a[1])*(c[0]-a[0]);
      points.sort((a,b)=>a[0]-b[0]||a[1]-b[1]);
      const lower=[],upper=[];
      for(const entry of points){while(lower.length>1&&cross(lower[lower.length-2],lower.at(-1),entry)<=0)lower.pop();lower.push(entry);}
      for(const entry of points.reverse()){while(upper.length>1&&cross(upper[upper.length-2],upper.at(-1),entry)<=0)upper.pop();upper.push(entry);}
      const shape=lower.slice(0,-1).concat(upper.slice(0,-1));
      ctx.save();ctx.fillStyle='rgba(63,63,63,.248)';ctx.filter='blur(2px)';
      ctx.beginPath();shape.forEach(([x,y],i)=>i?ctx.lineTo(x,y):ctx.moveTo(x,y));ctx.closePath();ctx.fill();ctx.restore();
    }
    return {
      domElement,shadowMap:{},
      setPixelRatio(r){ratio=r;},
      setSize(w,h){
        width=w;height=h;domElement.width=Math.round(w*ratio);domElement.height=Math.round(h*ratio);
        const scale=Math.min(ratio,820/w,460/h);
        rw=Math.max(1,Math.round(w*scale));rh=Math.max(1,Math.round(h*scale));
        raster.width=rw;raster.height=rh;
        pixels=rasterCtx.createImageData(rw,rh);depth=new Float32Array(rw*rh);
      },
      render(root,cam) {
        scene.updateMatrixWorld();cam.updateMatrixWorld();
        if(!cached) {
          cached=[];
          root.traverse(m=>{
            if(!m.isMesh||m.material.isShadowMaterial)return;
            const g=m.geometry,a=g.getAttribute('position'), na=g.getAttribute('normal'), uv=g.getAttribute('uv');
            const idx=g.getIndex(), faces=[];
            const materials=Array.isArray(m.material)?m.material:[m.material];
            const groups=materials.length>1?g.groups:[{start:0,count:idx?idx.count:a.count,materialIndex:0}];
            const facecolor=materials.map(mat=>{
              const display=mat.userData.flatColor ?? mat.userData.displayHex;
              const color=display===undefined?mat.color.clone().convertLinearToSRGB():new T.Color(display);
              return {rgb:[color.r*255,color.g*255,color.b*255],tex:uv?sourceTexture(mat):null,
                      floor:mat.userData.shadeFloor || 0};
            });
            for(const g of groups)for(let s=g.start;s<g.start+g.count;s+=3){
              const j=idx?idx.getX(s):s, k=idx?idx.getX(s+1):s+1,l=idx?idx.getX(s+2):s+2;
              faces.push([j,k,l,na.getX(j),na.getY(j),na.getZ(j),facecolor[g.materialIndex]]);
            }
            cached.push({m,a,uv,pos:new Float32Array(a.count*3),clip:new Float32Array(a.count),faces});
          });
        }
        ctx.setTransform(ratio,0,0,ratio,0,0);
        ctx.fillStyle='#fff';ctx.fillRect(0,0,width,height);
        castShadow(cam);
        for(const wheel of wheels){
          projected.copy(wheel.position).applyMatrix4(truck.matrixWorld);
          const x=projected.x,z=projected.z;
          shadow(cam,x,z,.44,.36,.61);
        }
        project.multiplyMatrices(cam.projectionMatrix,cam.matrixWorldInverse);
        pixels.data.fill(0);depth.fill(Infinity);
        for(const {m,a,uv,pos,clip,faces} of cached){
          if(!m.visible)continue;
          n.getNormalMatrix(m.matrixWorld);
          const ne=n.elements,e=mv.multiplyMatrices(project,m.matrixWorld).elements;
          const arr=a.array;
          for(let i=0;i<arr.length;i+=3){
            const x=arr[i],y=arr[i+1],z=arr[i+2];
            const iw=1/(e[3]*x+e[7]*y+e[11]*z+e[15]);
            clip[i/3]=iw;
            pos[i]=((e[0]*x+e[4]*y+e[8]*z+e[12])*iw+1)*rw/2;
            pos[i+1]=(1-(e[1]*x+e[5]*y+e[9]*z+e[13])*iw)*rh/2;
            pos[i+2]=(e[2]*x+e[6]*y+e[10]*z+e[14])*iw;
          }
          for(const [j,k,l,xn,yn,zn,mat] of faces){
            const a1=3*j,b1=3*k,c1=3*l;
            const ax=pos[a1],ay=pos[a1+1],bx=pos[b1],by=pos[b1+1],cx=pos[c1],cy=pos[c1+1];
            if((bx-ax)*(cy-ay)-(cx-ax)*(by-ay)>=-.015)continue;
            const normal=lamp.x*(ne[0]*xn+ne[3]*yn+ne[6]*zn)+lamp.y*(ne[1]*xn+ne[4]*yn+ne[7]*zn)+lamp.z*(ne[2]*xn+ne[5]*yn+ne[8]*zn);
            const light=Math.max(mat.floor,matteFill+matteKey*Math.max(0,normal));
            triangle(ax,ay,pos[a1+2],bx,by,pos[b1+2],cx,cy,pos[c1+2],mat,light,uv,uv,j,k,l,clip[j],clip[k],clip[l]);
          }
        }
        rasterCtx.putImageData(pixels,0,0);
        ctx.imageSmoothingEnabled=true;ctx.imageSmoothingQuality='high';
        ctx.drawImage(raster,0,0,width,height);
      }
    };
  }

  function configure(next,backend) {
    renderer=next;host.dataset.renderer=backend;
    const canvas=renderer.domElement;
    canvas.className='card-racer-canvas';canvas.setAttribute('aria-hidden','true');
    host.replaceChildren(canvas);
    renderer.setPixelRatio(Math.min(devicePixelRatio||1,1.5));
    renderer.outputEncoding=T.sRGBEncoding;
    renderer.toneMapping=T.NoToneMapping;
    renderer.shadowMap.enabled=true;
    renderer.shadowMap.type=T.PCFSoftShadowMap;
    if (backend==='webgl') {
      canvas.addEventListener('webglcontextlost',event=>{
        event.preventDefault();
        if(disposed||renderer.domElement!==canvas)return;
        if(!switchToCanvas()||!size())fail();
      });
    }
  }
  try {
    // Probe on the same canvas Three uses, not an extra WebGL context.
    const canvas=document.createElement('canvas');
    const parameters={alpha:false,antialias:true,powerPreference:'low-power'};
    const context=canvas.getContext('webgl2',parameters)||canvas.getContext('webgl',parameters);
    if(!context)throw new Error('WebGL unavailable');
    configure(new T.WebGLRenderer({canvas,context,...parameters}),'webgl');
  } catch (_) {
    configure(canvasRenderer(),'canvas');
  }
  const scene = new T.Scene();
  scene.background = new T.Color(0xffffff);
  const camera = new T.OrthographicCamera(-5,5,3,-3,.1,80);
  scene.add(new T.HemisphereLight(0xffffff,0xc3bbb3,.76));
  const sun = new T.DirectionalLight(0xfff8ef, .89);
  // Same shadow slope as castShadow() and the still/clip (.167, .133 per unit height): the old
  // (-3.8,7,6) threw a long shadow that jumped at the start and was cut off at the canvas edge.
  sun.position.set(-1.169,7,.931);sun.castShadow = true;
  sun.shadow.mapSize.set(1024,1024);
  Object.assign(sun.shadow.camera,{left:-6.2,right:6.2,top:6.2,bottom:-6.2,near:.5,far:20});
  sun.shadow.bias=-.001;sun.shadow.normalBias=.025;
  scene.add(sun);
  const fill = new T.DirectionalLight(0xe4eeff,.27);
  fill.position.set(4,2,-5);scene.add(fill);
  const plane = new T.Mesh(new T.PlaneGeometry(100,100),new T.ShadowMaterial({opacity:.22}));
  plane.rotation.x=-Math.PI/2;plane.receiveShadow=true;scene.add(plane);

  function matte(displayHex,map=null,shadeFloor=0) {
    // In r128 a numeric hex is NOT automatically linearized; this conversion
    // must happen before the GPU's linear->sRGB output stage.
    const color=new T.Color(displayHex).convertSRGBToLinear();
    const material=new T.MeshBasicMaterial({color,map,toneMapped:false});
    material.userData.displayHex=displayHex;
    material.userData.shadeFloor=shadeFloor;
    material.customProgramCacheKey=()=> 'hakoni-racer-matte-srgb-v1';
    material.onBeforeCompile=(shader)=>{
      shader.uniforms.racerShadeAxis={value:new T.Vector3(...shadeDirection)};
      shader.uniforms.racerShadeFloor={value:shadeFloor};
      shader.vertexShader='varying vec3 vRacerWorldNormal;\n'+shader.vertexShader.replace(
        '#include <begin_vertex>',
        '#include <begin_vertex>\n vRacerWorldNormal = normalize(mat3(modelMatrix) * normal);');
      shader.fragmentShader=`varying vec3 vRacerWorldNormal;
uniform vec3 racerShadeAxis;
uniform float racerShadeFloor;
`+shader.fragmentShader.replace('#include <encodings_fragment>',`#include <encodings_fragment>
        float racerSurfaceLight = max(racerShadeFloor, ${matteFill} + ${matteKey} * max(0.0, dot(normalize(vRacerWorldNormal), racerShadeAxis)));
        gl_FragColor.rgb = clamp(gl_FragColor.rgb * racerSurfaceLight, 0.0, 1.0);`);
    };
    return material;
  }

  const {truck,wheelRadius,wheels,bed,cargo}=buildReferenceTruck(T,{scene,matte});

  const v=(x,z)=>new T.Vector3(x,0,z);
  // 78.87° forward sweep (half of 157.74°); same reverse endpoint/delivery bearing.
  const reversal=v(2.56,-1.34), reverseStartYaw=77.77095991552446*Math.PI/180;
  const exitDirection=v(Math.cos(reverseStartYaw),-Math.sin(reverseStartYaw));
  const endDirection=v(.18,-.90).normalize();
  const delivery=v(2.20,.34);
  const forward=new T.CubicBezierCurve3(
    v(-1.83,1.11),v(2.0129776328732025,1.1838847755427735),
    reversal.clone().addScaledVector(exitDirection,-.86),reversal.clone()
  );
  const back=new T.CubicBezierCurve3(
    reversal.clone(),reversal.clone().addScaledVector(exitDirection,-.54),
    delivery.clone().addScaledVector(endDirection,.55),delivery.clone()
  );
  const forwardDistance=forward.getLength(),reverseDistance=back.getLength();
  const stopHeading=forward.getTangent(0), startYaw=Math.atan2(-stopHeading.z,stopHeading.x);

  const duration=7.2,driveStart=.37,reversalTime=2.56,driveStop=4.45,tipStart=4.73;
  const clamp=(x,a=0,b=1)=>Math.max(a,Math.min(b,x));
  const mix=(a,b,t)=>a+(b-a)*t;
  const progress=(t,a,b)=>clamp((t-a)/(b-a));
  const ease=t=>t*t*(3-2*t);
  const bedTilt=t=>.71*ease(progress(t,tipStart,5.89))-.71*ease(progress(t,6.56,7.10));
  let time=0,mode='idle',frame=0,startMs=0,angle=.755,begun=false,lastReport=0;
  // The bed is open at the back. Past ~12° of tilt the blocks start
  // sliding, then carry their edge velocity into an uninterrupted fall.
  function seatCargo(t) {
    const threshold=5.15, accel=3.35, gravity=12;
    for(const {dims,z,i,m,start} of cargo) {
      const baseY=dims[1]/2, contact=(time)=>{
        const elapsed=Math.max(0,time-threshold), a=bedTilt(time);
        const x=start+(bed.userData.cargoDatumX||0)-.5*accel*elapsed*elapsed,y=.051+baseY;
        return [bed.position.x+x*Math.cos(a)-y*Math.sin(a),bed.position.y+x*Math.sin(a)+y*Math.cos(a)];
      };
      const release=threshold+Math.sqrt(2*(start+.070)/accel);
      if(t<=release){
        const [x,y]=contact(t);
        m.position.set(x,y,z);m.rotation.set(0,i*.13,bedTilt(t));continue;
      }
      const [x,y]=contact(release), after=contact(release+.001), before=contact(release-.001);
      const vx=(after[0]-before[0])/.002,vy=(after[1]-before[1])/.002;
      const flight=(vy+Math.sqrt(vy*vy+2*gravity*(y-baseY)))/gravity;
      const elapsed=t-release,fall=Math.min(elapsed,flight),tailTime=Math.max(0,elapsed-flight);
      const settling=1-Math.exp(-tailTime/.055);
      const bounce=progress(tailTime,0,.18), inAir=elapsed<flight;
      m.position.set(
        x+vx*(fall+.055*settling),
        inAir?y+vy*fall-.5*gravity*fall*fall:baseY+.036*4*bounce*(1-bounce),
        z+(i===1?-.07:.055)*(fall/flight+.4*settling)
      );
      m.rotation.set(.13*Math.sin((fall/flight)*Math.PI),i*.13+.26*(fall/flight)+.09*settling,
        bedTilt(release)*(1-fall/flight));
    }
  }
  function pose(t, manual=false) {
    // Both segments reach velocity zero at exactly the direction switch.
    // No extra hold is inserted, and the new reverse tangent is the exact
    // negation of the preceding forward tangent (chassis heading does not snap).
    const forwardMotion=t<reversalTime;
    const p=ease(progress(t,driveStart,reversalTime)), q=ease(progress(t,reversalTime,driveStop));
    const path=forwardMotion?forward:back, s=forwardMotion?p:q;
    const point=path.getPointAt(s), dir=path.getTangentAt(s).multiplyScalar(forwardMotion?1:-1);
    truck.position.copy(manual?v(0,0):point);
    truck.rotation.set(0,manual?startYaw:Math.atan2(-dir.z,dir.x),0);
    const signedDist=forwardDistance*p-reverseDistance*q;
    wheels.forEach(w=>{w.rotation.z=manual?0:-signedDist/wheelRadius;});
    bed.rotation.z=bedTilt(t);
    seatCargo(t);
  }
  // Opening projection solved against the original 720px still: both wheel hubs
  // and the front, roof, and rear-bed parallel edges. Shifted perspective puts
  // depth back into the body without changing the approved motion/wheel timing.
  const viewport={aspect:1};
  const refBearing=.4738, refElevation=.3736, refDistance=10.029, refFocal=1019.3078;
  const refHubX=181.88,refHubY=413.08,refHubLocalZ=1.116;
  const lens=new T.PerspectiveCamera(2*Math.atan(360/refFocal)*180/Math.PI,1,.1,80);
  const aim=new T.Vector3(), referenceAim=new T.Vector3();
  const worldUp=new T.Vector3(0,1,0), camRight=new T.Vector3(), camUp=new T.Vector3();
  function draw() {
    const manual=mode==='orbit', asp=viewport.aspect;
    const motionDistance=14,motionRise=8.3-.8;
    const height=Math.max(7.45,4.48*asp)/asp;
    let theta=manual?angle:.755, pitch=Math.atan2(manual?7.5-.86:motionRise,motionDistance);
    let dist=Math.hypot(motionDistance,manual?7.5-.86:motionRise), morph=1;
    if(manual)aim.set(0,.86,0);
    else{
      morph=ease(progress(time,.28,1.36));
      aim.set(truck.position.x*.76+.15,.8,truck.position.z*.76);
      if(morph<1){
        const yaw=refBearing+truck.rotation.y;
        const sh=Math.sin(yaw),ch=Math.cos(yaw),sp=Math.sin(refElevation),cp=Math.cos(refElevation);
        referenceAim.set(-1.29,.482,refHubLocalZ).applyAxisAngle(worldUp,truck.rotation.y).add(truck.position);
        camRight.set(ch,0,-sh);camUp.set(-sh*sp,cp,-ch*sp);
        referenceAim.addScaledVector(camRight,-(refHubX-360)*refDistance/refFocal)
                    .addScaledVector(camUp,-(360-refHubY)*refDistance/refFocal);
        aim.lerp(referenceAim,1-morph);
        theta=mix(yaw,theta,morph);pitch=mix(refElevation,pitch,morph);dist=mix(refDistance,dist,morph);
      }
    }
    const horiz=Math.cos(pitch)*dist;
    camera.position.set(aim.x+horiz*Math.sin(theta),aim.y+Math.sin(pitch)*dist,aim.z+horiz*Math.cos(theta));
    camera.lookAt(aim);
    Object.assign(camera,{left:-height*asp/2,right:height*asp/2,top:height/2,bottom:-height/2});
    camera.updateProjectionMatrix();
    if(morph<1){
      lens.aspect=asp;lens.fov=2*Math.atan(360/(refFocal*Math.min(1,asp)))*180/Math.PI;
      lens.updateProjectionMatrix();
      const perspective=lens.projectionMatrix.elements, out=camera.projectionMatrix.elements;
      for(let i=0;i<16;i++)out[i]=mix(perspective[i]/dist,out[i],morph);
      // Balance the opening card with Dino and Shop without changing the truck's proportions.
      // Use the same easing as the lens handoff so the movement view is unchanged by 1.36s.
      const openingScale=mix(1.18,1,morph);
      out[0]*=openingScale;out[5]*=openingScale;
      camera.projectionMatrixInverse.copy(camera.projectionMatrix).invert();
    }
    renderer.render(scene,camera);
  }
  function switchToCanvas() {
    if(disposed||host.dataset.renderer!=='webgl')return false;
    try {
      const old=renderer;
      configure(canvasRenderer(),'canvas');
      old.dispose();
      return true;
    } catch (_) { return false; }
  }
  function safeDraw() {
    if(disposed)return false;
    try {
      draw();
      if(host.dataset.renderer==='webgl' && renderer.info.programs.some(p=>p.diagnostics?.runnable===false))
        throw new Error('Racer colour shader failed');
      return true;
    } catch (_) {
      if(!switchToCanvas())return false;
      return size();
    }
  }
  function size() {
    const w=host.clientWidth,h=host.clientHeight;
    if(disposed)return false;
    if(!w||!h)return true;
    renderer.setSize(w,h,false);
    viewport.aspect=w/h;
    return safeDraw();
  }
  function pauseRender() {
    if(frame){cancelAnimationFrame(frame);frame=0;}
  }
  function fail() {
    pauseRender();mode='failed';
    hooks.failed();
  }
  function loop(now) {
    if(disposed||mode!=='play')return;
    const next=begun?clamp((now-startMs)/1000,0,duration):0;
    if(begun && host.dataset.renderer==='canvas' && next-time<1/29 && next<duration){frame=requestAnimationFrame(loop);return;}
    time=next;pose(time);
    if(!safeDraw()){fail();return;}
    if(!begun){startMs=performance.now();begun=true;hooks.started();}
    if(disposed||mode!=='play')return;
    if(next-lastReport>=.62){lastReport=next;hooks.progress();}
    if(time<duration)frame=requestAnimationFrame(loop);
    else{frame=0;mode='finished';hooks.ended();}
  }
  const observeSize=new ResizeObserver(()=>{
    if(!disposed&&!size())fail();
  });
  observeSize.observe(host);
  pose(0);
  if(!size()){
    observeSize.disconnect();
    throw new Error('Racer WebGL and Canvas unavailable');
  }
  return {
    start(){
      if(disposed||mode==='play')return;
      pauseRender();mode='play';time=0;begun=false;lastReport=0;
      pose(0);startMs=performance.now();frame=requestAnimationFrame(loop);
    },
    reset(){
      if(disposed)return;
      pauseRender();mode='idle';time=0;pose(0);
      if(!safeDraw())fail();
    },
    destroy(){
      if(disposed)return;
      disposed=true;pauseRender();observeSize.disconnect();
      const geometries=new Set(),materials=new Set(),textures=new Set();
      scene.traverse(node=>{
        if(node.geometry)geometries.add(node.geometry);
        if(node.material)for(const m of [].concat(node.material))materials.add(m);
        if(node.shadow?.map)node.shadow.map.dispose();
      });
      geometries.forEach(geo=>geo.dispose());
      materials.forEach(mat=>{if(mat.map)textures.add(mat.map);mat.dispose();});
      textures.forEach(tex=>tex.dispose());
      if(renderer.dispose)renderer.dispose();
      if(renderer.forceContextLoss)renderer.forceContextLoss();
      host.replaceChildren();
    }
  };
}
