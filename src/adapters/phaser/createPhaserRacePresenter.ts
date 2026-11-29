import Phaser from "phaser";
import type {
  MeetingSnapshot,
  Snail,
  StableAuctionOutcome,
} from "../../domain/meeting-engine/meetingEngine";

export type RacePlaybackMode = "idle" | "play" | "skip";

export interface PhaserRacePresenterAttachInput {
  snapshot: MeetingSnapshot;
  playbackMode: RacePlaybackMode;
  showWinner: boolean;
}

export interface PhaserRacePresenter {
  attach(container: Element, input: PhaserRacePresenterAttachInput): void;
}

interface SnailDesign {
  shellColor: number;
  bodyColor: number;
  patternGlyph: string;
  accessoryGlyph: string;
  badgeNumber: number;
}

interface SnailRaceView {
  snail: Snail;
  design: SnailDesign;
  progress: number;
  isWinner: boolean;
  hasCurrentEvent: boolean;
  hasEnhancement: boolean;
}

const snailDesignCatalog: ReadonlyArray<SnailDesign> = [
  {
    shellColor: 0xf59e0b,
    bodyColor: 0xa3e635,
    patternGlyph: "≋",
    accessoryGlyph: "🎩",
    badgeNumber: 1,
  },
  {
    shellColor: 0xef4444,
    bodyColor: 0xfde68a,
    patternGlyph: "◍",
    accessoryGlyph: "🕶",
    badgeNumber: 2,
  },
  {
    shellColor: 0x8b5cf6,
    bodyColor: 0x86efac,
    patternGlyph: "◎",
    accessoryGlyph: "🎀",
    badgeNumber: 3,
  },
  {
    shellColor: 0x14b8a6,
    bodyColor: 0xf0abfc,
    patternGlyph: "◈",
    accessoryGlyph: "🧢",
    badgeNumber: 4,
  },
  {
    shellColor: 0xf97316,
    bodyColor: 0x67e8f9,
    patternGlyph: "◔",
    accessoryGlyph: "🎧",
    badgeNumber: 5,
  },
  {
    shellColor: 0x6366f1,
    bodyColor: 0xd9f99d,
    patternGlyph: "◐",
    accessoryGlyph: "👑",
    badgeNumber: 6,
  },
  {
    shellColor: 0x84cc16,
    bodyColor: 0xfca5a5,
    patternGlyph: "✶",
    accessoryGlyph: "🧣",
    badgeNumber: 7,
  },
  {
    shellColor: 0x06b6d4,
    bodyColor: 0xfdba74,
    patternGlyph: "✸",
    accessoryGlyph: "🪩",
    badgeNumber: 8,
  },
  {
    shellColor: 0xec4899,
    bodyColor: 0xbfdbfe,
    patternGlyph: "✹",
    accessoryGlyph: "🎖",
    badgeNumber: 9,
  },
  {
    shellColor: 0x22c55e,
    bodyColor: 0xfbcfe8,
    patternGlyph: "◉",
    accessoryGlyph: "🪖",
    badgeNumber: 10,
  },
  {
    shellColor: 0xeab308,
    bodyColor: 0xc4b5fd,
    patternGlyph: "◍",
    accessoryGlyph: "🎗",
    badgeNumber: 11,
  },
  {
    shellColor: 0xfb7185,
    bodyColor: 0xbbf7d0,
    patternGlyph: "◌",
    accessoryGlyph: "🥇",
    badgeNumber: 12,
  },
];

const hashText = (value: string): number => {
  let hash = 0;
  for (let index = 0; index < value.length; index += 1) {
    hash = (hash * 31 + value.charCodeAt(index)) >>> 0;
  }
  return hash;
};

const selectSnailDesign = (snailName: string): SnailDesign =>
  snailDesignCatalog[hashText(snailName) % snailDesignCatalog.length] ??
  snailDesignCatalog[0]!;

const findRaceEnhancement = (
  snapshot: MeetingSnapshot,
): StableAuctionOutcome | undefined =>
  snapshot.stableAuctionOutcomes.find(
    (outcome) => outcome.raceNumber === snapshot.raceNumber,
  );

const deriveResultProgress = (
  snapshot: MeetingSnapshot,
  snail: Snail,
): number => {
  if (snapshot.winningSnailName === snail.name) {
    return 1;
  }

  const seed = `${snapshot.raceNumber}:${snail.name}`;
  const randomUnit = (hashText(seed) % 26) / 100;
  return 0.68 + randomUnit;
};

const createSnailRaceViews = (
  snapshot: MeetingSnapshot,
): ReadonlyArray<SnailRaceView> => {
  const enhancement = findRaceEnhancement(snapshot);
  return snapshot.snails.map((snail) => ({
    snail,
    design: selectSnailDesign(snail.name),
    progress:
      snapshot.racePhase === "Result"
        ? deriveResultProgress(snapshot, snail)
        : snapshot.racePhase === "Running"
          ? 0.12
          : 0.04,
    isWinner: snapshot.winningSnailName === snail.name,
    hasCurrentEvent: snapshot.currentRandomRaceEvent?.snailName === snail.name,
    hasEnhancement: enhancement?.selectedSnailName === snail.name,
  }));
};

const createRaceScene = (
  snapshot: MeetingSnapshot,
  playbackMode: RacePlaybackMode,
  showWinner: boolean,
): Phaser.Types.Scenes.SceneType => {
  const laneViews = createSnailRaceViews(snapshot);
  const laneHeight = 84;
  const sceneHeight = Math.max(300, laneViews.length * laneHeight + 48);
  const finishX = 920;
  const startX = 170;

  return {
    key: "snail-race-track",
    create(this: Phaser.Scene) {
      this.cameras.main.setBackgroundColor(0x15203a);
      this.add.rectangle(8, 8, 944, sceneHeight - 16, 0x0f172a).setOrigin(0);

      this.add.text(16, 12, "Track", {
        fontSize: "18px",
        color: "#e2e8f0",
        fontStyle: "bold",
      });

      const finishLine = this.add.rectangle(
        finishX,
        38,
        6,
        sceneHeight - 70,
        0xffffff,
      );
      finishLine.setOrigin(0.5, 0);

      laneViews.forEach((view, index) => {
        const laneY = 60 + index * laneHeight;
        this.add
          .rectangle(12, laneY - 24, 920, laneHeight - 10, 0x1e293b, 0.82)
          .setOrigin(0);
        this.add.line(12, laneY + 14, 0, 0, 920, 0, 0x334155, 1).setOrigin(0);
        this.add.text(
          18,
          laneY - 14,
          `${view.design.badgeNumber}. ${view.snail.name}`,
          {
            fontSize: "15px",
            color: "#f8fafc",
            fontStyle: "bold",
          },
        );

        const snailContainer = this.add.container(startX, laneY + 10);
        const body = this.add.ellipse(-14, 8, 36, 20, view.design.bodyColor);
        const shell = this.add.circle(3, 0, 18, view.design.shellColor);
        const shellPattern = this.add.text(-4, -10, view.design.patternGlyph, {
          fontSize: "17px",
          color: "#111827",
          fontStyle: "bold",
        });
        const accessory = this.add.text(-34, -30, view.design.accessoryGlyph, {
          fontSize: "17px",
        });
        const badgeRing = this.add.circle(21, -19, 10, 0x111827);
        const badgeLabel = this.add.text(
          16,
          -26,
          String(view.design.badgeNumber),
          {
            fontSize: "12px",
            color: "#f8fafc",
            fontStyle: "bold",
          },
        );

        snailContainer.add([
          body,
          shell,
          shellPattern,
          accessory,
          badgeRing,
          badgeLabel,
        ]);

        if (view.hasEnhancement) {
          snailContainer.add(
            this.add.text(34, -32, "✨", {
              fontSize: "18px",
            }),
          );
        }

        if (view.hasCurrentEvent) {
          snailContainer.add(
            this.add.text(34, -12, "⚡", {
              fontSize: "16px",
            }),
          );
        }

        if (view.isWinner && showWinner) {
          this.add
            .rectangle(12, laneY - 24, 920, laneHeight - 10, 0xfbbf24, 0.15)
            .setOrigin(0);
          snailContainer.add(
            this.add.text(45, 18, "WIN", {
              fontSize: "11px",
              color: "#fef08a",
              fontStyle: "bold",
            }),
          );
          snailContainer.add(
            this.add.text(66, -34, "🏆", {
              fontSize: "20px",
            }),
          );
          snailContainer.add(
            this.add.text(90, -30, "WINNER!", {
              fontSize: "12px",
              color: "#fde68a",
              fontStyle: "bold",
            }),
          );
        }

        const finalX = startX + (finishX - startX - 35) * view.progress;
        if (playbackMode === "play" && snapshot.racePhase === "Result") {
          this.tweens.add({
            targets: snailContainer,
            x: finalX,
            duration: 25000,
            ease: "Sine.easeInOut",
          });
          return;
        }

        snailContainer.setX(finalX);
      });
    },
  };
};

export const createPhaserRacePresenter = (): PhaserRacePresenter => {
  let activeGame: Phaser.Game | null = null;
  let activeContainer: Element | null = null;

  return {
    attach: (container, { snapshot, playbackMode, showWinner }) => {
      if (!(container instanceof HTMLElement)) {
        return;
      }

      if (activeGame && activeContainer !== container) {
        activeGame.destroy(true);
        activeGame = null;
      }

      activeContainer = container;
      activeGame?.destroy(true);
      activeGame = new Phaser.Game({
        type: Phaser.AUTO,
        parent: container,
        width: 960,
        height: Math.max(300, snapshot.snails.length * 84 + 48),
        backgroundColor: "#15203a",
        scene: createRaceScene(snapshot, playbackMode, showWinner),
      });
    },
  };
};
