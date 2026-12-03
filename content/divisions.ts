/** Public division introductions. Copy is a draft for RSC to review. */
export type DivisionContent = {
  slug: "call-of-duty" | "rainbow-six-siege";
  name: string;
  shortName: string;
  tagline: string;
  summary: string;
  intro: string[];
  focus: { title: string; body: string }[];
};

export const divisions: DivisionContent[] = [
  {
    slug: "call-of-duty",
    name: "Call of Duty",
    shortName: "CoD",
    tagline: "Speed, aggression, and disciplined trades.",
    summary:
      "Fast-paced competitive rosters built on clean communication, structured rotations, and relentless pressure.",
    intro: [
      "The RSC Call of Duty division brings together players who want more than public matchmaking. Our rosters practice together, review together, and compete as a unit across community leagues and open brackets.",
      "Whether you are a dedicated slayer, a patient anchor, or a flex player who fills whatever the team needs, there is a place to sharpen your game alongside people who take it seriously.",
    ],
    focus: [
      {
        title: "Structured practice",
        body: "Scheduled scrims and training blocks focused on rotations, spawns, and objective control.",
      },
      {
        title: "Competitive rosters",
        body: "Dedicated teams with starters, substitutes, and a captain who runs the schedule.",
      },
      {
        title: "Room to grow",
        body: "Development rosters give newer competitive players a path into the starting lineup.",
      },
    ],
  },
  {
    slug: "rainbow-six-siege",
    name: "Rainbow Six Siege",
    shortName: "R6",
    tagline: "Utility, patience, and five players moving as one.",
    summary:
      "Tactical squads built around preparation, smart utility, and the composure to close out rounds.",
    intro: [
      "The RSC Rainbow Six Siege division is built for players who love the chess match: strong setups, sharp information play, and executes that come together because everyone knows their job.",
      "Our squads put in the prep work, including map pools, operator plans, and post-match review, so that game day feels routine.",
    ],
    focus: [
      {
        title: "Preparation first",
        body: "Map-specific setups and strategies are built, practiced, and refined as a team.",
      },
      {
        title: "Defined roles",
        body: "Entry, support, flex, and anchor roles let every player know exactly where they fit.",
      },
      {
        title: "Consistent schedule",
        body: "Regular scrims and training keep squads sharp between competitive matches.",
      },
    ],
  },
];

export function getDivision(slug: string) {
  return divisions.find((d) => d.slug === slug);
}
