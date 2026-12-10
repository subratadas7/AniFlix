import { ENGINE_SECURITY_LIMITS, RequestValidator } from '@/services/engine/RequestValidator';
import type { ProviderRecord } from '@/types/providerEngine';

export const PROVIDER_SECURITY_POLICY = ENGINE_SECURITY_LIMITS;

const FORBIDDEN_PATH_SEGMENTS = new Set(['__proto__', 'constructor', 'prototype']);

export function validateProviderUrl(rawUrl: string) {
  return RequestValidator.validateUrl(rawUrl);
}

export function validateHttpMethod(method: string) {
  return RequestValidator.validateMethod(method);
}

export function validateProviderConfiguration(provider: ProviderRecord) {
  return RequestValidator.validateProviderConfig(provider);
}

/**
 * Pure declarative dot-path property accessor (no eval, no Function, prototype-pollution safe).
 */
export function safeGetByPath(source: unknown, path: string): unknown {
  if (!source || typeof source !== 'object') return undefined;
  const trimmed = path.trim();
  if (!trimmed || trimmed === '$') return source;

  const segments = trimmed.split('.').map((s) => s.trim()).filter(Boolean);
  let current: unknown = source;

  for (const segment of segments) {
    if (FORBIDDEN_PATH_SEGMENTS.has(segment)) {
      return undefined;
    }
    if (current === null || typeof current !== 'object') {
      return undefined;
    }
    if (!Object.prototype.hasOwnProperty.call(current, segment)) {
      return undefined;
    }
    current = (current as Record<string, unknown>)[segment];
  }

  return current;
}

export function redactSecretHint(secret: string): string {
  const trimmed = secret.trim();
  if (trimmed.length <= 4) return '••••';
  return `••••${trimmed.slice(-4)}`;
}

export function redactSecretsFromMessage(message: string, secrets: string[]): string {
  let out = message;
  for (const sec of secrets) {
    const trimmed = sec.trim();
    if (trimmed.length >= 4) {
      out = out.split(trimmed).join('[REDACTED]');
    }
  }
  return out;
}
