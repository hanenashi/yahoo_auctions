import { createHash } from 'node:crypto';
export * from '../extension/lib/plan.js';
export const digest = value => createHash('sha256').update(JSON.stringify(value)).digest('hex');
