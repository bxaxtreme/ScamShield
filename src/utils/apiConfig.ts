declare global {
  interface Window {
    SCAMSHIELD_CONFIG?: {
      API_BASE_URL?: string;
    };
    gsap?: {
      registerPlugin: (...plugins: unknown[]) => void;
      to: (target: unknown, vars: Record<string, unknown>) => unknown;
      fromTo: (
        target: unknown,
        fromVars: Record<string, unknown>,
        toVars: Record<string, unknown>
      ) => unknown;
      context: (fn: () => void, scope?: unknown) => { revert: () => void };
    };
    ScrollTrigger?: {
      create: (vars: Record<string, unknown>) => { kill: () => void };
      refresh: () => void;
    };
  }
}

const PLACEHOLDER_URL = 'https://YOUR-BACKEND-URL';

/**
 * Resolves the ScamShield backend API URL from window.SCAMSHIELD_CONFIG.API_BASE_URL.
 * Falls back cleanly to same-origin ('') when running locally or inside AI Studio preview.
 */
export function resolveAnalyzeEndpoint(): {
  endpoint: string;
  needsBackendConfig: boolean;
} {
  const configured = (window.SCAMSHIELD_CONFIG?.API_BASE_URL ?? '').trim();
  const host = window.location.hostname;
  const isLocalOrPreview =
    host === 'localhost' ||
    host === '127.0.0.1' ||
    host.endsWith('.run.app');

  if (!configured || configured === PLACEHOLDER_URL) {
    if (isLocalOrPreview) {
      return { endpoint: './api/analyze', needsBackendConfig: false };
    }
    return { endpoint: '', needsBackendConfig: true };
  }

  return {
    endpoint: `${configured.replace(/\/+$/, '')}/api/analyze`,
    needsBackendConfig: false,
  };
}
