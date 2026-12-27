import test from 'node:test';
import assert from 'node:assert/strict';
import { isMobileUserAgent } from './device';

test('isMobileUserAgent returns false for Windows, macOS, and Linux desktops', () => {
  assert.equal(
    isMobileUserAgent('Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 Chrome/131.0.0.0 Safari/537.36', 0),
    false
  );
  assert.equal(
    isMobileUserAgent('Mozilla/5.0 (Macintosh; Intel Mac OS X 14_7) AppleWebKit/605.1.15 Safari/605.1.15', 0),
    false
  );
  assert.equal(
    isMobileUserAgent('Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 Chrome/131.0.0.0 Safari/537.36', 0),
    false
  );
});

test('isMobileUserAgent returns true for Android phones, iPhones, and touch iPads', () => {
  assert.equal(
    isMobileUserAgent('Mozilla/5.0 (Linux; Android 15; Pixel 9) AppleWebKit/537.36 Chrome/131.0.0.0 Mobile Safari/537.36', 5),
    true
  );
  assert.equal(
    isMobileUserAgent('Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X) AppleWebKit/605.1.15 Mobile/15E148 Safari/604.1', 5),
    true
  );
  assert.equal(
    isMobileUserAgent('Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/605.1.15 Safari/605.1.15', 5),
    true
  );
});
