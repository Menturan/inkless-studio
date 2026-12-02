/**
 * Turns SVG path data (as used by the Tabler outline icons) into polylines. Handles M L H V C S Q T A Z,
 * absolute and relative. Development-time only: used by `generate-dot-to-dot-pictures.mjs`.
 */

const COMMAND_ARGUMENTS = { M: 2, L: 2, H: 1, V: 1, C: 6, S: 4, Q: 4, T: 2, A: 7, Z: 0 };

function tokenize(data) {
  const tokens = [];
  const pattern = /([a-zA-Z])|(-?(?:\d+\.?\d*|\.\d+)(?:e[-+]?\d+)?)/gi;
  let match;
  while ((match = pattern.exec(data)) !== null) {
    tokens.push(match[1] !== undefined ? match[1] : Number.parseFloat(match[2]));
  }
  return tokens;
}

/** Arc flags may be written without separators ("a1 1 0 00.5.5"); re-split those for arc commands. */
function normaliseArcs(data) {
  // Insert spaces so that flag digits are separate numbers. Only needed for the compact form.
  return data.replace(/([aA])([^a-zA-Z]*)/g, (_all, letter, body) => {
    const numbers = [];
    let rest = body.trim();
    const read = () => {
      const m = /^[\s,]*(-?(?:\d+\.?\d*|\.\d+)(?:e[-+]?\d+)?)/i.exec(rest);
      if (!m) return null;
      rest = rest.slice(m[0].length);
      return m[1];
    };
    const readFlag = () => {
      const m = /^[\s,]*([01])/.exec(rest);
      if (!m) return null;
      rest = rest.slice(m[0].length);
      return m[1];
    };
    for (;;) {
      const rx = read();
      if (rx === null) break;
      const ry = read();
      const rot = read();
      const large = readFlag();
      const sweep = readFlag();
      const x = read();
      const y = read();
      if ([ry, rot, large, sweep, x, y].includes(null)) break;
      numbers.push(rx, ry, rot, large, sweep, x, y);
    }
    return `${letter} ${numbers.join(' ')} `;
  });
}

function arcPoints(x1, y1, rx, ry, phiDeg, large, sweep, x2, y2, steps) {
  if (rx === 0 || ry === 0) return [[x2, y2]];
  const phi = (phiDeg * Math.PI) / 180;
  const cos = Math.cos(phi);
  const sin = Math.sin(phi);
  const dx = (x1 - x2) / 2;
  const dy = (y1 - y2) / 2;
  const x1p = cos * dx + sin * dy;
  const y1p = -sin * dx + cos * dy;
  rx = Math.abs(rx);
  ry = Math.abs(ry);
  const lambda = (x1p * x1p) / (rx * rx) + (y1p * y1p) / (ry * ry);
  if (lambda > 1) {
    const s = Math.sqrt(lambda);
    rx *= s;
    ry *= s;
  }
  const num = rx * rx * ry * ry - rx * rx * y1p * y1p - ry * ry * x1p * x1p;
  const den = rx * rx * y1p * y1p + ry * ry * x1p * x1p;
  let coef = Math.sqrt(Math.max(0, num / den));
  if (large === sweep) coef = -coef;
  const cxp = (coef * rx * y1p) / ry;
  const cyp = (-coef * ry * x1p) / rx;
  const cx = cos * cxp - sin * cyp + (x1 + x2) / 2;
  const cy = sin * cxp + cos * cyp + (y1 + y2) / 2;
  const angle = (ux, uy, vx, vy) => {
    const a = Math.atan2(ux * vy - uy * vx, ux * vx + uy * vy);
    return a;
  };
  const theta1 = angle(1, 0, (x1p - cxp) / rx, (y1p - cyp) / ry);
  let delta = angle((x1p - cxp) / rx, (y1p - cyp) / ry, (-x1p - cxp) / rx, (-y1p - cyp) / ry);
  if (!sweep && delta > 0) delta -= 2 * Math.PI;
  if (sweep && delta < 0) delta += 2 * Math.PI;
  const points = [];
  const count = Math.max(2, Math.ceil((Math.abs(delta) / (2 * Math.PI)) * steps));
  for (let i = 1; i <= count; i++) {
    const t = theta1 + (delta * i) / count;
    const ex = rx * Math.cos(t);
    const ey = ry * Math.sin(t);
    points.push([cos * ex - sin * ey + cx, sin * ex + cos * ey + cy]);
  }
  return points;
}

function cubicPoints(p0, p1, p2, p3, steps) {
  const points = [];
  for (let i = 1; i <= steps; i++) {
    const t = i / steps;
    const u = 1 - t;
    points.push([
      u * u * u * p0[0] + 3 * u * u * t * p1[0] + 3 * u * t * t * p2[0] + t * t * t * p3[0],
      u * u * u * p0[1] + 3 * u * u * t * p1[1] + 3 * u * t * t * p2[1] + t * t * t * p3[1],
    ]);
  }
  return points;
}

/**
 * Returns subpaths: `{ points: [x, y][], closed: boolean }`.
 * `steps` is the number of segments for a full curve (cubic) or circle (arc).
 */
export function flattenPath(data, steps = 24) {
  const tokens = tokenize(normaliseArcs(data));
  const subpaths = [];
  let current = null;
  let x = 0;
  let y = 0;
  let startX = 0;
  let startY = 0;
  let lastControl = null;
  let lastQuad = null;
  let command = null;
  let index = 0;
  const start = (px, py) => {
    current = { points: [[px, py]], closed: false };
    subpaths.push(current);
    startX = px;
    startY = py;
  };
  const push = (points) => {
    if (current === null) start(x, y);
    for (const p of points) current.points.push(p);
  };
  while (index < tokens.length) {
    const token = tokens[index];
    if (typeof token === 'string') {
      command = token;
      index += 1;
      if (command === 'z' || command === 'Z') {
        if (current !== null) {
          current.closed = true;
          x = startX;
          y = startY;
          current = null;
        }
        lastControl = null;
        lastQuad = null;
        continue;
      }
    } else if (command === null) {
      throw new Error('Path data must start with a command');
    } else if (command === 'M') command = 'L';
    else if (command === 'm') command = 'l';
    const upper = command.toUpperCase();
    const relative = command !== upper;
    const count = COMMAND_ARGUMENTS[upper];
    const args = tokens.slice(index, index + count);
    if (args.length < count) break;
    index += count;
    const ox = relative ? x : 0;
    const oy = relative ? y : 0;
    switch (upper) {
      case 'M':
        x = ox + args[0];
        y = oy + args[1];
        start(x, y);
        lastControl = null;
        lastQuad = null;
        break;
      case 'L':
        x = ox + args[0];
        y = oy + args[1];
        push([[x, y]]);
        lastControl = null;
        lastQuad = null;
        break;
      case 'H':
        x = (relative ? x : 0) + args[0];
        push([[x, y]]);
        lastControl = null;
        lastQuad = null;
        break;
      case 'V':
        y = (relative ? y : 0) + args[0];
        push([[x, y]]);
        lastControl = null;
        lastQuad = null;
        break;
      case 'C': {
        const p1 = [ox + args[0], oy + args[1]];
        const p2 = [ox + args[2], oy + args[3]];
        const p3 = [ox + args[4], oy + args[5]];
        push(cubicPoints([x, y], p1, p2, p3, steps));
        x = p3[0];
        y = p3[1];
        lastControl = p2;
        lastQuad = null;
        break;
      }
      case 'S': {
        const p1 = lastControl ? [2 * x - lastControl[0], 2 * y - lastControl[1]] : [x, y];
        const p2 = [ox + args[0], oy + args[1]];
        const p3 = [ox + args[2], oy + args[3]];
        push(cubicPoints([x, y], p1, p2, p3, steps));
        x = p3[0];
        y = p3[1];
        lastControl = p2;
        lastQuad = null;
        break;
      }
      case 'Q':
      case 'T': {
        let q1;
        let end;
        if (upper === 'Q') {
          q1 = [ox + args[0], oy + args[1]];
          end = [ox + args[2], oy + args[3]];
        } else {
          q1 = lastQuad ? [2 * x - lastQuad[0], 2 * y - lastQuad[1]] : [x, y];
          end = [ox + args[0], oy + args[1]];
        }
        const c1 = [x + (2 / 3) * (q1[0] - x), y + (2 / 3) * (q1[1] - y)];
        const c2 = [end[0] + (2 / 3) * (q1[0] - end[0]), end[1] + (2 / 3) * (q1[1] - end[1])];
        push(cubicPoints([x, y], c1, c2, end, steps));
        x = end[0];
        y = end[1];
        lastQuad = q1;
        lastControl = null;
        break;
      }
      case 'A': {
        const ex = ox + args[5];
        const ey = oy + args[6];
        push(
          arcPoints(x, y, args[0], args[1], args[2], args[3] !== 0, args[4] !== 0, ex, ey, steps),
        );
        x = ex;
        y = ey;
        lastControl = null;
        lastQuad = null;
        break;
      }
      default:
        throw new Error(`Unsupported path command ${command}`);
    }
  }
  return subpaths;
}
