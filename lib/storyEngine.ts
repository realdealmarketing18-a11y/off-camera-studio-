// Story Engine — turns a model (or two) into a 3-part story arc that sells:
// a free hook with a poll that makes fans choose, a wall teaser that opens a loop,
// and a 5-frame PPV that escalates and ends on a cliffhanger.
//
// House lines (enforced here, not left to the writer):
// - suggestive and teasing, never explicit — the tension is the product
// - every part opens with the AI-disclosure line, adults only (age phrase from lib/age)
// - duo arcs use only premises that work for adult best friends / travel partners

import { adultAgeShort } from "./age";
import { resolveVal } from "./catalog";
import type { Model, StoryArc } from "./types";

export type Heat = "Flirty" | "Spicy" | "Sizzling";
export type Pov = "Her story" | "You POV" | "Her texts" | "Diary";

export const HEATS: { id: Heat; hint: string }[] = [
  { id: "Flirty", hint: "Playful glances, sundress energy, a wink" },
  { id: "Spicy", hint: "Satin, lamplight, a slow tease" },
  { id: "Sizzling", hint: "Lace and shadows — the most daring tease, still no explicit content" },
];

export const POVS: { id: Pov; hint: string }[] = [
  { id: "Her story", hint: "Told about her, like a scene" },
  { id: "You POV", hint: "The fan is in the room with her" },
  { id: "Her texts", hint: "Late-night message thread" },
  { id: "Diary", hint: "Her own words, confessional" },
];

interface Premise {
  id: string;
  label: string;
  /** scene preset in lib/catalog SCENES that fits the photos */
  scene: string;
  duoOk: boolean;
  places: string[];
  /** title options; {first} {place} {b} are filled in */
  titles: string[];
  hooks: string[];
  /** third person */
  setup: string;
  /** first person, her voice */
  me: string;
  /** second person, the fan */
  you: string;
  question: string;
  poll: [string, string, string];
  teasers: string[];
  /** 5 beats, escalating; the last is the cliffhanger */
  frames: [string, string, string, string, string];
  cliffhanger: string;
}

const PREMISES: Premise[] = [
  {
    id: "power-outage",
    label: "The power outage",
    scene: "penthouse-satin",
    duoOk: true,
    places: ["the Malibu house", "a Miami high-rise", "the hotel penthouse"],
    titles: ["Lights Out at {place}", "The Blackout Hour"],
    hooks: ["The grid died at golden hour. {first} didn't light a single candle.", "No power. No signal. Just {first} and the last of the sunset."],
    setup: "{place} went dark at golden hour. Candles, city lights, and {first} deciding not to change out of {outfit}.",
    me: "the power's out at {place}. i have one candle, a lot of {outfit}, and zero plans to sleep.",
    you: "The lights cut out at {place} and the only thing you can see is {first}, lit by the window, already looking at you.",
    question: "What should she do until the lights come back?",
    poll: ["Candles only", "Balcony, city lights", "Wait it out in the dark"],
    teasers: ["The generator can wait. The rest of the blackout is on the wall.", "You voted. The lights stayed off."],
    frames: [
      "Silhouette at the window, last light of sunset, city glittering behind her",
      "Lighting the first candle, glance over the shoulder toward camera",
      "{outfit} catching candlelight on the sofa arm, slow smile",
      "Close crop: strap off one shoulder, eyes on camera, flame in the foreground",
      "Lights flicker back on — she reaches for the switch… and turns them off again",
    ],
    cliffhanger: "The lights came back at 11:52. She turned them off at 11:53.",
  },
  {
    id: "lost-bet",
    label: "The lost bet",
    scene: "bikini-rocks",
    duoOk: true,
    places: ["Cabo", "Tulum", "the Amalfi coast"],
    titles: ["The {place} Bet", "Loser Picks Nothing"],
    hooks: ["One bet. {first} lost. The timeline picks her punishment.", "She swore she'd win. Now the loser has to post whatever you choose."],
    setup: "{first} bet she could outlast everyone at {place}. She lost by four minutes. The deal: the timeline picks the dare.",
    me: "ok i lost the bet. rules are rules. you pick what i have to post from {place}. be nice. (don't be nice)",
    you: "You won the bet in {place}. {first} owes you one dare — and she's waiting to hear it.",
    question: "Pick her dare:",
    poll: ["Swimsuit she said she'd never wear", "Sunset shoot, no retakes", "You choose the caption"],
    teasers: ["The dare won. Her pride didn't. Full set on the wall.", "She paid the bet. In {outfit}."],
    frames: [
      "Arms crossed, mock-annoyed pout, {place} beach behind her",
      "Holding up the dare written on a card, trying not to laugh",
      "Walking the shoreline in {outfit}, looking back to check you're watching",
      "Wet hair, sitting on the rocks, owning it now",
      "She flips the card over: 'Rematch tomorrow. Higher stakes.'",
    ],
    cliffhanger: "She lost the bet. She wants a rematch. The stakes go up tomorrow.",
  },
  {
    id: "wrong-room",
    label: "The wrong hotel room",
    scene: "penthouse-satin",
    duoOk: false,
    places: ["a Vegas suite", "a Paris boutique hotel", "a Dubai tower"],
    titles: ["Room 1204", "Wrong Key, Right Night"],
    hooks: ["Her key card opened the wrong suite. She didn't leave.", "{first} walked into the wrong room at {place}. The owner hasn't come back yet."],
    setup: "Her key card opened the wrong suite at {place}. Champagne on ice, a view of the strip, and a note addressed to someone else. {first} reads it anyway.",
    me: "my key opened the wrong room at {place} and there's champagne here with a note that is NOT for me. should i leave. (i'm not leaving)",
    you: "You open your suite door at {place} and {first} is already on your balcony, holding your champagne.",
    question: "Should she stay?",
    poll: ["Stay and pour a glass", "Leave a note back", "Hide when the door opens"],
    teasers: ["The note said '9pm.' It's 8:55. Full set on the wall.", "Wrong room. She made it hers."],
    frames: [
      "Doorway, key card in hand, surprised half-smile",
      "Reading the note by the window, champagne bubbles catching light",
      "Barefoot on the bed edge in {outfit}, glass raised to camera",
      "Balcony, city lights, looking back toward the door",
      "The door handle turns — she raises a finger to her lips",
    ],
    cliffhanger: "The door opened at 9:00. Who walked in is Part 4.",
  },
  {
    id: "storm-lockin",
    label: "Stuck inside the storm",
    scene: "lingerie-lamp",
    duoOk: true,
    places: ["a mountain cabin", "a beach villa", "a London flat"],
    titles: ["Storm Locked", "48 Hours Inside"],
    hooks: ["Roads closed. Power flickering. {first} has a fireplace and nowhere to be.", "The storm trapped her inside for 48 hours. She documented every one."],
    setup: "The storm closed every road out of {place}. Fireplace, oversized knit, and {first} with 48 hours and nobody to answer to.",
    me: "roads are closed. i'm stuck at {place} with a fireplace and terrible wifi. keep me company?",
    you: "The storm shut the roads and now you're stuck at {place} with {first}, one fireplace and one blanket.",
    question: "How should she spend the storm?",
    poll: ["Fireside, wine, slow night", "Cozy knit, no makeup", "Dress up for nobody"],
    teasers: ["Hour 31 of the storm. Things got cozy. Full set on the wall.", "The wifi died. The camera didn't."],
    frames: [
      "Window fogged, snow or rain outside, mug in hand",
      "Oversized knit slipping off one shoulder by the fire",
      "Lamp light, {outfit}, curled up on the rug",
      "Close-up: firelight on her face, eyes half-closed, smile",
      "Phone buzzes: 'Roads open at dawn.' She puts it face-down",
    ],
    cliffhanger: "The roads opened at dawn. She hasn't left.",
  },
  {
    id: "rival",
    label: "The rival",
    scene: "yacht-sunset",
    duoOk: false,
    places: ["a charter yacht", "a rooftop launch party", "a fashion week afterparty"],
    titles: ["Same Deck, Different Rules", "The Rival"],
    hooks: ["Same yacht. Same sunset. {first} did not plan to share the deck.", "Her rival wore the same color. Only one of them is leaving with the spotlight."],
    setup: "Last-minute invite to {place}. Her rival already has the best spot and the same dress. {first} has a plan.",
    me: "guess who's on the same yacht as me. in the same color. i need a new look in 10 minutes. help.",
    you: "You're on {place} when {first} pulls you aside: 'Pretend we came together. Just for tonight.'",
    question: "How does she win the night?",
    poll: ["Outfit change, full reveal", "Steal the sunset spot", "Ignore her completely"],
    teasers: ["The rivalry stays private. The set doesn't.", "She changed. The whole deck noticed."],
    frames: [
      "Side-eye across the deck, sunset flare",
      "Quick change below deck, mirror shot, determined look",
      "Walking up the stairs in {outfit}, every head turning",
      "Bow of the boat, wind in her hair, owning the golden hour",
      "Her rival sends a drink over with a note: 'Round two?'",
    ],
    cliffhanger: "Her rival sent a note: 'Round two.' She already said yes.",
  },
  {
    id: "after-hours-gym",
    label: "After-hours lock-in",
    scene: "gym-romper",
    duoOk: true,
    places: ["the boutique studio", "a private gym", "a rooftop fitness club"],
    titles: ["The Lock-In", "One Last Set"],
    hooks: ["The doors locked at midnight. {first} still had one set left.", "She has the keys to {place}. Nobody else does."],
    setup: "{place} locked at midnight and {first} is the only one with keys. Music up, lights low, one last set.",
    me: "locked in at {place}. music up, lights down. pick my last set and i'll film it.",
    you: "{first} lets you into {place} after closing. 'Spot me. Don't tell anyone.'",
    question: "Pick her last set:",
    poll: ["Squats, mirror view", "Stretch & cooldown", "Pilates reformer"],
    teasers: ["Doors locked. Full lock-in sequence on the wall.", "The last set ran long."],
    frames: [
      "Keys spinning on her finger, dark gym behind her",
      "Mirror wall, mid-squat in {outfit}, focus face",
      "Water break, glow of sweat, looking up at camera",
      "Floor stretch, low angle, cheeky grin",
      "Security light clicks on — she freezes, laughing",
    ],
    cliffhanger: "Security light came on at 1am. Someone else has a key.",
  },
  {
    id: "photoshoot-off-script",
    label: "The shoot goes off-script",
    scene: "flash-nightlife",
    duoOk: true,
    places: ["a downtown studio", "a neon bar", "an empty warehouse set"],
    titles: ["Off Script", "The Shots They Didn't Book"],
    hooks: ["The brand wrapped at 10. {first} kept shooting.", "The photographer left the camera running. She noticed."],
    setup: "The paid shoot at {place} wrapped at 10. The photographer left. {first} found the remote and kept going.",
    me: "the shoot wrapped but the lights are still up. i have the remote. you're my art director now.",
    you: "Everyone left {place}. {first} hands you the camera: 'Your turn. Direct me.'",
    question: "Direct her next shot:",
    poll: ["Flash, harsh, editorial", "Neon, moody, slow", "Candid, no posing"],
    teasers: ["The unbooked shots. Only on the wall.", "These weren't on the shot list."],
    frames: [
      "Behind-the-scenes: lights being packed, her still in look one",
      "Picks up the remote, smirk at the lens",
      "Hard flash, {outfit}, high-fashion pose",
      "Neon wash, sitting on an apple box, head tilted",
      "The camera's memory card fills up mid-shot",
    ],
    cliffhanger: "The card filled up mid-shot. There's a second card.",
  },
  {
    id: "masquerade",
    label: "The masquerade",
    scene: "flash-nightlife",
    duoOk: false,
    places: ["a Venetian palazzo", "a members-only club", "a New Orleans ballroom"],
    titles: ["Masks On", "Nobody Knows It's Her"],
    hooks: ["Masks on. Names off. {first} can be anyone tonight.", "At the masquerade, nobody knows it's her. That's the point."],
    setup: "A masquerade at {place}. Masks on, phones checked at the door, and {first} decides tonight she's someone else.",
    me: "at a masquerade. nobody knows it's me. tell me who to be tonight.",
    you: "Across the ballroom at {place}, a woman in a gold mask raises her glass at you. It's {first}.",
    question: "Who should she be tonight?",
    poll: ["The mystery guest", "The one who never dances", "The one who leaves first"],
    teasers: ["The mask stayed on. Almost everything else is on the wall.", "Midnight unmasking — subscribers only."],
    frames: [
      "Tying the mask in a gilded mirror",
      "Entering the ballroom, {outfit}, every eye on her",
      "Dancing alone, candlelit chandeliers, motion blur",
      "Balcony, mask lifted halfway, eyes only",
      "Midnight bell — she unties the mask… cut to black",
    ],
    cliffhanger: "The unmasking was at midnight. You'll see it first.",
  },
  {
    id: "fake-date",
    label: "The fake date",
    scene: "penthouse-satin",
    duoOk: false,
    places: ["a rooftop restaurant", "a gallery opening", "a wedding in Napa"],
    titles: ["Pretend Date", "Just For Tonight"],
    hooks: ["She needs a date for one night. It's supposed to be fake.", "{first} hired a fake date. Then the fake date got real."],
    setup: "{first} needs a date for {place} so her ex stops asking. It's fake. Strictly fake. Mostly fake.",
    me: "i need a date for {place} so my ex stops asking. it's fake. you in?",
    you: "{first} texts you: 'I need you to be my date at {place}. It's fake. Wear black.'",
    question: "What should she wear to the fake date?",
    poll: ["Little black dress", "Backless satin", "Something her ex hates"],
    teasers: ["The date was fake. The photos aren't.", "Her ex saw. Full night on the wall."],
    frames: [
      "Getting ready, mirror, earrings in",
      "Arrival, {outfit}, arm out for her date",
      "Laughing at the table, candlelight, eyes on camera",
      "Her ex in soft focus behind — she leans in closer",
      "Walking out, she whispers: 'Same time next week?'",
    ],
    cliffhanger: "She said it was one night. She just booked next Saturday.",
  },
  {
    id: "road-trip",
    label: "Road trip, one room left",
    scene: "bikini-rocks",
    duoOk: true,
    places: ["Highway 1", "the Nevada desert", "the Florida Keys"],
    titles: ["One Room Left", "Mile Marker 42"],
    hooks: ["Road trip. One motel. One room left.", "{first} planned every stop on {place}. Except tonight."],
    setup: "The road trip down {place} hit a sold-out town. One motel, one room left, one neon sign flickering.",
    me: "road trip update: every hotel on {place} is booked. there's one room left. i'm taking it.",
    you: "You and {first} hit {place} at midnight. The motel clerk slides over one key.",
    question: "Next stop?",
    poll: ["Desert sunrise", "Diner at 2am", "Skinny-dip pool (swimsuits on)"],
    teasers: ["One room. Full road trip set on the wall.", "The motel pool was closed. She didn't read the sign."],
    frames: [
      "Bare feet on the dashboard, sunglasses, open road",
      "Neon motel sign, key dangling from her finger",
      "Motel pool at night in {outfit}, turquoise glow",
      "Sunrise on the hood of the car, hair messy",
      "Map with a new circle drawn: 'Detour?'",
    ],
    cliffhanger: "She circled a new town on the map. It wasn't on the plan.",
  },
  {
    id: "secret-admirer",
    label: "The secret admirer",
    scene: "lingerie-lamp",
    duoOk: false,
    places: ["her apartment", "a hotel in Milan", "her dressing room"],
    titles: ["Unsigned", "Someone Keeps Sending Roses"],
    hooks: ["Someone keeps sending her roses. No name. Just a time.", "The third bouquet came with a dress and a note: 'Wear this.'"],
    setup: "Three bouquets in three days at {place}. Today's came with a box: a dress, and a card that says 'Wear this. 9pm.'",
    me: "someone sent me a dress with a note that says 'wear this, 9pm.' do i wear it??",
    you: "You sent {first} a dress with no name on the card. At 9pm, she posts a photo wearing it.",
    question: "Does she wear the dress?",
    poll: ["Wear it", "Wear it — and add something", "Send it back"],
    teasers: ["She wore it. 9pm. Full set on the wall.", "The card had a second line."],
    frames: [
      "Bouquets lined up on the counter, curious look",
      "Untying the ribbon on the box",
      "Mirror, {outfit}, adjusting the strap",
      "Lamplight, sitting on the bed edge, waiting, glancing at the clock",
      "9:00 — a knock at the door",
    ],
    cliffhanger: "The knock came at 9:00 sharp. She opened it.",
  },
  {
    id: "vacation-diary",
    label: "Vacation, no rules",
    scene: "yacht-sunset",
    duoOk: true,
    places: ["Mykonos", "Bora Bora", "St. Tropez"],
    titles: ["No Rules in {place}", "What Happens in {place}"],
    hooks: ["Phone off. Rules off. 5 days in {place}.", "{first} made one rule for {place}: say yes to everything."],
    setup: "Five days in {place}. {first} made one rule: say yes to every invitation. Day 1 just started.",
    me: "5 days in {place}. new rule: i say yes to everything. you get to suggest.",
    you: "{first} lands in {place} and sends you one message: 'Tell me what to say yes to.'",
    question: "What should she say yes to first?",
    poll: ["Sunset boat party", "Private beach dinner", "Dancing till sunrise"],
    teasers: ["Day 3 got out of hand. Full set on the wall.", "She said yes. Every time."],
    frames: [
      "Arrival, white linen, wind, sea behind",
      "Boat deck, {outfit}, champagne in hand",
      "Golden hour swim, hair slicked back",
      "Night: dancing, motion blur, lights",
      "Sunrise, heels in hand, walking home: 'Day 4?'",
    ],
    cliffhanger: "Day 4 starts tomorrow. The rule still stands.",
  },
  {
    id: "dare-night",
    label: "Truth or dare",
    scene: "flash-nightlife",
    duoOk: true,
    places: ["a girls' night in", "a hotel suite after the club", "a rooftop at 2am"],
    titles: ["Truth or Dare", "She Always Picks Dare"],
    hooks: ["{first} always picks dare. Tonight you write them.", "Truth or dare at {place}. She hasn't picked truth once."],
    setup: "Late night at {place}. Truth or dare, and {first} has picked dare five times in a row.",
    me: "truth or dare at 2am. i always pick dare. give me one.",
    you: "It's your turn. {first} looks right at you: 'Dare.'",
    question: "Truth or dare?",
    poll: ["Dare", "Truth", "Double dare"],
    teasers: ["She picked dare. Again. Full set on the wall.", "The dare you voted for — done."],
    frames: [
      "Bottle spinning on a glass table, neon reflections",
      "Pointing at the camera: 'Your turn'",
      "Mid-dare in {outfit}, laughing, covering her face",
      "Flash photo, caught off guard, then a slow smile",
      "She spins the bottle — it stops on you",
    ],
    cliffhanger: "The bottle stopped on you. Next dare is yours.",
  },
  {
    id: "assistant-overtime",
    label: "Working late",
    scene: "penthouse-satin",
    duoOk: false,
    places: ["a glass office tower", "a design studio", "a law firm penthouse"],
    titles: ["Overtime", "After the Building Empties"],
    hooks: ["Everyone went home. {first} didn't.", "The deadline is midnight. The office is empty. She's still in heels."],
    setup: "Deadline at midnight, the whole floor of {place} is empty, and {first} kicked her heels off an hour ago.",
    me: "still at the office. everyone's gone. heels off, blazer off. keep me awake?",
    you: "You come back to {place} for your keys. {first} is the only one there, heels off, on your desk.",
    question: "How does she finish the night?",
    poll: ["Finish the work", "Rooftop break", "Leave it for tomorrow"],
    teasers: ["The deadline moved. She didn't. Full set on the wall.", "The cleaning crew never came."],
    frames: [
      "City at night through floor-to-ceiling glass, desk lamp",
      "Heels off, feet up, pen between her teeth",
      "Blazer off, {outfit}, sitting on the desk edge",
      "Window reflection, city lights on her skin",
      "Elevator dings — someone's coming up",
    ],
    cliffhanger: "The elevator was coming up. At midnight.",
  },
  {
    id: "festival",
    label: "Lost at the festival",
    scene: "flash-nightlife",
    duoOk: true,
    places: ["the desert festival", "a Miami music week party", "an Ibiza closing night"],
    titles: ["Lost the Group", "Backstage Pass"],
    hooks: ["She lost her group, found a backstage pass, and didn't text back.", "{first} has one wristband and no plan."],
    setup: "{first} lost her friends at {place} and found a backstage wristband on the ground. She's going in.",
    me: "lost my friends at {place}. found a backstage pass. going in. wish me luck.",
    you: "{first} grabs your hand at {place}: 'I found a pass. Come on.'",
    question: "Where does she go?",
    poll: ["Backstage", "Front row", "Find the after-party"],
    teasers: ["Backstage was worth it. Full set on the wall.", "The headliner noticed her."],
    frames: [
      "Crowd, lasers, wristband held up",
      "Security nod, slipping through the curtain",
      "Backstage mirror lights, {outfit}, glitter",
      "Side of stage, confetti in the air, eyes on camera",
      "An after-party invite pressed into her hand",
    ],
    cliffhanger: "The invite says 'Villa. 4am.' She's going.",
  },
  {
    id: "spa-day",
    label: "Private spa day",
    scene: "lingerie-lamp",
    duoOk: true,
    places: ["a Beverly Hills spa", "a Bali villa", "a Swiss lake retreat"],
    titles: ["Do Not Disturb", "The Spa Booked Out For Her"],
    hooks: ["The spa closed to everyone but {first}.", "Robe on. Phone on silent. 'Do not disturb' on the door."],
    setup: "{first} booked out {place} for an afternoon. Robe, steam, cucumber water, and a 'do not disturb' sign.",
    me: "booked the whole spa for myself. robe on, do not disturb. what's first?",
    you: "{first} slips you the key card to {place}: 'Private spa. 3pm. Don't be late.'",
    question: "What's first?",
    poll: ["Steam room", "Rooftop pool", "Massage table"],
    teasers: ["Do not disturb. Unless you subscribe.", "Hour two of the spa day — on the wall."],
    frames: [
      "Robe, slippers, hair up, walking the stone corridor",
      "Steam room, soft focus, droplets on glass",
      "Poolside in {outfit}, sunlight on water",
      "Lamp-lit lounge, robe loose, relaxed smile",
      "Knock on the door: 'Your 5pm is here'",
    ],
    cliffhanger: "She didn't book a 5pm. Someone did.",
  },
];

const OUTFITS: Record<Heat, string[]> = {
  Flirty: ["a sundress", "a fitted romper", "a crop top and denim", "a silk slip dress"],
  Spicy: ["black satin", "a backless dress", "a sheer-sleeve bodysuit", "a lace-trim camisole"],
  Sizzling: ["a lace bralette set under an open robe", "lingerie-inspired satin", "a sheer robe over a matching set", "a corset top and silk"],
};

const PRICES: Record<Heat, number> = { Flirty: 7.99, Spicy: 12.99, Sizzling: 19.99 };

export const PREMISE_OPTIONS = PREMISES.map(({ id, label, duoOk }) => ({ id, label, duoOk }));

export interface StoryOptions {
  models: Model[];
  premiseId?: string;
  heat: Heat;
  pov: Pov;
  /** premise ids this model has already used, so we can avoid them */
  used?: string[];
  seed?: number;
}

function pick<T>(list: T[], rand: () => number): T {
  return list[Math.floor(rand() * list.length)];
}

function makeRand(seed: number) {
  let s = seed >>> 0 || 1;
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 4294967296;
  };
}

function firstName(model: Model) {
  return model.name.split(" ")[0];
}

export function availablePremises(duo: boolean, used: string[] = []) {
  return PREMISES.filter((p) => (!duo || p.duoOk)).map((p) => ({ ...p, used: used.includes(p.id) }));
}

export function generateStory(options: StoryOptions): Partial<StoryArc> & { premiseId: string } {
  const { models, pov } = options;
  const duo = models.length > 1;
  // Duo arcs are best friends / travel partners: cap them at Spicy.
  const heat: Heat = duo && options.heat === "Sizzling" ? "Spicy" : options.heat;
  const rand = makeRand(options.seed ?? Date.now());
  const pool = PREMISES.filter((p) => !duo || p.duoOk);
  const fresh = pool.filter((p) => !(options.used ?? []).includes(p.id));
  const premise =
    pool.find((p) => p.id === options.premiseId) ?? pick(fresh.length ? fresh : pool, rand);

  const lead = models[0];
  const buddy = models[1];
  const first = duo ? `${firstName(lead)} & ${firstName(buddy)}` : firstName(lead);
  const place = pick(premise.places, rand);
  const outfit = pick(OUTFITS[heat], rand);
  const job = resolveVal(lead.occupation, lead.customOccupation).toLowerCase();

  const fill = (text: string) =>
    text
      .replaceAll("{first}", first)
      .replaceAll("{place}", place)
      .replaceAll("{outfit}", outfit)
      .replaceAll("{job}", job)
      .replaceAll("{b}", buddy ? firstName(buddy) : "");

  const disclosure = duo
    ? `Fictional AI personas · ${models.map((m) => `${m.name}, ${adultAgeShort(m.age)} adult`).join(" and ")} · adult best friends / travel partners.`
    : `Fictional AI persona · ${lead.name}, ${adultAgeShort(lead.age)} adult.`;

  let opening: string;
  if (pov === "You POV") opening = fill(premise.you);
  else if (pov === "Diary") opening = `Dear diary — ${fill(premise.me)}`;
  else if (pov === "Her texts")
    opening = `[11:47 PM] ${duo ? firstName(lead) : first}: ${fill(premise.me)}\n[11:48 PM] ${duo ? firstName(lead) : first}: vote below 👇`;
  else opening = fill(premise.setup);

  const price = (PRICES[heat] + (duo ? 7 : 0)).toFixed(2);
  const frames = premise.frames.map((frame, i) => `Frame ${i + 1} · ${fill(frame)}`);
  const duoNote = duo ? " Two adult best friends on the trip together — friendship framing only." : "";

  return {
    premiseId: premise.id,
    heat,
    pov,
    title: fill(pick(premise.titles, rand)),
    hook: fill(pick(premise.hooks, rand)),
    modelIds: models.map((m) => m.id),
    duo,
    draftPrice: `$${price}`,
    parts: [
      {
        title: "Part 1 · Free X hook + poll",
        channel: "X · Free",
        copy: `${disclosure}\n\n${opening}\n\n${fill(premise.question)}`,
        poll: premise.poll.map(fill),
      },
      {
        title: "Part 2 · Fanvue wall teaser",
        channel: "Fanvue · Wall teaser",
        copy: `AI-disclosed teaser. One frame: ${fill(premise.frames[2])}. No logos, no text on image.${duoNote}\nCaption: “${fill(pick(premise.teasers, rand))}”`,
      },
      {
        title: `Part 3 · Paid 5-photo Fanvue PPV · ${heat}`,
        channel: "Fanvue · PPV",
        price: `$${price}`,
        copy: `Draft PPV for adult subscribers. Five frames that build, clearly adult, AI-disclosed, suggestive not explicit.${duoNote}\nCliffhanger caption: “${fill(premise.cliffhanger)}”`,
        photoSequence: frames,
      },
    ],
  };
}
