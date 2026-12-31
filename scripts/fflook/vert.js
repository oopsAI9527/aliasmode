(async () => { // letters in vertical text and small sizes beside the system font
  const box = document.createElement('div'), out = {}; box.style.cssText = 'position:absolute;left:0;top:0;white-space:nowrap'; document.body.append(box);
  const T = ['\u4e2d', '\u4e00\u4e8c', '\u3042', '\u3002', 'A', '\u4e2dA', '\uac00', '\u2460', '\u3297', '\u21d2'], F = ['system-ui', 'Helvetica', '"PingFang SC"', '"Hiragino Sans"'];
  for (const mode of ['vertical-rl', 'horizontal-tb']) for (const f of F) for (const s of ['14px ', '19px ', '20px ', '100px ', 'bold 100px ', 'italic 16px ']) {
    box.style.writingMode = mode; box.style.font = s + f; box.style.lineHeight = 'normal'; const r = [];
    for (const o of mode[0] === 'v' ? ['mixed', 'upright', 'sideways'] : ['mixed']) { box.style.textOrientation = o; for (const t of T) { box.textContent = ''; const d = document.createElement('div'), p = document.createElement('span'); d.style.cssText = 'width:max-content;height:max-content'; p.textContent = t; d.append(p); box.append(d); const a = p.getBoundingClientRect(), b = d.getBoundingClientRect(); r.push([a.width, a.height, b.width, b.height].map(x => +x.toFixed(2)).join('/')); } }
    out[mode[0] + ' ' + s + f] = r;
  }
  box.remove(); return { out, kinds: {} };
})()
