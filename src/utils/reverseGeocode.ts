/**
 * Performs reverse geocoding via OpenStreetMap Nominatim API
 * to obtain the precise locality, city, or neighborhood name from GPS coordinates.
 */
export async function reverseGeocodeCoordinates(
  lat: number,
  lng: number
): Promise<{ cityName: string; countryName: string; displayName: string } | null> {
  try {
    const url = `https://nominatim.openstreetmap.org/reverse?format=jsonv2&lat=${lat}&lon=${lng}&accept-language=ar`;
    const res = await fetch(url, {
      headers: { 'User-Agent': 'UNS-PrayerApp/1.0' },
      signal: AbortSignal.timeout(6_000),
    });
    if (!res.ok) return null;
    const json = (await res.json()) as {
      display_name?: string;
      address?: {
        city?: string;
        town?: string;
        village?: string;
        suburb?: string;
        neighbourhood?: string;
        state?: string;
        county?: string;
        country?: string;
      };
    };
    const addr = json.address;
    if (!addr) return null;

    const locality =
      addr.city ??
      addr.town ??
      addr.village ??
      addr.suburb ??
      addr.neighbourhood ??
      addr.state ??
      addr.county ??
      '';

    const country = addr.country ?? '';
    const cleanCity = locality.trim();
    const cleanCountry = country.trim();
    if (!cleanCity) return null;

    return {
      cityName: cleanCity,
      countryName: cleanCountry,
      displayName: cleanCountry ? `${cleanCity}، ${cleanCountry}` : cleanCity,
    };
  } catch {
    return null;
  }
}
