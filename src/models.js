(() => {
'use strict';
window.HEModels = {create(T) {
  const pi=Math.PI, V=T.Vector3, iron=0x38424b, black=0x13191e, grey=0x89969f, white=0xe4e3d7,
    oak=0xb97f4b, walnut=0x67432d, orange=0xff8036, mint=0x43d9a3, brass=0xe6a03a,
    colors=[0,0x8fd16a,0x38bdf8,0xff7a2f,0xe858c8,0x7df9ff,0xa48bff,0xffd24a],
    matte=new T.MeshStandardMaterial({vertexColors:true,roughness:.76}),
    metal=new T.MeshStandardMaterial({vertexColors:true,metalness:.46,roughness:.36}),
    glow=new T.MeshBasicMaterial({vertexColors:true,toneMapped:false}),
    glass=new T.MeshStandardMaterial({color:0x64909b,transparent:true,opacity:.22,depthWrite:false,side:T.DoubleSide,roughness:.18}),
    both=[-1,1], cache=new Map();
  glass.forceSinglePass=true;
  function add(parent,obj,x=0,y=0,z=0,name=''){
    obj.position.set(x,y,z); obj.name=name; parent.add(obj); return obj;
  }
  const group=(p,...a)=>add(p,new T.Group(),...a);
  // Collect triangles in local space, keeping hard edges on the machined profiles.
  function batch(){
    const pos=[],norm=[],rgb=[],color=new T.Color();
    function put(g,c,x,y,z,rx=0,ry=0,rz=0){
      g.rotateX(rx); g.rotateY(ry); g.rotateZ(rz); g.translate(x,y,z);
      color.set(c);
      const {position:p,normal:n}=g.attributes;
      for(let i=0;i<(g.index||p).count;i++){
        const j=g.index?g.index.getX(i):i;
        pos.push(p.getX(j),p.getY(j),p.getZ(j)); norm.push(n.getX(j),n.getY(j),n.getZ(j));
        rgb.push(color.r,color.g,color.b);
      }
    }
    function b(c,x,y,z,w,h,d,rz=0,rx=0,ry=0){put(new T.BoxGeometry(w,h,d),c,x,y,z,rx,ry,rz)}
    function cyl(c,x,y,z,r,d,n=12,rx=pi/2,rz=0,r2=r){
      put(new T.CylinderGeometry(r,r2,d,n),c,x,y,z,rx,0,rz);
    }
    function ball(c,x,y,z,w,h,d,rx=0,rz=0){put(new T.SphereGeometry(1,16,11).scale(w,h,d),c,x,y,z,rx,0,rz)}
    function wire(c,r,points,n=10,s=5){
      put(new T.TubeGeometry(new T.CatmullRomCurve3(points.map(p=>new V(...p))),n,r,s,false),c,0,0,0);
    }
    function profile(c,x,y,z,pts,d,bevel=0,angle=0){
      const shape=new T.Shape(pts.map(([a,b])=>new T.Vector2(a,b)));
      const geo=new T.ExtrudeGeometry(shape,{depth:d-2*bevel,bevelEnabled:!!bevel,bevelSegments:1,bevelThickness:bevel,bevelSize:bevel});
      put(geo,c,x,y,z-d/2+bevel,0,0,angle);
    }
    function plate(c,x,y,z,w,h,d,k=.01,f=.002,a=0){
      const u=w/2-f,v=h/2-f;
      profile(c,x,y,z,[[-u+k,-v],[u-k,-v],[u,-v+k],[u,v-k],[u-k,v],[-u+k,v],[-u,v-k],[-u,-v+k]],d,f,a);
    }
    function ring(c,x,y,z,r,t,n=16){
      put(new T.RingGeometry(r-t,r,n),c,x,y,z);
    }
    function geo(){
      const g=new T.BufferGeometry();
      for(const [key,data] of [['position',pos],['normal',norm],['color',rgb]])g.setAttribute(key,new T.Float32BufferAttribute(data,3));
      return g;
    }
    function finish(parent,m=metal,name=''){
      const mesh=add(parent,new T.Mesh(geo(),m),0,0,0,name);
      mesh.castShadow=mesh.receiveShadow=m!==glow; return mesh;
    }
    return {b,cyl,ball,wire,profile,plate,ring,geo,finish};
  }
  function rotor(r,cap,blade){
    const a=batch();
    for(let i=0;i<7;i++)a.profile(blade,0,0,0,[[.15,-.11],[.97,-.12],[.91,.23],[.54,.12]].map(p=>p.map(v=>v*r)),r*.07,0,i*2*pi/7);
    a.cyl(black,0,0,0,r*.32,.011,9);
    a.cyl(cap,0,0,.006,r*.24,.002,6);
    a.b(black,0,0,.0076,r*.25,r*.067,.001,.8);
    return a.geo();
  }
  function cardParts(t,gold=false){
    const v=+gold,sp=v>1?window.HESim.skin(v):null,key='card'+t+'-'+v;gold=v===1;
    if(cache.has(key))return cache.get(key);
    const a=batch(),l=batch(),n=t===1?1:t<4?2:3,r=[0,.088,.084,.09,.060,.061,.063][t],
      shell=sp?sp.shell:gold?0xedae37:[0,0x746b57,0x385370,0x922f20,0x49344e,0xc2d9db,0x262440][t],
      trim=sp?sp.trim:gold?0xffe598:[0,0xaca28d,0x93aebe,0xf37b37,0xd68dbd,0xf0ffff,0xcfc4ff][t], pivots=[];
    a.b(t===1?0x355738:black,0,0,-.041,.408,.213,.012);
    a.b(brass,-.032,-.112,-.041,.237,.016,.006);
    a.b(grey,-.205,0,-.003,.01,.224,.091);
    a.plate(iron,0,.005,-.023,.4,.21,.024,.012,0);
    for(let i=0;i<10;i++)a.b(t===1?0x8e8073:grey,-.17+i*.038,.109,-.012,.026,.009,.037);
    a.plate(shell,0,.003,.008,.402,t===1?.18:.215,.04,[0,.009,.024,.039,.018,.032,.02][t],.004);
    if(sp&&sp.m){ // built by the player: a bright spine on top and one lit mark per part level
      a.b(trim,0,.117,-.004,.35,.013,.036);l.b(white,0,.125,-.004,.31,.005,.012);
      for(let i=0;i<=sp.m;i++)l.b(white,.186-i*.0,-.052+i*.03,.034,.008,.02,.004);
      for(const s of both)a.b(trim,s*.194,.003,.028,.008,.2,.03);
    }
    for(let i=0;i<n;i++){
      const x=n===1?-.059:(i-(n-1)/2)*(n===2?.192:.13),y=t===4&&i===1?.021:.003;
      pivots.push({x,y,z:.041});
      a.cyl(black,x,y,.029,r+.004,.004,16);
      a.ring(trim,x,y,.032,r+.004,.003,16);
      if(t>=4)l.ring(white,x,y,.0325,r+.001,.002,24);
    }
    if(t===1){
      for(let i=0;i<9;i++)a.b(iron,.061+i*.014,0,.031,.008,.129,.006,.11);
      a.b(0xcabb91,.118,.031,.036,.089,.043,.003,-.08);
      for(let i=0;i<6;i++)a.b(walnut,.089+i*.01,.033-i*.0008,.038,.003+i%3*.001,.021,.001,-.08);
      for(let i=0;i<12;i++)a.b(0x998661,-.19+i*.029,.079+Math.sin(i*7)*.005,.029,.005+i%4*.003,.003,.001);
      l.b(white,.16,-.077,.03,.039,.006,.004);
    }else if(t===5){
      for(const s of both){
        const path=[[-.183,s*.056,.035],[-.151,s*.082,.035],[0,s*.081,.035],[.15,s*.082,.035],[.183,s*.056,.035]];
        a.wire(iron,.009,path,8,5);
        l.wire(white,.004,path.map(([x,y,z])=>[x,y,z+.007]),12);
        for(const x of [-.1,.1])a.b(trim,x,s*.082,.036,.015,.023,.026);
      }
    }else if(t===6){
      // a prism frame: slanted light bars, a glowing spine on top, silver corners
      for(const s of both){
        a.b(black,0,s*.092+.003,.032,.36,.018,.008);
        l.b(white,0,s*.094+.003,.037,.34,.006,.003);
        for(const j of both){a.b(trim,s*.181,j*.078,.034,.034,.05,.012,s*j*-.6);l.b(white,s*.17,j*.058,.04,.028,.005,.003,s*j*.95);}
        l.b(white,s*.065,.003,.038,.005,.15,.003,-.3);
      }
      a.b(trim,0,.113,-.002,.3,.012,.03);l.b(white,0,.12,-.002,.28,.006,.014);
    }else{
      for(const s of both){
        const y=s*(t===4?.092:.096)+.003;
        a.b(black,0,y,.032,t===4?.32:.24,.016,.007);
        l.b(white,0,y,.036,t===4?.27:.19,.005,.002);
        if(t===3)for(let j=0;j<3;j++)a.b(trim,s*(.143+j*.016),s*(.093-j*.009),.035,.009,.036,.008,-.56);
        if(t===4)a.b(trim,s*.173,s*.073,.035,.062,.017,.009,-.64);
        if(t===2)a.b(trim,s*.191,0,.032,.009,.118,.009);
      }
    }
    if(sp){l.b(white,0,.112,.01,.37,.006,.02);l.b(white,.198,0,.012,.006,.17,.02);}
    for(const s of both)for(const j of both)a.cyl(grey,s*.185,j*.067,.034,.004,.004,6);
    const parts={body:{geometry:a.geo(),material:metal},led:{geometry:l.geo()},fan:{geometry:rotor(r,trim,t===1?0x766e5a:t===5?0x537b8e:t===6?0x5a5488:0x53616d),material:metal},pivots};
    cache.set(key,parts);return parts;
  }

  function rack(level){
    const key='rack'+level;
    if(cache.has(key))return cache.get(key).clone();
    const g=new T.Group(),a=batch(),e=batch(),slots=g.userData.slots=[],
      wood=level===1,deluxe=level===3,frame=wood?oak:deluxe?0x242d36:0x617480,
      edge=wood?walnut:deluxe?0x52616d:iron;
    for(const s of both){
      for(const k of both){
        a.plate(frame,.702*s,1.055,.259*k,.104,2.07,.104,.02,.008);
        a.plate(black,.702*s,.035,.259*k,.13,.07,.13,.02,.008);a.plate(edge,.702*s,2.105,.259*k,.128,.05,.128,.02,.01);
        if(k===1){
          a.b(edge,s*.735,1.06,.312,.01,1.98,.004);
          if(deluxe)e.b(0x8cf9ff,s*.704,1.06,.3125,.012,1.93,.002);
          else for(let i=0;i<15;i++){
            if(wood)a.b(walnut,s*(.69+.023*Math.sin(i)),.12+i*.131,.3115,.002,.047+i%4*.017,.002,.019);
            else a.b(black,s*.707,.12+i*.131,.3115,.016,.03,.002);
          }
        }
      }
      for(const y of [.11,1.03,2.045])a.b(frame,s*.709,y,0,.066,.088,.46);
      a.b(edge,0,1.075,-.252+s*.013,.036,2.29,.018,s*.58);
    }
    for(const y of [.11,1.03,2.045]){
      a.plate(frame,0,y,0,1.39,.112,.58,.016,.007);
      a.b(edge,0,y-.04,.291,1.3,.014,.005);
      for(const s of both){a.plate(edge,s*.702,y,.312,.112,.15,.014,.018,.004);for(const j of both)a.cyl(grey,s*.702,y+j*.042,.322,.017,.012,6);}
    }
    for(const base of [.16,1.08]){
      a.b(0x214638,0,base+.014,-.035,1.25,.023,.387);
      for(let j=0;j<14;j++)a.b(j%4?iron:grey,-.59+j*.089,base+.04,.084,.049,.04,.053);
      a.plate(edge,0,base+.213,.132,1.338,.055,.052,.008);
      a.b(iron,0,base+.58,-.19,1.35,.068,.088);
      if(!wood){
        a.b(frame,0,base+.634,-.169,1.35,.05,.133);
        for(let i=0;i<29;i++)a.b(black,-.62+i*.044,base+.633,-.101,.026,.021,.005);
      }
      for(const x of [-.443,0,.443]){
        const y=base+.39;
        slots.push({x,y,z:.177});
        a.b(0x246754,x,y-.155,.164,.32,.068,.013);
        a.b(black,x,y-.12,.137,.289,.023,.03);
        a.b(black,x,y-.134,.176,.267,.017,.018);
        for(let j=0;j<6;j++)a.b(brass,x-.061+j*.016,y-.157,.172,.003,.026,.003,.28);
        a.b(iron,x+.096,y-.161,.177,.065,.027,.015);
        a.b(grey,x-.111,y-.155,.179,.042,.029,.023);
        e.b(mint,x+.115,y-.16,.186,.011,.006,.003);
        a.b(grey,x,y-.194,.206,.35,.022,.024);
        a.plate(iron,x,base+.105,-.054,.31,.135,.24,.012,.005);
        for(let j=0;j<11;j++)a.b(black,x-.13+j*.016,base+.107,.069,.009,.086,.008);
        a.b(black,x+.091,base+.11,.071,.061,.056,.012);
        e.b(mint,x+.091,base+.11,.078,.024,.007,.003);
        for(let j=0;j<3;j++){
          const dx=j*.016;
          a.wire([black,wood?0xbc5430:orange,iron][j],.007,
            [[x+.09+dx,y+.09,.143],[x+.131+dx,y+.202,.092],[x+.102+dx,y+.241,-.071],[x-.09+dx,y+.192,-.169]],9);
        }
        a.b(black,x+.106,y+.092,.143,.055,.033,.033);
        a.wire(black,.011,[[x-.12,y-.147,.155],[x-.189,base+.134,.201],[x-.151,base+.06,.177],[x-.085,base+.05,.107]]);
        for(const s of both)a.cyl(grey,x+s*.147,y-.194,.22,.006,.006,6);
      }
    }
    a.finish(g,wood?matte:metal);e.finish(g,glow);
    if(deluxe){
      const pane=batch();
      for(const s of both)pane.b(white,s*.743,1.07,0,.008,1.86,.436);
      pane.finish(g,glass).castShadow=false;
    }
    cache.set(key,g);return g.clone();
  }
  function box(kind){
    const g=new T.Group(),a=batch(),m=kind==='mystery',paper=m?0x564237:0xc49a63,tape=m?brass:0xd5b27e;
    for(const s of both){
      a.b(paper,s*.244,.18,0,.012,.36,.38);
      a.b(paper,0,.18,s*.195,.5,.36,.01);
      a.b(tape,0,.301,s*.201,.074,.118,.003);
      const h=group(g,s*.25,.36,0,s<0?'flapL':'flapR'),f=batch();
      f.b(paper,-s*.124,.005,0,.248,.01,.4);
      f.b(tape,-s*.23,.011,0,.036,.003,.4);
      f.b(0x967044,-s*.124,.005,.201,.245,.006,.002);
      f.finish(h,matte);
    }
    a.b(walnut,0,.008,0,.475,.016,.38);
    if(m){
      a.wire(0xffd24a,.014,[[-.065,.197,.206],[-.044,.244,.206],[.039,.24,.206],[.05,.185,.206],[0,.14,.206],[0,.112,.206]],16);
      a.cyl(brass,0,.064,.208,.016,.012);
    }else{
      a.b(white,-.103,.153,.203,.211,.121,.003);
      for(let i=0;i<19;i++)a.b(black,-.186+i*.009,.139,.206,.002+i%4*.0016,.055,.002);
      for(let i=0;i<2;i++)a.b(iron,-.137,.179+i*.011,.206,.097,.005,.002);
      for(const x of [.112,.174]){
        a.b(walnut,x,.122,.202,.009,.073,.002);
        for(const s of both)a.b(walnut,x+s*.01,.154,.202,.009,.035,.002,s*.72);
      }
    }
    a.finish(g,matte);return g;
  }
  function breaker(){
    const g=new T.Group(),a=batch(),h=group(g,0,-.042,.134,'lever'),f=batch();
    a.plate(iron,0,0,.05,.5,.7,.1,.028,.009);
    a.plate(grey,0,0,.105,.459,.65,.025,.022,.005);
    a.plate(black,0,-.037,.122,.267,.392,.024,.014);
    for(const s of both){
      f.b(iron,.081*s,.084,.05,.029,.2,.038,0,.49);
      a.cyl(iron,s*.091,-.042,.134,.052,.057,12,0,pi/2);
      for(const k of both)a.cyl(iron,.2*s,k*.288,.12,.012,.009,6);
    }
    f.plate(0xd63d27,0,.17,.096,.24,.062,.068,.014,.006);
    f.finish(h);
    for(let i=0;i<8;i++)a.b(black,-.17+i*.031,.241,.12,.016,.052,.008);
    a.cyl(black,.135,.238,.127,.046,.025);
    add(g,new T.Mesh(new T.SphereGeometry(.032,14,8),new T.MeshStandardMaterial({color:mint,emissive:mint})),.135,.238,.138,'lamp');
    a.finish(g);return g;
  }
  function desk(level){
    const g=new T.Group(),a=batch(),e=batch(),w=.72+(level-1)*.086,h=w*9/16,
      top=[0,oak,walnut,iron][level],caseColor=level===1?0xc7bba3:iron;
    a.plate(top,0,.739,0,1.54,.082,.72,.022,.012);
    for(const [x,z,r] of [[-.42,.24,.045],[-.36,.27,.045],[.42,.27,.05]])a.cyl(level===3?0x262e35:walnut,x,.7805,z,r,.0012,22,0);
    for(const [x,z,l,t] of [[.05,.3,.19,.2],[.1,.315,.12,.1],[-.2,.31,.1,-.3],[.6,.27,.13,.5],[-.66,.02,.15,1.3]])a.b(level===3?grey:0xd7ab78,x,.7808,z,l,.0012,.004,0,0,t);
    a.b(0xd8cfa8,-.674,.3,.277,.108,.14,.106);a.b(0xd8cfa8,-.674,.36,.277,.112,.05,.11);
    for(const s of both){
      for(const k of both)a.plate(level===1?walnut:iron,s*.674,.35,k*.277,.098,.7,.098,.016,.006);
      a.b(iron,s*.674,.11,0,.055,.044,.58);
    }
    a.b(iron,-.09,.92,-.17,.067,.26,.056);
    a.plate(black,-.09,.796,-.161,.37,.028,.207,.009);
    a.plate(black,-.09,1.14,-.157,w+.041,h+.052,.066,.017,.006);
    g.userData.screen=add(g,new T.Mesh(new T.PlaneGeometry(w,h),new T.MeshBasicMaterial({color:0x19454b})),-.09,1.146,-.122);
    a.plate(caseColor,.551,1.044,-.083,.246,.522,.456,.018,.006);
    a.plate(black,.551,1.073,.148,.206,.393,.014,.009);
    for(let i=0;i<13;i++)a.b(caseColor,.551,.911+i*.017,.158,.18,.008,.01);
    for(let i=0;i<2;i++)a.b(iron,.551,1.16+i*.054,.158,.185,.039,.012);
    e.cyl(colors[level],.617,.844,.151,.013,.008);
    a.wire(black,.006,[[-.09,1,-.185],[-.25,.811,-.271],[.2,.8,-.28],[.485,.877,-.309]]);
    a.plate(black,-.104,.801,.179,.511,.033,.172,.008);
    for(let i=0;i<5;i++)for(let j=0;j<15;j++){
      if(!i&&j>3&&j<10)continue;
      a.b(j===14?orange:level===1?white:grey,-.328+j*.032,.823,.239-i*.03,.028,.014,.026);
    }
    a.b(caseColor,-.104,.823,.239,.185,.014,.026);
    a.b(iron,.288,.785,.169,.217,.008,.272);
    a.plate(caseColor,.275,.81,.162,.074,.045,.117,.018,.008);
    a.cyl(white,-.578,.853,.139,.061,.145,20,0);
    a.cyl(0x44291a,-.578,.926,.139,.053,.003,20,0);
    a.wire(white,.009,[[-.62,.901,.139],[-.68,.894,.139],[-.68,.843,.139],[-.62,.831,.139]]);
    for(let i=0;i<3;i++)a.b(i===2?orange:white,-.586,.789+.012*i,-.117,.18,.011,.211,0,0,.09*i);
    if(level>1){
      a.plate(iron,-.646,.967,-.21,.119,.174,.119,.012);
      a.cyl(black,-.646,.961,-.146,.045,.016);
      e.ring(mint,-.646,.961,-.135,.04,.004);
    }
    if(level===3){
      e.b(colors[5],0,.728,.351,1.43,.009,.003);
      e.b(colors[5],.459,1.058,.166,.007,.351,.004);
    }
    a.cyl(iron,-.514,.219,.446,.035,.435,12,0);
    for(let i=0;i<5;i++)a.b(iron,-.514,.055,.446,.033,.04,.387,0,0,i*pi/5);
    a.plate(top,-.514,.45,.446,.406,.087,.39,.032,.016);
    for(const s of both)a.b(iron,-.514+s*.142,.609,.631,.029,.359,.03);
    a.plate(level===1?walnut:iron,-.514,.778,.644,.38,.244,.07,.041,.012);
    a.finish(g,matte);e.finish(g,glow);return g;
  }
  function cooler(level){
    const g=new T.Group(),a=batch(),e=batch();
    function fan(x,y,z,r){
      a.cyl(black,x,y,z,r,.043,28);
      a.ring(grey,x,y,z+.023,r,.012,32);
      add(g,new T.Mesh(rotor(r-.014,orange,grey),metal),x,y,z+.04,'spin');
      for(let i=1;i<=4;i++)a.ring(iron,x,y,z+.064,r*i/4,.004,36);
      for(let i=0;i<4;i++)a.b(iron,x,y,z+.068,.006,r*2,.008,i*pi/4);
    }
    if(level===1){
      a.cyl(iron,0,.034,0,.226,.068,24,0,0,.259);
      a.cyl(grey,0,.513,0,.023,.97,12,0);
      a.cyl(iron,0,.301,0,.037,.554,12,0);
      a.cyl(orange,0,.57,0,.044,.047,12,0);
      a.cyl(iron,0,1.024,0,.102,.197);
      fan(0,1.024,.116,.309);
    }else if(level===2){
      a.plate(white,0,0,.127,1.07,.358,.254,.052,.018);
      a.plate(iron,0,-.095,.254,.938,.091,.022,.017);
      for(let i=0;i<3;i++)a.b(grey,0,-.125+i*.028,.269,.915,.009,.041,0,.33);
      e.b(mint,.39,.071,.256,.069,.012,.005);
    }else if(level===3){
      a.plate(grey,0,0,.148,1.39,.71,.296,.042,.012);
      for(const s of both)fan(s*.339,0,.306,.292);
    }else{
      a.plate(iron,0,0,.156,.94,1.31,.312,.067,.018);
      for(const s of both){
        fan(0,s*.292,.326,.261);
        a.cyl(grey,s*.368,0,.329,.072,1.12,16,0);
        e.cyl(0x52deff,s*.368,0,.354,.067,.976,16,0);
        for(let j=-2;j<=2;j++)a.cyl(iron,s*.368,j*.24,.354,.078,.035,16,0);
        a.wire(grey,.027,[[s*.368,-.49,.354],[s*.36,-.657,.401],[s*.15,-.671,.38],[s*.145,-.546,.309]]);
      }
    }
    a.finish(g);if(level%2===0)e.finish(g,glow);return g;
  }
  function robot(){
    const g=new T.Group(),a=batch(),e=batch();
    for(const s of both){
      a.cyl(black,s*.177,.123,0,.121,.091,20,0,pi/2);
      a.cyl(orange,s*.225,.123,0,.069,.012,12,0,pi/2);
      const arm=group(g,s*.201,.48,0,s<0?'armL':'armR'),f=batch();
      f.cyl(orange,0,0,0,.065,.128);
      f.plate(white,s*.055,-.092,.027,.092,.204,.11,.021,.009,s*.37);
      for(const j of both)f.b(iron,s*.089+j*.032,-.222,.045,.024,.086,.057,j*.24);
      f.finish(arm);
      e.plate(0x7df9ff,s*.084,.734,.168,.035,.071,.009,.014);
      e.b(mint,s*.017,.666,.169,.04,.009,.007,s*.26);
    }
    a.plate(iron,0,.304,0,.307,.386,.238,.041,.018);
    a.plate(white,0,.424,0,.348,.248,.282,.053,.018);
    a.plate(white,0,.724,0,.487,.313,.308,.068,.019);
    a.plate(black,0,.72,.146,.423,.235,.035,.055,.008);
    a.b(orange,0,.405,.145,.128,.039,.012);
    a.finish(g);e.finish(g,glow);return g;
  }
  // coat: 0 orange tabby, 1 black, 2 grey tabby, 3 white with patches. Faces +z
  function cat(coat){
    const g=new T.Group(),[fur,dark,pale]=[[0xe08a3c,0xb8612a,0xf7e3c4],[0x2b2b31,0x1c1c21,0x3c3c44],[0x8b929a,0x5f666e,0xd9dde0],[0xf1ece2,0xd98a45,0xffffff]][coat],eye=[0x3f6b2a,0xe8c23a,0x4d8a3a,0x3a78b8][coat],pink=0xe79a94,
      up=group(g),body=group(up,0,.165,0),head=group(up,0,.292,.185),legs=[],tail=group(up,0,.2,-.165);
    const face=(a,x,y,z,shut)=>{
      a.ball(fur,x,y,z,.081,.071,.07);a.ball(pale,x,y-.022,z+.052,.036,.026,.028);a.ball(pink,x,y-.008,z+.078,.009,.006,.006);
      for(const s of both){
        a.cyl(fur,x+s*.047,y+.069,z-.004,.003,.066,5,0,-s*.24,.033);a.cyl(pink,x+s*.046,y+.064,z+.012,.002,.046,5,0,-s*.24,.019);
        if(shut)a.b(dark,x+s*.034,y+.006,z+.066,.026,.005,.006,s*.18);
        else{a.ball(eye,x+s*.034,y+.009,z+.056,.0165,.018,.012);a.ball(0x0c0d10,x+s*.034,y+.009,z+.0645,.007,.014,.006);a.ball(0xffffff,x+s*.034+.005,y+.015,z+.069,.004,.004,.003);}
        for(const k of both)a.b(coat===3?0x9a948a:0xf4f0e6,x+s*.068,y-.02+k*.006,z+.056,.05,.0016,.0016,s*k*.16);
      }
      if(coat===0||coat===2)for(const k of [-1,0,1])a.ball(dark,x+k*.02,y+.06,z+.026,.006,.012,.026);
      if(coat===3)a.ball(dark,x+.036,y+.036,z-.008,.047,.039,.055);
    };
    {const a=batch();a.ball(fur,0,0,-.01,.083,.082,.178);a.ball(fur,0,.012,.1,.072,.079,.083);a.ball(pale,0,-.012,.128,.05,.058,.062);a.ball(fur,0,.004,-.108,.084,.082,.088);
      if(coat===0||coat===2)for(let i=0;i<5;i++)a.ball(dark,0,.016,.07-i*.052,.0795,.0725,.0095);
      if(coat===3){a.ball(dark,.03,.03,-.07,.064,.06,.075);a.ball(dark,-.035,.034,.05,.048,.05,.05);}
      a.finish(body,matte);}
    {const a=batch();a.ball(fur,0,-.052,-.036,.05,.062,.05);face(a,0,0,0,false);a.finish(head,matte);}
    for(const z of [.095,-.115])for(const s of both){const l=group(up,s*.046,.142,z),a=batch();a.ball(fur,0,-.05,0,.027,.082,.031);a.ball(coat===1?fur:pale,0,-.126,.012,.026,.017,.036);a.finish(l,matte);legs.push(l);}
    {const a=batch();a.wire(fur,.0175,[[0,-.01,.02],[0,.02,-.06],[0,.09,-.11],[0,.19,-.12],[0,.25,-.09]],16,8);a.ball(coat===1?fur:coat===3?dark:dark,0,.25,-.09,.019,.024,.019);a.finish(tail,matte);}
    const nap=group(g),n=batch(); // curled up asleep
    n.ball(fur,0,.078,0,.178,.082,.142);n.ball(fur,-.075,.088,-.02,.1,.083,.104);
    if(coat===0||coat===2)for(let i=0;i<5;i++)n.ball(dark,-.12+i*.052,.084,-.012,.0085,.081,.118+.018*Math.sin(i*.8));
    if(coat===3)n.ball(dark,-.055,.1,-.03,.085,.071,.09);
    n.wire(fur,.021,[[-.15,.04,-.03],[-.16,.035,.09],[-.06,.032,.155],[.05,.03,.17],[.13,.03,.14]],20,8);n.ball(coat===1?fur:dark,.135,.03,.137,.024,.021,.021);
    face(n,.106,.082,.072,true);n.finish(nap,matte);nap.visible=false;
    Object.assign(g.userData,{up,body,head,legs,tail,nap});return g;
  }
  function coin(){
    const g=new T.Group(),a=batch();
    a.cyl(brass,0,0,0,.08,.026,32);
    for(let i=0;i<32;i++)a.b(0xffdc68,.079*Math.cos(i*pi/16),.079*Math.sin(i*pi/16),0,.003,.006,.021,i*pi/16);
    for(const s of both){
      a.cyl(0xffd35a,0,0,s*.013,.074,.006,32);
      a.cyl(0xce791b,0,0,s*.016,.063,.004,32);
      for(const j of both)a.b(0xffe37b,j*.022,0,s*.02,.015,.078,.009);
      a.b(0xffe37b,0,0,s*.02,.036,.015,.009);
    }
    a.finish(g);return g;
  }
  function glove(parent,s,x,y,z,can=false){
    const h=group(parent,x,y,z),a=batch();
    h.rotation.z=s*.12;
    // Taper the sleeve towards the cuff and follow the wrist towards the camera.
    a.cyl(0x344856,s*.083,-.145,.138,.071,.331,12,-.81,s*.44,.102);
    a.cyl(black,s*.029,-.065,.052,.07,.069,12,-.76,s*.4);
    a.cyl(orange,s*.022,-.051,.038,.071,.013,12,-.76,s*.4);
    a.plate(iron,0,0,0,.121,.135,.101,.028,.014,s*.16);
    for(let i=0;i<4;i++){
      const dy=i*.03-.042,dx=.009*Math.abs(i-1.7);
      a.plate(black,s*(.005-dx),dy,-.046,.082,.032,.055,.009,.005,s*.06);
      a.plate(0x47515a,-s*(.047-dx),dy,-.058,.057,.029,.049,.008,.005,s*.07);
      a.b(grey,s*.035,dy,-.02,.005,.004,.026);
    }
    a.plate(black,-s*.042,.026,.042,.055,.1,.054,.016,.009,s*.79);
    a.plate(iron,-s*.079,.057,.043,.049,.074,.05,.014,.009,s*.69);
    a.plate(0x545f64,-s*.081,.057,.069,.031,.045,.006,.007,.001,s*.69);
    for(let j=0;j<3;j++)a.b(0x62717a,s*(.019+j*.012),-.008,.052,.006,.041,.005,-s*.27);
    a.plate(black,s*.031,-.06,.106,.069,.027,.012,.005,.002,-s*.32);
    a.b(orange,s*.031,-.059,.113,.036,.006,.002,-s*.32);
    if(can)h.rotation.z=-.18;
    a.finish(h,matte);
  }
  function held(t,gold){
    const g=new T.Group(),h=group(g,0,-.312,-.75),p=cardParts(t,gold);
    h.rotation.x=-.19;
    add(h,new T.Mesh(p.body.geometry,p.body.material));
    add(h,new T.Mesh(p.led.geometry,new T.MeshBasicMaterial({color:+gold>1?window.HESim.skin(+gold).led:colors[gold?7:t],toneMapped:false})));
    for(const v of p.pivots)add(h,new T.Mesh(p.fan.geometry,p.fan.material),v.x,v.y,v.z);
    for(const s of both)glove(h,s,s*.237,-.111,.022);
    return g;
  }
  function spray(){
    const g=new T.Group(),h=group(g,.239,-.32,-.66),a=batch();
    h.rotation.z=.22;
    a.cyl(0x188ba7,0,0,0,.067,.254,24,0);
    for(const s of both)a.cyl(grey,0,s*.127,0,.069,.013,24,0);
    a.cyl(grey,0,.146,0,.037,.033,20,0,0,.065);
    a.cyl(orange,0,.181,0,.032,.045,16,0);
    a.cyl(black,0,.183,-.046,.012,.048);
    a.cyl(orange,0,.183,-.109,.004,.105);
    for(let i=0;i<3;i++)a.b(white,0,.071,.068,.007,.074,.004,i*pi/3);
    a.finish(h);glove(h,1,.076,-.033,.037,true);
    g.userData.nozzle=h.localToWorld(new V(0,.183,-.162));return g;
  }
  return {rack,cardParts,cat,box,breaker,desk,cooler,robot,held,spray,coin};
}};
})();


