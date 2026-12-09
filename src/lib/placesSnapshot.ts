const SNAPSHOT_ID = 'nh-places-snapshot';
let initialValue: unknown = null;

export function parsePlacesSnapshot(text: string | null): unknown {
  if (!text || text.length > 1_000_000) return null;
  try { return JSON.parse(text); } catch { return null; }
}

// JSON data is embedded as a non-executable script. Escape '<' so a place
// name containing '</script>' can never terminate the data element.
export function serializePlacesSnapshot(value: unknown): string {
  return JSON.stringify(value).replace(/</g, '\\u003c').replace(/\u2028/g, '\\u2028').replace(/\u2029/g, '\\u2029');
}

export function capturePlacesSnapshot(doc: { getElementById(id: string): { textContent: string | null } | null }): void {
  initialValue = parsePlacesSnapshot(doc.getElementById(SNAPSHOT_ID)?.textContent ?? null);
}

export function initialPlacesSnapshot(): unknown { return initialValue; }
