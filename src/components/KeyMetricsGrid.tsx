import React from 'react';
import {
  MousePointer,
  Users,
  CheckSquare,
  TrendingUp,
  DollarSign,
  Activity,
  ArrowUpRight,
} from 'lucide-react';

export interface KeyMetricsGridProps {
  totalClicks: number;
  uniqueClicks: number;
  conversions: number;
  conversionRate: string | number;
  approvedPayout: number;
  title?: string;
  subtitle?: string;
}

export const KeyMetricsGrid: React.FC<KeyMetricsGridProps> = ({
  totalClicks,
  uniqueClicks,
  conversions,
  conversionRate,
  approvedPayout,
  title = 'Core Performance Overview',
  subtitle = 'Live tracking metrics synced across Asia/Dhaka & Global nodes',
}) => {
  const formattedCR =
    typeof conversionRate === 'number'
      ? conversionRate.toFixed(2)
      : conversionRate;

  const metrics = [
    {
      id: 'total_clicks',
      label: 'Total Clicks',
      value: totalClicks.toLocaleString(),
      subtext: 'All tracked ad hits',
      icon: <MousePointer className="w-4 h-4 text-indigo-400" />,
      colorClass: 'text-indigo-300',
      borderHover: 'hover:border-indigo-500/50',
      badgeBg: 'bg-indigo-500/10 text-indigo-400 border-indigo-500/20',
    },
    {
      id: 'unique_clicks',
      label: 'Unique Clicks',
      value: uniqueClicks.toLocaleString(),
      subtext: 'Unique IP visitors',
      icon: <Users className="w-4 h-4 text-purple-400" />,
      colorClass: 'text-purple-300',
      borderHover: 'hover:border-purple-500/50',
      badgeBg: 'bg-purple-500/10 text-purple-400 border-purple-500/20',
    },
    {
      id: 'conversions',
      label: 'Conversions',
      value: conversions.toLocaleString(),
      subtext: 'Registered leads',
      icon: <Activity className="w-4 h-4 text-cyan-400" />,
      colorClass: 'text-cyan-300',
      borderHover: 'hover:border-cyan-500/50',
      badgeBg: 'bg-cyan-500/10 text-cyan-400 border-cyan-500/20',
    },
    {
      id: 'conversion_rate',
      label: 'Conversion Rate',
      value: `${formattedCR}%`,
      subtext: 'CR efficiency',
      icon: <TrendingUp className="w-4 h-4 text-rose-400" />,
      colorClass: 'text-rose-300',
      borderHover: 'hover:border-rose-500/50',
      badgeBg: 'bg-rose-500/10 text-rose-400 border-rose-500/20',
    },
    {
      id: 'approved_payout',
      label: 'Approved Payout',
      value: `$${approvedPayout.toLocaleString('en-US', {
        minimumFractionDigits: 2,
        maximumFractionDigits: 2,
      })}`,
      subtext: 'Verified net earnings',
      icon: <DollarSign className="w-4 h-4 text-emerald-400" />,
      colorClass: 'text-emerald-300',
      borderHover: 'hover:border-emerald-500/50',
      badgeBg: 'bg-emerald-500/10 text-emerald-400 border-emerald-500/20',
    },
  ];

  return (
    <div className="space-y-2.5">
      {title && (
        <div className="flex items-center justify-between px-0.5">
          <div>
            <h4 className="text-xs font-bold text-white uppercase tracking-wider">
              {title}
            </h4>
            {subtitle && (
              <p className="text-[11px] text-slate-400">{subtitle}</p>
            )}
          </div>
          <span className="text-[10px] font-mono px-2 py-0.5 rounded-full bg-slate-800 text-slate-400 border border-slate-700">
            Realtime
          </span>
        </div>
      )}

      {/* 5-Card Responsive Grid */}
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-2.5 sm:gap-3.5">
        {metrics.map((m, idx) => (
          <div
            key={m.id}
            className={`bg-slate-900/90 border border-slate-800 rounded-2xl p-3 sm:p-4 shadow-lg transition-all duration-200 ${m.borderHover} flex flex-col justify-between min-w-0 ${
              idx === metrics.length - 1 ? 'col-span-2 sm:col-span-1' : ''
            }`}
          >
            <div className="flex items-center justify-between gap-1.5 text-slate-400 text-xs">
              <span className="font-semibold text-slate-300 text-[10px] sm:text-[11px] uppercase tracking-wide truncate">
                {m.label}
              </span>
              <div className="p-1.5 rounded-lg bg-slate-800/80 border border-slate-700/60 shrink-0">
                {m.icon}
              </div>
            </div>

            <div className="mt-2.5 sm:mt-3 min-w-0">
              <span
                className={`text-lg sm:text-2xl font-black tracking-tight font-mono break-words ${m.colorClass}`}
              >
                {m.value}
              </span>
              <p className="text-[10px] text-slate-400 mt-1 flex items-center truncate">
                <span className="w-1 h-1 rounded-full bg-slate-500 mr-1.5 shrink-0" />
                {m.subtext}
              </p>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
};
