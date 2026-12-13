// Tabs and settings of the postback report (same Google Sheet as the dashboard).
import { ACCOUNTS_TAB, GOOGLE_TAB } from '../sheets';

export const PB_VERSION = '2026-12-14-web1';
export const pbCfg = (P) => ({
  tab: process.env.POSTBACK_TAB || 'Raw_Postback_data',
  cpaTab: process.env.CPA_TAB || 'Brands_CPA',
  costTab: process.env.COST_TAB || 'Costs',
  fxTab: process.env.FX_TAB || 'FX',
  accTab: ACCOUNTS_TAB,
  gaccTab: GOOGLE_TAB,
  reportCur: (process.env.REPORT_CURRENCY || 'EUR').toUpperCase(),
  admin: !!(P && P.admin),
  user: (P && (P.name || P.email)) || 'unknown',
});
// page level: none | view (see the report, sync) | edit (also add costs). Brands & deals: admins only.
export const pbLevel = (P) => (P ? (P.admin ? 'edit' : (P.pages && P.pages.pb) || 'none') : 'none');
