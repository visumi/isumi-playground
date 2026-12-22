export interface UpcomingTrip<T> {
  trip: T;
  label: string;
}

// Viagens em andamento ou futuras, da mais próxima à mais distante.
export function upcomingTrips<T extends { startDate: string; endDate: string }>(trips: T[], now = new Date()): UpcomingTrip<T>[] {
  // en-CA dá AAAA-MM-DD no fuso local; toISOString viraria o dia antes da meia-noite.
  const today = now.toLocaleDateString("en-CA");

  return trips
    .filter((trip) => trip.endDate >= today)
    .sort((a, b) => a.startDate.localeCompare(b.startDate))
    .map((trip) => {
      const days = Math.round((Date.parse(trip.startDate) - Date.parse(today)) / 86_400_000);
      const label = days < 0 ? "Em andamento" : days === 0 ? "Começa hoje" : days === 1 ? "Amanhã" : `Em ${days} dias`;
      return { trip, label };
    });
}
