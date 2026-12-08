/* ============================================================
   灵脉争锋 · 全域征途（自然地形版）
   - 连续地貌：噪声生成的森林 / 山脊 / 河流横跨地块，不只是贴纸
   - 不规则据点：加权取点 + Lloyd 松弛，大小随地貌分布
   - 山河阻隔：河流仅渡口可渡，双山岭仅关隘可通
   - 九区闯关：小地图是完整大地图的一部分，逐区解锁，最终全域会战
   - 144 据点 / 6 宗门；缩放 0.7~2.6×、拖拽平移
   ============================================================ */
(function () {
  'use strict';
  var root = document.getElementById('game-root');
  if (!root) return;

  window.GAME_TUTORIAL_STEPS = [
    { t: T('gs.sectorsiege.tut1t'), d: T('gs.sectorsiege.tut1') },
    { t: T('gs.sectorsiege.tut2t'), d: T('gs.sectorsiege.tut2') },
    { t: T('gs.sectorsiege.tut3t'), d: T('gs.sectorsiege.tut3') }
  ];
  document.body.setAttribute('data-has-best', 'false');

  root.innerHTML =
    '<div class="lingmai-stage" id="lm-stage">' +
    '  <div class="lingmai-frame">' +
    '    <canvas id="lm-cv" width="720" height="1280" aria-label="灵脉争锋游戏画面"></canvas>' +
    '    <div class="lingmai-bar" id="lm-bar"></div>' +
    '    <div class="lingmai-tip" id="lm-tip"></div>' +
    '  </div>' +
    '  <p class="lingmai-note">' + T('gs.sectorsiege.note') + '</p>' +
    '</div>';

  var cv = document.getElementById('lm-cv'), ctx = cv.getContext('2d');
  var W = 720, H = 1280;
  var $ = function (id) { return document.getElementById(id); };
  var GOLD = '#c9a227';
  function S(key) { return T('gs.sectorsiege.' + key); }
  var refreshStrings = function () {};

  var FACTIONS = [
    { n: S('f0'), c: '#2e8b8b', light: '#7fc4c0' },
    { n: S('f1'), c: '#a32626', light: '#d98a8a' },
    { n: S('f2'), c: '#b8860b', light: '#e0c266' },
    { n: S('f3'), c: '#6b5b9c', light: '#b3a4dc' },
    { n: S('f4'), c: '#6a8a7a', light: '#a9c9b9' },
    { n: S('f5'), c: '#35699c', light: '#8ab8e0' },
    { n: S('f6'), c: '#9c5a86', light: '#db9cc4' }
  ];
  var REALMS = [
    { n: S('r0'), m: 1.0 }, { n: S('r1'), m: 1.4 }, { n: S('r2'), m: 1.9 },
    { n: S('r3'), m: 2.6 }, { n: S('r4'), m: 3.5 }
  ];
  var TERRAIN = {
    lingtian: { n: S('t0'), p: 1.10, d: 0, s: 1.00 },
    mijing:   { n: S('t1'), p: 0.75, d: .35, s: .90 },
    shanling: { n: S('t2'), p: 0.45, d: .65, s: .55 },
    guanai:   { n: S('t3'), p: 0.60, d: .80, s: .70 },
    dukou:    { n: S('t4'), p: 0.65, d: .10, s: 1.50 },
    lingmai:  { n: S('t5'), p: 2.20, d: -.10, s: 1.00 },
    dongfu:   { n: S('t6'), p: 1.50, d: .60, s: .80 },
    chuansong:{ n: S('t7'), p: 0.50, d: .10, s: 1.65 }
  };
  var REGION_NAMES = [S('z0'), S('z1'), S('z2'), S('z3'), S('z4'), S('z5'), S('z6'), S('z7'), S('z8')];
  var TERRAIN_SHORT_EN = ['Field','Realm','Ridge','Gate','Ford','Vein','Cave','Portal'];
  var ROLE = null, VIEW = 'role';
  var regions = [], allCells = [], cells = [], moving = [], particles = [], flashes = {};
  var edgeCache = {}, paper = null, tex = {}, texLayer = null, terrainLayer = null, staticLayer = null;
  var rivers = [], fords = [], passes = [], blocked = {};
  var curRegion = 0, regionCleared = {}, regionUnlocked = {};
  var sel = -1, drag = false, dragTo = -1, mx = 0, my = 0, panning = false, panLast = null;
  var gameOver = false, timeLeft = 0, lastTs = 0, enemyAcc = 0;
  var cam = { x: 360, y: 640, z: 1 }, cfg = { curve: 12 };
  /* 底部常驻按钮：左侧音效，右侧全屏/退出全屏（角色图、世界图、战斗页通用） */
  var sndBtn = { x: 18, y: H - 62, w: 118, h: 38 };
  var fullBtn = { x: W - 152, y: H - 62, w: 134, h: 38 };
  var audio = { ctx: null, master: null, music: null, sfx: null, muted: false, timer: null, step: 0 };
  var lastCaptureSfx = 0;

  /* 顶栏切换语言后刷新画布文案（对象在初始化时已按当前语言建好） */
  refreshStrings = function () {
    var fk = ['f0','f1','f2','f3','f4','f5','f6'];
    for (var i = 0; i < FACTIONS.length; i++) FACTIONS[i].n = S(fk[i]);
    for (var i = 0; i < REALMS.length; i++) REALMS[i].n = S('r' + i);
    var tk = ['t0','t1','t2','t3','t4','t5','t6','t7'];
    Object.keys(TERRAIN).forEach(function (k, i) { TERRAIN[k].n = S(tk[i]); });
    for (var i = 0; i < 9; i++) {
      REGION_NAMES[i] = S('z' + i);
      if (regions[i]) regions[i].name = REGION_NAMES[i];
    }
    window.GAME_TUTORIAL_STEPS = [
      { t: S('tut1t'), d: S('tut1') }, { t: S('tut2t'), d: S('tut2') }, { t: S('tut3t'), d: S('tut3') }
    ];
    var note = root.querySelector('.lingmai-note');
    if (note) note.textContent = S('note');
  };
  window.addEventListener('ncn:lang', function () { setTimeout(refreshStrings, 0); });

  /* ===== 程序化音频：古风五声音阶循环 + 事件音效（无外部资源） ===== */
  function audioReady(){
    if(audio.ctx)return true;
    /* 只在真实用户手势后创建音频上下文，避免自动播放限制与控制台告警 */
    if(navigator.userActivation&&!navigator.userActivation.hasBeenActive&&!navigator.userActivation.isActive)return false;
    var AC=window.AudioContext||window.webkitAudioContext;
    if(!AC)return false;
    try{
      audio.ctx=new AC();
      audio.master=audio.ctx.createGain();audio.master.gain.value=audio.muted?0:.9;audio.master.connect(audio.ctx.destination);
      audio.music=audio.ctx.createGain();audio.music.gain.value=.15;audio.music.connect(audio.master);
      audio.sfx=audio.ctx.createGain();audio.sfx.gain.value=.55;audio.sfx.connect(audio.master);
      startMusic();return true
    }catch(e){audio.ctx=null;return false}
  }
  function audioResume(){
    if(!audio.ctx)return;
    if(audio.ctx.state==='suspended')audio.ctx.resume().then(startMusic).catch(function(){});
    else if(audio.ctx.state==='running')startMusic()
  }
  function tone(freq,when,dur,vol,dest,type,cut){
    if(!audio.ctx)return;
    var o=audio.ctx.createOscillator(),g=audio.ctx.createGain(),f=audio.ctx.createBiquadFilter();
    o.type=type||'triangle';o.frequency.value=freq;f.type='lowpass';f.frequency.value=cut||2200;
    g.gain.setValueAtTime(.0001,when);g.gain.exponentialRampToValueAtTime(Math.max(.0002,vol),when+.018);
    g.gain.exponentialRampToValueAtTime(.0001,when+dur);
    o.connect(f);f.connect(g);g.connect(dest||audio.music);o.start(when);o.stop(when+dur+.04)
  }
  var SCALE=[261.63,293.66,329.63,392,440,523.25,587.33,659.25];
  function startMusic(){
    if(audio.timer||!audio.ctx||audio.ctx.state!=='running')return;
    var seq=[0,2,4,3,5,4,2,1,0,3,5,6,4,2,1,0];
    function tick(){
      if(!audio.ctx)return;
      var t=audio.ctx.currentTime+.06,n=seq[audio.step%seq.length];
      tone(SCALE[n],t,1.1,.20,audio.music,'triangle',1800);
      if(audio.step%4===0)tone(SCALE[n]/2,t,2.2,.09,audio.music,'sine',700);
      if(audio.step%8===0)tone(SCALE[0]/2,t,4.5,.05,audio.music,'sine',420);
      audio.step++
    }
    tick();audio.timer=setInterval(tick,620)
  }
  function whoosh(t){
    if(!audio.ctx)return;
    var len=Math.floor(audio.ctx.sampleRate*.32),buf=audio.ctx.createBuffer(1,len,audio.ctx.sampleRate),d=buf.getChannelData(0);
    for(var i=0;i<len;i++)d[i]=(Math.random()*2-1)*(1-i/len);
    var src=audio.ctx.createBufferSource();src.buffer=buf;
    var f=audio.ctx.createBiquadFilter();f.type='bandpass';f.frequency.setValueAtTime(520,t);
    f.frequency.exponentialRampToValueAtTime(2400,t+.28);f.Q.value=1.1;
    var g=audio.ctx.createGain();g.gain.setValueAtTime(.18,t);g.gain.exponentialRampToValueAtTime(.001,t+.3);
    src.connect(f);f.connect(g);g.connect(audio.sfx);src.start(t);src.stop(t+.32)
  }
  function sfx(name){
    if(!audio.ctx||audio.muted||audio.ctx.state!=='running')return;
    audioResume();var t=audio.ctx.currentTime+.01,b=audio.sfx;
    if(name==='select')tone(784,t,.22,.22,b,'sine',3200);
    else if(name==='send'){whoosh(t);tone(523,t+.04,.38,.20,b,'triangle',2600)}
    else if(name==='capture')[523,659,784].forEach(function(f,i){tone(f,t+i*.06,.45,.20,b,'sine',3200)});
    else if(name==='break')[392,523,659,784].forEach(function(f,i){tone(f,t+i*.07,.5,.18,b,'triangle',3600)});
    else if(name==='win')[523,659,784,1047].forEach(function(f,i){tone(f,t+i*.1,.7,.20,b,'sine',4200)});
    else if(name==='lose')[392,330,262].forEach(function(f,i){tone(f,t+i*.12,.6,.18,b,'sine',1200)});
    else if(name==='tick')tone(1046,t,.08,.10,b,'square',3000);
    else if(name==='block')tone(196,t,.22,.16,b,'sine',600)
  }
  function toggleSound(){
    audio.muted=!audio.muted;
    try{localStorage.setItem('lm_muted',audio.muted?'1':'0')}catch(e){}
    if(audio.master)audio.master.gain.value=audio.muted?0:.9;
    if(!audio.muted){audioReady();audioResume();sfx('select')}
  }
  try{audio.muted=localStorage.getItem('lm_muted')==='1'}catch(e){}

  function hash(s){var h=2166136261;for(var i=0;i<s.length;i++){h^=s.charCodeAt(i);h=Math.imul(h,16777619)}return(h>>>0)/4294967295}
  function h2(x,y,s){return hash(s+'|'+x+'|'+y)}
  function vnoise(x,y,s){
    var xi=Math.floor(x),yi=Math.floor(y),xf=x-xi,yf=y-yi;
    var u=xf*xf*(3-2*xf),v=yf*yf*(3-2*yf);
    var a=h2(xi,yi,s),b=h2(xi+1,yi,s),c=h2(xi,yi+1,s),d=h2(xi+1,yi+1,s);
    var top=a+(b-a)*u,bot=c+(d-c)*u;return top+(bot-top)*v;
  }
  function fbm(x,y,s,o){var sum=0,amp=.5,f=1,tot=0;for(var i=0;i<(o||4);i++){sum+=amp*vnoise(x*f,y*f,s+i);tot+=amp;amp*=.5;f*=2}return sum/tot}
  function elevAt(x,y){return fbm(x/210,y/210,'el',4)}
  function moistAt(x,y){return fbm(x/165,y/165,'mo',4)}
  function forestMask(x,y){return moistAt(x,y)*.82+(1-elevAt(x,y))*.18}
  function ridgeY(x){return H*.30+Math.sin(x/175)*110+(fbm(x/210,5,'rg',3)-.5)*150}
  function mountainMask(x,y){var e=elevAt(x,y),dy=Math.abs(y-ridgeY(x));return Math.max(e,e*.6+Math.max(0,1-dy/115)*.55)}
  function buildRivers(){
    rivers=[];
    var p=[];for(var y=70;y<H-50;y+=26){var x=W*.40+Math.sin(y/135)*95+(fbm(y/175,9,'rv',3)-.5)*130;p.push([Math.max(50,Math.min(W-50,x)),y])}rivers.push(p);
    var q=[];for(var x=22;x<W-30;x+=28){var y=H*.66+Math.sin(x/125)*55+(fbm(x/160,13,'rv',3)-.5)*90;q.push([x,Math.max(100,Math.min(H-70,y))])}rivers.push(q);
    fords=[rivers[0][5],rivers[0][10],rivers[0][15],rivers[0][20],rivers[0][25],rivers[1][6],rivers[1][12],rivers[1][18]];
    passes=[[W*.18,ridgeY(W*.18)],[W*.46,ridgeY(W*.46)],[W*.71,ridgeY(W*.71)],[W*.88,ridgeY(W*.88)]];
  }
  function segInt(a,b,c,d){
    var rx=b[0]-a[0],ry=b[1]-a[1],sx=d[0]-c[0],sy=d[1]-c[1];
    var den=rx*sy-ry*sx;if(Math.abs(den)<1e-6)return null;
    var t=((c[0]-a[0])*sy-(c[1]-a[1])*sx)/den,u=((c[0]-a[0])*ry-(c[1]-a[1])*rx)/den;
    if(t<0||t>1||u<0||u>1)return null;return[a[0]+rx*t,a[1]+ry*t]
  }
  function riverCross(a,b){
    for(var k=0;k<rivers.length;k++){var r=rivers[k];for(var i=0;i<r.length-1;i++){var p=segInt(a,b,r[i],r[i+1]);if(p)return p}}return null
  }
  function near(pt,list,d){for(var i=0;i<list.length;i++){var q=list[i],dx=pt[0]-q[0],dy=pt[1]-q[1];if(dx*dx+dy*dy<d*d)return true}return false}
  function densityAt(x,y){
    var m=forestMask(x,y),e=elevAt(x,y);
    return 0.50+(m>.54?1.20:0)+(e>.58?1.05:0)+hash('d'+Math.floor(x/70)+','+Math.floor(y/70))*.35;
  }
  function terrainAt(x,y){
    var nr=false;for(var k=0;k<rivers.length;k++){var r=rivers[k];for(var i=0;i<r.length;i++){var dx=x-r[i][0],dy=y-r[i][1];if(dx*dx+dy*dy<18*18){nr=true;break}}}
    if(nr)return near([x,y],fords,42)?'dukou':'lingmai';
    if(mountainMask(x,y)>.61)return near([x,y],passes,46)?'guanai':'shanling';
    if(forestMask(x,y)>.55)return'mijing';
    var h=hash('v'+Math.floor(x/88)+','+Math.floor(y/88));
    if(h>.87)return'lingmai';if(h>.80)return'dongfu';if(h>.775)return'chuansong';
    return'lingtian';
  }

  function pairKey(a,b){var p1=[Math.round(a[0]*2)/2,Math.round(a[1]*2)/2],p2=[Math.round(b[0]*2)/2,Math.round(b[1]*2)/2];
    var f=(p1[0]<p2[0]||(p1[0]===p2[0]&&p1[1]<=p2[1]))?p1:p2;var s=(f===p1)?p2:p1;return f[0]+','+f[1]+'|'+s[0]+','+s[1]}
  function canonical(a,b){return(a[0]<b[0]||(a[0]===b[0]&&a[1]<=b[1]))}
  function edgeCurve(a,b){var key=pairKey(a,b);if(edgeCache[key])return edgeCache[key];
    var p1=a,p2=b;if(!canonical(a,b)){p1=b;p2=a}
    var dx=p2[0]-p1[0],dy=p2[1]-p1[1],len=Math.sqrt(dx*dx+dy*dy)||1,nx=-dy/len,ny=dx/len;
    var N=Math.max(5,Math.round(len/13)),pts=[];
    for(var i=0;i<=N;i++){
      var t=i/N,env=Math.sin(t*Math.PI),px=p1[0]+dx*t,py=p1[1]+dy*t;
      var h=(hash(key+'|'+i)-.5)*2,w=Math.sin(t*Math.PI*3+hash(key)*6.28)*.42;
      var m=forestMask(px,py),e=elevAt(px,py),amp=cfg.curve*(.55+m*.7+e*.55);
      var eL=elevAt(px+9,py),eR=elevAt(px-9,py),grade=(eL-eR)*14;
      var rp=riverCross([px-nx*22,py-ny*22],[px+nx*22,py+ny*22]);
      if(rp)grade+=((rp[0]-px)*nx+(rp[1]-py)*ny)*.55;
      var n=(h*.55+w*.30)*amp*env+grade*env*1.8,lim=Math.min(16,len*.18);
      n=Math.max(-lim,Math.min(lim,n));pts.push([px+nx*n,py+ny*n])
    }
    edgeCache[key]=pts;return pts}
  function clipPoly(poly,mx,my,nx,ny){var out=[];for(var i=0;i<poly.length;i++){var a=poly[i],b=poly[(i+1)%poly.length];
    var da=(a[0]-mx)*nx+(a[1]-my)*ny,db=(b[0]-mx)*nx+(b[1]-my)*ny,ia=da<=0,ib=db<=0;
    if(ia)out.push(a);if(ia!==ib){var t=da/(da-db);out.push([a[0]+(b[0]-a[0])*t,a[1]+(b[1]-a[1])*t])}}return out}
  function voronoiOf(sites,i,bounds){var poly=bounds.slice(),p=sites[i];
    for(var j=0;j<sites.length;j++){if(j===i)continue;var q=sites[j];poly=clipPoly(poly,(p.x+q.x)/2,(p.y+q.y)/2,q.x-p.x,q.y-p.y);if(poly.length<3)break}return poly}
  function centroid(poly){var a=0,x=0,y=0;for(var i=0;i<poly.length;i++){var p=poly[i],q=poly[(i+1)%poly.length],cr=p[0]*q[1]-q[0]*p[1];a+=cr;x+=(p[0]+q[0])*cr;y+=(p[1]+q[1])*cr}
    if(Math.abs(a)<1e-6)return poly[0].slice();a*=3;return[x/a,y/a]}
  function buildCurves(cell){cell.curves=[];var poly=cell.poly;
    for(var i=0;i<poly.length;i++){var a=poly[i],b=poly[(i+1)%poly.length],e=edgeCurve(a,b);cell.curves.push(canonical(a,b)?e:e.slice().reverse())}}
  function pathCell(c,cell){c.beginPath();var first=true;cell.curves.forEach(function(e){for(var i=0;i<e.length;i++){
    if(first){c.moveTo(e[i][0],e[i][1]);first=false}else c.lineTo(e[i][0],e[i][1])}});c.closePath()}
  function inPoly(pt,poly){var x=pt[0],y=pt[1],ins=false;for(var i=0,j=poly.length-1;i<poly.length;j=i++){
    var xi=poly[i][0],yi=poly[i][1],xj=poly[j][0],yj=poly[j][1];
    if(((yi>y)!==(yj>y))&&(x<(xj-xi)*(y-yi)/(yj-yi)+xi))ins=!ins}return ins}
  function adjG(i,j){var a=allCells[i].poly,b=allCells[j].poly;
    for(var p=0;p<a.length;p++)for(var q=0;q<b.length;q++){var dx=a[p][0]-b[q][0],dy=a[p][1]-b[q][1];if(dx*dx+dy*dy<40)return true}return false}
  function passable(i,j){var k=Math.min(i,j)+'|'+Math.max(i,j);return!blocked[k]}
  function canLink(a,b){return passable(cells[a].gi,cells[b].gi)}
  function power(cell){return cell.troops*REALMS[cell.realm].m}

  function buildWorld(){
    edgeCache={};allCells=[];regions=[];blocked={};buildRivers();
    var bounds=[[8,88],[W-8,88],[W-8,H-58],[8,H-58]],sites=[];
    for(var rr=0;rr<3;rr++)for(var cc=0;cc<3;cc++){
      var x0=cc*W/3-26,x1=(cc+1)*W/3+26,y0=88+rr*(H-146)/3-26,y1=88+(rr+1)*(H-146)/3+26,cand=[];
      for(var y=Math.max(96,y0);y<Math.min(H-62,y1);y+=17)for(var x=Math.max(12,x0);x<Math.min(W-12,x1);x+=17){
        var px=x+(Math.random()-.5)*13,py=y+(Math.random()-.5)*13;
        cand.push({x:px,y:py,key:-Math.log(Math.random()+.0001)/densityAt(px,py)})
      }
      cand.sort(function(a,b){return a.key-b.key});sites=sites.concat(cand.slice(0,16))
    }
    for(var it=0;it<2;it++)sites=sites.map(function(s,i){
      var ctr=centroid(voronoiOf(sites,i,bounds));
      return{x:s.x+(ctr[0]-s.x)*.68,y:s.y+(ctr[1]-s.y)*.68,key:s.key}
    });
    for(var i=0;i<sites.length;i++){
      var poly=voronoiOf(sites,i,bounds),ctr=centroid(poly),tp=terrainAt(ctr[0],ctr[1]);
      var cell={poly:poly,ctr:ctr,gi:i,region:0,idx:i,owner:0,type:tp,troops:0,realm:0,exp:0,bank:0,pop:0,breakFx:0};
      buildCurves(cell);allCells.push(cell)
    }
    for(var i=0;i<9;i++)regions.push({idx:i,r:Math.floor(i/3),c:i%3,name:REGION_NAMES[i],ids:[],enemies:1+Math.floor(i/3),cx:0,cy:0});
    allCells.forEach(function(cell){
      var rr=Math.max(0,Math.min(2,Math.floor((cell.ctr[1]-88)/(H-146)*3)));
      var cc=Math.max(0,Math.min(2,Math.floor(cell.ctr[0]/W*3)));
      var idx=rr*3+cc;cell.region=idx;regions[idx].ids.push(cell.gi)
    });
    regions.forEach(function(r){var sx=0,sy=0;r.ids.forEach(function(i){sx+=allCells[i].ctr[0];sy+=allCells[i].ctr[1]});r.cx=sx/r.ids.length;r.cy=sy/r.ids.length});
    allCells.forEach(function(a,i){
      for(var j=i+1;j<allCells.length;j++)if(adjG(i,j)){
        var b=allCells[j],cross=riverCross(a.ctr,b.ctr);
        if(cross&&!near(cross,fords,34)){blocked[i+'|'+j]=true;continue}
        if(a.type==='shanling'&&b.type==='shanling'&&!near([(a.ctr[0]+b.ctr[0])/2,(a.ctr[1]+b.ctr[1])/2],passes,52))blocked[i+'|'+j]=true
      }
    });
    regionCleared={};regionUnlocked={0:true};for(var i=1;i<9;i++)regionUnlocked[i]=false;
  }
  function startBattle(regionIdx){
    curRegion=regionIdx;gameOver=false;moving=[];particles=[];flashes={};sel=-1;enemyAcc=0;
    var grand=(VIEW==='grand');
    cells=grand?allCells.slice():regions[regionIdx].ids.map(function(i){return allCells[i]});
    cells.forEach(function(c){c.troops=2+Math.floor(Math.random()*5);c.realm=0;c.exp=0;c.bank=0;c.pop=0});
    var st=ROLE==='xianzi'?{t:18,r:2}:{t:26,r:1};
    if(grand){
      var own=regions[0].ids.slice(0,3);
      own.forEach(function(gi,i){var c=allCells[gi];c.owner=1;c.troops=st.t-i*3;c.realm=st.r;c.exp=0;c.bank=0});
      var step=Math.floor(allCells.length/6);
      for(var f=2;f<=6;f++){var base=(f-2)*step+Math.floor(step/2);
        for(var k=0;k<3;k++){var c=allCells[(base+k*11)%allCells.length];if(!c.owner){c.owner=f;c.troops=18+Math.floor(Math.random()*8);c.realm=1;c.exp=0;c.bank=0}}}
      cam={x:W/2,y:H/2,z:1};timeLeft=240000;
    }else{
      var nEnemies=regions[regionIdx].enemies;
      cells[0].owner=1;cells[1].owner=1;cells[2].owner=1;
      cells.forEach(function(c){if(c.owner===1){c.troops=st.t;c.realm=st.r}});
      var L=cells.length-1;
      cells[L].owner=2;cells[L].troops=ROLE==='xianzi'?20:18;cells[L].realm=1;
      if(nEnemies>=2){cells[L-1].owner=3;cells[L-1].troops=18;cells[L-1].realm=1}
      if(nEnemies>=3){var m=Math.max(3,Math.floor(L/2));cells[m].owner=4;cells[m].troops=16;cells[m].realm=1}
      if(nEnemies>=4){var m2=Math.max(3,Math.floor(L/3));cells[m2].owner=5;cells[m2].troops=16;cells[m2].realm=1}
      cam={x:regions[regionIdx].cx,y:regions[regionIdx].cy,z:2.05};timeLeft=100000;
    }
    VIEW=grand?'grand':'battle';clampCam();buildTexLayer();
    tip(grand?S('grandStart'):S('enter').replace('{n}',regions[regionIdx].name).replace('{c}',cells.length));
    /* 手机/平板点击进入战斗即进入沉浸全屏；桌面保留右下角按钮手动切换 */
    if((VIEW==='battle'||VIEW==='grand')&&!isFull()&&window.matchMedia&&matchMedia('(pointer: coarse)').matches)enterFull();
  }
  function unlockNeighbors(idx){var r=Math.floor(idx/3),c=idx%3;
    [[r-1,c],[r+1,c],[r,c-1],[r,c+1]].forEach(function(p){if(p[0]>=0&&p[0]<3&&p[1]>=0&&p[1]<3)regionUnlocked[p[0]*3+p[1]]=true})}

  function buildTex(){
    Object.keys(TERRAIN).forEach(function(k){var c2=document.createElement('canvas');c2.width=120;c2.height=120;var c=c2.getContext('2d');c.globalAlpha=.5;
      if(k==='lingtian'){c.strokeStyle='#7c9166';c.lineWidth=1.6;for(var i=0;i<26;i++){var x=Math.random()*120,y=Math.random()*120;c.beginPath();c.moveTo(x,y+6);c.lineTo(x+(Math.random()-.5)*5,y-4);c.stroke()}}
      else if(k==='mijing'){c.fillStyle='#4c7044';for(var i=0;i<15;i++){var x=Math.random()*120,y=Math.random()*120;c.beginPath();c.moveTo(x,y+7);c.lineTo(x-4,y-4);c.lineTo(x+4,y-4);c.closePath();c.fill()}}
      else if(k==='shanling'){c.strokeStyle='#7d6a52';c.lineWidth=2;for(var i=0;i<9;i++){var x=Math.random()*120,y=Math.random()*120;c.beginPath();c.moveTo(x-10,y+8);c.lineTo(x,y-10);c.lineTo(x+10,y+8);c.stroke()}}
      else if(k==='guanai'){c.strokeStyle='#8a6a48';c.lineWidth=3;for(var i=0;i<3;i++){var x=20+i*38;c.strokeRect(x,42,32,36)}}
      else if(k==='dukou'){c.strokeStyle='#4e7fa0';c.lineWidth=2;for(var i=0;i<4;i++){c.beginPath();c.moveTo(8,20+i*24);c.quadraticCurveTo(60,34+i*24,112,20+i*24);c.stroke()}}
      else if(k==='lingmai'){c.strokeStyle='#c9a227';c.lineWidth=2.4;for(var i=0;i<7;i++){var x=Math.random()*120,y=Math.random()*120;c.beginPath();c.moveTo(x-8,y+8);c.lineTo(x,y-6);c.lineTo(x+8,y+8);c.stroke()}}
      else if(k==='dongfu'){c.fillStyle='#9a8870';for(var y=0;y<120;y+=15)for(var x=(y/15%2)*10;x<120;x+=20)c.fillRect(x,y,17,12)}
      else if(k==='chuansong'){c.strokeStyle='#8a7a9c';c.lineWidth=2;for(var i=0;i<4;i++){c.beginPath();c.arc(60,60,14+i*13,0,6.283);c.stroke()}}
      tex[k]=c2})
  }
  function buildTexLayer(){
    texLayer=document.createElement('canvas');texLayer.width=W;texLayer.height=H;var c=texLayer.getContext('2d');
    cells.forEach(function(cell){c.save();pathCell(c,cell);c.clip();var pat=c.createPattern(tex[cell.type],'repeat');c.fillStyle=pat;c.fillRect(0,0,W,H);c.restore()});
    staticLayer=document.createElement('canvas');staticLayer.width=W;staticLayer.height=H;var s=staticLayer.getContext('2d');
    s.drawImage(paper,0,0);s.drawImage(terrainLayer,0,0);s.drawImage(texLayer,0,0);
    s.globalAlpha=.14;s.drawImage(terrainLayer,0,0);s.globalAlpha=1;
    cells.forEach(function(cell){pathCell(s,cell);
      s.strokeStyle='rgba(47,42,36,.25)';s.lineWidth=5;s.stroke();
      s.strokeStyle='rgba(70,58,42,.45)';s.lineWidth=1.4;s.stroke()})
  }
  function buildTerrainLayer(){
    terrainLayer=document.createElement('canvas');terrainLayer.width=W;terrainLayer.height=H;var c=terrainLayer.getContext('2d');
    for(var y=36;y<H;y+=13)for(var x=12;x<W;x+=13){
      var jx=x+(Math.random()-.5)*15,jy=y+(Math.random()-.5)*15,m=forestMask(jx,jy),e=elevAt(jx,jy);
      var rx=11+Math.random()*11,ry=9+Math.random()*9;
      if(m>.54&&e<.64){var a=Math.min(.44,(m-.54)*2.3);c.fillStyle='rgba(70,104,64,'+a.toFixed(2)+')';c.beginPath();c.ellipse(jx,jy,rx,ry,Math.random()*3,0,6.283);c.fill()}
      if(e>.56){var a2=Math.min(.48,(e-.56)*3.2);c.fillStyle='rgba(112,92,66,'+a2.toFixed(2)+')';c.beginPath();c.ellipse(jx,jy,rx*1.15,ry*1.1,Math.random()*3,0,6.283);c.fill()}
    }
    c.fillStyle='rgba(44,72,42,.55)';
    for(var i=0;i<1100;i++){var x=Math.random()*W,y=Math.random()*H;if(forestMask(x,y)>.57&&elevAt(x,y)<.62){c.beginPath();c.arc(x,y,2.1,0,6.283);c.fill()}}
    c.strokeStyle='rgba(94,72,48,.30)';c.lineWidth=1.4;
    for(var x=20;x<W;x+=8){var ry=ridgeY(x);c.beginPath();c.moveTo(x,ry-30);c.lineTo(x+6,ry+30);c.stroke()}
    rivers.forEach(function(r){
      c.lineCap='round';c.lineJoin='round';
      function stroke(){c.beginPath();c.moveTo(r[0][0],r[0][1]);for(var i=1;i<r.length;i++)c.lineTo(r[i][0],r[i][1]);c.stroke()}
      c.strokeStyle='rgba(66,94,116,.30)';c.lineWidth=30;stroke();
      c.strokeStyle='rgba(92,137,171,.62)';c.lineWidth=16;stroke();
      c.strokeStyle='rgba(206,228,236,.48)';c.lineWidth=4;stroke()
    });
    fords.forEach(function(p){c.fillStyle='rgba(246,222,166,.85)';c.beginPath();c.arc(p[0],p[1],5.5,0,6.283);c.fill();
      c.strokeStyle='rgba(90,70,40,.55)';c.lineWidth=1.5;c.stroke()});
    passes.forEach(function(p){c.strokeStyle='rgba(246,222,166,.85)';c.lineWidth=2.4;c.beginPath();c.arc(p[0],p[1],9,0,6.283);c.stroke()})
  }
  function buildPaper(){
    paper=document.createElement('canvas');paper.width=W;paper.height=H;var c=paper.getContext('2d');
    var g=c.createRadialGradient(W/2,H/2,100,W/2,H/2,H*.8);g.addColorStop(0,'#efe9d6');g.addColorStop(.5,'#e4dbc2');g.addColorStop(1,'#cbbfa2');
    c.fillStyle=g;c.fillRect(0,0,W,H);var img=c.getImageData(0,0,W,H),d=img.data;
    for(var i=0;i<d.length;i+=4){var n=(Math.random()-.5)*16;d[i]+=n;d[i+1]+=n*.9;d[i+2]+=n*.75}c.putImageData(img,0,0);
    var vg=c.createRadialGradient(W/2,H/2,H*.35,W/2,H/2,H*.8);vg.addColorStop(0,'rgba(70,60,45,0)');vg.addColorStop(1,'rgba(70,60,45,.26)');
    c.fillStyle=vg;c.fillRect(0,0,W,H)
  }

  function panel(x,y,w,h){ctx.fillStyle='rgba(47,42,36,.9)';ctx.strokeStyle='rgba(201,162,39,.55)';ctx.lineWidth=1.5;
    ctx.beginPath();ctx.roundRect?ctx.roundRect(x,y,w,h,12):ctx.rect(x,y,w,h);ctx.fill();ctx.stroke()}
  function txt(s,x,y,size,col,align){ctx.font=size+'px "Songti SC","SimSun",serif';ctx.fillStyle=col||'#f0e4c8';ctx.textAlign=align||'center';ctx.fillText(s,x,y)}
  function inRect(x,y,r){return x>=r.x&&x<=r.x+r.w&&y>=r.y&&y<=r.y+r.h}
  function drawHudButtons(){
    [[sndBtn,audio.muted?S('soundOff'):S('soundOn')],
     [fullBtn,isFull()?'⤢ '+S('exitFullscreen'):'⛶ '+S('fullscreen')]].forEach(function(b){
      ctx.fillStyle='rgba(47,42,36,.9)';ctx.strokeStyle='rgba(201,162,39,.65)';ctx.lineWidth=1.5;
      ctx.beginPath();ctx.roundRect?ctx.roundRect(b[0].x,b[0].y,b[0].w,b[0].h,9):ctx.rect(b[0].x,b[0].y,b[0].w,b[0].h);ctx.fill();ctx.stroke();
      txt(b[1],b[0].x+b[0].w/2,b[0].y+24,13,'#f0e4c8')
    })
  }
  function drawRole(){
    ctx.drawImage(paper,0,0);panel(60,180,600,900);
    txt(S('gameTitle'),W/2,300,42,'#f0e4c8');txt(S('gameSub'),W/2,356,26,GOLD);txt(S('pickHint'),W/2,414,16,'#a89e88');
    panel(90,470,240,380);txt(S('roleXianzi'),210,540,26,'#f0e4c8');
    txt(S('xianziA'),210,600,15,'#a9c9b9');txt(S('xianziB'),210,634,15,'#a9c9b9');
    txt(S('xianziC'),210,668,14,'#8e846f');txt(S('xianziD'),210,698,14,'#8e846f');
    ctx.fillStyle='rgba(106,138,122,.25)';ctx.beginPath();ctx.arc(210,780,44,0,6.283);ctx.fill();txt(S('xian'),210,790,34,'#c9e0d4');
    panel(390,470,240,380);txt(S('roleXiushi'),510,540,26,'#f0e4c8');
    txt(S('xiushiA'),510,600,15,'#e0c266');txt(S('xiushiB'),510,634,15,'#e0c266');
    txt(S('xiushiC'),510,668,14,'#8e846f');txt(S('xiushiD'),510,698,14,'#8e846f');
    ctx.fillStyle='rgba(184,134,11,.22)';ctx.beginPath();ctx.arc(510,780,44,0,6.283);ctx.fill();txt(S('xiu'),510,790,34,'#e8d49a');
    txt(S('clickPick'),W/2,940,16,GOLD);txt(S('slogan'),W/2,1010,12,'#8e846f')
  }
  function drawWorld(){
    ctx.drawImage(paper,0,0);panel(40,150,640,1000);
    txt(S('worldTitle'),W/2,210,26,'#f0e4c8');
    txt(S('clearedFmt').replace('{a}',Object.keys(regionCleared).filter(function(k){return regionCleared[k]}).length),W/2,246,13,GOLD);
    var bx=90,by=290,bw=170,bh=170,gap=16;
    for(var i=0;i<9;i++){
      var r=Math.floor(i/3),c=i%3,x=bx+c*(bw+gap),y=by+r*(bh+gap),cleared=regionCleared[i],unlocked=regionUnlocked[i];
      ctx.fillStyle=cleared?'rgba(46,139,139,.35)':(unlocked?'rgba(201,162,39,.22)':'rgba(80,72,60,.18)');
      ctx.strokeStyle=cleared?'#2e8b8b':(unlocked?GOLD:'rgba(90,80,60,.4)');ctx.lineWidth=unlocked?2:1;
      ctx.fillRect(x,y,bw,bh);ctx.strokeRect(x,y,bw,bh);
      txt(REGION_NAMES[i],x+bw/2,y+50,15,unlocked?'#f0e4c8':'#8e846f');
      txt(cleared?S('stateDone'):(unlocked?S('stateOpen'):S('stateLock')),x+bw/2,y+86,12,cleared?'#7fc4c0':(unlocked?GOLD:'#8e846f'));
      txt(cleared?'★ ★ ★':(regions[i].ids.length+' '+S('outposts')),x+bw/2,y+120,11,'#a89e88');
      var ids=regions[i].ids;
      for(var k=0;k<ids.length;k++){var ce=allCells[ids[k]],cx=x+16+(k%6)*25,cy=y+134+Math.floor(k/6)*10;
        ctx.fillStyle=ce.owner?'#2e8b8b':'rgba(90,80,60,.3)';ctx.fillRect(cx,cy,5,4)}
    }
    var all=Object.keys(regionCleared).filter(function(k){return regionCleared[k]}).length>=9;
    txt(all?S('allDone'):S('stepByStep'),W/2,1090,14,all?GOLD:'#a89e88');
    if(all){ctx.fillStyle='rgba(201,162,39,.3)';ctx.fillRect(180,1110,360,50);txt(S('startGrand'),W/2,1142,17,'#f0e4c8')}
  }
  function drawRealmIcon(c,cell,x,y){var lv=cell.realm;c.save();c.translate(x,y);
    if(lv>=4){c.strokeStyle='#d4a017';c.lineWidth=2;c.shadowColor='#d4a017';c.shadowBlur=12;c.beginPath();c.arc(0,0,13,0,6.283);c.stroke();c.shadowBlur=0;
      for(var i=0;i<3;i++){var a=i*2.094;c.beginPath();c.moveTo(0,0);c.lineTo(Math.cos(a)*11,Math.sin(a)*11);c.stroke()}}
    else if(lv===3){c.strokeStyle='#a64dba';c.lineWidth=2;c.beginPath();c.arc(0,0,11,0,6.283);c.stroke();c.fillStyle='#a64dba';c.beginPath();c.arc(0,0,4,0,6.283);c.fill()}
    else if(lv===2){c.fillStyle='#4a9d7a';c.beginPath();c.moveTo(0,-11);c.lineTo(9,8);c.lineTo(-9,8);c.closePath();c.fill()}
    else{c.fillStyle='#8a8a8a';c.beginPath();c.arc(0,0,7,0,6.283);c.fill()}c.restore()}
  function drawCell(c,cell,idx){
    pathCell(c,cell);
    c.fillStyle=cell.owner?(cell.owner===1?'rgba(46,139,139,.17)':'rgba(163,38,38,.14)'):'rgba(120,108,86,.06)';c.fill();
    var f=FACTIONS[cell.owner-1],col=f?f.c:null;
    if(cell.owner){c.strokeStyle=col;c.lineWidth=3.2;c.globalAlpha=.95;c.stroke();c.globalAlpha=1}
    if(idx===sel){c.save();c.strokeStyle='#f0d78a';c.lineWidth=4.5;c.shadowColor='#f0d78a';c.shadowBlur=20;c.stroke();c.restore()}
    var x=cell.ctr[0],y=cell.ctr[1],small=cam.z<1.35,isTarget=idx===dragTo;
    /* 中心据点：每个地块都有明确的可攻击目标点 */
    var nr=small?5:6.5;
    c.save();
    c.fillStyle=col||'rgba(92,80,60,.85)';c.strokeStyle='#fff4d4';c.lineWidth=1.4;
    c.beginPath();c.arc(x,y,nr,0,6.283);c.fill();c.stroke();
    if(cell.owner){c.globalAlpha=.32;c.strokeStyle=col;c.lineWidth=2;
      c.beginPath();c.arc(x,y,nr+5+Math.sin(lastTs/280)*1.4,0,6.283);c.stroke();c.globalAlpha=1}
    if(isTarget){c.globalAlpha=.95;c.strokeStyle='#fff4d4';c.lineWidth=2.6;
      c.beginPath();c.arc(x,y,nr+10,0,6.283);c.stroke();c.globalAlpha=1}
    c.restore();
    if(!small&&cell.owner)drawRealmIcon(c,cell,x,y-34);
    var label=String(Math.floor(cell.troops));
    c.font='bold '+(small?18:25)+'px "Songti SC","SimSun",serif';c.textAlign='center';c.textBaseline='middle';
    c.save();c.translate(x,y+(small?16:30));c.scale(1+.3*(cell.pop||0),1+.3*(cell.pop||0));
    if(col){c.lineWidth=4;c.strokeStyle='rgba(238,228,204,.88)';c.strokeText(label,0,0)}
    c.fillStyle=col?'#f6ecd2':'#3a3125';c.fillText(label,0,0);c.restore();
    if(!small){
      var special=cell.type==='dukou'||cell.type==='guanai'||cell.type==='lingmai'||cell.type==='chuansong';
      if(cell.owner||special){
        var en = Arcade.i18n && Arcade.i18n.getLang && Arcade.i18n.getLang() === 'en';
        c.font=(en?'10px':'11px')+' "Songti SC","SimSun",serif';
        /* 英文文案较长：仅显示地形名，避免溢出地块 */
        var ti=Object.keys(TERRAIN).indexOf(cell.type);
        var tl=en?(TERRAIN_SHORT_EN[ti]||TERRAIN[cell.type].n):((cell.owner?REALMS[cell.realm].n+' · ':'')+TERRAIN[cell.type].n);
        if(col){c.lineWidth=1;c.strokeStyle='rgba(40,30,18,.55)';c.strokeText(tl,x,y+50)}
        c.fillStyle=col?'#fff6dc':'rgba(60,50,38,.95)';c.fillText(tl,x,y+50)
      }
      if(cell.owner){var bw=46;c.fillStyle='rgba(40,30,18,.3)';c.fillRect(x-bw/2,y+60,bw,4);c.fillStyle=cell.realm>=4?'#d4a017':'#8fbfae';c.fillRect(x-bw/2,y+60,bw*cell.exp,4)}
    }
    var fl=flashes[idx];if(fl&&fl>0){c.save();c.globalAlpha=fl*.7;c.strokeStyle='#fff4d4';c.lineWidth=3;c.beginPath();c.arc(x,y,(1-fl)*100+18,0,6.283);c.stroke();c.restore()}
  }
  function s2w(x,y){return[(x-W/2)/cam.z+cam.x,(y-H/2)/cam.z+cam.y]}
  function clampCam(){var hx=W/(2*cam.z),hy=H/(2*cam.z);
    cam.x=Math.max(hx,Math.min(W-hx,cam.x));cam.y=Math.max(hy,Math.min(H-hy,cam.y))}
  function drawBattle(){
    ctx.save();ctx.translate(W/2,H/2);ctx.scale(cam.z,cam.z);ctx.translate(-cam.x,-cam.y);
    ctx.drawImage(staticLayer||paper,0,0);
    if(drag&&sel>=0){ctx.save();ctx.strokeStyle='#f0d78a';ctx.lineWidth=3;ctx.setLineDash([10,8]);ctx.globalAlpha=.85;
      ctx.beginPath();ctx.moveTo(cells[sel].ctr[0],cells[sel].ctr[1]);ctx.lineTo(mx,my);ctx.stroke();ctx.setLineDash([]);
      if(dragTo>=0&&dragTo!==sel){ctx.strokeStyle='#fff4d4';ctx.lineWidth=4;ctx.globalAlpha=.9;ctx.beginPath();
        ctx.moveTo(cells[sel].ctr[0],cells[sel].ctr[1]);ctx.lineTo(cells[dragTo].ctr[0],cells[dragTo].ctr[1]);ctx.stroke()}ctx.restore()}
    for(var i=0;i<cells.length;i++){if(cells[i].pop>0)cells[i].pop=Math.max(0,cells[i].pop-.06);drawCell(ctx,cells[i],i)}
    /* 空中行军：弧线轨迹 + 云气拖尾 + 飞剑弟子编队，地面保留淡影 */
    moving.forEach(function(g){
      var a=cells[g.from].ctr,b=cells[g.to].ctr,col=FACTIONS[g.owner-1].c,light=FACTIONS[g.owner-1].light;
      var p=g.progress,arc=Math.min(96,34+Math.hypot(b[0]-a[0],b[1]-a[1])*.28);
      function fp(t){return[a[0]+(b[0]-a[0])*t,a[1]+(b[1]-a[1])*t-Math.sin(t*Math.PI)*arc]}
      var gx=a[0]+(b[0]-a[0])*p,gy=a[1]+(b[1]-a[1])*p;
      ctx.save();ctx.globalAlpha=.20*(1-Math.sin(p*Math.PI)*.5);ctx.fillStyle='#1c160f';
      ctx.beginPath();ctx.ellipse(gx,gy,14,5,0,0,6.283);ctx.fill();ctx.restore();
      ctx.save();ctx.lineCap='round';ctx.lineJoin='round';ctx.beginPath();
      var t0=Math.max(0,p-.26),q=fp(t0);ctx.moveTo(q[0],q[1]);
      for(var t=t0+.04;t<p;t+=.04){q=fp(t);ctx.lineTo(q[0],q[1])}
      q=fp(p);ctx.lineTo(q[0],q[1]);
      ctx.strokeStyle=col;ctx.globalAlpha=.34;ctx.lineWidth=8;ctx.stroke();
      ctx.strokeStyle='#fff4d4';ctx.globalAlpha=.75;ctx.lineWidth=2;ctx.stroke();ctx.restore();
      var head=fp(p),n=Math.max(2,Math.min(6,Math.ceil(g.count/12)));
      ctx.save();var halo=ctx.createRadialGradient(head[0],head[1],2,head[0],head[1],32);
      halo.addColorStop(0,col);halo.addColorStop(1,'rgba(0,0,0,0)');
      ctx.globalAlpha=.32;ctx.fillStyle=halo;ctx.beginPath();ctx.arc(head[0],head[1],32,0,6.283);ctx.fill();ctx.restore();
      ctx.save();ctx.globalAlpha=.85;ctx.fillStyle=col;
      ctx.beginPath();ctx.moveTo(head[0]-14,head[1]-2);ctx.lineTo(head[0]-30,head[1]-8);
      ctx.lineTo(head[0]-26,head[1]+4);ctx.closePath();ctx.fill();ctx.restore();
      for(var k=0;k<n;k++){
        var off=(k-(n-1)/2)*10,bob=Math.sin(p*22+k*1.4)*3.6,px=head[0]+off*.6,py=head[1]+off*.24+bob;
        ctx.save();ctx.globalAlpha=.97;ctx.fillStyle=col;ctx.strokeStyle='#fff4d4';ctx.lineWidth=1.2;
        ctx.beginPath();ctx.moveTo(px,py-11);ctx.lineTo(px+4.5,py+4);ctx.lineTo(px-4.5,py+4);ctx.closePath();ctx.fill();ctx.stroke();
        ctx.strokeStyle=light;ctx.lineWidth=1.6;ctx.beginPath();ctx.moveTo(px+4,py-5);ctx.lineTo(px+14,py-13);ctx.stroke();ctx.restore()}
      ctx.save();ctx.globalAlpha=.42;ctx.fillStyle='#fff8e6';
      for(var k2=0;k2<3;k2++){var tt=Math.max(0,p-.08-k2*.05),cp=fp(tt);
        ctx.beginPath();ctx.arc(cp[0]+Math.sin(k2*2+p*9)*6,cp[1]+Math.cos(k2*2+p*7)*4,4.4-k2*.8,0,6.283);ctx.fill()}
      ctx.restore();
      ctx.font='bold 18px ui-monospace,monospace';ctx.textAlign='center';ctx.fillStyle='#fff4d4';
      ctx.shadowColor='rgba(30,24,16,.9)';ctx.shadowBlur=6;ctx.fillText(Math.ceil(g.count),head[0],head[1]-24);ctx.shadowBlur=0;
    });
    ctx.restore();
    ctx.fillStyle='rgba(47,42,36,.82)';ctx.fillRect(0,0,W,72);
    txt((VIEW==='grand'?S('grandTitle'):S('z'+curRegion))+' · '+cells.length+' '+S('outposts'),20,42,18,'#f0e4c8','left');
    var s=Math.max(0,Math.floor(timeLeft/1000));txt(String(Math.floor(s/60)).padStart(2,'0')+':'+String(s%60).padStart(2,'0'),W-20,42,18,GOLD,'right');
    [[W-118,'−'],[W-78,'＋'],[W-38,'⊙']].forEach(function(b){ctx.fillStyle='rgba(47,42,36,.85)';ctx.strokeStyle='rgba(201,162,39,.6)';ctx.lineWidth=1.5;
      ctx.beginPath();ctx.roundRect?ctx.roundRect(b[0],80,34,34,7):ctx.rect(b[0],80,34,34);ctx.fill();ctx.stroke();txt(b[1],b[0]+17,104,19,'#f0e4c8')});
    ctx.fillStyle='rgba(47,42,36,.82)';ctx.fillRect(0,H-52,W,52);
    txt(S('battleHint').replace('{z}',cam.z.toFixed(1)),18,H-20,11.5,'#f0e4c8','left')
  }
  function draw(){ctx.clearRect(0,0,W,H);if(VIEW==='role')drawRole();else if(VIEW==='world')drawWorld();else drawBattle();drawHudButtons()}
  function update(dt){
    if(VIEW!=='battle'&&VIEW!=='grand')return;if(gameOver)return;
    timeLeft-=dt;if(timeLeft<=0){gameOver=true;tip(S('timeUp'));return}
    for(var i=0;i<cells.length;i++){var ce=cells[i];if(!ce.owner)continue;
      var prod=TERRAIN[ce.type].p*(1+ce.realm*.18);ce.bank+=prod*dt/900;
      while(ce.bank>=1&&ce.troops<99){ce.bank-=1;ce.troops++;ce.pop=1;
        if(Math.random()<.25)particles.push({x:ce.ctr[0]+(Math.random()-.5)*30,y:ce.ctr[1]+30,r:2.4,color:FACTIONS[ce.owner-1].light,life:1,vy:-.4})}
      ce.exp+=dt/26000*(1+TERRAIN[ce.type].p*.25+(ROLE==='xianzi'?.25:0));
      if(ce.exp>=1&&ce.realm<4){ce.exp=0;ce.realm++;ce.breakFx=1;
        if(ce.owner===1){tip(REALMS[ce.realm].n+' '+S('breakthrough'));sfx('break')}}
      if(ce.realm>=4)ce.exp=1}
    var rm=[];moving.forEach(function(g,idx){var spd=.00055*TERRAIN[cells[g.from].type].s;
      g.progress+=dt*spd;if(g.progress>=1){var t=cells[g.to],def=Math.max(0,TERRAIN[t.type].d);
        var atk=g.count*REALMS[g.realm].m*(1-def*.35),dfn=power(t);
        if(t.owner===g.owner)t.troops=Math.min(99,t.troops+g.count);
        else if(atk>dfn){t.owner=g.owner;t.troops=Math.max(1,g.count-Math.floor(g.count*dfn/atk*.6));
          t.realm=Math.max(0,g.realm-1);t.exp=0;t.bank=0;flashes[g.to]=1;
          if(g.owner===1&&lastTs-lastCaptureSfx>240){lastCaptureSfx=lastTs;sfx('capture')}}
        else t.troops=Math.max(0,Math.floor(t.troops-dfn*.35/REALMS[t.realm].m));
        for(var q=0;q<7;q++)particles.push({x:t.ctr[0]+(Math.random()-.5)*28,y:t.ctr[1]+(Math.random()-.5)*28,
          r:2.6,color:FACTIONS[g.owner-1].light,life:1,vy:-.6});rm.push(idx)}});
    for(var i=rm.length-1;i>=0;i--)moving.splice(rm[i],1);
    particles=particles.filter(function(p){p.life-=dt*.0012;p.y+=p.vy;return p.life>0});
    for(var k in flashes){flashes[k]-=dt*.0016;if(flashes[k]<=0)delete flashes[k]}
    enemyAcc+=dt;if(enemyAcc>1700){enemyAcc=0;
      var nf=[];cells.forEach(function(c){if(c.owner>1&&nf.indexOf(c.owner)<0)nf.push(c.owner)});nf.forEach(ai)}
    var mine=cells.some(function(c){return c.owner===1}),foe=cells.some(function(c){return c.owner>1});
    if(mine&&!foe){gameOver=true;tip(S('regionWon'));sfx('win');
      if(VIEW==='battle'){regionCleared[curRegion]=true;unlockNeighbors(curRegion);setTimeout(function(){VIEW='world'},1400)}
      else setTimeout(function(){VIEW='world';tip(S('allWon'))},1400)}
    if(!mine){gameOver=true;tip(S('lost'));sfx('lose');setTimeout(function(){VIEW='world'},1400)}
  }
  function ai(f){var mine=[],oth=[];for(var i=0;i<cells.length;i++){if(cells[i].owner===f)mine.push(i);else oth.push(i)}
    if(!mine.length||!oth.length)return;mine.sort(function(a,b){return power(cells[b])-power(cells[a])});var src=mine[0];
    var cand=oth.filter(function(j){return canLink(src,j)});if(!cand.length)return;
    cand.sort(function(a,b){return TERRAIN[cells[b].type].p-TERRAIN[cells[a].type].p});
    var d=cand[0],n=cells[src].troops;if(n>2&&power(cells[src])>power(cells[d])*1.1)send(src,d,n,f)}
  function send(f,t,n,o){if(f===t||n<1)return;n=Math.min(n,cells[f].troops);cells[f].troops-=n;
    cells[f].pop=1;moving.push({from:f,to:t,count:n,owner:o,realm:cells[f].realm,progress:0})}
  function pos(e){var r=cv.getBoundingClientRect(),t=e.touches?e.touches[0]:e;return[(t.clientX-r.left)/r.width*W,(t.clientY-r.top)/r.height*H]}
  function hitBattle(p){for(var i=0;i<cells.length;i++)if(inPoly(p,cells[i].poly))return i;return -1}
  function onDown(e){e.preventDefault();audioReady();audioResume();
    var p=pos(e),x=p[0],y=p[1];
    if(inRect(x,y,sndBtn)){toggleSound();return}
    if(inRect(x,y,fullBtn)){toggleFull();return}
    if(VIEW==='role'){if(x>90&&x<330&&y>470&&y<850){ROLE='xianzi';VIEW='world';tip(S('pickXianzi'));sfx('select')}
      else if(x>390&&x<630&&y>470&&y<850){ROLE='xiushi';VIEW='world';tip(S('pickXiushi'));sfx('select')}return}
    if(VIEW==='world'){
      var bx=90,by=290,bw=170,bh=170,gap=16;
      for(var i=0;i<9;i++){var r=Math.floor(i/3),c=i%3,px=bx+c*(bw+gap),py=by+r*(bh+gap);
        if(x>=px&&x<=px+bw&&y>=py&&y<=py+bh){
          var all=Object.keys(regionCleared).filter(function(k){return regionCleared[k]}).length>=9;
          if(all&&y>1110&&y<1160){VIEW='grand';startBattle(0);sfx('select');return}
          if(regionUnlocked[i]&&!regionCleared[i]){startBattle(i);sfx('select')}
          else if(regionCleared[i]){tip(S('replay'));sfx('select')}
          else{tip(S('locked'));sfx('block')}return}}
      return}
    if(VIEW==='battle'||VIEW==='grand'){
      if(gameOver)return;
      if(y>=80&&y<=114){if(x>=W-118&&x<W-84){cam.z=Math.max(.7,cam.z-.2);clampCam();sfx('tick');return}
        if(x>=W-78&&x<W-44){cam.z=Math.min(2.6,cam.z+.2);clampCam();sfx('tick');return}
        if(x>=W-38){cam=VIEW==='grand'?{x:W/2,y:H/2,z:1}:{x:regions[curRegion].cx,y:regions[curRegion].cy,z:2.05};clampCam();sfx('tick');return}}
      var wp=s2w(x,y),i=hitBattle(wp);
      if(i>=0&&cells[i].owner===1){sel=i;drag=true;mx=wp[0];my=wp[1];tip(S('selected').replace('{r}',REALMS[cells[i].realm].n));sfx('select')}
      else if(i>=0){tip(S('needOwn'));sfx('block')}
      else{panning=true;panLast=[x,y]}
    }
  }
  function onMove(e){if(!drag&&!panning)return;e.preventDefault();var p=pos(e),x=p[0],y=p[1];
    if(panning&&panLast){cam.x-=(x-panLast[0])/cam.z;cam.y-=(y-panLast[1])/cam.z;clampCam();panLast=[x,y];return}
    var wp=s2w(x,y);mx=wp[0];my=wp[1];var i=hitBattle(wp);
    dragTo=(i>=0&&i!==sel&&canLink(sel,i))?i:-1;
    if(i>=0&&i!==sel){var link=sel>=0&&canLink(sel,i);
      bar((link?S('target'):S('blocked'))+': '+REALMS[cells[i].realm].n+' '+TERRAIN[cells[i].type].n+' '+S('troops')+Math.floor(cells[i].troops)+' '+S('power')+Math.round(power(cells[i])))}else bar('')}
  function onUp(e){if(!drag&&!panning)return;e.preventDefault();drag=false;panning=false;panLast=null;bar('');
    if(dragTo>=0&&sel>=0){var from=sel,n=cells[from].troops;
      if(n<2){tip(S('fewTroops'));sfx('block')}
      else{send(from,dragTo,n,1);flashes[from]=1;sel=-1;sfx('send');
        tip(S('sentAll').replace('{n}',n).replace('{r}',REALMS[cells[from].realm].n))}}dragTo=-1}
  cv.addEventListener('mousedown',onDown);cv.addEventListener('mousemove',onMove);window.addEventListener('mouseup',onUp);
  cv.addEventListener('touchstart',onDown,{passive:false});cv.addEventListener('touchmove',onMove,{passive:false});window.addEventListener('touchend',onUp);
  function bar(t){var b=$('lm-bar');b.textContent=t;b.className=t?'lingmai-bar on':''}
  function tip(t){var e=$('lm-tip');e.textContent=t;e.className='lingmai-tip on';clearTimeout(e._t);e._t=setTimeout(function(){e.className='lingmai-tip'},2400)}
  /* 沉浸全屏：优先用 Fullscreen API；Safari 等不支持时退回页面内沉浸层 */
  function isFull(){return !!(document.fullscreenElement||document.body.classList.contains('lm-immersive'))}
  function enterFull(){
    if(isFull())return;
    var frame=root.querySelector('.lingmai-frame');
    var active=!navigator.userActivation||navigator.userActivation.isActive;
    if(frame&&frame.requestFullscreen&&active){frame.requestFullscreen().catch(function(){document.body.classList.add('lm-immersive')})}
    else document.body.classList.add('lm-immersive')
  }
  function exitFull(){
    if(document.fullscreenElement&&document.exitFullscreen)document.exitFullscreen().catch(function(){});
    document.body.classList.remove('lm-immersive')
  }
  function toggleFull(){if(isFull())exitFull();else enterFull()}
  document.addEventListener('fullscreenchange',function(){if(!document.fullscreenElement)document.body.classList.remove('lm-immersive')});
  document.addEventListener('keydown',function(e){if(e.key==='Escape'&&document.body.classList.contains('lm-immersive'))exitFull()});
  function loop(ts){var dt=Math.min(60,ts-lastTs||16);lastTs=ts;update(dt);draw();requestAnimationFrame(loop)}

  /* 仅用于自动化验收，不影响正常玩家 */
  if(/[?&]qa=1/.test(location.search))window.__LM_QA={
    state:function(){return{view:VIEW,gameOver:gameOver,
      moving:moving.map(function(g){return{from:g.from,to:g.to,count:g.count,progress:g.progress}}),
      cells:cells.map(function(c,i){return{i:i,owner:c.owner,troops:c.troops,ctr:c.ctr.slice()}})}},
    dragSend:function(a,b){drag=true;sel=a;dragTo=b;onUp({preventDefault:function(){}})},
    full:isFull,toggleFull:toggleFull,
    audio:function(){return{muted:audio.muted,ctx:!!audio.ctx,state:audio.ctx?audio.ctx.state:'none'}},
    toggleSound:toggleSound
  };

  window.GAME_RESTART = function(){buildWorld();buildTerrainLayer();VIEW='role';ROLE=null;gameOver=false;tip(S('restarted'))};

  buildPaper();buildTex();buildWorld();buildTerrainLayer();requestAnimationFrame(loop);
  setTimeout(function(){tip(S('welcome'))},400);
})();
