/**
 * The FM Matrix app's usage dashboards on the shared usage report (./UsageReportDashboard, the same report as
 * the Hi Society app's dashboards): one scrollable report, user journeys, the people behind every people
 * number, Recent activity at the top right with a download loader, no email / phone / site id anywhere.
 * These apps are site-wise: the site picker narrows every number (site_id), and web visits count under
 * "All" platforms (anyDevice).
 */
import React from 'react';
import { UsageReportDashboard, type UsageReportConfig } from './UsageReportDashboard';
import { ADOPTION_API } from './api/api';
import { fetchAllSites } from '../posthog-dashboard/api/sitesApi';

const site = (c: Omit<UsageReportConfig, 'scope' | 'anyDevice' | 'fetchSites'>): UsageReportConfig => ({
  ...c, scope: 'site', anyDevice: true, fetchSites: fetchAllSites,
});

export const COMMERCIAL_REPORTS: Record<string, UsageReportConfig> = {
  fm: { ...site({ key: 'fm', apiPath: ADOPTION_API.fm, title: 'FM Matrix', brandName: 'FM Matrix', brandMini: 'FM', brandSub: 'FM Matrix · web & app' }), requireSite: true },
  patm: site({ key: 'patm', apiPath: ADOPTION_API.patm, title: 'PATM', brandName: 'PATM', brandMini: 'PT', brandSub: 'PATM · app' }),
  calendar: site({ key: 'calendar', apiPath: ADOPTION_API.calendar, title: 'Calendar', brandName: 'Calendar', brandMini: 'CA', brandSub: 'Calendar · web & app' }),
  vi: site({ key: 'vi', apiPath: ADOPTION_API.vi, title: 'Vi', brandName: 'Vi', brandMini: 'VI', brandSub: 'Vi · web & app' }),
  accounting: site({ key: 'accounting', apiPath: ADOPTION_API.accounting, title: 'Accounting', brandName: 'Accounting', brandMini: 'AC', brandSub: 'Accounting · web app' }),
  smartsecure: site({ key: 'smartsecure', apiPath: ADOPTION_API.smartsecure, title: 'SmartSecure', brandName: 'SmartSecure', brandMini: 'SS', brandSub: 'SmartSecure · app' }),
  club: site({ key: 'club', apiPath: ADOPTION_API.club, title: 'Club Management', brandName: 'Club', brandMini: 'CL', brandSub: 'Club Management · web & app' }),
  pulse: site({ key: 'pulse', apiPath: ADOPTION_API.pulse, title: 'Panchshil Pulse', brandName: 'Pulse', brandMini: 'PU', brandSub: 'Panchshil Pulse · web & app' }),
};

const report = (config: UsageReportConfig): React.FC => {
  const Report: React.FC = () => <UsageReportDashboard config={config} />;
  Report.displayName = `UsageReport(${config.key})`;
  return Report;
};

export const FmUsageReport = report(COMMERCIAL_REPORTS.fm);
export const PatmUsageReport = report(COMMERCIAL_REPORTS.patm);
export const CalendarUsageReport = report(COMMERCIAL_REPORTS.calendar);
export const ViUsageReport = report(COMMERCIAL_REPORTS.vi);
export const AccountingUsageReport = report(COMMERCIAL_REPORTS.accounting);
export const SmartSecureUsageReport = report(COMMERCIAL_REPORTS.smartsecure);
export const ClubUsageReport = report(COMMERCIAL_REPORTS.club);
export const PulseUsageReport = report(COMMERCIAL_REPORTS.pulse);
