/**
 * Run locally or in the v0 Scripts runner to verify your split-related schema.
 * Uses @neondatabase/serverless and POSTGRES_URL (or POSTGRES_PRISMA_URL/POSTGRES_URL_NON_POOLING).
 *
 * Usage:
 *   node scripts/verify-split-schema.js
 */
import { neon } from "@neondatabase/serverless"

const conn = process.env.POSTGRES_URL || process.env.POSTGRES_PRISMA_URL || process.env.POSTGRES_URL_NON_POOLING

if (!conn) {
  console.error("Database URL not configured. Set POSTGRES_URL or POSTGRES_PRISMA_URL.")
  process.exit(1)
}

const sql = neon(conn)

const expected = {
  split_groups: {
    id: "uuid",
    name: "text",
    created_by: "uuid",
    created_at: "timestamptz",
  },
  split_group_members: {
    id: "uuid",
    group_id: "uuid",
    user_id: "uuid",
    role: "text",
    created_at: "timestamptz",
  },
  splits: {
    id: "uuid",
    group_id: "uuid",
    created_by: "uuid",
    expense_id: "uuid",
    description: "text",
    amount: "numeric",
    date: "date",
    paid_by: "uuid",
    created_at: "timestamptz",
  },
  split_shares: {
    id: "uuid",
    split_id: "uuid",
    user_id: "uuid",
    share_type: "text",
    share_value: "numeric",
    amount: "numeric",
    created_at: "timestamptz",
  },
}

const expectedExpenseFields = {
  category: "text",
  amount: "numeric",
  date: "date", // allow timestamp variants as compatible
  description: "text",
  spend_category: "text",
  card_last4: "text",
  account_last4: "text",
}

const NUMERIC_FAMILIES = new Set(["numeric", "decimal", "double precision", "real", "integer", "bigint", "smallint"])

function isNumeric(type) {
  return NUMERIC_FAMILIES.has(type.toLowerCase())
}

function friendlyType(ci) {
  return (ci.data_type || ci.udt_name).toLowerCase()
}

async function tableExists(name) {
  const rows = await sql`
    select exists (select 1 from information_schema.tables where table_schema='public' and table_name=${name}) as exists
  `
  return rows[0]?.exists === true
}

async function getColumns(name) {
  return sql`
    select column_name, data_type, udt_name, is_nullable
    from information_schema.columns
    where table_schema='public' and table_name=${name}
    order by ordinal_position
  `
}

async function run() {
  console.log("Verifying split schema...\n")

  let allGood = true

  for (const [table, cols] of Object.entries(expected)) {
    const exists = await tableExists(table)
    if (!exists) {
      allGood = false
      console.log(`✖ Missing table: ${table}`)
      continue
    }
    const actual = await getColumns(table)
    const map = new Map(actual.map((c) => [c.column_name, c]))
    const missing = []
    const mismatches = []

    for (const [col, exp] of Object.entries(cols)) {
      const a = map.get(col)
      if (!a) {
        missing.push(col)
        continue
      }
      const at = friendlyType(a)
      if (exp === "timestamptz") {
        if (!(at.includes("timestamp with time zone") || at === "timestamptz")) {
          mismatches.push(`${col}: expected timestamptz, got ${at}`)
        }
      } else if (exp === "numeric") {
        if (!isNumeric(at)) mismatches.push(`${col}: expected numeric family, got ${at}`)
      } else if (!at.includes(exp)) {
        mismatches.push(`${col}: expected ${exp}, got ${at}`)
      }
    }

    if (missing.length === 0 && mismatches.length === 0) {
      console.log(`✔ ${table} OK`)
    } else {
      allGood = false
      if (missing.length) console.log(`  - Missing columns: ${missing.join(", ")}`)
      if (mismatches.length) console.log(`  - Type mismatches: ${mismatches.join("; ")}`)
    }
  }

  // expenses checks
  const expExists = await tableExists("expenses")
  if (!expExists) {
    allGood = false
    console.log("\n✖ Table expenses is missing")
  } else {
    const expCols = await getColumns("expenses")
    const map = new Map(expCols.map((c) => [c.column_name, c]))
    const missing = []
    const mismatches = []
    for (const [col, exp] of Object.entries(expectedExpenseFields)) {
      const a = map.get(col)
      if (!a) {
        missing.push(col)
        continue
      }
      const at = friendlyType(a)
      if (exp === "date") {
        if (
          !(
            at.includes("date") ||
            at.includes("timestamp with time zone") ||
            at.includes("timestamp without time zone") ||
            at === "timestamp" ||
            at === "timestamptz"
          )
        ) {
          mismatches.push(`${col}: expected date/timestamp, got ${at}`)
        }
      } else if (exp === "numeric") {
        if (!isNumeric(at)) mismatches.push(`${col}: expected numeric family, got ${at}`)
      } else {
        if (!at.includes(exp)) mismatches.push(`${col}: expected ${exp}, got ${at}`)
      }
    }
    if (missing.length === 0 && mismatches.length === 0) {
      console.log("✔ expenses fields OK")
    } else {
      allGood = false
      if (missing.length) console.log(`  - expenses missing fields: ${missing.join(", ")}`)
      if (mismatches.length) console.log(`  - expenses type mismatches: ${mismatches.join("; ")}`)
    }
  }

  console.log(allGood ? "\nAll checks passed ✅" : "\nSome checks failed ❌")
}

run().catch((e) => {
  console.error(e)
  process.exit(1)
})
