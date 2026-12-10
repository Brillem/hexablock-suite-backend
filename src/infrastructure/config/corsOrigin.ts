export type CorsOriginConfig = '*' | readonly string[];

export function parseCorsOrigin(value: string): CorsOriginConfig {
  const trimmed = value.trim();
  if (trimmed === '' || trimmed === '*') {
    return '*';
  }

  const origins = trimmed
    .split(',')
    .map((origin) => origin.trim())
    .filter((origin) => origin.length > 0);

  if (origins.length === 0 || origins.includes('*')) {
    return '*';
  }

  return origins;
}
