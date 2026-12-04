import { WIDTH, HEIGHT, HOLD_CAPACITY, MISSION_SECONDS, RESOURCE_TYPES } from './config.js';

// The chart and every annotation share this transform; navigation uses its inverse.
export const CHART = { x: 44, y: 137, w: 908, h: 510, scale: 0.36 };
const OX = CHART.x + (CHART.w - WIDTH * CHART.scale) / 2;
const OY = CHART.y + (CHART.h - HEIGHT * CHART.scale) / 2;
export const worldToScreen = (x, y) => ({ x: OX + x * CHART.scale, y: OY + y * CHART.scale });
export const screenToWorld = (x, y) => ({ x: (x - OX) / CHART.scale, y: (y - OY) / CHART.scale });
const C = { ink: '#e4e8e8', muted: '#8190a6', dim: '#41516c', line: '#23354b', amber: '#f4c37c', cyan: '#8dd8dc', green: '#91d6af', panel: '#0a1322' };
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
  ctx.strokeStyle = C.line; ctx.lineWidth = 1; ctx.strokeRect(x + .5, y + .5, w, h);
  line(ctx, x, y, x + 22, y, C.amber); line(ctx, x, y, x, y + 10, C.amber);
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

function drawRing(ctx, x, y, r, color, angle = -.42, broken = false) {
  ctx.save(); ctx.translate(x, y); ctx.rotate(angle); ctx.scale(1, .32);
  ctx.strokeStyle = color; ctx.lineWidth = 9;
  ctx.beginPath(); ctx.arc(0, 0, r * 1.65, broken ? .2 : 0, broken ? 5.25 : TAU); ctx.stroke();
  ctx.strokeStyle = `${color}88`; ctx.lineWidth = 1.3;
  ctx.beginPath(); ctx.arc(0, 0, r * 1.85, broken ? .5 : 0, broken ? 4.8 : TAU); ctx.stroke();
  ctx.restore();
}
function drawPlanetSurface(ctx, p, x, y, r, index) {
  const color = p.color ?? ['#e88747','#4fbdc9','#9e84d0','#c9c9af','#72bd99','#657fa9','#b67e48'][index];
  const second = p.secondary ?? ['#652638','#164263','#3d2e71','#454e67','#174d56','#17243e','#3f243a'][index];
  const g = ctx.createRadialGradient(x - r * .42, y - r * .46, 0, x + r * .2, y + r * .2, r * 1.4);
  g.addColorStop(0, color); g.addColorStop(.45, second); g.addColorStop(1, '#080c19');
  ctx.fillStyle = g; ctx.beginPath(); ctx.arc(x, y, r, 0, TAU); ctx.fill();
  ctx.save(); ctx.beginPath(); ctx.arc(x, y, r - .5, 0, TAU); ctx.clip();
  if (index === 0) {
    for (let i=0;i<12;i++) {
      ctx.beginPath(); const ax=x-r+hash(i+8)*r*2, ay=y-r+hash(i+38)*r*2;
      ctx.moveTo(ax,ay); ctx.lineTo(ax+r*.3,ay-r*.1); ctx.lineTo(ax+r*.16,ay+r*.24); ctx.lineTo(ax+r*.5,ay+r*.46);
      ctx.strokeStyle=i%3===0?'#ffd18b':'#d76a3b'; ctx.lineWidth=i%3===0?1.7:.7; ctx.stroke();
    }
    for(let i=0;i<22;i++) { ctx.fillStyle=`rgba(40,24,39,${.2+hash(i+9)*.5})`; ctx.beginPath();ctx.arc(x-r+hash(i+67)*r*2,y-r+hash(i+84)*r*2,2+hash(i+27)*7,0,TAU);ctx.fill(); }
  } else if (index === 1) {
    ctx.save(); ctx.translate(x,y); ctx.rotate(-.5);
    for(let i=0;i<7;i++) { const yy=-r+i*r*.32;ctx.beginPath();ctx.moveTo(-r,yy);ctx.bezierCurveTo(-r*.3,yy-9,r*.2,yy+10,r,yy);ctx.strokeStyle=i%2?'#9de5d254':'#19557977';ctx.lineWidth=3+hash(i+99)*4;ctx.stroke(); }
    ctx.restore();
    for(let i=0;i<4;i++) {ctx.beginPath();ctx.ellipse(x-r*.3+hash(i+90)*r,y-r*.6+hash(i+122)*r*1.2,r*.36,r*.12,-.6,0,TAU);ctx.fillStyle='#b7d8bf44';ctx.fill();}
  } else if (index === 2) {
    for(let i=0;i<5;i++) {ctx.beginPath();ctx.ellipse(x-r*.15,y+r*.04,r*(.25+i*.17),r*(.19+i*.16),-.4,0,TAU);ctx.strokeStyle=i%2?'#e9c7f34a':'#271b5666';ctx.lineWidth=3;ctx.stroke();}
    ctx.beginPath();ctx.arc(x+r*.2,y+r*.13,r*.38,0,TAU);ctx.fillStyle='#15112b';ctx.fill();
  } else if (index === 3) {
    for(let i=0;i<15;i++) {const xx=x-r+hash(i+310)*r*2, yy=y-r+hash(i+331)*r*2,rr=2+hash(i+801)*r*.21;ctx.beginPath();ctx.arc(xx,yy,rr,0,TAU);ctx.fillStyle='#53617577';ctx.fill();circle(ctx,xx-1,yy-1,rr,'#e8e4c539',.8);}
    line(ctx,x-r,y+r*.2,x+r,y-r*.6,'#d7d9b444',2);
  } else if (index === 4) {
    for(let i=0;i<9;i++) {ctx.beginPath();ctx.ellipse(x-r*.12,y-r+i*r*.27,r*1.14,r*.16,-.25,0,TAU);ctx.fillStyle=i%2?'#afd4a239':'#06363777';ctx.fill();}
    ctx.beginPath();ctx.ellipse(x+r*.1,y+r*.12,r*.3,r*.2,-.3,0,TAU);ctx.fillStyle='#092d2d';ctx.fill();circle(ctx,x+r*.1,y+r*.12,r*.3,'#a5ce8544',1.5);
  } else if (index === 5) {
    for(let i=0;i<12;i++) {const ax=x-r+hash(i+45)*r*2,ay=y-r+hash(i+181)*r*2;ctx.beginPath();ctx.moveTo(ax,ay);ctx.lineTo(ax+8,ay+9);ctx.lineTo(ax+3,ay+15);ctx.strokeStyle='#c9e6ed55';ctx.lineWidth=.8;ctx.stroke();}
    ctx.beginPath();ctx.ellipse(x-r*.15,y-r*.65,r*.8,r*.25,-.2,0,TAU);ctx.fillStyle='#d2e8ee5a';ctx.fill();
  } else {
    for(let i=0;i<7;i++) {ctx.beginPath();ctx.moveTo(x-r,y-r+i*r*.4);ctx.lineTo(x+r,y-r*.4+i*r*.25);ctx.strokeStyle=i%2?'#e4b07266':'#321b3466';ctx.lineWidth=3;ctx.stroke();}
  }
  const shade = ctx.createLinearGradient(x-r,y-r,x+r,y+r*.3);shade.addColorStop(0,'#00000000');shade.addColorStop(.5,'#00000005');shade.addColorStop(1,'#020510b0');ctx.fillStyle=shade;ctx.fillRect(x-r,y-r,r*2,r*2);
  ctx.restore();circle(ctx,x,y,r,`${color}99`,.8);
  ctx.beginPath();ctx.arc(x,y,r-1,Math.PI*1.02,Math.PI*1.65);ctx.strokeStyle=`${color}dd`;ctx.lineWidth=1.4;ctx.stroke();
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
  ctx.strokeStyle=active?C.amber:p.collected?'#91d6af7c':'#7a8eaa45';ctx.lineWidth=active?1.4:.8;
  [[-1,-1],[1,-1],[-1,1],[1,1]].forEach(([a,b])=>{ctx.beginPath();ctx.moveTo(x+a*(rr-7),y+b*rr);ctx.lineTo(x+a*rr,y+b*rr);ctx.lineTo(x+a*rr,y+b*(rr-7));ctx.stroke();});
  if((p.scan ?? 0)>0&&!p.scanned) {
    circle(ctx,x,y,r+17,'#f4c37c25',3);
    ctx.beginPath();ctx.arc(x,y,r+17,-Math.PI/2,-Math.PI/2+TAU*p.scan);ctx.strokeStyle=C.amber;ctx.lineWidth=3;ctx.stroke();
    const a=(world.time??0)*2.3;line(ctx,x,y,x+Math.cos(a)*(r+25),y+Math.sin(a)*(r+25),'#f4c37c65');
    text(ctx,`${Math.round(p.scan*100)}%`,x,y-r-25,11,C.amber,'center');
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
    for(let i=1;i<trail.length;i++) {const a=worldToScreen(trail[i-1].x,trail[i-1].y),b=worldToScreen(trail[i].x,trail[i].y);line(ctx,a.x,a.y,b.x,b.y,`rgba(244,195,124,${.05+i/trail.length*.38})`,1.1);}
  }
  const speed=Math.hypot(s.vx??0,s.vy??0);
  if(speed>12) {const a=Math.atan2(s.vy,s.vx);for(const o of[-5,5])line(ctx,x-Math.cos(a)*20+Math.sin(a)*o,y-Math.sin(a)*20-Math.cos(a)*o,x-Math.cos(a)*30+Math.sin(a)*o,y-Math.sin(a)*30-Math.cos(a)*o,'#f4c37c40');}
  circle(ctx,x,y,24,'#f4c37c17');
  ctx.save();ctx.translate(x,y);ctx.rotate(s.angle??-Math.PI/2);
  if(s.thrusting) {
    const f=19+Math.sin((world.time??0)*43)*4;
    ctx.beginPath();ctx.moveTo(-7,-4);ctx.lineTo(-f,0);ctx.lineTo(-7,4);ctx.fillStyle='#e88846a0';ctx.fill();
    ctx.beginPath();ctx.moveTo(-7,-2);ctx.lineTo(-f*.75,0);ctx.lineTo(-7,2);ctx.fillStyle='#fff1ae';ctx.fill();
  }
  ctx.shadowColor='#f4b75e';ctx.shadowBlur=13;
  ctx.beginPath();ctx.moveTo(14,0);ctx.lineTo(-10,-9);ctx.lineTo(-5,0);ctx.lineTo(-10,9);ctx.closePath();ctx.fillStyle='#e9bd79';ctx.fill();
  ctx.shadowBlur=0;ctx.strokeStyle='#ffe3a7';ctx.lineWidth=.7;ctx.stroke();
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
  text(ctx,clock(world.remaining??MISSION_SECONDS),1249,75,35,(world.remaining??999)<60?'#f0a178':C.amber,'right');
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
  text(ctx,`${fuel.toFixed(0)}%`,48,740,30,fuel<20?'#eea077':C.amber);
  const fuelBar=ctx.createLinearGradient(132,0,237,0);fuelBar.addColorStop(0,'#ad744e');fuelBar.addColorStop(1,C.amber);ctx.fillStyle='#283347';ctx.fillRect(132,729,105,4);ctx.fillStyle=fuelBar;ctx.fillRect(132,729,105*fuel/100,4);
  text(ctx,world.ship.thrusting?'BURNING':Math.hypot(world.ship.vx??0,world.ship.vy??0)>10?'COASTING':'IDLE',133,749,8,C.muted);
  tracked(ctx,'CARGO HOLD',287,701,9,C.muted,1.8);text(ctx,`${String(count).padStart(2,'0')} / ${HOLD_CAPACITY}`,674,703,13,C.ink,'right');
  RESOURCE_TYPES.forEach((r,i)=>{const xx=287+i*97;ctx.fillStyle=r.color??C.amber;ctx.fillRect(xx,719,3,26);text(ctx,r.short??r.name,xx+10,724,9,C.muted);text(ctx,String(world.cargo?.[r.id]??0).padStart(2,'0'),xx+10,747,19,'#c7d2df');});
  tracked(ctx,'BANKED CREDITS',723,701,9,C.muted,1.5);text(ctx,String(world.credits??0).padStart(4,'0'),723,744,31,C.amber);text(ctx,'CR',930,742,11,C.muted,'right');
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
  const title=won?'THE CHART REMEMBERS.':summary.reason==='stranded'?'A LIGHT IN THE SILENCE.':'THE WINDOW CLOSES.';
  ctx.fillStyle='rgba(4,9,19,.66)';ctx.fillRect(33,119,934,541);
  panel(ctx,166,175,664,419);
  tracked(ctx,'KESTREL / MISSION DEBRIEF',194,207,10,C.amber,2);
  text(ctx,title,193,255,31,C.ink,'left','Georgia, serif');
  wrap(ctx,won?'Seven worlds. Seven stories. One ship brought them home.':summary.reason==='stranded'?'Propellant exhausted. Your survey remains in the beacon archive.':'The survey window has ended. Every discovery stays in the log.',195,284,600,13,C.muted,20,2);
  line(ctx,195,329,800,329);
  const stats=[['WORLDS LOGGED',`${scanned} / 7`],['HAUL DELIVERED',`${world.delivered??0} U`],['CREDITS BANKED',`${world.credits??0} CR`]];
  stats.forEach(([a,b],i)=>{const x=195+i*205;tracked(ctx,a,x,355,9,C.muted,1);text(ctx,b,x,391,27,i===2?C.amber:C.ink);});
  line(ctx,195,410,800,410);
  text(ctx,'SURVEY ARCHIVE',195,436,10,C.amber);
  world.planets.forEach((p,i)=>{const col=i<4?0:1,row=i<4?i:i-4,x=195+col*305,y=459+row*20;ctx.fillStyle=p.scanned?C.green:'#42536a';ctx.beginPath();ctx.arc(x+3,y-4,2,0,TAU);ctx.fill();text(ctx,p.name,x+15,y,11,p.scanned?'#bdcedb':'#586d89');});
  line(ctx,195,547,800,547);
  tracked(ctx,'[ ENTER / R ]  CHART ANOTHER COURSE',289,575,11,C.amber,1.1);
}

export function render(ctx, world, ui = {}) {
  ctx.save();
  ctx.imageSmoothingEnabled=true;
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
