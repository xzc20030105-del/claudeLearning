/* 根据定制配置实时绘制 SVG 咖啡杯 */
(function () {
  let uid = 0;

  const COLOR = {
    line: '#2B1E16',
    espresso: '#3B2418',
    americano: '#4B2D1E',
    coldbrew: '#2F1C13',
    chocolate: '#4E2A1C',
    milkCoffee: '#6E4029',
    foam: '#FBF6EE',
    accent: '#B7834A',
    milk: { whole: '#F3EADB', skim: '#F7F2EA', oat: '#EADBBE', almond: '#EFDFC6' },
    syrup: { vanilla: '#E9D59A', caramel: '#C8893F', hazelnut: '#A9733F', osmanthus: '#EFB03A' }
  };

  function toRgb(hex) {
    const n = parseInt(hex.slice(1), 16);
    return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
  }
  function mix(a, b, t) {
    const x = toRgb(a), y = toRgb(b);
    const c = x.map((v, i) => Math.round(v + (y[i] - v) * t));
    return '#' + c.map(v => v.toString(16).padStart(2, '0')).join('');
  }
  function avg(colors) {
    return colors.reduce((acc, c, i) => (i === 0 ? c : mix(acc, c, 1 / (i + 1))), colors[0]);
  }

  /**
   * @param {object} cfg  { drink, size, temp, shots, milk, sweet, syrups, topping }
   * @param {object} drink 菜单项（MENU 中的条目）
   */
  function renderCup(cfg, drink) {
    const id = 'cup' + (++uid);
    const iced = cfg.temp === 'ice';
    const scale = { M: 0.84, L: 0.92, XL: 1 }[cfg.size] || 0.92;

    // 杯子几何（viewBox 0 0 220 260，杯底 y=232）
    const top = 62, bot = 232, tl = 50, tr = 170, bl = 66, br = 154;
    const cupPath = `M${tl} ${top} L${tr} ${top} L${br} ${bot - 10} Q${br - 1} ${bot} ${br - 11} ${bot} L${bl + 11} ${bot} Q${bl + 1} ${bot} ${bl} ${bot - 10} Z`;
    const surface = top + 12;
    let y = bot; // 自底向上堆叠液层
    const layers = [];
    const defs = [];

    // 糖浆沉底
    if (cfg.syrups.length) {
      const c = avg(cfg.syrups.map(s => COLOR.syrup[s]));
      layers.push(`<path d="M0 ${y} L0 ${y - 12} Q55 ${y - 17} 110 ${y - 12} T220 ${y - 12} L220 ${y} Z" fill="${c}"/>`);
      y -= 11;
    }
    // 巧克力层（摩卡）
    if (drink.chocolate) {
      layers.push(`<rect x="0" y="${y - 20}" width="220" height="20" fill="${COLOR.chocolate}"/>`);
      y -= 19;
    }

    // 主体
    const bodyH = y - surface;
    if (cfg.milk === 'none') {
      const base = drink.base === 'coldbrew' ? COLOR.coldbrew : drink.base === 'americano' ? COLOR.americano : COLOR.espresso;
      const light = mix(base, '#8A5A3B', iced ? 0.35 : 0.2 + cfg.shots * 0.02);
      defs.push(`<linearGradient id="${id}b" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${light}"/><stop offset="1" stop-color="${base}"/></linearGradient>`);
      layers.push(`<rect x="0" y="${surface}" width="220" height="${bodyH + 1}" fill="url(#${id}b)"/>`);
    } else {
      const milk = COLOR.milk[cfg.milk];
      if (iced) {
        // 冰拿铁：奶在下，浓缩浮在上，中间晕染
        const eH = Math.min(14 + cfg.shots * 11, bodyH * 0.6);
        const f1 = eH / bodyH, f2 = Math.min(f1 + 0.22, 1);
        defs.push(`<linearGradient id="${id}b" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stop-color="${COLOR.espresso}"/>
          <stop offset="${(f1 * 0.7).toFixed(3)}" stop-color="${mix(COLOR.espresso, milk, 0.15)}"/>
          <stop offset="${f2.toFixed(3)}" stop-color="${mix(COLOR.milkCoffee, milk, 0.7)}"/>
          <stop offset="1" stop-color="${milk}"/></linearGradient>`);
      } else {
        const t = Math.max(0.35, 0.8 - cfg.shots * 0.1);
        const c = mix(COLOR.milkCoffee, milk, t);
        defs.push(`<linearGradient id="${id}b" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${mix(c, milk, 0.25)}"/><stop offset="1" stop-color="${mix(c, COLOR.espresso, 0.12)}"/></linearGradient>`);
      }
      layers.push(`<rect x="0" y="${surface}" width="220" height="${bodyH + 1}" fill="url(#${id}b)"/>`);
    }

    // 冰块
    let ice = '';
    if (iced) {
      const cubes = [[78, surface + 6, -12], [112, surface + 2, 8], [140, surface + 14, -4], [96, surface + 34, 16]];
      ice = cubes.map(([x, yy, r]) =>
        `<rect x="${x - 15}" y="${yy - 15}" width="30" height="30" rx="7" transform="rotate(${r} ${x} ${yy})" fill="rgba(255,255,255,.28)" stroke="rgba(255,255,255,.85)" stroke-width="1.5"/>`
      ).join('');
    }

    // 顶部
    let cap = '', overCup = '';
    if (cfg.topping === 'foam') {
      const h = drink.id === 'cappuccino' ? 34 : 22;
      const bubbles = [[70, 5], [92, 9], [118, 4], [140, 8], [104, 14], [82, 16], [128, 15]]
        .map(([x, dy]) => `<circle cx="${x}" cy="${surface + dy}" r="2.2" fill="#EDE2D2"/>`).join('');
      cap = `<rect x="0" y="${surface - 2}" width="220" height="${h}" fill="${COLOR.foam}"/>
        <path d="M0 ${surface + h - 2} Q40 ${surface + h + 4} 80 ${surface + h - 1} T160 ${surface + h} T220 ${surface + h - 2} L220 ${surface + h + 3} L0 ${surface + h + 3} Z" fill="${COLOR.foam}" opacity=".6"/>${bubbles}`;
    } else if (cfg.topping === 'cinnamon') {
      const dots = [];
      for (let i = 0; i < 26; i++) {
        const x = 60 + ((i * 37) % 100), dy = (i * 13) % 9;
        dots.push(`<circle cx="${x}" cy="${surface + 1 + dy}" r="1.3" fill="#8B4B22"/>`);
      }
      cap = `<rect x="0" y="${surface - 2}" width="220" height="14" fill="${COLOR.foam}"/>${dots.join('')}`;
    } else if (cfg.topping === 'cream') {
      const drizzle = cfg.syrups.includes('caramel') || drink.chocolate
        ? `<path d="M76 ${top - 14} Q96 ${top - 26} 110 ${top - 16} T146 ${top - 14} M88 ${top - 30} Q108 ${top - 40} 128 ${top - 30}" fill="none" stroke="${drink.chocolate && !cfg.syrups.includes('caramel') ? COLOR.chocolate : COLOR.syrup.caramel}" stroke-width="3" stroke-linecap="round"/>`
        : '';
      overCup = `<g stroke="${COLOR.line}" stroke-width="2" fill="#FFFDF8">
          <path d="M52 ${top} C48 ${top - 18} 70 ${top - 24} 80 ${top - 16} C82 ${top - 32} 104 ${top - 38} 112 ${top - 26} C120 ${top - 38} 142 ${top - 32} 140 ${top - 16} C152 ${top - 24} 172 ${top - 16} 168 ${top} Z"/>
          <path d="M86 ${top - 28} C88 ${top - 50} 106 ${top - 58} 112 ${top - 46} C118 ${top - 58} 134 ${top - 48} 132 ${top - 28}" />
          <path d="M104 ${top - 50} C104 ${top - 64} 116 ${top - 68} 118 ${top - 56}"/>
        </g>${drizzle}`;
      cap = `<rect x="0" y="${surface - 2}" width="220" height="10" fill="${COLOR.foam}"/>`;
    }

    // 吸管 / 把手与蒸汽
    let back = '', front = '';
    if (iced) {
      back = `<g transform="rotate(14 128 120)"><rect x="122" y="10" width="11" height="200" rx="5.5" fill="${COLOR.accent}" stroke="${COLOR.line}" stroke-width="2"/></g>`;
    } else {
      front = `<path d="M${tr - 3} ${top + 28} C${tr + 38} ${top + 22} ${tr + 36} ${top + 98} ${br + 6} ${top + 104}" fill="none" stroke="${COLOR.line}" stroke-width="2.2"/>
        <path d="M${tr - 5} ${top + 40} C${tr + 22} ${top + 38} ${tr + 20} ${top + 88} ${br + 4} ${top + 92}" fill="none" stroke="${COLOR.line}" stroke-width="2.2"/>
        <g class="steam" fill="none" stroke="${COLOR.accent}" stroke-width="2.4" stroke-linecap="round" opacity=".55">
          <path d="M92 ${top - 14} q-8 -12 0 -24 t0 -24"/>
          <path d="M112 ${top - 20} q-8 -12 0 -24 t0 -24"/>
          <path d="M132 ${top - 14} q-8 -12 0 -24 t0 -24"/>
        </g>`;
      if (cfg.topping === 'cream') front = front.replace(/<g class="steam"[\s\S]*<\/g>/, '');
    }

    return `<svg viewBox="0 0 220 260" class="cup-svg" role="img" aria-label="${drink.name}示意图" xmlns="http://www.w3.org/2000/svg">
      <defs><clipPath id="${id}c"><path d="${cupPath}"/></clipPath>${defs.join('')}</defs>
      <ellipse cx="110" cy="${bot + 8}" rx="${62 * scale}" ry="7" fill="rgba(43,30,22,.08)"/>
      <g transform="translate(110 ${bot}) scale(${scale}) translate(-110 -${bot})">
        ${back}
        <path d="${cupPath}" fill="rgba(232,220,203,.28)"/>
        <g clip-path="url(#${id}c)">${layers.join('')}${cap}${ice}</g>
        ${iced ? `<g clip-path="url(#${id}c)" opacity=".9"><g transform="rotate(14 128 120)"><rect x="122" y="10" width="11" height="200" rx="5.5" fill="${COLOR.accent}" opacity=".35"/></g></g>` : ''}
        <path d="M${tl + 10} ${top + 10} L${bl + 8} ${bot - 22}" stroke="#fff" stroke-width="5" stroke-linecap="round" opacity=".55"/>
        <path d="${cupPath}" fill="none" stroke="${COLOR.line}" stroke-width="2.4" stroke-linejoin="round"/>
        ${front}${overCup}
      </g>
    </svg>`;
  }

  window.renderCup = renderCup;
})();
