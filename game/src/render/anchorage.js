// Anchorage is scenery; the archived course is drawn from earned survey records.
const TAU = Math.PI * 2;
const ROUTE_TEAL = '#4FE0C4';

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
  ctx.fillStyle = '#425e74';
  ctx.strokeStyle = '#7595a9';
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
    strokeLine(ctx, 494, y, 567, y + 11, '#688aa2', 2);
  }
  strokeLine(ctx, 522, -78, 538, 76, '#87a2b6', 2);
  ctx.fillStyle = '#49677e';
  ctx.fillRect(422, -23, 112, 46);
  ctx.strokeStyle = '#8ba9b9';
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
  // The settlement veil is drawn next at .62 opacity, leaving this structure
  // and its rim at .38 effective opacity outside the receipt panel.
  ctx.translate(640, 419);
  ctx.rotate(-.19);
  const metal = ctx.createLinearGradient(-520, -280, 520, 280);
  metal.addColorStop(0, '#8aa6ba');
  metal.addColorStop(.43, '#4c6c83');
  metal.addColorStop(.72, '#6c8ba1');
  metal.addColorStop(1, '#3f5c72');
  ctx.beginPath();
  ctx.ellipse(0, 0, 500, 270, 0, 0, TAU);
  ctx.strokeStyle = metal;
  ctx.lineWidth = 38;
  ctx.stroke();
  for (const [rx, ry, color, width] of [
    [522, 292, ROUTE_TEAL, 2],
    [479, 249, '#152438', 6],
    [500, 270, '#5FE3C480', 1],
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
  // Four steady docking lights are placed on the exposed sides of the ring.
  // They remain warm points after the veil, without flashing or particles.
  for (const a of [.2, 1.55, 3.35, 4.75]) {
    const x = Math.cos(a) * 506, y = Math.sin(a) * 276;
    const glow = ctx.createRadialGradient(x, y, 0, x, y, 12);
    glow.addColorStop(0, '#F5B544cc');
    glow.addColorStop(1, '#F5B54400');
    ctx.fillStyle = glow;
    ctx.fillRect(x - 12, y - 12, 24, 24);
    ctx.fillStyle = '#F5B544';
    ctx.beginPath();
    ctx.arc(x, y, 3, 0, TAU);
    ctx.fill();
  }
  ctx.restore();
}

export function drawRouteArchive(ctx, world) {
  const visited = world.planets.filter(planet => planet.scanned)
    .sort((a, b) => (a.discoveredAt ?? 0) - (b.discoveredAt ?? 0));
  if (!visited.length) return;
  // One dot per earned world. Anchorage is a label, never an eighth node;
  // the archived course stops at the final survey, with no future-world preview.
  const course = visited.map((planet, index) => ({
    x: 246 + index / Math.max(1, world.planets.length - 1) * 788,
    y: index % 2 === 0 ? 724 : 744,
  }));
  ctx.save();
  const inheritedAlpha = ctx.globalAlpha;
  ctx.globalAlpha *= .5;
  ctx.strokeStyle = ROUTE_TEAL;
  ctx.fillStyle = ROUTE_TEAL;
  ctx.lineWidth = 2;
  ctx.lineCap = 'round';
  ctx.setLineDash([1, 5]);
  ctx.beginPath();
  course.forEach((point, index) => {
    if (index) ctx.lineTo(point.x, point.y);
    else ctx.moveTo(point.x, point.y);
  });
  ctx.stroke();
  ctx.setLineDash([]);
  for (const point of course) {
    ctx.beginPath();
    ctx.arc(point.x, point.y, 6.5, 0, TAU);
    ctx.fill();
  }
  ctx.globalAlpha = inheritedAlpha * .9;
  ctx.font = '12px monospace';
  ctx.textAlign = 'left';
  ctx.textBaseline = 'alphabetic';
  ctx.fillText('KESTREL ANCHORAGE', course[0].x, 705);
  ctx.textAlign = 'right';
  ctx.fillText(`${visited.length} WORLDS CHARTED`, course.at(-1).x, 705);
  ctx.restore();
}
