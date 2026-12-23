// Shopfronts. All distances out from a wall are positive, on either pavement.
(() => {
  const both = [-1, 1], pi = Math.PI, css = c => '#' + c.toString(16).padStart(6, '0');
  function letters(g, word, font, w, h, fill, edge, bow = 0, tilt = 0, neon = false) {
    g.save(); g.font = '900 100px ' + font; g.textAlign = 'center'; g.textBaseline = 'alphabetic'; g.lineJoin = 'round';
    const chars = [...word], widths = chars.map(l => g.measureText(l).width + 6), total = widths.reduce((a,b) => a+b);
    g.scale(w / total, h / g.measureText('H').actualBoundingBoxAscent);
    let u = -total / 2;
    for (let i = 0; i < chars.length; i++) {
      const a = widths[i], t = 2 * (u + a / 2) / total, r = Math.sin(i * 17 + word.length);
      g.save(); g.translate(u + a / 2, 35 + r * 3 + bow * (t * t - .32)); g.rotate(.048 * r + .08 * t * Math.sign(bow)); g.transform(1, 0, tilt, 1 + .06 * Math.cos(i * 4.4), 0, 0);
      g.strokeStyle = edge; g.lineWidth = 9; g.strokeText(chars[i], 1, 4);
      g.fillStyle = fill; g.fillText(chars[i], 0, 0);
      if (neon) { g.lineWidth = 2.5; g.strokeStyle = edge; g.strokeText(chars[i], 0, 0); }
      g.restore(); u += a;
    }
    g.restore();
  }
  window.HEShops = { create({ T, sc, L, city, SHOP, put, box, glass, glow, LIT, tone, board, picture, snowOn, solid, own, keep, cat, shopM }) {
    function corner() {
      const Z = SHOP, C = window.HECards, snow = 0xf5fbff, plum = 0x50306e, gold = 0xeab350, ivory = 0xffedcb,
        paint = [0x28675c,0xa65738,0x65c5be,0xe1a46e][city], dark = [0x143c3c,0x533128,0x247682,0x884737][city],
        light = [0xdca45c,0xe1ad77,0xff9d88,0x248485][city], surf = city === 3 ? 'plast' : 'wood';
      const slab = (w,h,d,x,y,z,c,a=0) => put('box:'+surf,w,h,d,x,y,Z+z,c,0,0,a);
      for (const s of both) slab(1.94,5.08,6,s*3.41,2.54,3,paint);
      slab(4.88,2.42,6,0,3.87,3,paint); slab(4.88,.98,6,0,.49,3,dark);
      // A single strip of illustrated faces is shared by the roof, side displays and counter.
      const ids = [[5,6,2,19,24],[13,18,17,6,12],[7,11,12,1,9],[16,17,15,21,18]][city], P=[], U=[], I=[];
      const art = board(4,15,(g,w,h,done) => {
        ids.forEach((id,i) => { const im = new Image(); im.onload = () => { g.drawImage(im,0,i*h/5,w,h/5); done(); }; im.src = C.art(id); });
      },0,0,0,0,true);
      const card = (x,y,z,a,w,h,id) => {
        const co=Math.cos(a), si=Math.sin(a), X=(p,q)=>x+p*co-q*si, Y=(p,q)=>y+q*co+p*si;
        const plate = (b,v,p,q,d,c) => box(b,v,.06,X(p,q),Y(p,q),Z+z-d,c,0,0,a);
        plate(w,h,0,0,0,plum); plate(w*.955,h*.971,0,0,.045,id===1?gold:ivory);
        const b=w*.84, v=b*.75, t=h*.39-v/2, n=P.length/3;
        plate(b+.05,v+.05,0,t,.08,dark);
        for (const [p,q] of [[1,-1],[-1,-1],[-1,1],[1,1]]) {
          P.push(X(p*b/2,t+q*v/2),Y(p*b/2,t+q*v/2),Z+z-.115); U.push((1-p)/2,1-(id+(1-q)/2)/5);
        }
        I.push(n,n+1,n+2,n,n+2,n+3);
        if (h>1) {
          for(let i=0;i<3;i++) plate(w*(.65-i*.1),h*.016,.08*w-i*.05*w,t-v/2-h*(.06+i*.043),.08,plum);
          for (let i=0;i<3;i++) plate(w*.065,h*.017,w*(.33-i*.11),h*.438,.08,plum);
          if (L.snow && h>2) box(w*.98,.13,.25,X(0,h/2),Y(0,h/2),Z+z-.04,snow,0,0,a);
        }
      };
      card(-1.95,6.39,.53,.49,2.96,4.29,0); card(1.98,6.58,.39,-.42,2.89,4.18,2); card(-.09,7.08,.16,.063,3.12,4.44,1);
      for (const s of both) {
        const x=s*3.33;
        card(x,1.79,-.24,s*.074,1.23,1.58,s<0?3:4);
        for(let i=0;i<2;i++) { const p=s*(1.38+.53*i); card(p,1.34,-.29,s*(i?.08:-.04),.435,.55,i+(s>0?2:0)); box(.5,.065,.24,p,1.11,Z-.26,dark); }
        slab(1.45,.1,.48,x,.94,-.19,dark); snowOn(1.42,.45,x,1,Z-.2);
        if (city===1) {
          for(let i=0;i<16;i++) { const c=i%3?paint:tone(paint,.06); put('cyl',.34,1.92,.34,x,.18+.31*i,Z-.06,c,0,0,pi/2); }
        } else if(city===2) {
          for(let i=-3;i<=3;i++) box(.213,4.97,.1,x+i*.233,2.5,Z-.062,i%2?paint:tone(paint,.22));
          for(const u of both) box(1.51,.13,.1,x,.53,Z-.17,ivory,0,0,u*.4);
        } else if(city===3) {
          put('cyl',1.54,.15,1.6,x,2.1,Z-.093,light,pi/2);
          for(let i=0;i<5;i++) box(.23,.23,.1,x+(i-2)*.304,.58,Z-.09,i%2?ivory:light,0,0,.785);
        } else {
          for (const y of [.33,.72,2.77]) slab(1.5,.09,.18,x,y,-.09,light);
          for (const u of both) box(.11,.48,.08,x+u*.66,.525,Z-.15,gold);
        }
        for(const p of [2.5,4.18]) {
          slab(.26,5.16,.33,s*p,2.58,-.12,dark);
          box(.095,4.92,.09,s*p,2.61,Z-.31,city===1?light:ivory);
          for(const y of [.23,2.77,4.87]) box(.34,.19,.41,s*p,y,Z-.14,city===2?light:gold);
        }
      }
      art.geometry.deleteAttribute('normal'); art.geometry.setAttribute('position',new T.Float32BufferAttribute(P,3)); art.geometry.setAttribute('uv',new T.Float32BufferAttribute(U,2)); art.geometry.setIndex(I);
      // Crimped bottom seal and a torn foil lip in front of the cards.
      box(8.72,.3,.27,0,.18,Z-.14,dark);
      for(let i=0;i<49;i++) box(.094,.25,.095,(i-24)*.176,.18,Z-.297,i%2?light:gold);
      box(8.7,.38,5.94,0,5.13,Z+2.97,dark);
      for(let i=0;i<21;i++) {
        const x=(i-10)*.41, y=5.17, h=.46;
        put('gab',.548,h,.38,x,y+h*.5,Z-.16-.016*(i%2),i%2?gold:ivory);
        box(.39,.36,.32,x,y-.09,Z-.18,i%2?gold:light);
        for(const u of both) box(.05,.29,.09,x+u*.09,y-.08,Z-.35,ivory);
      }
      snowOn(8.6,5.3,0,5.46,Z+3);
      // Sign, hinged canopy and bulbs.
      const a = 0, sign = board(7.36,1.64,(g,w,h)=>{
        g.translate(w/2,h/2);
        g.beginPath(); g.moveTo(-249,-29); g.quadraticCurveTo(0,-78,249,-29); g.lineTo(242,40); g.quadraticCurveTo(0,21,-242,40); g.closePath();
        g.fillStyle=css(plum); g.fill(); g.lineWidth=7; g.strokeStyle=css(gold); g.stroke();
        g.translate(0,-4); letters(g,'CARD CORNER','Georgia, serif',458,47,'#fff2bd','#271639',13,-.07);
      },0,4.07,Z-.54,pi,true);
      sign.material.alphaTest=.45; sign.rotation.z=-a;
      for(const s of both) {
        slab(7.18,.16,.43,0,4.06+s*.67,-.19,dark,a);
        for(let i=-9;i<=9;i++) { const x=i*.385; put('ball:bulb',.105,.105,.105,x,4.06+s*.67+x*a+(s>0?.228-.024*x*x:0),Z-.56,0xffdb8b); }
        for(let i=0;i<2;i++) box(.37,.37,.16,s*(3.94-i*.25),4.15+s*.14-i*.46,Z-.4,gold,0,0,.785);
      }
      const count=city===3?11:15;
      for(let i=0;i<count;i++) {
        const w=5.66/count,x=(i-(count-1)/2)*w, cloth=city===2||city===3, c=cloth?(i%2?light:ivory):i%3?dark:paint, z=city===3?1.44:1.15;
        box(w+.006,.12,z+.12,x,3.02,Z-z/2,c,-.28);
        if (cloth) put('cyl',w,.09,.39,x,2.83,Z-z,c,pi/2);
        else box(w,.19,.13,x,2.83,Z-z,city===1?light:gold);
        if(L.snow) box(w+.008,.12,z+.14,x,3.13,Z-z/2,snow,-.28);
      }
      if(city===3) for(let i=-8;i<=8;i++) box(.29,.29,.07,i*.46,3.31,Z-.32,i%2?light:ivory,0,0,.785);
      glow(4.84,1.7,.05,0,1.81,Z+1.94,0xa36740); glow(4.88,.045,1.96,0,2.61,Z+.98,0xffdfa0);
      for (const s of both) glow(.04,1.63,1.89,s*2.415,1.82,Z+.95,0xb47950);
      slab(4.88,.08,2,0,1,1,light); slab(4.94,.1,1,0,1.03,-.1,0xaa683b); box(4.94,.055,.06,0,1,Z-.6,gold);
      for(let i=-4;i<=4;i++) { slab(.5,.66,.11,i*.53,.61,-.054,i%2?paint:dark); box(.135,.135,.09,i*.53,.61,Z-.12,gold,0,0,.785); }
      const pack=board(.31,.43,picture(C.pack),0,0,0,0,true), rack=keep(new T.InstancedMesh(pack.geometry,pack.material,19));
      sc.remove(pack); sc.add(rack); let j=0;
      for (const y of [1.42,2.02]) {
        glow(4.7,.07,.38,0,y-.25,Z+1.67,0x603627); glow(4.67,.022,.042,0,y-.23,Z+1.468,0xffcd76);
        for(let i=-5;i<=5;i++) if(Math.abs(i)>1||y>1.6) {
          pack.position.set(i*.417,y,Z+1.56); pack.rotation.set(0,pi,.051*Math.sin(i*7+y)); pack.updateMatrix(); rack.setMatrixAt(j++,pack.matrix);
        }
      }
      if (cat) { const g = cat([0, 3, 2, 1][city]); g.scale.setScalar(1.55); g.position.set(0, 1.08, Z + .28); g.rotation.y = Math.PI; for (const n of ['up', 'nap']) if (g.userData[n]) g.userData[n].visible = n === 'up'; { const u = g.userData; u.body.rotation.x = -.78; u.body.position.set(0, .153, -.02); u.head.position.set(0, .347, .085); u.legs.forEach((l, i) => { const b = i > 1; l.rotation.x = b ? -1.25 : 0; l.position.y = .142 - (b ? .095 : 0); l.position.z = b ? -.08 : .075; }); u.tail.position.y = .065; u.tail.rotation.x = -.95; } sc.add(g); own.cat = g; }
      solid.push([0,Z-.1,2.6,.55]);
    }

    // Lettering, sign outline and glazing pattern.
    const faces = {
      BAKERY:['Georgia','oval','oven'], LAUNDRY:['Trebuchet MS','tube','wash'], HARDWARE:['Impact','steel','cut'],
      NOODLES:['Arial Black','flags','low'], BOOKS:['Palatino Linotype','ink','tall'], COCOA:['Cooper Black, Georgia','label','curve'],
      'SKI HIRE':['Impact','arrow','slope'], SOUP:['Rockwell, Georgia','pot','low'], WOOL:['Comic Sans MS','stitch','scallop'],
      SURF:['Arial Black','fin','slope'], 'ICE POPS':['Trebuchet MS','ice','curve'], 'DIVE SHOP':['Bahnschrift','tank','mask'],
      JUICE:['Arial Black','slice','cut'], KITES:['Comic Sans MS','ribbon','slope'], TEA:['Palatino Linotype','leaf','arch'],
      RUGS:['Cambria','weave','tall'], DATES:['Georgia','stamp','arch'], LAMPS:['Times New Roman','star','lantern']
    };
    function front({name,x,w,dir,Z,aw,deep,trim,k}) {
      const [font,badge,shape]=faces[name], gx=x-w*.143, gw=w*.548, dx=x+w*.32, ry=dir>0?0:pi,
        wood=[0xb87943,0x9f5937,0xd39b5c,0xb5713c][city], light=[0xffdc92,0xffdfa7,0xffeaa9,0xffce72][city], ink=tone(deep,-.58),
        half=gw/2, edge=half+.13, X=u=>gx+u*dir, door=(dx-gx)*dir;
      const B=(u,y,z,b,h,d,c,a=0,key='box')=>put(key,b,h,d,X(u),y,Z(z),c,0,0,a*dir),
        oval=(u,y,z,b,h,d,c,a=0)=>B(u,y,z,b,h,d,c,a,'ball'),
        disk=(u,y,z,b,h,d,c)=>put('cyl',b,d,h,X(u),y,Z(z),c,pi/2),
        line=(u,y,v,t,z,r,c,d=r,key='box')=>B((u+v)/2,(y+t)/2,z,Math.hypot(t-y,v-u)+.018,r,d,c,Math.atan2(t-y,v-u),key),
        chain=(points,z,r,c,d)=>{ for(let i=1;i<points.length;i++) line(...points[i-1],...points[i],z,r,c,d); },
        ring=(u,y,z,b,h,c)=>B(u,y,z,b/.67,h/.67,1,c,0,'rim'),
        snow=(u,y,z,b,d)=>snowOn(b,d,X(u),y,Z(z));
      const base=shape==='low'?.8:shape==='wash'||shape==='mask'?.48:shape==='tall'?.26:.42,
        high=shape==='low'?2.43:shape==='oven'?2.6:2.66;
      B((x-gx)*dir,1.73,.042,w-.14,3.42,.118,deep,0,city===3?'box:plast':'box:wood');
      B((x-gx)*dir,.15,.13,w-.2,.23,.19,ink);
      B(0,base/2,.134,gw+.24,base,.135,aw);
      B(0,base,.206,gw+.28,.109,.34,shape==='oven'?wood:trim); snow(0,base+.077,.22,gw+.24,.29);
      for(const s of both) B(s*edge,1.46,.153,.19,2.86,.17,aw);
      if (base>.5) for(let i=-2;i<=2;i++) B(i*gw/5,base*.53,.212,gw*.17,base*.54,.032,deep,i===-1?.046:0);
      // Clip the goods themselves so the timber backing shows between the panes.
      const display=board(gw,high-base,(g,b,h2)=>{
        const h=h2/2;
        HEFacade.inside(name,91+k*37)(g,b,h); g.save(); g.translate(0,h);
        const path=()=>{
          g.save(); g.scale(b,h); g.beginPath();
          if(shape==='wash'||shape==='mask') {
            const n=shape==='wash'?3:2;
            for(let i=0;i<n;i++) { const u=(i+.5)/n; g.moveTo(u+.44/n,.525); g.ellipse(u,.525,.44/n,Math.min(.423,b/h*.44/n),0,0,2*pi); }
          } else if(shape==='oven'||shape==='arch'||shape==='tall'||shape==='lantern') {
            const n=shape==='oven'?1:shape==='tall'?4:3;
            for(let i=0;i<n;i++) {
              const l=(i+.053)/n, r=(i+.947)/n, m=(i+.5)/n;
              g.moveTo(l,.96); g.lineTo(l,.4);
              if(shape==='lantern'||shape==='arch') { g.bezierCurveTo(l,.18,m-.06,.18,m,.035); g.bezierCurveTo(m+.06,.18,r,.18,r,.4); }
              else g.bezierCurveTo(l,-.065,r,-.065,r,.4);
              g.lineTo(r,.96); g.closePath();
            }
          } else if(shape==='cut'||shape==='slope'){
            const pts=shape==='cut'?[[.018,.23],[.1,.035],[.92,.035],[.982,.2],[.982,.94],[.018,.94]]:[[.02,.2],[.98,.035],[.945,.95],[.067,.95]];
            for (const [u,v] of pts) g.lineTo(u,v); g.closePath();
          } else if(shape==='scallop') {
            g.moveTo(.025,.95);g.lineTo(.025,.24); for(let i=0;i<4;i++) g.quadraticCurveTo(.025+(i+.5)*.2375,-.16,.025+(i+1)*.2375,.24); g.lineTo(.975,.95); g.closePath();
          } else g.roundRect(.02,.046,.96,.91,shape==='low'?.045:.19);
          g.restore();
        };
        path();g.fillStyle='rgba(0,0,0,.25)';g.fill();
        path();g.strokeStyle=css(ink);g.lineWidth=13;g.stroke();g.lineWidth=6;g.strokeStyle=css(trim);g.stroke(); g.restore();
      },gx,(base+high)/2,Z(.177),ry,true,2);
      shopM.push(display.material);
      if(['low','curve','scallop','slope','cut'].includes(shape)) for(const s of both) B(s*gw*.24,1.52,.202,.068,high-base-.27,.092,aw,s*.024);
      // Recessed door with glazed top, kick plate and brass latch.
      B(door,1.33,.132,1.44,2.65,.07,ink); B(door,1.22,.18,1.14,2.36,.085,aw);
      B(door,.46,.235,.89,.55,.044,deep); B(door,.21,.26,.93,.08,.05,wood);
      if(['wash','mask','oven','curve'].includes(shape)) {
        disk(door,1.61,.246,.87,.87,.063,trim); put('cyl:pane',.7,.043,.7,dx,1.61,Z(.281),LIT,pi/2);
      } else {
        glass(.816,1.23,.04,dx,1.51,Z(.24),LIT); B(door,1.85,.274,.84,.045,.054,trim);
        if(city===3||shape==='tall') B(door,1.51,.27,.038,1.23,.05,trim);
      }
      oval(door-.46,1.04,.303,.13,.136,.142,light);
      B(door,.067,.224,1.44,.09,.434,tone(L.walk,-.25));
      for (const s of both) B(door+s*.656,1.32,.221,.13,2.57,.14,trim);
      B(door,2.57,.213,1.57,.18,.25,wood);
      if(name!=='WOOL') {
        B(door,2.438,.389,1.631,.101,.692,aw);
        for(const s of both) B(door+s*.595,2.344,.38,.113,.196,.579,wood);
        if(city===3) {
          for(let i=-2;i<=2;i++) B(door+i*.26,3.016,.177,.197,.197,.09,i%2?aw:light,.785);
        } else if(name==='BOOKS') {
          for(let j=0;j<3;j++) {
            const u=door+.076*Math.sin(j*7), b=1.18-.141*j, y=2.714+j*.206;
            B(u,y,.344,b,.207,.439,j%2?wood:aw); B(u,y,.572,b-.135,.12,.041,trim);
          }
        } else if(name==='BAKERY') {
          for(let j=-2;j<=2;j++) oval(door+j*.229,3.085-.066*j*j,.333,.351,.442-.054*Math.abs(j),.397,-1===j||1===j?wood:light,-j*.46);
        } else {
          B(door,2.993,.142,1.33,.518,.08,ink);
          glass(1.18,.38,.044,dx,2.993,Z(.196),LIT);
          for(const s of both) B(door+s*.21,2.993,.23,.058,.42,.058,trim,s*.13);
          snow(door,2.544,.389,1.629,.692);
        }
      }
      const tag=(u,y,z,b,h,a=0)=>{
        const m=board(b,h,(g,W,H)=>{
          g.save(); g.scale(W/512,H/100); g.beginPath();
          const poly=pts=>{for (const [p,q] of pts) g.lineTo(p,q);g.closePath();};
          switch(badge) {
            case 'oval': case 'slice': case 'leaf': g.ellipse(256,50,250,47,0,0,pi*2); break;
            case 'tube': case 'tank': case 'pot': g.roundRect(5,5,502,90,badge==='tube'?44:20);break;
            case 'label': case 'star': case 'stamp': poly([[5,50],[33,15],[165,13],[207,4],[311,4],[345,13],[480,13],[507,50],[475,88],[310,88],[251,97],[185,88],[35,88]]); break;
            case 'arrow': poly([[5,9],[437,9],[437,2],[509,50],[437,98],[437,89],[5,89],[27,50]]); break;
            case 'fin':g.moveTo(4,54);g.quadraticCurveTo(154,-38,502,38);g.lineTo(484,92);g.quadraticCurveTo(114,96,4,54); break;
            case 'ribbon': poly([[4,8],[254,19],[508,4],[480,53],[506,87],[254,96],[4,87],[29,47]]);break;
            case 'steel': poly([[6,23],[27,6],[489,6],[506,24],[506,78],[487,94],[26,94],[6,76]]);break;
            case 'stitch': case 'weave': g.roundRect(7,7,498,86,badge==='stitch'?34:4); g.setLineDash([8,5]); break;
            case 'ice': case 'flags': for(let i=0;i<name.length;i++) if(name[i]!==' ') g.roundRect(4+i*504/name.length,6+4*(i%2),501/name.length,85,badge==='ice'?19:1);break;
          }
          const pale=['oval','arrow','ice','leaf','stitch','stamp','ribbon'].includes(badge), paper=pale?trim:ink;
          g.fillStyle=css(paper); g.fill();g.lineWidth=4;g.strokeStyle=css(pale?ink:light);g.stroke();g.restore();
          g.translate(W*(badge==='arrow'?.46:badge==='fin'?.55:.5),H*(badge==='fin'?.56:.51));
          if(badge==='flags'||badge==='ice') {
            const unit=W*.984/name.length;
            for(let i=0;i<name.length;i++) if(name[i]!==' '){
              g.save(); g.translate((i-(name.length-1)/2)*unit,(i%2-.5)*H*.049); g.rotate(.046*Math.sin(i*3.91));
              letters(g,name[i],font+', sans-serif',unit*(name[i]==='I'?.444:.719),H*.483,css(pale?ink:light),css(pale?trim:deep)); g.restore();
            }
            return;
          }
          const bent=['oval','leaf','label','star','slice'].includes(badge), tilt=['fin','arrow','slice','tube'].includes(badge)?-.19:0;
          letters(g,name,font+', sans-serif',W*(bent?.712:badge==='fin'?.66:badge==='ink'?.94:.805),H*(bent?.46:badge==='ink'?.71:.516),css(pale?ink:light),css(pale?trim:deep),bent?11:0,tilt,badge==='tube');
        },X(u),y,Z(z),ry,true);
        m.material.alphaTest=.4; m.rotation.z=a;
      };
      const steam=(u,y,z,r)=>{
        for (const s of both) { const p=u+s*.34*r, h=y+(s<0?.89:1.19)*r;
          chain([[p,y],[p-.12*r,y+.26*r],[p+.11*r,h-.28*r],[p-.035*r,h]],z,.122*r,trim,.125);
        }
      };
      const shade=(y,depth,c,angle=.27)=>{
        put('box',gw+.57,.125,depth,gx,y,Z(depth*.5),c,angle*dir);
        B(0,y-depth*.5*Math.sin(angle),depth-.02,gw+.61,.158,.12,deep);
      };
      const bounds=(u,b,top)=>({x0:X(u)-b/2,x1:X(u)+b/2,top});
      switch(name) {
        case 'BAKERY': {
          for(let j=0;j<13;j++) {
            const a=(j-6)*.231, p=half*.922*Math.sin(a), y=1.75+.852*Math.cos(a);
            B(p,y,.258,gw*.105,.259,.22,j%3===1?tone(wood,.11):wood,-Math.atan2(.85*Math.sin(a),half*.922*Math.cos(a)));
          }
          for(const s of both) B(s*half*.923,1.115,.245,.25,1.21,.234,wood);
          B(0,2.83,.64,gw+.3,.29,1.22,deep);
          put('cyl',.38,gw-.37,.38,gx,2.76,Z(1.145),wood,0,0,pi/2);
          put('cyl',.17,gw+.46,.17,gx,2.77,Z(1.144),light,0,0,pi/2);
          for(const s of both) oval(s*(half+.16),2.77,1.154,.42,.234,.225,ink);
          oval(0,3.366,.68,gw+.39,1.37,1.43,wood);
          for(let i=-2;i<=2;i++) oval(i*gw*.138,3.77-.039*i*i,1.239,.201,.498,.147,light,-.52);
          tag(0,3.171,1.409,gw*.775,.807);
          return bounds(0,gw*.68,4.08);
        }
        case 'BOOKS': {
          const h=.94;
          for(const s of both) {
            const u=s*(half+.32);
            line(0,3.72,u,3.72-h,.662,.37,trim,1.26);
            for(const y of [3.51,3.73,3.948]) line(0,y,u,y-h,.678,y===3.73?.039:.114,y===3.73?wood:aw,1.346);
            for(let i=0;i<2;i++) { const q=door+s*(.65+i*.218), height=2.93-i*.36+s*.104;
              B(q,height/2,.3,.208,height,.211,i?wood:deep,.026*s);
              for(const v of [.26,.37,height-.29,height-.566]) B(q,v,.41,.189,.06,.042,light); }
          }
          B(0,3.055,1.346,gw*.719,.69,.13,ink); tag(0,3.055,1.421,gw*.68,.66);
          B(.73,2.666,1.182,.21,.66,.08,wood,.1);
          return bounds(0,1.14,4.06);
        }
        case 'LAUNDRY': {
          for(let i=-1;i<=1;i++){
            const p=i*gw/3,b=gw*.307;
            ring(p,1.515,.238,b,b,trim); B(p+b*.46,1.53,.291,.13,.371,.126,wood);
            disk(p-.36,2.4,.227,.14,.14,.11,trim); B(p+.115,2.4,.22,.51,.096,.08,ink);
          }
          shade(2.806,.77,trim,.12); tag(0,3.245,.802,gw,.81);
          for(const s of both) line(s*edge,2.74,s*(edge+.112),4.99,.63,.085,wood);
          const Y=u=>4.34+.62*(u/edge)**2;
          for(let i=-3;i<=3;i++){
            const u=i*edge*.283, y=Y(u), c=i%2?trim:aw, a=i*.056;
            line(u-.15*edge,Y(u-.15*edge),u+.15*edge,Y(u+.15*edge),.682,.043,ink);
            if (i%3) { B(u,y-.328,.716,.384,.61,.058,c,a); B(u-.087,y-.62,.722,.235,.19,.062,c,a); B(u,y-.105,.76,.393,.074,.036,light,a); }
            else { B(u,y-.351,.706,.505,.71,.064,c,a); for(const s of both) B(u+s*.312,y-.204+s*a*.315,.703,.253,.27,.061,c,a+s*.44); }
            B(u+.132,y,.774,.068,.189,.078,wood,a);
          }
          return bounds(0,gw+.56,5.05);
        }
        case 'HARDWARE': {
          for(const s of both) {
            const u=s*edge;
            line(u,.094,u-s*.14,4.082,.296,.29,s>0?wood:trim,.227);
            put('box',.271,1.94,.217,X(u-s*.104),3.29,Z(.763),s>0?wood:trim,dir*.541);
            B(u,.448,.318,.37,.732,.231,s>0?ink:trim,.033*s);
            if(s<0) disk(u,.258,.437,.164,.164,.02,ink);
            if(s>0) {
              B(u-.232,4.107,1.126,1.29,.489,.572,tone(ink,.073),-.092);
              B(u+.31,4.062,1.147,.3,.65,.61,trim);
              B(u-.795,3.987,1.134,.532,.247,.571,tone(ink,.073),.4);
            } else {
              for(const t of both) {
                line(u+.11,3.854,u+.11+t*.438,4.108,1.19,.338,trim,.348);
                line(u+.11+t*.438,4.051,u+.11+t*.476,4.582,1.19,.302,trim,.343);
              }
            }
          }
          shade(2.8,.856,wood,.12);
          for(let i=-6;i<=6;i++) B(i*gw/14,2.61,.817,.142,.23,.081,trim,pi/4);
          tag(0,3.193,1.184,gw*.906,.835);
          return bounds(0,gw+.91,4.834);
        }
        case 'COCOA': {
          const u=-.25, b=gw*.79;
          B(0,2.75,.619,gw+.61,.2,1.204,trim);
          oval(0,2.83,.688,gw+.66,.217,1.315,wood);
          ring(u+b*.51,3.61,.737,1.476,1.375,trim);
          oval(u,3.21,.642,b,.832,1.185,trim); B(u,3.753,.656,b,1.12,1.186,trim);
          B(u,4.286,.674,b+.144,.17,1.27,wood); snow(u,4.407,.674,b+.14,1.27);
          for(let i=-2;i<=2;i++) B(u+i*.429,4.39+.083*Math.cos(i*4),.841,.459,.47,.53,i%2?light:trim,i*.186);
          steam(u,4.518,1.042,1);tag(u,3.604,1.279,b*.92,.99);
          return bounds(u,b+.4,5.79);
        }
        case 'NOODLES': case 'SOUP': {
          const noodle=name==='NOODLES';
          B(0,2.602,.592,gw+.476,.21,1.18,wood);
          if(noodle) {
            for(const i of [0,1]) line(.242,3.53,1.473+i*.57,5.433-i*.166,1.18,.118,wood);
            for(let i=0;i<8;i++) oval((i-3.5)*.336,3.986+.12*Math.sin(i*3),1.088,.56,.513,.55,light,.27);
          } else {
            for(const s of both) ring(s*half*.899,3.389,.722,.98,.644,light);
            oval(0,3.909,.656,gw*.91,.846,1.16,wood);
            B(0,4.351,.676,.595,.222,.4,ink); snow(0,4.512,.67,.59,.39);
          }
          put('dome',gw,2.253,1.26,gx,3.806,Z(.712),aw,pi);
          B(0,3.812,.702,gw+.16,.154,1.314,trim);
          steam(-.53,noodle?4.084:4.138,1.107,1.19);
          tag(0,3.255,1.385,gw*.737,.796);
          if(noodle) for(const s of both) { oval(s*half*.917,2.809,.989,.45,.87,.475,light); for(const y of [2.4,3.22]) B(s*half*.917,y,.991,.281,.079,.262,ink); }
          return bounds(0,gw+.16,5.64);
        }
        case 'WOOL': {
          shade(2.836,1.035,wood,.14); snow(0,2.966,.51,gw+.51,1.02);
          for(const s of both) {
            line(door-s*.674,1.798,door+s*.881,4.171,.32,.088,wood,.124);
            oval(door+s*.881,4.171,.33,.229,.22,.219,light);
          }
          for(let j=0;j<12;j++) {
            const q=(j-5.5)*.284,p=door+.839*Math.sin(q),y=2.503+.944*Math.cos(q),c=j%3===0?wood:j%2?aw:trim;
            oval(p,y,.5,.521,.524,.439,c);
            for(let i=-1;i<=1;i++) B(p+i*.088,y,.713,.032,.367,.034,c===trim?wood:light,.47*Math.sin(j*3.72));
          }
          for(let i=-2;i<=2;i++) {
            const p=i*gw*.187,y=2.986+.219*Math.cos(i*2.944);
            oval(p,y,.731,.984,1.023,1.012,i%2?aw:trim);
          }
          tag(0,3.213,1.272,gw*.85,.941);return bounds(door,2.03,4.32);
        }
        case 'SKI HIRE': case 'SURF': {
          const surf=name==='SURF';
          for(const s of both) {
            const p=s*(edge-.043),a=-s*(surf?.133:.104);
            if(surf) {
              oval(p,2.064,.275,.775,4.106,.271,trim,a);
              oval(p,2.064,.369,.57,3.725,.12,aw,a);
              B(p,2.064,.431,.054,3.81,.031,light,a);
              for(const y of [1.04,1.22]) B(p-s*.125,y,.433,.561,.096,.025,trim,a-.283);
            } else {
              for(const j of [-1,1]) {
                const u=p+j*.139,h=4.45+.292*s*j;
                B(u,h*.5,.233,.22,h-.19,.159,j<0?wood:trim,a);
                oval(u-h*.48*Math.sin(a),h-.132,.425,.245,.683,.61,j<0?wood:trim,a);
                for(const y of [1.12,1.77]) B(u+(h/2-y)*Math.sin(a),y,.342,.248,.245,.182,ink,a);
              }
            }
          }
          if(surf) {
            oval(-.108,3.066,.789,gw+.94,.787,1.368,wood,.093);
            for(let i=-2;i<=2;i++) oval(i*gw*.18,3.328+.11*Math.sin(i+1),.643,1.15,.732,.64,trim);
            tag(0,3.201,1.492,gw+.278,1.121);
          } else {
            for(const s of both) {
              line(s*half,2.67,-s*half*.637,4.409,.839,.147,wood,.189);
              B(-s*half*.637,4.409,.843,.282,.314,.301,ink,s*.46);
            }
            shade(2.852,.988,aw); snow(0,2.977,.48,gw+.54,.95);
            tag(0,3.37,1.103,gw+.27,1.042);
          }
          return bounds(0,gw+1.03,surf?4.17:4.994);
        }
        case 'ICE POPS': {
          for(let i=-2;i<=2;i++){
            const p=i*gw*.199,y=3.69+.282*Math.cos(i*2.131), b=gw*.197,c=i%2?trim:aw,a=-i*.083;
            B(p,y-.758,.5,.222,1.017,.22,wood,a);
            B(p,y,.592,b,1.3,.999,c,a); disk(p-.61*Math.sin(a),y+.61,.592,b,b,.999,c);
            B(p-.164,y+.41,1.102,.081,.561,.041,light,a);
          }
          tag(0,3.164,1.186,gw+.361,1.03); return bounds(0,gw+.4,5.13);
        }
        case 'DIVE SHOP': {
          for(const s of both) {
            ring(s*gw*.25,1.517,.25,gw*.466,1.93,trim);
            B(s*gw*.25,2.609,.381,.203,.53,.566,wood);
          }
          chain([[edge,.317],[edge,4.306],[edge-.356,4.614],[edge-.974,4.614]],.262,.278,wood,.273);
          B(edge-.842,4.614,.337,.316,.39,.45,trim);
          for(let j=0;j<4;j++) ring(edge-1.341+.117*Math.sin(j*3.81),4.678+j*.38,.534,.313+j*.048,.313+j*.048,trim);
          B(0,2.999,.521,gw+.38,.714,.958,aw);
          B(0,1.71,.326,.36,.242,.157,trim);
          for(const s of both) {
            B(s*(edge-.15),1.537,.293,.37,.366,.194,trim);
            B(s*(edge-.15),1.538,.402,.162,.181,.051,deep);
          }
          tag(0,3.037,1.04,gw+.181,.924);return bounds(edge-.748,1.94,6.1);
        }
        case 'JUICE': {
          shade(2.81,1.029,wood);
          const r=gw*.459;
          B(0,3.171,.56,r*2,r*2,.945,wood,0,'dome'); B(0,3.171,.992,r*1.834,r*1.834,.08,light,0,'dome');
          B(0,3.093,.53,r*2,.194,.997,trim);
          for(let j=0;j<=6;j++){const a=j*pi/6;line(0,3.171,r*.931*Math.cos(a),3.171+r*.931*Math.sin(a),1.057,.079,trim);}
          chain([[-.34,3.47],[-1.068,5.438],[-1.806,5.622]],.673,.185,aw);
          tag(0,3.087,1.113,gw+.089,.996);return bounds(0,gw,5.74);
        }
        case 'KITES': {
          for (const s of both) {
            const p=s*(half-.449), y=4.259-s*.233;
            B(p,y,1.005,1.656,1.656,.094,s<0?aw:light,.785);
            for(const t of both) B(p,y+t*.571,1.077,2.283,1.16,.058,t>0?trim:deep,t>0?0:pi,'gab');
            line(p-1.18,y,p+1.18,y,1.132,.065,wood);line(p,y-1.18,p,y+1.18,1.132,.064,wood);
            chain([[p,y-1.17],[p+.233,y-1.57],[p-.045,2.47]],1.03,.04,trim);
          }
          shade(2.769,.833,aw,.12);tag(0,3.021,1.243,gw+.09,.96);return bounds(0,gw+1.4,5.77);
        }
        case 'TEA': {
          const b=gw*.676;
          ring(-b*.47,3.471,.69,1.76,1.479,wood);
          chain([[.641,3.077],[1.475,3.377],[1.96,4.087],[2.32,4.142]],.62,.361,wood,.484);
          oval(0,3.536,.667,b,1.964,1.29,aw); oval(0,4.368,.612,b*.782,.397,1.03,wood);
          oval(0,4.676,.639,.335,.305,.314,light); B(0,2.69,.628,gw+.131,.173,1.233,wood);
          tag(0,3.536,1.34,b*.86,1.097);return bounds(0,gw+.49,4.93);
        }
        case 'RUGS': {
          shade(3.145,1.143,wood,.255);
          for(let j=-2;j<=2;j++){
            const p=j*gw*.199,b=gw*.192,c=j%2?trim:aw;
            B(p,2.897,1.151,b,.668,.072,c);
            B(p,2.631,1.204,b,.066,.038,wood);
            for(let i=-2;i<=2;i++) B(p+i*b*.171,2.481,1.161,.06,.2+.035*Math.sin(i+j),.066,light);
            disk(p,3.36,.693,b,b,.916,c);disk(p,3.36,1.17,b*.666,b*.666,.039,wood);disk(p,3.36,1.199,b*.362,b*.362,.03,ink);
          }
          tag(0,2.924,1.251,gw*.766,.727);break;
        }
        case 'DATES': {
          for(const s of both) {
            const p=s*(edge-.019),y=4.092+.214*s;
            line(p,.14,p-s*.176,y,.241,.25,wood,.236);
            for(let i=-2;i<=2;i++) {
              const a=i*.536;
              const f=i*s>0?.59:1; oval(p-s*.31+Math.sin(a)*.681*f,y+.473*Math.cos(a),.69,.398,1.68*f,.312,i%2?aw:tone(aw,.085),-a);
            }
            for(let j=0;j<6;j++) oval(p-s*.151+.291*Math.cos(j*2.4),y-.181-j*.104,.87,.298,.435,.293,j%2?wood:light,j*.35);
          }
          shade(2.859,.933,wood);tag(0,3.251,1.093,gw*.836,.96);return bounds(0,gw+.83,5.86);
        }
        case 'LAMPS': {
          B(0,3.81,.531,gw+.56,.159,.996,wood);
          for(let j=-2;j<=2;j++){
            const p=j*gw*.192,y=2.883+.143*Math.cos(j*3);
            B(p,(y+3.84)/2,.786,.049,3.84-y,.046,ink);
            B(p,y,.823,.568,.648,.561,light,0,'ball:bulb');
            B(p,y+.339,.812,.774,.404,.737,wood,0,'cone');
            B(p,y-.32,.811,.386,.14,.381,wood);
            for(const s of both) B(p+s*.204,y,.985,.031,.638,.042,ink);
          }
          tag(0,3.779,1.253,gw*.862,1.002); return bounds(0,gw,4.36);
        }
      }
    }
    return { front, corner };
  } };
})();
