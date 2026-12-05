import { useEffect, useRef } from "react";

export function QrScanner({ onScan }: { onScan: (text: string) => void }) {
  const cb = useRef(onScan); cb.current = onScan;
  useEffect(() => {
    let scanner: { stop: () => Promise<void>; clear: () => void } | null = null; let stopped = false;
    import("html5-qrcode").then(({ Html5Qrcode }) => {
      if (stopped) return;
      const s = new Html5Qrcode("qr-reader"); scanner = s;
      s.start({ facingMode: "environment" }, { fps: 10, qrbox: 220 }, (t) => cb.current(t), () => {}).catch(() => { scanner = null; });
    });
    return () => { stopped = true; scanner?.stop().then(() => scanner?.clear()).catch(() => {}); };
  }, []);
  return <div id="qr-reader" className="overflow-hidden rounded-md bg-muted" />;
}
