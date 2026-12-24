import { IS_SUPABASE_CONFIGURED } from './config';
import { createLocalBackend } from './localBackend';
import { createSupabaseBackend } from './supabaseBackend';
import type { SiteBackend } from './types';

let cached: SiteBackend | null = null;

export function getBackend(): SiteBackend {
  if (!cached) {
    cached = IS_SUPABASE_CONFIGURED ? createSupabaseBackend() : createLocalBackend();
  }
  return cached;
}

export { IS_SUPABASE_CONFIGURED };
