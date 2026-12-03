import { createClient } from "@supabase/supabase-js";
import { authStorageKey } from "./offline";
import { fetchWithTimeout } from "./connection";

const url = import.meta.env.VITE_SUPABASE_URL;
const key = import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY;

export const usesBackendRelay = !!url &&
  new URL(url).origin === "https://qioqmkksilaxxdmeenpj.supabase.co" &&
  import.meta.env.PROD &&
  import.meta.env.VITE_SUPABASE_RELAY !== "false" &&
  !["localhost", "127.0.0.1", "[::1]"].includes(window.location.hostname);

const clientUrl = usesBackendRelay ? new URL("/backend", window.location.origin).href : url;

export const supabase = clientUrl && key ? createClient(clientUrl, key, { auth: { storageKey: authStorageKey }, global: { fetch: fetchWithTimeout } }) : null;
