(async () => {
  const t0 = performance.now(), out = [], ask = async (f) => { try { return (await f()).supported ? 1 : 0; } catch (e) { return e.name; } };
  let last = '';
  for (let i = 0; i < 60; i++) {
    const t = Math.round(performance.now() - t0), r = [];
    for (const c of ['avc1.42001E', 'avc1.64001F']) r.push(await ask(() => VideoEncoder.isConfigSupported({ codec: c, width: 640, height: 480 })));
    for (const c of ['avc1.42001E', 'avc1.64001F', 'hvc1.1.6.L93.B0', 'av01.0.04M.08']) r.push(await ask(() => VideoDecoder.isConfigSupported({ codec: c })));
    r.push(await ask(() => AudioEncoder.isConfigSupported({ codec: 'mp4a.40.2', sampleRate: 48000, numberOfChannels: 2, bitrate: 128000 })));
    r.push(MediaRecorder.isTypeSupported('video/mp4;codecs=avc1.42001E') ? 1 : 0, (RTCRtpSender.getCapabilities('video')?.codecs || []).some((c) => /h264/i.test(c.mimeType)) ? 1 : 0);
    const s = r.join(''); if (s !== last) out.push(t + ' ' + s); last = s; await new Promise((f) => setTimeout(f, 200));
  }
  return { out };
})()
