import { Row, CleanResult, CleanChange, InvalidCellMap } from '@/types'
import { detectColumnType, isValidEmail, isValidPhone, normalizePhone } from './detectColumnType'

/**
 * Full data cleaning pipeline:
 * 1. Normalize column names (lowercase, underscore, keep Unicode letters)
 * 2. Trim whitespace
 * 3. Remove empty rows
 * 4. Remove duplicate rows
 * 5. Smart clean per column type (email, phone, number)
 */
export function cleanData(
  headers: string[],
  rows: Row[]
): CleanResult {
  const changes: CleanChange[] = []
  const invalidCells: InvalidCellMap = {}
  let workingHeaders = [...headers]
  let workingRows = rows.map(r => ({ ...r }))

  // Step 1: Normalize column names
  const headerRemap: Record<string, string> = {}
  const keepAlphaNumericOrUnderscore = (value: string) => {
    let out = ''
    for (const ch of value) {
      if (ch === '_') {
        out += ch
        continue
      }
      if (/[0-9]/.test(ch)) {
        out += ch
        continue
      }
      // Works for Unicode letters (including Vietnamese): letters change under case conversion.
      if (ch.toLocaleLowerCase('vi') !== ch.toLocaleUpperCase('vi')) {
        out += ch
      }
    }
    return out
  }

  const normalizedHeaders = workingHeaders.map(h => {
    const normalizedBase = String(h)
      .trim()
      .toLocaleLowerCase('vi')
      .replace(/\s+/g, '_')
    const normalized = keepAlphaNumericOrUnderscore(normalizedBase) || 'col'
    if (normalized !== h) headerRemap[h] = normalized
    return normalized
  })

  if (Object.keys(headerRemap).length > 0) {
    workingRows = workingRows.map(row => {
      const newRow: Row = {}
      for (const [key, val] of Object.entries(row)) {
        const newKey = headerRemap[key] ?? key
        newRow[newKey] = val
      }
      return newRow
    })
    changes.push({
      type: 'normalize_header',
      description: `Normalized ${Object.keys(headerRemap).length} column name(s) to lowercase_underscore format (Unicode-safe)`,
      count: Object.keys(headerRemap).length,
    })
  }
  workingHeaders = normalizedHeaders

  // Step 2: Trim whitespace in string cells
  let trimCount = 0
  workingRows = workingRows.map(row => {
    const newRow: Row = {}
    for (const [k, v] of Object.entries(row)) {
      if (typeof v === 'string' && v !== v.trim()) {
        newRow[k] = v.trim()
        trimCount++
      } else {
        newRow[k] = v
      }
    }
    return newRow
  })
  if (trimCount > 0) {
    changes.push({
      type: 'trim',
      description: `Trimmed whitespace from ${trimCount} cell(s)`,
      count: trimCount,
    })
  }

  // Step 3: Remove empty rows (all cells null/undefined/'')
  const beforeEmpty = workingRows.length
  workingRows = workingRows.filter(row =>
    Object.values(row).some(v => v !== null && v !== undefined && v !== '')
  )
  const emptyRemoved = beforeEmpty - workingRows.length
  if (emptyRemoved > 0) {
    changes.push({
      type: 'remove_empty',
      description: `Removed ${emptyRemoved} empty row(s)`,
      count: emptyRemoved,
    })
  }

  // Step 4: Remove duplicate rows
  const seen = new Set<string>()
  const beforeDup = workingRows.length
  workingRows = workingRows.filter(row => {
    const key = JSON.stringify(row)
    if (seen.has(key)) return false
    seen.add(key)
    return true
  })
  const dupRemoved = beforeDup - workingRows.length
  if (dupRemoved > 0) {
    changes.push({
      type: 'remove_duplicate',
      description: `Removed ${dupRemoved} duplicate row(s)`,
      count: dupRemoved,
    })
  }

  // Step 5: Smart clean per column type
  for (const col of workingHeaders) {
    const colValues = workingRows.map(r => r[col])
    const colType = detectColumnType(colValues)

    if (colType === 'email') {
      let invalidCount = 0
      workingRows = workingRows.map((row, idx) => {
        const val = row[col]
        if (val !== null && val !== '' && typeof val === 'string' && !isValidEmail(val)) {
          invalidCount++
          if (!invalidCells[idx]) invalidCells[idx] = {}
          invalidCells[idx][col] = `Invalid email format: "${val}"`
        }
        return row
      })
      if (invalidCount > 0) {
        changes.push({
          type: 'flag_email',
          description: `Flagged ${invalidCount} invalid email(s) in column "${col}"`,
          count: invalidCount,
        })
      }
    }

    if (colType === 'phone') {
      let fixedCount = 0
      workingRows = workingRows.map((row, idx) => {
        const val = row[col]
        if (val !== null && val !== '' && typeof val === 'string') {
          if (!isValidPhone(val)) {
            if (!invalidCells[idx]) invalidCells[idx] = {}
            invalidCells[idx][col] = `Invalid phone format: "${val}"`
          } else {
            const normalized = normalizePhone(val)
            if (normalized !== val) {
              fixedCount++
              return { ...row, [col]: normalized }
            }
          }
        }
        return row
      })
      if (fixedCount > 0) {
        changes.push({
          type: 'fix_phone',
          description: `Normalized ${fixedCount} phone number(s) in column "${col}"`,
          count: fixedCount,
        })
      }
    }

    if (colType === 'number') {
      let fixedCount = 0
      workingRows = workingRows.map((row, idx) => {
        const val = row[col]
        if (val !== null && val !== undefined && val !== '') {
          const num = Number(val)
          if (isNaN(num)) {
            fixedCount++
            if (!invalidCells[idx]) invalidCells[idx] = {}
            invalidCells[idx][col] = `Non-numeric value in number column: "${val}"`
            return { ...row, [col]: null }
          }
          if (typeof val === 'string') {
            return { ...row, [col]: num }
          }
        }
        return row
      })
      if (fixedCount > 0) {
        changes.push({
          type: 'fix_number',
          description: `Fixed ${fixedCount} invalid numeric value(s) in column "${col}"`,
          count: fixedCount,
        })
      }
    }
  }

  return {
    cleanedHeaders: workingHeaders,
    cleanedRows: workingRows,
    invalidCells,
    changes,
  }
}
