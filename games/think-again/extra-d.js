(function (root, factory) {
  'use strict';
  const api = factory();
  if (typeof module === 'object' && module.exports) module.exports = api;
  else { root.ThinkAgainPacks ||= {}; root.ThinkAgainPacks.d = api; }
})(typeof globalThis !== 'undefined' ? globalThis : this, function () {
  'use strict';
  const pair = (en,hu) => ({en,hu});
  const clamp = (n,a,b) => Math.max(a,Math.min(b,n));
  const centre = o => ({x:o.x+o.w/2,y:o.y+o.h/2});
  const object = (id,shape,x,y,w,h,en,hu,kind='ink',extra={}) => ({id,shape:'d-'+shape,x,y,w,h,label:pair(en,hu),kind,...extra});
  const notice = (s,en,hu) => {s.feedback=pair(en,hu);return s;};
  // Only a loose piece moves. What is printed stays where it is, however it is pushed.
  const move = (o,a) => {
    if(o.kind!=='move')return false;
    if(a.type==='move' && Number.isFinite(a.x) && Number.isFinite(a.y)) {o.x=clamp(a.x-o.w/2,20,780-o.w);o.y=clamp(a.y-o.h/2,50,455-o.h);return true;}
    if(a.type==='nudge' && Number.isFinite(a.dx) && Number.isFinite(a.dy)) {o.x=clamp(o.x+a.dx,20,780-o.w);o.y=clamp(o.y+a.dy,50,455-o.h);return true;}
    return false;
  };
  const near = (a,b,dx,dy) => Math.abs(a.x-b.x)<=dx && Math.abs(a.y-b.y)<=dy;
  // The foot of the wall, the moon and the stars (each one can be seen in the bucket), the ground, and the places behind the bush and the basket.
  const HOLE = {x:414,y:373}, MOON = 610, STARS = [[385,78],[235,120],[95,70],[735,190],[480,140]], GROUND = 404, SNAIL = {x:580,y:334}, EGG = {x:88,y:335};
  const mouse = {
    id:'p21-mouse',pack:'d',title:pair('To the point','Pont ott'),
    objective:pair('Get the mouse to the cheese.','Juttasd el az egeret a sajthoz.'),
    initial:{},
    hints:[pair('The wall is solid. What the mouse needs is a hole.','A fal tömör. Az egérnek egy lyuk kellene.'),pair('Read the sentence, right to the very end.','Olvasd végig a mondatot, egészen a legvégéig.'),pair('Put the full stop at the foot of the wall.','Tedd a mondatvégi pontot a fal tövébe.')],
    objects:[object('sentence','sentence',110,72,520,56,'Printed sentence: No way through','Nyomtatott mondat: Itt nincs átjáró'),object('wall','wall',392,168,44,232,'Printed brick wall','Nyomtatott téglafal'),object('cheese','cheese',610,336,100,64,'Printed cheese','Nyomtatott sajt'),object('mouse','mouse',190,346,96,54,'Hungry mouse','Éhes egér'),object('ladder','ladder',70,262,46,138,'Short ladder','Rövid létra','move'),object('stop','stop',638,69,56,56,'Loose full stop at the end of the sentence','Különálló pont a mondat végén','move')],
    test:{type:'custom',objects:['sentence','wall','cheese','mouse','ladder','stop']},
    solution:[{text:pair('Take the full stop from the end of the sentence and put it at the foot of the wall.','Vedd le a pontot a mondat végéről, és tedd a fal tövébe.'),action:{type:'move',id:'stop',target:'wall',x:414,y:373}}],
    payoff:pair('The sentence lost its full stop. The mouse found the cheese.','A mondat elvesztette a pontját. Az egér megtalálta a sajtot.')
  };
  const moon = {
    id:'p22-moon',pack:'d',title:pair('Out of reach','Elérhetetlen'),
    objective:pair('Catch the moon for the little bear.','Hozd le a Holdat a kis macinak.'),
    initial:{},
    hints:[pair('The moon is too far away for any net.','A Holdhoz minden háló túl rövid.'),pair('Look into the water. What does it show?','Nézz bele a vízbe. Mit látsz benne?'),pair('Put the bucket of water right under the moon.','Tedd a vödör vizet pont a Hold alá.')],
    objects:[object('moon','moon',565,60,90,90,'Printed moon','Nyomtatott Hold'),object('bear','bear',70,258,120,146,'Little bear looking up','Felfelé néző kis maci'),object('net','net',225,272,70,132,'Butterfly net','Lepkeháló','move'),object('bucket','bucket',330,304,110,100,'Bucket of water','Vödör víz','move')],
    test:{type:'custom',objects:['moon','bear','net','bucket']},
    solution:[{text:pair('Put the bucket of water on the ground, right under the moon.','Tedd a vödör vizet a földre, pont a Hold alá.'),action:{type:'move',id:'bucket',x:610,y:354}}],
    payoff:pair('The moon is in the bucket. The bear is over the moon.','A Hold a vödörben van, a maci meg a hetedik mennyországban.')
  };
  const chick = {
    id:'p23-chick',pack:'d',title:pair('One is missing','Valaki hiányzik'),
    objective:pair('Find the fourth chick.','Keresd meg a negyedik csibét.'),
    initial:{open:false},
    hints:[pair('Not behind the bush, and not behind the basket.','Nincs sem a bokor, sem a kosár mögött.'),pair('Is this really the last page?','Biztos, hogy ez az utolsó oldal?'),pair('Lift the bottom right corner of the sheet.','Hajtsd fel a lap jobb alsó sarkát.')],
    objects:[object('hen','hen',175,215,150,150,'Hen counting her chicks','A csibéit számoló kotlós'),object('chick1','chick',335,305,52,58,'First chick','Első csibe'),object('chick2','chick',400,309,52,58,'Second chick','Második csibe'),object('chick3','chick',462,303,52,58,'Third chick','Harmadik csibe'),object('basket','basket',35,285,106,80,'Basket','Kosár','move'),object('bush','bush',515,250,130,115,'Bush','Bokor','move'),object('corner','corner',688,368,112,112,'Loose corner of the sheet','A lap felpöndörödött sarka','fold')],
    test:{type:'custom',objects:['hen','chick1','chick2','chick3','basket','bush','corner']},
    solution:[{text:pair('Lift the bottom right corner of the sheet. The chick is on the next page.','Hajtsd fel a lap jobb alsó sarkát. A csibe a következő oldalon van.'),action:{type:'use',id:'corner'}}],
    payoff:pair('There you are! Already on the next page.','Hát itt vagy! Már a következő oldalon.')
  };
  const levels=[mouse,moon,chick];
  const holeMade = s => {const p=centre(s.objects.stop);return Math.abs(p.x-HOLE.x)<=36 && p.y>=325;};
  const above = (s,x,by) => {const o=s.objects.bucket;return Math.abs(centre(o).x-x)<=by && o.y>=230;};
  const star = s => STARS.some(([x])=>above(s,x,30));
  function success(l,s) {
    if(l.id==='p21-mouse')return holeMade(s);
    if(l.id==='p22-moon')return above(s,MOON,45);
    if(l.id==='p23-chick')return s.custom.open;
    return false;
  }
  function apply(l,s,a,final) {
    const o=s.objects[a.id];if(!o)return undefined;
    if(l.id==='p21-mouse') {
      s.held=!final&&!holeMade(s); // while the piece that makes the hole is still in the hand, the mouse does not set off yet
      if(o.id==='mouse'&&a.type==='use')return notice(s,'The mouse sniffs. Cheese, no doubt about it.','Az egér szimatol. Ez bizony sajt.');
      if(!move(o,a))return undefined;
      const p=centre(o);
      if(o.id==='ladder')return Math.abs(p.x-HOLE.x)<80?notice(s,'The ladder is too short for this wall.','Ehhez a falhoz rövid a létra.'):notice(s,'The loose piece moves across the paper.','A különálló darab elmozdul a papíron.');
      if(holeMade(s)) {if(final){o.x=HOLE.x-o.w/2;o.y=HOLE.y-o.h/2;}return s;}
      if(near(p,centre(s.objects.wall),50,130))return notice(s,'A fine hole, but the mouse cannot climb that high.','Szép lyuk, csak az egér nem ér fel odáig.');
      if(near(p,centre(s.objects.cheese),60,45))return notice(s,'One more hole in the cheese. The mouse is still on the other side.','Eggyel több lyuk a sajtban. Az egér még mindig a túloldalon van.');
      return notice(s,'A round dot on the paper. Or is it a hole?','Egy kerek pötty a papíron. Vagy inkább lyuk?');
    }
    if(l.id==='p22-moon') {
      if(o.id==='moon'&&a.type==='use')return notice(s,'The moon stays up there, as moons do.','A Hold fent marad, ahogy szokott.');
      if(!move(o,a))return undefined;
      if(o.id==='net')return near(centre(o),centre(s.objects.moon),75,100)?notice(s,'The net comes back empty. The moon is farther away than it looks.','A háló üres maradt. A Hold messzebb van, mint hinnéd.'):notice(s,'A good net for butterflies.','Lepkefogásra kiváló.');
      if(final)o.y=GROUND-o.h; // a bucket of water stands on the ground
      if(star(s))return notice(s,'There is a star in the bucket. A small one.','Egy csillag van a vödörben. Egy egészen kicsi.');
      return notice(s,'The water lies still in the bucket.','A víz lassan elsimul a vödörben.');
    }
    if(l.id==='p23-chick') {
      if(o.id==='corner') {
        if(a.type==='use')s.custom.open=true;
        else if(a.type==='fold')s.custom.open=(Number.isFinite(a.dx)&&Number.isFinite(a.dy)?(Math.abs(a.dx)>Math.abs(a.dy)?a.dx:a.dy):a.direction)<0; // the way it was pulled most: up or to the left opens it
        else if(a.type==='nudge')s.custom.open=a.dx<0||a.dy<0;
        else return undefined;
        return s.custom.open?s:notice(s,'The corner lies flat again.','A sarok visszahajlott a helyére.');
      }
      if(a.type==='use'&&o.kind==='ink')return o.id==='hen'?notice(s,'One, two, three… The hen starts again from one.','Egy, kettő, három… A kotlós újrakezdi.'):notice(s,'Cheep! This one was counted already.','Csip! Ezt már megszámoltuk.');
      if(!move(o,a))return undefined;
      const off=(spot)=>!near(centre(o),spot,48,45);
      if(o.id==='bush')return off(SNAIL)?notice(s,'A snail. It says it has not seen anyone.','Egy csiga. Azt mondja, nem látott senkit.'):notice(s,'Something is behind the bush.','Van valami a bokor mögött.');
      if(o.id==='basket')return off(EGG)?notice(s,'An egg. That one will be the fifth.','Egy tojás. Ebből lesz majd az ötödik.'):notice(s,'Something is behind the basket.','Van valami a kosár mögött.');
      return undefined;
    }
    return undefined;
  }
  function bounds(l,s,id) {
    const o=s.objects[id];if(!o)return undefined;
    if(l.id==='p21-mouse'&&id==='mouse'&&holeMade(s)&&!s.held)return {...o,x:508};
    if(l.id==='p23-chick'&&id==='corner'&&s.custom.open)return {...o,x:590,y:240,w:210,h:240,label:pair('The corner is lifted. On the next page stands the fourth chick','A sarok felhajtva. A következő oldalon ott áll a negyedik csibe')};
    return undefined;
  }
  const chickDrawing = '<path d="M20 47 V57 H14 M33 47 V57 H39" fill="none" stroke="#b98340"/><path d="M4 30 Q4 9 25 7 Q49 8 48 30 Q46 50 26 50 Q6 49 4 30 Z" fill="#f0cf6b"/><path d="M12 31 Q19 41 28 33" fill="none"/><path d="M47 19 L58 24 L47 28 Z" fill="#dc9145"/><circle cx="37" cy="20" r="2.6" fill="#2f3a35" stroke="none"/><path d="M22 7 Q22 -1 28 -2" fill="none"/>';
  function drawing(o,s,solved,ui,lang) {
    if(!o.shape.startsWith('d-'))return undefined;
    switch(o.shape.slice(2)) {
      case 'sentence':return `<text class="headline" x="520" y="52" font-size="50" font-family="Georgia,serif" font-weight="700" text-anchor="end" stroke="none" fill="#3d4741">${lang==='hu'?'ITT NINCS ÁTJÁRÓ':'NO WAY THROUGH'}</text>`;
      case 'wall': {
        let rows='';
        for(let i=1;i<9;i++)rows+=`M0 ${i*25.8} H44 `;
        for(let i=0;i<9;i++)rows+=`M${i%2?14:30} ${i*25.8} V${(i+1)*25.8} `;
        return `<rect width="44" height="232" fill="#d3a287"/><path d="${rows}" fill="none" stroke="#a9775d" stroke-width="2"/>`;
      }
      case 'cheese':return '<path d="M0 64 V30 L82 2 Q99 8 100 30 V64 Z" fill="#edc968"/><path d="M0 30 H100" fill="none"/><circle cx="24" cy="48" r="7" fill="#cfa247"/><circle cx="58" cy="44" r="5" fill="#cfa247"/><circle cx="80" cy="53" r="6" fill="#cfa247"/><path d="M55 18 Q63 25 72 17" fill="none"/>';
      case 'mouse':return `<path d="M8 47 Q-22 45 -18 26 Q-14 14 -28 12" fill="none"/><path d="M4 53 Q-1 18 34 14 Q58 10 74 26 L97 41 Q94 53 78 53 Z" fill="#b9bdc5"/><ellipse cx="57" cy="13" rx="13" ry="14" fill="#d9b3b0"/><path d="M44 19 Q40 2 57 -1 Q72 1 70 17" fill="none"/><circle cx="77" cy="33" r="2.8" fill="#2f3a35" stroke="none"/><circle cx="96" cy="41" r="3.5" fill="#c4766e"/><path d="M84 44 L103 50 M84 40 L104 37" fill="none" stroke-width="1.5"/><path d="M20 53 H34 M60 53 H74" fill="none"/>${solved?'<path d="M80 46 Q84 51 90 47" fill="none"/>':''}`;
      case 'ladder':return '<path d="M8 138 L13 0 M38 138 L33 0 M11 20 H35 M10 47 H36 M9 74 H37 M8 101 H38" fill="none" stroke="#a58d67" stroke-width="6"/>';
      case 'stop':return `<circle cx="28" cy="28" r="28" fill="${holeMade(s)?'#38423c':'#3d4741'}" stroke="none"/>`;
      case 'moon':return '<circle cx="45" cy="45" r="41" fill="#fbeeb1"/><circle cx="31" cy="33" r="8" fill="#ecdb93" stroke="none"/><circle cx="57" cy="57" r="11" fill="#ecdb93" stroke="none"/><circle cx="60" cy="27" r="5" fill="#ecdb93" stroke="none"/>';
      case 'bear': {
        const up=solved?'<path d="M22 88 Q2 74 0 50 M98 88 Q118 74 120 50" fill="none" stroke="#b98f69" stroke-width="13"/>':'<path d="M24 92 Q8 106 14 124 M96 92 Q112 106 106 124" fill="none" stroke="#b98f69" stroke-width="13"/>';
        return `${up}<path d="M28 72 Q12 146 34 146 H86 Q108 146 92 72 Z" fill="#d3b48f"/><circle cx="28" cy="20" r="15" fill="#c7a27d"/><circle cx="92" cy="20" r="15" fill="#c7a27d"/><ellipse cx="60" cy="44" rx="44" ry="37" fill="#d3b48f"/><ellipse cx="66" cy="52" rx="18" ry="13" fill="#ead6b8"/><circle cx="48" cy="33" r="3.5" fill="#2f3a35" stroke="none"/><circle cx="80" cy="33" r="3.5" fill="#2f3a35" stroke="none"/><path d="M61 44 L67 49 L73 44 Z" fill="#6b5a4a"/><path d="M${solved?'57 54 Q67 65 77 54':'61 57 Q67 54 73 57'}" fill="none"/><path d="M40 146 V138 M80 146 V138" fill="none"/>`;
      }
      case 'net':return '<path d="M35 52 L30 132" fill="none" stroke="#a58d67" stroke-width="6"/><path d="M4 24 Q14 84 36 58 Q62 60 66 20" fill="#f1ecdc" fill-opacity=".75"/><path d="M15 32 L30 62 M30 34 L45 58 M46 33 L56 44 M55 31 L38 60 M40 34 L22 58 M25 33 L13 45" fill="none" stroke="#a8a592" stroke-width="1.3"/><ellipse cx="35" cy="22" rx="32" ry="12" fill="none" stroke-width="4"/>';
      case 'bucket': {
        return `<path d="M7 16 Q55 -44 103 16" fill="none" stroke-width="3"/><path d="M5 18 L20 92 Q55 106 90 92 L105 18 Z" fill="#b7c3c8"/><path d="M13 58 Q55 72 97 58" fill="none" stroke="#8c9ba1"/><ellipse cx="55" cy="18" rx="50" ry="15" fill="#93b9c7"/>${above(s,MOON,45)?'<ellipse cx="55" cy="19" rx="23" ry="9" fill="#fbeeb2" stroke="none"/><path d="M41 17 H49 M58 22 H67" stroke="#ecdb94" stroke-width="3"/>':star(s)?'<ellipse cx="55" cy="19" rx="5" ry="3" fill="#fdf7d3" stroke="none"/>':'<path d="M33 16 H47 M58 22 H74" stroke="#c3dbe2" stroke-width="2"/>'}`;
      }
      case 'hen':return `<path d="M62 122 V148 H52 M88 122 V148 H78" fill="none" stroke="#b98340"/><path d="M22 74 Q0 46 6 22 Q24 26 36 50 Q58 62 84 50 Q88 14 112 12 Q136 14 134 44 Q136 90 112 114 Q78 134 46 118 Q24 104 22 74 Z" fill="#f2e3c9"/><path d="M98 13 Q96 -4 106 2 Q112 -10 119 1 Q131 -4 128 15" fill="#c8685a"/><path d="M133 34 L149 41 L134 48 Z" fill="#dc9145"/><path d="M131 49 Q140 62 130 66 Q122 62 126 50 Z" fill="#c8685a"/><circle cx="121" cy="33" r="3.2" fill="#2f3a35" stroke="none"/><path d="M46 78 Q70 104 96 78 Q78 72 46 78 Z" fill="#dfc7a0"/>${solved?'<path d="M140 26 L148 18 M144 32 L154 29" fill="none"/>':''}`;
      case 'chick':return chickDrawing;
      case 'basket':return '<path d="M20 24 Q53 -40 86 24" fill="none" stroke="#a58d67" stroke-width="6"/><path d="M3 24 H103 L90 80 H16 Z" fill="#d9ba87"/><path d="M7 42 H99 M11 60 H95 M30 24 L34 80 M53 24 V80 M76 24 L72 80" fill="none" stroke="#a9885a" stroke-width="2"/><path d="M0 24 H106" fill="none" stroke-width="6" stroke="#a58d67"/>';
      case 'bush':return '<path d="M8 114 Q-10 78 18 66 Q12 28 48 28 Q66 -6 92 24 Q126 24 116 62 Q142 84 121 114 Z" fill="#a6bd8c"/><path d="M38 66 Q46 56 56 64 M74 48 Q84 40 92 50 M72 88 Q82 78 92 88 M28 92 Q36 84 44 92" fill="none"/>';
      case 'corner': {
        if(!s.custom.open)return '<path d="M112 40 L40 112 H112 Z" fill="#fffdf2" stroke="none"/><path d="M112 40 Q74 50 50 50 Q52 78 40 112 Z" fill="#e6d8bd"/><path d="M56 56 Q58 76 50 96" fill="none" stroke="#c9b793" stroke-width="2"/>';
        return `<path d="M210 30 V240 H-30 Z" fill="#fffdf2" stroke="none"/><path d="M40 217 H210" fill="none" stroke="#b7b6a8" stroke-width="2"/><g transform="translate(125 159)">${chickDrawing}</g><path d="M210 30 Q100 6 2 2 Q8 120 -30 240 Z" fill="#e6d8bd"/><path d="M20 20 Q24 110 -4 196" fill="none" stroke="#c9b793" stroke-width="2"/>`;
      }
    }
    return '';
  }
  function background(l,s) {
    if(l.id==='p21-mouse')return `<path d="M40 401 H760" stroke="#b7b6a8" stroke-width="2"/>${holeMade(s)&&!s.held?'<path d="M200 412 H640" fill="none" stroke="#7f9a73" stroke-width="3" stroke-dasharray="3 11" stroke-linecap="round"/>':''}`;
    if(l.id==='p22-moon')return `<rect width="800" height="480" fill="#dbe1ea"/><path d="M0 398 Q200 380 400 392 T800 386 V480 H0 Z" fill="#c0ccac" stroke="#3d4741" stroke-width="2.5"/><g fill="#fdf7d3" stroke="#a7a48c" stroke-width="1.5">${STARS.map(([x,y])=>`<path d="M${x} ${y-10} l3 7 7 3 -7 3 -3 7 -3 -7 -7 -3 7 -3 Z"/>`).join('')}</g>`;
    if(l.id==='p23-chick')return `<path d="M30 366 H690" stroke="#b7b6a8" stroke-width="2"/><g stroke="#3d4741" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M548 364 Q552 352 570 354 L598 354 L603 340 Q609 336 610 346 L610 362 Q590 368 548 364 Z" fill="#c9d59f"/><circle cx="575" cy="343" r="16" fill="#e6b993"/><path d="M577 353 C562 355 561 333 576 334 C587 336 586 348 576 347" fill="none"/><path d="M604 340 L602 331 M608 340 L611 331" fill="none"/><path d="M70 350 Q70 318 88 317 Q106 318 106 350 Q100 366 88 366 Q76 366 70 350 Z" fill="#f4e6cf"/></g>`;
    return '';
  }
  // At night: the hole in the wall, the sky, everything that shines and the eyes. The other colours are turned over like those of the other scenes.
  const night = {'#38423c':'#0b0d0c','#dbe1ea':'#141d2c','#fdf7d3':'#f1e8b4','#a7a48c':'#f1e8b4','#fbeeb1':'#f3e3a0','#ecdb93':'#d9c677','#fbeeb2':'#f3e3a0','#ecdb94':'#d9c677','#93b9c7':'#23475c','#c3dbe2':'#5f8597',
    '#f0cf6b':'#d3ab43','#2f3a35':'#10130f','#edc968':'#b98f35','#cfa247':'#7c5d1d'};
  const cases=[
    {levelId:'p21-mouse',name:'full stop halfway up the wall',actions:[{type:'move',id:'stop',x:414,y:230}],solved:false},
    {levelId:'p21-mouse',name:'full stop on the floor beside the wall',actions:[{type:'move',id:'stop',x:300,y:373}],solved:false},
    {levelId:'p21-mouse',name:'ladder at the wall',actions:[{type:'move',id:'ladder',x:400,y:330}],solved:false},
    {levelId:'p21-mouse',name:'too high, then right',actions:[{type:'move',id:'stop',x:414,y:230},{type:'move',id:'stop',x:430,y:360}],solved:true},
    {levelId:'p21-mouse',name:'the full stop taken away again',actions:[{type:'move',id:'stop',x:414,y:373},{type:'move',id:'stop',x:660,y:100}],solved:false},
    {levelId:'p22-moon',name:'net on the moon',actions:[{type:'move',id:'net',x:610,y:120}],solved:false},
    {levelId:'p22-moon',name:'bucket under the other star',actions:[{type:'move',id:'bucket',x:235,y:354}],solved:false},
    {levelId:'p22-moon',name:'bucket let go in the air comes down',actions:[{type:'move',id:'bucket',x:600,y:110}],solved:true},
    {levelId:'p23-chick',name:'bush and basket moved',actions:[{type:'move',id:'bush',x:400,y:150},{type:'move',id:'basket',x:400,y:150}],solved:false},
    {levelId:'p23-chick',name:'corner folded back',actions:[{type:'use',id:'corner'},{type:'fold',id:'corner',direction:1}],solved:false},
    {levelId:'p23-chick',name:'corner drawn to the left',actions:[{type:'fold',id:'corner',direction:-1}],solved:true}
  ];
  return {levels,apply,success,bounds,drawing,background,night,cases};
});
