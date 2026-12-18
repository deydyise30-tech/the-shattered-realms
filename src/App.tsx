import { useEffect, useMemo, useRef, useState } from "react";
import { applyDamage, applyStatus, chooseEnemyTarget, consumeStun, createBattle, living, receiveAttack, resolveBattle, tickStatusEffects, type BattleState } from "./game/combat";
import { buildInitiative, findNextInitiative } from "./game/initiative";
import { createBattleGame } from "./game/PhaserBattle";
import { GAME_VERSION } from "./version";

export default function App() {
  const mountRef = useRef<HTMLDivElement>(null);
  const [battle, setBattle] = useState<BattleState>(() => createBattle());
  const [busy, setBusy] = useState(false);
  const [selectedTargetId, setSelectedTargetId] = useState("");
  const active = battle.activeSide === "ally" ? battle.allies[battle.activeIndex] : battle.enemies[battle.activeIndex];
  const targets = useMemo(() => living(battle.enemies), [battle.enemies]);
  const selectedTarget = targets.find((unit) => unit.id === selectedTargetId) ?? targets[0];
  const special = battle.activeSide === "ally" ? active?.abilities.find((ability) => ability.kind === "active" && ability.id !== "basic-strike") : undefined;

  useEffect(() => {
    if (!mountRef.current) return;
    const game = createBattleGame(mountRef.current);
    return () => game.destroy(true);
  }, []);

  useEffect(() => {
    window.dispatchEvent(new CustomEvent("battle:update", { detail: battle }));
  }, [battle]);

  useEffect(() => {
    if (!targets.some((target) => target.id === selectedTargetId)) {
      setSelectedTargetId(targets[0]?.id ?? "");
    }
  }, [targets, selectedTargetId]);

  function advanceTurn(state: BattleState): BattleState {
    const resolved = resolveBattle(state);
    if (resolved.turn === "victory" || resolved.turn === "defeat") return resolved;
    const next = findNextInitiative(state.initiative, state.initiativeIndex, state.allies, state.enemies);
    if (!next) return { ...state, turn: "defeat" };
    const updated = { ...state, activeSide: next.actor.side, activeIndex: next.actor.index, initiativeIndex: next.index };
    if (next.actor.side === "ally") updated.activeAlly = next.actor.index;
    if (next.newRound) {
      updated.round += 1;
      updated.initiative = buildInitiative(updated.allies, updated.enemies);
      const first = updated.initiative[0];
      if (!first) return resolveBattle(updated);
      updated.activeSide = first.side;
      updated.activeIndex = first.index;
      updated.initiativeIndex = 0;
      if (first.side === "ally") updated.activeAlly = first.index;
      updated.log.unshift("ROUND " + updated.round + " begins. Initiative resets by Speed.");
      updated.allies = updated.allies.map((unit) => { const r = tickStatusEffects(unit); updated.log.unshift(...r.messages); return r.target; });
      updated.enemies = updated.enemies.map((unit) => { const r = tickStatusEffects(unit); updated.log.unshift(...r.messages); return r.target; });
    }
    updated.turn = updated.activeSide === "ally" ? "player" : "enemy";
    return resolveBattle(updated);
  }

  function playerAction(kind: "strike" | "skill" | "guard") {
    if (battle.turn !== "player" || battle.activeSide !== "ally" || busy || battle.activeSide !== "ally" || !active || active.hp <= 0 || targets.length === 0) return;
    const next = { ...battle, allies: [...battle.allies], enemies: [...battle.enemies], log: [...battle.log] };
    const actor = next.allies[battle.activeIndex];
    const stunned = consumeStun(actor);
    if (stunned.stunned) {
      next.allies[battle.activeIndex] = stunned.target;
      next.log.unshift(actor.name + " is Stunned and loses this action.");
    } else if (kind === "guard") {
      next.allies[battle.activeIndex] = { ...actor, guarding: true };
      next.log.unshift(actor.name + " braces. Defense is reinforced against the next hit.");
    } else if (selectedTarget) {
      const targetIndex = next.enemies.findIndex((enemy) => enemy.id === selectedTarget.id);
      const power = kind === "skill" ? (special?.power ?? 0) : 0;
      const damage = actor.attack + power;
      next.enemies[targetIndex] = applyDamage(next.enemies[targetIndex], damage);
      next.log.unshift(actor.name + (kind === "skill" ? " uses " + (special?.name ?? "Special Art") : " strikes") + " " + selectedTarget.name + " for " + damage + " damage.");
      if (kind === "skill" && special?.statusEffect && next.enemies[targetIndex].hp > 0) {
        next.enemies[targetIndex] = applyStatus(next.enemies[targetIndex], special.statusEffect);
        next.log.unshift(selectedTarget.name + " is afflicted with " + special.statusEffect.kind.toUpperCase() + ".");
      }
    }
    setBattle(advanceTurn(next));
  }

  useEffect(() => {
    if (battle.turn !== "enemy" || battle.activeSide !== "enemy") return;
    const timer = window.setTimeout(() => {
      setBattle((current) => {
        if (current.turn !== "enemy" || current.activeSide !== "enemy") return current;
        const updated = { ...current, allies: [...current.allies], enemies: [...current.enemies], log: [...current.log] };
        const enemy = updated.enemies[current.activeIndex];
        const stunned = enemy ? consumeStun(enemy) : null;
        if (enemy && stunned?.stunned) {
          updated.enemies[current.activeIndex] = stunned.target;
          updated.log.unshift(enemy.name + " is Stunned and loses this action.");
        } else if (enemy) {
          const target = chooseEnemyTarget(updated.allies);
          const targetIndex = target ? updated.allies.findIndex((unit) => unit.id === target.id) : -1;
          if (targetIndex >= 0) {
            const hit = receiveAttack(updated.allies[targetIndex], enemy.attack);
            updated.allies[targetIndex] = hit.target;
            updated.log.unshift(enemy.name + " (SPD " + enemy.speed + ") targets " + updated.allies[targetIndex].name + " for " + hit.damage + " damage" + (hit.guarded ? " (Guarded)" : "") + ".");
          }
        }
        return advanceTurn(updated);
      });
    }, 650);
    return () => window.clearTimeout(timer);
  }, [battle]);

  function restart() {
    setBusy(false);
    setSelectedTargetId("");
    setBattle(createBattle());
  }

  const outcome = battle.turn === "victory" || battle.turn === "defeat";

  return (
    <main className="app-shell">
      <header className="topbar">
        <div className="brand-mark">SR</div>
        <div><div className="eyebrow">A CREATURE-COLLECTING RPG</div><h1>THE SHATTERED REALMS</h1></div>
        <div className="version">PROTOTYPE <b>v{GAME_VERSION}</b></div>
      </header>
      <section className="battle-heading">
        <div><span className="eyebrow">FIELD ENCOUNTER</span><h2>The Rift Frontier</h2><p>Three allies. Three riftborn. One turn at a time.</p></div>
        <div className="round-chip">ROUND <strong>{battle.round}</strong></div>
      </section>
      <section className="battle-frame"><div className="phaser-mount" ref={mountRef} /></section>
      <section className="battle-layout">
        <div className="party-panel">
          <div className="panel-title">YOUR PARTY <span>{living(battle.allies).length}/3 ACTIVE</span></div>
          {battle.allies.map((unit, index) => (
            <div className={`unit-row ${battle.activeSide === "ally" && battle.activeIndex === index && battle.turn === "player" ? "selected" : ""} ${unit.hp <= 0 ? "fainted" : ""}`} key={unit.id}>
              <div className="unit-dot" style={{ background: "#" + unit.color.toString(16).padStart(6, "0") }} />
              <div className="unit-info"><b>{unit.name}</b>{(unit.statuses.length > 0 || unit.guarding) && <div className="status-tags">{unit.guarding && <span>GUARD</span>}{unit.statuses.map((status) => <span key={status.kind}>{status.kind.toUpperCase()} {status.turnsRemaining}</span>)}</div>}<div className="combat-stats"><span>SPD <strong>{unit.speed}</strong></span><span>ATK <strong>{unit.attack}</strong></span><span>DEF <strong>{unit.defense}</strong></span></div><div className="health-track"><i style={{ width: (unit.hp / unit.maxHp * 100) + "%" }} /></div></div>
              <strong className="hp-value">{unit.hp}/{unit.maxHp}</strong>
            </div>
          ))}
        </div>
        <div className="action-panel">
          <div className="panel-title">BATTLE COMMAND <span>{battle.turn === "player" ? "SELECT ACTION" : battle.turn.toUpperCase()}</span></div>
          {outcome ? <div className="outcome"><h3>{battle.turn === "victory" ? "RIFT CLEARED" : "PARTY DEFEATED"}</h3><p>{battle.turn === "victory" ? "The frontier is quiet… for now." : "Your party needs to regroup."}</p><button className="primary-action" onClick={restart}>PLAY AGAIN</button></div> : <>
            <div className="acting-unit"><span>ACTIVE CREATURE</span><b>{active?.name ?? "—"}</b><small>{battle.activeSide === "ally" ? "Awaiting your command" : "Enemy turn — " + active?.name}</small></div>
            <div className="target-picker">
              <span className="eyebrow">CHOOSE TARGET</span>
              <div className="target-list">
                {targets.map((target) => <button key={target.id} className={selectedTarget?.id === target.id ? "target-selected" : ""} onClick={() => setSelectedTargetId(target.id)} disabled={battle.turn !== "player" || busy}>{target.name}<small>{target.hp}/{target.maxHp} HP</small></button>)}
              </div>
            </div>
            <div className="action-buttons">
              <button onClick={() => playerAction("strike")} disabled={battle.turn !== "player" || busy || !active || active.hp <= 0 || !selectedTarget}>⚔ STRIKE <small>Basic attack</small></button>
              <button onClick={() => playerAction("skill")} disabled={battle.turn !== "player" || busy || !active || active.hp <= 0 || !selectedTarget}>✦ {special?.name?.toUpperCase() ?? "SPECIAL"} <small>{special ? `Power +${special.power}` : "Heavy damage"}</small></button>
              <button onClick={() => playerAction("guard")} disabled={battle.turn !== "player" || busy || !active || active.hp <= 0}>⬡ GUARD <small>Brace for impact</small></button>
            </div>
            {special && <p className="ability-description">{special.description}</p>}
          </>}
        </div>
        <div className="log-panel">
          <div className="panel-title">BATTLE LOG <span>LIVE</span></div>
          <div className="log-list">{battle.log.slice(0, 7).map((line, index) => <p key={index}>{line}</p>)}</div>
        </div>
      </section>
      <footer>VERSION {GAME_VERSION} · COMBAT PROTOTYPE <span>WORLD & CREATURE NAMES ARE PLACEHOLDERS</span></footer>
    </main>
  );
}
