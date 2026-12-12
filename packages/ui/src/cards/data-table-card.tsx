import type { ReactNode } from 'react';
import { cn } from '../cn';
import { Card, CardHeader } from '../components/card';
import { Skeleton } from '../components/skeleton';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '../components/table';
import { useMediaQuery } from '../useMediaQuery';
import { CardContent, type CardState } from './state';

export interface DataColumn<Row> {
  key: string;
  header: ReactNode;
  cell: (row: Row) => ReactNode;
  align?: 'right';
  className?: string;
  /** Place in the phone card: heading, top right corner, or not shown. Otherwise "label: value". */
  mobile?: 'title' | 'aside' | 'hidden';
}

export type DataTableCardProps<Row> = TableCard<Row> &
  (
    | {
        onRowClick: (row: Row) => void;
        /** Accessible name of the row's button. */ rowLabel: (row: Row) => string;
      }
    | { onRowClick?: undefined; rowLabel?: undefined }
  );

interface TableCard<Row> extends CardState {
  title: string;
  subtitle?: string;
  actions?: ReactNode;
  columns: DataColumn<Row>[];
  rows: Row[];
  rowKey: (row: Row) => string | number;
  /** Search and filters, below the title. */
  toolbar?: ReactNode;
  /** In place of the rows when they could not be loaded; the toolbar stays, so a filter can be changed. */
  error?: ReactNode;
  /** Pagination or "load more". */
  footer?: ReactNode;
  className?: string;
}

/** A table from 1024px up, a list on phones and upright tablets. */
export function DataTableCard<Row>({
  title,
  subtitle,
  actions,
  columns,
  rows,
  rowKey,
  onRowClick,
  rowLabel,
  toolbar,
  error,
  footer,
  className,
  ...state
}: DataTableCardProps<Row>) {
  const wide = useMediaQuery('(min-width: 64rem)');
  const open = (row: Row) =>
    onRowClick ? (
      <button
        type="button"
        aria-label={rowLabel(row)}
        onClick={() => onRowClick(row)}
        className="absolute inset-0 cursor-pointer focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none focus-visible:ring-inset"
      />
    ) : null;
  return (
    <Card className={cn('overflow-hidden p-0 md:p-0', className)}>
      <CardHeader
        title={title}
        subtitle={subtitle}
        actions={actions}
        className="mb-0 px-5 pt-5 pb-4 md:px-6 md:pt-6"
      />
      {toolbar ? <div className="px-5 pb-4 md:px-6">{toolbar}</div> : null}
      <div className="flex flex-1 flex-col border-t border-border">
        {error ?? (
          <CardContent
            state={state}
            isEmpty={rows.length === 0}
            skeleton={[0, 1, 2, 3, 4].map((i) => (
              <div
                key={i}
                className="flex items-center gap-4 border-b border-border px-5 py-4 last:border-0 md:px-6"
              >
                <Skeleton className="size-9 rounded-pill" />
                <Skeleton className="h-4 flex-1" />
                <Skeleton className="h-4 w-20" />
                <Skeleton className="h-6 w-20 rounded-pill" />
              </div>
            ))}
          >
            {wide ? (
              <Table aria-label={title}>
                <TableHeader>
                  <TableRow>
                    {columns.map((c) => (
                      <TableHead key={c.key} className={cn(c.align === 'right' && 'text-right', c.className)}>
                        {c.header}
                      </TableHead>
                    ))}
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {rows.map((row) => (
                    <TableRow key={rowKey(row)} className="relative">
                      {columns.map((c, i) => (
                        <TableCell
                          key={c.key}
                          className={cn(c.align === 'right' && 'text-right', c.className)}
                        >
                          {c.cell(row)}
                          {i === 0 ? open(row) : null}
                        </TableCell>
                      ))}
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            ) : (
              <ul aria-label={title} className="divide-y divide-border">
                {rows.map((row) => (
                  <li key={rowKey(row)} className="relative px-5 py-4 md:px-6">
                    <div className="flex items-start justify-between gap-3">
                      <div className="min-w-0 flex-1">
                        {columns
                          .filter((c) => c.mobile === 'title')
                          .map((c) => (
                            <div key={c.key}>{c.cell(row)}</div>
                          ))}
                      </div>
                      {columns
                        .filter((c) => c.mobile === 'aside')
                        .map((c) => (
                          <div key={c.key}>{c.cell(row)}</div>
                        ))}
                    </div>
                    <dl className="mt-3 grid grid-cols-2 gap-x-4 gap-y-2 text-sm sm:grid-cols-4">
                      {columns
                        .filter((c) => !c.mobile)
                        .map((c) => (
                          <div key={c.key} className="min-w-0">
                            <dt className="text-xs text-muted-foreground">{c.header}</dt>
                            <dd className="break-words">{c.cell(row)}</dd>
                          </div>
                        ))}
                    </dl>
                    {open(row)}
                  </li>
                ))}
              </ul>
            )}
          </CardContent>
        )}
      </div>
      {footer ? <div className="border-t border-border px-5 py-3 md:px-6">{footer}</div> : null}
    </Card>
  );
}
