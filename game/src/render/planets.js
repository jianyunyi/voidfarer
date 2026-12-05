// Deterministic planet surfaces and orbital rings shared by chart and survey lenses.
const TAU = Math.PI * 2;
const hash = n => { const a = Math.sin(n * 127.1 + 311.7) * 43758.5453; return a - Math.floor(a); };

function line(ctx, x1, y1, x2, y2, color = '#23354b', width = 1) {
  ctx.strokeStyle = color; ctx.lineWidth = width; ctx.beginPath(); ctx.moveTo(x1, y1); ctx.lineTo(x2, y2); ctx.stroke();
}
function circle(ctx, x, y, r, color, width = 1) {
  ctx.strokeStyle = color; ctx.lineWidth = width; ctx.beginPath(); ctx.arc(x, y, r, 0, TAU); ctx.stroke();
}

export function drawRing(ctx, x, y, r, color, angle = -.42, broken = false) {
  ctx.save(); ctx.translate(x, y); ctx.rotate(angle); ctx.scale(1, .32);
  ctx.strokeStyle = color; ctx.lineWidth = 9;
  ctx.beginPath(); ctx.arc(0, 0, r * 1.65, broken ? .2 : 0, broken ? 5.25 : TAU); ctx.stroke();
  ctx.strokeStyle = `${color}88`; ctx.lineWidth = 1.3;
  ctx.beginPath(); ctx.arc(0, 0, r * 1.85, broken ? .5 : 0, broken ? 4.8 : TAU); ctx.stroke();
  ctx.restore();
}
export function drawPlanetSurface(ctx, p, x, y, r, index) {
  const color = p.color ?? ['#e88747','#4fbdc9','#9e84d0','#c9c9af','#72bd99','#657fa9','#b67e48'][index];
  const second = p.secondary ?? ['#652638','#164263','#3d2e71','#454e67','#174d56','#17243e','#3f243a'][index];
  const g = ctx.createRadialGradient(x - r * .42, y - r * .46, 0, x + r * .2, y + r * .2, r * 1.4);
  g.addColorStop(0, color); g.addColorStop(.45, second); g.addColorStop(1, '#080c19');
  ctx.fillStyle = g; ctx.beginPath(); ctx.arc(x, y, r, 0, TAU); ctx.fill();
  ctx.save(); ctx.beginPath(); ctx.arc(x, y, r - .5, 0, TAU); ctx.clip();
  if (index === 0) {
    // Dark basalt plates split by warm, branching fissures; details scale with the lens.
    for (let i=0;i<42;i++) {
      const xx=x-r+hash(i+67)*r*2, yy=y-r+hash(i+84)*r*2;
      ctx.fillStyle=`rgba(21,15,28,${.2+hash(i+9)*.46})`;
      ctx.beginPath();ctx.ellipse(xx,yy,r*(.025+hash(i+27)*.16),r*(.015+hash(i+28)*.09),hash(i)*TAU,0,TAU);ctx.fill();
    }
    for (let i=0;i<22;i++) {
      const ax=x-r+hash(i+8)*r*2, ay=y-r+hash(i+38)*r*2;
      ctx.beginPath();ctx.moveTo(ax,ay);
      let px=ax, py=ay;
      for(let j=0;j<6;j++){px+=r*(hash(i*19+j+50)-.35)*.32;py+=r*(.05+hash(i*11+j+70)*.16);ctx.lineTo(px,py);}
      ctx.strokeStyle='#f75d3455';ctx.lineWidth=r*.055;ctx.stroke();
      ctx.strokeStyle=i%3===0?'#ffe0a0':'#ff8549';ctx.lineWidth=Math.max(.7,r*.011);ctx.stroke();
      ctx.beginPath();ctx.moveTo(px,py);ctx.lineTo(px-r*.19,py-r*.08);ctx.lineTo(px-r*.32,py+r*.13);ctx.strokeStyle='#ff945b';ctx.lineWidth=Math.max(.5,r*.007);ctx.stroke();
    }
  } else if (index === 1) {
    // Reflective tide strata and faceted crystalline rafts, rather than a flat cyan disk.
    ctx.save();ctx.translate(x,y);ctx.rotate(-.43);
    for(let i=0;i<23;i++) {
      const yy=-r+i*r*.095;
      ctx.beginPath();ctx.moveTo(-r,yy);ctx.bezierCurveTo(-r*.35,yy-r*.18,r*.2,yy+r*.2,r,yy-r*.06);
      ctx.strokeStyle=i%3===0?'#b7fff178':i%2?'#0d536f99':'#43d2d65e';ctx.lineWidth=r*(i%3===0?.009:.027);ctx.stroke();
      if(i%3===0){ctx.beginPath();ctx.moveTo(-r*.8,yy+r*.019);ctx.bezierCurveTo(-r*.1,yy-r*.13,r*.25,yy+r*.17,r*.8,yy-r*.02);ctx.strokeStyle='#e1fff75e';ctx.lineWidth=r*.004;ctx.stroke();}
    }
    ctx.restore();
    for(let i=0;i<13;i++) {
      const xx=x-r*.85+hash(i+90)*r*1.7, yy=y-r*.85+hash(i+122)*r*1.7,rr=r*(.025+hash(i+39)*.09);
      ctx.beginPath();ctx.moveTo(xx-rr,yy);ctx.lineTo(xx-rr*.2,yy-rr*.7);ctx.lineTo(xx+rr*1.5,yy-rr*.35);ctx.lineTo(xx+rr*.6,yy+rr*.45);ctx.closePath();
      ctx.fillStyle=i%2?'#a9f9ec55':'#72e5ee77';ctx.fill();ctx.strokeStyle='#d5fff18c';ctx.lineWidth=Math.max(.5,r*.003);ctx.stroke();
      line(ctx,xx-rr*.2,yy-rr*.7,xx+rr*.6,yy+rr*.45,'#d5fff175',Math.max(.5,r*.003));
    }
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
