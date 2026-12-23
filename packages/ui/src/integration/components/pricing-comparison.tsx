import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@packages/ui/components/table"
import { cn } from "@packages/ui/lib/utils"
import type { ReactNode } from "react"

export function PricingComparison({
  columns,
  rows,
  label,
}: {
  readonly label: ReactNode
  readonly columns: readonly {
    readonly id: string
    readonly heading: ReactNode
    readonly highlighted?: boolean
  }[]
  readonly rows: readonly {
    readonly id: string
    readonly label: ReactNode
    readonly values: Readonly<Record<string, ReactNode>>
  }[]
}) {
  return (
    <Table className="min-w-[28rem] border-separate border-spacing-0">
      <TableHeader>
        <TableRow className="border-y-0 *:border-border hover:bg-transparent [&>:not(:last-child)]:border-e">
          <TableHead className="sticky left-0 z-10 min-w-44 border-b bg-background">
            {label}
          </TableHead>
          {columns.map((column) => (
            <TableHead
              key={column.id}
              className={cn(
                "min-w-28 border-b px-2 py-4 text-center font-semibold text-foreground",
                column.highlighted && "bg-muted/25"
              )}
            >
              {column.heading}
            </TableHead>
          ))}
        </TableRow>
      </TableHeader>
      <TableBody>
        {rows.map((row) => (
          <TableRow
            key={row.id}
            className="*:border-border [&>:not(:last-child)]:border-e"
          >
            <TableCell className="sticky left-0 bg-background py-3.5">
              {row.label}
            </TableCell>
            {columns.map((column) => (
              <TableCell
                key={column.id}
                className={cn(
                  "py-3.5 text-center",
                  column.highlighted && "bg-muted/15"
                )}
              >
                {row.values[column.id]}
              </TableCell>
            ))}
          </TableRow>
        ))}
      </TableBody>
    </Table>
  )
}
