(async () => { // every assigned character: its width in three fonts, so the font that stands in for it
  const c = new OffscreenCanvas(10, 10).getContext('2d'), out = {}, kinds = {}, t0 = performance.now();
  const chars = []; for (let i = 0xa0; i < 0xe1000; i++) { if (i === 0xd800) i = 0xe000; if (i === 0xe000) i = 0xf900; if (i === 0x323b0) i = 0xe0000;
    if (i >= 0xac04 && i < 0xd7a0 && i % 64 || i >= 0x4e04 && i < 0xa000 && i % 16 || i >= 0x20004 && i < 0x323b0 && i % 16) continue;   // letters of one block and one width
    if (/\p{Cn}/u.test(String.fromCodePoint(i))) continue; chars.push(i); }
  const pack = async a => { const b = new Uint8Array(await new Response(new Blob([a.buffer]).stream().pipeThrough(new CompressionStream('deflate'))).arrayBuffer()); let s = ''; for (let i = 0; i < b.length; i += 8192) s += String.fromCharCode(...b.subarray(i, i + 8192)); return btoa(s); };
  out.n = chars.length; out.chars = await pack(Uint32Array.from(chars)); out.first = chars[0]; out.last = chars[chars.length - 1];
  for (const f of ['Helvetica, Arial, "Liberation Sans"', '"Times New Roman", Times, "Liberation Serif"', '"Courier New", Courier, "Liberation Mono"']) for (const w of ['', 'bold ']) {
    c.font = w + '100px ' + f; const a = new Uint32Array(chars.length); for (let i = 0; i < chars.length; i++) { a[i] = Math.round(c.measureText(String.fromCodePoint(chars[i])).width * 50); if (i % 4000 === 3999) await new Promise(r => setTimeout(r)); }
    out[w + f.split(',')[0].replaceAll('"', '')] = await pack(a); }
  out.ms = Math.round(performance.now() - t0); kinds.done = 1; return { out, kinds } })()
