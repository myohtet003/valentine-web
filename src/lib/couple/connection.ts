export async function fetchWithTimeout(input: RequestInfo | URL, init?: RequestInit): Promise<Response> {
  const controller = new AbortController();
  const inheritedSignal = init?.signal ?? (input instanceof Request ? input.signal : undefined);
  const abort = () => controller.abort();
  if (inheritedSignal?.aborted) controller.abort();
  inheritedSignal?.addEventListener("abort", abort, { once: true });
  const timer = window.setTimeout(abort, 10000);
  try { return await fetch(input, { ...init, signal: controller.signal }); }
  finally { window.clearTimeout(timer); inheritedSignal?.removeEventListener("abort", abort); }
}

export async function withConnectionDeadline<Value>(operation: (signal: AbortSignal) => Promise<Value>): Promise<Value> {
  const controller = new AbortController();
  let timer: number | undefined;
  try {
    return await Promise.race([
      operation(controller.signal),
      new Promise<never>((_, reject) => {
        timer = window.setTimeout(() => {
          controller.abort();
          reject(new Error("Our shared space isn’t reachable. Check your connection or VPN, then retry."));
        }, 10000);
      }),
    ]);
  } finally { window.clearTimeout(timer); }
}
