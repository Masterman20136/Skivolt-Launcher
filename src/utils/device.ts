/**
 * Detects whether the current visitor is on a desktop browser (not Android/iOS mobile).
 * Uses userAgent + touch points so tablets/phones are treated as mobile while PCs are desktop.
 */
export function isMobileUserAgent(userAgent: string, maxTouchPoints = 0): boolean {
  const ua = userAgent || '';
  if (/android|iphone|ipod|ipad|mobile|silk|blackberry|opera mini|iemobile/i.test(ua)) {
    return true;
  }
  // Modern iPadOS reports as Macintosh with touch points
  if (/macintosh/i.test(ua) && maxTouchPoints > 1) {
    return true;
  }
  return false;
}

export function isDesktopDevice(): boolean {
  if (typeof navigator === 'undefined') {
    return false;
  }
  return !isMobileUserAgent(navigator.userAgent, navigator.maxTouchPoints ?? 0);
}
