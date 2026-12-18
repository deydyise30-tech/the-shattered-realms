import Phaser from "phaser";
import type { BattleState, Combatant } from "./combat";

const WIDTH = 900;
const HEIGHT = 430;

export class BattleScene extends Phaser.Scene {
  private state?: BattleState;
  private board?: Phaser.GameObjects.Graphics;
  private labels: Phaser.GameObjects.Text[] = [];

  constructor() {
    super("BattleScene");
  }

  create() {
    this.board = this.add.graphics();
    this.scale.resize(WIDTH, HEIGHT);
    this.drawArena();
    window.addEventListener("battle:update", this.onBattleUpdate);
  }

  shutdown() {
    window.removeEventListener("battle:update", this.onBattleUpdate);
  }

  private onBattleUpdate = (event: Event) => {
    this.state = (event as CustomEvent<BattleState>).detail;
    this.renderBattle();
  };

  private drawArena() {
    const g = this.board!;
    g.fillGradientStyle(0x1a2940, 0x1a2940, 0x253b4d, 0x253b4d, 1);
    g.fillRect(0, 0, WIDTH, HEIGHT);
    g.fillStyle(0x344b51, 0.85);
    g.fillEllipse(450, 280, 760, 210);
    g.lineStyle(2, 0x78908b, 0.35);
    g.strokeEllipse(450, 280, 760, 210);
    g.fillStyle(0xd8c28b, 0.12);
    for (let i = 0; i < 16; i++) {
      g.fillCircle(35 + i * 56, 350 + (i % 3) * 12, 2 + (i % 2));
    }
    this.add.text(24, 18, "RIFT FRONTIER  /  ENCOUNTER 01", {
      fontFamily: "monospace", fontSize: "13px", color: "#d7d5c6", letterSpacing: 2
    });
    this.labels.push(this.add.text(24, 390, "YOUR PARTY", {
      fontFamily: "monospace", fontSize: "11px", color: "#9db8aa", letterSpacing: 2
    }));
    this.labels.push(this.add.text(760, 390, "RIFTBORN", {
      fontFamily: "monospace", fontSize: "11px", color: "#c3a5c5", letterSpacing: 2
    }));
  }

  private renderBattle() {
    if (!this.state || !this.board) return;
    this.labels.forEach((label) => label.destroy());
    this.labels = [];
    this.board.clear();
    this.drawArena();
    this.state.allies.forEach((unit, index) => this.drawUnit(unit, 205, 125 + index * 94, false, this.state!.activeSide === "ally" && index === this.state!.activeIndex));
    this.state.enemies.forEach((unit, index) => this.drawUnit(unit, 690, 125 + index * 94, true, this.state!.activeSide === "enemy" && index === this.state!.activeIndex));
    const turnText = this.state.turn === "player" ? "YOUR TURN" : this.state.turn === "enemy" ? "ENEMY TURN" : this.state.turn.toUpperCase();
    this.labels.push(this.add.text(450, 55, turnText, {
      fontFamily: "monospace", fontSize: "14px", color: "#f1dfad", backgroundColor: "#172333",
      padding: { x: 12, y: 7 }
    }).setOrigin(0.5));
  }

  private drawUnit(unit: Combatant, x: number, y: number, enemy: boolean, active: boolean) {
    const g = this.board!;
    const alive = unit.hp > 0;
    const tint = alive ? unit.color : 0x424b53;
    g.fillStyle(active ? 0xf3d58a : 0x101a27, active ? 0.95 : 0.8);
    g.fillRoundedRect(x - 43, y - 37, 86, 74, 12);
    g.fillStyle(tint, alive ? 1 : 0.5);
    if (enemy) {
      g.fillTriangle(x, y - 25, x - 25, y + 22, x + 25, y + 22);
      g.fillCircle(x, y - 8, 13);
    } else {
      g.fillRoundedRect(x - 22, y - 22, 44, 44, 10);
      g.fillCircle(x - 10, y - 7, 4);
      g.fillCircle(x + 10, y - 7, 4);
      g.fillRect(x - 12, y + 8, 24, 5);
    }
    g.fillStyle(0x17202b, 1);
    g.fillRoundedRect(x - 34, y + 28, 68, 6, 3);
    g.fillStyle(unit.hp > unit.maxHp * 0.3 ? 0x80c58c : 0xd66c62, 1);
    g.fillRoundedRect(x - 34, y + 28, 68 * (unit.hp / unit.maxHp), 6, 3);
    this.labels.push(this.add.text(x, y + 43, alive ? unit.name : "DOWN", {
      fontFamily: "monospace", fontSize: "11px", color: alive ? "#f1eee2" : "#92979b"
    }).setOrigin(0.5));
  }
}

export function createBattleGame(parent: HTMLElement) {
  return new Phaser.Game({
    type: Phaser.CANVAS,
    width: WIDTH,
    height: HEIGHT,
    parent,
    backgroundColor: "#1a2940",
    pixelArt: true,
    antialias: false,
    scene: [BattleScene],
    scale: { mode: Phaser.Scale.FIT, autoCenter: Phaser.Scale.CENTER_BOTH }
  });
}