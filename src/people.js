// Measurements in millimetres. Rows follow HESim.WHO: skin, hair, top, trousers,
// trim, shoulder width (half), waist, hip height, face width (half).
window.HEPeople = { create(T, { Std }) {
  const cast = [
    [0xab6947,0x302122,0x397b9b,0x303d51,0xf4bb56,226,214,815,153], // Otis
    [0xf1b38b,0x9e4326,0xffedd2,0x634542,0xb73936,191,177,763,147], // Mara
    [0xf4c398,0xc88532,0xc43e32,0x364967,0xffebbd,192,165,822,138], // Felix
    [0x904f37,0x301d29,0xf4ac30,0x48314a,0x146c70,184,152,811,145], // June
    [0xd99569,0x969293,0x234365,0x645947,0xe77330,222,216,795,156], // Theo
    [0xcb845d,0x40212a,0x48856f,0x384052,0xf1b657,176,149,790,139], // Ines
    [0xffcdac,0x242033,0x3f435b,0x272739,0xe95068,186,148,859,136], // Kai
    [0xf2be98,0xe2ddd3,0x915892,0x50445a,0x8bd5c4,179,189,733,144]  // Nora
  ];
  const ink=0x261c28, cream=0xfff1d6, gold=0xffbf50, sides=[-1,1], cache=[];
  const mat=new Std({vertexColors:true, roughness:.82});
  mat.onBeforeCompile = shader => {
    shader.fragmentShader=shader.fragmentShader.replace('#include <emissivemap_fragment>',
      '#include <emissivemap_fragment>\n totalEmissiveRadiance += diffuseColor.rgb * 0.14;');
  };
  const tint=(c,k)=>new T.Color(c).multiplyScalar(k).getHex();
  const V=(x,y,z)=>new T.Vector3(x,y,z);
  // Bake each joint into one indexed mesh. Keep separate normals at garment seams.
  function bake(draw, lo) {
    const p=[], n=[], colors=[], index=[];
    function append(g,c,x=0,y=0,z=0,rz=0,ry=0) {
      g.rotateZ(rz).rotateY(ry).translate(x,y,z);
      const base=p.length/3, col=new T.Color(c);
      p.push(...g.attributes.position.array); n.push(...g.attributes.normal.array);
      for(let i=0;i<g.attributes.position.count;i++) colors.push(col.r,col.g,col.b);
      for(const i of g.index.array) index.push(i+base);
    }
    const oval=(c,x,y,z,a,b,d,r=0,m=10,h=6,ry=0)=>append(new T.SphereGeometry(1,lo?Math.max(6,Math.round(m*.8)):Math.round(m*1.7),lo?Math.max(4,Math.round(h*.8)):Math.round(h*1.7)).scale(a,b,d),c,x,y,z,r,ry);
    const box=(c,x,y,z,a,b,d,r=0,ry=0)=>append(new T.BoxGeometry(a,b,d),c,x,y,z,r,ry);
    function line(c,r,points,count=6) {
      append(new T.TubeGeometry(new T.CatmullRomCurve3(points.map(a=>V(...a))),count,r,5,false),c);
    }
    // Horizontal sections from bottom to top: height, lateral/depth radii, centre z/x.
    function cut(c,rows,m=12) {
      const g=new T.BufferGeometry(), a=[], ix=[]; if(!lo) m*=2;
      // round off tall profiles: two extra sections between each pair, on a Catmull-Rom curve
      if(!lo&&(rows.length===5||rows.length>6)) rows=rows.flatMap((r,j)=>j===rows.length-1?[r]:[0,1/3,2/3].map(t=>[0,1,2,3,4].map(k=>{
        const at=i=>rows[Math.max(0,Math.min(rows.length-1,i))][k]||0, p=at(j-1), q=at(j), v=at(j+1), w=at(j+2);
        return k?.5*(2*q+(v-p)*t+(2*p-5*q+4*v-w)*t*t+(3*q-p-3*v+w)*t*t*t):q+(v-q)*t;
      })));
      rows.forEach(([y,w,d,z=0,x=0],j)=>{
        for(let i=0;i<m;i++) {
          const t=i*2*Math.PI/m, k=j*m+i, l=j*m+(i+1)%m;
          a.push(x+w*Math.sin(t),y,z+d*Math.cos(t));
          if(j) ix.push(k-m,l-m,k,k,l-m,l);
        }
      });
      const end=a.length/3; a.push(...a.slice(0,3*m),...a.slice(-3*m));
      for(let i=1;i<m-1;i++) ix.push(end,end+i+1,end+i,end+m,end+m+i,end+m+i+1);
      g.setAttribute('position',new T.Float32BufferAttribute(a,3)); g.setIndex(ix); g.computeVertexNormals(); append(g,c);
    }
    draw({oval,box,line,cut});
    const g=new T.BufferGeometry();
    for(const [key,a] of Object.entries({position:p,normal:n,color:colors})) g.setAttribute(key,new T.Float32BufferAttribute(a,3));
    g.setIndex(index); return g.scale(.001,.001,.001);
  }
  function person(w, lo) {
    w%=cast.length;
    const [skin,hair,top,pants,trim,shoulder,waist,hip,width]=cast[w];
    const beard=w===0||w===4, specs=[3,5,7].includes(w), dark=tint(top,.57), warm=tint(skin,.74);
    const root=new T.Group(), parts=cache[lo?w+20:w] ||= {}, u=root.userData={w,arms:[],legs:[]};
    function joint(parent,key,x,y,z,draw) {
      const mesh=new T.Mesh(parts[key] ||= bake(draw,lo),mat);
      mesh.position.set(x/1000,y/1000,z/1000); parent.add(mesh); return mesh;
    }
    const hem=Math.max(waist,beard?220:204), D=beard?156:w===7?148:130, chest=shoulder-9;
    const body=u.body=joint(root,'coat',0,hip,0,({cut,oval,line,box})=>{
      cut(pants,[[-72,123,85],[-40,waist,112],[45,waist-8,107]]);
      cut(top,[[-19,hem,D],[26,hem,D+2],[139,waist-5,D],[294,chest,D-4],[393,chest+6,115],[450,chest-8,102],[490,86,78]],16);
      cut(dark,[[-38,hem-4,D],[-32,hem+2,D+3],[6,hem+3,D+5]],16);
      cut(skin,[[459,70,67],[574,65,62]]);
      const collar=w===4?cream:w===1?trim:dark;
      cut(collar,[[462,101,91],[490,100,89],[510,77,74]]);
      if(w===1) {
        cut(trim,[[-180,222,161,5],[-166,222,161,5],[109,187,143,4],[155,184,140,4]]);
        box(trim,0,247,129,203,225,23);
        box(cream,0,44,153,160,94,12); box(0xd96048,0,80,161,160,10,5);
        for(const s of sides) {
          line(trim,16,[[s*87,327,135],[s*107,454,90],[s*102,470,-55],[s*62,122,-134]]);
          oval(trim,s*43,118,-151,58,30,20,s*.36);
        }
      } else {
        const zip=w===6?55:0;
        line(w===2?cream:dark,6,[[zip,4,D+(zip?-3:5)],[zip,180,D+(zip?-4:2)],[zip,310,D-(zip?8:4)],[0,466,97]]);
        for(const s of sides) {
          if(![3,5,7].includes(w)) {
            const cloth=w===2?cream:dark;
            cut(cloth,[[374,3,6,121,s*49],[423,49,17,105,s*62],[462,28,18,91,s*69],[480,10,13,74,s*68]],10);
          }
          box(dark,s*waist*.62,124,D*.79,21,123,23,-s*.58,s*.46);
        }
        if(w===0) {
          box(dark,-87,303,137,100,101,12,0,-.34); box(top,-87,335,145,103,24,12,0,-.34);
          box(trim,-112,366,132,12,49,10);
        }
        if(w===4) for(const y of [105,210,315]) for(const s of sides) oval(gold,s*65,y,145,13,13,8,0,8,4);
        if(w===2||w===6) {
          oval(w===2?cream:ink,-85,316,110,49,50,13,0,12,5,-.45);
          if(w===2) {
            box(top,-82,316,126,13,57,7,-.19,-.4);
            box(top,-94,337,121,25,11,8,-.19,-.4);
          } else {
            line(trim,6,[[-101,302,119],[-95,338,122],[-67,344,131],[-71,311,131]],5);
            for(const j of [-1,1]) oval(trim,-92+j*15,301+j*4,124+j*6,12,9,6,.35,8,4);
          }
        }
        if(w===3||w===7) {
          line(w===3?trim:cream,9,[[-88,477,75],[-69,381,116],[0,345,D],[69,381,116],[88,477,75]],12);
          oval(trim,0,328,D+5,21,29,11);
          for(const y of [70,154,238]) oval(gold,0,y,D+4,9,9,6,0,7,4);
        }
        if(w===5) {
          cut(trim,[[427,124,111],[457,138,122],[496,120,107],[517,99,92]]);
          box(trim,59,347,133,66,215,24,.14); box(cream,69,259,147,66,14,4,.14);
        }
      }
    });
    for(const s of sides) {
      const leg=joint(root,'thigh',s*(beard?103:92),hip,0,({cut})=>{
        cut(pants,[[-364,62,69,10],[-330,76,80,9],[-300,77,78,6],[-276,75,76,2],[-220,81,88],[-65,89,97],[-15,82,84],[16,61,68]]);
      });
      u.legs.push(leg);
      const floor=335-hip, boot=beard||w===6, shoe=boot?0x573931:w===2?top:dark;
      leg.userData.knee=joint(leg,'shin',0,-335,0,({cut,box})=>{
        cut(pants,[[floor+95,55,55],[floor+170,69,70,-6],[-133,77,82,-8],[-72,74,80,0],[-53,71,76,5],[-22,73,76,8],[21,65,65,10]]);
        cut(tint(pants,1.36),[[floor+113,73,77],[floor+145,74,77]]);
        cut(boot?ink:cream,[[floor,73,130,47],[floor+12,79,140,47],[floor+31,79,140,47]]);
        cut(shoe,[[floor+29,78,139,47],[floor+61,77,136,46],[floor+84,72,116,32],[floor+110,67,83,4],[floor+(boot?147:117),66,74]]);
        for(const y of [85,98]) box(boot?0xc08e62:cream,0,floor+y,306-y*1.92,83,8,21);
      });
      const rolled=w===1||w===2, sleeve=w===2?cream:top;
      const arm=joint(body,'arm',s*shoulder,409,0,({cut})=>{
        cut(sleeve,[[-328,43,45],[-291,62,65],[-248,68,69],[-227,65,67],[-193,71,72],[-67,76,79],[0,79,78],[43,62,61],[64,31,35]]);
        if(rolled||w===4) cut(w===4?trim:dark,[[-300,69,71],[-259,72,73]]);
      });
      u.arms.push(arm);
      arm.userData.e=joint(arm,'fore'+s,0,-295,0,({cut,oval})=>{
        cut(rolled?skin:sleeve,[[-251,43,46],[-199,51,54],[-181,55,59],[-165,53,56],[-91,64,66],[-17,62,64],[26,50,52]]);
        cut(w===1?cream:dark,[[-249,49,51],[-217,54,56]]);
        oval(skin,0,-287,0,44,69,52);
        for(let i=0;i<4;i++) oval(skin,-s*6,-329+Math.abs(i-1.5)*6,(i-1.5)*21,35,38,15,0,7,4);
        oval(skin,-s*32,-284,36,23,46,24,-s*.44);
      });
    }
    const head=u.head=joint(body,'head',0,685,12,({oval,cut,box,line})=>{
      cut(skin,[[-147,48,63,21],[-129,87,97,15],[-93,120,120,7],[-46,141,136,1],[18,143,136],[77,136,126],[122,112,98],[150,67,63],[157,30,28]],20);
      const brows=w===7?0x827371:tint(hair,.65), blush=new T.Color(skin).lerp(new T.Color(0xe45842),.22).getHex();
      for(const s of sides) {
        oval(skin,s*139,-19,0,30,42,27,s*-.22);
        oval(blush,s*151,-18,18,13,23,10);
        if([1,3,7].includes(w)) oval(w===7?cream:gold,s*150,-54,13,13,16,13);
        line(brows,beard?9:7,[[s*26,40,134],[s*51,49+(s===1?w%3*4:0),126],[s*81,41,110]],5);
        if(specs) {
          const pts=[];
          for(let i=0;i<=16;i++) {
            const a=i*Math.PI/8;
            pts.push([s*(56+42*Math.cos(a)),36*Math.sin(a)-3,146-10*Math.cos(a)]);
          }
          line(w===3?0x213438:w===7?0x954348:ink,5,pts,18);
          line(ink,4,[[s*98,4,136],[s*132,6,80],[s*147,3,4]],4);
        }
        if(w===1||w===2) for(let i=0;i<3;i++) oval(warm,s*(70+9*i),-37+i%2*8,120-i*6,3,3,3,0,6,3);
      }
      if(specs) box(ink,0,3,156,31,7,6);
      oval(blush,0,-29,137,beard?26:19,beard?21:16,21);
      if(beard) {
        cut(hair,[[-171,45,54,37],[-155,88,83,31],[-114,119,109,23],[-84,128,119,14],[-65,130,116,10]]);
        for(const s of sides) {
          oval(hair,s*115,-52,57,26,76,37,-s*.31);
          oval(hair,s*26,-57,136,34,14,14,-s*.24);
        }
      }
      const y=beard?-78:-69, z=beard?137:133, smile=[35,39,42,43,34,32,33,38][w];
      line(0x632b2a,5,[[-smile,y+9,z-6],[-18,y,z-2],[0,y-3,z-1],[20,y,z-2],[smile,y+12,z-6]],9);
      if(w===2||w===3) {
        oval(0x71322d,0,y+2,z-2,32,12,6,0,12,5);
        oval(cream,0,y+6,z+2,26,5,3,0,12,5);
      }
      // Nape and swept locks, with different partings and crown profiles.
      const hi=tint(hair,1.35);
      oval(hair,0,41,-44,152,136,115,0,16,9);
      for(const s of sides) oval(hair,s*128,54,23,26,76,49,s*.07);
      if(w===3) {
        for(let i=0;i<24;i++) {
          const a=i*2.4, b=i/24, r=153*Math.sqrt(1-b*b);
          oval(i%3?hair:hi,r*Math.cos(a),62+129*b,r*Math.sin(a)-32,56,58,56,0,8,5);
        }
      } else if(w===2||w===4) {
        const hat=w===2?0x214d72:trim;
        cut(hat,[[67,159,159,-8],[114,157,151,-9],[166,129,134,-12],[198,77,86,-17],[207,31,31,-18]],16);
        if(w===2) {
          oval(hat,0,73,135,156,14,107,0,16,5);
          oval(cream,0,139,138,37,36,8);
          box(top,0,139,148,30,30,4,.785);
          oval(top,0,207,-19,18,12,18);
        } else {
          cut(tint(hat,.81),[[54,158,158,-8],[66,169,166,-8],[109,167,165,-8],[119,158,159,-8]],18);
          box(cream,56,85,149,49,36,8,0,.36); oval(hat,0,210,-33,44,38,43);
        }
      } else {
        if(w===1||w===7) {
          oval(w===1?trim:dark,0,151,-95,82,42,74);
          oval(hair,0,193,-104,w===1?99:77,76,84,0,14,8);
          for(let i=-1;i<=1;i++) oval(hi,i*39,210,-58,25,49,31,i*.25);
        }
        if(w===5||w===6) {
          oval(hair,0,-51,-107,162,190,77);
          for(const s of sides) for(let i=0;i<3;i++)
            oval(i===1?hi:hair,s*(139-i*7),-73+i*20,46-i*53,36,158+i*11,48,s*(w===6?.12:-.08));
        }
        for(let i=0;i<5;i++) {
          const x=-103+i*46;
          if(w===0) oval(i%2?hair:hi,x,112+20*Math.cos(x/65),78-.003*x*x,59,49,64,-.57,10,6);
          else {
            const dir=w===5||w===7?-1:1;
            oval(i===2?hi:hair,dir*x,116+19*Math.cos(x/62),76-.003*x*x,60,62,61,-dir*.56,12,7);
          }
        }
        if(w===1||w===5||w===7) {
          const dir=w===1?1:-1;
          oval(hair,-dir*47,105,108,109,43,39,dir*.42,14,8);
          oval(hi,-dir*51,117,132,87,17,12,dir*.42,14,6);
          oval(hair,dir*87,101,85,69,34,39,-dir*.73);
          if(w===1) line(hair,10,[[-115,103,83],[-134,50,65],[-120,11,69],[-128,-6,65]],10);
        }
        if(w===6) {
          oval(hair,-53,84,109,114,41,39,.47);
          oval(0xa03859,-78,79,138,76,13,11,.52);
        }
        if(w===0) for(let i=0;i<8;i++) oval(hair,Math.sin(i*2.4)*94,148+14*Math.cos(i),Math.cos(i*2.4)*77,48,45,50,0,8,5);
      }
    });
    head.scale.x=width/143;
    u.eyes=joint(head,'eyes',0,0,0,({oval,line})=>{
      for(const s of sides) {
        const x=s*54;
        oval(0xfff6ea,x,0,123,27,22,12,0,12,7,s*.38);
        oval([0x604334,0x476a50,0x3c697c,0x55312a][w%4],x,0,133,16,19,6,0,10,6,s*.38);
        oval(ink,x,-1,137,11,14,5,0,9,5,s*.38);
        oval(0xffffff,x-4,6,142,4,5,3,0,7,4);
        line(ink,4,[[s*30,6,134],[s*51,20,129],[s*71,15,119],[s*82,7,112]],7);
      }
    });
    pose(root,0,{}); return root;
  }
  function pose(g,t,{walk=0,carry=0,wave=0,look=0}={}) {
    const u=g.userData, beat=t*9, phase=t+u.w*1.71, sway=Math.sin(phase*1.54);
    u.body.rotation.z=carry?0:.019*sway*(1-walk);
    u.body.position.x=carry?0:.011*sway*(1-walk);
    u.body.scale.y=carry?1:1+.005*Math.sin(phase*2);
    u.head.rotation.set(.027*Math.sin(phase),Math.max(-.9,Math.min(.9,look)),-.033*sway);
    const blink=phase%(3.4+u.w*.11);
    u.eyes.scale.y=Math.min(1,.045+Math.abs(blink-.71)*13);
    for(let i=0;i<2;i++) {
      const s=i?1:-1, stride=s*Math.sin(beat)*walk, leg=u.legs[i], arm=u.arms[i], e=arm.userData.e;
      leg.rotation.x=stride*.51;
      leg.userData.knee.rotation.x=Math.max(0,s*Math.cos(beat))*.54*walk;
      if(carry) {
        if(u.carry) continue;
        // Two-link reach to the lower side rails. Bend the elbow down and out.
        const target=V(s*.45,.805,.42).sub(u.body.position).sub(arm.position);
        const len=target.length(), axis=target.normalize(), bend=V(s*.46,-1,0).projectOnPlane(axis).normalize();
        const along=(len*len+.295**2-.323**2)/(2*len);
        const elbow=axis.clone().multiplyScalar(along).addScaledVector(bend,Math.sqrt(Math.max(0,.295**2-along**2)));
        const down=V(0,-1,0);
        arm.quaternion.setFromUnitVectors(down,elbow.clone().normalize());
        e.quaternion.setFromUnitVectors(down,axis.multiplyScalar(len).sub(elbow).normalize().applyQuaternion(arm.quaternion.clone().invert()));
        arm.scale.y=Math.max(1,len/.618);
      } else {
        arm.scale.y=e.scale.y=1;
        const hi=i?wave:0;
        arm.rotation.set(-stride*.46-.06+.035*sway-hi*.42,0,s*(.12+hi*2.13));
        e.rotation.set(-.23-hi*.31,0,hi*(.70+.34*Math.sin(t*11)));
      }
    }
    u.carry=carry;
  }
  return {person,pose,N:cast.length};
} };
