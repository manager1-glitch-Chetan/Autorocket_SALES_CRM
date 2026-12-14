import React from 'react';
import * as C from '../lib/core.js';
import * as A from '../lib/actions.js';
import { Btn } from '../components/ui.jsx';
import Dashboard from './client/Dashboard.jsx';
import Inbox from './client/Inbox.jsx';
import Contacts from './client/Contacts.jsx';
import Contact from './client/Contact.jsx';
import Leads from './client/Leads.jsx';
import Followups from './client/Followups.jsx';
import Orders from './client/Orders.jsx';
import Conversions from './client/Conversions.jsx';
import Scheduler from './client/Scheduler.jsx';
import Automations from './client/Automations.jsx';
import Campaigns from './client/Campaigns.jsx';
import Pages, { newBlankPage } from './client/Pages.jsx';
import PageEditor from './client/PageEditor.jsx';
import Social from './client/Social.jsx';
import Agent from './client/Agent.jsx';
import Settings from './client/Settings.jsx';

/* each view is a plain function (no hooks) so it can run on the sales-person data slice */
export const VIEWS = {
  dashboard: Dashboard, inbox: Inbox, contacts: Contacts, contact: Contact, leads: Leads, followups: Followups, orders: Orders,
  conversions: Conversions, scheduler: Scheduler, automations: Automations, campaigns: Campaigns, pages: Pages, pageEditor: PageEditor,
  social: Social, agent: Agent, settings: Settings,
};

const hide = 'max-md:!hidden';
export const TOP_ACTIONS = {
  dashboard: () => (<><Btn icon="play" className={hide} onClick={() => C.processDue(true)}>Run scheduler</Btn><Btn pri icon="inbox" className={hide} onClick={() => A.nav('inbox')}>Open inbox</Btn></>),
  contacts: () => <Btn pri icon="plus" className={hide} onClick={() => C.openModal('contactForm', {})}>Add contact</Btn>,
  followups: () => (<><Btn icon="play" className={hide} onClick={() => C.processDue(true)}>Send due now</Btn><Btn pri icon="form" onClick={() => C.openModal('fuForm', {})}><span className="max-sm:hidden">Fill follow-up form</span><span className="sm:hidden">Form</span></Btn></>),
  orders: () => <Btn pri icon="plus" onClick={() => C.openModal('orderForm', {})}><span className="max-sm:hidden">Create order</span><span className="sm:hidden">Order</span></Btn>,
  scheduler: () => (<><Btn icon="plus" className={hide} onClick={() => C.openModal('seq', {})}>Sequence</Btn><Btn pri icon="clock" onClick={() => C.openModal('schedule', {})}><span className="max-sm:hidden">Schedule message</span><span className="sm:hidden">Schedule</span></Btn></>),
  campaigns: () => (<><Btn icon="plus" className={hide} onClick={() => C.openModal('tpl', {})}>Create template</Btn><Btn pri icon="mega" onClick={() => C.openModal('camp')}><span className="max-sm:hidden">New campaign</span><span className="sm:hidden">New</span></Btn></>),
  pages: () => (<><Btn icon="spark" className={hide} onClick={() => C.openModal('studio', {})}>Image library</Btn><Btn icon="plus" className={hide} onClick={newBlankPage}>Blank page</Btn><Btn pri icon="spark" onClick={() => C.openModal('aiPage', {})}><span className="max-sm:hidden">Create with AI</span><span className="sm:hidden">AI page</span></Btn></>),
  social: () => (<><Btn icon="spark" className={hide} onClick={() => C.openModal('studio', {})}>Image library</Btn><Btn pri icon="share" onClick={() => C.openModal('post', {})}><span className="max-sm:hidden">New post</span><span className="sm:hidden">Post</span></Btn></>),
  contact: () => <Btn icon="back" onClick={() => A.nav('contacts')}><span className="max-sm:hidden">All contacts</span></Btn>,
};
