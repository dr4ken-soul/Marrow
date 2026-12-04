import { request as httpRequest, type IncomingMessage } from 'node:http';
import { request as httpsRequest } from 'node:https';
import { isIP } from 'node:net';
import { assertResolvedAddressIsPublic, type AddressResolver } from '../crawler/ariaExtractor.ts';

export interface JsonResponse {
  status: number;
  text: string;
  headers?: Record<string, string | string[] | undefined>;
}

export interface JsonRequestOptions {
  method?: string;
  headers?: Record<string, string>;
  body?: string;
  timeoutMs?: number;
  /** Allow loopback and private addresses on the initial request. */
  allowPrivate?: boolean;
  /** Allow loopback and private addresses on redirect hops. Off by default. */
  allowPrivateRedirect?: boolean;
  maxRedirects?: number;
  /** DNS resolver injection used to verify private-address resolution. */
  resolveAddresses?: AddressResolver;
}

const PRIVATE_IPV4 = /^(10\.|127\.|192\.168\.|169\.254\.|172\.(1[6-9]|2\d|3[01])\.)/;

/** True when the literal address is a private, loopback, link-local or CGNAT address. */
export function isPrivateLiteral(address: string): boolean {
  const version = isIP(address);
  if (version === 4) {
    const parts = address.split('.').map(Number);
    const [a = 0, b = 0] = parts;
    if (a === 10 || a === 127 || a === 0) return true;
    if (a === 169 && b === 254) return true;
    if (a === 172 && b >= 16 && b <= 31) return true;
    if (a === 192 && b === 168) return true;
    if (a === 100 && b >= 64 && b <= 127) return true;
    return false;
  }
  if (version === 6) {
    const normalized = address.toLowerCase().split('%')[0] ?? '';
    if (normalized === '::1' || normalized === '::') return true;
    if (normalized.startsWith('fc') || normalized.startsWith('fd')) return true;
    if (normalized.startsWith('fe80')) return true;
    if (normalized.startsWith('::ffff:')) return isPrivateLiteral(normalized.slice('::ffff:'.length));
    return false;
  }
  return true;
}

/** True when the URL points at a private or metadata address. */
export function isPrivateUrl(url: URL): boolean {
  if (url.protocol !== 'http:' && url.protocol !== 'https:') return true;
  if (url.hostname === 'localhost' || url.hostname.endsWith('.localhost')) return true;
  if (isIP(url.hostname)) return isPrivateLiteral(url.hostname);
  return PRIVATE_IPV4.test(url.hostname);
}

function once(
  url: URL,
  options: JsonRequestOptions,
  redirectCount: number,
): Promise<JsonResponse> {
  const target = url;
  const transport = target.protocol === 'https:' ? httpsRequest : httpRequest;
  const timeoutMs = options.timeoutMs ?? 20000;
  const maxRedirects = options.maxRedirects ?? 5;
  return new Promise((resolve, reject) => {
    const req = (transport as typeof httpRequest)(target, {
      method: options.method ?? 'GET',
      headers: options.headers ?? {},
    }, (response: IncomingMessage) => {
      const status = response.statusCode ?? 0;
      const location = response.headers.location;
      if (status >= 300 && status < 400 && location) {
        response.resume();
        if (redirectCount >= maxRedirects) {
          reject(new Error(`Too many redirects while requesting ${target.toString()}`));
          return;
        }
        let next: URL;
        try {
          next = new URL(location, target);
        } catch {
          reject(new Error(`Invalid redirect location: ${location}`));
          return;
        }
        if (!options.allowPrivateRedirect && isPrivateUrl(next)) {
          reject(new Error(`Blocked redirect to a private or metadata address: ${next.hostname}`));
          return;
        }
        void assertResolvedAddressIsPublic(next, options.allowPrivateRedirect ?? false, options.resolveAddresses)
          .then(() => once(next, { ...options, method: 'GET', body: undefined }, redirectCount + 1))
          .then(resolve, reject);
        return;
      }
      let body = '';
      response.setEncoding('utf8');
      response.on('data', (chunk: string) => { body += chunk; });
      response.on('end', () => resolve({ status, text: body, headers: response.headers }));
    });
    req.on('error', reject);
    req.setTimeout(timeoutMs, () => req.destroy(new Error(`Request timed out after ${timeoutMs}ms`)));
    if (options.body) req.write(options.body);
    req.end();
  });
}

/**
 * Minimal JSON over HTTP/1.1 using node:http(s).
 * The Next.js server runtime occasionally resets HTTP/2 connections to
 * external APIs, so provider calls use this transport instead of fetch.
 *
 * Redirects are followed manually so every hop can be revalidated against the
 * private-address policy before the next request is made.
 */
export async function requestJson(
  url: string,
  options: JsonRequestOptions = {},
): Promise<JsonResponse> {
  const target = new URL(url);
  if (target.protocol !== 'http:' && target.protocol !== 'https:') {
    throw new Error(`Unsupported protocol: ${target.protocol}`);
  }
  if (!options.allowPrivate && isPrivateUrl(target)) {
    throw new Error(`Blocked private or metadata address: ${target.hostname}`);
  }
  await assertResolvedAddressIsPublic(target, options.allowPrivate ?? false, options.resolveAddresses);
  return once(target, options, 0);
}
