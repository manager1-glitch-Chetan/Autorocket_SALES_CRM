/*
 * Optional AI services. When this app runs as a claude.ai artifact, `window.claude.use()`
 * gives Claude (sample), voice (tts), dictation and downloads. Anywhere else these stay null
 * and the UI shows a note instead. In production, replace these with calls to your own backend
 * (LLM + STT + TTS providers configured in Integrations).
 */
const use = (name) =>
  window.claude?.use ? window.claude.use(name).catch(() => null) : Promise.resolve(null);

export const services = { sample: null, tts: null, dict: null, downloads: null };

export const servicesReady = Promise.all([use('sample'), use('tts'), use('dictation'), use('downloads')]).then(
  ([sample, tts, dict, downloads]) => Object.assign(services, { sample, tts, dict, downloads })
);

export const NOAI =
  'Live AI replies need an AI backend. Inside claude.ai this runs on Claude; in your own deployment, connect your LLM provider (see Developer guide).';
