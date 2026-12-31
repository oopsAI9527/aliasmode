// what a page can measure of the pixel ratio, beside the number itself
(async () => {
  const out = {}; const box = document.createElement("div"); document.body.append(box); box.style.cssText = "position:absolute;left:0;top:0;width:900px";
  const el = (css, tag = "div", html = "") => { const e = document.createElement(tag); e.style.cssText = css; e.innerHTML = html; box.append(e); return e; };
  const r = (e) => { const b = e.getBoundingClientRect(); return [b.width, b.height]; };
  out.number = [devicePixelRatio, screen.width, screen.height, innerWidth, innerHeight, outerWidth, outerHeight];
  out.media = [matchMedia(`(resolution: ${devicePixelRatio}dppx)`).matches, matchMedia(`(-webkit-device-pixel-ratio: ${devicePixelRatio})`).matches, matchMedia("(min-resolution: 1.1dppx)").matches, matchMedia("(min-resolution: 1.4dppx)").matches];
  out.border = [0.1, 0.5, 0.7, 1, 1.2, 1.5, 1.7, 2, 2.3, 2.5, 3, 3.3, 5].map((w) => getComputedStyle(el(`border:${w}px solid`)).borderTopWidth);
  out.outline = [0.5, 1, 1.5, 2.5].map((w) => getComputedStyle(el(`outline:${w}px solid`)).outlineWidth);
  out.rule = [0.5, 1, 1.5, 2.5].map((w) => getComputedStyle(el(`columns:2;column-rule:${w}px solid`)).columnRuleWidth);
  out.names = ["thin", "medium", "thick"].map((w) => getComputedStyle(el(`border:${w} solid`)).borderTopWidth);
  out.hr = r(el("", "hr")); out.fieldset = r(el("width:100px", "fieldset", "a"));
  out.lines = ["Arial", "Times New Roman", "Courier New", "Verdana", "system-ui", "serif", "monospace"].map((f) => [10, 11, 13, 16, 17, 21].map((s) => r(el(`font:${s}px ${f.includes(" ") ? `'${f}'` : f};display:inline-block`, "div", "Hxg"))));
  out.widths = [10, 11, 13, 16, 17, 21].map((s) => r(el(`font:${s}px Arial;display:inline-block`, "span", "The quick brown fox jumps over the lazy dog 0123456789")));
  out.controls = ["button", "select", "textarea", "progress", "meter"].map((t) => r(el("", t, t === "select" ? "<option>abc</option>" : "abc")));
  out.inputs = ["text", "checkbox", "radio", "range", "date", "file", "color", "number"].map((t) => { const i = document.createElement("input"); i.type = t; box.append(i); return [t, ...r(i)]; });
  const sc = el("width:200px;height:100px;overflow:scroll", "div", "<div style='width:500px;height:500px'></div>"); out.scrollbar = [sc.offsetWidth - sc.clientWidth, sc.offsetHeight - sc.clientHeight, sc.clientWidth, sc.scrollWidth];
  const thin = el("width:200px;height:100px;overflow:scroll;scrollbar-width:thin", "div", "<div style='width:500px;height:500px'></div>"); out.thin = [thin.offsetWidth - thin.clientWidth];
  sc.scrollTop = 33.37; sc.scrollLeft = 10.1; out.scroll = [sc.scrollTop, sc.scrollLeft];
  const ro = el("width:100.3px;height:50.7px;margin-left:0.4px"); out.observer = await new Promise((done) => { const o = new ResizeObserver((es) => { const e = es[0]; done([e.contentBoxSize[0].inlineSize, e.contentBoxSize[0].blockSize, e.devicePixelContentBoxSize[0].inlineSize, e.devicePixelContentBoxSize[0].blockSize]); o.disconnect(); }); o.observe(ro, { box: "device-pixel-content-box" }); });
  const img = new Image(); const px = (n) => "data:image/svg+xml," + encodeURIComponent(`<svg xmlns='http://www.w3.org/2000/svg' width='${n}' height='${n}'/>`);
  img.srcset = [1, 1.25, 1.5, 2, 3].map((d) => `${px(d * 100)} ${d}x`).join(","); box.append(img); await img.decode().catch(() => 0); out.srcset = decodeURIComponent(img.currentSrc).match(/width='([\d.]+)'/)?.[1];
  const sticky = el("width:33.33%;height:10.1px;transform:translate(0.3px,0.3px)"); const q = sticky.getBoundingClientRect(); out.rect = [q.x, q.y, q.width, q.height];
  out.table = r(el("", "table", "<tr><td>a<td>b</table>")); out.tableb = r(el("", "table", "")); { const t = el("", "div", "<table border=1 cellspacing=0><tr><td>a<td>b</table><table style='border-collapse:collapse'><tr><td style='border:1px solid'>a<td style='border:1px solid'>b</table>"); out.tables = [...t.children].map(r); }
  out.list = r(el("", "ul", "<li>a<li>b")); out.underline = getComputedStyle(el("text-decoration:underline 1px")).textDecorationThickness;
  const c = document.createElement("canvas").getContext("2d"); c.font = "13px Arial"; out.canvas = [c.measureText("Hello, world").width, c.measureText("Hello, world").fontBoundingBoxAscent, c.measureText("Hello, world").fontBoundingBoxDescent];
  const svg = el("", "div", "<svg width=200 height=50><text y=20 font-size=13 font-family=Arial>Hello, world</text></svg>").querySelector("text"); out.svg = [svg.getComputedTextLength(), svg.getBBox().width, svg.getBBox().height];
  const range = document.createRange(); const t = el("font:13px Arial;width:120px", "div", "The quick brown fox jumps over the lazy dog"); range.selectNodeContents(t); out.range = [...range.getClientRects()].map((b) => [b.x, b.y, b.width, b.height]); { const top = t.getBoundingClientRect().top; out.range = out.range.map(([x, y, w, h]) => [x, y - top, w, h]); }
  out.em = r(el("width:1em;height:1ex;font:13px Arial")); out.ch = r(el("width:1ch;height:1cap;font:13px Arial"));
  out.dialog = (() => { const d = el("", "dialog", "a"); d.show(); return r(d); })();
  out.viewport = [visualViewport.width, visualViewport.height, visualViewport.scale, document.documentElement.clientWidth, document.documentElement.clientHeight];
  return { out };
})()
