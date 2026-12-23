import { describe, expect, it } from 'vitest';
import { isWebKitEngine, parseWebKitTransitionParam } from './view-transition-engine';

const UA = {
  safariMac:
    'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.2 Safari/605.1.15',
  safariIphone:
    'Mozilla/5.0 (iPhone; CPU iPhone OS 18_2 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.2 Mobile/15E148 Safari/604.1',
  chromeIphone:
    'Mozilla/5.0 (iPhone; CPU iPhone OS 18_2 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) CriOS/131.0.6778.73 Mobile/15E148 Safari/604.1',
  chromeWindows:
    'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36',
  edgeWindows:
    'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36 Edg/131.0.0.0',
  chromeAndroid:
    'Mozilla/5.0 (Linux; Android 14; Pixel 7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Mobile Safari/537.36',
  firefoxWindows:
    'Mozilla/5.0 (Windows NT 10.0; Win64; x64; rv:133.0) Gecko/20100101 Firefox/133.0',
};

describe('isWebKitEngine', () => {
  it('Safari y todo navegador de iPhone o iPad usan WebKit', () => {
    expect(isWebKitEngine(UA.safariMac)).toBe(true);
    expect(isWebKitEngine(UA.safariIphone)).toBe(true);
    expect(isWebKitEngine(UA.chromeIphone)).toBe(true);
  });

  it('Chrome, Edge (también en Android) y Firefox no', () => {
    expect(isWebKitEngine(UA.chromeWindows)).toBe(false);
    expect(isWebKitEngine(UA.edgeWindows)).toBe(false);
    expect(isWebKitEngine(UA.chromeAndroid)).toBe(false);
    expect(isWebKitEngine(UA.firefoxWindows)).toBe(false);
  });
});

describe('parseWebKitTransitionParam', () => {
  it('1 enciende, 0 apaga y lo demás no dice nada', () => {
    expect(parseWebKitTransitionParam('?transicion-webkit=1')).toBe(true);
    expect(parseWebKitTransitionParam('?a=b&transicion-webkit=0')).toBe(false);
    expect(parseWebKitTransitionParam('?transicion-webkit=true')).toBeNull();
    expect(parseWebKitTransitionParam('')).toBeNull();
  });
});
