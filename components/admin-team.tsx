import type { Team } from "@/lib/tournament";

/**
 * Teamname mit den beiden Spielern darunter. Ohne Team (Spiel noch nicht festgelegt) steht der
 * Platzhalter in Grau, zum Beispiel „Sieger Halbfinale 1“.
 */
export function TeamLabel({
  team,
  fallback = "offen",
  dim = false,
  className = "",
}: {
  team?: Team | null;
  fallback?: string;
  dim?: boolean;
  className?: string;
}) {
  if (!team) return <span className={`block break-words text-muted ${className}`}>{fallback}</span>;
  return (
    <span className={`block break-words ${className}`}>
      <span className={dim ? "font-medium text-muted" : "font-bold"}>{team.name}</span>
      <span className="block text-[13px] font-normal leading-4 text-muted">
        {team.player1} · {team.player2}
      </span>
    </span>
  );
}
