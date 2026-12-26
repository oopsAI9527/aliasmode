(async () => {
  const voices = () => new Promise(done => { const v = speechSynthesis.getVoices(); if (v.length) return done(v); speechSynthesis.onvoiceschanged = () => done(speechSynthesis.getVoices()); setTimeout(() => done(speechSynthesis.getVoices()), 6000); });
  await voices(); await new Promise(r => setTimeout(r, 1500));
  const all = speechSynthesis.getVoices(), local = all.filter(v => v.localService);
  const out = { voices: [all.length, local.length], names: local.slice(0, 6).map(v => v.name + '|' + v.lang), said: [] };
  const say = (text, voice, rate, act) => new Promise(done => {
    const u = new SpeechSynthesisUtterance(text), ev = [];
    if (voice) u.voice = voice; if (rate) u.rate = rate;
    const t = performance.now();
    for (const k of ['start', 'end', 'error', 'boundary', 'mark', 'pause', 'resume']) u['on' + k] = e => {
      ev.push([k, Math.round((performance.now() - t) * 10) / 10, e.name || e.error || '', e.charIndex, e.charLength, Math.round(e.elapsedTime * 10) / 10]);
      if (k === 'start' && act) act(); if (k === 'end' || k === 'error') done(ev);
    };
    setTimeout(() => done([...ev, ['nothing more', speechSynthesis.speaking, speechSynthesis.paused]]), 9000);
    speechSynthesis.speak(u);
  });
  const S = 'The quick brown fox jumps over the lazy dog and then it goes home to sleep.';
  const row = async (k, ...a) => { out.said.push([k, await say(...a)]); speechSynthesis.cancel(); speechSynthesis.resume(); };
  await row('hello world', 'hello world');
  await row('a', 'a');
  await row('10', 'ingredient');
  await row('43', S.slice(0, 43));
  await row('75', S);
  await row('43 rate 2', S.slice(0, 43), null, 2);
  await row('empty', '');
  await row('spaces', '   ');
  await row('marks', 'Well, "yes" - it costs $12.50; don\'t ask.');
  await row('pause at start for 1 s', S.slice(0, 43), null, 1, () => { speechSynthesis.pause(); setTimeout(() => speechSynthesis.resume(), 1000); });
  await row('cancel after start', S.slice(0, 43), null, 1, () => setTimeout(() => speechSynthesis.cancel(), 400));
  if (local[1]) await row('second voice 43', S.slice(0, 43), local[1]);
  return out;
})()
