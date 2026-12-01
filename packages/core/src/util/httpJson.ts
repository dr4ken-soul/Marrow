import { request as httpRequest, type IncomingMessage } from 'node:http';
import { request as httpsRequest } from 'node:https';

export interface JsonResponse {
  status: number;
  text: string;
}

/**
 * Minimal JSON over HTTP/1.1 using node:http(s).
 * The Next.js server runtime occasionally resets HTTP/2 connections to
 * external APIs, so provider calls use this transport instead of fetch.
 */
export function requestJson(
  url: string,
  options: { method?: string; headers?: Record<string, string>; body?: string; timeoutMs?: number },
): Promise<JsonResponse> {
  const target = new URL(url);
  const transport = target.protocol === 'https:' ? httpsRequest : httpRequest;
  const timeoutMs = options.timeoutMs ?? 20000;
  return new Promise((resolve, reject) => {
    const req = (transport as typeof httpRequest)(target, {
      method: options.method ?? 'GET',
      headers: options.headers ?? {},
    }, (response: IncomingMessage) => {
      let body = '';
      response.setEncoding('utf8');
      response.on('data', (chunk: string) => { body += chunk; });
      response.on('end', () => resolve({ status: response.statusCode ?? 0, text: body }));
    });
    req.on('error', reject);
    req.setTimeout(timeoutMs, () => req.destroy(new Error(`Request timed out after ${timeoutMs}ms`)));
    if (options.body) req.write(options.body);
    req.end();
  });
}
