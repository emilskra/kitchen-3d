// The kitchen itself, in millimetres, taken from the cabinet drawings.
// x runs along the sink wall (0 = front edge of the hob counter), z runs along the hob wall (0 = sink wall), y is up.
// buildKitchen returns plain data; engine.js turns it into meshes.
function buildKitchen(layout) {
  const parts = [], groups = {}, stacks = [], leds = [];
  let cur = 'static';

  // ---- shape helpers -------------------------------------------------------
  // o.d: light texel size in mm, o.h: grain runs sideways, o.skip: faces not drawn ('-x+y'), o.nocast: throws no shadow
  function box(slot, x0, x1, y0, y1, z0, z1, o = {}) {
    parts.push({ slot, g: cur, box: [x0, x1, y0, y1, z0, z1], ...o });
  }
  // f(u,v) -> [x,y,z], w and h: rough size in mm
  function surf(slot, f, nu, nv, w, h, o = {}) { parts.push({ slot, g: cur, f, nu, nv, w, h, ...o }); }
  const T = Math.PI * 2;
  // turned shape: profile [[radius, y], ...]
  function lathe(slot, x, z, prof, o = {}) {
    let len = 0, R = 0;
    prof.forEach((p, i) => { R = Math.max(R, p[0]); if (i) len += Math.hypot(p[0] - prof[i - 1][0], p[1] - prof[i - 1][1]); });
    const n = prof.length - 1;
    surf(slot, (u, v) => { const t = v * n, i = Math.min(n - 1, t | 0), k = t - i, r = prof[i][0] + (prof[i + 1][0] - prof[i][0]) * k, y = prof[i][1] + (prof[i + 1][1] - prof[i][1]) * k;
      return [x + r * Math.cos(-u * T), y, z + r * Math.sin(-u * T)]; }, o.nu || 28, n, Math.max(40, T * R), Math.max(20, len), { d: 9, flat: 1, ...o });
  }
  const cyl = (slot, x, z, r, y0, y1, o) => lathe(slot, x, z, [[0, y0], [r, y0], [r, y1], [0, y1]], o);
  const ball = (slot, x, y, z, r, sq = 1) => surf(slot, (u, v) => { const a = v * Math.PI, s = Math.sin(a); return [x + r * s * Math.cos(-u * T) * sq, y - r * Math.cos(a), z + r * s * Math.sin(-u * T)]; }, 18, 12, T * r, Math.PI * r, { d: 9 });
  // round bar along a list of points
  function tube(slot, pts, r, o = {}) {
    const n = pts.length - 1, sub = (a, b) => a.map((v, i) => v - b[i]), norm = a => { const l = Math.hypot(...a) || 1; return a.map(v => v / l); };
    const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
    let len = 0; for (let i = 0; i < n; i++) len += Math.hypot(...sub(pts[i + 1], pts[i]));
    surf(slot, (u, v) => { const i = Math.round(v * n), d = norm(sub(pts[Math.min(n, i + 1)], pts[Math.max(0, i - 1)]));
      const a = norm(cross(d, Math.abs(d[1]) > .95 ? (o.up || [1, 0, 0]) : [0, 1, 0])), b = cross(a, d), c = Math.cos(u * T) * r, s = Math.sin(u * T) * r;
      return pts[i].map((p, k) => p + a[k] * c + b[k] * s); }, o.nu || 12, n, T * r, len, { d: 9, ...o });
  }
  function group(id, def, fn) { const p = cur; groups[id] = { ...def, parent: p }; cur = id; fn(); cur = p; }

  // A cabinet front. w: 'H' hob wall (faces +x, a = z), 'S' sink wall (faces +z, a = x), 'I' peninsula (faces -z, a = x)
  // o.max: how far a hinged front can open, in degrees, where a deeper cabinet stands next to it
  // plane: the front face. how: lo/hi = hinge side, top = lifts, drop = folds down, pull = drawer
  let doorN = 0;
  function front(slot, w, a0, a1, y0, y1, plane, how, extra, o = {}) {
    const g = 1.5, t = 18, A0 = a0 + g, A1 = a1 - g, Y0 = y0 + g, Y1 = y1 - g;
    const draw = () => {
      if (w === 'H') box(slot, plane - t, plane, Y0, Y1, A0, A1, { d: 9, ...o });
      else if (w === 'S') box(slot, A0, A1, Y0, Y1, plane - t, plane, { d: 9, ...o });
      else box(slot, A0, A1, Y0, Y1, plane, plane + t, { d: 9, ...o });
      if (extra) extra();
    };
    if (!how) return draw();
    const at = (a, y) => w === 'H' ? [plane, y, a] : [a, y, plane], s = w === 'H' ? 1 : w === 'S' ? -1 : 1, deg = Math.PI / 180;
    let def;
    if (how === 'pull') def = { move: w === 'H' ? [380, 0, 0] : [0, 0, 380] };
    else if (how === 'top') def = { pivot: at(0, Y1), axis: w === 'H' ? 'z' : 'x', angle: s * 82 * deg };
    else if (how === 'drop') def = { pivot: at(0, Y0), axis: 'z', angle: -84 * deg };
    else def = { pivot: at(how === 'lo' ? A0 : A1, 0), axis: 'y', angle: (how === 'lo' ? s : -s) * (o.max || 98) * deg };
    group('door' + (++doorN), { ...def, door: 1 }, draw);
  }
  // An open box: back at b0, front edge at b1 (b = depth direction), with shelves
  function carcass(w, a0, a1, y0, y1, b0, b1, shelves = [], o = {}) {
    const B = (A0, A1, Y0, Y1, D0, D1, q) => w === 'H' ? box('carc', D0, D1, Y0, Y1, A0, A1, { d: 26, ...q }) : box('carc', A0, A1, Y0, Y1, D0, D1, { d: 26, ...q });
    const t = 18;
    B(a0, a0 + t, y0, y1, b0, b1); B(a1 - t, a1, y0, y1, b0, b1);
    B(a0 + t, a1 - t, y0, y0 + t, b0, b1); if (!o.notop) B(a0 + t, a1 - t, y1 - t, y1, b0, b1);
    B(a0 + t, a1 - t, y0 + t, y1 - (o.notop ? 0 : t), b0, b0 + 5);
    for (const s of shelves) B(a0 + t, a1 - t, s - 9, s + 9, b0 + 5, b1 - 18);
  }
  // Drawer box behind a front on the hob wall
  const drawer = (z0, z1, y0, h, plane) => () => {
    const x1 = plane - 18, x0 = x1 - 470, q = { d: 22 };
    box('carc', x0, x1, y0, y0 + 12, z0, z1, q); box('carc', x0, x1, y0 + 12, y0 + h, z0, z0 + 13, q);
    box('carc', x0, x1, y0 + 12, y0 + h, z1 - 13, z1, q); box('carc', x0, x0 + 13, y0 + 12, y0 + h, z0 + 13, z1 - 13, q);
  };

  // ---- room ----------------------------------------------------------------
  const TOP = 2950, wq = { d: 15 };
  box('floor', -610, 3900, -60, 0, 0, 3800, { d: 13, nocast: 1, skip: '-y-x-z' });
  box('wall', -710, -610, 0, TOP, 250, 3365, { ...wq, skip: '-x-y' });          // hob wall
  box('wall', -710, -361, 0, TOP, 1718, 2590, { ...wq, skip: '-x-y' });         // it steps out behind the tall cabinet
  box('wall', -710, 805, 0, TOP, -100, 250, { ...wq, skip: '-x-y-z' });         // sink wall steps out by the corner
  box('wall', 805, 3750, 0, TOP, -100, 0, { ...wq, skip: '-x-y-z' });           // sink wall
  box('ceil', -610, 3750, TOP, TOP + 40, 0, 3800, { d: 40, nocast: 1, skip: '-x+x+y-z+z' });
  surf('dark', (u, v) => [262 + 76 * v * Math.cos(u * T), 2869 + 76 * v * Math.sin(u * T), 251.5], 28, 1, 150, 80, { d: 20, nocast: 1 });
  box('wall', 2810, 3750, 0, 70, 0, 12, { d: 12 }); box('wall', -610, -598, 0, 70, 3205, 3365, { d: 12 }); // skirting

  // ---- oven tower ----------------------------------------------------------
  box('tall', -610, 0, 0, 2850, 3183, 3201);
  carcass('H', 2583, 3183, 1488, 2850, -608, -30, [1795, 2106, 2426]);
  carcass('H', 2583, 3183, 100, 505, -608, -30, [], { notop: 1 });
  box('tall', -70, -55, 0, 100, 2583, 3183);
  front('tall', 'H', 2583, 3183, 100, 451, -10, 'pull', drawer(2602, 3164, 125, 230, -10));
  box('metal', -30, -25, 452, 504, 2583, 3183, { d: 12 });
  front('tall', 'H', 2583, 3183, 1488, 2846, -10, 'hi');
  // oven
  box('dark', -600, -34, 506, 1486, 2590, 3176, { d: 40 });
  box('app', -34, -12, 985, 1098, 2586, 3180, { d: 9 });
  box('screen', -13, -10.5, 1012, 1072, 2850, 2916, { d: 9 });
  for (const z of [2745, 3020]) latheX('app', -12, 1042, z, 20, 26);
  group('oven', { pivot: [-12, 512, 0], axis: 'z', angle: -84 * Math.PI / 180, door: 1 }, () => {
    box('app', -34, -12, 508, 590, 2586, 3180, { d: 9 }); box('glass', -34, -12, 590, 981, 2586, 3180, { d: 9 });
    tube('app', [[28, 940, 2632], [28, 940, 2880], [28, 940, 3134]], 9);
    for (const z of [2660, 3106]) box('app', -12, 28, 934, 946, z - 7, z + 7, { d: 9 });
  });
  // microwave
  box('app', -34, -12, 1101, 1486, 2586, 3180, { d: 9 });
  box('glass', -13, -9, 1142, 1430, 2634, 3132, { d: 9 }); box('screen', -10, -8, 1210, 1370, 2745, 3020, { d: 9 });
  latheX('app', -9, 1170, 2883, 11, 10);
  function latheX(slot, x, y, z, r, len) {
    const prof = [[r, 0], [r, len], [0, len]], n = 2;
    surf(slot, (u, v) => { const t = v * n, i = Math.min(1, t | 0), k = t - i, R = prof[i][0] + (prof[i + 1][0] - prof[i][0]) * k, d = prof[i][1] + (prof[i + 1][1] - prof[i][1]) * k; return [x + d, y + R * Math.cos(-u * T), z + R * Math.sin(-u * T)]; }, 24, n, 60, 40, { d: 9, flat: 1 });
  }

  // ---- tall shallow cabinet, 856 wide, stands on the counter ---------------
  // open: the doors stop at n0, level with the door above the microwave, and the counter runs on underneath to the oven tower
  const open = layout.nook === 'open', n0 = open ? 1488 : 926;
  box('tall', -361, 0, n0, 2850, 1708, 1726);
  carcass('H', 1726, 2583, open ? n0 + 18 : n0, 2850, -359, -30, open ? [1917, 2314, 2593] : [1231, 1592, 1917, 2314, 2593]);
  front('tall', 'H', 2154.5, 2583, n0, 2846, -10, 'hi');
  front('tall', 'H', 1726, 2154.5, n0, 2846, -10, 'lo');
  if (open) {
    box('tall', -359, -12, n0, n0 + 18, 1726, 2583);                      // underside
    box('tall', -361, -10, 926, n0, 2565, 2583);                          // finished side of the oven tower
    box('splash', -600, -351, 926, n0, 1708, 1718, { d: 8 }); box('splash', -361, -351, 926, n0, 1718, 2565, { d: 8 });
  }
  // crockery behind the doors
  for (const [y, z] of open ? [[n0 + 36, 2350], [1926, 1960]] : [[1240, 1900], [1601, 2350], [1926, 1960]]) { bowls(-200, y, z, 3); plates(-200, y, z + 210, 6); }

  // ---- lower cabinets, hob wall --------------------------------------------
  const pen = layout.pen;
  carcass('H', 662, 1528, 100, 880, -608, -30, [], { notop: 1 });
  carcass('H', 1528, 1728, 100, 880, -608, -30, [], { notop: 1 });
  front('base', 'H', 599, 662, 100, 860, -10);
  front('base', 'H', 662, 1528, 681, 860, -10, 'pull', drawer(682, 1508, 705, 90, -10));
  front('base', 'H', 662, 1528, 505, 681, -10, 'pull', drawer(682, 1508, 525, 110, -10));
  front('base', 'H', 662, 1528, 100, 451, -10, 'pull', drawer(682, 1508, 125, 230, -10));
  box('metal', -30, -25, 452, 504, 662, 1528, { d: 12 });
  front('base', 'H', 1528, 1728, 100, 860, -10, 'pull', () => {           // bottle pull-out
    for (const y of [150, 500]) {
      box('carc', -500, -40, y, y + 6, 1560, 1696, { d: 20 });
      for (const z of [1560, 1692]) box('metal', -500, -40, y + 80, y + 85, z, z + 4, { d: 20 });
      for (let i = 0; i < 4; i++) lathe(i % 2 ? 'soap' : 'screen', -440 + i * 105, 1628, [[0, y + 6], [36, y + 6], [36, y + 170], [13, y + 225], [13, y + 275], [0, y + 275]], { nu: 16 });
    }
  });
  box('base', -70, -55, 0, 100, 554, pen === 'none' ? 2583 : 1998);
  box('metal', -30, -25, 861, 886, 560, pen === 'none' ? 2583 : 2000, { d: 12 });
  if (pen === 'none') { front('base', 'H', 1728, 2155.5, 100, 860, -10, 'lo'); front('base', 'H', 2155.5, 2583, 100, 860, -10, 'hi'); carcass('H', 1728, 2583, 100, 880, -359, -30, [480], { notop: 1 }); }
  else front('base', 'H', 1728, 1995, 100, 860, -10);

  // ---- peninsula, 1026 x 600 -----------------------------------------------
  const penEnd = pen === 'bar' ? 1426 : 1026;
  if (pen !== 'none') {
    box('island', 1006, 1024, 0, 886, 1987, 2581);
    box('island', -8, 1006, 0, 886, 2563, 2581);
    carcass('S', 0, 1006, 100, 880, 2013, 2561, [], { notop: 1 }); box('carc', 18, 988, 471, 489, 2013, 2560, { d: 26 });
    parts.splice(parts.length - 2, 1); // its back would close the door side, the end panel already closes the other
    front('island', 'I', 6, 506, 100, 860, 1993, 'lo'); front('island', 'I', 506, 1006, 100, 860, 1993, 'hi');
    box('metal', 0, 1006, 861, 886, 2008, 2013, { d: 12 });
    box('island', 0, 1006, 0, 100, 2038, 2053);
    if (pen === 'bar') { box('island', 1404, 1422, 0, 886, 1990, 2576); stool(1240, 1800, 0); stool(1240, 2770, 1); }
  }
  function stool(x, z) {
    lathe('block', x, z, [[0, 640], [165, 640], [172, 650], [172, 668], [160, 676], [0, 676]], { nu: 36 });
    for (const [a, b] of [[1, 1], [1, -1], [-1, 1], [-1, -1]]) tube('metal', [[x + a * 95, 642, z + b * 95], [x + a * 125, 320, z + b * 125], [x + a * 155, 0, z + b * 155]], 9);
    surf('metal', (u, v) => { const r = 178 + 7 * Math.cos(v * T); return [x + r * Math.cos(u * T), 220 + 7 * Math.sin(v * T), z + r * Math.sin(u * T)]; }, 36, 8, 1100, 44, { d: 14 });
  }

  // ---- lower cabinets, sink wall -------------------------------------------
  carcass('S', 51, 870, 100, 880, 252, 579, [480], { notop: 1 });
  carcass('S', 870, 2070, 100, 880, 2, 579, [], { notop: 1 });
  front('base', 'S', -10, 51, 100, 860, 599);
  front('base', 'S', 51, 460.5, 100, 860, 599, 'lo'); front('base', 'S', 460.5, 870, 100, 860, 599, 'hi');
  front('base', 'S', 870, 1470, 100, 860, 599, 'lo'); front('base', 'S', 1470, 2070, 100, 860, 599, 'hi');
  box('base', -55, 2070, 0, 100, 540, 554);
  box('metal', -25, 2070, 861, 886, 579, 584, { d: 12 });

  // ---- fridge column, 736 wide ---------------------------------------------
  box('tall', 2070, 2088, 0, 2850, 0, 610); box('tall', 2788, 2806, 0, 2850, 0, 610);
  box('tall', 2088, 2788, 0, 100, 540, 554);
  carcass('S', 2088, 2788, 100, 860, 2, 579, [360, 600]); carcass('S', 2088, 2788, 889, 1990, 2, 579, [1150, 1420, 1700]); carcass('S', 2088, 2788, 1990, 2850, 2, 579, [2420]);
  front('tall', 'S', 2088, 2788, 100, 860, 599, 'hi'); front('tall', 'S', 2088, 2788, 889, 1990, 599, 'hi'); front('tall', 'S', 2088, 2788, 1990, 2846, 599, 'hi');
  box('metal', 2088, 2788, 861, 888, 579, 584, { d: 12 });

  // The sink sits sk mm further right than drawn: its rim ends 60 mm from the fridge column and the bowl still fits the 1200 cabinet.
  const sk = 144;
  // ---- countertop, 40 thick, top at 926 ------------------------------------
  const c0 = 886, c1 = 926, cq = { d: 8, h: 1 }, cz = { d: 8 };
  box('counter', -610, 805, c0, c1, 250, 610, cq);
  box('counter', 805, 1085 + sk, c0, c1, 0, 610, cq); box('counter', 1860 + sk, 2070, c0, c1, 0, 610, cq);
  box('counter', 1085 + sk, 1860 + sk, c0, c1, 0, 82, cq); box('counter', 1085 + sk, 1860 + sk, c0, c1, 528, 610, cq);
  box('counter', -610, 0, c0, c1, 610, 1726, cz);
  if (pen === 'none') box('counter', -361, 0, c0, c1, 1726, 2583, cz);
  else { box('counter', -361, 0, c0, c1, 1726, 1983, cz); box('counter', -361, penEnd, c0, c1, 1983, 2583, cq); }

  // ---- sink and tap ---------------------------------------------------------
  const sq = { d: 7 };
  box('bowl', 1079 + sk, 1866 + sk, 924, 929, 75, 95, sq); box('bowl', 1079 + sk, 1866 + sk, 924, 929, 515, 535, sq);
  box('bowl', 1079 + sk, 1099 + sk, 924, 929, 95, 515, sq); box('bowl', 1846 + sk, 1866 + sk, 924, 929, 95, 515, sq);
  box('bowl', 1097 + sk, 1848 + sk, 730, 734, 93, 517, sq);
  box('bowl', 1095 + sk, 1099 + sk, 734, 925, 93, 517, sq); box('bowl', 1846 + sk, 1850 + sk, 734, 925, 93, 517, sq);
  box('bowl', 1099 + sk, 1846 + sk, 734, 925, 91, 95, sq); box('bowl', 1099 + sk, 1846 + sk, 734, 925, 515, 519, sq);
  cyl('iron', 1472 + sk, 305, 45, 733, 736);
  const tap = []; for (let i = 0; i <= 5; i++) tap.push([1472 + sk, 926 + i * 50, 45]);
  for (let i = 1; i <= 14; i++) { const a = i / 14 * Math.PI; tap.push([1472 + sk, 1176 + 105 * Math.sin(a), 150 - 105 * Math.cos(a)]); }
  tap.push([1472 + sk, 1130, 255]);
  tube('metal', tap, 13, { nu: 16 }); cyl('metal', 1472 + sk, 45, 24, 926, 938);
  tube('metal', [[1484 + sk, 985, 45], [1520 + sk, 990, 45], [1560 + sk, 1000, 45]], 6);

  // ---- gas hob, 573 wide ----------------------------------------------------
  box('glass', -562, -52, 926, 933, 815, 1388, { d: 7 });
  for (const [x, z, r] of [[-430, 960, 44], [-430, 1243, 52], [-205, 960, 36], [-205, 1243, 44]]) {
    lathe('bowl', x, z, [[r + 14, 933], [r + 10, 940], [r, 941]], { nu: 32 }); lathe('iron', x, z, [[r, 941], [r, 950], [r - 6, 955], [0, 956]], { nu: 32 });
    for (let i = 0; i < 4; i++) { const a = i * Math.PI / 2 + Math.PI / 4, c = Math.cos(a), s = Math.sin(a);
      tube('iron', [[x + c * 26, 972, z + s * 26], [x + c * 80, 972, z + s * 80], [x + c * 104, 966, z + s * 104], [x + c * 106, 934, z + s * 106]], 5.5, { nu: 8 }); }
  }
  for (const z of [880, 1012, 1186, 1318]) cyl('app', -88, z, 15, 933, 957, { nu: 20 });

  // ---- backsplash -----------------------------------------------------------
  const pq = { d: 8 }, mid = layout.mid, sy = mid === 'shelf' ? 2431 : 1524;
  box('splash', -610, -600, 926, 1524, 260, open ? 1718 : 1708, pq);
  box('splash', -610, 815, 926, sy, 250, 260, pq); box('splash', 805, 815, 926, sy, 0, 250, pq); box('splash', 815, 2070, 926, sy, 0, 10, pq);

  // ---- upper cabinets, hob wall ---------------------------------------------
  const u0 = 1524, u1 = 2427;
  const uEnd = mid === 'shelf' ? 432 : 385;                              // with shelves the cabinet gets its own side panel
  carcass('H', mid === 'shelf' ? 450 : 262, 1708, u0 + 18, 2429, -600, -250, [1984]);
  box('upper', -600, -232, u0, u0 + 18, uEnd, 1708);
  front('upper', 'H', 1079, 1708, u0, u1, -230, 'hi', null, { max: 88 }); front('upper', 'H', 450, 1079, u0, u1, -230, 'lo');
  if (mid === 'shelf') box('upper', -600, -230, u0, 2429, 432, 450); else front('upper', 'H', 385, 450, u0, u1, -230);
  carcass('H', 262, 1708, 2449, 2850, -532, -30); box('upper', -532, -28, 2431, 2449, 262, 1708);
  front('upper', 'H', 662, 1708, 2431, 2846, -10, 'top'); front('upper', 'H', 599, 662, 2431, 2846, -10);

  // ---- upper cabinets, sink wall --------------------------------------------
  carcass('S', 51, 870, 2449, 2850, 252, 579); carcass('S', 870, 2070, 2449, 2850, 2, 579);
  box('upper', -30, 870, 2431, 2449, 252, 581); box('upper', 870, 2070, 2431, 2449, 2, 581);
  front('upper', 'S', -10, 51, 2431, 2846, 599); front('upper', 'S', 51, 870, 2431, 2846, 599, 'top'); front('upper', 'S', 870, 2070, 2431, 2846, 599, 'top');
  if (mid === 'shelf') {
    for (const y of [1540, 1960]) { box('shelf', -596, 805, y, y + 36, 260, 385, { h: 1 }); box('shelf', 805, 2070, y, y + 36, 10, 385, { h: 1 }); }
    let y = 1576; plates(1000, y, 210, 7); bowls(1230, y, 210, 4); glasses(1420, y, 200, 4); jar(1800, y, 210, 60, 170); jar(1930, y, 200, 48, 130); jar(100, y, 322, 40, 150); jar(200, y, 322, 36, 110); glasses(420, y, 322, 3, 1);
    y = 1996; jar(1040, y, 200, 85, 210, 'clayp'); bowls(1330, y, 200, 3); plant(1780, y, 210, .8); jar(560, y, 322, 42, 160); jar(20, y, 322, 40, 120, 'clayp');
  } else {
    carcass('S', -228, 870, u0 + 18, 2429, 252, 365, [1986]); carcass('S', 870, 2070, u0 + 18, 2429, 2, 365, [mid === 'lift' ? 1989 : 1986]);
    box('upper', -228, 870, u0, u0 + 18, 252, 367); box('upper', 870, 2070, u0, u0 + 18, 2, 367);
    front('upper', 'S', -230, -162, u0, u1, 385); front('upper', 'S', -162, 354, u0, u1, 385, 'lo'); front('upper', 'S', 354, 870, u0, u1, 385, 'hi');
    if (mid === 'cab') { front('upper', 'S', 870, 1470, u0, u1, 385, 'lo'); front('upper', 'S', 1470, 2070, u0, u1, 385, 'hi', null, { max: 88 }); }
    else front('upper', 'S', 870, 2070, 1989, u1, 385, 'top', () => {     // two-part lift-up front, as drawn
      group('fold', { pivot: [0, 1990.5, 385], axis: 'x', angle: 150 * Math.PI / 180 }, () => box('upper', 871.5, 2068.5, u0 + 1.5, 1987.5, 367, 385, { d: 9 }));
    });
  }

  // ---- light under the upper cabinets ---------------------------------------
  const lh = 1518, ls = mid === 'shelf' ? 1534 : 1518;
  box('led', -330, -318, lh, lh + 6, 470, 1690, { nocast: 1, d: 12 });
  box('led', mid === 'shelf' ? -590 : -140, 805, ls, ls + 6, 330, 342, { nocast: 1, d: 12 }); box('led', 805, 2060, ls, ls + 6, 330, 342, { nocast: 1, d: 12 });
  for (let i = 0; i < 12; i++) leds.push([-324, lh - 6, 470 + (i + .5) / 12 * 1220]);
  for (let i = 0; i < 20; i++) leds.push([-120 + (i + .5) / 20 * 2180, ls - 6, 336]);
  if (open) { box('led', -110, -98, n0 - 6, n0, 1746, 2545, { nocast: 1, d: 12 }); for (let i = 0; i < 8; i++) leds.push([-104, n0 - 12, 1746 + (i + .5) / 8 * 799]); }

  // ---- things on the counter -------------------------------------------------
  function plates(x, y, z, n) { for (let i = 0; i < n; i++) lathe('plate', x, z, [[60, y + i * 9], [110, y + 12 + i * 9], [112, y + 15 + i * 9], [60, y + 5 + i * 9], [0, y + 5 + i * 9]], { nu: 30, d: 14 }); }
  function bowls(x, y, z, n) { for (let i = 0; i < n; i++) lathe('plate', x, z, [[32, y + i * 20], [62, y + 26 + i * 20], [74, y + 62 + i * 20], [70, y + 62 + i * 20], [56, y + 28 + i * 20], [0, y + 12 + i * 20]], { nu: 28, d: 14 }); }
  function glasses(x, y, z, n, row) { for (let i = 0; i < n; i++) { const X = x + (row ? i : i % 3) * 82, Z = z + (row ? 0 : (i / 3 | 0) * 82 - 30); lathe('plate', X, Z, [[0, y], [28, y], [33, y + 105], [31, y + 105], [26, y + 8], [0, y + 8]], { nu: 20, d: 14 }); } }
  function jar(x, y, z, r, h, s = 'plate') { lathe(s, x, z, [[0, y], [r * .8, y], [r, y + h * .2], [r, y + h * .7], [r * .55, y + h * .92], [r * .6, y + h], [r * .5, y + h], [0, y + h * .8]], { nu: 28, d: 12 }); }
  function plant(x, y, z, k) {
    lathe('clayp', x, z, [[0, y], [52 * k, y], [68 * k, y + 105 * k], [72 * k, y + 108 * k], [72 * k, y + 122 * k], [62 * k, y + 122 * k], [60 * k, y + 104 * k], [0, y + 104 * k]], { nu: 28 });
    for (let i = 0; i < 46; i++) { const a = i * 2.4, t = i / 46, r = (20 + 95 * Math.sqrt(t)) * k, h = y + (150 + 150 * (1 - t) + 26 * Math.sin(i * 5.1)) * k, L = 46 * k, ca = Math.cos(a), sa = Math.sin(a), tip = .25 - t * .9;
      surf('leaf', (u, v) => { const wd = Math.sin(v * Math.PI) * 17 * k * (u * 2 - 1), l = v * L; return [x + ca * (r * .45 + l) - sa * wd, h + l * tip - Math.abs(u * 2 - 1) * -5 * k, z + sa * (r * .45 + l) + ca * wd]; }, 2, 4, 40, 50, { d: 20, two: 1 }); }
    for (let i = 0; i < 9; i++) { const a = i * 2.4, c = Math.cos(a) * 40 * k, s = Math.sin(a) * 40 * k; tube('leaf', [[x, y + 100 * k, z], [x + c * .4, y + 190 * k, z + s * .4], [x + c, y + (250 + 20 * (i % 3)) * k, z + s]], 2, { nu: 5, d: 20 }); }
  }
  plant(-470, 926, 400, 1);
  // boards leaning on the wall beside the hob
  function lean(slot, z0, z1, h, x, t) {
    const at = (v, back) => x + (1 - v) * 55 - back * t;
    surf(slot, (u, v) => [at(v, 0), 927 + v * h, z1 + (z0 - z1) * u], 1, 1, z1 - z0, h, { d: 10, two: 1 });
    surf(slot, (u, v) => [at(v, 1 - u), 927 + v * h, z1], 1, 1, t, h, { d: 10, two: 1 });
    surf(slot, (u, v) => [at(1, v), 927 + h, z1 + (z0 - z1) * u], 1, 1, z1 - z0, t, { d: 10, two: 1 });
  }
  lean('block', 1440, 1660, 330, -590, 18);
  // soap and brush by the sink
  lathe('soap', 1010 + sk, 95, [[0, 926], [34, 926], [36, 932], [36, 1040], [14, 1062], [14, 1080], [0, 1080]], { nu: 24 });
  tube('metal', [[1010 + sk, 1080, 95], [1010 + sk, 1112, 95], [1012 + sk, 1118, 104], [1012 + sk, 1114, 140]], 4, { nu: 8 });
  if (pen !== 'none') {
    const bx = pen === 'bar' ? 640 : 560, bz = 2290;
    lathe('plate', bx, bz, [[0, 926], [60, 926], [70, 934], [135, 975], [158, 1012], [152, 1013], [128, 982], [62, 944], [0, 940]], { nu: 40 });
    for (const [a, b, c] of [[-52, 975, -18], [38, 975, -46], [28, 976, 46], [-14, 1010, 6], [-46, 978, 56]]) ball('lemon', bx + a, b + 8, bz + c, 33, 1.22);
  }

  // ---- sizes from the drawings (label, from, to, which way the ticks point) -
  const dims = [
    ['600', [0, 2905, 2583], [0, 2905, 3183]], ['856', [0, 2905, 1726], [0, 2905, 2583]], ['1048', [0, 2905, 662], [0, 2905, 1708]],
    ['1200', [870, 2905, 610], [2070, 2905, 610]], ['736', [2070, 2905, 610], [2806, 2905, 610]],
    ['1098', [6, 945, 610], [6, 945, 1708]], ['2070', [0, 945, 616], [2070, 945, 616]],
    ['about 2850', [2830, 0, 615], [2830, 2850, 615]], ['about 595', [-222, 930, 1050], [-222, 1522, 1050]]
  ];
  if (open) dims.push(['about ' + Math.round((n0 - 926) / 5) * 5, [-20, 930, 2300], [-20, n0 - 2, 2300]], ['about 350 deep', [-351, 945, 1850], [0, 945, 1850]]);
  if (pen !== 'none') dims.push([pen === 'bar' ? '1426, was 1026' : '1026', [0, 945, 1978], [penEnd, 945, 1978]], ['600', [penEnd + 6, 945, 1983], [penEnd + 6, 945, 2583]], ['926', [1036, 0, 2590], [1036, 926, 2590]]);
  return { parts, groups, leds, dims, penEnd };
}
