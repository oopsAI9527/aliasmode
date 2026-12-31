(async () => {
  const m = q => matchMedia(q).matches;
  const c = document.createElement('canvas').getContext('webgl'); const e = c && c.getExtension('WEBGL_debug_renderer_info');
  const out = { w: screen.width, h: screen.height, aw: screen.availWidth, ah: screen.availHeight, d: screen.colorDepth, dpr: devicePixelRatio,
    color: [8, 10].filter(n => m(`(color:${n})`))[0], hdr: m('(dynamic-range: high)'), vhdr: m('(video-dynamic-range: high)'),
    gamut: ['rec2020', 'p3', 'srgb'].filter(g => m(`(color-gamut: ${g})`))[0], card: e ? c.getParameter(e.UNMASKED_RENDERER_WEBGL).slice(0, 60) : null };
  return { out, kinds: {} };
})()
