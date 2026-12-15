import type { ReactNode } from 'react'
import { cn } from '@/utils'

export interface TableColumn<T> {
  key: string
  header: string
  align?: 'left' | 'center' | 'right'
  className?: string
  render: (row: T) => ReactNode
}

export interface DataTableProps<T> {
  columns: TableColumn<T>[]
  data: T[]
  getRowKey: (row: T) => string | number
  onRowClick?: (row: T) => void
  isLoading?: boolean
  loadingRows?: number
  emptyState?: ReactNode
  className?: string
}

export function DataTable<T>({
  columns,
  data,
  getRowKey,
  onRowClick,
  isLoading = false,
  loadingRows = 5,
  emptyState,
  className,
}: DataTableProps<T>) {
  if (!isLoading && data.length === 0 && emptyState) {
    return <>{emptyState}</>
  }

  return (
    <div
      className={cn(
        'overflow-hidden rounded-2xl border border-momora-border-subtle bg-white shadow-[0_1px_2px_rgba(45,35,53,0.04)] dark:border-[#2e2536] dark:bg-[#1f1a24]',
        className,
      )}
    >
      <div className="overflow-x-auto">
        <table className="w-full min-w-[520px] border-collapse text-left">
          <thead>
            <tr className="border-b border-momora-border-subtle bg-momora-surface-subtle/80 dark:border-[#2e2536] dark:bg-[#28212f]/80">
              {columns.map((col) => (
                <th
                  key={col.key}
                  className={cn(
                    'px-4 py-3 text-[11px] font-bold uppercase tracking-wider text-momora-muted sm:px-5 sm:py-3.5 dark:text-[#b5acb9]',
                    col.align === 'right' && 'text-right',
                    col.align === 'center' && 'text-center',
                    col.className,
                  )}
                >
                  {col.header}
                </th>
              ))}
            </tr>
          </thead>
          <tbody className="divide-y divide-momora-border-subtle dark:divide-[#2e2536]">
            {isLoading
              ? Array.from({ length: loadingRows }).map((_, idx) => (
                  <tr key={`skeleton-${idx}`}>
                    {columns.map((col) => (
                      <td key={col.key} className="px-5 py-4">
                        <div className="h-4 w-3/4 animate-pulse rounded-md bg-momora-surface-subtle dark:bg-[#2e2536]" />
                      </td>
                    ))}
                  </tr>
                ))
              : data.map((row) => (
                  <tr
                    key={getRowKey(row)}
                    onClick={onRowClick ? () => onRowClick(row) : undefined}
                    className={cn(
                      'transition-colors duration-150',
                      onRowClick
                        ? 'cursor-pointer hover:bg-momora-surface-subtle/70 dark:hover:bg-[#28212f]/70'
                        : 'hover:bg-momora-surface-subtle/40 dark:hover:bg-[#28212f]/40',
                    )}
                  >
                    {columns.map((col) => (
                      <td
                        key={col.key}
                        className={cn(
                          'px-4 py-3 text-sm text-momora-purple-text sm:px-5 sm:py-3.5 dark:text-[#ede7ef]',
                          col.align === 'right' && 'text-right',
                          col.align === 'center' && 'text-center',
                          col.className,
                        )}
                      >
                        {col.render(row)}
                      </td>
                    ))}
                  </tr>
                ))}
          </tbody>
        </table>
      </div>
    </div>
  )
}
