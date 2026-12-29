import { useSyncExternalStore } from 'react';
import { isWaking, subscribe } from '../services/serverStatus';

/** Shown while the free server wakes up, so a slow first visit doesn't look broken. */
export default function ServerNotice() {
  const waking = useSyncExternalStore(subscribe, isWaking);
  return (
    <div role="status">
      {waking ? (
        <div className="toast server-notice">
          <span className="server-notice__dot" aria-hidden="true" />
          Waking up the library. The first visit can take up to a minute.
        </div>
      ) : null}
    </div>
  );
}
