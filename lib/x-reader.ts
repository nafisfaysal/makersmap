type KeyName = "BLIPBIRD_API_KEY" | "TWITTERAPI_IO_KEY";

export function selectReader(read: (name: KeyName) => string | undefined) {
  const key = read("BLIPBIRD_API_KEY")?.trim();
  if (key) return { origin: "https://api.blipbird.com", key };
  const legacy = read("TWITTERAPI_IO_KEY")?.trim();
  return legacy ? { origin: "https://api.twitterapi.io", key: legacy } : null;
}

export function requestReader(
  reader: NonNullable<ReturnType<typeof selectReader>>,
  path: string,
  params: Record<string, string>,
) {
  const url = new URL(reader.origin);
  url.pathname = path;
  for (const [k, v] of Object.entries(params)) if (v !== "") url.searchParams.set(k, v);
  return fetch(url, {
    headers: { "X-API-Key": reader.key },
    signal: AbortSignal.timeout(45_000),
    redirect: "error",
  });
}
