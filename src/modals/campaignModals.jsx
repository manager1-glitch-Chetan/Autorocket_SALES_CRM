import React, { useState } from 'react';
import * as C from '../lib/core.js';
import Modal from './Modal.jsx';
import { Btn, IconBtn, Seg, St, cx } from '../components/ui.jsx';
import { Bubble, Phone, MapEditor, TplOptions } from '../components/wa.jsx';

const { UI } = C;
const clone = (x) => JSON.parse(JSON.stringify(x));

export function Confirm({ title, text, ok, run }) {
  return <Modal title={title} ok={ok || 'OK'} danger onOk={() => run()}><p className="mt-3 text-sm">{text}</p></Modal>;
}

/* ---------- WhatsApp template builder ---------- */
export function TplModal({ id, dup }) {
  const S = C.S; const ex = id ? S.templates.find((t) => t.id === id) : null;
  const [t, setT] = useState(() => { const x = ex ? clone(ex) : { id: C.uid('t'), name: '', cat: 'Marketing', lang: 'Hindi', status: 'draft', header: { type: 'none', text: '' }, body: '', footer: '', buttons: [], map: {}, stats: { sent: 0, read: 0, replied: 0 }, created: Date.now() };
    if (dup) { x.id = C.uid('t'); x.name += '_copy'; x.status = 'draft'; x.stats = { sent: 0, read: 0, replied: 0 }; } return x; });
  const [pvm, setPvm] = useState('raw');
  const set = (p) => setT((o) => ({ ...o, ...p }));
  const setBtn = (i, p) => set({ buttons: t.buttons.map((b, j) => (j === i ? { ...b, ...p } : b)) });
  const submit = (draft) => {
    const n = t.name.trim().toLowerCase().replace(/\s+/g, '_');
    if (!/^[a-z0-9_]{3,60}$/.test(n)) { C.toast('Name: 3+ characters, lowercase letters, numbers and _ only.'); return false; }
    if (S.templates.some((x) => x.name === n && x.id !== t.id)) { C.toast('A template with this name already exists.'); return false; }
    if (!t.body.trim()) { C.toast('Write the message body.'); return false; }
    const rec = { ...t, name: n, status: draft ? 'draft' : 'review' };
    const i = S.templates.findIndex((x) => x.id === rec.id); if (i >= 0) S.templates[i] = rec; else S.templates.unshift(rec);
    UI.campTab = 'templates'; C.save(); C.render();
    C.toast(draft ? `<b>${C.esc(n)}</b> saved as draft` : `<b>${C.esc(n)}</b> sent to Meta for review`);
    if (!draft) setTimeout(() => { const x = C.S.templates.find((y) => y.id === rec.id); if (x && x.status === 'review') { x.status = 'approved'; C.save(); C.render(); C.toast(`<b>${C.esc(x.name)}</b> approved — now in scheduler`); } }, 5000);
  };
  const addVar = () => { const n = (C.tplVars(t.body).slice(-1)[0] || 0) + 1; set({ body: t.body + `{{${n}}}` }); };
  return (
    <Modal title={ex && !dup ? 'Edit template' : 'Create template'} ok="Submit for review" onOk={() => submit(false)} wide footLeft={<Btn onClick={() => { if (submit(true) !== false) C.closeModal(); }}>Save draft</Btn>}>
      <div className="grid lg:grid-cols-[1.25fr_1fr] gap-5">
        <div>
          <div className="grid md:grid-cols-2 gap-x-3">
            <div><label className="lbl">Template name</label><input className="input" value={t.name} placeholder="diwali_offer_2026" onChange={(e) => set({ name: e.target.value })} /><div className="hint">Lowercase letters, numbers and underscores</div></div>
            <div className="grid grid-cols-2 gap-x-2">
              <div><label className="lbl">Category</label><select className="input" value={t.cat} onChange={(e) => set({ cat: e.target.value })}>{['Marketing', 'Utility', 'Authentication'].map((c) => <option key={c}>{c}</option>)}</select></div>
              <div><label className="lbl">Language</label><select className="input" value={t.lang} onChange={(e) => set({ lang: e.target.value })}>{['Hindi', 'English', 'Hinglish'].map((c) => <option key={c}>{c}</option>)}</select></div>
            </div>
          </div>
          <label className="lbl">Header <span className="text-muted text-xs">optional</span></label>
          <div className="flex gap-2.5">
            <select className="input !w-[140px]" aria-label="Header type" value={t.header.type} onChange={(e) => set({ header: { ...t.header, type: e.target.value } })}>{[['none', 'None'], ['text', 'Text'], ['image', 'Image'], ['video', 'Video'], ['document', 'Document']].map(([v, l]) => <option key={v} value={v}>{l}</option>)}</select>
            {t.header.type === 'text' && <input className="input" maxLength={60} placeholder="Header text" aria-label="Header text" value={t.header.text} onChange={(e) => set({ header: { ...t.header, text: e.target.value } })} />}
          </div>
          <label className="lbl">Body</label>
          <textarea className="input" rows={5} maxLength={1024} placeholder="Hi {{1}}, aapne {{2}} ke baare me poocha tha…" value={t.body} onChange={(e) => set({ body: e.target.value })} />
          <div className="flex items-center mt-1.5"><Btn sm icon="plus" onClick={addVar}>Add variable</Btn><span className="hint !m-0 ml-auto">{t.body.length}/1024</span></div>
          {C.tplVars(t.body).length > 0 && <><label className="lbl">Variable values</label><MapEditor t={t} map={t.map} onChange={(m) => set({ map: m })} /></>}
          <label className="lbl">Footer <span className="text-muted text-xs">optional</span></label><input className="input" maxLength={60} placeholder="Reply STOP to opt out" value={t.footer} onChange={(e) => set({ footer: e.target.value })} />
          <label className="lbl">Buttons <span className="text-muted text-xs">up to 3</span></label>
          {t.buttons.map((b, i) => (
            <div key={i} className="flex gap-2 mt-1.5 flex-wrap md:flex-nowrap">
              <select className="input md:!w-[130px]" aria-label="Button type" value={b.type} onChange={(e) => setBtn(i, { type: e.target.value })}><option value="quick">Quick reply</option><option value="url">Visit website</option><option value="phone">Call number</option></select>
              <input className="input" maxLength={25} placeholder="Button text" value={b.text} onChange={(e) => setBtn(i, { text: e.target.value })} />
              {b.type !== 'quick' && <input className="input" placeholder={b.type === 'url' ? 'https://…' : '+91…'} value={b.value || ''} onChange={(e) => setBtn(i, { value: e.target.value })} />}
              <IconBtn sm icon="x" label="Remove button" onClick={() => set({ buttons: t.buttons.filter((_, j) => j !== i) })} />
            </div>
          ))}
          <Btn sm icon="plus" className="mt-2" onClick={() => { if (t.buttons.length >= 3) { C.toast('WhatsApp allows up to 3 buttons here.'); return; } set({ buttons: [...t.buttons, { type: 'quick', text: '' }] }); }}>Add button</Btn>
        </div>
        <div>
          <label className="lbl">Live preview</label>
          <Phone><Bubble t={t} mode={pvm} c={S.contacts[0]} /></Phone>
          <div className="flex justify-center mt-2.5"><Seg value={pvm} onChange={setPvm} options={[['raw', 'Variables'], ['sample', 'Sample: ' + ((S.contacts[0] || {}).name || 'Customer').split(' ')[0]]]} /></div>
        </div>
      </div>
    </Modal>
  );
}

/* ---------- schedule message ---------- */
export function ScheduleModal({ id, tpl, date }) {
  const S = C.S; const ex = id ? S.schedules.find((s) => s.id === id) : null;
  const [s, setS] = useState(() => (ex ? clone(ex) : { id: C.uid('sc'), name: '', tpl: tpl || (S.templates.find((t) => t.status === 'approved') || S.templates[0] || {}).name || '', map: null, aud: { type: 'temp', value: 'warm' }, repeat: 'once', days: [new Date().getDay()], time: '10:00', date: date || C.dayKey(Date.now() + C.D), mday: 1, event: 'order_delivered', delay: 1, active: true, sentCount: 0, lastRun: 0 }));
  const set = (p) => setS((o) => ({ ...o, ...p }));
  const t = C.tplByName(s.tpl); const map = s.map || (t ? t.map : {});
  const a = s.aud; const c = C.audienceList(a)[0] || S.contacts[0];
  const nr = s.repeat === 'event' ? null : C.nextRun({ ...s, active: true });
  const setAudType = (v) => set({ aud: { type: v, value: v === 'temp' ? 'warm' : v === 'stage' ? 'interested' : v === 'tag' ? C.allTags()[0] || '' : v === 'contacts' ? [] : '' } });
  const save = () => {
    const rec = { ...s, name: s.name.trim() || s.tpl.replace(/_/g, ' '), map };
    if (rec.repeat === 'weekly' && !rec.days.length) { C.toast('Pick at least one day.'); return false; }
    if (rec.aud.type === 'contacts' && !(rec.aud.value || []).length) { C.toast('Pick at least one contact.'); return false; }
    if (ex) { const i = S.schedules.findIndex((x) => x.id === rec.id); S.schedules[i] = rec; } else S.schedules.unshift(rec);
    UI.view = 'scheduler'; UI.schedTab = 'schedules'; C.save(); C.render(); const n = C.nextRun(rec); C.toast(`<b>Scheduled</b> ${C.esc(rec.name)}${n ? ' · next ' + C.whenLabel(n) : ''}`);
  };
  return (
    <Modal title={ex ? 'Edit scheduled message' : 'Schedule message'} ok={ex ? 'Save schedule' : 'Schedule message'} onOk={save} wide>
      <div className="grid lg:grid-cols-[1.25fr_1fr] gap-5">
        <div>
          <label className="lbl">Name</label><input className="input" placeholder="e.g. Weekly check-up reminder" value={s.name} onChange={(e) => set({ name: e.target.value })} />
          <label className="lbl">Template</label><select className="input" value={s.tpl} onChange={(e) => set({ tpl: e.target.value, map: null })}><TplOptions /></select>
          {t && <div className="hint">{t.cat} · {t.lang} · <St s={t.status}>{t.status === 'review' ? 'in review' : t.status}</St>{t.status !== 'approved' ? ' — sends after approval' : ''}</div>}
          {t && C.tplVars(t.body).length > 0 && <><label className="lbl">Fill variables for each customer</label><MapEditor t={t} map={map} onChange={(m) => set({ map: m })} /></>}
          <label className="lbl">Send to</label>
          <div className="flex gap-2.5 flex-wrap">
            <select className="input flex-1 min-w-[150px]" aria-label="Audience type" value={a.type} onChange={(e) => setAudType(e.target.value)}>
              {[['all', 'All active contacts'], ['temp', 'By temperature'], ['stage', 'By stage'], ['tag', 'By tag'], ['contacts', 'Pick contacts']].map(([v, l]) => <option key={v} value={v}>{l}</option>)}{s.repeat === 'event' && <option value="event">Customer who triggers the event</option>}
            </select>
            {a.type === 'temp' && <select className="input flex-1" value={a.value} onChange={(e) => set({ aud: { ...a, value: e.target.value } })}>{C.TEMPS.map(([x, l]) => <option key={x} value={x}>{l}</option>)}</select>}
            {a.type === 'stage' && <select className="input flex-1" value={a.value} onChange={(e) => set({ aud: { ...a, value: e.target.value } })}>{C.STAGES.map(([x, l]) => <option key={x} value={x}>{l}</option>)}</select>}
            {a.type === 'tag' && <select className="input flex-1" value={a.value} onChange={(e) => set({ aud: { ...a, value: e.target.value } })}>{C.allTags().map((x) => <option key={x}>{x}</option>)}</select>}
          </div>
          {a.type === 'contacts' && (
            <div className="grid md:grid-cols-2 gap-1.5 mt-2 max-h-[150px] overflow-y-auto">
              {S.contacts.map((ct) => <label key={ct.id} className="flex gap-2 items-center text-sm px-[9px] py-[7px] border border-line rounded-lg cursor-pointer"><input type="checkbox" className="accent-brand" checked={(a.value || []).includes(ct.id)} onChange={(e) => { const v = a.value || []; set({ aud: { ...a, value: e.target.checked ? [...v, ct.id] : v.filter((x) => x !== ct.id) } }); }} />{ct.name}</label>)}
            </div>
          )}
          <div className="hint">{a.type === 'event' ? 'Sent to each customer when the event happens.' : C.audienceList(a).length + ' contacts match right now'}</div>
          <label className="lbl">Repeat</label>
          <Seg className="!flex-wrap" value={s.repeat} onChange={(v) => { const p = { repeat: v }; if (v === 'event') p.aud = { type: 'event', value: '' }; else if (s.aud.type === 'event') p.aud = { type: 'all', value: '' }; set(p); }} options={[['once', 'One time'], ['daily', 'Daily'], ['weekly', 'Weekly'], ['monthly', 'Monthly'], ['event', 'On event']]} />
          {s.repeat === 'once' && <div className="grid grid-cols-2 gap-x-3"><div><label className="lbl">Date</label><input className="input" type="date" value={s.date} onChange={(e) => set({ date: e.target.value })} /></div><div><label className="lbl">Time</label><input className="input" type="time" value={s.time} onChange={(e) => set({ time: e.target.value })} /></div></div>}
          {s.repeat === 'daily' && <><label className="lbl">Every day at</label><input className="input max-w-[160px]" type="time" value={s.time} onChange={(e) => set({ time: e.target.value })} /></>}
          {s.repeat === 'weekly' && <><label className="lbl">On these days</label><div className="flex flex-wrap gap-1.5">{C.DOW.map((d, i) => <button key={d} type="button" className={cx('chip', s.days.includes(i) && 'on')} onClick={() => set({ days: s.days.includes(i) ? s.days.filter((x) => x !== i) : [...s.days, i].sort() })}>{d}</button>)}</div><label className="lbl">At</label><input className="input max-w-[160px]" type="time" value={s.time} onChange={(e) => set({ time: e.target.value })} /></>}
          {s.repeat === 'monthly' && <div className="grid grid-cols-2 gap-x-3"><div><label className="lbl">Day of month</label><input className="input" type="number" min="1" max="28" value={s.mday} onChange={(e) => set({ mday: +e.target.value })} /></div><div><label className="lbl">Time</label><input className="input" type="time" value={s.time} onChange={(e) => set({ time: e.target.value })} /></div></div>}
          {s.repeat === 'event' && <div className="grid grid-cols-2 gap-x-3"><div><label className="lbl">When</label><select className="input" value={s.event} onChange={(e) => set({ event: e.target.value })}>{Object.entries(C.TRIG).map(([k, l]) => <option key={k} value={k}>{l}</option>)}</select></div><div><label className="lbl">Wait (days)</label><input className="input" type="number" min="0" value={s.delay} onChange={(e) => set({ delay: +e.target.value || 0 })} /></div></div>}
          <p className="hint">{s.repeat === 'event' ? C.repeatLabel(s) : nr ? 'Next send: ' + C.whenLabel(nr) : 'No upcoming date — check the date and time.'}</p>
        </div>
        <div><label className="lbl">Preview</label><Phone>{t && <Bubble t={{ ...t, map }} mode="sample" c={c} />}</Phone></div>
      </div>
    </Modal>
  );
}

/* ---------- sequence editor ---------- */
export function SeqModal({ id }) {
  const S = C.S; const sq = id ? C.seqById(id) : null;
  const [s, setS] = useState(() => (sq ? clone(sq) : { id: C.uid('s'), name: '', trigger: 'lead_interested', active: true, runs: 0, steps: [{ wait: 1, unit: 'day', time: '10:00', tpl: '', text: '' }] }));
  const setStep = (i, p) => setS((o) => ({ ...o, steps: o.steps.map((st, j) => (j === i ? { ...st, ...p } : st)) }));
  return (
    <Modal title={sq ? 'Edit sequence' : 'New sequence'} ok="Save sequence" onOk={() => {
      const rec = { ...s, name: s.name.trim() || 'Untitled sequence' }; if (!sq) S.sequences.push(rec); else { const i = S.sequences.findIndex((x) => x.id === rec.id); S.sequences[i] = rec; } C.save(); C.render(); C.toast(`<b>Saved</b> ${C.esc(rec.name)}`); }}>
      <label className="lbl">Name</label><input className="input" placeholder="e.g. Interested lead nurture" value={s.name} onChange={(e) => setS({ ...s, name: e.target.value })} />
      <label className="lbl">Start when</label><select className="input" value={s.trigger} onChange={(e) => setS({ ...s, trigger: e.target.value })}>{Object.entries(C.TRIG).map(([k, l]) => <option key={k} value={k}>{l}</option>)}</select>
      <p className="hint">Only customers on Auto follow-up get these. Own-text variables: {'{{name}}, {{interest}}, {{order_id}}, {{amount}}'}</p>
      {s.steps.map((st, i) => (
        <div key={i} className="card !p-3 mt-2.5 !shadow-none">
          <div className="flex items-center"><b className="text-[13px]">Message {i + 1}</b><span className="flex-1" />{s.steps.length > 1 && <Btn sm ghost danger onClick={() => setS({ ...s, steps: s.steps.filter((_, j) => j !== i) })}>Remove</Btn>}</div>
          <div className="flex flex-wrap items-center gap-2 mt-2"><span className="text-[13px]">After</span>
            <input className="input !w-[74px]" type="number" min="0" aria-label="Wait" value={st.wait} onChange={(e) => setStep(i, { wait: +e.target.value })} />
            <select className="input !w-[100px]" aria-label="Unit" value={st.unit} onChange={(e) => setStep(i, { unit: e.target.value })}>{['min', 'hour', 'day'].map((u) => <option key={u}>{u}</option>)}</select>
            {st.unit === 'day' && <><span className="text-[13px]">at</span><input className="input !w-[120px]" type="time" aria-label="Time" value={st.time || '10:00'} onChange={(e) => setStep(i, { time: e.target.value })} /></>}
          </div>
          <Seg className="mt-2" value={st.channel === 'call' ? 'call' : 'wa'} onChange={(v) => setStep(i, { channel: v === 'call' ? 'call' : '' })} options={[['wa', '💬 WhatsApp'], ['call', '📞 AI call']]} />
          {st.channel === 'call' ? <textarea className="input mt-2" rows={2} placeholder="What should the AI cover? e.g. Ask if {{name}} still wants {{interest}}" value={st.text} onChange={(e) => setStep(i, { text: e.target.value })} /> : (<>
            <select className="input mt-2" aria-label="Template" value={st.tpl} onChange={(e) => setStep(i, { tpl: e.target.value })}><TplOptions none="Write my own message" /></select>
            {st.tpl ? <div className="text-[13px] text-muted mt-1.5">{(C.tplByName(st.tpl) || {}).body || ''}</div> : <textarea className="input mt-2" rows={2} placeholder="Hi {{name}}, …" value={st.text} onChange={(e) => setStep(i, { text: e.target.value })} />}
          </>)}
        </div>
      ))}
      <Btn sm icon="plus" className="mt-2.5" onClick={() => setS({ ...s, steps: [...s.steps, { wait: 2, unit: 'day', time: '10:00', tpl: '', text: '' }] })}>Add message</Btn>
    </Modal>
  );
}

/* ---------- campaign (multi-platform) ---------- */
export function CampModal() {
  const S = C.S;
  const SR = [...new Set([...C.sources(S.contacts), ...C.SOURCES.filter((x) => x !== 'AI call')])].sort((x, y) => S.contacts.filter((c) => c.source === y).length - S.contacts.filter((c) => c.source === x).length || x.localeCompare(y));
  const [f, setF] = useState({ name: '', tpl: 'followup_interest', a: 'all', src: [], ch: ['whatsapp'], assign: '', at: C.toLocalInput(C.sod(Date.now()) + C.D + 10 * C.H) });
  const v = f.a.split(':'); const aud = { type: v[0], value: v.slice(1).join(':') || '', src: f.src, ch: f.ch, assign: f.assign };
  const n = C.audienceList(aud).length;
  const toggle = (k, x) => setF({ ...f, [k]: f[k].includes(x) ? f[k].filter((y) => y !== x) : [...f[k], x] });
  const chip = 'inline-flex items-center gap-1.5 border border-line rounded-full px-2.5 py-1 text-[12.5px] cursor-pointer bg-surface has-[:checked]:border-brand has-[:checked]:bg-brand-soft has-[:checked]:text-brand-ink has-[:checked]:font-semibold';
  return (
    <Modal title="New campaign" ok="Schedule campaign" wide onOk={() => {
      if (!aud.ch.length) { C.toast('Choose at least one channel'); return false; } if (!n) { C.toast('No contacts match this filter'); return false; }
      S.campaigns.unshift({ id: C.uid('cp'), name: f.name || 'Untitled campaign', tpl: f.tpl, aud, total: n, sent: 0, delivered: 0, read: 0, replied: 0, orders: 0, status: 'scheduled', at: new Date(f.at).getTime() });
      UI.campTab = 'campaigns'; C.save(); C.render(); C.toast('<b>Campaign scheduled</b> · ' + n + ' contacts'); }}>
      <label className="lbl">Name</label><input className="input" placeholder="e.g. Diwali offer" value={f.name} onChange={(e) => setF({ ...f, name: e.target.value })} />
      <label className="lbl">Template</label><select className="input" value={f.tpl} onChange={(e) => setF({ ...f, tpl: e.target.value })}><TplOptions /></select>
      <label className="lbl">Audience</label>
      <select className="input" value={f.a} onChange={(e) => setF({ ...f, a: e.target.value })}>
        <option value="all">All active contacts</option>{C.TEMPS.map(([t, l]) => <option key={t} value={'temp:' + t}>{l} leads</option>)}{C.STAGES.map(([t, l]) => <option key={t} value={'stage:' + t}>Stage: {l}</option>)}{C.allTags().map((t) => <option key={t} value={'tag:' + t}>Tag: {t}</option>)}
      </select>
      <label className="lbl">Lead platforms <span className="text-muted text-xs">(where the leads came from)</span></label>
      <div className="flex flex-wrap gap-1.5">
        <label className={chip}><input type="checkbox" className="accent-brand m-0" checked={!f.src.length} onChange={() => setF({ ...f, src: [] })} />🌍 All platforms</label>
        {SR.map((s) => <label key={s} className={chip}><input type="checkbox" className="accent-brand m-0" checked={f.src.includes(s)} onChange={() => toggle('src', s)} />{(C.SRCM[s] || ['🔗'])[0]} {s} <span className="text-xs text-muted">{S.contacts.filter((c) => c.source === s).length}</span></label>)}
      </div>
      <label className="lbl">Send via <span className="text-muted text-xs">(channels)</span></label>
      <div className="flex flex-wrap gap-1.5">{C.CH.map(([k, l]) => <label key={k} className={chip}><input type="checkbox" className="accent-brand m-0" checked={f.ch.includes(k)} onChange={() => toggle('ch', k)} />{l}</label>)}</div>
      <div className="grid md:grid-cols-2 gap-x-3">
        <div><label className="lbl">Assign replies to</label><select className="input" value={f.assign} onChange={(e) => setF({ ...f, assign: e.target.value })}><option value="">Auto (lead auto-assign rules)</option>{S.team.map((u) => <option key={u.n}>{u.n}</option>)}</select></div>
        <div><label className="lbl">Send at</label><input className="input" type="datetime-local" value={f.at} onChange={(e) => setF({ ...f, at: e.target.value })} /></div>
      </div>
      <div className="hint font-semibold">{n} contacts · {f.src.length ? f.src.length + ' platform' + (f.src.length > 1 ? 's' : '') : 'all platforms'} · {f.ch.length} channel{f.ch.length !== 1 ? 's' : ''}</div>
    </Modal>
  );
}
