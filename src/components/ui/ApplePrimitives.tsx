import React from 'react';
import { Search } from 'lucide-react';

export function PageHeader({
  title,
  subtitle,
  actions,
}: {
  title: string;
  subtitle?: string;
  actions?: React.ReactNode;
}) {
  return (
    <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 pb-6 border-b border-black/[0.06] dark:border-white/[0.08]">
      <div className="min-w-0">
        <h1 className="text-2xl sm:text-[28px] font-semibold tracking-tight text-[#1D1D1F] dark:text-[#F5F5F7] leading-tight">
          {title}
        </h1>
        {subtitle && (
          <p className="mt-1.5 text-sm text-[#6E6E73] dark:text-[#98989D] leading-relaxed">
            {subtitle}
          </p>
        )}
      </div>
      {actions && (
        <div className="flex items-center gap-2.5 shrink-0 flex-wrap">
          {actions}
        </div>
      )}
    </div>
  );
}

export interface MetricItem {
  label: string;
  value: string;
  sublabel?: string;
  tone?: 'neutral' | 'positive' | 'warning' | 'danger' | 'accent';
  onClick?: () => void;
}

export function MetricStrip({
  items,
  columns = 4,
}: {
  items: MetricItem[];
  columns?: 2 | 3 | 4 | 5;
}) {
  const gridCols =
    columns === 2
      ? 'grid-cols-1 sm:grid-cols-2'
      : columns === 3
      ? 'grid-cols-1 sm:grid-cols-3'
      : columns === 5
      ? 'grid-cols-2 lg:grid-cols-5'
      : 'grid-cols-1 sm:grid-cols-2 xl:grid-cols-4';

  const toneClass = (tone?: MetricItem['tone']) => {
    switch (tone) {
      case 'positive':
        return 'text-[#16A34A] dark:text-[#30D158]';
      case 'warning':
        return 'text-[#D97706] dark:text-[#FF9F0A]';
      case 'danger':
        return 'text-[#DC2626] dark:text-[#FF453A]';
      case 'accent':
        return 'text-[#0071E3] dark:text-[#0A84FF]';
      default:
        return 'text-[#1D1D1F] dark:text-[#F5F5F7]';
    }
  };

  return (
    <div
      className={`grid ${gridCols} bg-white dark:bg-[#1C1C1E] rounded-2xl border border-black/[0.06] dark:border-white/[0.08] divide-y sm:divide-y-0 sm:divide-x sm:divide-x-reverse divide-black/[0.06] dark:divide-white/[0.08] overflow-hidden`}
    >
      {items.map((item, idx) => {
        const inner = (
          <div className="p-5 text-right w-full">
            <div className="text-xs font-medium text-[#6E6E73] dark:text-[#98989D]">
              {item.label}
            </div>
            <div className={`mt-2 text-2xl font-semibold tracking-tight font-mono-num ${toneClass(item.tone)}`}>
              {item.value}
            </div>
            {item.sublabel && (
              <div className="mt-1.5 text-xs text-[#86868B] dark:text-[#8E8E93] tabular-nums">
                {item.sublabel}
              </div>
            )}
          </div>
        );

        if (item.onClick) {
          return (
            <button
              key={idx}
              type="button"
              onClick={item.onClick}
              className="text-right hover:bg-black/[0.02] dark:hover:bg-white/[0.03] transition-colors duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-[#0071E3]"
            >
              {inner}
            </button>
          );
        }

        return <div key={idx}>{inner}</div>;
      })}
    </div>
  );
}

export function AppleSection({
  title,
  subtitle,
  action,
  children,
  noPadding = false,
  className = '',
}: {
  title: string;
  subtitle?: string;
  action?: React.ReactNode;
  children: React.ReactNode;
  noPadding?: boolean;
  className?: string;
}) {
  return (
    <section
      className={`bg-white dark:bg-[#1C1C1E] rounded-2xl border border-black/[0.06] dark:border-white/[0.08] overflow-hidden ${className}`}
    >
      <div className="px-5 py-4 flex items-center justify-between gap-4 border-b border-black/[0.05] dark:border-white/[0.07]">
        <div className="min-w-0">
          <h2 className="text-[15px] font-semibold text-[#1D1D1F] dark:text-[#F5F5F7] truncate">
            {title}
          </h2>
          {subtitle && (
            <p className="text-xs text-[#6E6E73] dark:text-[#98989D] mt-0.5 truncate">
              {subtitle}
            </p>
          )}
        </div>
        {action && <div className="shrink-0">{action}</div>}
      </div>
      <div className={noPadding ? '' : 'p-5'}>{children}</div>
    </section>
  );
}

export function SegmentedControl<T extends string>({
  options,
  value,
  onChange,
  ariaLabel,
}: {
  options: { value: T; label: string; count?: number }[];
  value: T;
  onChange: (value: T) => void;
  ariaLabel: string;
}) {
  return (
    <div
      role="tablist"
      aria-label={ariaLabel}
      className="inline-flex items-center p-1 rounded-xl bg-black/[0.05] dark:bg-white/[0.08] gap-0.5 overflow-x-auto max-w-full"
    >
      {options.map((opt) => {
        const active = opt.value === value;
        return (
          <button
            key={opt.value}
            type="button"
            role="tab"
            aria-selected={active}
            onClick={() => onChange(opt.value)}
            className={`px-3 py-1.5 rounded-[9px] text-xs font-medium transition-all duration-150 whitespace-nowrap shrink-0 flex items-center gap-1.5 ${
              active
                ? 'bg-white dark:bg-[#2C2C2E] text-[#1D1D1F] dark:text-[#F5F5F7] shadow-[0_1px_2px_rgba(0,0,0,0.08)]'
                : 'text-[#6E6E73] dark:text-[#98989D] hover:text-[#1D1D1F] dark:hover:text-[#F5F5F7]'
            }`}
          >
            <span>{opt.label}</span>
            {opt.count !== undefined && (
              <span className="font-mono-num text-[11px] opacity-70">{opt.count}</span>
            )}
          </button>
        );
      })}
    </div>
  );
}

export function StatusText({
  label,
  tone,
}: {
  label: string;
  tone: 'positive' | 'warning' | 'danger' | 'neutral' | 'accent';
}) {
  const colorMap = {
    positive: 'text-[#16A34A] dark:text-[#30D158]',
    warning: 'text-[#B45309] dark:text-[#FF9F0A]',
    danger: 'text-[#DC2626] dark:text-[#FF453A]',
    accent: 'text-[#0071E3] dark:text-[#0A84FF]',
    neutral: 'text-[#6E6E73] dark:text-[#98989D]',
  };

  return (
    <span className={`inline-flex items-center gap-1.5 text-xs font-medium whitespace-nowrap ${colorMap[tone]}`}>
      <span>{label}</span>
    </span>
  );
}

export function SearchField({
  value,
  onChange,
  placeholder,
}: {
  value: string;
  onChange: (v: string) => void;
  placeholder: string;
}) {
  return (
    <div className="relative flex-1 min-w-[200px] max-w-sm">
      <Search
        className="w-4 h-4 text-[#86868B] absolute right-3 top-1/2 -translate-y-1/2 pointer-events-none"
        aria-hidden="true"
      />
      <input
        type="search"
        value={value}
        onChange={(e) => onChange(e.target.value)}
        placeholder={placeholder}
        aria-label={placeholder}
        className="w-full h-9 pr-9 pl-3 rounded-xl bg-black/[0.04] dark:bg-white/[0.07] border border-transparent focus:border-[#0071E3] focus:bg-white dark:focus:bg-[#2C2C2E] text-sm text-[#1D1D1F] dark:text-[#F5F5F7] placeholder:text-[#86868B] outline-none transition-colors duration-150"
      />
    </div>
  );
}

export function EmptyState({
  title,
  description,
  actionLabel,
  onAction,
}: {
  title: string;
  description: string;
  actionLabel?: string;
  onAction?: () => void;
}) {
  return (
    <div className="py-12 px-6 text-center">
      <p className="text-sm font-semibold text-[#1D1D1F] dark:text-[#F5F5F7]">{title}</p>
      <p className="mt-1 text-xs text-[#6E6E73] dark:text-[#98989D] max-w-md mx-auto">
        {description}
      </p>
      {actionLabel && onAction && (
        <button
          type="button"
          onClick={onAction}
          className="mt-4 px-4 py-2 rounded-xl bg-[#0071E3] hover:bg-[#0077ED] text-white text-xs font-medium transition-colors"
        >
          {actionLabel}
        </button>
      )}
    </div>
  );
}

export function PrimaryButton({
  children,
  onClick,
  icon,
  type = 'button',
  disabled = false,
}: {
  children: React.ReactNode;
  onClick?: () => void;
  icon?: React.ReactNode;
  type?: 'button' | 'submit';
  disabled?: boolean;
}) {
  return (
    <button
      type={type}
      disabled={disabled}
      onClick={onClick}
      className="inline-flex items-center justify-center gap-1.5 h-9 px-4 rounded-xl bg-[#0071E3] hover:bg-[#0077ED] active:scale-[0.99] disabled:opacity-50 text-white text-xs sm:text-[13px] font-medium transition-all duration-150 whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0071E3] focus-visible:ring-offset-2 dark:focus-visible:ring-offset-black"
    >
      {icon}
      <span>{children}</span>
    </button>
  );
}

export function SecondaryButton({
  children,
  onClick,
  icon,
  type = 'button',
}: {
  children: React.ReactNode;
  onClick?: () => void;
  icon?: React.ReactNode;
  type?: 'button' | 'submit';
}) {
  return (
    <button
      type={type}
      onClick={onClick}
      className="inline-flex items-center justify-center gap-1.5 h-9 px-3.5 rounded-xl bg-black/[0.05] hover:bg-black/[0.08] dark:bg-white/[0.08] dark:hover:bg-white/[0.12] active:scale-[0.99] text-[#1D1D1F] dark:text-[#F5F5F7] text-xs sm:text-[13px] font-medium transition-all duration-150 whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0071E3]"
    >
      {icon}
      <span>{children}</span>
    </button>
  );
}
