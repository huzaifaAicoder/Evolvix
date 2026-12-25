function toHex(bytes) {
  return Array.from(bytes).map((b) => b.toString(16).padStart(2, '0')).join('');
}

async function consumeBucket(db, bucketKey, windowSeconds) {
  const nextResetIso = new Date(Date.now() + windowSeconds * 1000).toISOString();
  const result = await db.query(
    `INSERT INTO rate_limits (bucket_key, hits, reset_at)
     VALUES ($1, 1, $2::timestamp)
     ON CONFLICT (bucket_key) DO UPDATE SET
       hits = CASE WHEN rate_limits.reset_at <= now() THEN 1 ELSE rate_limits.hits + 1 END,
       reset_at = CASE WHEN rate_limits.reset_at <= now() THEN EXCLUDED.reset_at ELSE rate_limits.reset_at END
     RETURNING hits, reset_at`,
    [bucketKey, nextResetIso]
  );
  const row = result.rows && result.rows[0];
  if (!row) throw new Error('Rate-limit storage returned no result; refusing request.');
  const resetMs = new Date(row.reset_at).getTime();
  return {
    hits: Number(row.hits || 1),
    resetMs,
    retryAfterSec: Math.max(1, Math.ceil((resetMs - Date.now()) / 1000)),
  };
}

/**
 * Identity-based fixed-window limiter. Never trusts X-Forwarded-For or
 * X-Real-IP because clients can forge them unless the edge explicitly
 * overwrites those headers. Identity values are SHA-256 hashed before storage.
 * A second project-wide bucket limits distributed identity rotation.
 */
export async function enforceRateLimit(db, req, res, {
  scope, max, windowSeconds, identity, globalMax = Math.max(max * 20, 100),
}) {
  try {
    const normalizedIdentity = String(identity || 'anonymous').trim().toLowerCase().slice(0, 320) || 'anonymous';
    const identityDigest = await crypto.subtle.digest(
      'SHA-256',
      new TextEncoder().encode(`${scope}:identity:${normalizedIdentity}`)
    );
    const identityKey = `${scope}:id:${toHex(new Uint8Array(identityDigest))}`;
    const [identityBucket, globalBucket] = await Promise.all([
      consumeBucket(db, identityKey, windowSeconds),
      consumeBucket(db, `${scope}:global`, windowSeconds),
    ]);

    const identityBlocked = identityBucket.hits > max;
    const globalBlocked = globalBucket.hits > globalMax;
    const blocked = identityBlocked || globalBlocked;
    const retryAfterSec = Math.max(
      identityBlocked ? identityBucket.retryAfterSec : 0,
      globalBlocked ? globalBucket.retryAfterSec : 0,
      1
    );
    const remaining = Math.max(
      0,
      Math.min(max - identityBucket.hits, globalMax - globalBucket.hits)
    );

    if (res && typeof res.setHeader === 'function') {
      res.setHeader('X-RateLimit-Limit', String(max));
      res.setHeader('X-RateLimit-Remaining', String(remaining));
      res.setHeader('X-RateLimit-Reset', String(Math.ceil(Math.max(identityBucket.resetMs, globalBucket.resetMs) / 1000)));
    }

    if (blocked) {
      if (res && typeof res.setHeader === 'function') res.setHeader('Retry-After', String(retryAfterSec));
      res.status(429).json({
        error: `Too many requests. Please wait ${retryAfterSec}s before trying again.`,
        retryAfter: retryAfterSec,
      });
      return false;
    }
    return true;
  } catch (err) {
    console.error('Rate limiter unavailable; request blocked:', err && err.message ? err.message : 'error');
    if (res && typeof res.status === 'function') {
      res.status(503).json({ error: 'Security protection is temporarily unavailable. Please try again shortly.' });
    }
    return false;
  }
}
