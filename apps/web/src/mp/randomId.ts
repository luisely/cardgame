/**
 * Random hex id, used for both room ids and the anonymous player id.
 *
 * `crypto.randomUUID` is deliberately avoided: it only exists in a secure context, so it is
 * missing when the app is served over a LAN address (`http://10.1.1.112:5173`) rather than
 * localhost — which is exactly how you open it on a phone during dev. Calling it there threw
 * and took the whole room screen down with it. `crypto.getRandomValues` has no such limit.
 */
export function randomId(bytes: number): string {
  const buffer = new Uint8Array(bytes)
  crypto.getRandomValues(buffer)
  return Array.from(buffer, (byte) => byte.toString(16).padStart(2, '0')).join('')
}
