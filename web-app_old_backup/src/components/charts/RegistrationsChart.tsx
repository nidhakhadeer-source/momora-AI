import { useState } from 'react'
import { EmptyState } from '@/components/ui/Feedback'
import { BarChart3 } from 'lucide-react'
import { cn } from '@/utils'

export interface RegistrationsChartProps {
  months: string[]
  values: number[]
  className?: string
}

/**
 * Responsive SVG bar & trend chart for real monthly patient registration counts.
 * Renders an empty state if the backend returns no registration buckets.
 */
export function RegistrationsChart({ months, values, className }: RegistrationsChartProps) {
  const [hoveredIndex, setHoveredIndex] = useState<number | null>(null)

  const count = Math.min(months.length, values.length)
  if (count === 0) {
    return (
      <EmptyState
        icon={<BarChart3 className="h-5 w-5" />}
        title="No registration history yet"
        description="Monthly registration trends will appear once patient accounts are recorded."
      />
    )
  }

  const normalizedMonths = months.slice(0, count)
  const normalizedValues = values.slice(0, count).map((v) => (Number.isFinite(v) ? Math.max(0, v) : 0))
  const maxVal = Math.max(...normalizedValues, 1)
  const totalRegistrations = normalizedValues.reduce((sum, v) => sum + v, 0)

  const svgWidth = 520
  const svgHeight = 210
  const padLeft = 34
  const padRight = 18
  const padTop = 26
  const padBottom = 34
  const chartWidth = svgWidth - padLeft - padRight
  const chartHeight = svgHeight - padTop - padBottom

  const stepWidth = chartWidth / count
  const barWidth = Math.min(48, Math.max(24, stepWidth * 0.48))
  const gridTicks = [0, 0.5, 1]

  const points = normalizedValues.map((val, idx) => {
    const cx = padLeft + stepWidth * idx + stepWidth / 2
    const barH = maxVal > 0 ? (val / maxVal) * chartHeight : 0
    const y = padTop + chartHeight - barH
    return {
      month: normalizedMonths[idx] ?? `M${idx + 1}`,
      value: val,
      cx,
      x: cx - barWidth / 2,
      y,
      barH,
    }
  })

  const polylinePoints = points.map((p) => `${p.cx},${p.y}`).join(' ')

  return (
    <div className={cn('space-y-3', className)}>
      <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-momora-muted dark:text-[#b4a7be]">
        <span>
          Total across last {count} {count === 1 ? 'month' : 'months'}:{' '}
          <strong className="font-semibold text-momora-purple-text dark:text-[#ede7ef]">
            {totalRegistrations}
          </strong>
        </span>
        {hoveredIndex !== null && points[hoveredIndex] ? (
          <span className="rounded-full bg-momora-lavender-bg px-2.5 py-0.5 font-semibold text-momora-purple-dark dark:bg-[#31233e] dark:text-[#e0c3ea]">
            {points[hoveredIndex].month}: {points[hoveredIndex].value}{' '}
            {points[hoveredIndex].value === 1 ? 'patient' : 'patients'}
          </span>
        ) : (
          <span>Hover a bar to inspect monthly volume</span>
        )}
      </div>

      <div className="w-full overflow-x-auto">
        <svg
          viewBox={`0 0 ${svgWidth} ${svgHeight}`}
          className="h-52 w-full min-w-[320px] select-none"
          role="img"
          aria-label="Patient registrations over recent months"
        >
          <defs>
            <linearGradient id="momoraBarGradient" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#6e4f76" />
              <stop offset="100%" stopColor="#a06884" stopOpacity="0.88" />
            </linearGradient>
          </defs>

          {gridTicks.map((ratio) => {
            const y = padTop + chartHeight - ratio * chartHeight
            const tickValue = Math.round(ratio * maxVal)
            return (
              <g key={ratio}>
                <line
                  x1={padLeft}
                  y1={y}
                  x2={svgWidth - padRight}
                  y2={y}
                  className="stroke-[#ede6f2] dark:stroke-[#2f2738]"
                  strokeDasharray={ratio === 0 ? undefined : '4 4'}
                  strokeWidth={1}
                />
                <text
                  x={padLeft - 8}
                  y={y + 4}
                  textAnchor="end"
                  className="fill-[#7c7484] text-[10px] font-medium dark:fill-[#9c8ea7]"
                >
                  {tickValue}
                </text>
              </g>
            )
          })}

          {points.length > 1 && (
            <polyline
              fill="none"
              points={polylinePoints}
              stroke="#c04b76"
              strokeWidth={2}
              strokeLinecap="round"
              strokeLinejoin="round"
              strokeOpacity={0.7}
            />
          )}

          {points.map((point, idx) => {
            const isHovered = hoveredIndex === idx
            return (
              <g
                key={point.month}
                className="cursor-pointer"
                onMouseEnter={() => setHoveredIndex(idx)}
                onMouseLeave={() => setHoveredIndex(null)}
              >
                <rect
                  x={point.x - 8}
                  y={padTop}
                  width={barWidth + 16}
                  height={chartHeight}
                  fill="transparent"
                />
                <rect
                  x={point.x}
                  y={point.value === 0 ? padTop + chartHeight - 3 : point.y}
                  width={barWidth}
                  height={point.value === 0 ? 3 : Math.max(4, point.barH)}
                  rx={8}
                  fill={point.value === 0 ? '#dcd2e4' : 'url(#momoraBarGradient)'}
                  className={cn(
                    'transition-all duration-200',
                    isHovered ? 'opacity-100' : 'opacity-90',
                  )}
                />
                <circle
                  cx={point.cx}
                  cy={point.y}
                  r={isHovered ? 5 : 3.5}
                  fill="#c04b76"
                  stroke="#ffffff"
                  strokeWidth={1.5}
                />
                <text
                  x={point.cx}
                  y={Math.max(14, point.y - 9)}
                  textAnchor="middle"
                  className="fill-[#36263d] text-[11px] font-bold dark:fill-[#ede7ef]"
                >
                  {point.value}
                </text>
                <text
                  x={point.cx}
                  y={svgHeight - 10}
                  textAnchor="middle"
                  className="fill-[#6e4f76] text-[11px] font-semibold dark:fill-[#d4b3dc]"
                >
                  {point.month}
                </text>
              </g>
            )
          })}
        </svg>
      </div>
    </div>
  )
}
