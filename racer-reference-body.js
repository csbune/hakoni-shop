// New photo-referenced geometry for the V3 cardboard dump truck.
// Datum: wheel hubs x=-1.29/+1.30, diameter .964, near hub z=1.105.
// The illustrated opening explicitly omits the former moving rear plank.
export function buildReferenceTruck(T, {scene, matte}) {
  const make = (color,floor=0)=>matte(color,null,floor);
  const random = (seed)=>()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296);
  function paper(name,base,fibre,seed,grain=.23) {
    const c=document.createElement('canvas');c.width=384;c.height=384;
    const g=c.getContext('2d');g.fillStyle=base;g.fillRect(0,0,c.width,c.height);
    const next=random(seed);
    // Soft pressed linear pulp under the colour, not random metallic speckles.
    for(let i=0;i<9400;i++){
      const x=next()*384,y=next()*384;
      g.globalAlpha=(.12+next()*.85)*grain*.52;g.strokeStyle=i%8===0?'#ebc293':fibre;
      g.lineWidth=.32+next()*.78;g.beginPath();g.moveTo(x,y);
      g.lineTo(x+(next()-.5)*.34,y+4+next()*16);g.stroke();
    }
    for(let i=0;i<112;i++){
      g.globalAlpha=next()*grain*.23;g.strokeStyle=fibre;g.lineWidth=.18+next()*.3;
      const x=next()*384;g.beginPath();g.moveTo(x,0);g.lineTo(x+.3,384);g.stroke();
    }
    g.globalAlpha=1;
    const t=new T.CanvasTexture(c);t.name=name+' pigment / vertical cellulose';t.encoding=T.sRGBEncoding;
    t.wrapS=t.wrapT=T.RepeatWrapping;t.anisotropy=4;
    return matte(0xffffff,t);
  }
  function fluteCard(){
    const c=document.createElement('canvas');c.width=672;c.height=96;
    const g=c.getContext('2d');g.fillStyle='#bd8d58';g.fillRect(0,0,672,96);
    // The cut shows two kraft liners with dark alternating cavities and a faint rib in between.
    for(let x=-28;x<700;x+=28){
      g.fillStyle='#3e2a1a';g.beginPath();g.moveTo(x+2,78);g.lineTo(x+14,21);g.lineTo(x+25,78);g.closePath();g.fill();
      g.fillStyle='#73502f';g.beginPath();g.moveTo(x-9,18);g.lineTo(x+1,74);g.lineTo(x+10,18);g.closePath();g.fill();
      g.strokeStyle='#e4b881';g.lineWidth=3.4;
      g.beginPath();g.moveTo(x,78);g.lineTo(x+14,18);g.lineTo(x+28,78);g.stroke();
    }
    g.fillStyle='#e6b983';g.fillRect(0,0,672,12);g.fillRect(0,84,672,12);
    g.fillStyle='#9c6538';g.globalAlpha=.55;g.fillRect(0,11,672,2);g.fillRect(0,82,672,2);g.globalAlpha=1;
    const t=new T.CanvasTexture(c);t.name='cut kraft / 24 open flutes';t.encoding=T.sRGBEncoding;
    t.wrapS=t.wrapT=T.RepeatWrapping;t.anisotropy=6;
    return matte(0xffffff,t);
  }
  const craft=paper('cab side','#d38d43','#8d5d2e',13696,.17);
  const roofMat=paper('unpainted upper kraft','#cd9853','#9e773e',13702,.12);
  const hoodMat=paper('hood kraft','#d39b54','#92713f',4571,.105);
  const frontMat=paper('front kraft','#d88839','#935c30',7249,.20);
  const boardMat=paper('visible chassis kraft','#cc9550','#98703e',4421,.14);
  const inside=paper('seat / inner kraft','#bb7b39','#885425',4428,.17);
  const redMat=paper('vermillion painted fibre','#e73928','#aa2c1b',7265,.095);
  const trayMat=paper('painted bed floor','#cf3725','#9e2e1c',7992,.13);
  const openFlute=fluteCard();
  const lugs=[make(0x363638),make(0x414043),make(0x2f3032)];
  const rubberSkin=make(0x303031), rimMed=make(0xc4c6c7), rimOuter=make(0xe0dfdc), rimInner=make(0x7e8182);
  const rimFace=make(0xe0dfdc), rimDark=make(0xa5a4a3), hubCap=make(0xf1efea);
  const screen=make(0x1e2d39), bumper=make(0x171310), steel=make(0x686263), shaft=make(0x4c4b49);
  const blueRoot=make(0x68a8aa), blueHigh=make(0x82bcbd), blueInset=make(0x4c8589);
  const goldOuter=make(0xead06d,.84), goldCup=make(0xffdf70,.86), goldInset=make(0xd8b653,.78);
  function add(p,name,geometry,material,x=0,y=0,z=0) {
    const m=new T.Mesh(geometry,material);m.name=name;m.position.set(x,y,z);
    m.castShadow=true;m.receiveShadow=true;p.add(m);return m;
  }
  function group(p,name) {const g=new T.Group();g.name=name;p.add(g);return g;}
  function shape(points,holes=[]) {
    const s=new T.Shape();points.forEach(([u,v],i)=>i?s.lineTo(u,v):s.moveTo(u,v));s.closePath();
    for(const poly of holes){const h=new T.Path();poly.forEach(([u,v],i)=>i?h.lineTo(u,v):h.moveTo(u,v));h.closePath();s.holes.push(h);}
    return s;
  }
  function cardXY(p,name,points,holes,z,face,thick=.077) {
    const vt = {
      generateTopUV(_geo,verts,a,b,c) {
        return [a,b,c].map(i=>new T.Vector2(verts[3*i]*.77,verts[3*i+1]*.79));
      },
      generateSideWallUV(_geo,verts,a,b) {
        const dx=verts[3*b]-verts[3*a],dy=verts[3*b+1]-verts[3*a+1],u=Math.hypot(dx,dy)/2.06;
        return [new T.Vector2(0,0),new T.Vector2(u,0),new T.Vector2(u,1),new T.Vector2(0,1)];
      }
    };
    return add(p,name,new T.ExtrudeGeometry(shape(points,holes),{depth:thick,bevelEnabled:false,UVGenerator:vt}),[face,openFlute],0,0,z);
  }
  function board(p,name,w,h,d,mat,x,y,z,normalAxis='y'){
    const geo=new T.BoxGeometry(w,h,d);
    const broad=normalAxis==='x'?[0,1]:normalAxis==='z'?[4,5]:[2,3];
    const uv=geo.getAttribute('uv');
    const udim=[d,d,w,w,w,w];
    const vdim=[h,h,d,d,h,h];
    for(let j=0;j<6;j++)for(let i=j*4;i<(j+1)*4;i++){
      if(!broad.includes(j)){
        // Align flutes along the long edge; the other UV spans the board thickness.
        if(vdim[j]>udim[j])uv.setXY(i,uv.getY(i)*vdim[j]/2.06,uv.getX(i));
        else uv.setXY(i,uv.getX(i)*udim[j]/2.06,uv.getY(i));
      } else uv.setXY(i,uv.getX(i)*Math.max(.7,udim[j]*.72),uv.getY(i)*Math.max(.7,vdim[j]*.78));
    }
    return add(p,name,geo,Array.from({length:6},(_,i)=>broad.includes(i)?mat:openFlute),x,y,z);
  }
  function plank(p,name,from,to,w,thick,mat){
    const dx=to[0]-from[0],dy=to[1]-from[1];
    const b=board(p,name,Math.hypot(dx,dy),thick,w,mat,(from[0]+to[0])/2,(from[1]+to[1])/2,0);
    b.rotation.z=Math.atan2(dy,dx);return b;
  }
  function solid(p,name,w,h,d,mat,x,y,z){return add(p,name,new T.BoxGeometry(w,h,d),mat,x,y,z);}
  function disk(p,name,r,d,mat,x,y,z,axis='z',segments=28){
    const m=add(p,name,new T.CylinderGeometry(r,r,d,segments),mat,x,y,z);
    if(axis==='z')m.rotation.x=Math.PI/2;else if(axis==='x')m.rotation.z=-Math.PI/2;
    return m;
  }
  function lathe(p,name,profile,segments,mat,x,y,z,axis='z'){
    const o=add(p,name,new T.LatheGeometry(profile.map(([r,t])=>new T.Vector2(r,t)),segments),mat,x,y,z);
    if(axis==='z')o.rotation.x=Math.PI/2;else if(axis==='x')o.rotation.z=-Math.PI/2;
    return o;
  }
  function bulge(p,name,profile,thick,mat,x,y,z){
    return add(p,name,new T.ExtrudeGeometry(shape(profile),{depth:thick,bevelEnabled:false}),mat,x,y,z);
  }

  const truck=group(scene,'truck-root');
  const subframe=group(truck,'cardboard-chassis-and-axles');
  const rear=-2.020, split=.675, front=2.069, half=.876, centerZ=.110;
  subframe.position.z=centerZ;
  // Original lifted bed exposes one horizontal corrugated deck and four teal screw mounts.
  const deckY=.999, deckTop=1.038;
  // One cut sheet: the aft platform is genuinely wider under the tipping tray.
  // The two outer knees taper in behind the cab, not through its front slab.
  const deckThick=.078;
  const aft=.890;
  const deckShape=[[-1.843,-aft],[split-.092,-aft],[split+.082,-.930],[front+.031,-.930],
    [front+.031,.930],[split+.082,.930],[split-.092,aft],[-1.843,aft]];
  const sheet=cardXY(subframe,'single corrugated chassis with wide aft deck',deckShape.map(([x,z])=>[x,-z]),[],0,boardMat,deckThick);
  sheet.rotation.x=-Math.PI/2;sheet.position.y=deckY-deckThick/2;
  for(const [i,x] of [-1.29,1.30].entries()){
    disk(subframe,i?'front transverse axle':'rear transverse axle',.054,1.94,shaft,x,.482,0,'z',16);
    for(const side of [-1,1]){
      const z=side*.754;
      solid(subframe,i?'front teal axle saddle':'rear teal axle saddle',.268,.086,.250,blueRoot,x,.921,z);
      disk(subframe,'teal underside fastener',.087,.037,blueRoot,x+.054,.978,z,'y',22);
    }
  }
  for(const [k,x] of [-1.76,-1.13].entries()) for(const side of [-1,1]){
    const z=side*.658;
    disk(subframe,'blue bed-mount washer '+k,.066,.021,blueRoot,x,deckTop+.0105,z,'y',24);
    disk(subframe,'blue hex boss '+k,.040,.036,blueHigh,x,deckTop+.034,z,'y',6);
    disk(subframe,'blue hex bore '+k,.011,.003,blueInset,x,deckTop+.053,z,'y',16);
  }
  // The pivot is retained for the approved motion; its physical mounts sit behind the deck edge.
  // The original has no exposed full-width silver pin across the open rear.
  for(const side of [-1,1])solid(subframe,'concealed bed-hinge cardboard tab',.203,.061,.107,boardMat,rear+.309,1.004,side*.650);

  const cab=group(truck,'reference-cab');cab.position.z=.130;
  const top=2.488, knee=1.724, nose=1.627, A=1.552, B=1.783;
  const profile=[[split,1.039],[front,.940],[front,nose],[B,knee],[A,top-.036],[split,top-.036]];
  const window=[[.864,1.776],[.859,2.255],[1.342,2.242],[1.536,1.768]];
  cardXY(cab,'cab-side-near true trapezoid window',profile,[window],half-.076,craft);
  cardXY(cab,'cab-side-far true trapezoid window',profile,[window],-half,craft);
  plank(cab,'cab shallow single-ply roof',[split-.014,top-.0395],[A+.017,top-.0395],1.753,.079,roofMat);
  const rake=plank(cab,'raked kraft windshield surround',[A,top-.041],[B,knee+.010],1.779,.069,frontMat);
  const rvec=new T.Vector3(B-A,knee+.013-(top-.044),0).normalize();
  const fn=new T.Vector3(-rvec.y,rvec.x,0);
  const glass=new T.Vector3(rake.position.x,rake.position.y,0).addScaledVector(fn,.049).addScaledVector(rvec,.041);
  const gl=solid(cab,'matte deep-navy windshield insert',.601,.016,1.426,screen,glass.x+.007,glass.y,-.069);
  gl.rotation.z=rake.rotation.z;
  plank(cab,'single exposed-flute bonnet',[B-.015,knee+.012],[front+.008,nose+.001],1.863,.064,hoodMat);
  board(cab,'upright front headlamp fascia',.078,.686,1.858,frontMat,front-.023,1.283,-.025,'x');
  // The original still shows the tray through both open windows. Keep only the real rear frame and seat.
  board(cab,'cab inner footwell deck',1.25,.046,1.691,inside,1.315,1.092,0);
  board(cab,'upper rear narrow frame',.051,.116,1.690,inside,split+.017,2.366,0,'x');
  board(cab,'lower rear shelf beneath window',.053,.254,1.688,inside,split+.017,1.165,0,'x');
  board(cab,'low mid-cab inner seat plate',.634,.052,1.659,inside,1.065,1.257,0);
  for(const side of [-1,1]){
    const z=side===1?.549:-.717, y=side===1?1.284:1.219;
    lathe(cab,'yellow ridged Lamp '+(side===1?'near':'far'),
       [[.003,.001],[.072,.001],[.105,.012],[.117,.027],[.112,.043],[.090,.055],[.070,.052],[.003,.052]],28,goldOuter,front+.022,y,z,'x');
    lathe(cab,'rounded yellow lens '+(side===1?'near':'far'),
       [[.003,.045],[.063,.045],[.073,.059],[.069,.073],[.059,.082],[.003,.087]],28,goldCup,front+.022,y,z,'x');
    disk(cab,'gold central lamp recess',.028,.003,goldInset,front+.109,y,z,'x',18);
  }
  const bp=[[-.921,1.012],[.921,1.012],[.958,.972],[.947,.860],[.896,.808],[.805,.783],
            [-.805,.783],[-.896,.808],[-.947,.860],[-.958,.972]];
  const bb=bulge(cab,'rounded black lower bumper plate',bp,.079,bumper,front+.025,0,-.017);
  bb.rotation.y=Math.PI/2;

  const wheelRadius=.482,wheels=[];
  for(const [ix,x] of [-1.29,1.30].entries())for(const side of [-1,1]){
    const w=group(truck,'wheel-'+(ix?'front':'rear')+'-'+(side===1?'near':'far'));
    w.position.set(x,wheelRadius,centerZ+side*(.902-centerZ));wheels.push(w);
    const tyreProfile=[[.248,-.174],[.340,-.191],[.393,-.176],[.426,-.146],[.442,-.119],
       [.443,-.067],[.448,0],[.443,.067],[.442,.119],[.426,.146],[.393,.176],[.340,.191],[.248,.174],[.248,-.174]];
    // Three staggered, bevelled tread rows sit on one smooth curved black tyre, not a wire-frame cylinder.
    lathe(w,'moulded tyre carcass',tyreProfile,36,rubberSkin,0,0,0);
    const tread=shape([[-.067,-.008],[-.085,.004],[-.079,.047],[-.061,.060],[.064,.060],[.085,.045],[.078,.007],[.063,-.008]]);
    const tg=new T.ExtrudeGeometry(tread,{depth:.108,bevelEnabled:true,bevelSegments:1,steps:1,bevelThickness:.005,bevelSize:.006,curveSegments:1});
    tg.translate(0,0,-.054);
    for(let lane=0;lane<3;lane++)for(let j=0;j<13;j++){
      const a=j*2*Math.PI/13+(lane===1?.29:lane*.053);
      const o=add(w,'staggered soft block tread',tg,lugs[(j+lane*2)%7===0?2:(j%4===1?1:0)],
        Math.cos(a)*.416,Math.sin(a)*.416,(lane-1)*.117);
      o.rotation.z=a-Math.PI/2;
      o.rotation.y=lane===0?-.142:.142;
    }
    const z=side*.190;
    disk(w,'dark wheel hub pockets',.248,.019,rimInner,0,0,z-.008*side,'z',36);
    lathe(w,'rounded silver rim lip',[[.224,-.008],[.230,.013],[.251,.014],[.262,.006],[.260,-.011],[.224,-.008]],44,rimOuter,0,0,z);
    for(let j=0;j<12;j++){
      const a=j*Math.PI/6;
      const rs=.086,rt=.237,ai=.184,at=.123;
      const pts=[[rs*Math.cos(a-ai),rs*Math.sin(a-ai)],[rt*Math.cos(a-at),rt*Math.sin(a-at)],
                 [rt*Math.cos(a+at),rt*Math.sin(a+at)],[rs*Math.cos(a+ai),rs*Math.sin(a+ai)]];
      add(w,'separate radial silver spoke',new T.ShapeGeometry(shape(pts)),j%5===2?rimDark:rimFace,0,0,side*.206)
        .rotation.y=side<0?Math.PI:0;
    }
    disk(w,'flat silver wheel centre',.098,.022,hubCap,0,0,side*.214,'z',30);
    disk(w,'inner silver hub rim',.108,.015,rimMed,0,0,side*.203,'z',32);
  }

  const bed=group(truck,'bed-hinge');bed.position.set(rear,1.018,centerZ);
  const start=.209,end=2.483, w=end-start, hw=1.781, sideTop=.922, thick=.077;
  bed.userData.cargoDatumX=start;
  // The original hand-coloured red box: two long walls, painted deck, closed front bulkhead.
  // No red cross-wall, triangle, or dark tailgate remains at the rear.
  board(bed,'red corrugated flat bed deck',w,.069,hw,trayMat,(start+end)/2,.0165,0);
  const wall=[[start,.051],[end,.051],[end,sideTop],[start,sideTop]];
  cardXY(bed,'red box wall near',wall,[],hw*.5-thick,redMat,thick);
  cardXY(bed,'red box wall far',wall,[],-hw*.5,redMat,thick);
  board(bed,'red front bulkhead, raw top and upright edges',.067,sideTop-.051,hw-.016,redMat,end-.026,(sideTop+.051)/2,0,'x');
  const cargo=[
    {c:0xe3cf95,dims:[.42,.32,.39],start:.48,z:.35},
    {c:0xc1dbd2,dims:[.33,.28,.35],start:.88,z:-.30},
    {c:0xe1dcc3,dims:[.33,.29,.34],start:1.08,z:.09}
  ].map((item,i)=>({...item,z:item.z+centerZ,i,m:solid(truck,'cargo-'+(i+1),...item.dims,make(item.c),0,0,0)}));
  return {truck,wheelRadius,wheels,bed,cargo};
}
