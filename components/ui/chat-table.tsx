interface TableData {
  title: string
  headers: string[]
  rows: string[][]
  summary?: string
}

interface ChatTableProps {
  table: TableData
}

export function ChatTable({ table }: ChatTableProps) {
  return (
    <div className="my-4 bg-gray-50 dark:bg-gray-900/50 rounded-lg p-4 border border-gray-200 dark:border-gray-700">
      {/* Title */}
      <h3 className="text-lg font-semibold mb-3 text-gray-900 dark:text-gray-100">{table.title}</h3>

      {/* Table Container with horizontal scroll */}
      <div className="overflow-x-auto mb-3">
        <table className="min-w-full border-collapse border border-gray-300 dark:border-gray-600 rounded-lg overflow-hidden">
          {/* Headers */}
          <thead className="bg-gray-100 dark:bg-gray-800">
            <tr>
              {table.headers.map((header, index) => (
                <th
                  key={index}
                  className="border border-gray-300 dark:border-gray-600 px-4 py-3 text-left text-sm font-semibold text-gray-900 dark:text-gray-100 whitespace-nowrap"
                >
                  {header}
                </th>
              ))}
            </tr>
          </thead>

          {/* Rows */}
          <tbody className="bg-white dark:bg-gray-900">
            {table.rows.map((row, rowIndex) => (
              <tr key={rowIndex} className="hover:bg-gray-50 dark:hover:bg-gray-800/50">
                {row.map((cell, cellIndex) => (
                  <td
                    key={cellIndex}
                    className="border border-gray-300 dark:border-gray-600 px-4 py-3 text-sm text-gray-800 dark:text-gray-200 whitespace-nowrap"
                  >
                    {cell}
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {/* Summary */}
      {table.summary && (
        <div className="text-sm font-medium text-gray-700 dark:text-gray-300 bg-gray-100 dark:bg-gray-800 px-3 py-2 rounded">
          {table.summary}
        </div>
      )}
    </div>
  )
}
