import { NextRequest, NextResponse } from 'next/server'
import * as XLSX from 'xlsx'
import Papa from 'papaparse'
import { Row } from '@/types'

const MAX_FILE_SIZE = 5 * 1024 * 1024 // 5MB

export const runtime = 'nodejs'

function replacementCharCount(value: string) {
  return (value.match(/\uFFFD/g) ?? []).length
}

function decodeCsvBytes(bytes: Uint8Array): string {
  // Handle common BOMs first for deterministic decoding.
  if (bytes.length >= 3 && bytes[0] === 0xef && bytes[1] === 0xbb && bytes[2] === 0xbf) {
    return new TextDecoder('utf-8').decode(bytes.slice(3))
  }
  if (bytes.length >= 2 && bytes[0] === 0xff && bytes[1] === 0xfe) {
    return new TextDecoder('utf-16le').decode(bytes.slice(2))
  }
  if (bytes.length >= 2 && bytes[0] === 0xfe && bytes[1] === 0xff) {
    return new TextDecoder('utf-16be').decode(bytes.slice(2))
  }

  // Try strict UTF-8 first.
  try {
    return new TextDecoder('utf-8', { fatal: true }).decode(bytes)
  } catch {
    // Fall through to lenient candidates.
  }

  const utf8 = new TextDecoder('utf-8').decode(bytes)
  const win1258 = new TextDecoder('windows-1258').decode(bytes)

  // Prefer decode result with fewer replacement chars.
  if (replacementCharCount(win1258) < replacementCharCount(utf8)) {
    return win1258
  }
  return utf8
}

export async function POST(request: NextRequest) {
  try {
    const formData = await request.formData()
    const file = formData.get('file') as File | null

    if (!file) {
      return NextResponse.json({ error: 'No file provided' }, { status: 400 })
    }

    // Guard: file size
    if (file.size > MAX_FILE_SIZE) {
      return NextResponse.json(
        { error: `File too large. Maximum allowed size is 5MB. Your file is ${(file.size / 1024 / 1024).toFixed(1)}MB.` },
        { status: 400 }
      )
    }

    const name = file.name.toLowerCase()
    const isCSV = name.endsWith('.csv')
    const isXLSX = name.endsWith('.xlsx') || name.endsWith('.xls')

    if (!isCSV && !isXLSX) {
      return NextResponse.json(
        { error: 'Invalid file format. Please upload a .csv or .xlsx file.' },
        { status: 400 }
      )
    }

    let headers: string[] = []
    let rows: Row[] = []

    if (isCSV) {
      const bytes = new Uint8Array(await file.arrayBuffer())
      const text = decodeCsvBytes(bytes)
      const result = Papa.parse<Row>(text, {
        header: true,
        skipEmptyLines: true,
        dynamicTyping: true,
      })

      if (result.errors.length > 0 && result.data.length === 0) {
        return NextResponse.json({ error: 'Failed to parse CSV file. Please check the file format.' }, { status: 400 })
      }

      headers = result.meta.fields ?? []
      rows = result.data
    } else {
      const buffer = Buffer.from(await file.arrayBuffer())
      const workbook = XLSX.read(buffer, { type: 'buffer' })
      const sheetName = workbook.SheetNames[0]

      if (!sheetName) {
        return NextResponse.json({ error: 'Excel file contains no sheets.' }, { status: 400 })
      }

      const sheet = workbook.Sheets[sheetName]
      const data = XLSX.utils.sheet_to_json<Row>(sheet, { defval: null })

      if (data.length === 0) {
        return NextResponse.json({ error: 'Excel file is empty.' }, { status: 400 })
      }

      headers = Object.keys(data[0])
      rows = data
    }

    if (rows.length === 0) {
      return NextResponse.json({ error: 'The file contains no data rows.' }, { status: 400 })
    }

    return NextResponse.json({
      fileName: file.name,
      fileType: isCSV ? 'csv' : 'xlsx',
      headers,
      rows: rows.slice(0, 1000), // cap at 1000 rows for safety
      totalRows: rows.length,
    })
  } catch (err) {
    console.error('[/api/upload]', err)
    return NextResponse.json({ error: 'Server error while processing file.' }, { status: 500 })
  }
}
