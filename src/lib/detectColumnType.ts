import { CellValue, ColumnType } from '@/types'

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/
const PHONE_REGEX = /^[\+]?[(]?[0-9]{1,4}[)]?[-\s\.]?[(]?[0-9]{1,3}[)]?[-\s\.]?[0-9]{3,4}[-\s\.]?[0-9]{3,4}$/
const DATE_REGEX = /^\d{1,4}[-\/]\d{1,2}[-\/]\d{1,4}$/

/**
 * Detect the dominant type of a column based on its values.
 * Returns the type if >= 70% of non-empty values match.
 */
export function detectColumnType(values: CellValue[]): ColumnType {
  const nonEmpty = values.filter(v => v !== null && v !== undefined && v !== '')
  if (nonEmpty.length === 0) return 'unknown'

  const strValues = nonEmpty.map(v => String(v).trim())

  // Check numeric
  const numericCount = strValues.filter(v => v !== '' && !isNaN(Number(v))).length
  if (numericCount / strValues.length >= 0.8) return 'number'

  // Check email
  const emailCount = strValues.filter(v => EMAIL_REGEX.test(v)).length
  if (emailCount / strValues.length >= 0.7) return 'email'

  // Check phone
  const phoneCount = strValues.filter(v => PHONE_REGEX.test(v.replace(/\s/g, ''))).length
  if (phoneCount / strValues.length >= 0.7) return 'phone'

  // Check date
  const dateCount = strValues.filter(v => DATE_REGEX.test(v)).length
  if (dateCount / strValues.length >= 0.7) return 'date'

  return 'string'
}

export function isValidEmail(value: string): boolean {
  return EMAIL_REGEX.test(value.trim())
}

export function isValidPhone(value: string): boolean {
  return PHONE_REGEX.test(value.replace(/\s/g, ''))
}

/**
 * Normalize phone number to (XXX) XXX-XXXX format for US numbers.
 */
export function normalizePhone(value: string): string {
  const digits = value.replace(/\D/g, '')
  if (digits.length === 10) {
    return `(${digits.slice(0, 3)}) ${digits.slice(3, 6)}-${digits.slice(6)}`
  }
  if (digits.length === 11 && digits[0] === '1') {
    return `+1 (${digits.slice(1, 4)}) ${digits.slice(4, 7)}-${digits.slice(7)}`
  }
  return value // Return original if unrecognized format
}
