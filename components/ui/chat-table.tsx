"use client"

import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table"

interface TableData {
  title: string
  headers: string[]
  rows: (string | number)[][]
}

interface ChatTableProps {
  table: TableData
}

export function ChatTable({ table }: ChatTableProps) {
  return (
    <div className="my-4 rounded-lg border border-green-200 dark:border-green-800 overflow-hidden">
      <div className="bg-green-50 dark:bg-green-900/20 px-4 py-2 border-b border-green-200 dark:border-green-800">
        <h3 className="font-semibold text-sm text-green-800 dark:text-green-200">{table.title}</h3>
      </div>
      <div className="overflow-x-auto">
        <Table>
          <TableHeader className="bg-green-50 dark:bg-green-900/20">
            <TableRow className="border-green-200 dark:border-green-800">
              {table.headers.map((header, index) => (
                <TableHead
                  key={index}
                  className="font-semibold text-green-800 dark:text-green-200 border-r border-green-200 dark:border-green-800 last:border-r-0 px-3 py-2 text-xs"
                >
                  {header}
                </TableHead>
              ))}
            </TableRow>
          </TableHeader>
          <TableBody>
            {table.rows.map((row, rowIndex) => (
              <TableRow
                key={rowIndex}
                className="border-green-100 dark:border-green-900/50 hover:bg-green-50/50 dark:hover:bg-green-900/10"
              >
                {row.map((cell, cellIndex) => (
                  <TableCell
                    key={cellIndex}
                    className="border-r border-green-100 dark:border-green-900/50 last:border-r-0 px-3 py-2 text-xs"
                  >
                    {typeof cell === "number" && cell.toString().includes("₹") ? (
                      <span className="font-medium text-green-600 dark:text-green-400">{cell}</span>
                    ) : (
                      cell
                    )}
                  </TableCell>
                ))}
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </div>
      {table.rows.length > 0 && (
        <div className="bg-green-50 dark:bg-green-900/20 px-4 py-2 border-t border-green-200 dark:border-green-800">
          <p className="text-xs text-green-800 dark:text-green-200">
            Showing {table.rows.length} {table.rows.length === 1 ? "entry" : "entries"}
          </p>
        </div>
      )}
    </div>
  )
}
