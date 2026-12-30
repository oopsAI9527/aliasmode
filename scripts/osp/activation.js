// activation.js: how long a click counts, and what a share answers when it does not count any more (needs withClick of hand.py)
(async () => { const out = {}, sleep = (ms) => new Promise(r => setTimeout(r, ms)); if (!window.withClick) return { out: { note: 'no hand' }, kinds: {} };
  const ask = async (f) => { try { return String(await Promise.race([f(), sleep(3000).then(() => 'late')])); } catch (e) { return 'E ' + e.name; } };
  await sleep(6000); out['before'] = navigator.userActivation?.isActive + ' ' + navigator.userActivation?.hasBeenActive; out['share before'] = await ask(() => navigator.share({ title: 'x' }));
  await withClick(() => {}); const t = performance.now(); let was = true, end = 0;
  while (performance.now() - t < 7000) { await sleep(50); const is = navigator.userActivation?.isActive; if (was && !is) end = performance.now() - t; was = is; }
  out['ends after'] = Math.round(end / 200) * 200; out['share after'] = await ask(() => navigator.share({ title: 'x' }));
  return { out, kinds: {} }; })()
