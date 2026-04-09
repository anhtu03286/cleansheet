import { NextRequest, NextResponse } from 'next/server'
import { cleanData } from '@/lib/cleanData'
import { Row } from '@/types'

export const runtime = 'nodejs'

export async function POST(request: NextRequest) {
  try {
    const body = await request.json() as { headers?: string[]; rows?: Row[] }

    if (!body.headers || !Array.isArray(body.headers)) {
      return NextResponse.json({ error: 'Missing or invalid "headers" field.' }, { status: 400 })
    }
    if (!body.rows || !Array.isArray(body.rows)) {
      return NextResponse.json({ error: 'Missing or invalid "rows" field.' }, { status: 400 })
    }

    const result = cleanData(body.headers, body.rows)
    return NextResponse.json(result)
  } catch (err) {
    console.error('[/api/clean]', err)
    return NextResponse.json({ error: 'Server error while cleaning data.' }, { status: 500 })
  }
}
