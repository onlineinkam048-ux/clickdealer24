import React, { useId, useMemo, useState } from 'react';
import { ArrowUpRight, Calendar } from 'lucide-react';
import { Conversion, TrackingClick } from '../types';

interface PerformanceTrendChartProps {
  clicks: TrackingClick[];
  conversions: Conversion[];
  onDetailedAnalytics: () => void;
}

interface TrendDayPoint {
  label: string;
  dayIndex: number;
  dateStr: string;
  clicks: number;
  conversions: number;
  revenue: number;
  x: number;
  y: number;
}

export const PerformanceTrendChart: React.FC<PerformanceTrendChartProps> = ({
  clicks,
  conversions,
  onDetailedAnalytics,
}) => {
  const rawId = useId();
  const safeId = rawId.replace(/[^a-zA-Z0-9_-]/g, '');
  const areaGradId = `chartAreaGradient_${safeId}`;
  const lineGradId = `chartLineGradient_${safeId}`;
  const glowFilterId = `lineGlow_${safeId}`;

  const [activeMetric, setActiveMetric] = useState<'clicks' | 'conversions' | 'revenue'>('clicks');
  const [hoveredPoint, setHoveredPoint] = useState<TrendDayPoint | null>(null);

  const trendData = useMemo(() => {
    const labels = [
      '6 Days Ago',
      '5 Days',
      '4 Days',
      '3 Days',
      '2 Days',
      'Today (Dhaka)',
    ];

    const today = new Date();

    return labels.map((label, idx) => {
      const d = new Date(today);
      d.setDate(d.getDate() - (5 - idx));
      const dateStr = d.toISOString().split('T')[0];

      const dayClicks = clicks.filter((c) => c.timestamp && c.timestamp.startsWith(dateStr)).length;
      const dayConversions = conversions.filter(
        (c) => c.timestamp && c.timestamp.startsWith(dateStr) && c.status === 'approved'
      );
      const dayRevenue = Number(dayConversions.reduce((sum, c) => sum + c.payout, 0).toFixed(2));

      return {
        label,
        dayIndex: idx,
        dateStr,
        clicks: dayClicks,
        conversions: dayConversions.length,
        revenue: dayRevenue,
        x: 0,
        y: 0,
      };
    });
  }, [clicks, conversions]);

  const svgWidth = 1000;
  const svgHeight = 220;
  const paddingX = 40;
  const paddingTop = 25;
  const paddingBottom = 40;
  const innerWidth = svgWidth - paddingX * 2;
  const innerHeight = svgHeight - paddingTop - paddingBottom;

  const pointsWithCoords: TrendDayPoint[] = useMemo(() => {
    const values = trendData.map((d) => {
      if (activeMetric === 'revenue') return d.revenue;
      if (activeMetric === 'conversions') return d.conversions;
      return d.clicks;
    });

    const rawMax = Math.max(...values, 0);
    if (rawMax === 0) {
      return trendData.map((pt, idx) => ({
        ...pt,
        x: paddingX + (idx / (trendData.length - 1)) * innerWidth,
        y: paddingTop + innerHeight,
      }));
    }

    const minVal = 0;
    const maxVal = rawMax * 1.15;
    const range = maxVal - minVal || 1;

    return trendData.map((pt, idx) => {
      const val = values[idx];
      const x = paddingX + (idx / (trendData.length - 1)) * innerWidth;
      const normalized = (val - minVal) / range;
      const y = paddingTop + innerHeight - normalized * innerHeight;
      return { ...pt, x, y };
    });
  }, [trendData, activeMetric, innerWidth, innerHeight]);

  const { strokePath, areaPath } = useMemo(() => {
    if (pointsWithCoords.length === 0) return { strokePath: '', areaPath: '' };

    let sPath = `M ${pointsWithCoords[0].x} ${pointsWithCoords[0].y}`;

    for (let i = 0; i < pointsWithCoords.length - 1; i++) {
      const p0 = pointsWithCoords[i];
      const p1 = pointsWithCoords[i + 1];
      const cp1x = p0.x + (p1.x - p0.x) * 0.5;
      const cp1y = p0.y;
      const cp2x = p0.x + (p1.x - p0.x) * 0.5;
      const cp2y = p1.y;
      sPath += ` C ${cp1x} ${cp1y}, ${cp2x} ${cp2y}, ${p1.x} ${p1.y}`;
    }

    const firstPt = pointsWithCoords[0];
    const lastPt = pointsWithCoords[pointsWithCoords.length - 1];
    const baseY = svgHeight - paddingBottom + 10;
    const aPath = `${sPath} L ${lastPt.x} ${baseY} L ${firstPt.x} ${baseY} Z`;

    return { strokePath: sPath, areaPath: aPath };
  }, [pointsWithCoords, svgHeight, paddingBottom]);

  return (
    <div className="relative overflow-hidden bg-slate-900/95 border border-slate-800 rounded-2xl p-5 shadow-2xl transition-all">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between pb-3.5 border-b border-slate-800/80 gap-3">
        <div>
          <div className="flex items-center space-x-2">
            <h3 className="text-sm font-black text-white tracking-wider uppercase">
              PERFORMANCE TREND (LAST 7 DAYS)
            </h3>
            <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-indigo-500/20 text-indigo-300 border border-indigo-500/30">
              LIVE
            </span>
          </div>
          <p className="text-xs text-slate-400 mt-0.5 tracking-wide">
            Clicks, Conversions &amp; Earnings Progression
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          {/* Metric Selector Pills */}
          <div className="flex items-center space-x-1 bg-slate-800/80 p-1 rounded-xl border border-slate-700/60 text-xs">
            <button
              type="button"
              onClick={() => setActiveMetric('clicks')}
              className={`px-2.5 py-1 rounded-lg text-xs font-semibold transition-all ${
                activeMetric === 'clicks'
                  ? 'bg-indigo-600 text-white shadow'
                  : 'text-slate-400 hover:text-slate-200'
              }`}
            >
              Clicks
            </button>
            <button
              type="button"
              onClick={() => setActiveMetric('conversions')}
              className={`px-2.5 py-1 rounded-lg text-xs font-semibold transition-all ${
                activeMetric === 'conversions'
                  ? 'bg-indigo-600 text-white shadow'
                  : 'text-slate-400 hover:text-slate-200'
              }`}
            >
              Conversions
            </button>
            <button
              type="button"
              onClick={() => setActiveMetric('revenue')}
              className={`px-2.5 py-1 rounded-lg text-xs font-semibold transition-all ${
                activeMetric === 'revenue'
                  ? 'bg-indigo-600 text-white shadow'
                  : 'text-slate-400 hover:text-slate-200'
              }`}
            >
              Earning ($)
            </button>
          </div>

          <button
            type="button"
            onClick={onDetailedAnalytics}
            className="text-xs font-bold text-indigo-400 hover:text-indigo-300 transition-colors flex items-center space-x-1 group"
          >
            <span>Detailed Analytics</span>
            <ArrowUpRight className="w-3.5 h-3.5 transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5" />
          </button>
        </div>
      </div>

      {/* Chart Viewport */}
      <div className="relative mt-4 w-full select-none">
        <svg
          viewBox={`0 0 ${svgWidth} ${svgHeight}`}
          className="w-full h-44 sm:h-56 md:h-64 overflow-visible"
          preserveAspectRatio="none"
        >
          <defs>
            <linearGradient id={areaGradId} x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#818cf8" stopOpacity="0.45" />
              <stop offset="40%" stopColor="#a855f7" stopOpacity="0.25" />
              <stop offset="85%" stopColor="#6366f1" stopOpacity="0.08" />
              <stop offset="100%" stopColor="#0b0f19" stopOpacity="0.0" />
            </linearGradient>

            <linearGradient id={lineGradId} x1="0" y1="0" x2="1" y2="0">
              <stop offset="0%" stopColor="#6366f1" />
              <stop offset="40%" stopColor="#818cf8" />
              <stop offset="80%" stopColor="#a855f7" />
              <stop offset="100%" stopColor="#c084fc" />
            </linearGradient>

            <filter id={glowFilterId} x="-20%" y="-20%" width="140%" height="140%">
              <feGaussianBlur stdDeviation="3" result="blur" />
              <feMerge>
                <feMergeNode in="blur" />
                <feMergeNode in="SourceGraphic" />
              </feMerge>
            </filter>
          </defs>

          {/* Horizontal Dashed Grid Lines */}
          <line x1="20" y1="40" x2="980" y2="40" stroke="#1e293b" strokeDasharray="4 4" strokeWidth="1" />
          <line x1="20" y1="90" x2="980" y2="90" stroke="#1e293b" strokeDasharray="4 4" strokeWidth="1" />
          <line x1="20" y1="140" x2="980" y2="140" stroke="#1e293b" strokeDasharray="4 4" strokeWidth="1" />
          <line x1="20" y1="185" x2="980" y2="185" stroke="#1e293b" strokeDasharray="4 4" strokeWidth="1" />

          {/* Area Under Curve */}
          {areaPath && (
            <path
              d={areaPath}
              fill={`url(#${areaGradId})`}
              className="transition-all duration-500 ease-out"
            />
          )}

          {/* Glowing Main Curve Line */}
          {strokePath && (
            <path
              d={strokePath}
              fill="none"
              stroke={`url(#${lineGradId})`}
              strokeWidth="3.5"
              strokeLinecap="round"
              strokeLinejoin="round"
              filter={`url(#${glowFilterId})`}
              className="transition-all duration-500 ease-out"
            />
          )}

          {/* Interactive Points on Curve */}
          {pointsWithCoords.map((pt) => {
            const isHovered = hoveredPoint?.label === pt.label;
            return (
              <g key={pt.label} className="cursor-pointer">
                {isHovered && (
                  <line
                    x1={pt.x}
                    y1={pt.y}
                    x2={pt.x}
                    y2={svgHeight - paddingBottom + 10}
                    stroke="#818cf8"
                    strokeDasharray="2 2"
                    strokeWidth="1.5"
                  />
                )}
                <circle
                  cx={pt.x}
                  cy={pt.y}
                  r={isHovered ? 8 : 4.5}
                  fill="#0b0f19"
                  stroke="#c084fc"
                  strokeWidth={isHovered ? 3 : 2}
                  className="transition-all duration-200"
                  onMouseEnter={() => setHoveredPoint(pt)}
                  onMouseLeave={() => setHoveredPoint(null)}
                />
                {isHovered && (
                  <circle cx={pt.x} cy={pt.y} r={3} fill="#ffffff" />
                )}
                <circle
                  cx={pt.x}
                  cy={pt.y}
                  r={24}
                  fill="transparent"
                  onMouseEnter={() => setHoveredPoint(pt)}
                  onMouseLeave={() => setHoveredPoint(null)}
                />
              </g>
            );
          })}
        </svg>

        {/* Floating Tooltip */}
        {hoveredPoint && (
          <div
            className="absolute z-30 pointer-events-none transform -translate-x-1/2 -translate-y-full bg-slate-950/95 border border-indigo-500/40 rounded-xl px-3 py-2 shadow-2xl backdrop-blur-md text-xs transition-all duration-150"
            style={{
              left: `${(hoveredPoint.x / svgWidth) * 100}%`,
              top: `${(hoveredPoint.y / svgHeight) * 100}%`,
              marginTop: '-12px',
            }}
          >
            <div className="flex items-center space-x-1.5 pb-1 border-b border-slate-800 text-[10px] font-mono text-indigo-300">
              <Calendar className="w-3 h-3 text-indigo-400" />
              <span>{hoveredPoint.label}</span>
              <span>•</span>
              <span>{hoveredPoint.dateStr}</span>
            </div>
            <div className="mt-1.5 space-y-0.5 font-mono text-[11px]">
              <div className="flex justify-between space-x-4 text-indigo-300 font-bold">
                <span>Clicks:</span>
                <span>{hoveredPoint.clicks}</span>
              </div>
              <div className="flex justify-between space-x-4 text-slate-300">
                <span>Conversions:</span>
                <span>{hoveredPoint.conversions}</span>
              </div>
              <div className="flex justify-between space-x-4 text-emerald-400 font-bold">
                <span>Earning ($):</span>
                <span>${hoveredPoint.revenue.toFixed(2)} USD</span>
              </div>
            </div>
          </div>
        )}

        {/* X-Axis Labels Row */}
        <div className="flex items-center justify-between pt-1 px-1 text-[11px] font-mono text-slate-400 tracking-wider">
          {pointsWithCoords.map((pt, i) => (
            <button
              type="button"
              key={pt.label}
              onClick={() => setHoveredPoint(pt)}
              className={`transition-colors text-center ${
                hoveredPoint?.label === pt.label
                  ? 'text-indigo-300 font-bold'
                  : i === pointsWithCoords.length - 1
                  ? 'text-indigo-400 font-semibold'
                  : 'text-slate-400 hover:text-slate-200'
              }`}
            >
              {pt.label}
            </button>
          ))}
        </div>
      </div>
    </div>
  );
};
