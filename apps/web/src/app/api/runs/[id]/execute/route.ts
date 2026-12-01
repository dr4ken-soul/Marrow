import { NextResponse, type NextRequest } from 'next/server';
import { GuardrailError, executeLiveTool, getRun } from '@marrow/core';

export const dynamic = 'force-dynamic';
export const maxDuration = 300;

export async function POST(request: NextRequest, context: { params: Promise<{ id: string }> }) {
  const { id } = await context.params;
  const run = await getRun(id);
  if (!run) return NextResponse.json({ error: 'Run not found' }, { status: 404 });

  const body = (await request.json()) as {
    toolName?: string;
    args?: Record<string, unknown>;
    approvalToken?: string;
  };
  if (!body.toolName) {
    return NextResponse.json({ error: 'toolName is required' }, { status: 400 });
  }

  const cookie = request.cookies.get('berth_session')?.value;
  try {
    const result = await executeLiveTool({
      run,
      toolName: body.toolName,
      args: body.args ?? {},
      approvalToken: body.approvalToken,
      sessionCookie: cookie
        ? { name: 'berth_session', value: cookie, url: new URL(run.targetUrl).origin }
        : undefined,
    });
    return NextResponse.json(result);
  } catch (error) {
    if (error instanceof GuardrailError) {
      return NextResponse.json(
        { error: error.code, code: error.code, detail: error.detail },
        { status: error.status },
      );
    }
    return NextResponse.json(
      { error: error instanceof Error ? error.message : 'Execution failed' },
      { status: 500 },
    );
  }
}
