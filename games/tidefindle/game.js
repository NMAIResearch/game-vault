(()=>{
"use strict";
const meta={"title":"Tidefindle","zh":"潮滩寻宝","slug":"tidefindle","subtitle":"Hidden objects","subzh":"寻物挑战","credit":"Vlad Gumerov","next":[]};
// Small in-house line icons. Nothing is fetched when a game opens.
const paths={
  send:'M8 12V6h-4v15h16v-9M12 15V2m-4 4 4-4 4 4',
  arcade:'M3 3h7v7H3zM14 3h7v7h-7zM14 14h7v7h-7zM3 14h7v7H3z',
  heart:'M12 21 3 12C-3 4 7 0 12 6 17 0 27 4 21 12Z',
  play:'M6 4l14 8-14 8Z',
  pause:'M7 4v16M17 4v16',
  close:'M5 5l14 14M19 5 5 19',
  help:'M9 9a3 3 0 1 1 5 2.2c-1.2.9-2 1-2 3m0 3h.01M22 12a10 10 0 1 1-20 0 10 10 0 1 1 20 0Z',
  off:'M11 4v16l-6-5H2V9h3Zm5 5 6 6m0-6-6 6',
  on:'M11 4v16l-6-5H2V9h3Zm4 4q4 4 0 8m3-11q7 7 0 14',
  arrow:'M5 12h14m-6-6 6 6-6 6',
  external:'M6 18 18 6M7 6h11v11',
  undo:'M9 5 3 10l6 5m-5-5h10c8 0 8 10-.5 10',
  new:'M20 3v6h-6m6 0a8.6 8.6 0 1 0 .25 6',
  trophy:'M7 4h10v6a5 5 0 0 1-10 0Zm0 2H2q0 7 6 7m9-7h5q0 7-6 7m-4 2v5m-5 1h10',
  target:'M20 10a8.5 8.5 0 1 1-6-6m2 7a4 4 0 1 1-3-3m-1 4 8-9m-3 4 4 .2 2-3h-3V1l-3 2Z',
  tiles:'M2 4h8v8H2Zm12 0h8v8h-8ZM8 15h8v7H8Z',
  flag:'M5 22V3m0 1q4-2 8 0t7-1v10q-4 2-7 0t-8 1',
  clock:'M22 12a10 10 0 1 1-20 0 10 10 0 0 1 20 0ZM12 6v6l4 2',
  pick:'M12 20a8 8 0 1 0 0-16 8 8 0 1 0 0 16Zm0-18v5m0 10v5M2 12h5m10 0h5',
  waves:'M5 19a10 10 0 1 1 14 0M8 16a6 6 0 1 1 8 0M12 12v9m-2 0h4m-3-9a1 1 0 1 1 2 0 1 1 0 1 1-2 0',
  mine:'M19 12a7 7 0 1 1-14 0 7 7 0 0 1 14 0ZM12 2v3m0 14v3M2 12h3m14 0h3M5 5l2 2m10 10 2 2M5 19l2-2M17 7l2-2M9 10l1-1',
  pen:'M3 21l4.5-1L21 6.5 17.5 3 4 16.5Zm11-14 3 3M4 16l4 4',
  erase:'M13 20H8l-6-6L14 2l8 8-10 10m-5-11 8 8m-4 3h11',
  hint:'M9 17c0-3-4-4-4-9a7 7 0 0 1 14 0c0 5-4 6-4 9Zm1 4h4',
  grid:'M3 3h18v18H3ZM3 9h18M3 15h18M9 3v18m6-18v18',
  star:'M12 2l3 6 7 1-5 5 1.2 7L12 18l-6.2 3L7 14 2 9l7-1Z',
  moves:'M2 8h17m-5-5 5 5-5 5M22 17H5m5-5-5 5 5 5',
  stone:'M16 9a7 7 0 1 0-14 0 7 7 0 1 0 14 0Zm5-3a8 8 0 0 1-12 15M6 8q1-2 3-2',
  eye:'M1.5 12Q12-3 22.5 12q-10.5 15-21 0Zm14 0a3.5 3.5 0 1 1-7 0 3.5 3.5 0 0 1 7 0Z',
  fruit:'M20 14a8 8 0 1 1-16 0 8 8 0 0 1 16 0ZM12 6q0-5 7-5-1 5-7 5Zm0 0L9 2m-1 9 1-1',
  bolt:'M13 2 4 14h7l-1 8 10-13h-8Z',
  check:'M3 12l6 6L21 5',
  calendar:'M3 5h18v16H3ZM3 10h18M8 3v4m8-4v4m-8 8 2 2 5-4',
  compass:'M21.5 12a9.5 9.5 0 1 1-19 0 9.5 9.5 0 1 1 19 0ZM8 16l2-6 6-2-2 6Z',
  list:'M4 6h2m4 0h10M4 12h2m4 0h10M4 18h2m4 0h10'
};
function icon(kind,css=''){
  return `<svg class="ico ${css}" viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="${paths[kind]}"/></svg>`;
}

const platform={
  mini:false,available:true,
  load:key=>localStorage.getItem(key),save:(key,data)=>localStorage.setItem(key,data),
  cardFoot:()=>title()+'  ·  NerionX',
  footer(){
    const footer=document.querySelector('footer');
    $('credits').textContent=tr('Credits','开源声明');
    $('share')?.remove();
    footer.insertBefore(button(footer,'share','send',tr('Share','分享'),shareCard),$('credits'));
  },
  result(){},
  share(info,canvas,add,note){
    const line=info.text;
    if(canvas)add('download',tr('Save PNG','保存图片'),()=>{
      try{
        const a=document.createElement('a');a.href=canvas.toDataURL('image/png');
        a.download=meta.slug+'-'+info.date+'.png';document.body.append(a);a.click();a.remove();
      }catch{note.textContent=tr('Hold the image to save.','请长按图片保存。')}
    },true);
    const manual=()=>{const text=document.createElement('textarea');text.readOnly=true;text.value=line;
      note.replaceChildren(text);text.focus();text.select()};
    add('copy-score',tr('Copy score','复制成绩'),async()=>{
      try{await navigator.clipboard.writeText(line);note.textContent=tr('Score copied.','已复制成绩。')}catch{manual()}
    });
    if(typeof navigator.share==='function')add('native-share',tr('Share…','分享…'),async()=>{
      try{await navigator.share({title:title(),text:info.text})}catch(e){if(e.name!=='AbortError')manual()}
    });
    note.textContent=tr('Saved progress stays in this browser.','进度仅保存在本浏览器。');
  }
};
const $=id=>document.getElementById(id);
const board=$('board'), sheet=$('sheet'), bar=$('bar'), advice=$('advice');
const key='nerionx.arcade.v1.'+meta.slug;
const load=()=>{try{return JSON.parse(platform.load(key))}catch{return null}};
let prefs=load(), available=platform.available, noticeTimer, audio, mode, state, game;
if(!prefs || typeof prefs.slots!=='object' || !prefs.slots || !prefs.records)
  prefs={zh:platform.mini,sound:true,mode:0,slots:{},records:{}};
const tr=(en,zh)=>prefs.zh?zh:en;
const title=()=>tr(meta.title,meta.zh);
const record=()=>prefs.records[prefs.mode]??(prefs.records[prefs.mode]={best:0,wins:0});
const best=n=>{record().best=Math.max(n,record().best||0)};
const timeText=seconds=>{
  seconds=Math.floor(seconds||0);
  return String(Math.floor(seconds/60)).padStart(2,'0')+':'+String(seconds%60).padStart(2,'0');
};
function save(){
  if(state){
    if(isDaily){state.stamp=roundStamp;record().today=Math.max(record().today||0,Math.floor(Number(game.score?.())||0))}
    prefs.slots[prefs.mode]=state;
  }
  try{platform.save(key,JSON.stringify(prefs))}
  catch{if(available){available=false;toast(tr('Saving unavailable in this browser','浏览器暂不支持保存'),3500)}}
}
function sound(type){
  if(!prefs.sound)return;
  try{
    audio??=new(window.AudioContext||window.webkitAudioContext)();
    if(audio.state==='suspended')audio.resume().catch(()=>{});
    // Short non-musical contact sounds, generated only following a player input.
    const a=audio.currentTime,o=audio.createOscillator(),g=audio.createGain();
    const [start,end,len]=({stone:[650,170,.082],tap:[445,195,.045],fold:[360,770,.095],burst:[290,920,.14],error:[180,65,.15],bite:[630,1180,.07]})[type]||[430,265,.04];
    o.type=type==='error'?'triangle':'sine';o.frequency.setValueAtTime(start,a);
    o.frequency.exponentialRampToValueAtTime(end,a+len);
    g.gain.setValueAtTime(.0001,a);g.gain.exponentialRampToValueAtTime(.075,a+.005);
    g.gain.exponentialRampToValueAtTime(.0001,a+len);o.connect(g);g.connect(audio.destination);
    o.start(a);o.stop(a+len+.005);
  }catch{/* The game is also fully playable on muted devices. */}
}
function toast(message,duration=1350){
  clearTimeout(noticeTimer);$('notice').textContent=message;
  $('notice').classList.toggle('show',!!message);
  if(message)noticeTimer=setTimeout(()=>{$('notice').classList.remove('show')},duration);
}
function button(host,id,symbol,label,run,css='',description=label){
  const b=document.createElement('button');b.type='button';b.id=id;b.className=css;
  if(symbol)b.innerHTML=icon(symbol);
  if(label){const span=document.createElement('span');span.textContent=label;b.append(span)}
  b.title=description;b.setAttribute('aria-label',description);
  b.addEventListener('click',()=>{if(!b.disabled){run();if(useFocus && b.matches(':focus:not(:focus-visible)'))b.blur()}});
  host.append(b);return b;
}
function control(id,symbol,label,run,css='',host=bar){
  return button(host,id,symbol,label,run,'control '+css);
}
function toggle(id,value){
  $(id).classList.toggle('chosen',value);
  $(id).setAttribute('aria-pressed',String(value));
}
function directions(onMove){
  const host=document.createElement('div');host.className='directions';
  bar.append(host);
  const names=tr(['Up','Right','Down','Left'],['上','右','下','左']);
  for(const i of [3,0,2,1])button(host,'dir-'+i,'arrow','',()=>onMove(i),'direction d'+i,names[i]);
}
function stats(items){
  if($('stats').children.length!==items.length)$('stats').innerHTML=items.map((_,i)=>`<div class="stat"><label id="name-${i}"></label><b id="value-${i}"></b></div>`).join('');
  items.forEach(([kind,label,v],i)=>{
    const l=$('name-'+i);
    if(l.dataset.text!==label){l.innerHTML=icon(kind);l.append(document.createTextNode(label));l.dataset.text=label}
    stat(i,v);
  });
}
function stat(i,v){
  const b=$('value-'+i);if(b&&b.textContent!==String(v)){b.textContent=v;b.classList.toggle('long',String(v).length>5)}
}
function status(symbol,label){
  const box=$('status');
  if(box.dataset.label!==symbol+label){box.dataset.label=symbol+label;box.innerHTML=icon(symbol);box.append(document.createTextNode(label))}
}
function focusGame(){board.focus({preventScroll:true})}
function closeSheet(){if(sheet.open)sheet.close();focusGame()}
function modal(head,html,choices=[]){
  game.onSheet?.();
  $('caption').textContent=head;$('details').innerHTML=html;
  $('choices').replaceChildren();
  for(let i=0;i<choices.length;i++){
    const [label,go,primary]=choices[i];
    button($('choices'),'choice-'+i,'',label,()=>{closeSheet();go?.()},'choice '+(primary?'main':''));
  }
  if(!sheet.open)sheet.showModal();
  sheet.scrollTop=0;
}
function finish(head,html,choices=[]){
  modal(head,html,choices);
  const more=document.createElement('div');more.className='result-actions';$('details').append(more);
  button(more,'result-share','send',tr('Score card','成绩卡'),shareCard);
  if(!isDaily)button(more,'result-daily','calendar',tr('Daily challenge','每日挑战'),()=>{closeSheet();game.beforeLeave?.();save();activate(dailyIndex())});
  platform.result(more);
}
function help(){
  modal(tr('How to play','玩法说明'),game.help()+dailyExplain(),[[tr('Got it','知道了'),null,true]]);
}
function credits(){
  modal(tr('Credits','关于与授权'),`<p><strong>${title()}</strong> · NerionX</p>
    <p>${tr('Adapted from MIT-licensed game code by ','改编自以下作者以 MIT 许可证发布的游戏代码：')}${meta.credit}.</p>
    <p>${tr('Fraunces and DM Sans are licensed under the SIL Open Font License.','Fraunces 与 DM Sans 字体采用 SIL 开放字体许可证。')}</p>
    <p>${tr('Generative AI assisted with code, writing, illustrations and sound effects.','生成式 AI 参与了编程、文案、插画与音效制作。')}</p>
    <p>${available?tr('Progress stays on this device. Clearing local data removes saved games.','进度保存在本机，清理缓存会删除存档。'):tr('Local saving is unavailable in this browser.','当前浏览器无法保存进度。')}</p>
    <details><summary>${tr('Open-source licenses','查看开源许可原文')}</summary><pre></pre></details>`);
  $('details').querySelector('pre').textContent=$('copyright').content.textContent;
}
function newGame(){
  const go=()=>{game.beforeLeave?.();delete prefs.slots[prefs.mode];activate(prefs.mode)};
  if(!game.dirty()||game.done()){go();return}
  modal(tr('Start over?','重新开始？'),'<p>'+tr('This will replace your current game in this mode. Your records will stay.','此模式的当前进度将被替换，已有纪录会保留。')+'</p>',
    [[tr('Keep playing','继续游戏')],[tr('New game','新游戏'),go,true]]);
}
function newButton(host,css='main'){return control('new','new',tr('New game','新游戏'),newGame,css,host)}
function modeButtons(labels){
  const host=$('modes');host.replaceChildren();
  labels.forEach((label,i)=>{
    const el=button(host,'mode-'+i,'',label,()=>{
      if(prefs.mode===i&&(!isDaily||roundStamp===todayCode()))return;
      sound('tap'); game.beforeLeave?.();save();activate(i);
    });
    el.setAttribute('aria-pressed',String(prefs.mode===i));
  });
}
function updateCommon(){
  document.documentElement.lang=tr('en','zh-Hans');
  document.title=title()+' · NerionX';
  document.querySelector('h1').textContent=title();$('subtitle').textContent=tr(meta.subtitle,meta.subzh);
  $('lang').textContent=tr('中文','EN');$('lang').lang=tr('zh-Hans','en');
  $('lang').title=tr('切换到中文','Switch to English');
  for(const [id,symbol,text] of [
    ['help','help',tr('How to play','玩法说明')],
    ['sound',prefs.sound?'on':'off',prefs.sound?tr('Mute sounds','静音'):tr('Enable sounds','开启音效')],
    ['close','close',tr('Close','关闭')]]){
    const b=$(id);b.innerHTML=icon(symbol);b.setAttribute('aria-label',text);b.title=text;
  }
  $('sound').setAttribute('aria-pressed',String(!!prefs.sound));
  platform.footer();
  board.setAttribute('aria-label',title());
  modeButtons(modeLabels());
  bar.replaceChildren();advice.replaceChildren();
  game.controls();game.render();updateDaily();
}
function activate(index){
  prefs.mode=index;
  isDaily=index===dailyIndex();roundStamp=isDaily?todayCode():0;
  mode=isDaily?game.dailyMode:index;
  if(isDaily&&record().day!==roundStamp){record().day=roundStamp;record().today=0}
  toast('');board.replaceChildren();
  let saved=prefs.slots[index];
  if(isDaily&&saved&&(saved.stamp||saved.day)!==roundStamp)saved=null;
  try{
    state=saved||game.fresh();game.mount();
  }catch(err){
    if(!saved)throw err;
    state=game.fresh();board.replaceChildren();game.mount();
  }
  updateCommon();save();
}
function boot(definition){
  game=definition;
  $('lang').addEventListener('click',()=>{prefs.zh=!prefs.zh;toast('');updateCommon();save()});
  $('sound').addEventListener('click',()=>{
    prefs.sound=!prefs.sound;
    const b=$('sound');b.innerHTML=icon(prefs.sound?'on':'off');
    b.title=prefs.sound?tr('Mute sounds','静音'):tr('Enable sounds','开启音效');
    b.setAttribute('aria-label',b.title);b.setAttribute('aria-pressed',String(prefs.sound));save();sound('tap');
  });
  $('close').addEventListener('click',closeSheet);$('help').addEventListener('click',help);$('credits').addEventListener('click',credits);
  sheet.addEventListener('click',e=>{
    if(e.target!==sheet)return;const r=sheet.getBoundingClientRect();
    if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)closeSheet();
  });
  activate(Number.isInteger(prefs.mode)&&prefs.mode>=0&&prefs.mode<modeLabels().length?prefs.mode:0);
  document.body.classList.add('ready');
  platform.onBoot?.();
  document.addEventListener('keydown',e=>{
    if(sheet.open||e.ctrlKey||e.metaKey||e.altKey)return;
    const k=e.key.toLowerCase();
    if(e.target.closest('button,a')&&(!useFocus||e.target.matches(':focus-visible'))&&['enter',' '].includes(k))return;
    if(k==='?'||k==='h'&&!game.usesH){e.preventDefault();help();return}
    if(k==='r'&&!e.repeat){e.preventDefault();newGame();return}
    const d=['arrowup','arrowright','arrowdown','arrowleft'].indexOf(k);
    const dir=d<0?['w','d','s','a'].indexOf(k):d;
    if(game.key(k,dir,e)!==false)e.preventDefault();
  });
  document.addEventListener('visibilitychange',()=>{if(document.hidden){game.hidden?.();save()}});
  window.addEventListener('pagehide',()=>{game.hidden?.();save()});
  window.addEventListener('blur',()=>{game.blur?.()});
  // Focus the game within its own document without scrolling the surrounding store page.
  if(window===window.top)focusGame();
}
function swipe(onMove,onTap){
  let start=null;
  board.addEventListener('pointerdown',e=>{
    if(e.button!==0||!e.isPrimary)return;start={x:e.clientX,y:e.clientY,id:e.pointerId};board.setPointerCapture(e.pointerId);
  });
  board.addEventListener('pointercancel',()=>start=null);
  board.addEventListener('pointerup',e=>{
    if(!start||e.pointerId!==start.id)return;
    const dx=e.clientX-start.x,dy=e.clientY-start.y;
    start=null;
    if(Math.max(Math.abs(dx),Math.abs(dy))<13){onTap?.(e);return}
    onMove(Math.abs(dx)>Math.abs(dy)?(dx<0?3:1):(dy<0?0:2));
  });
}
function stepIndex(i,d,n){
  const row=Math.floor(i/n),col=i%n;
  if((d===3&&!col)||(d===1&&col===n-1)||(d===0&&!row)||(d===2&&row===n-1))return i;
  return i+[-n,1,n,-1][d];
}
function clockTick(statNo){
  // Accumulate active time only. Do not charge players for closing a tab.
  let then=performance.now(),last=0;
  setInterval(()=>{
    let t=performance.now(),delta=Math.min(1200,t-then);then=t;
    if(document.hidden||sheet.open||!game.timing())return;
    state.ms+=delta;
    if(Math.floor(state.ms/1000)!==last){
      last=Math.floor(state.ms/1000);stat(statNo,timeText(last));save();
    }
  },200);
}
function seedRandom(seed){
  return ()=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296};
}

// Display slot and ruleset are separate. Pre-update saves keep their original numeric keys.
let isDaily=false,roundStamp=0;
const useFocus=!!(window.CSS&&CSS.supports&&CSS.supports('selector(:focus-visible)'));
const todayCode=()=>{const d=new Date();return d.getFullYear()*10000+(d.getMonth()+1)*100+d.getDate()};
const isoDate=n=>String(n).replace(/^(\d{4})(\d\d)(\d\d)$/,'$1-$2-$3');
const dailyIndex=()=>game.dailyAt??game.modes().length;
function modeLabels(){
  const modes=game.modes();
  if(game.dailyAt==null)modes.push(tr('Daily','每日'));
  return modes;
}
function objective(){
  if(game.mission)return game.mission();
  const daily={
    'cranefold-bay':tr('64 slides. Everyone gets the same tile sequence.','限定 64 步。每天的方块序列对所有人相同。'),
    'puffin-sweep':tr('Clear 22 mines. The center is open and your first move starts the clock.','排查 22 枚水雷。中央已展开，第一步开始计时。'),
    'plumline-sudoku':tr('Solve today’s grid. Each hint costs 100 points.','解开今天的题目。每次使用提示扣 100 分。'),
    'foxridge-five':tr('Take Black from a four-stone opening. Beat the fox in as few moves as possible.','从四子开局接手黑棋，尽量少用几步击败山狐。'),
    'zestcoil':tr('A new fruit route. Plan your harvest in 80 single steps.','每天一条新路线。每次走一格，80 步内收集橘子。')
  };
  return daily[meta.slug]||'';
}
function dailyExplain(){
  return '<p><strong>'+tr('Daily challenge','每日挑战')+'</strong> · '+objective()+' '+tr('Resets by local date. Replays keep the same setup.','按本地日期更新，当天可反复挑战相同开局。')+'</p>';
}
function updateDaily(){
  const b=$('mode-'+dailyIndex());
  b.title=tr('Daily challenge','每日挑战')+' · '+objective();
  document.body.classList.toggle('daily',isDaily);
  if(!isDaily)return;
  if(!advice.classList.contains('required')){
    advice.textContent='';
    let strong=document.createElement('strong');
    strong.textContent=isoDate(roundStamp)+' · '+tr('Daily','每日')+' ';
    advice.append(strong,document.createTextNode(objective()));
  }
}
function cardInfo(){
  const score=Math.max(0,Math.floor(Number(game.score())||0));
  const name=modeLabels()[prefs.mode];
  const date=isoDate(roundStamp||todayCode());
  const detail=game.summary?game.summary():Array.from($('stats').children).slice(0,3).map(s=>s.querySelector('label').textContent+' '+s.querySelector('b').textContent).join('   ·   ');
  const value=score+' '+tr('pts','分');
  const line=(isDaily?tr('Daily challenge','每日挑战'):name)+'  /  '+date;
  const label=game.done()?tr('Round complete','本局结束'):tr('In progress','挑战中');
  return {name,score,date,detail,value,line,label,text:[title()+' · '+line,label+' · '+value,detail].join('\n')};
}
// Only this game's bundled scene and real score data are drawn; no offsite image request.
function drawCard(info){
  const c=document.createElement('canvas');c.width=960;c.height=1080;
  const g=c.getContext('2d');if(!g)return null;
  const prop=k=>document.body.style.getPropertyValue('--'+k).trim();
  const paper=prop('paper'),ink=prop('ink'),spot=prop('accent'),sky=prop('sky');
  g.fillStyle=paper;g.fillRect(0,0,960,1080);
  const image=document.querySelector('.scene');
  g.fillStyle=sky;g.fillRect(0,0,960,440);
  if(image.complete&&image.naturalWidth)g.drawImage(image,0,image.naturalHeight*.315,image.naturalWidth,image.naturalHeight*.575,0,0,960,440);
  function print(str,y,size,color,weight=750,face='Body',max=842){
    g.fillStyle=color;g.textAlign='center';g.font=weight+' '+size+'px '+face+', "PingFang SC", "Microsoft YaHei", sans-serif';g.fillText(str,480,y,max);
  }
  print(info.line,509,32,spot);print(title(),611,76,ink,800,'Display');
  print(info.label,686,28,ink);
  print(info.value,807,122,spot,860);
  print(info.detail,890,34,ink,635);
  g.fillStyle=spot;g.fillRect(64,947,832,3);
  print(platform.cardFoot(),1023,32,ink,720);
  return c;
}
function shareCard(){
  game.onSheet?.();
  const info=cardInfo();
  modal(tr('Score card','成绩卡'),'<div class="card-preview"></div><div class="card-actions"></div><p class="share-note" role="status"></p>');
  const out=$('details').querySelector('.card-preview'),buttons=$('details').querySelector('.card-actions');
  const note=$('details').querySelector('.share-note');
  const add=(id,label,fn,primary=false)=>button(buttons,id,'',label,fn,'choice '+(primary?'main':''));
  let canvas;
  try{canvas=drawCard(info)}catch{}
  if(canvas){canvas.setAttribute('aria-label',info.text);canvas.setAttribute('role','img');out.append(canvas)}
  else out.textContent=info.text;
  platform.share(info,canvas,add,note);
}

// Helpers exclusive to the studio games. Small deterministic simulations in logical pixels.
document.body.classList.add('studio');
Object.assign(paths,{
  shine:'M11 2l2.7 7.3L21 12l-7.3 2.7L11 22l-2.7-7.3L1 12l7.3-2.7ZM20 2v4m-2-2h4',
  tint:'M12 2C8 8 5 10 5 14a7 7 0 0 0 14 0c0-4-3-6-7-12ZM9 14q0 3 3 3',
  rotate:'M4 9a8 8 0 1 1 0 6M4 3v6h6',
  lens:'M17 17l5 5M19 10.5a8.5 8.5 0 1 1-17 0a8.5 8.5 0 1 1 17 0Zm-13 0h9m-4.5-4.5v9',
  cloth:'M5 2h14v4h3v12h-3v4H5v-4H2V6h3ZM7 12h10m-5-5v10',
  next:'M4 5l8 7-8 7m9-14 8 7-8 7',
  lamp:'M9 17C8 13 5 13 5 9a7 7 0 0 1 14 0c0 4-3 4-4 8ZM10 21h4M12 9v8',
  track:'M8 4h8M8 20h8M4 8v8m16-8v8M2 2h4v4H2zM18 2h4v4h-4zM2 18h4v4H2zM18 18h4v4h-4z',
  furnish:'M4 11V7q0-3 3-3h10q3 0 3 3v4M2 13c0-3 4-3 4 0v1h12v-1c0-3 4-3 4 0v6H2zM5 19v2m14-2v2',
  modes:'M3 7h6m4 0h8M3 17h11m4 0h3M13 7a2 2 0 1 1-4 0 2 2 0 1 1 4 0M18 17a2 2 0 1 1-4 0 2 2 0 1 1 4 0'
});
const bound=(a,lo,hi)=>Math.max(lo,Math.min(hi,a));
const clone=s=>JSON.parse(JSON.stringify(s));
const noMotion=()=>matchMedia('(prefers-reduced-motion: reduce)').matches;
function roundSeed(salt=1){
  return isDaily?Math.imul(roundStamp^salt,0x9e3779b1)>>>0:Math.floor(Math.random()*4294967296);
}
function shuffled(a,rng){
  a=a.slice();
  for(let i=a.length-1;i>0;i--){let j=Math.floor(rng()*(i+1));[a[i],a[j]]=[a[j],a[i]]}
  return a;
}
const TAU=Math.PI*2;
function workSurface(size=600,scale=2,opaque=false){
  const canvas=document.createElement('canvas');canvas.width=canvas.height=size*scale;
  canvas.setAttribute('aria-hidden','true');board.append(canvas);
  const g=canvas.getContext('2d',{alpha:!opaque});g.setTransform(scale,0,0,scale,0,0);
  return {canvas,g};
}
function localPoint(e,el=board,size=600){
  const r=el.getBoundingClientRect();
  return {x:(e.clientX-r.left)*size/r.width,y:(e.clientY-r.top)*size/r.height};
}
function motion(el,frames,duration=210){
  if(el?.animate&&!noMotion())el.animate(frames,{duration,easing:'cubic-bezier(.2,.66,.2,1)'});
}
function stepPrize(n){best(n);record().wins=(record().wins||0)+1;save();sound('burst')}
function resultSoon(show,delay=380){
  const before=state;
  setTimeout(()=>{if(before===state&&!sheet.open&&game.done())show()},delay)
}
function showBrief(head,text){modal(head,text,[[tr('Back to game','返回游戏'),null,true]])}
function drawTools(g){
  const fill=(color,stroke,width=1.4)=>{if(color){g.fillStyle=color;g.fill()}if(stroke){g.strokeStyle=stroke;g.lineWidth=width;g.stroke()}};
  const path=(points,color,stroke,width,closed=true)=>{
    g.beginPath();
    points.forEach(([x,y],i)=>i?g.lineTo(x,y):g.moveTo(x,y));
    if(closed)g.closePath();fill(color,stroke,width);
  };
  const line=(points,color,width=2)=>path(points,null,color,width,false);
  function oval(x,y,rx,ry,color,stroke,width=1.5,angle=0){
    g.beginPath();g.ellipse(x,y,Math.max(0,rx),Math.max(0,ry),angle,0,TAU);fill(color,stroke,width);
  }
  function dot(x,y,r,color,stroke,width){oval(x,y,r,r,color,stroke,width)}
  function box(x,y,w,h,r,color,stroke,width){
    g.beginPath();
    r=Math.min(r,w/2,h/2);
    if(g.roundRect)g.roundRect(x,y,w,h,r);
    else{g.moveTo(x+r,y);g.arcTo(x+w,y,x+w,y+h,r);g.arcTo(x+w,y+h,x,y+h,r);g.arcTo(x,y+h,x,y,r);g.arcTo(x,y,x+w,y,r);g.closePath()}
    fill(color,stroke,width);
  }
  function type(str,x,y,size,weight,color,align='center',max=538){
    g.fillStyle=color;g.textAlign=align;g.textBaseline='middle';g.font=weight+' '+size+'px Body,"PingFang SC","Microsoft YaHei",sans-serif';g.fillText(str,x,y,max);
  }
  function gradient(x,y,a,b,stops){
    let m=g.createLinearGradient(x,y,a,b);stops.forEach((color,i)=>m.addColorStop(i/(stops.length-1),color));return m;
  }
  function shape(d,color,stroke,width=1.5){
    if(typeof Path2D==='undefined')return;
    let p=new Path2D(d);if(color){g.fillStyle=color;g.fill(p)}if(stroke){g.lineWidth=width;g.strokeStyle=stroke;g.stroke(p)}
  }
  function spark(x,y,r,col,points=4,inner=.32,stroke,w){
    const pts=[];
    for(let i=0;i<points*2;i++){let a=TAU*i/(points*2),m=i%2?inner:1;pts.push([x+Math.sin(a)*m*r,y-Math.cos(a)*m*r])}
    path(pts,col,stroke,w);
  }
  return {fill,path,line,oval,dot,box,type,gradient,shape,spark};
}
// Non-musical, brief synthesized Foley. Limit overlapping tails during drags.
let noiseBuffer,oldFoley=0;
function friction(cutoff=1900,len=.078,volume=.08,q=1){
  if(!prefs.sound||performance.now()-oldFoley<24)return;
  oldFoley=performance.now();
  try{
    audio??=new(window.AudioContext||window.webkitAudioContext)();
    if(audio.state==='suspended')audio.resume().catch(()=>{});
    if(!noiseBuffer){
      noiseBuffer=audio.createBuffer(1,Math.floor(audio.sampleRate*.48),audio.sampleRate);
      const data=noiseBuffer.getChannelData(0);
      for(let i=0;i<data.length;i++)data[i]=Math.random()*2-1;
    }
    const src=audio.createBufferSource(),filter=audio.createBiquadFilter(),env=audio.createGain(),t=audio.currentTime;
    src.buffer=noiseBuffer;filter.type='bandpass';filter.frequency.setValueAtTime(cutoff,t);filter.frequency.exponentialRampToValueAtTime(cutoff*.42,t+len);
    filter.Q.value=q;env.gain.setValueAtTime(.0001,t);env.gain.exponentialRampToValueAtTime(volume,t+.003);env.gain.exponentialRampToValueAtTime(.0001,t+len);
    src.connect(filter);filter.connect(env);env.connect(audio.destination);src.start(t,Math.random()*.08);src.stop(t+len+.012);
  }catch{}
}

// Tidefindle — our hand-shaped drawings are rendered first, then placed and rotated by ItemPicture.
const done=()=>state.found.length===5;
const stuff=()=>tr(['scallop','starfish','spiral','crab','pearl','glass','bottle','key','fish','stamp','float','boat','coral','puffer','whelk','anchor'],
 ['扇贝','海星','螺壳','螃蟹','珍珠','玻璃','信瓶','钥匙','小鱼','邮票','泳圈','帆船','珊瑚','河豚','尖螺','船锚']);
const tints=()=>tr(['Red','Blue','Gold','Plum'],['朱红','海蓝','金色','紫色']);
const describe=k=>tints()[k%4]+tr(' ','')+stuff()[Math.floor(k/4)];
const colors=[
 ['#ffd2a5','#f7714e','#c82e29','#8e2e24'],
 ['#b4eeff','#529ee4','#365eac','#233a74'],
 ['#fff1a1','#fbc043','#db801b','#884323'],
 ['#ffdaea','#ce88ce','#924b9a','#602d67']
];
const night='#243951',cream='#fff6d9',cocoa='#895134';
let canvas,g,d,lay,ctx,inventory,arts,pieces,byIndex,deck,baseLayer;
let keyAt,focusKeys,lens,aim,drag,flashes=[],raf,nearNote=-1,hinted=-1,litUntil=0,zoomAt;
function fresh(){
 const seed=roundSeed(0x912da),rng=seedRandom(seed),size=[6,8,10][mode];
 const ids=shuffled(Array.from({length:16},(_,i)=>i),rng);
 const targets=ids.slice(0,5).map(i=>4*i+Math.floor(rng()*4));
 const slots=Core.scatter(size,rng);
 const other=shuffled(Array.from({length:64},(_,i)=>i).filter(i=>!targets.includes(i)),rng);
 let decoys=[];
 for(let j=0;j<=mode;j++){
   for(const k of targets)decoys.push(k-k%4+(k%4+j+1)%4);
 }
 const options=other.filter(i=>!decoys.includes(i));
 const keys=[...targets,...decoys,...options];while(keys.length<slots.length)keys.push(...shuffled(other,rng));
 const objects=slots.map((m,i)=>({...m,x:m.x,y:m.y*.844-5,size:m.size*.946,k:keys[i]}));
 return {seed,size,objects,targets,found:[],miss:0,hints:0};
}
const points=()=>Math.max(0,state.found.length*(100+mode*35)+(done()?180:0)-state.miss*18-state.hints*65);
function drawObject(k){
 if(arts.has(k))return arts.get(k);
 const c=document.createElement('canvas');c.width=c.height=240;
 const a=c.getContext('2d');a.setTransform(2.4,0,0,2.4,120,120);a.lineCap=a.lineJoin='round';
 const {oval,box,line,dot,path,gradient,shape,spark}=drawTools(a);
 const id=Math.floor(k/4),[hi,mid,lo,outline]=colors[k%4];
 const glow=gradient(-25,-35,26,32,[hi,mid,lo]),b=gradient(-12,-24,18,26,['#fffde7','#fae1af','#df9058']);
 const swish=(p,s=outline,w=3)=>shape(p,null,s,w);
 const eye=(x,y,r=4)=>{dot(x,y,r,night);dot(x-r*.26,y-r*.35,r*.28,'#fff')};
 switch(id){
  case 0:{
   for(let s of [-1,1]){
     a.save();a.scale(s,1);path([[0,6],[26,23],[21,36],[0,30]],mid,outline,3);a.restore()
   }
   for(let i=-3;i<=3;i++){
     a.save();a.translate(0,29);a.rotate(i*.299);
     let len=67-Math.abs(i)*5;
     shape('M0 3 L-11 -'+(len-10)+' Q-12 -'+(len+5)+' 1 -'+(len+4)+' Q13 -'+(len+3)+' 11 -'+(len-8)+'Z',i%2?b:glow,outline,2.5);
     line([[1,-7],[0,8-len]],i%2?hi:cream,2);a.restore()
   }
   oval(1,28,8,5,lo,outline,2);
   break;
  }
  case 1:{
   spark(0,2,44,glow,5,.47,outline,3.3);
   for(let i=0;i<5;i++){
    a.save();a.rotate(i*TAU/5);
    line([[0,-3],[0,-34]],lo,2);
    for(let j=9;j<=32;j+=8)dot(2,-j,2.9,cream,lo,1);
    dot(-6,-12,1.9,hi);a.restore();
   }
   dot(0,1,7,mid,cream,2.5);break
  }
  case 2:{
   shape('M-30 30 Q-46 9 -29 -20 Q-12 -49 17 -31 C53 -10 34 37 4 32 Q-14 32 -24 21Z',b,outline,3.5);
   swish('M-27 19 C-44 -13 -5 -49 19 -20 C41 6 13 37 -7 18 C-27 2 0 -21 11 -5 C17 4 5 13 -1 5',lo,8);
   swish('M-27 17 C-39 -12 -4 -40 18 -19 C33 -1 18 27 0 22',mid,3.3);
   swish('M-18 -19 Q-11 -28 -1 -27',cream,4.2);dot(18,-16,2.5,cream);break
  }
  case 3:{
   for(let s of [-1,1]){
    a.save();a.scale(s,1);
    for(let j=0;j<3;j++){
      line([[13,8],[26+j*4,18-j*8],[30+j*5,32-j*7]],outline,6);
      line([[13,8],[26+j*4,18-j*8],[30+j*5,32-j*7]],mid,2.7)
    }
    line([[19,-1],[32,-13]],outline,7);
    shape('M27 -34 L34 -24 L41 -31 Q51 -7 32 -8 Q15 -8 27 -34Z',glow,outline,3);
    dot(10,-15,7.5,cream,outline,3);eye(11,-14,3.8);a.restore()
   }
   oval(0,6,25,18,glow,outline,3);oval(0,11,15,8,hi);
   swish('M-6 5Q0 11 6 5',night,2.5);dot(15,1,3,cream);break
  }
  case 4:{
   shape('M-31 2Q-38 -27 -15 -31Q-7 -39 0 -33Q19 -37 28 -22Q36 -12 30 4L0 27Z',glow,outline,3);
   for(let i=-2;i<=2;i++)line([[0,11],[i*11,-25+Math.abs(i)*3]],hi,2.4);
   oval(0,12,39,20,mid,outline,3.3);oval(0,9,34,14,cream,lo,2.8);
   dot(-2,-1,18,gradient(-16,-17,11,15,['#ffffff','#fffbe2','#e2a1b5','#bf7596']),outline,2.4);
   dot(-9,-8,5,'white');spark(16,-18,10,cream,4,.25,outline,1);break
  }
  case 5:{
   path([[-38,8],[-15,-29],[18,-35],[37,4],[21,32],[-14,34]],glow,outline,3.1);
   path([[-38,8],[-5,0],[18,-35],[-15,-29]],hi);
   path([[-5,0],[21,32],[37,4]],'#ffe2c340');
   line([[-36,8],[-5,0],[37,4]],cream,2.4);line([[18,-33],[-5,0],[-13,33]],lo,2.2);
   spark(17,-10,11,'#fff');dot(-19,11,3,hi);break
  }
  case 6:{
   a.rotate(.38);
   box(-9,-41,18,13,2,'#cc8546',cocoa,3);
   shape('M-9 -29 H9V-15Q23 -13 23 4V30Q23 38 15 38H-16Q-24 38 -24 30V2Q-24 -11 -9 -16Z',glow,outline,3.6);
   box(-14,-31,28,7,3,hi,outline,2.8);
   a.save();a.translate(-1,10);a.rotate(.31);
   box(-9,-17,18,35,4,b,cocoa,2);line([[-9,1],[8,1]],'#be3f31',4.7);dot(1,0,4,'#f9aa36',lo,1);a.restore();
   swish('M-16 0L-16 18M-16 23V26','#fff5cd',3.3);dot(16,24,2,cream);break
  }
  case 7:{
   a.rotate(.7);
   box(-6,-9,12,51,2,glow,outline,3.5);path([[5,18],[17,18],[17,25],[11,25],[11,31],[19,31],[19,39],[4,39]],mid,outline,3);
   dot(0,-21,19,glow,outline,3.6);dot(0,-21,9,cream,outline,2.8);
   box(-10,-2,20,6,2,hi,outline,2);line([[-2,10],[-2,36]],hi,2.4);
   swish('M-13 -26Q-12 -34 -2 -35','#fff',3);break
  }
  case 8:{
   path([[14,0],[40,-19],[36,0],[42,21]],mid,outline,3);
   path([[-12,-12],[3,-34],[14,-11]],lo,outline,3);
   oval(-7,0,33,24,glow,outline,3);
   swish('M-7 -20Q-17 -6 -7 21M9 -18Q1 -7 12 16',cream,6);
   eye(-25,-4,4.8);line([[-36,6],[-30,7]],night,1.8);
   path([[-5,0],[12,3],[11,12]],lo,outline,2);break
  }
  case 9:{
   box(-29,-38,58,76,1,cream,cocoa,2.8);
   for(let x of [-29,29])for(let i=-30;i<=30;i+=10)dot(x,i,3.1,'#f0c584',cocoa,.9);
   for(let y of [-38,38])for(let i=-20;i<=20;i+=10)dot(i,y,3.1,'#f0c584',cocoa,.9);
   box(-22,-29,44,57,1,glow,outline,2.2);
   dot(11,-17,7,'#fff8bf');path([[-22,16],[-3,10],[8,16],[22,7],[22,28],[-22,28]],'#4e83b9');
   path([[-13,13],[-8,-15],[1,-15],[5,13]],cream,cocoa,1.8);
   line([[-10,0],[1,0]],'#ea5736',6);path([[-14,-14],[-3,-24],[7,-14]],'#c64333',cocoa);break
  }
  case 10:{
   dot(0,0,37,glow,outline,3.2);
   for(let i=0;i<4;i++){
     a.save();a.rotate(TAU*i/4);
     shape('M-12 -34 Q0 -38 12 -34 L5 -14 L-5 -14Z',cream,outline,1.8);a.restore();
   }
   dot(0,0,17,'#ffdcaa',outline,3.6);swish('M-26 -12Q-22 -20 -15 -22','#fff',4);break
  }
  case 11:{
   line([[0,18],[0,-37]],night,3.2);
   path([[0,-38],[20,-34],[0,-28]],lo,outline,2);
   path([[-5,-30],[-33,9],[-5,6]],glow,outline,2.9);
   path([[5,-22],[29,8],[5,5]],cream,outline,2.9);
   line([[-20,-6],[-8,-5]],hi,4.8);path([[-38,14],[38,14],[22,31],[-21,31]],mid,outline,3);
   line([[-29,20],[29,20]],cream,3);break
  }
  case 12:{
   const reef='M-8 36Q3 22 1 -25M1 -5L-20 -15L-27 -32M-20 -15L-32 -11M0 10L23 -7L23 -28M23 -7L35 -13M-8 28L-26 12L-28 3M-8 27L19 24L26 13';
   swish(reef,outline,11);swish(reef,mid,7);for(let [x,y] of [[1,-25],[-27,-32],[23,-28],[26,13],[-32,-11],[35,-13],[-28,3]])dot(x,y,3.4,hi);break
  }
  case 13:{
   path([[13,1],[36,-17],[42,0],[36,17]],lo,outline,3);
   spark(-4,0,38,mid,14,.75,outline,2);
   dot(-4,0,27,glow);oval(-10,10,20,14,b);
   eye(-18,-4,5);eye(-2,-6,5);oval(-12,6,5,4,lo,outline,2);
   for(let [x,y] of [[8,-16],[12,4],[-8,-19],[3,13],[17,-7]])dot(x,y,2.9,hi,lo,1);break
  }
  case 14:{
   a.rotate(-.62);
   for(let i=0;i<5;i++){
    let x=-29+i*11,r=7+4*i;
    oval(x,0,r*.7,r,glow,outline,2.5);swish('M'+(x-3)+' '+(-r*.55)+'q6 6 4 '+r,cream,2);
   }
   oval(26,1,10,27,mid,outline,3);oval(29,1,6,21,hi,outline,2);break
  }
  case 15:{
   swish('M0 -18 V32M-30 4Q-17 46 15 27Q25 21 30 5M-19 -8H19',outline,11);
   swish('M0 -18 V32M-30 4Q-17 46 15 27Q25 21 30 5M-19 -8H19',mid,6);
   for(let j of [-1,1])path([[j*32,-2],[j*18,11],[j*38,12]],mid,outline,2.3);
   dot(0,-27,10,mid,outline,3);dot(0,-27,4,cream);dot(0,-7,4,hi);break
  }
 }
 arts.set(k,c);return c;
}
function createLayer(){
 const l=document.createElement('canvas');l.width=l.height=1200;
 const pen=l.getContext('2d');pen.setTransform(2,0,0,2,0,0);pen.lineCap=pen.lineJoin='round';
 return [l,pen]
}
function shore(){
 const [layer,a]=createLayer(),{box,dot,path,line,oval,gradient,shape,spark}=drawTools(a),rnd=seedRandom(state.seed^211);
 box(0,0,600,600,0,gradient(50,30,450,600,['#ffeac2','#ffda99','#ffd9ad','#f6bd79']));
 for(let j=0;j<1050;j++){
  const x=rnd()*600,y=rnd()*500,r=.4+rnd()**5*3;
  oval(x,y,r*1.35,r*.72,j%3?'#b365343c':'#fff6c0bf',null,0,rnd()*3)
 }
 for(let i=0;i<21;i++){
  let v=28+i*24;
  shape('M-10 '+v+'q55 14 91 4T146 '+v+'t136 -1t117 -5t135 -1t138 -1',null,'#b05d2333',1+rnd()*1.3)
 }
 function tide(path){
  shape(path,'#89cbea','#fffbdc',17);
  shape(path,null,'#c1eeff',6)
 }
 tide('M-26 -28H435 Q442 16 363 8T240 22Q203 34 161 21C110 11 135 72 87 77Q38 83 31 121T21 213Q-4 250 -18 258Z');
 shape('M-6 -6H232Q211 16 137 6C96 4 130 38 71 60Q30 66 25 96T-5 157Z','#427db1','#b4e3fa',5);
 tide('M631 213Q584 219 588 283T549 363Q492 378 504 410T409 443Q330 457 344 501H620Z');
 shape('M610 311Q585 363 548 386T536 416Q537 441 492 447Q452 452 424 486H613Z','#417cb5','#e0f8ff',4);
 for(let i=0;i<48;i++){
   const x=rnd()*115,y=rnd()*(113-x*.8),r=2+rnd()*4;
   for(let [u,v]of [[x,y],[600-x,487-y]])oval(u,v,r,r*.64,'#fff8e181','#fffdee97',1);
 }
 // Tiny stones and pieces of mother of pearl left by the tide.
 for(let i=0;i<149;i++){
   const x=rnd()*600,y=rnd()*480,r=(i%4?1.7:3)+rnd()*4.7,theta=rnd()*Math.PI;
   oval(x+1,y+2,r,r*.68,'#7a3c2a36',null,0,theta);
   oval(x,y,r,r*.68,['#ffe7bc','#e59e74','#f2c194','#af9ba3','#ffe4b4','#ffe8c9'][i%6],'#8d482e42',1,theta);
   dot(x-1,y-1,r/3,'#fff9cc84')
 }
 for(let [x,y,t] of [[42,205,-.38],[121,11,.9],[574,409,2.6],[539,462,2.1],[9,326,-.55]]){
   a.save();a.translate(x,y);a.rotate(t);
   for(let i=0;i<4;i++)oval(i*4-12,i*2,6,10,'#b774585c','#ab5a4572',1,i*.6);a.restore();
 }
 return layer;
}
function mount(){
 clearFx();
 if(!Array.isArray(state.objects)||state.objects.length!==state.size**2||state.targets.some(k=>state.objects.filter(o=>o.k===k).length!==1))throw Error('invalid tide');
 ({canvas,g}=workSurface());d=drawTools(g);g.lineCap=g.lineJoin='round';
 [lay,ctx]=createLayer();arts=new Map();baseLayer=shore();
 const {ItemPicture,Picture}=Core.art(canvas,ctx,600);
 deck=new Picture(baseLayer,0,0,600,600);
 pieces=state.objects.map(o=>({...o,pic:new ItemPicture(drawObject(o.k),o.x-o.size/2,o.y-o.size/2,o.size,o.size,'',0,0,o.angle)}));
 byIndex=pieces.slice().sort((a,b)=>a.i-b.i);
 keyAt=0;focusKeys=false;drag=null;lens=false;hinted=nearNote=-1;aim=null;litUntil=0;
 refresh()
}
function refresh(){
 deck.drawPicture();const {oval,line,dot}=drawTools(ctx);
 for(const o of pieces){
  if(state.found.includes(o.k)){
   dot(o.x,o.y,o.size*.26,'#fae6bf91','#dcc29c',1.5);
   line([[o.x-o.size*.13,o.y+1],[o.x-1,o.y+o.size*.12],[o.x+o.size*.14,o.y-o.size*.11]],'#92502087',3.2);continue
  }
  oval(o.x+o.size*.04,o.y+o.size*.21,o.size*.36,o.size*.2,'#6b2c172a',null,0,o.angle*Math.PI/180);
  ctx.save();ctx.shadowColor='#642e1c6b';ctx.shadowBlur=o.size*.067;ctx.shadowOffsetY=o.size*.061;ctx.shadowOffsetX=o.size*.032;
  o.pic.drawAnglePicture();ctx.restore();
 }
}
function dock(){
 const {box,dot,line,type}=d;
 box(0,479,600,133,5,'#c98e62');box(-2,482,604,125,8,'#f1bf7f',cocoa,2.5);
 for(let i=0;i<14;i++)line([[0,486+i*9],[600,481+i*9]],i%2?'#a4673825':'#fff5d354',1.6);
 for(let j=0;j<5;j++){
  const k=state.targets[j],ok=state.found.includes(k),x=72+j*114;
  box(x-50,497,100,93,16,'#aa5f3c');
  box(x-50,493,100,93,16,ok?'#d1e6fb':'#fffbec',nearNote===j?night:'#ce894a',nearNote===j?4:2);
  box(x-44,499,88,81,13,null,ok?'#94b0cc':'#ffe2b7',1.6);
  g.save();g.globalAlpha=ok ? .38 : 1;
  g.drawImage(drawObject(k),x-40,500,80,80);g.restore();
  if(ok){
   dot(x+32,513,15,'#1c5284','#fff3cb',2.5);
   line([[x+25,513],[x+31,520],[x+40,506]],'#fff',4)
  }else{
   dot(x-36,507,11,nearNote===j?'#154f84':'#f4ddbc');
   type(j+1,x-36,507.5,14,870,nearNote===j?'#fff':cocoa)
  }
 }
}
function drawLens(m){
 const z=2.44,r=83;
 const dx=m.x<300?119:-119,dy=m.y<234?108:-108;
 const u=bound(m.x+dx,r+10,590-r),v=bound(m.y+dy,r+10,469-r);
 const {line,dot}=d;
 line([[u,v],[u+dx*.66,v+dy*.66]],'#2b4567',19);
 line([[u,v],[u+dx*.66,v+dy*.66]],'#b77939',13);
 g.save();g.beginPath();g.arc(u,v,r,0,TAU);g.clip();g.fillStyle='#ffd8a5';g.fillRect(0,0,600,600);
 g.translate(u,v);g.scale(z,z);g.drawImage(lay,-m.x,-m.y,600,600);g.restore();
 dot(u,v,r,null,night,12);dot(u,v,r,null,'#e4a548',7);dot(u,v,r-2.7,null,'#ffedaa',2);
 g.beginPath();g.arc(u,v,r-12,-2.85,-1.83);g.strokeStyle='#ffffffbb';g.lineWidth=6;g.stroke();
 dot(m.x,m.y,8,'#fff6ed43','#102e54',3);
}
function ringAt(o,rad,col){
 const {dot}=d;
 dot(o.x,o.y,rad,null,cream,8);dot(o.x,o.y,rad,null,col,4);
}
function drawTide(t=performance.now()){
 if(!g)return;g.drawImage(lay,0,0,600,600);
 if(!done()){
   if(hinted>=0&&t<litUntil){
     let o=pieces.find(e=>e.k===hinted);
     if(o&&!state.found.includes(o.k))ringAt(o,o.size*.53+4*Math.sin(t*.009),'#cf3e30');
   }
   if(focusKeys){let o=byIndex[keyAt];ringAt(o,o.size*.48,'#17375e')}
   for(const f of flashes){
    let ph=(t-f.start)/490;
    if(ph<0||ph>1)continue;
    g.save();g.globalAlpha=(1-ph)**.62;
    if(f.good){
      for(let j=0;j<7;j++){
       const r=16+ph*51,u=f.x+r*Math.sin(TAU*j/7),v=f.y+r*Math.cos(TAU*j/7);
       d.spark(u,v,10-ph*7,j%2?'#ffeff0':'#ffdd7c',4,.4,'#ba5016',1.5);
      }
    }else{
     const x=f.x,y=f.y-ph*24;
     d.dot(x,y,15,'#a03529','#fffad5',2);
     for(let s of [-1,1])d.line([[x+s*6,y-6],[x-s*6,y+6]],paperTint,3.2);
    }
    g.restore()
   }
   if(lens&&aim)drawLens(aim)
 }
 dock();
}
const paperTint='#fffef5';
function clearFx(){
 if(raf)cancelAnimationFrame(raf);raf=null;flashes=[];drag=null;hinted=-1;litUntil=0;
}
function effects(t){
 raf=null;flashes=flashes.filter(e=>t-e.start<500);drawTide(t);
 if(!done()&&(flashes.length||t<litUntil))raf=requestAnimationFrame(effects)
}
function animateBrief(){if(!raf)raf=requestAnimationFrame(effects)}
function coords(p){return {x:p.x,y:p.y}}
function peek(i){
 if(i<0||i>4||done())return;
 nearNote=nearNote===i?-1:i;hinted=-1;
 statusText();drawTide();sound('tap')
}
function statusText(){
 let msg=done()?tr('Collection complete','全部找到'):nearNote>=0?describe(state.targets[nearNote]):lens?tr('Drag to inspect · tap to collect','拖动放大 · 点击收集'):tr('Find the five below','找齐下方五件宝物');
 status(lens?'lens':'pick',msg)
}
function useLens(){
 lens=!lens;
 aim=focusKeys?coords(byIndex[keyAt]):null;
 if(lens&&nearNote>=0)nearNote=-1;
 sound('tap');render()
}
function hint(){
 if(done())return;
 let item=nearNote>=0&&!state.found.includes(state.targets[nearNote])?state.targets[nearNote]:state.targets.find(k=>!state.found.includes(k));
 if(item===hinted&&performance.now()<litUntil)return;
 state.hints++;hinted=item;litUntil=performance.now()+2700;
 nearNote=state.targets.indexOf(item);focusKeys=false;aim=null;
 sound('tap');save();render();animateBrief()
}
function collect(o){
 if(!o||done()||state.found.includes(o.k))return;
 const good=state.targets.includes(o.k);
 if(!noMotion())flashes.push({start:performance.now(),x:o.x,y:o.y,good});
 if(good){
   state.found.push(o.k);nearNote=-1;if(hinted===o.k)hinted=-1;
   sound('tap');
 }else{state.miss++;friction(400,.11,.072);toast(tr('Different treasure  −18','不是这一件  −18'),855)}
 if(done()){stepPrize(points());resultSoon(result,430)}
 else {save();animateBrief()}
 render()
}
function nearestSight(e,p){
 let near,dist=Infinity;
 for(const o of pieces){
   const delta=Math.hypot(p.x-o.x,p.y-o.y);
   if(delta<dist&&(o.pic.checkCoords(e)||delta<o.size*.53)){near=o;dist=delta}
 }
 return near
}
function cancelTouch(){drag=null;aim=null;if(g&&lay)drawTide()}
board.addEventListener('pointerdown',e=>{
 if(!e.isPrimary||e.button!==0||sheet.open)return;
 focusKeys=false;
 const p=localPoint(e);
 if(done()){result();return}
 if(p.y>=480){
   const slot=bound(Math.round((p.x-72)/114),0,4);
   peek(slot);return;
 }
 drag={id:e.pointerId,p,moved:false};board.setPointerCapture(e.pointerId);
 if(lens)aim=p;drawTide()
});
board.addEventListener('pointermove',e=>{
 if(!e.isPrimary||done()||sheet.open)return;
 const p=localPoint(e);
 if(drag&&Math.hypot(p.x-drag.p.x,p.y-drag.p.y)>7)drag.moved=true;
 if(lens&&(drag||e.pointerType==='mouse')){
   aim=p.y<480?p:null;focusKeys=false;drawTide()
 }
});
board.addEventListener('pointerup',e=>{
 if(!drag||e.pointerId!==drag.id)return;
 const p=localPoint(e),moved=drag.moved;drag=null;
 if(e.pointerType!=='mouse'||moved)aim=null;
 if((!lens||!moved)&&p.y<480)collect(nearestSight(e,p));
 drawTide()
});
for(let s of ['pointercancel','lostpointercapture'])board.addEventListener(s,e=>{if(drag&&e.pointerId===drag.id)cancelTouch()});
board.addEventListener('pointerleave',()=>{if(!drag&&!focusKeys&&aim){aim=null;drawTide()}});

function openList(){
 if(done())return result();
 modal(tr('Treasure list','宝物清单'),'<p>'+tr('Choose a keepsake to pin its name and highlight the matching card.','点选宝物，固定名称并标记对应卡片。')+'</p><div id="keepsakes" class="dialog-grid"></div>',[[tr('Back','返回')]]);
 state.targets.forEach((k,i)=>{
  const b=button($('keepsakes'),'pin-'+i,'',describe(k),()=>{closeSheet();nearNote=-1;peek(i)},i===nearNote?'chosen':'');
  const c=document.createElement('canvas');c.width=c.height=200;c.getContext('2d').drawImage(drawObject(k),0,0,200,200);b.prepend(c);
  if(state.found.includes(k)){b.disabled=true;b.setAttribute('title',tr('Found','已找到'))}
 })
}
function result(){
 finish(tr('Five treasures','找到五件宝物'),'<p><strong>'+points()+' '+tr('points','分')+'</strong> · '+tr('Misses ','误点 ')+state.miss+' · '+tr('Hints ','提示 ')+state.hints+'</p><p>'+state.targets.map(describe).join(tr(', ','、'))+'</p>',
 [[tr('See beach','看看海滩')],[isDaily?tr('Replay','重玩'):tr('Next tide','下一波'),newGame,true]]);
}
function controls(){
 advice.innerHTML=tr('<strong>Look for all five.</strong> Match shape and color. Tap a card for its name, or use Lens to take a closer look.','<strong>找齐五件宝物。</strong>形状和颜色都要相同。点卡片查看名称，或用放大镜仔细看。');
 control('list','tiles',tr('List','清单'),openList);
 control('lens','lens',tr('Lens','放大镜'),useLens);
 control('hint','hint',tr('Hint','提示'),hint);
 control('new','new',tr(isDaily?'Replay':'New tide',isDaily?'重玩':'换一批'),newGame,'main')
}
function render(){
 stats([['pick',tr('Found','找到'),state.found.length+'/5'],['shine',tr('Score','得分'),points()],['trophy',tr('Best','最高分'),record().best]]);
 statusText();toggle('lens',lens&&!done());
 $('hint').disabled=$('lens').disabled=done();
 board.setAttribute('aria-label',state.targets.filter(k=>!state.found.includes(k)).map(describe).join(tr(', ','、'))+(focusKeys?tr(' · Selection ',' · 选中 ')+describe(byIndex[keyAt].k):'')||tr('All found','全部找到'));
 drawTide()
}
function keyHunt(k,dir,e){
 if(done()){if(k==='enter'||k===' '){result();return}return false}
 if(dir>=0){
   const n=state.size,u=keyAt%n,v=Math.floor(keyAt/n);
   keyAt=(v+[n-1,0,1,0][dir])%n*n+(u+[0,1,0,n-1][dir])%n;
   focusKeys=true;aim=coords(byIndex[keyAt]);render()
 }else if(k==='enter'||k===' '){
   if(!e.repeat){focusKeys=true;aim=coords(byIndex[keyAt]);collect(byIndex[keyAt])}
 }else if(k==='h')hint();else if(k==='l')useLens();else if(k==='i')openList();
 else if(/^[1-5]$/.test(k))peek(+k-1);else return false
}
boot({dailyMode:1,fresh,mount,controls,render,done,score:points,dirty:()=>!!(state.found.length||state.miss||state.hints),usesH:true,key:keyHunt,
 summary:()=>tr('Found ','找到 ')+state.found.length+'/5   ·   '+tr('Misses ','误点 ')+state.miss+'   ·   '+tr('Hints ','提示 ')+state.hints,
 mission:()=>tr('Five treasures, 64 shapes. Can you find them with no misses or hints?','海滩上有 64 件物品，试试不用提示、零失误找齐五件宝物。'),
 modes:()=>tr(['Shore','Reef','Deep'],['浅滩','礁石','深海']),
 hidden:cancelTouch,blur:cancelTouch,beforeLeave:clearFx,onSheet:cancelTouch,
 help:()=>tr('<p>Collect the five keepsakes pictured along the bottom. Colors matter. The angle can change. Each match appears exactly once. Tap a little picture for its name or choose List to see a larger version.</p><p>With Lens on, drag to inspect and release to put the lens away. Tap an object to collect it. Hint circles the pinned treasure, or the first missing one. A mistake costs 18 points and a hint costs 65. Each find is worth 100, 135 or 170, depending on the beach. A full set earns another 180. No timer.</p><p>Use arrows or WASD to move the ring. Space or Enter picks up a treasure. L toggles Lens, I opens the list, 1–5 pins a name, H gives a hint and R starts over.</p>',
 '<p>找齐下方卡片里的五件宝物。形状和颜色要一致，角度可能会变。每件目标只有一个。点卡片看名称，或打开清单看大图。</p><p>开镜后拖动查看，松手收镜，轻点选取。提示会圈出所选宝物，或第一件还没找到的宝物。误点扣 18 分，提示扣 65 分。三档难度每找到一件分别得 100、135 或 170 分，集齐另加 180 分。没有倒计时。</p><p>方向键或 WASD 移动，空格或回车选取，L 开关放大镜，I 打开清单，数字 1 至 5 标记名称，H 提示，R 重来。</p>')});

})();
