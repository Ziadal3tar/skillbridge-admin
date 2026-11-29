import { writeFileSync } from 'node:fs';

const input = process.env.API_BASE_URL || 'http://localhost:3000/api';
const url = new URL(input);
if (!['https:', 'http:'].includes(url.protocol) || url.username || url.password || url.search || url.hash) {
  throw new Error('API_BASE_URL must be an absolute HTTP(S) URL without credentials, query or fragment.');
}
if (process.argv.includes('--pages') && (!process.env.API_BASE_URL || url.protocol !== 'https:' || !url.pathname.replace(/\/+$/, '').endsWith('/api'))) {
  throw new Error('Pages requires a public HTTPS API_BASE_URL ending in /api.');
}
const apiBaseUrl = url.href.replace(/\/+$/, '');
writeFileSync(new URL('../src/environments/api-base.generated.ts', import.meta.url),
  'export const apiBaseUrl = ' + JSON.stringify(apiBaseUrl) + ';\n');
