import { cn } from "@/lib/utils"

type BadgeTeam = { name: string; colorHex: string | null; logoUrl: string | null }

export function TeamBadge({ team, className }: { team: BadgeTeam; className?: string }) {
  return (
    <span className={cn("inline-flex items-center gap-1.5", className)}>
      {team.logoUrl ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img
          src={team.logoUrl}
          alt=""
          className="size-4 shrink-0 rounded-full object-cover"
        />
      ) : (
        <span
          className="size-2.5 shrink-0 rounded-full"
          style={{ backgroundColor: team.colorHex ?? "#999" }}
        />
      )}
      {team.name}
    </span>
  )
}
