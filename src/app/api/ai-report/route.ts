import { NextRequest, NextResponse } from 'next/server'
import { AIReportRequest, AnalysisResult, Row } from '@/types'

export const runtime = 'nodejs'

const AI_BASE_URL = process.env.AI_BASE_URL ?? 'https://api.openai.com/v1'
const AI_MODEL = process.env.AI_MODEL ?? 'gpt-3.5-turbo'

function buildPrompt(
  headers: string[],
  sampleRows: Row[],
  analysis: AnalysisResult,
  userPrompt: string
): string {
  const colInfo = analysis.columns
    .map(c => `  - ${c.name} [${c.type}]: ${c.missingCount} missing, ${c.uniqueCount} unique`)
    .join('\n')

  const sample = sampleRows.slice(0, 20).map((row, i) =>
    `  Row ${i + 1}: ${headers.map(h => `${h}=${JSON.stringify(row[h])}`).join(', ')}`
  ).join('\n')

  return `You are a data analyst. Below is a dataset summary. Your task is to answer the user's specific request.

=== USER REQUEST ===
${userPrompt}

=== DATASET SUMMARY ===
Rows: ${analysis.rowCount} | Columns: ${analysis.columnCount} | Duplicates: ${analysis.duplicateCount} | Missing cells: ${analysis.totalMissingCells}

Columns:
${colInfo}

Sample data (up to 20 rows):
${sample}

=== INSTRUCTIONS ===
Answer the user's request above using the dataset context provided.
- "summary": directly address the user's request in 2-4 sentences
- "issues": list specific findings relevant to what the user asked (empty array [] if not applicable)
- "suggestions": list actionable next steps based on the user's request (empty array [] if not applicable)

Respond ONLY with this JSON (no markdown, no extra text):
{"summary":"...","issues":["..."],"suggestions":["..."]}`
}

export async function POST(request: NextRequest) {
  const apiKey = process.env.CURSOR_API_KEY
  if (!apiKey) {
    return NextResponse.json(
      { error: 'AI API key not configured. Set CURSOR_API_KEY in environment variables.' },
      { status: 503 }
    )
  }

  try {
    const body = await request.json() as AIReportRequest

    if (!body.analysisResult || !body.sampleRows || !body.headers) {
      return NextResponse.json({ error: 'Missing required fields.' }, { status: 400 })
    }

    const userPrompt = body.userPrompt?.trim() || 'Analyze this dataset and find data quality issues'
    const prompt = buildPrompt(body.headers, body.sampleRows, body.analysisResult, userPrompt)

    const aiRes = await fetch(`${AI_BASE_URL}/chat/completions`, {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${apiKey}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        model: AI_MODEL,
        messages: [
          {
            role: 'system',
            content: 'You are a professional data analyst. Follow the user\'s specific request exactly. Always respond with valid JSON only — no markdown, no explanation outside the JSON.',
          },
          { role: 'user', content: prompt },
        ],
        temperature: 0.3,
        max_tokens: 1000,
      }),
    })

    if (!aiRes.ok) {
      const text = await aiRes.text()
      console.error('[/api/ai-report] AI API error:', text)
      return NextResponse.json(
        { error: `AI API returned status ${aiRes.status}. Check your API key and model configuration.` },
        { status: 502 }
      )
    }

    const aiJson = await aiRes.json()
    const content: string = aiJson.choices?.[0]?.message?.content ?? ''

    let parsed: { summary?: string; issues?: string[]; suggestions?: string[] } = {}
    try {
      // Strip markdown code fences if present
      const clean = content.replace(/^```json\s*/i, '').replace(/```\s*$/, '').trim()
      parsed = JSON.parse(clean)
    } catch {
      // Fallback: return raw content as summary
      parsed = { summary: content, issues: [], suggestions: [] }
    }

    return NextResponse.json({
      summary: parsed.summary ?? '',
      issues: Array.isArray(parsed.issues) ? parsed.issues : [],
      suggestions: Array.isArray(parsed.suggestions) ? parsed.suggestions : [],
    })
  } catch (err) {
    console.error('[/api/ai-report]', err)

    // DNS / network failure — hostname does not resolve
    const cause = (err as NodeJS.ErrnoException & { cause?: NodeJS.ErrnoException })?.cause
    if (cause?.code === 'ENOTFOUND' || cause?.code === 'ECONNREFUSED') {
      const url = `${AI_BASE_URL}/chat/completions`
      return NextResponse.json(
        {
          error: `Cannot reach AI API at "${url}". ` +
            `Check AI_BASE_URL in your .env.local. ` +
            `Valid example: https://api.openai.com/v1`,
        },
        { status: 502 }
      )
    }

    return NextResponse.json({ error: 'Server error while generating AI report.' }, { status: 500 })
  }
}
