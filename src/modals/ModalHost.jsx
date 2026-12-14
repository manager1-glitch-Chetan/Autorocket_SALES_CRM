import React from 'react';
import * as C from '../lib/core.js';
import { HtmlModal } from './Modal.jsx';
import { MODALS } from './registry.js';

export default function ModalHost() {
  const m = C.getModal(); if (!m) return null;
  if (m.type === 'html') return <HtmlModal key={m.key} {...m.props} />;
  const Cmp = MODALS[m.type];
  if (!Cmp) return <HtmlModal key={m.key} title="Coming soon" html={`<p>${m.type}</p>`} />;
  return <Cmp key={m.key} {...m.props} />;
}
