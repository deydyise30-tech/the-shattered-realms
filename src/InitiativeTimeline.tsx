import type { BattleState } from "./game/combat";

type InitiativeTimelineProps = { battle: BattleState };

/** Read-only view of the current round's initiative queue. */
export function InitiativeTimeline({ battle }: InitiativeTimelineProps) {
  const actors = battle.initiative.flatMap((actor, position) => {
    const unit = (actor.side === "ally" ? battle.allies : battle.enemies)[actor.index];
    if (!unit || unit.hp <= 0) return [];
    const active = position === battle.initiativeIndex && actor.side === battle.activeSide && actor.index === battle.activeIndex;
    return [{ actor, unit, active }];
  });

  return (
    <section className="initiative-timeline" aria-label={`Round ${battle.round} initiative`}>
      <h2 className="initiative-timeline__title">TURN ORDER <span>ROUND {battle.round}</span></h2>
      <ol className="initiative-timeline__list">
        {actors.map(({ actor, unit, active }) => (
          <li key={`${actor.side}-${actor.id}`} className={`initiative-timeline__actor${active ? " is-active" : ""}`} aria-current={active ? "step" : undefined}>
            <span className="initiative-timeline__position" aria-label={`Speed ${actor.speed}`}>SPD {actor.speed}</span>
            <span className="initiative-timeline__name">{unit.name}</span>
            <span className="initiative-timeline__side">{actor.side === "ally" ? "ALLY" : "ENEMY"}</span>
            {active && <span className="initiative-timeline__current" role="status">ACTING</span>}
          </li>
        ))}
      </ol>
    </section>
  );
}
