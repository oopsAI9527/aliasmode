// The box of each single letter, in whole pixels on Windows
(async () => {
  const F = ["Arial", "Times New Roman", "Verdana", "Segoe UI", "Courier New", "Calibri", "Georgia", "Malgun Gothic", "Consolas", "Impact", "Cambria", "Tahoma"], S = [8, 9, 10, 11, 12, 13, 13.3333, 14, 15, 16, 17.5, 18, 20, 21, 24, 28, 33.3, 40, 48, 72, 110];
  let L = "…“”—ÿÅ€"; for (let i = 33; i < 127; i++) L += String.fromCharCode(i);
  const out = [], kinds = [], c = document.createElement("canvas").getContext("2d"), n = (v) => String(+v.toFixed(3));
  for (const f of F) { for (const s of S) for (const w of ["", "bold ", "italic "]) { c.font = `${w}${s}px "${f}"`; out.push([...L].map((l) => { const m = c.measureText(l); return [-m.actualBoundingBoxLeft, m.actualBoundingBoxRight, m.actualBoundingBoxAscent, m.actualBoundingBoxDescent].map(n).join(","); }).join(" ")); kinds.push(`${w}|${s}|${f}`); } await new Promise((r) => setTimeout(r, 0)); }
  return { out, kinds };
})()
