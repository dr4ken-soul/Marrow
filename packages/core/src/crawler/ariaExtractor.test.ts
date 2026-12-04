import test from 'node:test';
import assert from 'node:assert/strict';
import { assertResolvedAddressIsPublic, inferRole, roleLocator, validateTargetUrl } from './ariaExtractor.ts';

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

test('derives accessibility roles and role based locators', () => {
  assert.equal(inferRole('button', null, ''), 'button');
  assert.equal(inferRole('a', null, ''), 'link');
  assert.equal(inferRole('input', null, 'number'), 'spinbutton');
  assert.equal(inferRole('input', null, 'search'), 'searchbox');
  assert.equal(inferRole('div', 'tab', ''), 'tab');
  assert.equal(roleLocator('button', 'Register Manifest'), 'role=button[name="Register Manifest"]');
});

test('blocks private addresses unless explicitly allowed', async () => {
  await assert.rejects(() => assertResolvedAddressIsPublic(new URL('http://127.0.0.1/specimen')));
  await assert.rejects(() => assertResolvedAddressIsPublic(new URL('http://[::1]/specimen')));
  await assert.rejects(() => assertResolvedAddressIsPublic(new URL('http://169.254.169.254/latest')));
  await assert.doesNotReject(() => assertResolvedAddressIsPublic(new URL('http://127.0.0.1/specimen'), true));
});

test('blocks a public-looking hostname when DNS resolves it to loopback', async () => {
  await assert.rejects(
    () => assertResolvedAddressIsPublic(
      new URL('http://public-looking.example/specimen'),
      false,
      async () => [{ address: '127.0.0.1', family: 4 }],
    ),
    /Blocked private or metadata address: 127\.0\.0\.1/,
  );
});
