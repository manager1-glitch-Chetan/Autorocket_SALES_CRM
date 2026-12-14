import React, { useMemo, useState } from 'react';
import * as C from '../lib/core.js';
import Modal from './Modal.jsx';
import { Btn, IconBtn, Seg, cx } from '../components/ui.jsx';
import { Bubble, Phone, MapEditor, TplOptions, ContactOptions } from '../components/wa.jsx';

const { UI } = C;

/* ---------- follow-up form ---------- */
export function FuForm({ id, cid }) {
  const S = C.S; const f = id ? S.followups.find((x) => x.id === id) : null;
  const base = f || { cid: cid || UI.active || (S.contacts[0] || {}).id, due: C.sod(Date.now()) + C.D + 10 * C.H, text: '', type: 'whatsapp', priority: 'Medium', assignee: (S.team.find((u) => u.r === 'Owner') || S.team[0] || { n: '' }).n, notes: '', tpl: '', caller: 'ai' };
  const editing = f && f.status !== 'todo';
  const [s, setS] = useState(() => {
    const t = C.tplByName(base.tpl); const c = C.byId(base.cid);
    return { cid: base.cid, type: base.type, due: C.toLocalInput(base.due), pri: base.priority, tpl: base.tpl || '', map: t ? { ...t.map } : {}, msg: editing && base.type === 'whatsapp' ? f.text : t && c ? C.fillTpl(t, t.map, c) : '', task: editing && base.type !== 'whatsapp' ? f.text : '', caller: base.caller === 'ai' ? 'ai' : 'team', as: base.assignee || (S.team[0] || {}).n || '', temp: '', notes: base.notes || '' };
  });
  const set = (p) => setS((o) => ({ ...o, ...p }));
  const c = C.byId(s.cid); const t = C.tplByName(s.tpl);
  const refill = (p) => { const n = { ...s, ...p }; const tt = C.tplByName(n.tpl); const cc = C.byId(n.cid); if (tt && cc) n.msg = C.fillTpl(tt, n.map, cc); setS(n); };
  const save = () => {
    const type = s.type; const due = new Date(s.due).getTime(); const text = type === 'whatsapp' ? s.msg.trim() : s.task.trim();
    if (!text) { C.toast(type === 'whatsapp' ? 'Write a message or pick a template.' : 'Add task details.'); return false; }
    if (!due) { C.toast('Pick a date and time.'); return false; }
    const rec = f || C.newFu({});
    Object.assign(rec, { cid: c.id, due, text, type, caller: type === 'call' ? s.caller : '', priority: s.pri, assignee: s.as, notes: s.notes, tpl: type === 'whatsapp' ? s.tpl : '', mode: type === 'call' && s.caller === 'ai' ? 'auto' : 'manual', status: 'scheduled', source: editing && f.source ? f.source : 'Manual form · ' + s.as.split(' ')[0] });
    if (!f) S.followups.push(rec);
    if (s.temp) { c.temp = s.temp; c.tempMode = 'manual'; C.addTL(c, 'Temperature set to ' + C.tempName(s.temp) + ' by team'); }
    C.addTL(c, `${C.TYPES[type]} scheduled for ${C.whenLabel(due)}`); C.save(); C.render(); C.toast(`<b>Saved</b> · ${C.TYPES[type]} ${C.whenLabel(due)}`);
  };
  return (
    <Modal title={editing ? 'Edit follow-up' : 'Follow-up form'} ok="Save follow-up" onOk={save} wide>
      <div className="grid lg:grid-cols-[1.25fr_1fr] gap-5">
        <div>
          {f && f.status === 'todo' && <div className="border border-line rounded-xl p-2.5 bg-surface2 mt-3"><b className="text-[13px]">Why this form:</b> <span className="text-[13px]">{f.text} · {f.source}</span></div>}
          <label className="lbl">Customer</label><select className="input" value={s.cid} onChange={(e) => refill({ cid: e.target.value })}><ContactOptions /></select>
          <label className="lbl">Follow-up type</label>
          <Seg className="!flex-wrap" value={s.type} onChange={(v) => set({ type: v })} options={Object.entries(C.TYPES).map(([k, l]) => [k, `${C.TYPEIC[k]} ${l}`])} />
          <div className="grid md:grid-cols-2 gap-x-3">
            <div><label className="lbl">Date & time</label><input className="input" type="datetime-local" value={s.due} onChange={(e) => set({ due: e.target.value })} /></div>
            <div><label className="lbl">Priority</label><select className="input" value={s.pri} onChange={(e) => set({ pri: e.target.value })}>{['High', 'Medium', 'Low'].map((p) => <option key={p}>{p}</option>)}</select></div>
          </div>
          {s.type === 'whatsapp' ? (<>
            <label className="lbl">Template</label><select className="input" value={s.tpl} onChange={(e) => { const tt = C.tplByName(e.target.value); refill({ tpl: e.target.value, map: tt ? { ...tt.map } : {} }); }}><TplOptions none="Write my own message" /></select>
            {t && <><label className="lbl">Fill variables</label><MapEditor t={t} map={s.map} onChange={(m) => refill({ map: m })} /></>}
            <label className="lbl">Message</label><textarea className="input" rows={4} placeholder="Hi Rahul ji, …" value={s.msg} onChange={(e) => set({ msg: e.target.value })} />
          </>) : (<>
            {s.type === 'call' && (<><label className="lbl">Who calls</label><Seg value={s.caller} onChange={(v) => set({ caller: v })} options={[['ai', '🤖 AI calls automatically'], ['team', '👤 Team member']]} /><div className="hint">AI calling is switched off in this build — AI calls are cancelled when due.</div></>)}
            <label className="lbl">Task details</label><input className="input" placeholder="e.g. Call and confirm discount approval" value={s.task} onChange={(e) => set({ task: e.target.value })} />
          </>)}
          <div className="grid md:grid-cols-2 gap-x-3">
            <div><label className="lbl">Assign to</label><select className="input" value={s.as} onChange={(e) => set({ as: e.target.value })}>{S.team.map((u) => <option key={u.n}>{u.n}</option>)}</select></div>
            <div><label className="lbl">Set lead temperature</label><select className="input" value={s.temp} onChange={(e) => set({ temp: e.target.value })}><option value="">Keep as AI decides</option>{C.TEMPS.map(([x, l]) => <option key={x} value={x}>{l}</option>)}</select></div>
          </div>
          <label className="lbl">Internal notes</label><textarea className="input" rows={2} value={s.notes} onChange={(e) => set({ notes: e.target.value })} />
        </div>
        <div className="max-lg:hidden"><label className="lbl">Preview</label>
          <Phone minH={360}>
            {s.type !== 'whatsapp' ? <Bubble className="!max-w-none" text={<><b>{C.TYPEIC[s.type]} {C.TYPES[s.type]}</b>{'\n' + (s.task || 'Task details…') + '\n\n'}<span className="text-muted">{s.type === 'call' && s.caller === 'ai' ? C.S.agent.name + ' will call automatically at this time.' : 'This is a task for ' + s.as + ' — nothing is sent to the customer.'}</span></>} />
              : t ? <Bubble t={{ ...t, map: s.map }} mode="sample" c={c} /> : <Bubble text={s.msg} />}
          </Phone>
        </div>
      </div>
    </Modal>
  );
}

/* ---------- mark done ---------- */
export function Outcome({ id }) {
  const S = C.S; const f = S.followups.find((x) => x.id === id); const c = C.byId(f.cid);
  return (
    <Modal title="Mark follow-up done" ok="Mark done" onOk={(el) => {
      const o = el.querySelector('#oc-o').value, nd = el.querySelector('#oc-d').value; f.status = 'done'; f.outcome = o; f.notes = (f.notes ? f.notes + ' · ' : '') + el.querySelector('#oc-n').value; C.addTL(c, `${C.TYPES[f.type]} done: ${o}`);
      if (o === 'Not interested') { c.stage = 'lost'; c.temp = 'cold'; } if (o.startsWith('Interested') && c.tempMode === 'auto') c.score = Math.min(99, c.score + 10);
      if (nd) S.followups.push(C.newFu({ cid: c.id, due: new Date(nd).getTime(), text: 'Follow up after: ' + o, status: 'todo', mode: 'manual', source: 'Manual form · next step', type: f.type }));
      C.save(); C.render(); if (o === 'Order placed') { setTimeout(() => C.openModal('orderForm', { cid: c.id }), 0); } else C.toast('<b>Done</b> · ' + C.esc(o));
    }}>
      <p className="text-[13px] text-muted mt-3">{C.fuLabel(f)} with <b>{c.name}</b> — {f.text}</p>
      <label className="lbl" htmlFor="oc-o">Outcome</label><select className="input" id="oc-o">{['Interested — follow up again', 'Order placed', 'Call back later', 'Not reachable', 'Not interested'].map((o) => <option key={o}>{o}</option>)}</select>
      <label className="lbl" htmlFor="oc-n">Notes</label><textarea className="input" id="oc-n" rows={2} />
      <label className="lbl" htmlFor="oc-d">Next follow-up (optional)</label><input className="input" type="datetime-local" id="oc-d" />
    </Modal>
  );
}

/* ---------- order form ---------- */
export function OrderForm({ oid, cid }) {
  const S = C.S; const ex = oid ? S.orders.find((o) => o.id === oid) : null;
  const [o, setO] = useState(() => (ex ? JSON.parse(JSON.stringify(ex)) : { id: 'ORD-' + S.orderSeq, cid: cid || UI.active || (S.contacts[0] || {}).id || '', items: [S.products[0] ? { pid: S.products[0].id, n: S.products[0].name, q: 1, p: S.products[0].price } : { pid: '', n: '', q: 1, p: 0 }], status: 'new', source: 'Manual', created: Date.now(), pay: 'Pending', method: 'UPI', paid: 0, disc: 0, discType: '₹', charge: 0, gst: false, date: '', address: '', notes: '' }));
  const [wa, setWa] = useState(!ex);
  const set = (p) => setO((x) => ({ ...x, ...p }));
  const setItem = (i, p) => setO((x) => ({ ...x, items: x.items.map((it, j) => (j === i ? { ...it, ...p } : it)) }));
  const k = C.orderCalc(o);
  const save = () => {
    if (!o.items.length || o.items.some((i) => !(i.q > 0))) { C.toast('Every product needs a quantity.'); return false; }
    const c = C.byId(o.cid);
    if (ex) { Object.assign(ex, o); C.addTL(c, `Order ${o.id} updated`); C.toast(`<b>${o.id}</b> saved`); }
    else { S.orderSeq++; o.by = C.meName(); S.orders.unshift(o); C.addTL(c, `Order ${o.id} created by ${o.by} · ${C.money(C.orderTotal(o))}`); if (c.stage !== 'won') { c.stage = 'won'; c.score = Math.max(c.score, 95); } C.toast(`<b>${o.id}</b> created · ${C.money(C.orderTotal(o))}`); }
    if (wa) { const t = C.tplByName('order_confirmed'); if (t) { S.followups.push(C.newFu({ cid: c.id, due: Date.now() - 1, text: C.fillTpl(t, Object.assign({}, t.map, { 3: 'custom:' + o.items.map((i) => i.n).join(', ') }), c, { order_id: o.id, amount: C.money(C.orderTotal(o)) }), tpl: 'order_confirmed', source: 'Order form' })); C.processDue(); } }
    C.save(); C.render();
  };
  return (
    <Modal title={ex ? 'Order ' + o.id : 'Create order'} ok={ex ? 'Save order' : 'Create order'} onOk={save} wide>
      <div className="grid lg:grid-cols-[1.7fr_1fr] gap-5">
        <div>
          <div className="grid md:grid-cols-2 gap-x-3">
            <div><label className="lbl">Customer</label><select className="input" value={o.cid} onChange={(e) => set({ cid: e.target.value })}><ContactOptions /></select></div>
            <div><label className="lbl">Order status</label><select className="input" value={o.status} onChange={(e) => set({ status: e.target.value })}>{C.OSTAT.map((s) => <option key={s[0]} value={s[0]}>{s[1]}</option>)}</select></div>
          </div>
          <label className="lbl">Products</label>
          <div className="border border-line rounded-xl overflow-hidden">
            <div className="grid gap-2 items-center px-2.5 py-2 bg-surface2 text-xs font-bold text-muted border-b border-line grid-cols-[minmax(0,1fr)_60px_84px_30px] md:grid-cols-[minmax(0,1fr)_64px_92px_84px_30px]"><span>Product</span><span>Qty</span><span>Price ₹</span><span className="max-md:hidden">Total</span><span /></div>
            {o.items.map((it, i) => (
              <div key={i} className="grid gap-2 items-center px-2.5 py-2 border-b border-line last:border-b-0 grid-cols-[minmax(0,1fr)_60px_84px_30px] md:grid-cols-[minmax(0,1fr)_64px_92px_84px_30px]">
                <select className="input !px-2 !py-1.5" aria-label={`Product ${i + 1}`} value={it.pid} onChange={(e) => { const p = S.products.find((x) => x.id === e.target.value); setItem(i, { pid: p.id, n: p.name, p: p.price }); }}>{S.products.map((p) => <option key={p.id} value={p.id}>{p.name}</option>)}</select>
                <input className="input !px-2 !py-1.5" type="number" min="1" aria-label="Quantity" value={it.q} onChange={(e) => setItem(i, { q: Math.max(0, +e.target.value || 0) })} />
                <input className="input !px-2 !py-1.5" type="number" min="0" aria-label="Price" value={it.p} onChange={(e) => setItem(i, { p: Math.max(0, +e.target.value || 0) })} />
                <b className="text-[13px] max-md:hidden">{C.money(it.q * it.p)}</b>
                <IconBtn sm icon="x" label="Remove product" disabled={o.items.length < 2} onClick={() => set({ items: o.items.filter((_, j) => j !== i) })} />
              </div>
            ))}
          </div>
          <Btn sm icon="plus" className="mt-2" onClick={() => { const used = o.items.map((i) => i.pid); const p = S.products.find((x) => !used.includes(x.id)) || S.products[0]; set({ items: [...o.items, { pid: p.id, n: p.name, q: 1, p: p.price }] }); }}>Add product</Btn>
          <div className="grid md:grid-cols-3 gap-x-3">
            <div><label className="lbl">Discount</label><div className="flex gap-1"><input className="input" type="number" min="0" value={o.disc} onChange={(e) => set({ disc: +e.target.value || 0 })} /><select className="input !w-16" aria-label="Discount type" value={o.discType} onChange={(e) => set({ discType: e.target.value })}><option>₹</option><option>%</option></select></div></div>
            <div><label className="lbl">Delivery / install ₹</label><input className="input" type="number" min="0" value={o.charge} onChange={(e) => set({ charge: +e.target.value || 0 })} /></div>
            <div><label className="lbl max-md:hidden">&nbsp;</label><label className="flex items-center gap-2 text-[13px] h-[38px] cursor-pointer"><input type="checkbox" className="accent-brand" checked={o.gst} onChange={(e) => set({ gst: e.target.checked })} />Add GST 18%</label></div>
          </div>
          <div className="grid md:grid-cols-3 gap-x-3">
            <div><label className="lbl">Payment</label><select className="input" value={o.pay} onChange={(e) => set({ pay: e.target.value })}>{['Pending', 'Partial', 'Paid', 'Refunded'].map((p) => <option key={p}>{p}</option>)}</select></div>
            <div><label className="lbl">Method</label><select className="input" value={o.method} onChange={(e) => set({ method: e.target.value })}>{['UPI', 'Card', 'Cash', 'Net banking', 'Payment link'].map((p) => <option key={p}>{p}</option>)}</select></div>
            {o.pay === 'Partial' && <div><label className="lbl">Amount paid ₹</label><input className="input" type="number" min="0" value={o.paid} onChange={(e) => set({ paid: +e.target.value || 0 })} /></div>}
          </div>
          <div className="grid md:grid-cols-2 gap-x-3">
            <div><label className="lbl">Delivery / install date</label><input className="input" type="date" value={o.date} onChange={(e) => set({ date: e.target.value })} /></div>
            <div><label className="lbl">Address</label><input className="input" placeholder="Showroom pickup" value={o.address} onChange={(e) => set({ address: e.target.value })} /></div>
          </div>
          <label className="lbl">Notes</label><textarea className="input" rows={2} value={o.notes} onChange={(e) => set({ notes: e.target.value })} />
        </div>
        <div>
          <label className="lbl">Summary · {o.id}</label>
          <div className="bg-surface2 border border-line rounded-xl px-3.5 py-3 text-sm">
            <div className="flex justify-between py-[3px]"><span>Subtotal ({o.items.reduce((a, i) => a + +i.q, 0)} items)</span><b>{C.money(k.sub)}</b></div>
            {k.disc > 0 && <div className="flex justify-between py-[3px] text-ok"><span>Discount</span><b>− {C.money(k.disc)}</b></div>}
            {k.charge > 0 && <div className="flex justify-between py-[3px]"><span>Delivery / installation</span><b>{C.money(k.charge)}</b></div>}
            {k.gst > 0 && <div className="flex justify-between py-[3px]"><span>GST 18%</span><b>{C.money(k.gst)}</b></div>}
            <div className="flex justify-between font-display text-xl font-bold border-t border-line mt-1.5 pt-2"><span>Total</span><span>{C.money(k.total)}</span></div>
            {o.pay === 'Partial' && <><div className="flex justify-between text-[13px]"><span>Paid</span><b>{C.money(o.paid)}</b></div><div className="flex justify-between text-[13px] text-danger"><span>Balance</span><b>{C.money(k.total - o.paid)}</b></div></>}
          </div>
          <label className="flex items-center gap-2 text-[13px] mt-3.5 cursor-pointer"><input type="checkbox" className="accent-brand" checked={wa} onChange={(e) => setWa(e.target.checked)} />Send order confirmation on WhatsApp</label>
          <p className="hint">Uses the <b>order_confirmed</b> template.</p>
        </div>
      </div>
    </Modal>
  );
}

/* ---------- AI agent: product + FAQ ---------- */
export function ProductModal({ id }) {
  const S = C.S; const ex = id ? S.products.find((p) => p.id === id) : null;
  const p = ex || { id: C.uid('p'), name: '', price: 0, cat: 'Accessories', unit: '', kw: [], desc: '' };
  const g = (el, s) => el.querySelector(s).value;
  return (
    <Modal title={ex ? 'Edit product' : 'Add product'} ok={ex ? 'Save changes' : 'Add product'} onOk={(el) => {
      const name = g(el, '#pp-n').trim(); if (!name) { C.toast('Give the product a name.'); return false; }
      Object.assign(p, { name, price: +g(el, '#pp-p') || 0, unit: g(el, '#pp-u'), cat: g(el, '#pp-c'), desc: g(el, '#pp-d'), kw: g(el, '#pp-k').split(',').map((x) => x.trim().toLowerCase()).filter(Boolean) });
      if (!p.kw.length) p.kw = [p.name.toLowerCase()]; if (!ex) S.products.push(p); S.ob = S.ob || {}; S.ob.prod = true; C.save(); C.render(); C.toast(`<b>${C.esc(p.name)}</b> saved — AI will quote ${C.money(p.price)}`); }}>
      <label className="lbl" htmlFor="pp-n">Name</label><input className="input" id="pp-n" defaultValue={p.name} />
      <div className="grid grid-cols-2 gap-x-3"><div><label className="lbl" htmlFor="pp-p">Price (₹)</label><input className="input" type="number" id="pp-p" defaultValue={p.price} /></div><div><label className="lbl" htmlFor="pp-u">Unit</label><input className="input" id="pp-u" defaultValue={p.unit} placeholder="per year" /></div></div>
      <label className="lbl" htmlFor="pp-c">Category</label><input className="input" id="pp-c" defaultValue={p.cat} />
      <label className="lbl" htmlFor="pp-d">Short description</label><input className="input" id="pp-d" defaultValue={p.desc} />
      <label className="lbl" htmlFor="pp-k">Words customers use (comma separated)</label><input className="input" id="pp-k" defaultValue={p.kw.join(', ')} placeholder="dashcam, camera" />
    </Modal>
  );
}
export function FaqModal({ q }) {
  return (
    <Modal title={q ? 'Add answer to FAQ' : 'Add FAQ'} ok="Add FAQ" onOk={(el) => {
      const qq = el.querySelector('#fq-q').value.trim(), an = el.querySelector('#fq-a').value.trim();
      if (!qq || !an) { C.toast(q ? 'Write the answer.' : 'Add both a question and an answer.'); return false; }
      C.S.faqs.push({ q: qq, a: an }); C.save(); C.render(); if (q) C.toast(`${C.esc(C.S.agent.name)} can answer this now`); }}>
      <label className="lbl" htmlFor="fq-q">Question</label><input className="input" id="fq-q" defaultValue={q || ''} />
      <label className="lbl" htmlFor="fq-a">Answer</label><textarea className="input" id="fq-a" placeholder={`What should ${C.S.agent.name} say?`} />
    </Modal>
  );
}
