import { useRef } from 'react';
import '../guide.css';
import html from './guideHtml.js';

/** Developer guide: architecture, schema, APIs, provider adapters, build plan. Static content with copy buttons. */
export default function Guide() {
  const ref = useRef(null);
  const onClick = async (e) => {
    const go = e.target.closest('[data-go]');
    if (go) { e.preventDefault(); ref.current.querySelector('#' + go.dataset.go)?.scrollIntoView({ behavior: 'smooth' }); return; }
    const btn = e.target.closest('[data-copy]');
    if (btn) {
      const text = btn.closest('.codeb').querySelector('pre').textContent;
      try { await navigator.clipboard.writeText(text); btn.textContent = 'Copied'; } catch { btn.textContent = 'Select and copy'; }
      setTimeout(() => (btn.textContent = 'Copy'), 1600);
    }
  };
  return <div ref={ref} className="guide-root" onClick={onClick} dangerouslySetInnerHTML={{ __html: html }} />;
}
