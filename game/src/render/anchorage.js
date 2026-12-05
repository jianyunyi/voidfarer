// Anchorage is scenery; the archived course is drawn from earned survey records.
const TAU = Math.PI * 2;
const MINT = '#5FE3C4';

function strokeLine(ctx, x1, y1, x2, y2, color, width = 1) {
  ctx.strokeStyle = color;
  ctx.lineWidth = width;
  ctx.beginPath();
  ctx.moveTo(x1, y1);
  ctx.lineTo(x2, y2);
  ctx.stroke();
}

function dockingArray(ctx, side) {
  ctx.save();
  ctx.scale(side, 1);
  // Broad radiator wings and a recessed docking spine remain visible beside
  // the receipt. The settlement veil supplies their final atmospheric dimming.
  ctx.fillStyle = '#172b3d';
  ctx.strokeStyle = '#4a667c';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(478, -92);
  ctx.lineTo(570, -74);
  ctx.lineTo(584, 65);
  ctx.lineTo(495, 89);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();
  for (let i = 0; i < 7; i++) {
    const y = -67 + i * 21;
    strokeLine(ctx, 494, y, 567, y + 11, '#344f68', 2);
  }
  strokeLine(ctx, 522, -78, 538, 76, '#4b6579', 2);
  ctx.fillStyle = '#263d50';
  ctx.fillRect(422, -23, 112, 46);
  ctx.strokeStyle = '#607c8c';
  ctx.strokeRect(422, -23, 112, 46);
  ctx.fillStyle = '#101c2b';
  ctx.fillRect(463, -16, 59, 32);
  for (let i = 0; i < 4; i++) {
    strokeLine(ctx, 471 + i * 12, -12, 471 + i * 12, 12, '#587384', 2);
  }
  strokeLine(ctx, 444, -16, 444, 16, '#5FE3C4b8', 3);
  ctx.restore();
}

export function drawAnchorageStructure(ctx, world) {
  ctx.save();
  ctx.translate(640, 419);
  ctx.rotate(-.19);
  const metal = ctx.createLinearGradient(-520, -280, 520, 280);
  metal.addColorStop(0, '#4a6279');
  metal.addColorStop(.43, '#23394d');
  metal.addColorStop(.72, '#344b60');
  metal.addColorStop(1, '#182a3b');
  ctx.beginPath();
  ctx.ellipse(0, 0, 500, 270, 0, 0, TAU);
  ctx.strokeStyle = metal;
  ctx.lineWidth = 38;
  ctx.stroke();
  for (const [rx, ry, color, width] of [
    [522, 292, '#4b697d', 2],
    [479, 249, '#152438', 6],
    [500, 270, '#5FE3C43d', 1],
  ]) {
    ctx.beginPath();
    ctx.ellipse(0, 0, rx, ry, 0, 0, TAU);
    ctx.strokeStyle = color;
    ctx.lineWidth = width;
    ctx.stroke();
  }
  // Radial trusses and repeated hull seams read as a station at thumbnail size.
  for (let i = 0; i < 16; i++) {
    const a = i * TAU / 16;
    const x = Math.cos(a), y = Math.sin(a);
    strokeLine(ctx, x * 480, y * 250, x * 520, y * 290, '#648096', 2);
    if (i % 2 === 0) {
      strokeLine(ctx, x * 346, y * 180, x * 481, y * 251, '#243d51', 12);
      strokeLine(ctx, x * 346, y * 180, x * 481, y * 251, '#4c6579', 1);
      ctx.fillStyle = '#20384a';
      ctx.fillRect(x * 500 - 17, y * 270 - 11, 34, 22);
      ctx.strokeStyle = '#577489';
      ctx.strokeRect(x * 500 - 17, y * 270 - 11, 34, 22);
    }
  }
  dockingArray(ctx, -1);
  dockingArray(ctx, 1);
  // Small steady navigation lights, with no flash or particle system.
  for (const a of [.2, 1.2, 2.4, 3.35, 4.3, 5.6]) {
    const x = Math.cos(a) * 506, y = Math.sin(a) * 276;
    const glow = ctx.createRadialGradient(x, y, 0, x, y, 12);
    glow.addColorStop(0, '#5FE3C488');
    glow.addColorStop(1, '#5FE3C400');
    ctx.fillStyle = glow;
    ctx.fillRect(x - 12, y - 12, 24, 24);
    ctx.fillStyle = world.docked ? MINT : '#819bad';
    ctx.fillRect(x - 2, y - 1, 4, 2);
  }
  ctx.restore();
}

export function drawRouteArchive(ctx, world) {
  const visited = world.planets.filter(planet => planet.scanned)
    .sort((a, b) => (a.discoveredAt ?? 0) - (b.discoveredAt ?? 0));
  if (!visited.length) return;
  const sites = [world.station, ...visited];
  const minX = Math.min(...sites.map(site => site.x));
  const maxX = Math.max(...sites.map(site => site.x));
  const minY = Math.min(...sites.map(site => site.y));
  const maxY = Math.max(...sites.map(site => site.y));
  const point = site => ({
    x: 455 + (site.x - minX) / Math.max(1, maxX - minX) * 523,
    y: 591 + (site.y - minY) / Math.max(1, maxY - minY) * 30,
  });
  ctx.save();
  ctx.font = '10px monospace';
  ctx.textAlign = 'left';
  ctx.textBaseline = 'alphabetic';
  ctx.fillStyle = '#8190a6';
  ctx.fillText('ARCHIVED ROUTE', 283, 609);
  const course = [...sites];
  if ((world.summary?.delivered ?? world.delivered ?? 0) > 0) course.push(world.station);
  ctx.beginPath();
  course.forEach((site, index) => {
    const p = point(site);
    if (index) ctx.lineTo(p.x, p.y);
    else ctx.moveTo(p.x, p.y);
  });
  ctx.strokeStyle = '#5FE3C44f';
  ctx.lineWidth = 1;
  ctx.stroke();
  for (const planet of visited) {
    const p = point(planet);
    ctx.beginPath();
    ctx.arc(p.x, p.y, 5.5, 0, TAU);
    ctx.fillStyle = '#5FE3C417';
    ctx.fill();
    ctx.beginPath();
    ctx.arc(p.x, p.y, 2.6, 0, TAU);
    ctx.fillStyle = MINT;
    ctx.fill();
  }
  const home = point(world.station);
  ctx.strokeStyle = '#819bad';
  ctx.strokeRect(home.x - 3, home.y - 3, 6, 6);
  ctx.restore();
}
