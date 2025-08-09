import { NextResponse } from "next/server"
import { neon } from "@neondatabase/serverless"

type ColumnInfo = {
  column_name: string
  data_type: string
  udt_name: string
  is_nullable: "YES" | "NO"
}

type TableExpectation = Record<string, string> // column_name -> expected_type (friendly)

const NUMERIC_FAMILIES = new Set(["numeric", "decimal", "double precision", "real", "integer", "bigint", "smallint"])

function isTypeCompatible(expected: string, actual: string) {
  // Normalize both to be lenient across common Postgres synonyms
  const e = expected.toLowerCase()
  const a = actual.toLowerCase()

  if (e === "uuid") return a.includes("uuid")
  if (e === "text") return a.includes("text") || a.includes("varchar") || a.includes("character varying")
  if (e === "date") return a.includes("date")
  if (e === "timestamptz" || e === "timestamp with time zone")
    return a.includes("timestamp with time zone") || a === "timestamptz"
  if (e === "timestamp" || e === "timestamp without time zone")
    return a.includes("timestamp without time zone") || a === "timestamp"
  if (e === "numeric") return NUMERIC_FAMILIES.has(a)
  // fallback: strict contains
  return a.includes(e)
}

function friendlyType(ci: ColumnInfo) {
  // Prefer data_type, which for numeric will be 'numeric', for timestamptz is 'timestamp with time zone'
  return ci.data_type || ci.udt_name
}

function buildRecommendations(table: string, missingCols: string[], colTypes: Record<string, string>) {
  if (missingCols.length === 0) return null
  const colsSQL = missingCols
    .map((c) => {
      const t = colTypes[c]
      let sqlType = "text"
      switch (t) {
        case "uuid":
          sqlType = "uuid"
          break
        case "text":
          sqlType = "text"
          break
        case "numeric":
          sqlType = "numeric(12,2)"
          break
        case "date":
          sqlType = "date"
          break
        case "timestamptz":
        case "timestamp with time zone":
          sqlType = "timestamp with time zone"
          break
        default:
          sqlType = t
      }
      return `add column if not exists ${c} ${sqlType}`
    })
    .join(",\n  ")

  return `alter table public.${table}
  ${colsSQL};`
}

export async function GET() {
  try {
    const conn = process.env.POSTGRES_URL || process.env.POSTGRES_PRISMA_URL || process.env.POSTGRES_URL_NON_POOLING

    if (!conn) {
      return NextResponse.json(
        { error: "Database URL not configured (POSTGRES_URL or POSTGRES_PRISMA_URL)" },
        { status: 500 },
      )
    }

    const sql = neon(conn)

    // Expectations for split feature
    const expected: Record<string, TableExpectation> = {
      split_groups: {
        id: "uuid",
        name: "text",
        created_by: "uuid",
        created_at: "timestamp with time zone",
      },
      split_group_members: {
        id: "uuid",
        group_id: "uuid",
        user_id: "uuid",
        role: "text",
        created_at: "timestamp with time zone",
      },
      splits: {
        id: "uuid",
        group_id: "uuid",
        created_by: "uuid",
        expense_id: "uuid", // optional but should exist for linking
        description: "text",
        amount: "numeric",
        date: "date",
        paid_by: "uuid",
        created_at: "timestamp with time zone",
      },
      split_shares: {
        id: "uuid",
        split_id: "uuid",
        user_id: "uuid",
        share_type: "text", // equal | percentage | amount | shares
        share_value: "numeric",
        amount: "numeric",
        created_at: "timestamp with time zone",
      },
    }

    // Required columns on expenses for the UI you requested
    const expectedExpenseFields: TableExpectation = {
      category: "text",
      amount: "numeric",
      date: "date", // we will accept timestamp too
      description: "text",
      spend_category: "text",
      card_last4: "text",
      account_last4: "text",
    }

    async function tableExists(name: string) {
      const rows = await sql<
        { exists: boolean }[]
      >`select exists (select 1 from information_schema.tables where table_schema='public' and table_name=${name}) as exists`
      return rows[0]?.exists === true
    }

    async function getColumns(name: string) {
      const rows = await sql<ColumnInfo[]>`
        select column_name, data_type, udt_name, is_nullable
        from information_schema.columns
        where table_schema='public' and table_name=${name}
        order by ordinal_position
      `
      return rows
    }

    async function getIndexes(name: string) {
      const rows = await sql<{ indexname: string }[]>`
        select indexname
        from pg_indexes
        where schemaname='public' and tablename=${name}
      `
      return rows.map((r) => r.indexname)
    }

    async function getPolicies(name: string) {
      const rows = await sql<{ policyname: string; cmd: string; roles: string[] | null }[]>`
        select policyname, cmd, roles
        from pg_policies
        where schemaname='public' and tablename=${name}
      `
      return rows
    }

    const report: any = {
      ok: true,
      tables: {} as Record<
        string,
        {
          exists: boolean
          missingColumns: string[]
          typeMismatches: { column: string; expected: string; actual: string }[]
          indexes: string[]
          policies: { policyname: string; cmd: string; roles: string[] | null }[]
          recommendations?: string | null
        }
      >,
      expenses: {} as {
        tableExists: boolean
        missingFields: string[]
        typeMismatches: { column: string; expected: string; actual: string }[]
      },
    }

    // Check split tables
    for (const [table, cols] of Object.entries(expected)) {
      const exists = await tableExists(table)
      let missingColumns: string[] = []
      const mismatches: { column: string; expected: string; actual: string }[] = []
      let rec: string | null = null
      let idx: string[] = []
      let pol: { policyname: string; cmd: string; roles: string[] | null }[] = []

      if (!exists) {
        report.ok = false
        missingColumns = Object.keys(cols)
        rec = `-- Table ${table} is missing. Consider creating it:\ncreate table public.${table} (\n  ${Object.entries(
          cols,
        )
          .map(([c, t]) => {
            if (c === "id") return `  id uuid primary key default gen_random_uuid()`
            if (t === "timestamp with time zone") return `  ${c} timestamp with time zone default now()`
            return `  ${c} ${t}`
          })
          .join(",\n")}\n);`
      } else {
        const actualCols = await getColumns(table)
        const actualMap = new Map(actualCols.map((c) => [c.column_name, c]))
        for (const [col, expType] of Object.entries(cols)) {
          const actual = actualMap.get(col)
          if (!actual) {
            report.ok = false
            missingColumns.push(col)
          } else {
            const actualType = friendlyType(actual)
            if (
              expType === "timestamp with time zone"
                ? !isTypeCompatible("timestamptz", actualType)
                : !isTypeCompatible(expType, actualType)
            ) {
              report.ok = false
              mismatches.push({ column: col, expected: expType, actual: actualType })
            }
          }
        }
        rec = buildRecommendations(table, missingColumns, cols)

        // Capture indexes/policies for visibility
        idx = await getIndexes(table)
        pol = await getPolicies(table)
      }

      report.tables[table] = {
        exists,
        missingColumns,
        typeMismatches: mismatches,
        indexes: idx,
        policies: pol,
        recommendations: rec,
      }
    }

    // Check expenses fields
    const expensesExists = await tableExists("expenses")
    const expMissing: string[] = []
    const expMismatches: { column: string; expected: string; actual: string }[] = []
    if (!expensesExists) {
      report.ok = false
      report.expenses = {
        tableExists: false,
        missingFields: Object.keys(expectedExpenseFields),
        typeMismatches: [],
      }
    } else {
      const expCols = await getColumns("expenses")
      const expMap = new Map(expCols.map((c) => [c.column_name, c]))
      for (const [col, expType] of Object.entries(expectedExpenseFields)) {
        const actual = expMap.get(col)
        if (!actual) {
          report.ok = false
          expMissing.push(col)
        } else {
          const actualType = friendlyType(actual)
          // For date we allow timestamp (with/without tz)
          const compatible =
            expType === "date"
              ? isTypeCompatible("date", actualType) ||
                isTypeCompatible("timestamp", actualType) ||
                isTypeCompatible("timestamptz", actualType)
              : isTypeCompatible(expType, actualType)
          if (!compatible) {
            report.ok = false
            expMismatches.push({ column: col, expected: expType, actual: actualType })
          }
        }
      }
      report.expenses = {
        tableExists: true,
        missingFields: expMissing,
        typeMismatches: expMismatches,
      }
    }

    // Helpful summary
    const summary: string[] = []
    for (const [t, info] of Object.entries(report.tables)) {
      if (!info.exists) summary.push(`Table ${t} is missing`)
      if (info.missingColumns.length) summary.push(`Table ${t} missing columns: ${info.missingColumns.join(", ")}`)
      if (info.typeMismatches.length)
        summary.push(
          `Table ${t} type mismatches: ${info.typeMismatches
            .map((m) => `${m.column} (${m.actual} -> ${m.expected})`)
            .join(", ")}`,
        )
    }
    if (!report.expenses.tableExists) {
      summary.push("Table expenses is missing")
    } else {
      if (report.expenses.missingFields.length)
        summary.push(`expenses missing fields: ${report.expenses.missingFields.join(", ")}`)
      if (report.expenses.typeMismatches.length)
        summary.push(
          `expenses type mismatches: ${report.expenses.typeMismatches
            .map((m) => `${m.column} (${m.actual} -> ${m.expected})`)
            .join(", ")}`,
        )
    }

    return NextResponse.json({
      ok: report.ok,
      summary,
      details: report,
    })
  } catch (e) {
    console.error(e)
    return NextResponse.json({ error: "Schema check failed" }, { status: 500 })
  }
}
