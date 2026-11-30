import { NextResponse } from 'next/server';

export const dynamic = 'force-dynamic';

export async function GET() {
  return NextResponse.json({
    status: 'ok',
    provider: process.env.LLM_PROVIDER ?? 'none',
    anthropicKeySet: Boolean(process.env.ANTHROPIC_API_KEY),
    openaiKeySet: Boolean(process.env.OPENAI_API_KEY),
    awsRegionSet: Boolean(process.env.AWS_REGION),
    databaseConfigured: Boolean(process.env.MARROW_DB_PATH),
    specimenOriginConfigured: Boolean(process.env.MARROW_SPECIMEN_ORIGIN),
    vercelRuntime: Boolean(process.env.VERCEL || process.env.VERCEL_ENV || process.env.VERCEL_REGION),
    serverlessBrowserConfigured: process.env.MARROW_SERVERLESS_BROWSER === '1',
  });
}
