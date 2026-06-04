"use client";

import Image from "next/image";
import { useMemo, useState } from "react";
import {
  ALL_NBA_TEAMS,
  LOTTERY_TEAMS,
  createInitialRestrictions,
  createInitialSelectedTeams,
  drawLottery,
  sleep,
  type DrawnResult,
  type RestrictionState,
  type Team,
} from "./lib/lottery";

const cardClassName =
  "rounded-[18px] border border-[#d2dcea] bg-gradient-to-b from-[#fbfdff] to-[#f0f5fd] p-4 shadow-[0_10px_35px_rgba(5,37,76,0.15)] backdrop-blur-[2px]";

const primaryButtonClassName =
  "rounded-[10px] bg-gradient-to-br from-[#0355a3] to-[#0b2f5b] px-4 py-2.5 text-sm font-bold text-white transition hover:-translate-y-px disabled:cursor-not-allowed disabled:opacity-60 disabled:hover:translate-y-0";

const secondaryButtonClassName =
  "rounded-[10px] border border-[#b9cceb] bg-gradient-to-b from-white to-[#eaf2fb] px-4 py-2.5 text-sm font-bold text-[#0b3b73] transition hover:-translate-y-px disabled:cursor-not-allowed disabled:opacity-60 disabled:hover:translate-y-0";

const tableCellClassName =
  "whitespace-nowrap border border-[#c7d5e9] px-2 py-2 text-left align-middle text-[0.84rem] text-[#1d3352]";

const tableHeaderClassName =
  "whitespace-nowrap border border-[#c7d5e9] bg-gradient-to-b from-[#04559f] to-[#0f3f75] px-2 py-2 text-left text-[0.72rem] font-bold uppercase tracking-[0.02em] text-white";

export default function Home() {
  const [selectedTeams, setSelectedTeams] = useState<Record<string, string>>(
    createInitialSelectedTeams,
  );
  const [restrictions, setRestrictions] = useState<RestrictionState>(
    createInitialRestrictions,
  );
  const [drawnResults, setDrawnResults] = useState<DrawnResult[]>([]);
  const [isRolling, setIsRolling] = useState(false);
  const [activePick, setActivePick] = useState<number | null>(null);
  const [error, setError] = useState<string>("");

  const picksByTeamId = useMemo(() => {
    return Object.fromEntries(drawnResults.map((result) => [result.team.id, result.pickNumber]));
  }, [drawnResults]);

  const displayedResults = useMemo(() => {
    return [...drawnResults].sort((a, b) => a.pickNumber - b.pickNumber);
  }, [drawnResults]);

  const teamLabelForSlot = (team: Team) => {
    return selectedTeams[team.id] || team.slotLabel;
  };

  async function runLottery() {
    setError("");

    const selectedNames = LOTTERY_TEAMS.map((team) => selectedTeams[team.id]).filter(
      (name): name is string => Boolean(name),
    );

    if (selectedNames.length !== LOTTERY_TEAMS.length) {
      setError("Pick an NBA team for all 16 lottery slots before rolling.");
      return;
    }

    setIsRolling(true);
    setDrawnResults([]);

    try {
      const result = drawLottery(LOTTERY_TEAMS, restrictions);

      for (let step = 0; step < result.length; step += 1) {
        const pickNumber = result.length - step;
        const selectedTeam = result[pickNumber - 1];

        setActivePick(pickNumber);
        await sleep(step < 5 ? 520 : 260);
        setDrawnResults((prev) => [...prev, { pickNumber, team: selectedTeam }]);
      }
    } catch (err) {
      const message = err instanceof Error ? err.message : "Unable to complete draw.";
      setError(message);
    } finally {
      setActivePick(null);
      setIsRolling(false);
    }
  }

  function resetRestrictions() {
    setRestrictions(createInitialRestrictions());
    setError("");
  }

  return (
    <main className="mx-auto grid w-[min(1220px,calc(100%-2rem))] gap-4 py-5 pb-8 sm:w-[min(1220px,calc(100%-1rem))]">
      <section className={`${cardClassName} relative overflow-hidden`}>
        <div className="pointer-events-none absolute -right-10 -top-24 h-[220px] w-[220px] rounded-full bg-[radial-gradient(circle,rgba(219,31,62,0.75)_0%,transparent_66%)] opacity-25 blur-[2px]" />
        <div className="pointer-events-none absolute -bottom-24 -left-10 h-[220px] w-[220px] rounded-full bg-[radial-gradient(circle,rgba(3,85,163,0.75)_0%,transparent_66%)] opacity-25 blur-[2px]" />

        <p className="inline-flex text-xs font-bold uppercase tracking-[0.18em] text-[#214d8e]">
          NBA Draft Experimental Format
        </p>
        <h1 className="mt-2 font-[var(--font-oswald)] text-[clamp(2.05rem,6vw,4.2rem)] leading-none uppercase tracking-[0.01em] text-[#0e3f78]">
          3-2-1 Lottery Simulator
        </h1>
        <p className="pt-4 leading-[1.48] text-[#1d3352]">
          16 teams are in the lottery with 37 total balls. This simulator uses weighted
          selection for all 16 picks and enforces the bottom-3 floor (no lower than 12th).
          Assign any NBA teams to the slots and then roll the lottery.
        </p>
        <p className="mt-2.5 text-[0.82rem] text-[#2e4363]">
          If you need more explanations, see the official NBA posting:
          <br />
          <a
            className="mt-1.5 inline-flex items-center gap-1 rounded-lg border border-[#8fb2df] bg-[#e8f2ff] px-2.5 py-1.5 font-bold text-[#0b4f99] no-underline transition hover:-translate-y-px hover:bg-[#d9eaff] hover:shadow-[0_3px_10px_rgba(11,79,153,0.2)] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#0b4f99]"
            href="https://www.nba.com/news/nba-board-governors-approve-new-draft-lottery-system"
            target="_blank"
            rel="noopener noreferrer"
          >
            Read the NBA announcement
          </a>
        </p>
        <div className="mt-4 flex flex-wrap gap-2.5">
          <button type="button" className={primaryButtonClassName} onClick={runLottery} disabled={isRolling}>
            {isRolling ? "Rolling Lottery..." : "Roll New Lottery"}
          </button>
          <button
            type="button"
            className={secondaryButtonClassName}
            onClick={() => setDrawnResults([])}
            disabled={isRolling}
          >
            Clear Results
          </button>
        </div>
        {activePick ? (
          <p className="mt-3 font-bold text-[#0b4f99] animate-pulse">Drawing pick #{activePick}...</p>
        ) : null}
        {error ? <p className="mt-2.5 font-bold text-[#992338]">{error}</p> : null}
      </section>

      <section className="grid gap-4 lg:grid-cols-[1.4fr_1fr]">
        <article className={cardClassName}>
          <h2 className="font-[var(--font-oswald)] text-[clamp(1.2rem,3.6vw,1.75rem)] leading-none uppercase tracking-[0.01em] text-[#123f78]">
            Lottery Teams and Ball Weights
          </h2>
          <div className="mt-3 overflow-x-auto">
            <table className="min-w-full border-collapse">
              <thead>
                <tr>
                  <th className={tableHeaderClassName}>Lottery Slot</th>
                  <th className={tableHeaderClassName}>NBA Team</th>
                  <th className={tableHeaderClassName}>Category</th>
                  <th className={tableHeaderClassName}>Balls</th>
                  <th className={tableHeaderClassName}>#1 Block</th>
                  <th className={tableHeaderClassName}>Top-5 Block</th>
                  <th className={tableHeaderClassName}>Result</th>
                </tr>
              </thead>
              <tbody>
                {LOTTERY_TEAMS.map((team) => (
                  <tr key={team.id} className="even:bg-white/50">
                    <td className={tableCellClassName}>{team.slotLabel}</td>
                    <td className={tableCellClassName}>
                      <select
                        className="w-full min-w-48 rounded-lg border border-[#b7c9e1] bg-[#f7fbff] px-1.5 py-1.5 text-[0.82rem] text-[#1a365b]"
                        value={selectedTeams[team.id] ?? ""}
                        onChange={(event) => {
                          const nextValue = event.target.value;
                          setSelectedTeams((prev) => ({
                            ...prev,
                            [team.id]: nextValue,
                          }));
                        }}
                        aria-label={`NBA team for ${team.slotLabel}`}
                      >
                        <option value="">Select a team</option>
                        {ALL_NBA_TEAMS.map((nbaTeam) => (
                          <option key={nbaTeam} value={nbaTeam}>
                            {nbaTeam}
                          </option>
                        ))}
                      </select>
                    </td>
                    <td className={tableCellClassName}>{team.category}</td>
                    <td className={tableCellClassName}>{team.balls}</td>
                    <td className={tableCellClassName}>
                      <input
                        className="h-4 w-4 accent-[#0f56a1]"
                        type="checkbox"
                        checked={restrictions[team.id].noFirstPick}
                        onChange={(event) => {
                          const checked = event.target.checked;
                          setRestrictions((prev) => ({
                            ...prev,
                            [team.id]: {
                              ...prev[team.id],
                              noFirstPick: checked,
                            },
                          }));
                        }}
                        aria-label={`${teamLabelForSlot(team)} ineligible for #1 pick`}
                      />
                    </td>
                    <td className={tableCellClassName}>
                      <input
                        className="h-4 w-4 accent-[#0f56a1]"
                        type="checkbox"
                        checked={restrictions[team.id].noTop5Pick}
                        onChange={(event) => {
                          const checked = event.target.checked;
                          setRestrictions((prev) => ({
                            ...prev,
                            [team.id]: {
                              ...prev[team.id],
                              noTop5Pick: checked,
                            },
                          }));
                        }}
                        aria-label={`${teamLabelForSlot(team)} ineligible for top-5 pick`}
                      />
                    </td>
                    <td className={tableCellClassName}>
                      {picksByTeamId[team.id] ? `#${picksByTeamId[team.id]}` : "-"}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <div className="mt-3 flex flex-wrap gap-2.5">
            <button type="button" className={secondaryButtonClassName} onClick={resetRestrictions}>
              Reset Restrictions
            </button>
          </div>
          <p className="mt-2.5 text-[0.82rem] text-[#2e4363]">
            Use restrictions to model consecutive-pick rules. #1 Block = no back-to-back first
            overall selections. Top-5 Block = no third straight top-5 selection. All 30 NBA
            teams are available in each slot picker, and teams can be assigned to multiple slots.
          </p>
        </article>

        <article className={cardClassName}>
          <h2 className="font-[var(--font-oswald)] text-[clamp(1.2rem,3.6vw,1.75rem)] leading-none uppercase tracking-[0.01em] text-[#123f78]">
            Live Lottery Order
          </h2>
          <ol className="mt-3 grid list-none gap-2 p-0">
            {displayedResults.map((result) => (
              <li
                key={`${result.team.id}-${result.pickNumber}`}
                className="grid grid-cols-[auto_1fr_auto] items-center gap-2 rounded-xl border border-[#c8d7eb] bg-white/70 px-2 py-1.5 max-sm:grid-cols-[auto_1fr]"
              >
                <span className="min-w-10 rounded-lg bg-gradient-to-b from-[#da2442] to-[#991f33] px-1.5 py-0.5 text-center font-bold text-white">
                  #{result.pickNumber}
                </span>
                <span className="text-[#1d3352]">{teamLabelForSlot(result.team)}</span>
                <span className="rounded-full border border-[#b7cdee] bg-[#edf4ff] px-2 py-0.5 text-[0.72rem] text-[#0c4a91] max-sm:col-span-2 max-sm:justify-self-start">
                  {result.team.category}
                </span>
              </li>
            ))}
          </ol>
          {!drawnResults.length && !isRolling ? (
            <p className="mt-2.5 text-[0.82rem] text-[#2e4363]">
              Run a lottery to generate all 16 draft positions.
            </p>
          ) : null}
        </article>
      </section>

      <section className={cardClassName}>
        <h2 className="font-[var(--font-oswald)] text-[clamp(1.2rem,3.6vw,1.75rem)] leading-none uppercase tracking-[0.01em] text-[#123f78]">
          Illustrative Odds Distribution
        </h2>
        <div className="mt-3 overflow-hidden rounded-xl border border-[#c7d5e9] bg-[#eef4fc]">
          <Image
            src="/illustrativeodds.png"
            alt="NBA 3-2-1 lottery illustrative odds distribution table"
            width={1200}
            height={676}
            className="block h-auto w-full"
            priority
          />
        </div>
      </section>

      <section className={cardClassName}>
        <h2 className="font-[var(--font-oswald)] text-[clamp(1.2rem,3.6vw,1.75rem)] leading-none uppercase tracking-[0.01em] text-[#123f78]">
          Rules Explained
        </h2>
        <div className="mt-3 overflow-hidden rounded-xl border border-[#c7d5e9] bg-[#eef4fc]">
          <Image
            src="/rulesexplained.png"
            alt="Rules explained for the NBA 3-2-1 lottery system"
            width={1200}
            height={676}
            className="block h-auto w-full"
          />
        </div>
      </section>
    </main>
  );
}
