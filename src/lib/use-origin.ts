import { useEffect, useState } from "react";

/** Site origin for QR links; a stable fallback during SSR avoids hydration mismatches. */
export function useOrigin() {
  const [origin, setOrigin] = useState("https://cocotrace.id");
  useEffect(() => setOrigin(window.location.origin), []);
  return origin;
}
