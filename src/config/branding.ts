import { ErpBusinessSettings } from '../types/erp';

export const BRANDING = {
  tradeName: 'VORTX العقارية',
  englishName: 'VORTX Real Estate ERP',
  shortName: 'VORTX',
  legalName: 'شركة فورتكس للتطوير العقاري والاستثمار (ش.م.م)',
  tagline: 'منظومة إدارة التطوير العقاري والمحاسبة المتكاملة',
  domain: 'vortx-re.sa',
  email: 'info@vortx-re.sa',
  hotline: '9200 18400',
  commercialRegister: '1010948215',
  taxCard: '310492817400003',
  address: 'الرياض · طريق الملك فهد · برج فورتكس للأعمال',
  developerName: 'VORTX DEV',
  developerCredit: 'تم التطوير بواسطة VORTX DEV',
  storagePrefix: 'vortx_erp_v1_',
  legacyStoragePrefix: 'difaf_erp_v1_',
  defaultDemoDate: '2026-12-14',
} as const;

export function getTodayIso(settings?: Pick<ErpBusinessSettings, 'demoDate'> | null): string {
  const configured = settings?.demoDate?.trim();
  if (configured && /^\d{4}-\d{2}-\d{2}$/.test(configured)) {
    return configured;
  }
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const d = String(now.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

const ARABIC_MONTHS = [
  'يناير',
  'فبراير',
  'مارس',
  'أبريل',
  'مايو',
  'يونيو',
  'يوليو',
  'أغسطس',
  'سبتمبر',
  'أكتوبر',
  'نوفمبر',
  'ديسمبر',
];

export function formatArabicDate(isoDate: string): string {
  const match = /^(\d{4})-(\d{2})-(\d{2})/.exec(isoDate);
  if (!match) return isoDate;
  const year = parseInt(match[1], 10);
  const monthIdx = parseInt(match[2], 10) - 1;
  const day = parseInt(match[3], 10);
  const monthName = ARABIC_MONTHS[monthIdx] || match[2];
  return `${day} ${monthName} ${year}`;
}

export function migrateLegacyStorageKey(keySuffix: string): string | null {
  try {
    const newKey = `${BRANDING.storagePrefix}${keySuffix}`;
    const existing = window.localStorage.getItem(newKey);
    if (existing !== null) return existing;
    const oldKey = `${BRANDING.legacyStoragePrefix}${keySuffix}`;
    const legacy = window.localStorage.getItem(oldKey);
    if (legacy !== null) {
      window.localStorage.setItem(newKey, legacy);
      window.localStorage.removeItem(oldKey);
      return legacy;
    }
    return null;
  } catch {
    return null;
  }
}
