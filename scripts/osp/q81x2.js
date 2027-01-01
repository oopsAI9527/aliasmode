(() => {
  // remainders of large numbers: the operator %, and the places where the browser itself takes one
  const r = {}; const X = [1e15, 9007199254740992, 1e18, 9.3e18, 1e19, 1e20, 1.5e21, 1e25, 1e50, 1e100, 1.7976931348623157e308, -1e20, 4294967296 * 4294967296 * 3, 1e-300, 5e-324];
  const Y = [360, 7, 3, 0.1, 1e-5, 2147483647, 1e-310];
  for (const x of X) for (const y of Y) { r['op.' + x + '%' + y] = x % y; let s = 0; for (let i = 0; i < 2000; i++) s = (x + i * 0) % y; if (!Object.is(s, r['op.' + x + '%' + y])) r['hot.' + x + '%' + y] = s; }
  for (const x of X) for (const f of ['sin', 'cos', 'tan', 'exp', 'log', 'log2', 'log10', 'cbrt', 'atan', 'sinh', 'asinh', 'expm1', 'log1p', 'sqrt', 'round', 'fround', 'trunc']) r['Math.' + f + '(' + x + ')'] = Math[f](x);
  for (const x of X) { r['date.' + x] = new Date(x % 8.64e15).getTime(); r['big.' + x] = x === Math.floor(x) && Math.abs(x) > 1 ? String(BigInt(x) % 360n) : null; }
  for (const k in r) if (typeof r[k] === 'number') r[k] = Object.is(r[k], -0) ? '-0' : String(r[k]);
  return r;
})()
