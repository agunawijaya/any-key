import type { Pronoun } from "./types";

/*
 * Story worlds. A generator tells its relation inside a world, so the same
 * sum reads as loaves in a bakery, bolts on a building site or oxygen on a
 * space station. Each world brings its own people, places and doings; the
 * player's own names and things are mixed in over the top.
 */

export const WORLD_IDS = [
  "bakery",
  "construction",
  "farm",
  "space-station",
  "school",
  "hospital",
  "harbour",
  "music-hall",
  "kitchen",
  "garage",
  "rainforest",
  "football",
  "market",
  "laboratory",
  "circus",
] as const;

export type WorldId = (typeof WORLD_IDS)[number];

export type CastMember = { name: string; pronoun: Pronoun; role: string };

export type World = {
  id: WorldId;
  name: string;
  /** "at the bakery", "on the building site". */
  at: string;
  /** Places inside the world a story can move between. */
  places: string[];
  cast: CastMember[];
  /** What people do here, as past-tense phrases that take a count: "baked", "packed". */
  making: string[];
  /** Containers that hold equal groups here. */
  containers: { one: string; many: string }[];
  /** Times of day or moments that start a story. */
  moments: string[];
};

const container = (one: string, many = `${one}s`) => ({ one, many });

export const WORLDS: Record<WorldId, World> = {
  bakery: {
    id: "bakery",
    name: "The Bakery",
    at: "at the bakery",
    places: ["the ovens", "the front counter", "the flour store", "the cooling racks"],
    cast: [
      { name: "Mrs Okafor", pronoun: "she", role: "the baker" },
      { name: "Tomasz", pronoun: "he", role: "the night baker" },
      { name: "Priya", pronoun: "she", role: "the cake decorator" },
    ],
    making: ["baked", "iced", "sold", "boxed up"],
    containers: [container("tray"), container("box", "boxes"), container("bag")],
    moments: ["Before sunrise", "At the morning rush", "Just before closing"],
  },
  construction: {
    id: "construction",
    name: "The Building Site",
    at: "on the building site",
    places: ["the crane", "the cement mixer", "the scaffolding", "the site hut"],
    cast: [
      { name: "Big Dot", pronoun: "she", role: "the crane driver" },
      { name: "Mr Haddad", pronoun: "he", role: "the foreman" },
      { name: "Jules", pronoun: "they", role: "the bricklayer" },
    ],
    making: ["laid", "stacked", "lifted", "delivered"],
    containers: [container("pallet"), container("skip"), container("crate")],
    moments: ["At the first whistle", "After the tea break", "As the sun went down"],
  },
  farm: {
    id: "farm",
    name: "The Farm",
    at: "on the farm",
    places: ["the barn", "the duck pond", "the top field", "the farmhouse kitchen"],
    cast: [
      { name: "Nell", pronoun: "she", role: "the farmer" },
      { name: "Abebe", pronoun: "he", role: "the shepherd" },
      { name: "Wren", pronoun: "they", role: "the farmhand" },
    ],
    making: ["picked", "gathered", "planted", "fed"],
    containers: [container("basket"), container("crate"), container("sack")],
    moments: ["At dawn", "On market day", "At harvest time"],
  },
  "space-station": {
    id: "space-station",
    name: "The Space Station",
    at: "on the space station",
    places: ["the airlock", "the greenhouse pod", "the observation dome", "mission control"],
    cast: [
      { name: "Commander Ito", pronoun: "she", role: "in charge of the station" },
      { name: "Dr Mbeki", pronoun: "he", role: "the station scientist" },
      { name: "Robo-7", pronoun: "they", role: "the helper robot" },
    ],
    making: ["launched", "floated", "grew", "docked"],
    containers: [container("pod"), container("locker"), container("capsule")],
    moments: ["On day 40 in orbit", "During the night shift", "Just after the supply drop"],
  },
  school: {
    id: "school",
    name: "The School",
    at: "at school",
    places: ["the classroom", "the library", "the playground", "the art room"],
    cast: [
      { name: "Ms Rivera", pronoun: "she", role: "the teacher" },
      { name: "Mr Lindqvist", pronoun: "he", role: "the librarian" },
      { name: "Kofi", pronoun: "he", role: "the class monitor" },
    ],
    making: ["collected", "handed out", "sorted", "made"],
    containers: [container("box", "boxes"), container("drawer"), container("tray")],
    moments: ["On Monday morning", "At break time", "On sports day"],
  },
  hospital: {
    id: "hospital",
    name: "The Hospital",
    at: "at the hospital",
    places: ["the children's ward", "the pharmacy", "the waiting room", "the front desk"],
    cast: [
      { name: "Amara", pronoun: "she", role: "the nurse" },
      { name: "Dr Novak", pronoun: "he", role: "the doctor" },
      { name: "Sam", pronoun: "they", role: "the porter" },
    ],
    making: ["handed out", "packed", "counted", "delivered"],
    containers: [container("cupboard"), container("trolley"), container("box", "boxes")],
    moments: ["On the morning rounds", "During visiting hours", "On the night shift"],
  },
  harbour: {
    id: "harbour",
    name: "The Harbour",
    at: "at the harbour",
    places: ["the quay", "the lighthouse", "the fish market", "the boatyard"],
    cast: [
      { name: "Captain Moana", pronoun: "she", role: "the skipper" },
      { name: "Old Fergus", pronoun: "he", role: "the harbourmaster" },
      { name: "Lio", pronoun: "they", role: "the deckhand" },
    ],
    making: ["landed", "loaded", "netted", "unloaded"],
    containers: [container("net"), container("crate"), container("hold")],
    moments: ["At high tide", "When the fog lifted", "Before the storm"],
  },
  "music-hall": {
    id: "music-hall",
    name: "The Music Hall",
    at: "at the music hall",
    places: ["the stage", "the orchestra pit", "the dressing rooms", "the box office"],
    cast: [
      { name: "Maestra Ruiz", pronoun: "she", role: "the conductor" },
      { name: "Benny", pronoun: "he", role: "the drummer" },
      { name: "Ash", pronoun: "they", role: "the stage manager" },
    ],
    making: ["played", "tuned", "sold", "rehearsed"],
    containers: [container("case"), container("row"), container("crate")],
    moments: ["At the dress rehearsal", "On opening night", "During the interval"],
  },
  kitchen: {
    id: "kitchen",
    name: "The Kitchen",
    at: "in the kitchen",
    places: ["the stove", "the pantry", "the big table", "the sink"],
    cast: [
      { name: "Grandpa Joe", pronoun: "he", role: "the cook" },
      { name: "Auntie Mei", pronoun: "she", role: "the pastry chef" },
      { name: "Noor", pronoun: "she", role: "the helper" },
    ],
    making: ["chopped", "cooked", "washed", "served"],
    containers: [container("bowl"), container("plate"), container("jar")],
    moments: ["Before lunch", "On a rainy Sunday", "For the big party"],
  },
  garage: {
    id: "garage",
    name: "The Garage",
    at: "at the garage",
    places: ["the workbench", "the car lift", "the tyre rack", "the paint booth"],
    cast: [
      { name: "Rosa", pronoun: "she", role: "the mechanic" },
      { name: "Mr Petrov", pronoun: "he", role: "the owner" },
      { name: "Kai", pronoun: "they", role: "the apprentice" },
    ],
    making: ["fixed", "polished", "fitted", "checked"],
    containers: [container("toolbox", "toolboxes"), container("drawer"), container("rack")],
    moments: ["First thing on Monday", "Just before a race", "After the long drive"],
  },
  rainforest: {
    id: "rainforest",
    name: "The Rainforest",
    at: "in the rainforest",
    places: ["the canopy walk", "the river bend", "the research hut", "the waterfall"],
    cast: [
      { name: "Dr Luz", pronoun: "she", role: "the explorer" },
      { name: "Tane", pronoun: "he", role: "the guide" },
      { name: "Iggy", pronoun: "they", role: "the photographer" },
    ],
    making: ["spotted", "counted", "gathered", "tagged"],
    containers: [container("net"), container("tree"), container("basket")],
    moments: ["After the rain", "At first light", "Deep in the afternoon heat"],
  },
  football: {
    id: "football",
    name: "The Football Pitch",
    at: "at the football pitch",
    places: ["the goalmouth", "the changing rooms", "the stands", "the halfway line"],
    cast: [
      { name: "Bea", pronoun: "she", role: "the coach" },
      { name: "Diego", pronoun: "he", role: "the goalkeeper" },
      { name: "Frankie", pronoun: "they", role: "the captain" },
    ],
    making: ["scored", "kicked", "saved", "passed"],
    containers: [container("kit bag"), container("net"), container("bench", "benches")],
    moments: ["Before kick-off", "At half time", "In extra time"],
  },
  market: {
    id: "market",
    name: "The Market",
    at: "at the market",
    places: ["the fruit stall", "the cheese stall", "the flower stall", "the fountain"],
    cast: [
      { name: "Mama Ada", pronoun: "she", role: "the fruit seller" },
      { name: "Hugo", pronoun: "he", role: "the cheesemonger" },
      { name: "Juniper", pronoun: "she", role: "the flower seller" },
    ],
    making: ["sold", "weighed", "bought", "set out"],
    containers: [container("basket"), container("crate"), container("bag")],
    moments: ["On Saturday morning", "As the stalls opened", "At the end of the day"],
  },
  laboratory: {
    id: "laboratory",
    name: "The Laboratory",
    at: "in the laboratory",
    places: ["the fume cupboard", "the cold room", "the microscope bench", "the store room"],
    cast: [
      { name: "Professor Adeyemi", pronoun: "she", role: "the chemist" },
      { name: "Dr Kowalski", pronoun: "he", role: "the physicist" },
      { name: "Quinn", pronoun: "they", role: "the lab assistant" },
    ],
    making: ["measured", "mixed", "tested", "labelled"],
    containers: [container("rack"), container("tray"), container("box", "boxes")],
    moments: ["During the big experiment", "Late one night", "On inspection day"],
  },
  circus: {
    id: "circus",
    name: "The Circus",
    at: "at the circus",
    places: ["the big top", "the high wire", "the ring", "the caravans"],
    cast: [
      { name: "Madame Zola", pronoun: "she", role: "the ringmaster" },
      { name: "Pip", pronoun: "he", role: "the clown" },
      { name: "Rook", pronoun: "they", role: "the juggler" },
    ],
    making: ["juggled", "balanced", "tossed", "caught"],
    containers: [container("trunk"), container("cart"), container("hoop")],
    moments: ["At the matinee", "During the finale", "Before the doors opened"],
  },
};

export const worldOf = (id: WorldId) => WORLDS[id];
