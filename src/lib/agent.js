import { services } from './claude.js';
import { agentPrompt, kbSearch, runTool, TOOL_DEFS } from './logic.js';

/**
 * Gets the agent's next spoken line. Uses Claude (services.sample) with the agent's tools.
 * Tools change the store through `up`; with `sim: true` actions are only simulated (used by test scenarios).
 * Returns { text, ended, used, hits, first, total } (times in seconds).
 */
export async function agentReply({ get, up, agent, trans, cx, ctxVal = 'in', actions = [], sim = false, onText, onTool }) {
  const st = get();
  const lastCaller = [...trans].reverse().find((t) => t.who === 'caller')?.text || '';
  const hits = kbSearch(st, agent.kbs || [], lastCaller, 3);
  const prompt = agentPrompt(st, agent, trans, cx, hits);
  let ended = false;
  const used = [];
  const tools = (agent.tools || []).filter((k) => TOOL_DEFS[k]).map((k) => ({
    name: k, description: TOOL_DEFS[k].d, inputSchema: TOOL_DEFS[k].s,
    execute: async (inp) => {
      if (k === 'end_call') { ended = true; return { ok: true }; }
      let out;
      try { out = sim && TOOL_DEFS[k].mut ? { simulated: true, ok: true, ...inp } : up((d) => runTool(d, k, inp || {}, { agent, cx, ctxVal, trans, actions })); }
      catch { out = { error: 'Tool failed' }; }
      used.push({ tool: k, input: inp, output: out });
      onTool?.(k, inp, out);
      return out;
    },
  }));
  const s0 = performance.now(); let s1 = 0;
  const r = await services.sample(prompt, { modelTier: 'quick', cache: false, tools, onText: ({ text }) => { if (!s1 && text) s1 = performance.now(); onText?.(text); } });
  return { text: (r.text || '').trim() || 'Sorry, could you say that again?', ended, used, hits, first: ((s1 || performance.now()) - s0) / 1000, total: (performance.now() - s0) / 1000 };
}
