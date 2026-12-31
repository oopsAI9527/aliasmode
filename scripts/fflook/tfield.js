(async () => {
  const out = {}, box = document.createElement('div'); box.style.cssText = 'position:absolute;left:0;top:0;white-space:nowrap'; document.body.append(box);
  const x = document.createElement('canvas').getContext('2d');
  const F = ['PingFang SC', 'PingFang TC', 'PingFang HK', 'PingFang MO', 'Hiragino Sans', 'system-ui', 'Helvetica Neue', 'Cambria Math', 'Lucida Console', 'MS Gothic', 'MS PGothic', 'MS UI Gothic', 'SimSun', 'NSimSun', 'MingLiU-ExtB', 'SimSun-ExtB', 'Tahoma', 'Segoe UI Symbol', 'Microsoft YaHei', 'Cambria', 'Consolas', 'Courier New', 'Impact'];
  const S = []; for (let i = 6; i <= 40; i++) S.push(i); S.push(48, 64, 100, 200);
  for (const f of F) for (const s of ['', 'italic ', 'bold ', 'italic bold ']) {
    box.textContent = ''; const d = S.map(z => { const a = document.createElement('input'), b = document.createElement('input'), t = document.createElement('textarea'); for (const e of [a, b, t]) { e.style.font = `${s}${z}px "${f}", monospace`; if (f === 'system-ui') e.style.font = `${s}${z}px system-ui, monospace`; e.style.padding = e.style.borderWidth = '0'; } a.size = 1; b.size = 1000; t.cols = 1000; t.rows = 1; t.style.overflow = 'hidden'; box.append(a, b, t); return [a, b, t]; });
    out[s + f] = S.map((z, i) => { x.font = d[i][0].style.font; return [...d[i].map(e => +e.getBoundingClientRect().width.toFixed(2)), +x.measureText('x').width.toFixed(4), +x.measureText('0').width.toFixed(4)].join(' '); });
    await new Promise(r => setTimeout(r));
  }
  box.remove(); return { out: { sizes: S.join(' '), fields: out }, kinds: {} };
})()
