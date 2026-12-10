import type { RequestHandler } from 'express';
import { parseCorsOrigin, type CorsOriginConfig } from '../../config/corsOrigin.js';

const ALLOWED_METHODS = 'GET, POST, PUT, DELETE, OPTIONS';
const ALLOWED_HEADERS = 'Content-Type, Authorization';

function normalizeOrigins(allowedOrigins: string | readonly string[]): CorsOriginConfig {
  if (typeof allowedOrigins === 'string') {
    return parseCorsOrigin(allowedOrigins);
  }
  const cleaned = allowedOrigins
    .map((origin) => origin.trim())
    .filter((origin) => origin.length > 0);
  if (cleaned.length === 0 || cleaned.includes('*')) {
    return '*';
  }
  return cleaned;
}

export function createCorsMiddleware(
  allowedOrigins: string | readonly string[] = '*',
): RequestHandler {
  const originPolicy = normalizeOrigins(allowedOrigins);

  return (request, response, next) => {
    const requestOrigin = request.headers.origin;
    let isAllowed = false;

    if (originPolicy === '*') {
      response.setHeader('Access-Control-Allow-Origin', '*');
      isAllowed = true;
    } else {
      response.append('Vary', 'Origin');
      if (typeof requestOrigin === 'string' && originPolicy.includes(requestOrigin)) {
        response.setHeader('Access-Control-Allow-Origin', requestOrigin);
        isAllowed = true;
      }
    }

    if (request.method === 'OPTIONS') {
      if (isAllowed) {
        response.setHeader('Access-Control-Allow-Methods', ALLOWED_METHODS);
        response.setHeader('Access-Control-Allow-Headers', ALLOWED_HEADERS);
      }
      response.status(204).end();
      return;
    }

    next();
  };
}
