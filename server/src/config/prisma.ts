import 'dotenv/config'
import { readFileSync } from 'node:fs'
import path from 'node:path'
import { Pool } from 'pg'
import { PrismaClient } from '@prisma/client'
import { PrismaPg } from '@prisma/adapter-pg'

const useSsl = process.env.DB_SSL !== 'false'

const pool = new Pool({
  connectionString: process.env.DIRECT_URL,
  ssl: useSsl
    ? {
        ca: readFileSync(
          path.resolve(process.cwd(), 'prisma/prod-ca-2021.crt'),
          'utf8'
        ),
        rejectUnauthorized: true,
      }
    : false,
  max: 5,
  idleTimeoutMillis: 30_000,
  connectionTimeoutMillis: 10_000,
  keepAlive: true,
})

pool.on('error', (error) => {
  console.error('[PostgreSQL Pool Error]', {
    message: error.message,
    code: (error as NodeJS.ErrnoException).code,
  })
})

const adapter = new PrismaPg(pool)

const prisma = new PrismaClient({ adapter })

export default prisma