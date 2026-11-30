import test from 'node:test';
import assert from 'node:assert/strict';
import { validateTargetUrl } from './ariaExtractor.ts';

test('accepts public http and https URLs', () => {
  assert.equal(validateTargetUrl('https://example.com/app').host, 'example.com');
  assert.equal(validateTargetUrl('http://example.org').protocol, 'http:');
});

test('rejects unsupported schemes and private addresses', () => {
  assert.throws(() => validateTargetUrl('file:///etc/passwd'), /Unsupported protocol/);
  assert.throws(() => validateTargetUrl('http://169.254.169.254/latest/meta-data'), /Blocked private/);
  assert.throws(() => validateTargetUrl('http://10.0.0.5'), /Blocked private/);
});

test('permits configured specimen origin', () => {
  assert.equal(validateTargetUrl('http://localhost:3000/specimen').pathname, '/specimen');
});
