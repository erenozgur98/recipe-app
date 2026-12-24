// Checks the Cloudflare Access login token and returns the signed-in email.
// Access adds the token to every request it lets through, in the Cf-Access-Jwt-Assertion header.

export interface AuthEnv {
  /** Like https://your-team.cloudflareaccess.com */
  TEAM_DOMAIN?: string;
  /** The Application Audience (AUD) tag of the Access app. */
  POLICY_AUD?: string;
  /**
   * Only for `wrangler dev`, set in .dev.vars (never uploaded on deploy).
   * NEVER set this in wrangler.jsonc or the Cloudflare dashboard: it skips the Access login check.
   */
  DEV_EMAIL?: string;
}

interface AccessKey {
  kid: string;
  kty: string;
  n: string;
  e: string;
}

const KEY_CACHE_MS = 60 * 60 * 1000;
let cachedKeys: { keys: AccessKey[]; fetchedAt: number } | null = null;

const base64UrlToBytes = (value: string): Uint8Array => {
  const base64 = value.replace(/-/g, '+').replace(/_/g, '/');
  const padded = base64.padEnd(Math.ceil(base64.length / 4) * 4, '=');
  return Uint8Array.from(atob(padded), (char) => char.charCodeAt(0));
};

const decodeJsonPart = (value: string): Record<string, unknown> =>
  JSON.parse(new TextDecoder().decode(base64UrlToBytes(value)));

const getAccessKeys = async (teamDomain: string, forceRefresh: boolean): Promise<AccessKey[]> => {
  if (!forceRefresh && cachedKeys && Date.now() - cachedKeys.fetchedAt < KEY_CACHE_MS) {
    return cachedKeys.keys;
  }
  const response = await fetch(`${teamDomain}/cdn-cgi/access/certs`);
  if (!response.ok) throw new Error(`Could not load Access keys (${response.status})`);
  const body = (await response.json()) as { keys?: AccessKey[] };
  cachedKeys = { keys: body.keys ?? [], fetchedAt: Date.now() };
  return cachedKeys.keys;
};

const findKey = async (teamDomain: string, kid: unknown): Promise<AccessKey | undefined> => {
  const match = (keys: AccessKey[]) => keys.find((key) => key.kid === kid);
  // Access rotates its keys, so look again with fresh keys if the token's key isn't cached.
  return match(await getAccessKeys(teamDomain, false)) ?? match(await getAccessKeys(teamDomain, true));
};

/** The signed-in email in lowercase, or the reason the request has no valid Access token. */
export type AccessCheck = { email: string } | { reason: string };

// The reason is for the Worker logs only. index.ts sends the browser a plain "Not signed in".
export const checkAccess = async (request: Request, env: AuthEnv): Promise<AccessCheck> => {
  // Local runs only. wrangler dev rewrites request URLs to the custom domain, so the hostname can't tell us we're local.
  if (env.DEV_EMAIL) return { email: env.DEV_EMAIL.trim().toLowerCase() };

  if (!env.TEAM_DOMAIN || !env.POLICY_AUD) return { reason: 'TEAM_DOMAIN or POLICY_AUD is not set' };
  const token = request.headers.get('Cf-Access-Jwt-Assertion');
  if (!token) return { reason: 'no token' };
  const teamDomain = env.TEAM_DOMAIN.replace(/\/+$/, '');

  const parts = token.split('.');
  if (parts.length !== 3) return { reason: 'token is not a JWT' };
  const [headerPart, payloadPart, signaturePart] = parts;

  let header: Record<string, unknown>;
  let payload: Record<string, unknown>;
  try {
    header = decodeJsonPart(headerPart);
    payload = decodeJsonPart(payloadPart);
  } catch {
    return { reason: 'could not read token' };
  }
  if (header.alg !== 'RS256') return { reason: `unexpected algorithm: ${String(header.alg)}` };

  let accessKey: AccessKey | undefined;
  try {
    accessKey = await findKey(teamDomain, header.kid);
  } catch (error) {
    return { reason: `could not load Access keys from ${teamDomain}: ${String(error)}` };
  }
  if (!accessKey) return { reason: `no Access key matches the token at ${teamDomain}` };

  try {
    const key = await crypto.subtle.importKey(
      'jwk',
      { kty: accessKey.kty, n: accessKey.n, e: accessKey.e, alg: 'RS256', ext: true },
      { name: 'RSASSA-PKCS1-v1_5', hash: 'SHA-256' },
      false,
      ['verify']
    );
    const signatureOk = await crypto.subtle.verify(
      'RSASSA-PKCS1-v1_5',
      key,
      base64UrlToBytes(signaturePart),
      new TextEncoder().encode(`${headerPart}.${payloadPart}`)
    );
    if (!signatureOk) return { reason: 'bad signature' };
  } catch (error) {
    return { reason: `signature check failed: ${String(error)}` };
  }

  const now = Date.now() / 1000;
  if (typeof payload.exp !== 'number' || payload.exp < now) return { reason: 'token expired' };
  if (typeof payload.nbf === 'number' && payload.nbf > now + 60) return { reason: 'token not valid yet' };
  if (payload.iss !== teamDomain) return { reason: `wrong issuer: token says ${String(payload.iss)}` };
  const audiences = Array.isArray(payload.aud) ? payload.aud : [payload.aud];
  if (!audiences.includes(env.POLICY_AUD)) return { reason: 'wrong audience (AUD tag does not match)' };

  if (typeof payload.email !== 'string' || !payload.email) return { reason: 'token has no email' };
  return { email: payload.email.toLowerCase() };
};
