import { strFromU8, strToU8, unzlibSync, zlibSync } from './vendor/fflate.js';

const ZIP_LINK_PREFIX = 'z1';
const ZIP_WARNING_THRESHOLD = 2000;

export function encodeSceneZipPayload(text) {
  const compressed = zlibSync(strToU8(String(text || '')), { level: 9, mem: 12 });
  return bytesToBase64Url(compressed);
}

export function decodeSceneZipPayload(payload) {
  const bytes = base64UrlToBytes(String(payload || ''));
  return strFromU8(unzlibSync(bytes));
}

export function buildSceneZipUrl(origin, yaml) {
  const url = new URL('/scene', origin);
  url.searchParams.set(ZIP_LINK_PREFIX, encodeSceneZipPayload(yaml));
  return url.toString();
}

export function readSceneZipFromUrl(urlLike) {
  const url = urlLike instanceof URL ? urlLike : new URL(urlLike);
  const payload = url.searchParams.get(ZIP_LINK_PREFIX);
  if (!payload) return null;
  return decodeSceneZipPayload(payload);
}

export function zipLinkWarning(url) {
  return String(url || '').length > ZIP_WARNING_THRESHOLD
    ? 'ZIP link may not work because the scene is too large for a reliable URL.'
    : '';
}

function bytesToBase64Url(bytes) {
  let binary = '';
  const chunkSize = 0x8000;
  for (let index = 0; index < bytes.length; index += chunkSize) {
    const chunk = bytes.subarray(index, index + chunkSize);
    binary += String.fromCharCode(...chunk);
  }
  return btoa(binary).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/g, '');
}

function base64UrlToBytes(value) {
  const base64 = String(value || '').replace(/-/g, '+').replace(/_/g, '/');
  const padded = base64 + '='.repeat((4 - (base64.length % 4 || 4)) % 4);
  const binary = atob(padded);
  const bytes = new Uint8Array(binary.length);
  for (let index = 0; index < binary.length; index += 1) bytes[index] = binary.charCodeAt(index);
  return bytes;
}
