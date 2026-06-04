export type TeamCategory =
  | "Bottom 3 Records"
  | "Remaining Non-Play-In Teams"
  | "9th and 10th Play-In Seeds"
  | "Losers of 7 vs 8 Play-In Games";

export type Team = {
  id: string;
  slotLabel: string;
  category: TeamCategory;
  balls: number;
};

export type RestrictionState = Record<
  string,
  {
    noFirstPick: boolean;
    noTop5Pick: boolean;
  }
>;

export type DrawnResult = {
  pickNumber: number;
  team: Team;
};

export const LOTTERY_TEAMS: Team[] = [
  { id: "b1", slotLabel: "Bottom-3 Slot A", category: "Bottom 3 Records", balls: 2 },
  { id: "b2", slotLabel: "Bottom-3 Slot B", category: "Bottom 3 Records", balls: 2 },
  { id: "b3", slotLabel: "Bottom-3 Slot C", category: "Bottom 3 Records", balls: 2 },
  {
    id: "n1",
    slotLabel: "Non-Play-In Slot 1",
    category: "Remaining Non-Play-In Teams",
    balls: 3,
  },
  {
    id: "n2",
    slotLabel: "Non-Play-In Slot 2",
    category: "Remaining Non-Play-In Teams",
    balls: 3,
  },
  {
    id: "n3",
    slotLabel: "Non-Play-In Slot 3",
    category: "Remaining Non-Play-In Teams",
    balls: 3,
  },
  {
    id: "n4",
    slotLabel: "Non-Play-In Slot 4",
    category: "Remaining Non-Play-In Teams",
    balls: 3,
  },
  {
    id: "n5",
    slotLabel: "Non-Play-In Slot 5",
    category: "Remaining Non-Play-In Teams",
    balls: 3,
  },
  {
    id: "n6",
    slotLabel: "Non-Play-In Slot 6",
    category: "Remaining Non-Play-In Teams",
    balls: 3,
  },
  {
    id: "n7",
    slotLabel: "Non-Play-In Slot 7",
    category: "Remaining Non-Play-In Teams",
    balls: 3,
  },
  {
    id: "p1",
    slotLabel: "9th and 10th Seed Slot 1",
    category: "9th and 10th Play-In Seeds",
    balls: 2,
  },
  {
    id: "p2",
    slotLabel: "9th and 10th Seed Slot 2",
    category: "9th and 10th Play-In Seeds",
    balls: 2,
  },
  {
    id: "p3",
    slotLabel: "9th and 10th Seed Slot 3",
    category: "9th and 10th Play-In Seeds",
    balls: 2,
  },
  {
    id: "p4",
    slotLabel: "9th and 10th Seed Slot 4",
    category: "9th and 10th Play-In Seeds",
    balls: 2,
  },
  {
    id: "l1",
    slotLabel: "7 vs 8 Loser Slot 1",
    category: "Losers of 7 vs 8 Play-In Games",
    balls: 1,
  },
  {
    id: "l2",
    slotLabel: "7 vs 8 Loser Slot 2",
    category: "Losers of 7 vs 8 Play-In Games",
    balls: 1,
  },
];

export const ALL_NBA_TEAMS = [
  "Atlanta Hawks",
  "Boston Celtics",
  "Brooklyn Nets",
  "Charlotte Hornets",
  "Chicago Bulls",
  "Cleveland Cavaliers",
  "Dallas Mavericks",
  "Denver Nuggets",
  "Detroit Pistons",
  "Golden State Warriors",
  "Houston Rockets",
  "Indiana Pacers",
  "LA Clippers",
  "Los Angeles Lakers",
  "Memphis Grizzlies",
  "Miami Heat",
  "Milwaukee Bucks",
  "Minnesota Timberwolves",
  "New Orleans Pelicans",
  "New York Knicks",
  "Oklahoma City Thunder",
  "Orlando Magic",
  "Philadelphia 76ers",
  "Phoenix Suns",
  "Portland Trail Blazers",
  "Sacramento Kings",
  "San Antonio Spurs",
  "Toronto Raptors",
  "Utah Jazz",
  "Washington Wizards",
];

export const LOTTERY_DRAW_SIZE = 16;

export const sleep = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));

export function createInitialSelectedTeams() {
  return Object.fromEntries(
    LOTTERY_TEAMS.map((team, index) => [team.id, ALL_NBA_TEAMS[index] ?? ""]),
  );
}

export function createInitialRestrictions(): RestrictionState {
  return Object.fromEntries(
    LOTTERY_TEAMS.map((team) => [
      team.id,
      {
        noFirstPick: false,
        noTop5Pick: false,
      },
    ]),
  );
}

function weightedRandomPick(candidates: Team[]) {
  const totalBalls = candidates.reduce((sum, team) => sum + team.balls, 0);
  let roll = Math.random() * totalBalls;

  for (const team of candidates) {
    if (roll < team.balls) {
      return team;
    }
    roll -= team.balls;
  }

  return candidates[candidates.length - 1];
}

function drawOnce(teams: Team[], restrictions: RestrictionState) {
  const remaining = [...teams];
  const picks: Team[] = [];

  for (let pickNumber = 1; pickNumber <= LOTTERY_DRAW_SIZE; pickNumber += 1) {
    const eligible = remaining.filter((team) => {
      const teamRestriction = restrictions[team.id];
      const blockedFromFirst = pickNumber === 1 && teamRestriction?.noFirstPick;
      const blockedFromTop5 = pickNumber <= 5 && teamRestriction?.noTop5Pick;
      return !(blockedFromFirst || blockedFromTop5);
    });

    if (eligible.length === 0) {
      throw new Error(
        `No eligible team for pick ${pickNumber}. Relax the repeat-pick restrictions.`,
      );
    }

    const selected = weightedRandomPick(eligible);
    picks.push(selected);

    const selectedIndex = remaining.findIndex((team) => team.id === selected.id);
    remaining.splice(selectedIndex, 1);
  }

  const invalidBottom3Drop = picks.some((team, index) => {
    const isBottom3 = team.category === "Bottom 3 Records";
    const fellBelow12 = index + 1 > 12;
    return isBottom3 && fellBelow12;
  });

  return {
    picks,
    valid: !invalidBottom3Drop,
  };
}

export function drawLottery(teams: Team[], restrictions: RestrictionState) {
  const maxAttempts = 6000;

  for (let attempt = 0; attempt < maxAttempts; attempt += 1) {
    const draw = drawOnce(teams, restrictions);
    if (draw.valid) {
      return draw.picks;
    }
  }

  throw new Error(
    "Could not satisfy bottom-3 protections with the current settings. Try drawing again.",
  );
}
