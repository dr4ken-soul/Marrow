import { NextResponse } from 'next/server';

export const dynamic = 'force-dynamic';

export async function GET() {
  return NextResponse.json({
    status: 'ok',
    provider: process.env.LLM_PROVIDER ?? 'none',
    groqKeySet: Boolean(process.env.GROQ_API_KEY),
    groqModel: process.env.GROQ_MODEL ?? 'openai/gpt-oss-20b',
    databaseConfigured: Boolean(process.env.MARROW_DB_PATH),
    specimenOriginConfigured: Boolean(process.env.MARROW_SPECIMEN_ORIGIN),
    vercelRuntime: Boolean(process.env.VERCEL || process.env.VERCEL_ENV || process.env.VERCEL_REGION),
    serverlessBrowserConfigured: process.env.MARROW_SERVERLESS_BROWSER === '1',
    supabaseConfigured: Boolean(process.env.SUPABASE_URL && process.env.SUPABASE_SERVICE_ROLE_KEY),
  });
}
