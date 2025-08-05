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
    <div className="my-4 w-full">
      {/* Title */}
      <h3 className="text-lg font-semibold mb-3 text-green-800 dark:text-green-200">{table.title}</h3>

      {/* Table Container with horizontal scroll */}
      <div className="overflow-x-auto rounded-lg border border-gray-200 dark:border-gray-700">
        <table className="w-full min-w-full">
          <thead className="bg-green-50 dark:bg-green-900/20">
            <tr>
              {table.headers.map((header, index) => (
                <th
                  key={index}
                  className="px-4 py-3 text-left text-sm font-semibold text-green-800 dark:text-green-200 border-b border-green-200 dark:border-green-800"
                >
                  {header}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {table.rows.map((row, rowIndex) => (
              <tr
                key={rowIndex}
                className={rowIndex % 2 === 0 ? "bg-white dark:bg-gray-900" : "bg-gray-50 dark:bg-gray-800"}
              >
                {row.map((cell, cellIndex) => (
                  <td
                    key={cellIndex}
                    className="px-4 py-3 text-sm text-gray-900 dark:text-gray-100 border-b border-gray-200 dark:border-gray-700"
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
        <div className="mt-3 p-3 bg-green-50 dark:bg-green-900/20 rounded-lg border border-green-200 dark:border-green-800">
          <p className="text-sm font-medium text-green-800 dark:text-green-200">{table.summary}</p>
        </div>
      )}
    </div>
  )
}
