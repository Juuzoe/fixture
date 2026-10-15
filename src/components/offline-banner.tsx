"use client";

import { useEffect, useState } from "react";
import { Notice } from "./feedback";

/** Tier one offline handling: say so, and say what will not save. `navigator.onLine === false` is reliable; `true` is only a hypothesis. */
export function OfflineBanner() {
  const [offline, setOffline] = useState(false);
  useEffect(() => {
    const update = () => setOffline(!navigator.onLine);
    update();
    window.addEventListener("online", update);
    window.addEventListener("offline", update);
    return () => {
      window.removeEventListener("online", update);
      window.removeEventListener("offline", update);
    };
  }, []);
  if (!offline) return null;
  return (
    <div className="gutter mx-auto w-full max-w-6xl pt-4">
      <Notice tone="warn" title="You are offline.">
        Pages you have open still read, but nothing you submit will save until the connection is back. Nothing has been lost.
      </Notice>
    </div>
  );
}
