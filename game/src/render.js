import { WIDTH, HEIGHT, HOLD_CAPACITY, MISSION_SECONDS, RESOURCE_TYPES } from './config.js';
import { drawRing, drawPlanetSurface } from './render/planets.js';
import { drawAnchorageStructure, drawRouteArchive } from './render/anchorage.js';

// The chart and every annotation share this transform; navigation uses its inverse.
export const CHART = { x: 44, y: 137, w: 908, h: 510, scale: 0.36 };
const OX = CHART.x + (CHART.w - WIDTH * CHART.scale) / 2;
const OY = CHART.y + (CHART.h - HEIGHT * CHART.scale) / 2;
export const worldToScreen = (x, y) => ({ x: OX + x * CHART.scale, y: OY + y * CHART.scale });
export const screenToWorld = (x, y) => ({ x: (x - OX) / CHART.scale, y: (y - OY) / CHART.scale });
const C = { ink: '#e4e8e8', muted: '#8190a6', dim: '#41516c', line: '#23354b', amber: '#f4c37c', cyan: '#5FE3C4', green: '#5FE3C4', panel: '#0a1322' };
const TAU = Math.PI * 2;
const hash = n => { const a = Math.sin(n * 127.1 + 311.7) * 43758.5453; return a - Math.floor(a); };
const STARS = Array.from({ length: 460 }, (_, i) => ({ x: hash(i + 3) * 1280, y: hash(i + 901) * 800, r: hash(i + 300) > .94 ? 1.3 : .4 + hash(i + 110) * .65, a: .15 + hash(i + 910) * .65, layer: hash(i + 71) }));

function text(ctx, value, x, y, size = 12, color = C.ink, align = 'left', font = 'monospace') {
  ctx.fillStyle = color;
  ctx.font = `${size >= 28 ? '500 ' : ''}${size}px ${font}`;
  ctx.textAlign = align;
  ctx.textBaseline = 'alphabetic';
  ctx.fillText(String(value), x, y);
}
function tracked(ctx, value, x, y, size = 11, color = C.muted, spacing = 2) {
  ctx.fillStyle = color;
  ctx.font = `${size}px monospace`;
  ctx.textAlign = 'left';
  for (const ch of String(value)) { ctx.fillText(ch, x, y); x += ctx.measureText(ch).width + spacing; }
}
function line(ctx, x1, y1, x2, y2, color = C.line, width = 1) {
  ctx.strokeStyle = color; ctx.lineWidth = width; ctx.beginPath(); ctx.moveTo(x1, y1); ctx.lineTo(x2, y2); ctx.stroke();
}
function circle(ctx, x, y, r, color, width = 1) {
  ctx.strokeStyle = color; ctx.lineWidth = width; ctx.beginPath(); ctx.arc(x, y, r, 0, TAU); ctx.stroke();
}
function panel(ctx, x, y, w, h) {
  ctx.fillStyle = 'rgba(8,17,31,.91)'; ctx.fillRect(x, y, w, h);
  ctx.strokeStyle = '#5FE3C445'; ctx.lineWidth = 1; ctx.strokeRect(x + .5, y + .5, w, h);
  line(ctx, x, y, x + 22, y, C.cyan); line(ctx, x, y, x, y + 10, C.cyan);
}
function wrap(ctx, value, x, y, width, size = 12, color = C.ink, lineHeight = 18, maxLines = 4) {
  ctx.font = `${size}px monospace`;
  const words = String(value ?? '').split(' ');
  let current = '', lines = 0;
  for (const word of words) {
    const trial = current ? `${current} ${word}` : word;
    if (ctx.measureText(trial).width > width && current) {
      text(ctx, current, x, y, size, color); y += lineHeight; current = word;
      if (++lines >= maxLines) return y;
    } else current = trial;
  }
  if (current && lines < maxLines) { text(ctx, current, x, y, size, color); y += lineHeight; }
  return y;
}
function clock(seconds) { const v = Math.max(0, Math.ceil(seconds)); return `${String(Math.floor(v / 60)).padStart(2, '0')}:${String(v % 60).padStart(2, '0')}`; }
function elapsed(seconds) { const v = Math.max(0, Math.floor(seconds)); return `${String(Math.floor(v / 60)).padStart(2, '0')}:${String(v % 60).padStart(2, '0')}`; }
function cargoCount(world) { return Object.values(world.cargo ?? {}).reduce((a, b) => a + b, 0); }
function resource(id) { return RESOURCE_TYPES.find(r => r.id === id) ?? { name: id, short: id, color: C.amber, value: 0 }; }

function drawBackground(ctx, world) {
  ctx.fillStyle = '#060b17'; ctx.fillRect(0, 0, 1280, 800);
  const veil = ctx.createRadialGradient(600, 370, 20, 600, 370, 660);
  veil.addColorStop(0, '#15182e'); veil.addColorStop(.5, '#0b1326'); veil.addColorStop(1, '#050a14');
  ctx.fillStyle = veil; ctx.fillRect(0, 0, 1280, 800);
  ctx.save(); ctx.beginPath(); ctx.rect(33, 119, 934, 541); ctx.clip();
  for (let i = 0; i < 9; i++) {
    const g = ctx.createRadialGradient(550 + i * 24, 380 - i * 19, 5, 550 + i * 24, 380 - i * 19, 205 + i * 12);
    g.addColorStop(0, `rgba(${i % 2 ? '74,45,111' : '28,68,99'},.055)`); g.addColorStop(1, 'rgba(12,15,32,0)');
    ctx.fillStyle = g; ctx.fillRect(80, 120, 870, 540);
  }
  const ship = world.ship;
  for (const s of STARS) {
    const x = ((s.x - (ship?.x ?? 0) * .006 * s.layer) % 1280 + 1280) % 1280;
    const y = ((s.y - (ship?.y ?? 0) * .006 * s.layer) % 800 + 800) % 800;
    const twinkle = .85 + .15 * Math.sin((world.time ?? 0) * .6 + s.x);
    ctx.globalAlpha = s.a * twinkle; ctx.fillStyle = s.layer > .8 ? '#9fb6ed' : '#c9d9e7';
    ctx.beginPath(); ctx.arc(x, y, s.r, 0, TAU); ctx.fill();
    if (s.r > 1.2) { line(ctx, x - 3, y, x + 3, y, '#7592be55'); line(ctx, x, y - 3, x, y + 3, '#7592be55'); }
  }
  ctx.restore(); ctx.globalAlpha = 1;
}

function drawChart(ctx, world) {
  line(ctx, 32, 118, 968, 118); line(ctx, 32, 660, 968, 660);
  line(ctx, 32, 118, 32, 660); line(ctx, 968, 118, 968, 660);
  ctx.save(); ctx.beginPath(); ctx.rect(33, 119, 934, 540); ctx.clip();
  ctx.lineWidth = .5;
  for (let x = OX; x < 967; x += 86.4) line(ctx, x, 119, x, 660, '#28365048', .5);
  for (let y = OY; y < 660; y += 84) line(ctx, 33, y, 967, y, '#28365048', .5);
  const center = worldToScreen(1200, 700);
  for (const r of [138, 262, 396]) {
    ctx.setLineDash([3, 9]); circle(ctx, center.x, center.y, r, '#63739a12');
  }
  ctx.setLineDash([]);
  // Quiet charted corridors connect places without prescribing the route.
  const route = [world.station, world.planets[0], world.planets[1], world.planets[2], world.planets[6], world.planets[3], world.planets[4], world.station];
  ctx.beginPath(); route.forEach((p, i) => { if (!p) return; const a = worldToScreen(p.x, p.y); i ? ctx.lineTo(a.x, a.y) : ctx.moveTo(a.x, a.y); });
  ctx.strokeStyle = '#7182ac24'; ctx.setLineDash([3, 7]); ctx.stroke(); ctx.setLineDash([]);
  ctx.restore();
  tracked(ctx, 'MERIDIAN REACH', 46, 140, 9, '#697c98', 1.6);
  text(ctx, 'SECTOR 01 / FIXED CHART', 954, 140, 9, '#697c98', 'right');
  for (let i = 0; i < 6; i++) text(ctx, String(i * 4).padStart(2, '0'), OX + i * 172.8, 651, 8, '#41516c');
  text(ctx, 'LY', 941, 651, 8, '#41516c');
  [[32,118],[968,118],[32,660],[968,660]].forEach(([x,y]) => { line(ctx,x-4,y,x+4,y,'#7f8ca6'); line(ctx,x,y-4,x,y+4,'#7f8ca6'); });
}


function drawPlanet(ctx, p, index, world, hover) {
  const {x,y} = worldToScreen(p.x,p.y), r = Math.max(23,(p.radius ?? 85)*CHART.scale);
  const color = p.color ?? C.cyan;
  const active = world.activePlanet?.id === p.id || hover?.id === p.id;
  const aura=ctx.createRadialGradient(x,y,r*.7,x,y,r*2.3);aura.addColorStop(0,`${color}20`);aura.addColorStop(1,`${color}00`);ctx.fillStyle=aura;ctx.fillRect(x-r*2.4,y-r*2.4,r*4.8,r*4.8);
  if(index===2) drawRing(ctx,x,y,r,'#a98bc688',-.55);
  if(index===6) drawRing(ctx,x,y,r,'#d89b665c',-.65,true);
  drawPlanetSurface(ctx,p,x,y,r,index);
  // Survey brackets frame the destination without obscuring its surface.
  const rr=r+10;
  ctx.strokeStyle=active?C.cyan:p.collected?'#5FE3C47c':'#7a8eaa45';ctx.lineWidth=active?1.4:.8;
  [[-1,-1],[1,-1],[-1,1],[1,1]].forEach(([a,b])=>{ctx.beginPath();ctx.moveTo(x+a*(rr-7),y+b*rr);ctx.lineTo(x+a*rr,y+b*rr);ctx.lineTo(x+a*rr,y+b*(rr-7));ctx.stroke();});
  if((p.scan ?? 0)>0&&!p.scanned) {
    circle(ctx,x,y,r+17,'#5FE3C425',3);
    ctx.beginPath();ctx.arc(x,y,r+17,-Math.PI/2,-Math.PI/2+TAU*p.scan);ctx.strokeStyle=C.cyan;ctx.lineWidth=3;ctx.stroke();
    const a=(world.time??0)*2.3;line(ctx,x,y,x+Math.cos(a)*(r+25),y+Math.sin(a)*(r+25),'#5FE3C465');
    text(ctx,`${Math.round(p.scan*100)}%`,x,y-r-25,11,C.cyan,'center');
  }
  const pingAge = p.discoveredAt == null ? 10 : world.time - p.discoveredAt;
  if (p.scanned && pingAge >= 0 && pingAge < 2.4) {
    ctx.save(); ctx.globalAlpha = 1 - pingAge / 2.4;
    circle(ctx, x, y, r + 18 + pingAge * 22, p.color, 1.2);
    circle(ctx, x, y, r + 12 + pingAge * 14, p.color, .5);
    ctx.restore();
  }
  const ty=y+r+27;
  text(ctx,String(index+1).padStart(2,'0'),x-r-4,ty,9,p.collected?C.green:'#60738e','right');
  text(ctx,p.name,x-r+4,ty,13,p.scanned?C.ink:'#b8c4d5');
  const res=resource(p.resource);
  text(ctx,p.collected?`✓ ${res.short ?? res.name} SECURED`:`${res.short ?? res.name} / ${p.units??4} UNITS`,x-r+4,ty+16,9,p.collected?C.green:'#6e859e');
  if(active&&world.mode==='play'&&!p.collected&&!(p.scan>0&&!p.scanned)) {
    text(ctx,p.scanned?'APPROACH TO COLLECT':'E / HOLD TO SCAN',x,y-r-25,9,C.amber,'center');
  }
}

function drawStation(ctx, world) {
  const s=world.station,{x,y}=worldToScreen(s.x,s.y), t=world.time??0;
  const glow=ctx.createRadialGradient(x,y,4,x,y,50);glow.addColorStop(0,'#f4c37c12');glow.addColorStop(1,'#f4c37c00');ctx.fillStyle=glow;ctx.fillRect(x-50,y-50,100,100);
  ctx.save();ctx.translate(x,y);ctx.rotate(Math.PI/4);
  ctx.strokeStyle='#ad9067';ctx.lineWidth=1.3;ctx.strokeRect(-13,-13,26,26);ctx.strokeRect(-7,-7,14,14);
  ctx.fillStyle='#182638';ctx.fillRect(-23,-4,46,8);ctx.strokeStyle='#6f839b';ctx.strokeRect(-23,-4,46,8);
  ctx.restore();circle(ctx,x,y,30,'#f4c37c33');
  ctx.setLineDash([2,5]);circle(ctx,x,y,42,'#f4c37c20');ctx.setLineDash([]);
  text(ctx,'⌂',x,y+5,14,C.amber,'center');
  text(ctx,'KESTREL',x-38,y+55,12,C.amber);text(ctx,'ANCHORAGE',x-38,y+70,10,'#8b9bb0');
  if(world.docked&&world.mode==='play') text(ctx,'REFUELLED · HAUL BANKED',x+42,y+5,9,C.green);
  // A rotating docking beacon is driven solely by simulation time.
  const a=t*.3;ctx.fillStyle=C.amber;ctx.beginPath();ctx.arc(x+Math.cos(a)*30,y+Math.sin(a)*30,1.5,0,TAU);ctx.fill();
}

function drawShip(ctx, world) {
  const s=world.ship,{x,y}=worldToScreen(s.x,s.y),trail=s.trail??[];
  if(trail.length>1) {
    for(let i=1;i<trail.length;i++) {const a=worldToScreen(trail[i-1].x,trail[i-1].y),b=worldToScreen(trail[i].x,trail[i].y);line(ctx,a.x,a.y,b.x,b.y,`rgba(79,214,255,${.05+i/trail.length*.38})`,1.1);}
  }
  const speed=Math.hypot(s.vx??0,s.vy??0);
  if(speed>12) {const a=Math.atan2(s.vy,s.vx);for(const o of[-5,5])line(ctx,x-Math.cos(a)*20+Math.sin(a)*o,y-Math.sin(a)*20-Math.cos(a)*o,x-Math.cos(a)*30+Math.sin(a)*o,y-Math.sin(a)*30-Math.cos(a)*o,'#4FD6FF40');}
  circle(ctx,x,y,24,'#5FE3C417');
  ctx.save();ctx.translate(x,y);ctx.rotate(s.angle??-Math.PI/2);
  if(s.thrusting) {
    const f=19+Math.sin((world.time??0)*43)*4;
    ctx.beginPath();ctx.moveTo(-7,-4);ctx.lineTo(-f,0);ctx.lineTo(-7,4);ctx.fillStyle='#4FD6FFa0';ctx.fill();
    ctx.beginPath();ctx.moveTo(-7,-2);ctx.lineTo(-f*.75,0);ctx.lineTo(-7,2);ctx.fillStyle='#c7f7ff';ctx.fill();
  }
  ctx.shadowColor='#4FD6FF';ctx.shadowBlur=13;
  ctx.beginPath();ctx.moveTo(14,0);ctx.lineTo(-10,-9);ctx.lineTo(-5,0);ctx.lineTo(-10,9);ctx.closePath();ctx.fillStyle='#C9D4DC';ctx.fill();
  ctx.shadowBlur=0;ctx.strokeStyle='#E8EEFF';ctx.lineWidth=.7;ctx.stroke();
  ctx.beginPath();ctx.moveTo(8,0);ctx.lineTo(-4,-3);ctx.lineTo(-2,0);ctx.lineTo(-4,3);ctx.closePath();ctx.fillStyle='#1b3142';ctx.fill();
  ctx.restore();
  if (world.activePlanet && world.mode === 'play') return;
  line(ctx,x+19,y+13,x+35,y+24,'#bd9b6566');line(ctx,x+35,y+24,x+68,y+24,'#bd9b6566');
  text(ctx,'KESTREL',x+39,y+20,9,C.amber);text(ctx,s.thrusting?'BURN':speed>15?'DRIFT':'SURVEY SHIP',x+39,y+35,8,'#8f9db0');
}

function drawHeader(ctx,world,ui) {
  tracked(ctx,'VOIDFARER',31,66,45,'#e8e9e5',4.5);
  tracked(ctx,'THE KESTREL SURVEY',35,94,10,C.amber,3);
  line(ctx,553,37,553,91,'#30415c');
  tracked(ctx,'ONE SHIP. SEVEN WORLDS.',578,51,10,'#a2aec0',1.7);
  text(ctx,'Every burn is a decision.',578,75,14,'#788da6','left','Georgia, serif');
  text(ctx,'SURVEY WINDOW',1247,36,10,C.muted,'right');
  text(ctx,clock(world.remaining??MISSION_SECONDS),1249,75,35,(world.remaining??999)<60?'#FF6B5E':C.cyan,'right');
  tracked(ctx,'SECTOR 01  //  MERIDIAN REACH',990,101,8,'#596c88',.7);
  text(ctx,ui.muted?'M  SOUND OFF':'M  SOUND ON',950,93,9,'#596c88','right');
}

function drawSidebar(ctx,world) {
  const count=world.planets.filter(p=>p.scanned).length;
  panel(ctx,990,118,258,153);
  tracked(ctx,'SURVEY DIRECTIVE',1008,143,10,C.amber,1.5);
  text(ctx,`${String(count).padStart(2,'0')} / 07`,1007,184,30,C.ink);
  text(ctx,'WORLDS LOGGED',1009,205,9,C.muted);
  for(let i=0;i<7;i++){ctx.fillStyle=i<count?C.amber:'#25344a';ctx.fillRect(1009+i*31,221,23,3);}
  text(ctx,world.mode==='debrief'?(world.summary?.reason==='complete'?'SURVEY COMPLETE. HAUL BANKED.':'SURVEY ARCHIVE PRESERVED.'):count===7?'BRING THE KESTREL HOME.':'Scan. Collect. Return alive.',1009,251,11,count===7?C.amber:'#b5c1d0');
  panel(ctx,990,286,258,374);
  tracked(ctx,"SHIP'S LOG",1008,312,12,C.ink,2);
  text(ctx,'LIVE',1230,311,9,C.green,'right');ctx.fillStyle=C.green;ctx.beginPath();ctx.arc(1196,307,2,0,TAU);ctx.fill();
  line(ctx,1008,328,1230,328);
  const logs=(world.log??[]).slice(-5);
  logs.forEach((entry,i)=>{
    const yy=350+i*59;
    text(ctx,`+${clock(entry.time??0)}`,1008,yy,9,entry.type==='discovery'?C.amber:'#637c98');
    wrap(ctx,entry.text,1008,yy+17,222,11,entry.type==='discovery'?'#d1d9e2':'#91a1b7',13,3);
    if(i<logs.length-1)line(ctx,1008,yy+50,1230,yy+50,'#18283d');
  });
  if(logs.length===0)wrap(ctx,'The chart is quiet. Write the first line.',1008,358,218,12,C.muted,20);
}

function drawHud(ctx,world) {
  const count=cargoCount(world),fuel=Math.max(0,world.ship.fuel??100);
  panel(ctx,32,679,224,89);panel(ctx,270,679,421,89);panel(ctx,705,679,249,89);panel(ctx,990,679,258,89);
  tracked(ctx,'FUEL RESERVE',48,701,9,C.muted,1.8);
  text(ctx,`${fuel.toFixed(0)}%`,48,740,30,fuel<20?'#FF6B5E':C.cyan);
  const fuelBar=ctx.createLinearGradient(132,0,237,0);fuelBar.addColorStop(0,'#1C4E66');fuelBar.addColorStop(1,C.cyan);ctx.fillStyle='#283347';ctx.fillRect(132,729,105,4);ctx.fillStyle=fuelBar;ctx.fillRect(132,729,105*fuel/100,4);
  text(ctx,world.ship.thrusting?'BURNING':Math.hypot(world.ship.vx??0,world.ship.vy??0)>10?'COASTING':'IDLE',133,749,8,C.muted);
  tracked(ctx,'CARGO HOLD',287,701,9,C.muted,1.8);text(ctx,`${String(count).padStart(2,'0')} / ${HOLD_CAPACITY}`,674,703,13,C.ink,'right');
  RESOURCE_TYPES.forEach((r,i)=>{const xx=287+i*97;ctx.fillStyle=r.color??C.amber;ctx.fillRect(xx,719,3,26);text(ctx,r.short??r.name,xx+10,724,9,C.muted);text(ctx,String(world.cargo?.[r.id]??0).padStart(2,'0'),xx+10,747,19,'#c7d2df');});
  tracked(ctx,'BANKED CREDITS',723,701,9,C.muted,1.5);text(ctx,Number(world.credits??0).toLocaleString('en-US'),723,744,31,C.cyan);text(ctx,'CR',930,742,11,C.muted,'right');
  const speed=Math.round(Math.hypot(world.ship.vx??0,world.ship.vy??0));
  tracked(ctx,'FLIGHT TELEMETRY',1007,701,9,C.muted,1.4);text(ctx,String(speed).padStart(3,'0'),1007,742,26,'#b9c9da');text(ctx,'M/S',1066,742,9,C.muted);
  text(ctx,world.docked?'DOCKED':'FREE FLIGHT',1230,725,9,world.docked?C.green:C.amber,'right');text(ctx,'INERTIAL DRIVE',1230,746,8,C.muted,'right');
  text(ctx,'W A S D / ARROWS  thrust     MOUSE HOLD  burn to cursor     SPACE  brake     E  scan / dock',33,789,10,'#70849e');
  text(ctx,'P  pause   R  restart',1248,789,9,'#546982','right');
}

function drawTitle(ctx) {
  panel(ctx,358,158,390,80);
  tracked(ctx,'LEAVE A LINE IN THE UNKNOWN.',375,180,10,'#b9c9db',1);
  text(ctx,'Survey 7 worlds. Bring their stories home.',375,199,10,C.muted);
  ctx.fillStyle=C.amber;ctx.fillRect(375,212,356,1);
  tracked(ctx,'[ ENTER ]  LAUNCH THE KESTREL',391,230,11,C.amber,1);
}

function drawDiscovery(ctx, world) {
  const b=world.banner;if(!b||b.remaining<=0)return;
  ctx.save();ctx.globalAlpha=Math.min(1,b.remaining);
  panel(ctx,358,158,390,80);
  ctx.fillStyle=b.color??C.amber;ctx.fillRect(358,158,3,80);
  tracked(ctx,b.title??'DISCOVERY RECORDED',375,182,11,b.color??C.amber,1);
  wrap(ctx,b.text??'',375,207,355,11,'#c5d4e1',16,2);
  ctx.restore();
}
function drawFlightHints(ctx,world) {
  if(world.mode!=='play')return;
  const p=world.activePlanet;
  if(p&&!p.collected) {
    const res=resource(p.resource);
    panel(ctx,358,158,390,80);
    text(ctx,p.scanned?`LANDING APPROACH // ${p.name}`:`SCANNER // ${p.name}`,375,185,10,C.amber);
    text(ctx,p.scanned?`Slow to collect ${p.units??4} ${res.name}`:(world.scanActive?'Sweep in progress — hold position':'Hold E or coast slowly inside the scan ring'),375,213,10,'#a8bbd0');
  } else if(world.time<13) {
    text(ctx,'Burn toward a world. Release thrust to drift. Brake before arrival.',500,637,10,'#a8bbd0','center');
  }
}

function drawDebrief(ctx,world) {
  const summary=world.summary??{},scanned=world.planets.filter(p=>p.scanned).length,won=summary.reason==='complete';
  const title=won?'MISSION COMPLETE':summary.reason==='stranded'?'KESTREL ADRIFT':'SURVEY WINDOW CLOSED';
  ctx.fillStyle='rgba(4,9,19,.62)';ctx.fillRect(0,102,1280,698);
  panel(ctx,232,166,816,516);
  drawRouteArchive(ctx,world);
  tracked(ctx,'KESTREL ANCHORAGE  /  SETTLEMENT RECEIPT',272,201,11,C.amber,1.6);
  text(ctx,title,640,251,28,C.ink,'center');
  text(ctx,`+${Number(summary.credits??world.credits??0).toLocaleString('en-US')} CR`,640,345,76,C.cyan,'center');
  text(ctx,won?'THE CHART REMEMBERS.':'THE ARCHIVE KEEPS YOUR SIGNAL.',640,385,22,'#b7c8d7','center','Georgia, serif');
  line(ctx,273,415,1007,415,'#5FE3C43f');
  const stats=[['WORLDS LOGGED',`${String(scanned).padStart(2,'0')} / 07`],['HAUL DELIVERED',`${summary.delivered??world.delivered??0} U`],['TIME REMAINING',clock(world.remaining)]];
  stats.forEach(([label,value],i)=>{const xx=283+i*251;text(ctx,label,xx,447,11,C.muted);text(ctx,value,xx,482,29,C.cyan);});
  line(ctx,273,510,1007,510,'#5FE3C43f');
  text(ctx,won?'HAUL BANKED ✓   /   TANKS RESTORED':'TELEMETRY PRESERVED',640,542,16,C.cyan,'center');
  text(ctx,won?'Seven survey records delivered. Choose a new route next launch.':`${summary.unbanked??0} units remain unbanked. Your discoveries stay in the archive.`,640,574,13,won?'#D8E4F0':'#afc6e0','center');
  tracked(ctx,'[ ENTER / R ]  CHART ANOTHER COURSE',413,645,12,C.amber,1.1);
}

// Survey lenses are presentation-only: the state, clocks and every receipt value
// still come from the fixed-step flight computer. The playable chart keeps its
// original transform and pointer inverse above.
function drawSurveySpace(ctx,world,scan=false,motionAngle=null) {
  ctx.fillStyle='#05070F';ctx.fillRect(0,0,1280,800);
  const clouds=scan?[[238,384,330],[685,253,267],[1018,640,240]]:[[425,415,345],[758,279,295],[1095,498,214]];
  for(const [x,y,r] of clouds){
    const g=ctx.createRadialGradient(x,y,0,x,y,r);g.addColorStop(0,'#1B2A4Aaa');g.addColorStop(.54,'#1B2A4A60');g.addColorStop(1,'#1B2A4A00');ctx.fillStyle=g;ctx.fillRect(x-r,y-r,r*2,r*2);
  }
  if(!scan) drawNebulaBand(ctx);
  for(const s of STARS){ctx.globalAlpha=s.a*(s.r>1?1:.7);ctx.fillStyle=s.layer>.8?'#8daccb':'#E8EEFF';ctx.beginPath();ctx.arc(s.x,s.y,s.r,0,TAU);ctx.fill();}
  ctx.globalAlpha=1;
  const sx=scan?468:326,sy=scan?428:548;
  for(const [dx,dy,r] of [[-174,-87,2.5],[-83,82,1.8],[52,-118,2.3],[151,31,2],[-213,23,1.8],[103,118,2.1],[222,-142,1.9]]){
    const x=sx+dx,y=sy+dy,g=ctx.createRadialGradient(x,y,0,x,y,15);g.addColorStop(0,'#E8EEFF66');g.addColorStop(1,'#E8EEFF00');ctx.fillStyle=g;ctx.fillRect(x-15,y-15,30,30);
    if(motionAngle!==null&&dx<0){
      // Only the three nearby foreground stars smear along the flight axis.
      const tx=x-Math.cos(motionAngle)*18,ty=y-Math.sin(motionAngle)*18;
      const streak=ctx.createLinearGradient(tx,ty,x,y);streak.addColorStop(0,'#a9d8ee00');streak.addColorStop(1,'#a9d8ee80');
      line(ctx,tx,ty,x,y,streak,1.5);
    }
    line(ctx,x-7,y,x+7,y,'#E8EEFF80',.7);line(ctx,x,y-7,x,y+7,'#E8EEFF80',.7);ctx.fillStyle='#E8EEFF';ctx.beginPath();ctx.arc(x,y,r*.6,0,TAU);ctx.fill();
  }
}

function drawNebulaBand(ctx) {
  // Uneven, overlapping cloud banks give the middle distance a quiet blue depth.
  ctx.save();ctx.translate(475,398);ctx.rotate(-.18);ctx.scale(1,.55);
  for(const [x,y,r] of [[-390,34,210],[-237,-36,263],[-75,28,229],[112,-28,258],[318,34,202],[502,-18,166]]) {
    const cloud=ctx.createRadialGradient(x,y,8,x,y,r);
    cloud.addColorStop(0,'#1B2A4A66');cloud.addColorStop(.48,'#1B2A4A4d');cloud.addColorStop(1,'#1B2A4A00');
    ctx.fillStyle=cloud;ctx.fillRect(x-r,y-r,r*2,r*2);
  }
  // Small dark pockets break up the band instead of reading as a flat wash.
  for(const [x,y,r] of [[-297,80,126],[-31,-109,114],[213,121,141]]) {
    const dust=ctx.createRadialGradient(x,y,0,x,y,r);dust.addColorStop(0,'#05070F70');dust.addColorStop(1,'#05070F00');
    ctx.fillStyle=dust;ctx.fillRect(x-r,y-r,r*2,r*2);
  }
  ctx.restore();
  // A quiet upper cloud and three cross flares connect the distant contacts.
  ctx.save();ctx.translate(800,200);ctx.scale(1,.4);
  const upperCloud=ctx.createRadialGradient(0,0,0,0,0,150);
  upperCloud.addColorStop(0,'#1B2A4A47');upperCloud.addColorStop(.55,'#1B2A4A40');upperCloud.addColorStop(1,'#1B2A4A00');
  ctx.fillStyle=upperCloud;ctx.fillRect(-150,-150,300,300);ctx.restore();
  for(const [x,y,span] of [[652,167,8],[860,224,9],[969,159,7]]){
    const glow=ctx.createRadialGradient(x,y,0,x,y,15);glow.addColorStop(0,'#E8EEFF66');glow.addColorStop(1,'#E8EEFF00');ctx.fillStyle=glow;ctx.fillRect(x-15,y-15,30,30);
    line(ctx,x-span,y,x+span,y,'#E8EEFFb0',.8);line(ctx,x,y-span,x,y+span,'#E8EEFFb0',.8);
    ctx.fillStyle='#E8EEFF';ctx.beginPath();ctx.arc(x,y,1.3,0,TAU);ctx.fill();
  }
}

function drawDistantAsteroids(ctx,scan=false) {
  // Unlabelled debris adds scale without implying another survey world.
  ctx.save();
  const rocks=scan?[[60,620,35],[103,646,10],[35,663,6]]:[[106,362,13],[139,342,8],[160,374,6],[183,356,4],[205,385,3]];
  for(const [x,y,r] of rocks) {
    const stone=ctx.createLinearGradient(x-r,y-r,x+r,y+r);
    stone.addColorStop(0,scan?'#33445c':'#3a4b67');stone.addColorStop(.36,'#1b293e');stone.addColorStop(1,'#080d19');
    ctx.beginPath();
    for(let i=0;i<8;i++){const a=i/8*TAU,rr=r*(.72+hash(i+x)*.28),xx=x+Math.cos(a)*rr,yy=y+Math.sin(a)*rr;i?ctx.lineTo(xx,yy):ctx.moveTo(xx,yy);}
    ctx.closePath();ctx.fillStyle=stone;ctx.fill();ctx.strokeStyle='#65819d45';ctx.lineWidth=.7;ctx.stroke();
  }
  if(scan){
    // Five ice motes plus the twenty scan returns keep the frame at 25 particles.
    ctx.fillStyle='#c7f7ff80';
    for(const [x,y,r] of [[219,383,2],[294,547,2.5],[352,358,2],[391,574,2.5],[250,461,2]]){
      ctx.beginPath();ctx.arc(x,y,r,0,TAU);ctx.fill();
    }
  }
  ctx.restore();
}

function drawMidgroundSurveyDebris(ctx) {
  // An unlabelled rock cluster is scenery, not an additional survey world.
  ctx.save();
  for(const [x,y,r] of [[504,326,52],[450,345,18],[574,297,13],[565,363,9]]){
    const stone=ctx.createLinearGradient(x-r,y+r*.25,x+r,y-r*.25);
    stone.addColorStop(0,'#0a111f');stone.addColorStop(.5,'#243348');stone.addColorStop(.83,'#566b7f');stone.addColorStop(1,'#a3bac7');
    const outline=[];
    ctx.beginPath();
    for(let i=0;i<10;i++){const a=i/10*TAU,rr=r*(.79+hash(i+x)*.21),xx=x+Math.cos(a)*rr,yy=y+Math.sin(a)*rr;outline.push([xx,yy]);i?ctx.lineTo(xx,yy):ctx.moveTo(xx,yy);}
    ctx.closePath();ctx.fillStyle=stone;ctx.fill();
    ctx.save();ctx.clip();
    for(let i=0;i<8;i++){
      const xx=x+(hash(i+x+30)-.5)*r*1.5,yy=y+(hash(i+x+80)-.5)*r*1.5,rr=r*(.07+hash(i+x+90)*.14);
      ctx.beginPath();ctx.ellipse(xx,yy,rr,rr*.7,-.4,0,TAU);ctx.fillStyle='#0a13234f';ctx.fill();
      ctx.beginPath();ctx.ellipse(xx,yy,rr,rr*.7,-.4,-1.1,.9);ctx.strokeStyle='#b0c9d047';ctx.lineWidth=.8;ctx.stroke();
    }
    line(ctx,x-r*.3,y-r,x+r*.45,y+r*.7,'#91a7b42b',1);
    // Emberreach catches only the right-facing rock edges, with a soft inner falloff.
    const rim=ctx.createLinearGradient(x-r*.2,y,x+r,y);
    rim.addColorStop(0,'#E8703A00');rim.addColorStop(.55,'#E8703A00');rim.addColorStop(1,'#E8703Ae0');
    ctx.beginPath();outline.forEach(([xx,yy],i)=>i?ctx.lineTo(xx,yy):ctx.moveTo(xx,yy));ctx.closePath();
    ctx.strokeStyle=rim;ctx.lineWidth=7;ctx.shadowColor='#E8703A80';ctx.shadowBlur=4;ctx.stroke();
    ctx.restore();
  }
  ctx.setLineDash([2,7]);circle(ctx,510,326,79,'#5FE3C480',1.4);ctx.setLineDash([]);
  ctx.beginPath();ctx.arc(510,326,79,-.4,.15);ctx.strokeStyle='#5FE3C499';ctx.lineWidth=1.4;ctx.stroke();
  const beacon=ctx.createRadialGradient(555,315,0,555,315,13);beacon.addColorStop(0,'#5FE3C459');beacon.addColorStop(1,'#5FE3C400');ctx.fillStyle=beacon;ctx.fillRect(542,302,26,26);
  ctx.fillStyle=C.cyan;ctx.beginPath();ctx.arc(555,315,1.6,0,TAU);ctx.fill();
  ctx.restore();
}

function drawSurveyHud(ctx,world,ui) {
  ctx.fillStyle='rgba(10,14,26,.91)';ctx.fillRect(0,0,1280,99);line(ctx,32,98,1248,98,'#5FE3C455');
  const fuel=Math.max(0,world.ship.fuel),count=cargoCount(world),discovered=world.planets.filter(p=>p.scanned).length,numSize=ui.shot==='play'?24:31;
  text(ctx,'FUEL RESERVE',42,29,11,C.muted);text(ctx,`${fuel.toFixed(0)}%`,42,72,numSize,fuel<20?'#FF6B5E':C.cyan);
  ctx.fillStyle='#203045';ctx.fillRect(145,58,100,5);ctx.fillStyle=C.cyan;ctx.fillRect(145,58,fuel,5);
  line(ctx,274,24,274,75,'#2c3e50');text(ctx,'CARGO HOLD',306,29,11,C.muted);text(ctx,`${String(count).padStart(2,'0')} / ${HOLD_CAPACITY}`,306,72,numSize,C.cyan);
  line(ctx,512,24,512,75,'#2c3e50');text(ctx,'BANKED CREDITS',546,29,11,C.muted);text(ctx,`${Number(world.credits).toLocaleString('en-US')} CR`,546,72,numSize,C.cyan);
  line(ctx,754,24,754,75,'#2c3e50');text(ctx,'SURVEY DIRECTIVE',787,29,11,C.muted);text(ctx,`${String(discovered).padStart(2,'0')} / 07`,787,72,numSize,C.cyan);
  text(ctx,'MISSION CLOCK',1237,29,11,C.muted,'right');text(ctx,clock(world.remaining),1238,74,38,world.remaining<60?'#FF6B5E':C.cyan,'right');
  text(ctx,ui.muted?'M  SOUND OFF':'M  SOUND ON',1238,787,10,C.muted,'right');text(ctx,'WASD  THRUST   ·   SPACE  BRAKE   ·   E  SCAN / DOCK',42,787,11,C.muted);
}

function drawSurveyShip(ctx,world,x,y,scan=false,cameraYaw=0) {
  const s=world.ship,speed=Math.hypot(s.vx,s.vy),angle=s.angle-cameraYaw;
  ctx.save();ctx.translate(x,y);
  // The cover's two wake lines continue the axis (240,640) → (500,300).
  const travelAngle=scan?Math.atan2(s.vy,s.vx)-cameraYaw:Math.atan2(300-640,500-240);
  ctx.save();ctx.rotate(travelAngle);
  if(speed>8&&s.trail.length){
    const tail=scan?246:126;
    for(const off of[-15,15]){const g=ctx.createLinearGradient(-tail,0,-28,0);g.addColorStop(0,'#4FD6FF00');g.addColorStop(.35,scan?'#4FD6FF38':'#4FD6FF18');g.addColorStop(1,scan?'#8ce8ffcc':'#4FD6FF65');ctx.strokeStyle=g;ctx.lineWidth=scan?3.5:1.3;ctx.beginPath();ctx.moveTo(-tail,off+(scan?28:-12));ctx.bezierCurveTo(-tail*.66,off+(scan?19:-8),-79,off+(scan?5:-2),-28,off);ctx.stroke();}
    if(scan){
      ctx.save();ctx.lineCap='round';
      for(const [off,length] of [[-34,60],[-24,70],[24,55],[34,65]]){
        const streak=ctx.createLinearGradient(-100-length,0,-100,0);streak.addColorStop(0,'#4FD6FF00');streak.addColorStop(.3,'#8ce8ffb3');streak.addColorStop(1,'#8ce8ffb3');
        line(ctx,-100-length,off,-100,off,streak,1.2);
      }
      ctx.restore();
    }
  }
  ctx.restore();ctx.rotate(angle);
  if(scan){
    const engineHalo=ctx.createRadialGradient(-30,0,0,-30,0,30);
    engineHalo.addColorStop(0,'#c7f7ff66');engineHalo.addColorStop(.35,'#c7f7ff40');engineHalo.addColorStop(1,'#c7f7ff00');
    ctx.fillStyle=engineHalo;ctx.fillRect(-60,-30,60,60);
    // Magnify the survey hull around its existing camera position and heading.
    ctx.scale(1.2,1.2);
  }
  if(s.thrusting||s.braking){
    const len=scan?38:108+Math.sin(world.time*43)*5;
    const flame=ctx.createLinearGradient(-22,0,-22-len,0);flame.addColorStop(0,'#d5fbff');flame.addColorStop(.19,'#4FD6FFe8');flame.addColorStop(.64,'#2999c777');flame.addColorStop(1,'#1C4E6600');ctx.fillStyle=flame;
    ctx.beginPath();ctx.moveTo(-23,-7);ctx.bezierCurveTo(-47,-9,-len*.8,-6,-22-len,0);ctx.bezierCurveTo(-len*.8,6,-47,9,-23,7);ctx.closePath();ctx.fill();
    ctx.fillStyle='#e1fcff';ctx.beginPath();ctx.moveTo(-23,-3);ctx.lineTo(scan?-45:-70,0);ctx.lineTo(-23,3);ctx.closePath();ctx.fill();
  }
  ctx.shadowColor='#4FD6FF55';ctx.shadowBlur=12;
  ctx.beginPath();ctx.moveTo(39,0);ctx.lineTo(8,-10);ctx.lineTo(-19,-24);ctx.lineTo(-28,-21);ctx.lineTo(-22,-6);ctx.lineTo(-31,-4);ctx.lineTo(-31,4);ctx.lineTo(-22,6);ctx.lineTo(-28,21);ctx.lineTo(-19,24);ctx.lineTo(8,10);ctx.closePath();
  const metal=ctx.createLinearGradient(0,-24,0,24);metal.addColorStop(0,'#e5edf1');metal.addColorStop(.47,'#C9D4DC');metal.addColorStop(.52,'#889caa');metal.addColorStop(1,'#576d80');ctx.fillStyle=metal;ctx.fill();ctx.shadowBlur=0;ctx.strokeStyle='#d6e4e9';ctx.lineWidth=1;ctx.stroke();
  ctx.beginPath();ctx.moveTo(25,0);ctx.lineTo(3,-5);ctx.lineTo(-7,0);ctx.lineTo(3,5);ctx.closePath();ctx.fillStyle='#13384c';ctx.fill();line(ctx,-18,-15,-4,-5,'#576d80');line(ctx,-18,15,-4,5,'#405b70');line(ctx,-26,-3,-26,3,'#4FD6FF',3);
  ctx.restore();
  line(ctx,x-8,y+45,x+97,y+45,'#5FE3C455');text(ctx,'KESTREL',x-8,y+64,14,C.ink);text(ctx,scan?'DECELERATION / SURVEY':'INERTIAL SURVEY VESSEL',x-8,y+83,10,C.muted);
}

function drawSurveyLog(ctx,world) {
  // A concise decision follows an earned discovery or collection, never invented haul.
  const entries=(world.log??[]).filter(e=>!['launch','system'].includes(e.type)).slice(-3);
  if(!entries.length)return;
  panel(ctx,727,625,513,125);tracked(ctx,"KESTREL / SHIP'S LOG",745,650,10,C.amber,1.5);
  entries.forEach((entry,i)=>{
    let message=entry.text;
    const planet=world.planets.find(p=>message.includes(p.name));
    if(entry.type==='discovery'&&planet)message=`${planet.name} mapped → collect ${planet.units} ${resource(planet.resource).short}.`;
    if(entry.type==='collect'&&planet){
      const reward=planet.reward??{},effect=reward.seconds?`+${reward.seconds}s beacon → return extended.`:reward.fuel?`+${reward.fuel}% fuel → extend survey.`:reward.scanBoost?'Resonance → scan faster.':'Relics secured → bank at Anchorage.';
      message=`${planet.name}: ${effect}`;
    }
    text(ctx,`[T+${elapsed(entry.time)}]`,745,679+i*25,13,C.muted);
    ctx.save();ctx.beginPath();ctx.rect(825,662+i*25,398,23);ctx.clip();text(ctx,message,827,679+i*25,13,entry.type==='discovery'?C.cyan:'#AFC6E0');ctx.restore();
  });
}

function drawCoverFlight(ctx,world,ui) {
  drawSurveySpace(ctx,world);
  drawDistantAsteroids(ctx);
  drawMidgroundSurveyDebris(ctx);
  // Perspective survey contacts retain each real world's identity and surface.
  const bodies=[{i:2,x:539,y:239,r:21},{i:5,x:758,y:193,r:17},{i:1,x:1134,y:226,r:51},{i:0,x:939,y:424,r:103}];
  for(const {i,x,y,r} of bodies){
    const p=world.planets[i];
    if(i===2){const glow=ctx.createRadialGradient(x,y,0,x,y,60);glow.addColorStop(0,`${p.color}4d`);glow.addColorStop(.4,`${p.color}35`);glow.addColorStop(1,`${p.color}00`);ctx.fillStyle=glow;ctx.fillRect(x-60,y-60,120,120);}
    const g=ctx.createRadialGradient(x,y,r*.8,x,y,r*1.8);g.addColorStop(0,`${p.color}20`);g.addColorStop(1,`${p.color}00`);ctx.fillStyle=g;ctx.fillRect(x-r*2,y-r*2,r*4,r*4);if(i===2)drawRing(ctx,x,y,r,'#a98bc655',-.55);drawPlanetSurface(ctx,p,x,y,r,i);
  }
  const p=world.planets[0],x=939,y=424,r=119;
  ctx.setLineDash([7,8]);circle(ctx,x,y,r,C.cyan,1.2);ctx.setLineDash([]);
  text(ctx,p.name.toUpperCase(),x-100,y+153,19,C.ink);
  ctx.save();ctx.shadowColor='#5FE3C455';ctx.shadowBlur=3;text(ctx,`${resource(p.resource).short} / CHARTED THERMAL VENTS`,x-100,y+176,11,C.cyan);ctx.restore();
  text(ctx,'TIDEGLASS',1088,307,12,'#b9d9df');
  drawSurveyShip(ctx,world,326,548);
  tracked(ctx,'VOIDFARER',42,178,48,C.ink,4.5);tracked(ctx,'THE KESTREL SURVEY',46,205,11,C.amber,2.5);
  text(ctx,'Every burn is a decision.',46,244,21,'#b7c9dc','left','Georgia, serif');
  text(ctx,'MERIDIAN REACH / IN FLIGHT',43,729,11,C.muted);drawSurveyLog(ctx,world);drawSurveyHud(ctx,world,ui);
}

function drawCloseSurvey(ctx,world,ui) {
  const p=world.activePlanet??world.planets[1],index=world.planets.indexOf(p),px=1065,py=436,pr=248;
  const sx=468,sy=428,hit={x:px-pr+21,y:427},reach=hit.x-sx;
  const cameraYaw=Math.atan2(p.y-world.ship.y,p.x-world.ship.x)-Math.atan2(py-sy,px-sx);
  drawSurveySpace(ctx,world,true,Math.atan2(world.ship.vy,world.ship.vx)-cameraYaw);
  drawDistantAsteroids(ctx,true);
  const aura=ctx.createRadialGradient(px,py,pr*.8,px,py,pr*1.24);aura.addColorStop(0,'#3FD0E028');aura.addColorStop(1,'#3FD0E000');ctx.fillStyle=aura;ctx.fillRect(px-pr*1.3,py-pr*1.3,pr*2.6,pr*2.6);
  drawPlanetSurface(ctx,p,px,py,pr,index);
  if(world.scanActive){
    const sweep=.1*Math.sin(world.time*.7);
    for(const r of[reach*.55,reach]){circle(ctx,sx,sy,r,'#5FE3C47b',1);
      // A broad echo sector and longer leading arc keep both ship-centred rings active.
      ctx.beginPath();ctx.arc(sx,sy,r,sweep-.98,sweep+.48);ctx.arc(sx,sy,r-20,sweep+.48,sweep-.98,true);ctx.closePath();ctx.fillStyle='#5FE3C40c';ctx.fill();
      ctx.beginPath();ctx.arc(sx,sy,r,sweep-1.12,sweep+1.02);ctx.strokeStyle=C.cyan;ctx.lineWidth=2;ctx.stroke();
      for(let i=0;i<48;i++){const a=i/48*TAU,inner=r-(i%4===0?10:4);line(ctx,sx+Math.cos(a)*inner,sy+Math.sin(a)*inner,sx+Math.cos(a)*(r+2),sy+Math.sin(a)*(r+2),i%4===0?'#5FE3C499':'#5FE3C44d',.8);}
    }
    // Twenty discrete returns; no solid beam or fullscreen flash.
    for(let i=0;i<20;i++){const u=(i+.25)/20,xx=sx+40+(hit.x-sx-40)*u,yy=sy+(hit.y-sy)*u+Math.sin(i*2.3+world.time)*8*(.3+u);ctx.globalAlpha=.3+u*.65;ctx.fillStyle=C.cyan;ctx.beginPath();ctx.arc(xx,yy,1.25+hash(i+11)*1.2,0,TAU);ctx.fill();}ctx.globalAlpha=1;
    const glow=ctx.createRadialGradient(hit.x,hit.y,0,hit.x,hit.y,29);glow.addColorStop(0,'#d8fff3b0');glow.addColorStop(.18,'#5FE3C480');glow.addColorStop(1,'#5FE3C400');ctx.fillStyle=glow;ctx.fillRect(hit.x-29,hit.y-29,58,58);circle(ctx,hit.x,hit.y,9,'#b5ffedaa',1);
  }
  drawSurveyShip(ctx,world,sx,sy,true,cameraYaw);
  text(ctx,'VOIDFARER / SURFACE SURVEY',42,145,15,C.ink);text(ctx,'INERTIAL BRAKING · ACTIVE RADAR',42,170,10,C.muted);
  panel(ctx,216,196,848,96);line(ctx,217,196,1063,196,C.cyan,2);
  const feature=p.id==='tideglass'?'Crystalline Tide Pools':p.id==='hollow-choir'?'Resonant Caverns':p.id==='cinder-gate'?'Ancient Orbital Arch':p.discovery;
  text(ctx,`DISCOVERY: ${p.name} — ${feature}`,640,233,26,C.cyan,'center','Arial, sans-serif');
  text(ctx,`+${p.units} ${resource(p.resource).short} units · Scan Yield: High`,640,268,17,'#bcebdc','center');
  ctx.save();ctx.fillStyle=C.cyan;ctx.font='bold 16px monospace';ctx.textAlign='center';ctx.textBaseline='alphabetic';
  ctx.fillText(`SCAN ${Math.round(p.scan*100)}%  /  RETURN ECHO CONFIRMED`,500,665);ctx.restore();
  drawSurveyLog(ctx,world);drawSurveyHud(ctx,world,ui);
}

function drawAnchorage(ctx,world,ui) {
  drawSurveySpace(ctx,world,true);
  drawAnchorageStructure(ctx,world);
  const complete=world.summary?.reason==='complete';
  tracked(ctx,'VOIDFARER',42,63,30,C.ink,3);text(ctx,complete?'KESTREL ANCHORAGE / RETURN CONFIRMED':'SURVEY ARCHIVE / BEACON RECEIVED',1237,61,11,C.muted,'right');line(ctx,32,98,1248,98,'#5FE3C455');
  drawDebrief(ctx,world);
  if(!complete){
    text(ctx,`UNBANKED  ${world.summary?.unbanked??cargoCount(world)} U`,42,744,17,C.muted);
    text(ctx,`FUEL  ${Math.max(0,world.ship.fuel).toFixed(0)}%`,1238,744,17,C.cyan,'right');
  }
}

export function render(ctx, world, ui = {}) {
  ctx.save();
  ctx.imageSmoothingEnabled=true;
  if(ui.shot==='start'&&world.mode==='play'){drawCoverFlight(ctx,world,ui);ctx.restore();return;}
  if(ui.shot==='play'&&world.mode==='play'){drawCloseSurvey(ctx,world,ui);ctx.restore();return;}
  if(world.mode==='debrief'){drawAnchorage(ctx,world,ui);ctx.restore();return;}
  drawBackground(ctx,world);drawChart(ctx,world);
  world.planets.forEach((p,i)=>drawPlanet(ctx,p,i,world,ui.hover));
  drawStation(ctx,world);drawShip(ctx,world);
  drawHeader(ctx,world,ui);drawSidebar(ctx,world);drawHud(ctx,world);
  if(world.mode==='title')drawTitle(ctx);
  if(world.mode==='play'){drawFlightHints(ctx,world);drawDiscovery(ctx,world);}
  if(world.mode==='debrief')drawDebrief(ctx,world);
  if(ui.paused&&world.mode==='play'){
    ctx.fillStyle='rgba(4,9,18,.65)';ctx.fillRect(33,119,934,541);panel(ctx,343,322,312,122);
    tracked(ctx,'FLIGHT SUSPENDED',378,363,16,C.amber,1.7);text(ctx,'P / ESC TO RESUME',499,406,11,C.muted,'center');
  }
  ctx.restore();
}
