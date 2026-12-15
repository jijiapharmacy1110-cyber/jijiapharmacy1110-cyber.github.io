// 吉佳藥局｜原創插畫（SVG 線稿）
// 手法：建築剖面與自然史圖版——細線描形、斜線剖面填充（poché）、色彩以半透明淡彩放在線內。
// 全部是程式產生的原創向量圖，不使用任何外部圖像。顏色一律用 CSS 變數／currentColor，方便各區換色。

const f = (n) => Math.round(n * 10) / 10;

/* ---------- 共用圖樣 ---------- */
export const defs = (id = 'j') => `<defs>
<pattern id="${id}-hatch" width="6" height="6" patternUnits="userSpaceOnUse" patternTransform="rotate(45)"><line x1="0" y1="0" x2="0" y2="6" stroke="currentColor" stroke-width=".9"/></pattern>
<pattern id="${id}-hatch-fine" width="3.2" height="3.2" patternUnits="userSpaceOnUse" patternTransform="rotate(-38)"><line x1="0" y1="0" x2="0" y2="3.2" stroke="currentColor" stroke-width=".55"/></pattern>
<pattern id="${id}-dots" width="5" height="5" patternUnits="userSpaceOnUse"><circle cx="1.2" cy="1.2" r=".55" fill="currentColor"/></pattern>
</defs>`;

/* ---------- 建築剖面：一棟兩層樓的店 ---------- */
// viewBox 0 0 640 760。樓層群組 #sec-1f／#sec-2f 供互動高亮；#sec-paws 為樓梯上的貓掌印。
export function buildingSection({ id = 'sec', title = '', lang = 'zh' } = {}) {
  const P = id;
  // 樓梯：從一樓地坪 (150,690) 上到二樓樓板開口 (372,404)
  const steps = 13, x0 = 150, y0 = 690, x1 = 372, y1 = 404;
  const run = (x1 - x0) / steps, rise = (y0 - y1) / steps;
  let stair = `M${x0} ${y0}`;
  for (let i = 0; i < steps; i++) stair += ` V${f(y0 - rise * (i + 1))} H${f(x0 + run * (i + 1))}`;
  const stairUnder = `${stair} V${y0} Z`;
  // 貓掌印沿樓梯
  const paw = (cx, cy, s = 1, rot = 0) => `<g class="paw" transform="translate(${f(cx)} ${f(cy)}) rotate(${rot}) scale(${s})"><ellipse cx="0" cy="3" rx="4.4" ry="3.6"/><circle cx="-4.6" cy="-2.4" r="1.7"/><circle cx="-1.6" cy="-5" r="1.7"/><circle cx="1.8" cy="-5" r="1.7"/><circle cx="4.7" cy="-2.3" r="1.7"/></g>`;
  let paws = '';
  for (let i = 1; i < steps; i += 2) paws += paw(x0 + run * (i + .5), y0 - rise * (i + 1) - 7, .82, -32 + (i % 4 === 1 ? -8 : 8));
  // 一樓藥櫃瓶罐
  const bottles = (x, y, w, n) => { let s = ''; for (let i = 0; i < n; i++) { const bx = x + i * (w / n) + 3, bh = 14 + ((i * 7) % 9), bw = w / n - 7; s += `<rect x="${f(bx)}" y="${f(y - bh)}" width="${f(bw)}" height="${f(bh)}" rx="1.6"/><line x1="${f(bx + 2)}" y1="${f(y - bh - 3)}" x2="${f(bx + bw - 2)}" y2="${f(y - bh - 3)}"/>`; } return s; };
  // 二樓展示缸內的植物
  const sprig = (x, y, h, lean = 0) => { let s = `<path d="M${x} ${y} C${x + lean * .4} ${y - h * .4} ${x + lean} ${y - h * .7} ${x + lean * 1.2} ${y - h}"/>`; for (let i = 1; i < 5; i++) { const t = i / 5, px = x + lean * t * 1.1, py = y - h * t, d = i % 2 ? 1 : -1; s += `<path d="M${f(px)} ${f(py)} q${d * 9} -4 ${d * 13} -12 q${-d * 8} 1 ${-d * 13} 12z"/>`; } return s; };
  return `<svg class="section-drawing" viewBox="0 0 640 760" role="img" aria-labelledby="${P}-t" xmlns="http://www.w3.org/2000/svg">
<title id="${P}-t">${title}</title>
${defs(P)}
<g class="sec-sky" fill="none" stroke="currentColor" stroke-width="1" opacity=".55"><path d="M20 690 H620"/><path d="M20 708 H620" stroke-dasharray="2 5"/></g>
<!-- 二樓 -->
<g id="${P}-2f" class="sec-floor sec-2f">
  <rect class="wash" x="84" y="108" width="472" height="290"/>
  <g fill="none" stroke="currentColor" stroke-width="1.3" stroke-linejoin="round" stroke-linecap="round">
    <!-- 展示缸 ×2 -->
    <rect x="404" y="250" width="132" height="92"/><line x1="404" y1="262" x2="536" y2="262"/>
    <path d="M404 330 C430 322 452 334 478 326 C500 320 520 328 536 324"/>
    ${sprig(426, 330, 52, 6)}${sprig(500, 328, 44, -10)}
    <path class="gecko-mini" d="M440 300 c10 -6 22 -6 34 -2 c8 3 14 2 20 -2 m-54 4 l-6 -8 m10 6 l-2 -10 m28 12 l4 -9 m6 8 l8 -6"/>
    <rect x="404" y="342" width="132" height="56"/><line x1="404" y1="370" x2="536" y2="370"/>
    <!-- 標本框 -->
    <rect x="112" y="150" width="70" height="88"/><rect x="120" y="158" width="54" height="72"/>
    <path d="M147 170 v44 M147 182 c-12 -14 -18 2 -4 8 M147 182 c12 -14 18 2 4 8 M144 196 c-11 0 -9 14 2 8 M150 196 c11 0 9 14 -2 8"/>
    <rect x="198" y="150" width="70" height="88"/><rect x="206" y="158" width="54" height="72"/>
    <path d="M233 214 c-14 0 -20 -12 -14 -22 c6 -10 22 -10 26 0 c3 8 -3 15 -10 14 c-6 -1 -8 -7 -4 -10 c3 -2 6 0 6 2"/>
    <rect x="284" y="150" width="70" height="88"/><rect x="292" y="158" width="54" height="72"/>
    <path d="M319 222 V168 M319 214 l-12 -8 M319 206 l12 -8 M319 198 l-12 -8 M319 190 l12 -8 M319 182 l-11 -7 M319 175 l9 -6"/>
    <!-- 吊燈與窗 -->
    <path d="M470 96 V140 M452 156 a18 16 0 0 1 36 0 z"/>
    <rect x="404" y="150" width="132" height="70"/><path d="M470 150 V220 M404 185 H536"/>
    <!-- 地板展示台 -->
    <path d="M110 398 V352 H260 V398 M118 352 V344 H252 V352"/>
    <path d="M150 344 c4 -20 20 -30 38 -32 c-4 12 -12 24 -24 32 M196 344 c0 -14 6 -24 16 -30 c2 12 -2 22 -8 30"/>
  </g>
</g>
<!-- 一樓 -->
<g id="${P}-1f" class="sec-floor sec-1f">
  <rect class="wash" x="84" y="420" width="472" height="270"/>
  <g fill="none" stroke="currentColor" stroke-width="1.3" stroke-linejoin="round" stroke-linecap="round">
    <!-- 藥櫃 -->
    <rect x="392" y="448" width="150" height="150"/>
    <path d="M392 484 H542 M392 520 H542 M392 556 H542"/>
    ${bottles(394, 482, 146, 7)}${bottles(394, 518, 146, 6)}${bottles(394, 554, 146, 8)}
    <!-- 櫃台 -->
    <path d="M360 690 V612 H556 V690 M354 612 H562 M360 626 H556"/>
    <rect x="404" y="596" width="30" height="16"/><path d="M470 612 v-24 h22 v24"/><circle cx="481" cy="582" r="7"/>
    <!-- 吊燈 -->
    <path d="M300 420 V470 M284 486 a16 14 0 0 1 32 0 z M220 420 V458 M206 472 a14 12 0 0 1 28 0 z"/>
    <!-- 盆栽 -->
    <path d="M100 690 l6 -40 h40 l6 40 z M104 650 h48"/>
    <path d="M128 650 c-4 -26 -18 -40 -30 -46 c18 0 28 14 30 30 c2 -22 14 -36 30 -40 c-10 14 -18 30 -26 56"/>
  </g>
</g>
<!-- 結構剖面（牆、樓板、屋頂）：斜線填充 -->
<g class="sec-structure" stroke="currentColor" stroke-width="1.4" stroke-linejoin="round">
  <path fill="url(#${P}-hatch)" d="M64 96 H576 V108 H564 V690 H556 V108 H84 V690 H64 Z"/>
  <path fill="url(#${P}-hatch)" d="M84 398 H372 V420 H84 Z M432 398 H556 V420 H432 Z"/>
  <path fill="url(#${P}-hatch)" d="M48 80 H592 V96 H48 Z"/>
  <path fill="none" d="M84 108 V398 M556 108 V398"/>
</g>
<!-- 店門（右側開口）與店面招牌 -->
<g fill="none" stroke="currentColor" stroke-width="1.3">
  <rect class="door-gap" x="555" y="560" width="12" height="130" fill="var(--sec-ground, #fff)" stroke="none"/>
  <path d="M556 560 H576 M556 690 V560"/>
  <rect x="582" y="430" width="34" height="112" rx="2"/>
  <path d="M590 446 h18 M590 460 h18 M590 474 h18" stroke-width="1"/>
  <g class="sign-paw" transform="translate(599 506) scale(.95)"><ellipse cx="0" cy="3" rx="4.4" ry="3.6" fill="currentColor"/><circle cx="-4.6" cy="-2.4" r="1.7" fill="currentColor"/><circle cx="-1.6" cy="-5" r="1.7" fill="currentColor"/><circle cx="1.8" cy="-5" r="1.7" fill="currentColor"/><circle cx="4.7" cy="-2.3" r="1.7" fill="currentColor"/></g>
</g>
<!-- 樓梯 -->
<g class="sec-stair">
  <path fill="url(#${P}-hatch-fine)" stroke="none" d="${stairUnder}"/>
  <path fill="none" stroke="currentColor" stroke-width="1.4" d="${stair}"/>
  <path fill="none" stroke="currentColor" stroke-width="1" d="M${x0 + 8} ${y0 - 40} L${x1 + 8} ${y1 - 40} M${x0 + 8} ${y0 - 40} V${y0 - 6} M${x1 + 8} ${y1 - 40} V${y1}"/>
</g>
<!-- 坐在樓梯上的貓 -->
<g class="sec-cat" fill="none" stroke="currentColor" stroke-width="1.4" stroke-linecap="round" stroke-linejoin="round" transform="translate(258 530)">
  <path d="M0 26 C-2 10 4 -4 14 -8 L12 -20 L19 -12 C22 -13 25 -13 28 -12 L35 -20 L34 -8 C42 -2 44 12 40 26 Z"/>
  <path d="M40 22 C52 22 58 12 54 2"/>
  <circle cx="18" cy="-2" r="1.3" fill="currentColor"/><circle cx="29" cy="-2" r="1.3" fill="currentColor"/>
</g>
<g id="${P}-paws" class="sec-paws" fill="currentColor">${paws}</g>
<!-- 樓層標註（不翻譯的建築記號） -->
<g class="sec-marks" font-family="var(--font-latin, Georgia, serif)" font-size="15" fill="currentColor">
  <text x="22" y="252">2F</text><text x="22" y="560">1F</text>
  <path d="M20 404 H44 M20 690 H44" stroke="currentColor" stroke-width="1"/>
</g>
</svg>`;
}

/* ---------- 豹紋守宮（俯視，圖版線稿） ---------- */
export function gecko({ id = 'gk', title = '' } = {}) {
  const body = 'M44 100 C44 86 60 76 80 76 C96 76 106 82 116 86 C140 74 176 72 206 78 C232 84 250 88 268 90 C300 88 330 92 352 100 C372 106 386 102 396 100 C386 112 370 114 352 112 C330 118 300 116 268 112 C250 116 232 120 206 124 C176 128 140 126 116 114 C106 118 96 124 80 124 C60 124 44 114 44 100 Z';
  const spots = [[150, 92, 5], [172, 104, 4], [196, 90, 5], [214, 110, 4], [238, 96, 4], [176, 86, 3], [226, 104, 3], [292, 100, 4], [318, 104, 3], [262, 104, 3], [140, 108, 3], [342, 102, 3]].map(([x, y, r]) => `<ellipse cx="${x}" cy="${y}" rx="${r + 1.5}" ry="${r}"/>`).join('');
  const leg = (x, y, dx, dy, toes) => `<path d="M${x} ${y} C${x + dx * .4} ${y + dy * .2} ${x + dx * .7} ${y + dy * .8} ${x + dx} ${y + dy}"/>` + toes.map(([tx, ty]) => `<path d="M${x + dx} ${y + dy} l${tx} ${ty}"/>`).join('');
  return `<svg class="plate-drawing" viewBox="0 0 420 200" role="img" aria-labelledby="${id}-t" xmlns="http://www.w3.org/2000/svg"><title id="${id}-t">${title}</title>${defs(id)}
<clipPath id="${id}-c"><path d="${body}"/></clipPath>
<g fill="none" stroke="currentColor" stroke-width="1.4" stroke-linecap="round" stroke-linejoin="round">
<path class="wash" d="${body}" stroke="none"/>
<g clip-path="url(#${id}-c)"><rect x="40" y="60" width="380" height="80" fill="url(#${id}-hatch-fine)" stroke="none" opacity=".55"/></g>
<path d="${body}"/>
<g fill="currentColor" stroke="none" opacity=".85">${spots}</g>
${leg(124, 84, 6, -34, [[-6, -6], [0, -8], [6, -6], [9, -2]])}${leg(124, 116, 6, 34, [[-6, 6], [0, 8], [6, 6], [9, 2]])}
${leg(232, 86, 14, -36, [[-4, -7], [3, -8], [8, -5], [10, 0]])}${leg(232, 120, 14, 34, [[-4, 7], [3, 8], [8, 5], [10, 0]])}
<circle cx="66" cy="92" r="3.2" fill="currentColor"/><circle cx="66" cy="108" r="3.2" fill="currentColor"/>
<path d="M46 100 h10" stroke-width="1"/>
</g></svg>`;
}

/* ---------- 蕨葉（計算生成的羽狀複葉） ---------- */
export function fern({ id = 'fn', title = '' } = {}) {
  let s = '<path d="M40 380 C80 300 120 200 210 30"/>';
  for (let i = 1; i <= 15; i++) {
    const t = i / 16, x = 40 + (210 - 40) * t - Math.sin(t * Math.PI) * 18, y = 380 - 350 * t;
    const L = 70 * Math.sin(t * Math.PI * .92 + .15) + 6;
    for (const d of [-1, 1]) {
      const ex = x + d * L * .9, ey = y - L * .35;
      s += `<path d="M${f(x)} ${f(y)} Q${f(x + d * L * .45)} ${f(y - L * .05)} ${f(ex)} ${f(ey)}"/>`;
      for (let k = 1; k < 5; k++) { const u = k / 5, px = x + d * L * .9 * u, py = y - L * .35 * u - Math.sin(u * Math.PI) * 3; s += `<path d="M${f(px)} ${f(py)} q${f(d * 4)} -7 ${f(d * 9)} -6"/>`; }
    }
  }
  return `<svg class="plate-drawing" viewBox="0 0 260 400" role="img" aria-labelledby="${id}-t" xmlns="http://www.w3.org/2000/svg"><title id="${id}-t">${title}</title><g fill="none" stroke="currentColor" stroke-width="1.1" stroke-linecap="round">${s}</g></svg>`;
}

/* ---------- 鸚鵡螺切面（對數螺線） ---------- */
export function shell({ id = 'sh', title = '' } = {}) {
  const cx = 150, cy = 150, a = 4.2, b = .1765;
  let outer = '', chambers = '';
  for (let th = 0; th <= Math.PI * 6.2; th += .06) { const r = a * Math.exp(b * th); outer += `${outer ? 'L' : 'M'}${f(cx + r * Math.cos(th))} ${f(cy + r * Math.sin(th))} `; }
  for (let k = 8; k < 36; k++) { const th = k * .52 + 2.2, r1 = a * Math.exp(b * th), r0 = a * Math.exp(b * (th - Math.PI * 2)); const p0 = [cx + r0 * Math.cos(th), cy + r0 * Math.sin(th)], p1 = [cx + r1 * Math.cos(th), cy + r1 * Math.sin(th)]; const mx = (p0[0] + p1[0]) / 2 + Math.cos(th + 1.6) * (r1 - r0) * .18, my = (p0[1] + p1[1]) / 2 + Math.sin(th + 1.6) * (r1 - r0) * .18; chambers += `<path d="M${f(p0[0])} ${f(p0[1])} Q${f(mx)} ${f(my)} ${f(p1[0])} ${f(p1[1])}"/>`; }
  return `<svg class="plate-drawing" viewBox="0 0 300 300" role="img" aria-labelledby="${id}-t" xmlns="http://www.w3.org/2000/svg"><title id="${id}-t">${title}</title><g fill="none" stroke="currentColor" stroke-linecap="round"><path d="${outer}" stroke-width="1.5"/><g stroke-width=".9">${chambers}</g></g></svg>`;
}

/* ---------- 甲蟲（左右對稱） ---------- */
export function beetle({ id = 'bt', title = '' } = {}) {
  const half = 'M120 92 C100 92 86 108 84 140 C82 178 92 220 120 246';
  const legs = [[96, 120, -40, -20, -16, -26], [90, 156, -46, 0, -18, 18], [94, 196, -40, 26, -14, 30]];
  let lg = ''; for (const [x, y, dx, dy, ex, ey] of legs) { lg += `<path d="M${x} ${y} l${dx} ${dy} l${ex} ${ey}"/><path d="M${240 - x} ${y} l${-dx} ${dy} l${-ex} ${ey}"/>`; }
  return `<svg class="plate-drawing" viewBox="0 0 240 280" role="img" aria-labelledby="${id}-t" xmlns="http://www.w3.org/2000/svg"><title id="${id}-t">${title}</title>${defs(id)}
<g fill="none" stroke="currentColor" stroke-width="1.4" stroke-linecap="round" stroke-linejoin="round">
<path class="wash" stroke="none" d="${half} C148 220 158 178 156 140 C154 108 140 92 120 92 Z"/>
<path d="${half}"/><path d="M120 92 C140 92 154 108 156 140 C158 178 148 220 120 246"/><path d="M120 100 V244"/>
<path d="M104 94 C104 76 112 68 120 68 C128 68 136 76 136 94"/><path d="M108 70 C104 60 106 52 112 50 C116 50 118 56 118 62 M132 70 C136 60 134 52 128 50 C124 50 122 56 122 62"/>
<path d="M112 52 C100 34 86 26 74 22 M128 52 C140 34 154 26 166 22"/>
<path d="M98 130 C104 170 108 200 116 230 M142 130 C136 170 132 200 124 230" stroke-width=".8" opacity=".7"/>
${lg}</g></svg>`;
}

/* ---------- 珊瑚（決定性分枝） ---------- */
export function coral({ id = 'cr', title = '' } = {}) {
  let seed = 7; const rnd = () => (seed = (seed * 9301 + 49297) % 233280) / 233280;
  let s = '';
  const grow = (x, y, ang, len, w, depth) => {
    const x2 = x + Math.cos(ang) * len, y2 = y + Math.sin(ang) * len;
    s += `<path d="M${f(x)} ${f(y)} Q${f(x + Math.cos(ang + .2) * len * .5)} ${f(y + Math.sin(ang + .2) * len * .5)} ${f(x2)} ${f(y2)}" stroke-width="${f(w)}"/>`;
    if (depth <= 0) { s += `<circle cx="${f(x2)}" cy="${f(y2)}" r="${f(w * .9)}" fill="currentColor"/>`; return; }
    const n = depth > 3 ? 2 : (rnd() > .4 ? 2 : 3);
    for (let i = 0; i < n; i++) grow(x2, y2, ang + (i - (n - 1) / 2) * (.5 + rnd() * .3), len * (.68 + rnd() * .12), w * .72, depth - 1);
  };
  grow(150, 300, -Math.PI / 2, 70, 7, 5);
  return `<svg class="plate-drawing" viewBox="0 0 300 310" role="img" aria-labelledby="${id}-t" xmlns="http://www.w3.org/2000/svg"><title id="${id}-t">${title}</title><g fill="none" stroke="currentColor" stroke-linecap="round">${s}<path d="M90 302 H210" stroke-width="1.2"/></g></svg>`;
}

/* ---------- 藥草枝（一樓用：艾草般的鋸齒葉） ---------- */
export function herb({ id = 'hb', title = '' } = {}) {
  let s = '<path d="M60 360 C70 280 80 180 120 40"/>';
  for (let i = 0; i < 9; i++) {
    const t = (i + 1) / 10, x = 60 + 60 * t + Math.sin(t * 3) * 8, y = 360 - 320 * t, d = i % 2 ? 1 : -1, L = 46 - i * 2.6;
    s += `<path d="M${f(x)} ${f(y)} c${f(d * L * .3)} ${f(-L * .25)} ${f(d * L * .8)} ${f(-L * .3)} ${f(d * L)} ${f(-L * .55)} c${f(-d * L * .15)} ${f(L * .12)} ${f(-d * L * .35)} ${f(L * .1)} ${f(-d * L * .5)} ${f(L * .2)} c${f(d * L * .05)} ${f(L * .15)} ${f(-d * L * .15)} ${f(L * .25)} ${f(-d * L * .5)} ${f(L * .35)}"/>`;
    s += `<path d="M${f(x)} ${f(y)} q${f(d * L * .4)} ${f(-L * .2)} ${f(d * L * .75)} ${f(-L * .42)}" stroke-width=".7"/>`;
  }
  return `<svg class="plate-drawing" viewBox="0 0 200 380" role="img" aria-labelledby="${id}-t" xmlns="http://www.w3.org/2000/svg"><title id="${id}-t">${title}</title><g fill="none" stroke="currentColor" stroke-width="1.2" stroke-linecap="round" stroke-linejoin="round">${s}</g></svg>`;
}

/* ---------- 研缽與杵 ---------- */
export function mortar({ id = 'mt', title = '' } = {}) {
  return `<svg class="plate-drawing" viewBox="0 0 240 220" role="img" aria-labelledby="${id}-t" xmlns="http://www.w3.org/2000/svg"><title id="${id}-t">${title}</title>${defs(id)}
<g fill="none" stroke="currentColor" stroke-width="1.4" stroke-linecap="round" stroke-linejoin="round">
<path d="M150 20 L186 30 L118 130" /><path d="M150 20 L118 128"/><ellipse cx="168" cy="25" rx="18" ry="7" transform="rotate(16 168 25)"/>
<path class="wash" stroke="none" d="M40 110 H200 C200 160 170 190 120 190 C70 190 40 160 40 110 Z"/>
<path d="M30 110 H210 M40 110 C40 160 70 190 120 190 C170 190 200 160 200 110"/><path d="M90 190 L84 206 H156 L150 190"/>
<path d="M56 150 C80 170 160 170 184 150" stroke-width=".8" opacity=".7"/>
</g></svg>`;
}

/* ---------- 貓掌印（單枚） ---------- */
export const pawIcon = `<svg class="paw-icon" viewBox="-8 -9 16 16" aria-hidden="true" focusable="false"><g fill="currentColor"><ellipse cx="0" cy="3" rx="4.4" ry="3.6"/><circle cx="-4.6" cy="-2.4" r="1.7"/><circle cx="-1.6" cy="-5" r="1.7"/><circle cx="1.8" cy="-5" r="1.7"/><circle cx="4.7" cy="-2.3" r="1.7"/></g></svg>`;
