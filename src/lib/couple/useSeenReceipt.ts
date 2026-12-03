import { useEffect, useRef } from "react";
import type { RefObject } from "react";
import { useCouple } from "./context";
import type { CoupleMessage } from "./context";

export function useSeenReceipt(elementRef: RefObject<HTMLElement | null>, message: CoupleMessage, own: boolean) {
  const { readOnly, markMessageSeen } = useCouple();
  const acknowledgedRef = useRef("");
  const inFlightRef = useRef("");

  useEffect(() => {
    const element = elementRef.current;
    if (!element || own || readOnly || message.deleted_at || message.read_at !== null || !("IntersectionObserver" in window)) return;
    const version = `${message.id}:${message.edited_at ?? message.created_at}`;
    let active = true;
    let visible = false;
    let timer: number | undefined;
    const foreground = () => active && visible && !document.hidden && document.hasFocus() && navigator.onLine;
    const check = () => {
      window.clearTimeout(timer);
      if (!foreground() || acknowledgedRef.current === version || inFlightRef.current === version) return;
      timer = window.setTimeout(() => {
        if (!foreground()) return;
        inFlightRef.current = version;
        void markMessageSeen(message).then(() => { acknowledgedRef.current = version; }).catch(() => {}).finally(() => { if (inFlightRef.current === version) inFlightRef.current = ""; });
      }, 700);
    };
    const observer = new IntersectionObserver(([entry]) => {
      visible = entry.isIntersecting && entry.intersectionRect.height >= Math.min(80, entry.boundingClientRect.height * 0.5);
      check();
    }, { rootMargin: "0px 0px -96px 0px", threshold: [0, 0.1, 0.25, 0.5, 0.75, 1] });
    observer.observe(element);
    document.addEventListener("visibilitychange", check);
    window.addEventListener("focus", check);
    window.addEventListener("blur", check);
    window.addEventListener("pagehide", check);
    return () => {
      active = false;
      window.clearTimeout(timer);
      observer.disconnect();
      document.removeEventListener("visibilitychange", check);
      window.removeEventListener("focus", check);
      window.removeEventListener("blur", check);
      window.removeEventListener("pagehide", check);
    };
  }, [elementRef, message, own, readOnly, markMessageSeen]);
}
