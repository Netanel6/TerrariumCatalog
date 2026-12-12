'use client';
import { useEffect, useState } from 'react';
import { Button } from '@/core/designsystem/Button';
import type { ErrorCode } from '@/core/result/AppResult';
import type { Failure } from '../list/CatalogModel';
const messages: Record<ErrorCode, string> = {
  NETWORK: 'We could not connect. Check your connection and try again.',
  TIMEOUT: 'This is taking longer than expected. Please try again.',
  SERVER: 'The collection is temporarily unavailable. Please try again.',
  RATE_LIMITED: 'Please wait a moment before trying again.',
  UNAUTHORIZED: 'This collection requires access that is not available here.',
  FORBIDDEN: 'You do not have access to this collection.',
  NOT_FOUND: 'The collection service could not be found.',
  BAD_REQUEST: 'The collection could not be requested.',
  DECODING: 'We received an unexpected response. Please come back later.',
  UNKNOWN: 'Something unexpected happened. Please come back later.',
};
export function CatalogFailure({
  problem,
  onRetry,
}: {
  problem: Failure;
  onRetry: () => void;
}) {
  // Initial zero keeps SSR/hydration markup identical. Time advances only after mount.
  const [now, setNow] = useState(0);
  const retryAt = problem.retryAt;
  useEffect(() => {
    // No timer unless the server asked us to wait. One timer fires at retryAt.
    if (retryAt <= 0) return;
    let timer: ReturnType<typeof setTimeout> | undefined;
    const arm = () => {
      const remaining = retryAt - Date.now();
      if (remaining <= 0) {
        setNow(Date.now());
        return;
      }
      // Re-arm if a timer fires marginally early, so the button cannot stay disabled.
      timer = setTimeout(arm, remaining);
    };
    arm();
    return () => clearTimeout(timer);
  }, [retryAt]);
  const waiting = retryAt > 0 && now < retryAt;
  return (
    <div role="alert" className="failure">
      <p>{messages[problem.error.code]}</p>
      <Button onClick={onRetry} disabled={waiting}>
        {waiting ? 'Try again shortly' : 'Try again'}
      </Button>
    </div>
  );
}
