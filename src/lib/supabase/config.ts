export function getSupabaseConfig() {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL?.trim();
  const key = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY?.trim();
  if (!url || !key || key.includes("your-") || key.includes("tu-")) return null;

  try {
    const parsed = new URL(url);
    const isLocal = ["localhost", "127.0.0.1"].includes(parsed.hostname);
    if (parsed.protocol !== "https:" && !(isLocal && parsed.protocol === "http:")) {
      return null;
    }
    return { url, key };
  } catch {
    return null;
  }
}

export function isSupabaseConfigured() {
  return getSupabaseConfig() !== null;
}

/** Never derive email redirect destinations from an untrusted Host header. */
export function getSiteUrl() {
  const value = process.env.NEXT_PUBLIC_SITE_URL;
  if (!value) return process.env.NODE_ENV === "production" ? null : "http://127.0.0.1:3000";

  try {
    const parsed = new URL(value);
    const isLocal = ["localhost", "127.0.0.1"].includes(parsed.hostname);
    if (parsed.protocol !== "https:" && !(isLocal && parsed.protocol === "http:")) {
      return null;
    }
    return parsed.origin;
  } catch {
    return null;
  }
}
