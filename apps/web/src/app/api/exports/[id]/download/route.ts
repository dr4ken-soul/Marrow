import { NextResponse } from 'next/server';
import JSZip from 'jszip';
import { emitFiles } from '@marrow/core';
import { getRun } from '@marrow/core';

export const dynamic = 'force-dynamic';

export async function GET(_request: Request, context: { params: Promise<{ id: string }> }) {
  const { id } = await context.params;
  const run = await getRun(id);
  if (!run) return NextResponse.json({ error: 'Run not found' }, { status: 404 });

  const zip = new JSZip();
  const files = emitFiles(run);
  for (const [name, content] of Object.entries(files)) zip.file(name, content);
  const archive = await zip.generateAsync({ type: 'uint8array' });
  const body = archive.buffer.slice(archive.byteOffset, archive.byteOffset + archive.byteLength) as ArrayBuffer;
  return new Response(body, {
    headers: {
      'content-type': 'application/zip',
      'content-disposition': `attachment; filename="marrow-${id}.zip"`,
    },
  });
}
