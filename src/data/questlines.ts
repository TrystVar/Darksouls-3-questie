/**
 * The site's entire dataset, bundled at build time. There is no backend: add, edit or remove
 * entries here and the pages pick them up on the next build.
 */

export interface QuestStep {
  /** What to do, in play order. */
  text: string;
  /** Where in the world it happens. */
  location: string;
  /** A step the questline survives skipping. */
  optional?: boolean;
}

export interface Questline {
  /** URL slug, used by the detail route. */
  id: string;
  name: string;
  title: string;
  area: string;
  steps: QuestStep[];
}

export const questlines: Questline[] = [
  {
    id: "siegward-of-catarina",
    name: "Siegward of Catarina",
    title: "Onion knight, toast enthusiast, giant slayer.",
    area: "Undead Settlement → Profaned Capital",
    steps: [
      {
        text: "Meet Siegward near the dilapidated bridge and share a toast.",
        location: "Undead Settlement",
      },
      {
        text: "Join him against the Fire Demon on the tower's far side.",
        location: "Undead Settlement",
      },
      {
        text: "Reunite with him on the cathedral rooftops and toast again.",
        location: "Cathedral of the Deep",
      },
      {
        text: "Free him from his cell and give him an Ember.",
        location: "Irithyll Dungeon",
      },
      {
        text: "Pull his armor set out of the well.",
        location: "Profaned Capital",
      },
      {
        text: "Summon him for the Old Demon King fight.",
        location: "Smouldering Lake",
        optional: true,
      },
      {
        text: "Fight Yhorm the Giant at his side, then claim his gear where he made his last stand.",
        location: "Anor Londo",
      },
    ],
  },
  {
    id: "anri-of-astora",
    name: "Anri of Astora",
    title: "A blade pointed at Aldrich, and a companion along the way.",
    area: "Road of Sacrifices → Anor Londo",
    steps: [
      {
        text: "Meet Anri and Horace near the Halfway Fortress bonfire.",
        location: "Road of Sacrifices",
      },
      {
        text: "Speak with Anri twice along the descent, then summon her for High Lord Wolnir.",
        location: "Catacombs of Carthus",
      },
      {
        text: "Find Horace in the Smouldering Lake. Whether you tell Anri is the line's first fork.",
        location: "Smouldering Lake",
        optional: true,
      },
      {
        text: "Speak with Anri in the Church of Yorshka before the Pontiff fight.",
        location: "Irithyll of the Boreal Valley",
      },
      {
        text: "Follow the pilgrim's trail of blood in Anor Londo to the hidden chamber, then accept or refuse the 'marriage'.",
        location: "Anor Londo",
      },
    ],
  },
  {
    id: "yoel-and-yuria-of-londor",
    name: "Yoel & Yuria of Londor",
    title: "The dark sigil, hollowing, and a wedding of shadows.",
    area: "Undead Settlement → Firelink Shrine",
    steps: [
      {
        text: "Find Yoel near the bridge from the High Wall and recruit him to Firelink Shrine.",
        location: "Undead Settlement",
      },
      {
        text: "Accept his dark sigil, then 'draw out true strength' five times — die between each visit.",
        location: "Firelink Shrine",
      },
      {
        text: "After the fifth, Yoel dies; Yuria of Londor takes his place below the shrine.",
        location: "Firelink Shrine",
      },
      {
        text: "Buy the Londor Braille Divine Tome and Dark Miracles from her as you progress.",
        location: "Firelink Shrine",
        optional: true,
      },
      {
        text: "To end the line early, kill Yuria and buy her gear back from the Shrine Handmaid. Otherwise she departs after the first flame is usurped.",
        location: "Firelink Shrine",
      },
    ],
  },
  {
    id: "greirat-of-the-undead-settlement",
    name: "Greirat of the Undead Settlement",
    title: "A thief who keeps volunteering for suicide runs.",
    area: "Undead Settlement → Lothric Castle",
    steps: [
      {
        text: "Find the Cell Key and free Greirat from his cell; he moves to Firelink Shrine.",
        location: "Undead Settlement",
      },
      {
        text: "Hand him Loretta's bone when you find it, then let him go on his first thieving run.",
        location: "Undead Settlement",
        optional: true,
      },
      {
        text: "Send him to Irithyll only after finishing Siegward's well step — Siegward brings him home. Patches can do it too, if you set him up first.",
        location: "Irithyll of the Boreal Valley",
      },
      {
        text: "Send him on his final run to Lothric Castle. No known choice saves him — his ashes turn up afterwards.",
        location: "Lothric Castle",
      },
    ],
  },
  {
    id: "sirris-of-the-sunless-realms",
    name: "Sirris of the Sunless Realms",
    title: "A knight come to settle her grandfather's sins.",
    area: "Firelink Shrine → Archdragon Peak",
    steps: [
      {
        text: "Reach the Cathedral of the Deep; Sirris arrives at Firelink Shrine and asks for your help.",
        location: "Firelink Shrine",
      },
      {
        text: "Take her summon sign in the Pit and help her strike down Holy Knight Hodrick.",
        location: "Undead Settlement",
      },
      {
        text: "Return to her at Firelink; she asks you never to call her 'granddaughter' again — and gives you the Sunless Talisman.",
        location: "Firelink Shrine",
      },
      {
        text: "Optional: invade her world as a dark spirit in the Irithyll Dungeon and defeat her — she then becomes hostile for good.",
        location: "Irithyll Dungeon",
        optional: true,
      },
      {
        text: "Find her final rest at Archdragon Peak; the Shrine Handmaid sells her set afterwards.",
        location: "Archdragon Peak",
      },
    ],
  },
  {
    id: "orbeck-of-vinheim",
    name: "Orbeck of Vinheim",
    title: "A sorcerer who tutors only the promising.",
    area: "Road of Sacrifices → Grand Archives",
    steps: [
      {
        text: "Find Orbeck in the small house by the Crucifixion Woods; he joins only if you know at least one sorcery.",
        location: "Road of Sacrifices",
      },
      {
        text: "Bring him the Sage's Scroll and Logan's Scroll as you find them, buying his spells along the way.",
        location: "Farron Keep",
      },
      {
        text: "Give him every scroll you find; he only stays while there is more to teach.",
        location: "Various",
        optional: true,
      },
      {
        text: "Once taught everything, he departs; his ashes lie in the Grand Archives and unlock his robes from the Handmaid.",
        location: "Grand Archives",
      },
    ],
  },
];
