interface SearchablePlace {
  name: string;
  area?: string;
  road?: string;
  note?: string;
  tags?: string[];
}

/** Search only editorial fields; retain the feed's curated ordering. */
export function searchPlaces<T extends SearchablePlace>(places: readonly T[], query: string): T[] {
  const terms = query.trim().normalize('NFC').toLocaleLowerCase().split(/\s+/).filter(Boolean);
  if (!terms.length) return [...places];
  return places.filter((place) => {
    const text = [place.name, place.area, place.road, place.note, ...(place.tags ?? [])]
      .filter(Boolean).join(' ').normalize('NFC').toLocaleLowerCase();
    return terms.every((term) => text.includes(term));
  });
}
