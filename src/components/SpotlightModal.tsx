import React, { useEffect, useMemo, useRef, useState } from 'react';
import { ArrowLeft, Search, X } from 'lucide-react';
import { useErp } from '../context/ErpContext';
import { getRoutesForRole } from '../utils/erpLogic';
import { NAV_GROUPS } from '../data/sitemap';

interface SpotlightResult {
  id: string;
  label: string;
  category: string;
  meta: string;
  path: string;
}

export function SpotlightModal() {
  const { spotlightOpen, setSpotlightOpen, role, navigate, customers, units, projects, receipts } = useErp();
  const [query, setQuery] = useState('');
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (spotlightOpen) {
      setQuery('');
      setTimeout(() => inputRef.current?.focus(), 20);
    }
  }, [spotlightOpen]);

  useEffect(() => {
    const onEsc = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && spotlightOpen) setSpotlightOpen(false);
    };
    window.addEventListener('keydown', onEsc);
    return () => window.removeEventListener('keydown', onEsc);
  }, [setSpotlightOpen, spotlightOpen]);

  const permittedRoutes = useMemo(() => getRoutesForRole(role), [role]);
  const permittedPaths = useMemo(() => new Set(permittedRoutes.map((r) => r.path)), [permittedRoutes]);

  const results = useMemo<SpotlightResult[]>(() => {
    const q = query.trim().toLowerCase();
    const out: SpotlightResult[] = [];

    for (const r of permittedRoutes) {
      const grp = NAV_GROUPS.find((g) => g.id === r.group)?.label || '';
      const haystack = `${r.label} ${r.path} ${grp} ${(r.keywords || []).join(' ')}`.toLowerCase();
      if (!q || haystack.includes(q)) {
        out.push({
          id: `route-${r.path}`,
          label: r.label,
          category: grp,
          meta: r.path,
          path: r.path,
        });
      }
    }

    if (q) {
      for (const c of customers) {
        if (`${c.name} ${c.id} ${c.phone}`.toLowerCase().includes(q)) {
          out.push({
            id: `cus-${c.id}`,
            label: c.name,
            category: 'عميل',
            meta: `${c.id} · ${c.phone}`,
            path: `/customers/${c.id}`,
          });
        }
      }

      if (permittedPaths.has('/units')) {
        for (const u of units) {
          if (`${u.id} ${u.code} ${u.projectName} ${u.type}`.toLowerCase().includes(q)) {
            out.push({
              id: `unt-${u.id}`,
              label: `وحدة ${u.code} — ${u.projectName}`,
              category: 'وحدة عقارية',
              meta: u.id,
              path: `/units/${u.id}`,
            });
          }
        }
      }

      if (permittedPaths.has('/projects')) {
        for (const p of projects) {
          if (`${p.name} ${p.id} ${p.city}`.toLowerCase().includes(q)) {
            out.push({
              id: `prj-${p.id}`,
              label: p.name,
              category: 'مشروع',
              meta: `${p.id} · ${p.city}`,
              path: `/projects/${p.id}`,
            });
          }
        }
      }

      if (permittedPaths.has('/receipts')) {
        for (const rec of receipts) {
          if (`${rec.receiptNumber} ${rec.id} ${rec.customerName}`.toLowerCase().includes(q)) {
            out.push({
              id: `rec-${rec.id}`,
              label: `${rec.receiptNumber} — ${rec.customerName}`,
              category: 'إيصال قبض',
              meta: rec.id,
              path: `/receipts/${rec.id}`,
            });
          }
        }
      }
    }

    return out.slice(0, 14);
  }, [customers, permittedPaths, permittedRoutes, projects, query, receipts, units]);

  if (!spotlightOpen) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-start justify-center pt-[12vh] px-4"
      role="dialog"
      aria-modal="true"
      aria-label="البحث السريع Spotlight"
    >
      <div
        className="fixed inset-0 bg-black/35 backdrop-blur-xs"
        onClick={() => setSpotlightOpen(false)}
      />
      <div className="relative z-10 w-full max-w-xl rounded-2xl bg-white/95 dark:bg-[#1C1C1E]/95 backdrop-blur-xl border border-black/[0.1] dark:border-white/[0.14] shadow-2xl overflow-hidden">
        <div className="flex items-center gap-3 px-4 h-13 border-b border-black/[0.06] dark:border-white/[0.08]">
          <Search className="w-4 h-4 text-[#86868B] shrink-0" aria-hidden="true" />
          <input
            ref={inputRef}
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="ابحث عن صفحة، عميل (cus-0225)، وحدة (unt-I-303)، أو إيصال…"
            aria-label="بحث في النظام"
            className="flex-1 bg-transparent text-sm text-[#1D1D1F] dark:text-[#F5F5F7] placeholder:text-[#86868B] outline-none"
          />
          <button
            type="button"
            onClick={() => setSpotlightOpen(false)}
            aria-label="إغلاق البحث"
            className="p-1 rounded-lg text-[#86868B] hover:text-[#1D1D1F] dark:hover:text-white"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="max-h-[55vh] overflow-y-auto py-2">
          {results.length === 0 ? (
            <div className="py-10 text-center text-xs text-[#6E6E73] dark:text-[#98989D]">
              لا توجد نتائج مطابقة لـ «{query}» ضمن صلاحيات دورك الحالي.
            </div>
          ) : (
            <ul>
              {results.map((item) => (
                <li key={item.id}>
                  <button
                    type="button"
                    onClick={() => {
                      navigate(item.path);
                      setSpotlightOpen(false);
                    }}
                    className="w-full px-4 py-2.5 flex items-center justify-between gap-4 hover:bg-[#0071E3]/10 text-right transition-colors group"
                  >
                    <div className="min-w-0">
                      <div className="text-sm font-medium text-[#1D1D1F] dark:text-[#F5F5F7] group-hover:text-[#0071E3] dark:group-hover:text-[#0A84FF] truncate">
                        {item.label}
                      </div>
                      <div className="text-[11px] text-[#6E6E73] dark:text-[#98989D] flex items-center gap-2">
                        <span>{item.category}</span>
                        <span aria-hidden="true">·</span>
                        <span className="font-mono-num">{item.meta}</span>
                      </div>
                    </div>
                    <ArrowLeft className="w-4 h-4 text-[#86868B] group-hover:text-[#0071E3] shrink-0" aria-hidden="true" />
                  </button>
                </li>
              ))}
            </ul>
          )}
        </div>
      </div>
    </div>
  );
}
