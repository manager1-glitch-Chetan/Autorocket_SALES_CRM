import { Bar } from './ui.jsx';

const NAMES = { relevance: 'Relevance', task_completion: 'Goal reached', tone: 'Tone', tool_use: 'Tool use' };

/** Four 1–10 call scores plus any flags the AI raised. */
export default function ScoreBars({ res }) {
  const sc = res?.scores || {};
  return (
    <div className="grid gap-1.5">
      {Object.entries(NAMES).map(([k, l]) => {
        const v = Math.max(0, Math.min(10, +sc[k] || 0));
        return <div key={k} className="grid grid-cols-[105px_minmax(0,1fr)_26px] gap-2 items-center text-[13.5px]"><span>{l}</span><Bar value={v} max={10} /><b>{v}</b></div>;
      })}
      {(res?.flags || []).map((f, i) => <div key={i} className="text-[13px] px-2.5 py-1.5 bg-red-50 text-red-700 rounded-lg">{f}</div>)}
    </div>
  );
}
