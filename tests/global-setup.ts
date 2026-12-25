import { execFile, spawn } from 'node:child_process'
import type { ChildProcess } from 'node:child_process'
import { readdir, readFile } from 'node:fs/promises'
import { createServer } from 'node:net'
import { join } from 'node:path'
import { promisify } from 'node:util'

import { Client } from 'pg'
import type { TestProject } from 'vitest/node'

const execFileAsync = promisify(execFile)

async function freePort(): Promise<number> {
  return new Promise((resolve, reject) => {
    const server = createServer()
    server.listen(0, '127.0.0.1', () => {
      const address = server.address()
      const port = typeof address === 'object' && address ? address.port : 0
      server.close((err) => (err ? reject(err) : resolve(port)))
    })
    server.on('error', reject)
  })
}

async function waitForDb(databaseUrl: string): Promise<void> {
  for (let attempt = 0; attempt < 120; attempt++) {
    try {
      const client = new Client({ connectionString: databaseUrl })
      await client.connect()
      await client.query('select 1')
      await client.end()
      return
    } catch {
      await new Promise((r) => setTimeout(r, 500))
    }
  }
  throw new Error('Test database did not become ready in time')
}

async function applyMigrations(databaseUrl: string): Promise<void> {
  const dir = join(process.cwd(), 'drizzle')
  let files: Array<string> = []
  try {
    files = (await readdir(dir)).filter((f) => f.endsWith('.sql')).sort()
  } catch {
    files = []
  }
  if (files.length === 0) {
    console.warn(
      '[test harness] no drizzle migrations found; starting with empty database',
    )
    return
  }
  const client = new Client({ connectionString: databaseUrl })
  await client.connect()
  try {
    for (const file of files) {
      const sql = await readFile(join(dir, file), 'utf8')
      await client.query(sql)
    }
  } finally {
    await client.end()
  }
}

export default async function setup({ provide }: TestProject) {
  // TEST_DATABASE_URL may point at an already-disposable Postgres (db name
  // must contain "test"); otherwise a throwaway Docker container is created.
  const externalUrl = process.env.TEST_DATABASE_URL
  let containerName: string | null = null
  let databaseUrl: string
  if (externalUrl) {
    const dbName = new URL(externalUrl).pathname.slice(1)
    if (!dbName.includes('test')) {
      throw new Error(
        `TEST_DATABASE_URL db "${dbName}" must contain "test" — refusing to run migrations against it`,
      )
    }
    databaseUrl = externalUrl
  } else {
    containerName = `chama-test-${Date.now()}`
    await execFileAsync('docker', [
      'run',
      '-d',
      '--rm',
      '--name',
      containerName,
      '-e',
      'POSTGRES_PASSWORD=testpass',
      '-e',
      'POSTGRES_DB=chama_test',
      '-p',
      '127.0.0.1:0:5432',
      'postgres:17-alpine',
    ])
    const { stdout: portOut } = await execFileAsync('docker', [
      'port',
      containerName,
      '5432/tcp',
    ])
    const mapped = portOut.trim().split(':').pop()
    if (!mapped) throw new Error(`Could not determine mapped port: ${portOut}`)
    databaseUrl = `postgresql://postgres:testpass@127.0.0.1:${mapped}/chama_test`
  }

  await waitForDb(databaseUrl)
  await applyMigrations(databaseUrl)

  const appPort = await freePort()
  const baseUrl = `http://127.0.0.1:${appPort}`
  let logs = ''
  const server: ChildProcess = spawn(
    process.execPath,
    [
      join(process.cwd(), 'node_modules', 'vite', 'bin', 'vite.js'),
      'dev',
      '--port',
      String(appPort),
      '--strictPort',
      '--host',
      '127.0.0.1',
    ],
    {
      cwd: process.cwd(),
      env: {
        ...process.env,
        DATABASE_URL: databaseUrl,
        BETTER_AUTH_URL: baseUrl,
        BETTER_AUTH_SECRET: 'test-secret-at-least-32-characters-long',
      },
      stdio: ['ignore', 'pipe', 'pipe'],
    },
  )
  server.stdout?.on('data', (d) => (logs += d.toString()))
  server.stderr?.on('data', (d) => (logs += d.toString()))

  let ready = false
  for (let attempt = 0; attempt < 240; attempt++) {
    if (server.exitCode !== null) break
    try {
      const res = await fetch(`${baseUrl}/api/auth/ok`)
      if (res.ok) {
        ready = true
        break
      }
    } catch {
      // not up yet
    }
    await new Promise((r) => setTimeout(r, 500))
  }
  if (!ready) {
    throw new Error(
      `App server did not become ready.\n--- server logs ---\n${logs.slice(-4000)}`,
    )
  }

  provide('baseUrl', baseUrl)
  provide('databaseUrl', databaseUrl)

  return async () => {
    if (server.pid && process.platform === 'win32') {
      try {
        await execFileAsync('taskkill', [
          '/PID',
          String(server.pid),
          '/T',
          '/F',
        ])
      } catch {
        server.kill('SIGKILL')
      }
    } else {
      server.kill('SIGTERM')
    }
    if (containerName) {
      await execFileAsync('docker', ['rm', '-f', containerName]).catch(
        () => undefined,
      )
    }
  }
}

declare module 'vitest' {
  export interface ProvidedContext {
    baseUrl: string
    databaseUrl: string
  }
}
