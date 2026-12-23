/** Ein Team an einem Tischende, mit den Spielern und den Siegen und Niederlagen aus der Gruppenphase. */
export type Seat = { name: string; players: string; wins: number; losses: number };

/** Was an einem Tisch gerade los ist. `seats[0]` steht am hinteren, `seats[1]` am vorderen Tischende. */
export type TableInfo = {
  n: number;
  /** Läuft gerade ein Spiel? Sonst ist der Tisch frei. */
  playing: boolean;
  /** Um welches Spiel es geht: Gruppenphase, Halbfinale, Finale, Spiel um Platz 3. Ohne Spiel null. */
  title: string | null;
  seats: [Seat | null, Seat | null];
};
