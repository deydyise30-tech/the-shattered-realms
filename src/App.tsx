import { useEffect, useMemo, useRef, useState } from "react";
import { applyDamage, applyStatus, chooseEnemyActor, chooseEnemyTarget, chooseNextAllyIndex, consumeStun, createBattle, living, resolveBattle, tickStatusEffects, type BattleState } from "./game/combat";
import { createBattleGame } from "./game/PhaserBattle";
import { GAME_VERSION } from "./version";

export default function App() {
  const mountRef = useRef<HTMLDivElement>(null);
  const [battle, setBattle] = useState<BattleState>(() => createBattle());
  const [busy, setBusy] = useState(false);
  const [selectedTargetId, setSelectedTargetId] = useState("");
  const active = battle.allies[battle.activeAlly];
  const targets = useMemo(() => living(battle.enemies), [battle.enemies]);
  const selectedTarget = targets.find((unit) => unit.id === selectedTargetId) ?? targets[0];
  const special = active?.abilities.find((ability) => ability.kind === "active" && ability.id !== "basic-strike");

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

  function playerAction(kind: "strike" | "skill" | "guard") {
    if (battle.turn !== "player" || busy || !active || active.hp <= 0 || targets.length === 0) return;
    const next = { ...battle, allies: [...battle.allies], enemies: [...battle.enemies], log: [...battle.log] };
    const stunResult = consumeStun(active);
    if (stunResult.stunned) {
      next.allies[battle.activeAlly] = stunResult.target;
      next.log.unshift(active.name + " is Stunned and loses this action.");
    } else if (kind === "guard") {
      next.guardNext = true;
      next.log.unshift(active.name + " braces, reducing the next hit.");
    } else if (selectedTarget) {
      const targetIndex = next.enemies.findIndex((enemy) => enemy.id === selectedTarget.id);
      const abilityPower = kind === "skill" ? (special?.power ?? 0) : 0;
      const damage = active.attack + abilityPower;
      next.enemies[targetIndex] = applyDamage(next.enemies[targetIndex], damage);
      const actionName = kind === "skill" ? (special?.name ?? "Special Art") : "strikes";
      next.log.unshift(active.name + (kind === "skill" ? " uses " + actionName : " strikes") + " " + selectedTarget.name + " for " + damage + " damage.");
      if (kind === "skill" && special?.statusEffect && next.enemies[targetIndex].hp > 0) {
        next.enemies[targetIndex] = applyStatus(next.enemies[targetIndex], special.statusEffect);
        next.log.unshift(selectedTarget.name + " is afflicted with " + special.statusEffect.kind.toUpperCase() + ".");
      }
    }

    next.activeAlly = chooseNextAllyIndex(next.allies, battle.activeAlly);
    const nextAlly = next.allies[next.activeAlly];
    if (nextAlly) next.log.unshift("Next ally: " + nextAlly.name + " (SPD " + nextAlly.speed + ").");
    const resolved = resolveBattle(next);
    if (resolved.turn !== "player") {
      setBattle(resolved);
      return;
    }
    next.turn = "enemy";
    setBattle(next);
    setBusy(true);
    window.setTimeout(() => {
      setBattle((current) => {
        if (current.turn !== "enemy") return current;
        const updated = { ...current, allies: [...current.allies], log: [...current.log] };
        const enemy = chooseEnemyActor(current.enemies);
        const enemyStun = enemy ? consumeStun(enemy) : null;
        if (enemy && enemyStun?.stunned) {
          updated.enemies = current.enemies.map((unit) => unit.id === enemy.id ? enemyStun.target : unit);
          updated.log.unshift(enemy.name + " is Stunned and cannot act.");
        }
        const target = chooseEnemyTarget(updated.allies);
        const allyIndex = target ? updated.allies.findIndex((unit) => unit.id === target.id) : -1;
        if (enemy && !enemyStun?.stunned && allyIndex >= 0) {
          const damage = current.guardNext ? Math.max(1, Math.floor(enemy.attack / 2)) : enemy.attack;
          updated.allies[allyIndex] = applyDamage(updated.allies[allyIndex], damage);
          updated.guardNext = false;
          updated.log.unshift(enemy.name + " (SPD " + enemy.speed + ") targets " + updated.allies[allyIndex].name + " for " + damage + " damage.");
        }
        // If the active ally was knocked out during the enemy response, move
        // the command focus to the next living ally so the player can continue.
        if (updated.allies[current.activeAlly]?.hp <= 0) {
          updated.activeAlly = chooseNextAllyIndex(updated.allies, current.activeAlly);
          const replacement = updated.allies[updated.activeAlly];
          if (replacement) updated.log.unshift(replacement.name + " takes over (SPD " + replacement.speed + ").");
        }
        updated.allies = updated.allies.map((unit) => {
          const result = tickStatusEffects(unit);
          updated.log.unshift(...result.messages);
          return result.target;
        });
        updated.enemies = updated.enemies.map((unit) => {
          const result = tickStatusEffects(unit);
          updated.log.unshift(...result.messages);
          return result.target;
        });
        updated.round += 1;
        updated.turn = "player";
        return resolveBattle(updated);
      });
      setBusy(false);
    }, 650);
  }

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
            <div className={`unit-row ${battle.activeAlly === index && battle.turn === "player" ? "selected" : ""} ${unit.hp <= 0 ? "fainted" : ""}`} key={unit.id}>
              <div className="unit-dot" style={{ background: "#" + unit.color.toString(16).padStart(6, "0") }} />
              <div className="unit-info"><b>{unit.name}</b>{unit.statuses.length > 0 && <div className="status-tags">{unit.statuses.map((status) => <span key={status.kind}>{status.kind.toUpperCase()} {status.turnsRemaining}</span>)}</div>}<div className="combat-stats"><span>SPD <strong>{unit.speed}</strong></span><span>ATK <strong>{unit.attack}</strong></span><span>DEF <strong>{unit.defense}</strong></span></div><div className="health-track"><i style={{ width: (unit.hp / unit.maxHp * 100) + "%" }} /></div></div>
              <strong className="hp-value">{unit.hp}/{unit.maxHp}</strong>
            </div>
          ))}
        </div>
        <div className="action-panel">
          <div className="panel-title">BATTLE COMMAND <span>{battle.turn === "player" ? "SELECT ACTION" : battle.turn.toUpperCase()}</span></div>
          {outcome ? <div className="outcome"><h3>{battle.turn === "victory" ? "RIFT CLEARED" : "PARTY DEFEATED"}</h3><p>{battle.turn === "victory" ? "The frontier is quiet… for now." : "Your party needs to regroup."}</p><button className="primary-action" onClick={restart}>PLAY AGAIN</button></div> : <>
            <div className="acting-unit"><span>ACTIVE CREATURE</span><b>{active?.name ?? "—"}</b><small>{battle.turn === "player" ? "Awaiting your command" : "The riftborn are moving…"}</small></div>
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
