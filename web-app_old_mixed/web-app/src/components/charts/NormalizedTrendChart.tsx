import { useState } from 'react'
import { EmptyState } from '@/components/ui/Feedback'
import { LineChart } from 'lucide-react'
import type { ChartPoint } from '@/types'
import { cn } from '@/utils'

export interface TrendSeries {
  id: string
  label: string
  color: string
  points: ChartPoint[]
}

export interface NormalizedTrendChartProps {
  xAxisLabels: string[]
  yAxisLabels: string[]
  series: TrendSeries[]
  className?: string
}

/**
 * Renders normalized [0..1] X and top-down [0..1] Y coordinate series returned by
 * blood_pressure.php and weight.php into a responsive interactive SVG trend chart.
 */
export function NormalizedTrendChart({
  xAxisLabels,
  yAxisLabels,
  series,
  className,
}: NormalizedTrendChartProps) {
  const [hoveredIdx, setHoveredIdx] = useState<number | null>(null)
  const primary = series[0]
  const hasPoints = series.some((s) => s.points.length > 0)

  if (!hasPoints || !primary) {
    return (
      <EmptyState
        icon={<LineChart className="h-5 w-5" />}
        title="No trend points yet"
        description="Log measurements to build your interactive clinical trend line."
      />
    )
  }

  const svgWidth = 560
  const svgHeight = 225
  const padLeft = 40
  const padRight = 24
  const padTop = 20
  const padBottom = 34
  const plotW = svgWidth - padLeft - padRight
  const plotH = svgHeight - padTop - padBottom

  const toCoords = (pt: ChartPoint) => ({
    x: padLeft + Math.min(1, Math.max(0, pt.first)) * plotW,
    y: padTop + Math.min(1, Math.max(0, pt.second)) * plotH,
  })

  const gridCount = Math.max(2, yAxisLabels.length)

  return (
    <div className={cn('space-y-3', className)}>
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex flex-wrap items-center gap-4 text-xs">
          {series.map((s) => (
            <span
              key={s.id}
              className="inline-flex items-center gap-1.5 font-semibold text-momora-purple-text dark:text-[#ede7ef]"
            >
              <span
                className="h-2.5 w-2.5 rounded-full"
                style={{ backgroundColor: s.color }}
              />
              {s.label}
            </span>
          ))}
        </div>

        {hoveredIdx !== null && xAxisLabels[hoveredIdx] ? (
          <span className="rounded-full bg-momora-lavender-bg px-2.5 py-0.5 text-xs font-semibold text-momora-purple-dark dark:bg-[#31233e] dark:text-[#e0c3ea]">
            Point: {xAxisLabels[hoveredIdx]}
          </span>
        ) : null}
      </div>

      <div className="w-full overflow-x-auto">
        <svg
          viewBox={`0 0 ${svgWidth} ${svgHeight}`}
          className="h-56 w-full min-w-[340px] select-none"
          role="img"
          aria-label="Normalized clinical measurement chart"
        >
          {Array.from({ length: gridCount }).map((_, idx) => {
            const ratio = gridCount > 1 ? idx / (gridCount - 1) : 0
            const y = padTop + ratio * plotH
            const label = yAxisLabels[idx] ?? ''
            return (
              <g key={`${idx}-${label}`}>
                <line
                  x1={padLeft}
                  y1={y}
                  x2={svgWidth - padRight}
                  y2={y}
                  className="stroke-[#ede6f2] dark:stroke-[#2f2738]"
                  strokeDasharray="4 4"
                  strokeWidth={1}
                />
                {label && (
                  <text
                    x={padLeft - 8}
                    y={y + 4}
                    textAnchor="end"
                    className="fill-[#7c7484] text-[10px] font-medium dark:fill-[#9c8ea7]"
                  >
                    {label}
                  </text>
                )}
              </g>
            )
          })}

          {series.map((s) => {
            const coords = s.points.map(toCoords)
            const poly = coords.map((c) => `${c.x},${c.y}`).join(' ')
            return (
              <g key={s.id}>
                {coords.length > 1 && (
                  <polyline
                    fill="none"
                    points={poly}
                    stroke={s.color}
                    strokeWidth={2.5}
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  />
                )}
                {coords.map((coord, idx) => {
                  const isHovered = hoveredIdx === idx
                  return (
                    <circle
                      key={`${s.id}-${idx}`}
                      cx={coord.x}
                      cy={coord.y}
                      r={isHovered ? 6 : 4}
                      fill={s.color}
                      stroke="#ffffff"
                      strokeWidth={1.75}
                      className="cursor-pointer transition-all duration-150"
                      onMouseEnter={() => setHoveredIdx(idx)}
                      onMouseLeave={() => setHoveredIdx(null)}
                    />
                  )
                })}
              </g>
            )
          })}

          {xAxisLabels.map((label, idx) => {
            const total = xAxisLabels.length
            const ratio = total > 1 ? idx / (total - 1) : 0.5
            const x = padLeft + ratio * plotW
            return (
              <text
                key={`${idx}-${label}`}
                x={x}
                y={svgHeight - 10}
                textAnchor="middle"
                className="fill-[#6e4f76] text-[10px] font-semibold dark:fill-[#d4b3dc]"
              >
                {label}
              </text>
            )
          })}
        </svg>
      </div>
    </div>
  )
}
