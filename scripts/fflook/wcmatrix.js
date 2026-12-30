(async () => {
  // every answer of isConfigSupported over codecs, sizes, modes; and what a longer H.264 recording looks like
  const out = {}, kinds = {}, sup = async (C, c) => { try { const r = await C.isConfigSupported(c); return r.supported ? 1 : 0; } catch (e) { return e.name[0]; } };
  const VC = { baseline: "avc1.42001e", constrained: "avc1.42E01F", main: "avc1.4D401F", high: "avc1.64001F", "high 5.2": "avc1.640034", "high 6.2": "avc1.64003E", extended: "avc1.58001E", high10: "avc1.6E001E", high422: "avc1.7A001E", high444: "avc1.F4001E", avc3: "avc3.42001e",
    hevc: "hvc1.1.6.L93.B0", hev1: "hev1.1.6.L93.B0", "hevc main10": "hvc1.2.4.L93.B0", vp8: "vp8", vp9: "vp09.00.10.08", "vp9 p2": "vp09.02.10.10", av1: "av01.0.04M.08", "av1 10": "av01.0.04M.10" };
  const S = [[16, 16], [64, 64], [321, 241], [320, 241], [640, 480], [1280, 720], [1920, 1080], [3840, 2160], [4096, 4096], [4098, 2160], [7680, 4320], [8194, 4320]];
  const M = { plain: {}, L1T1: { scalabilityMode: "L1T1" }, L1T2: { scalabilityMode: "L1T2" }, L1T3: { scalabilityMode: "L1T3" }, L2T1: { scalabilityMode: "L2T1" }, cbr: { bitrateMode: "constant", bitrate: 1e6 }, vbr: { bitrateMode: "variable", bitrate: 1e6 }, quantizer: { bitrateMode: "quantizer" }, realtime: { latencyMode: "realtime" }, "rt L1T2": { latencyMode: "realtime", scalabilityMode: "L1T2" }, "cbr L1T2": { bitrateMode: "constant", bitrate: 1e6, scalabilityMode: "L1T2" }, keep: { alpha: "keep" }, hw: { hardwareAcceleration: "prefer-hardware" }, sw: { hardwareAcceleration: "prefer-software" }, "annex b": { avc: { format: "annexb" } }, text: { contentHint: "text" }, "240 fps": { framerate: 240 }, "1 bit": { bitrate: 1 }, "1 Tbit": { bitrate: 1e12 }, display: { displayWidth: 100, displayHeight: 100 } };
  for (const [n, codec] of Object.entries(VC)) {
    out[`E ${n} sizes`] = (await Promise.all(S.map(([width, height]) => sup(VideoEncoder, { codec, width, height })))).join("");
    out[`E ${n} modes`] = (await Promise.all(Object.values(M).map((m) => sup(VideoEncoder, { codec, width: 640, height: 480, ...m })))).join("");
    out[`D ${n} sizes`] = (await Promise.all(S.map(([codedWidth, codedHeight]) => sup(VideoDecoder, { codec, codedWidth, codedHeight })))).join("");
    out[`D ${n} modes`] = (await Promise.all([{}, { hardwareAcceleration: "prefer-hardware" }, { hardwareAcceleration: "prefer-software" }, { optimizeForLatency: true }, { description: new Uint8Array([1, 66, 0, 30, 255, 224, 0]) }].map((m) => sup(VideoDecoder, { codec, codedWidth: 640, codedHeight: 480, ...m })))).join("");
  }
  const AC = ["opus", "mp3", "mp4a.40.2", "mp4a.40.5", "mp4a.40.29", "mp4a.40.42", "mp4a.67", "mp4a.6B", "mp4a.69", "flac", "vorbis", "ulaw", "alaw", "pcm-u8", "pcm-s16", "pcm-s24", "pcm-s32", "pcm-f32", "ac-3", "ec-3"];
  for (const codec of AC) { const L = [[8000, 1], [22050, 2], [44100, 2], [48000, 1], [48000, 2], [48000, 6], [48000, 8], [48000, 9], [96000, 2], [192000, 2], [4000, 1], [384001, 2]];
    for (const [n, C] of [["AE", AudioEncoder], ["AD", AudioDecoder]]) out[`${n} ${codec}`] = (await Promise.all(L.flatMap(([sampleRate, numberOfChannels]) => [{}, { bitrate: 64000 }].map((m) => sup(C, { codec, sampleRate, numberOfChannels, ...m }))))).join(""); }
  // a recording of 60 pictures: sizes are the encoder's own, the order and the kinds are the browser's
  for (const [n, c] of Object.entries({ small: { width: 640, height: 480 }, hd: { width: 1280, height: 720, bitrate: 2e6, framerate: 30 }, live: { width: 640, height: 360, bitrate: 5e5, framerate: 30, latencyMode: "realtime" }, annexb: { width: 320, height: 240, avc: { format: "annexb" } } })) {
    try {
      const L = []; let err = "", configs = 0, last; const e = new VideoEncoder({ output: (k, m) => { L.push([k.type, k.timestamp, k.duration, k.byteLength]); if (m?.decoderConfig) { configs++; last = Object.keys(m.decoderConfig).filter((x) => m.decoderConfig[x] !== undefined).join(); } }, error: (x) => { err = x.name; } });
      e.configure({ codec: "avc1.42E01F", ...c }); const g = new OffscreenCanvas(c.width, c.height), x = g.getContext("2d");
      for (let i = 0; i < 60; i++) { x.fillStyle = `hsl(${i * 6} 70% 50%)`; x.fillRect(0, 0, c.width, c.height); x.fillStyle = "#fff"; x.fillRect(i * 5, i * 3, 60, 40); const f = new VideoFrame(g, { timestamp: i * 33333, duration: 33333 }); e.encode(f, { keyFrame: i === 0 || i === 40 }); f.close(); if (i % 10 === 9) await new Promise((r) => setTimeout(r, 30)); }
      await Promise.race([e.flush(), new Promise((r) => setTimeout(r, 15000))]).catch((x) => { err ||= x.name; });
      out[`film ${n}`] = `${err || "good"} ; ${L.length} chunks ; keys at ${L.map((k, i) => (k[0] === "key" ? i : -1)).filter((i) => i >= 0).join()} ; in order ${L.every((k, i) => !i || k[1] > L[i - 1][1])} ; duration ${[...new Set(L.map((k) => k[2]))].join()} ; configs ${configs} ${last}`;
      kinds[`film ${n}`] = `${L.reduce((a, k) => a + k[3], 0)} bytes`;
    } catch (x) { out[`film ${n}`] = `${x.name}: ${x.message}`; }
  }
  return { out, kinds };
})()
