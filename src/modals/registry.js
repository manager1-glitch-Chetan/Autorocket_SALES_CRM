import * as CM from './contactModals.jsx';
import * as WM from './workModals.jsx';
import * as KM from './campaignModals.jsx';
import * as SM from './settingsModals.jsx';
import * as MM from './marketingModals.jsx';
import { WfEditor, WfTest } from '../views/client/Automations.jsx';

export const MODALS = {
  contactForm: CM.ContactForm, confirmDelete: CM.ConfirmDelete, importContacts: CM.ImportContacts, exportContacts: CM.ExportContacts,
  bulkTag: CM.BulkTag, bulkOwner: CM.BulkOwner, journey: CM.JourneyModal, aiMeta: CM.AiMeta, flowTest: CM.FlowTest, install: CM.Install, plans: CM.Plans,
  fuForm: WM.FuForm, outcome: WM.Outcome, orderForm: WM.OrderForm, product: WM.ProductModal, faq: WM.FaqModal,
  confirm: KM.Confirm, tpl: KM.TplModal, schedule: KM.ScheduleModal, seq: KM.SeqModal, camp: KM.CampModal,
  wfEditor: WfEditor, wfTest: WfTest,
  aiPage: MM.AiPage, lpPreview: MM.LpPreview, waVisitor: MM.WaVisitor, published: MM.Published, edAI: MM.EdAI, post: MM.PostComposer, boost: MM.Boost, studio: MM.Studio,
  invite: SM.Invite, staffLogin: SM.StaffLogin, igCfg: SM.IgCfg, igHelp: SM.IgHelp, igUpload: SM.IgUpload, igReport: SM.IgReport, igReports: SM.IgReports,
};
