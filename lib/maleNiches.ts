/**
 * Men's niches: their own locations, outfits, light and lines.
 * A man never gets a woman's niche (bikinis, rompers, stockings); fitNiche() swaps one over.
 * Same safety lines as the women's niches: adults, suggestive, never explicit.
 */

export const MALE_NICHES = [
  "After-Hours Gym & Iron",
  "Grey Sweats & Morning Loft",
  "Surf Break & Sunrise",
  "Rooftop Bar & Tailored Suit",
  "Open Shirt & Penthouse Night",
  "Mountain Cabin & Firepit",
  "Custom",
] as const;

export interface MaleNiche {
  setting: string;
  outfit: string;
  /** Garment by garment, for the detailed prompts. */
  outfitDetail: string;
  action: string;
  light: string;
  vibe: string;
  /** Editorial set and its light. */
  backdrop: string;
  /** A real, busy place for iPhone candids. */
  candidPlace: string;
  lines: [string, string, string, string];
  xHooks: string[];
  reddit: string[];
  ppv: [string, string, string, string];
  sub: number;
}

export const MALE_NICHE: Record<string, MaleNiche> = {
  "After-Hours Gym & Iron": {
    setting: "an empty after-hours strength gym with black rubber floors, chalk dust and a loaded barbell rack",
    outfit: "a sleeveless black training tank and grey athletic shorts, a towel over one shoulder",
    outfitDetail:
      "washed-black cotton muscle tank with dropped armholes, slightly damp at the chest; grey fleece training shorts; lifting chalk on the hands; worn black trainers; a plain steel watch",
    action: "racking a heavy barbell, then wiping his face with the towel and glancing at the lens",
    light: "hard overhead spotlights with deep shadows and chalk haze",
    vibe: "raw, confident after-hours strength training",
    backdrop: "an empty strength gym after hours: loaded barbell racks, black rubber floor, hard overhead spotlights cutting through chalk haze",
    candidPlace: "a busy strength gym: plate racks, chalk buckets, a mirror wall, water bottles on a bench, two lifters training in the background",
    lines: ["You're late. I already warmed up.", "Spot me. Don't touch the bar unless I say.", "Stop staring at my form.", "Same time tomorrow. Don't make me wait."],
    xHooks: ["Gym's closed. I have the key.", "Last set of the night. Count it with me.", "Chalk, iron and no one else here."],
    reddit: ["After-hours pull day", "Empty gym, heavy bar", "Last set before lights out"],
    ppv: ["Warm-up mirror set (6 photos)", "Heavy-day editorial (10 photos)", "Locked In After Hours story arc (5 photos)", "15-second deadlift set video"],
    sub: 8.99,
  },
  "Grey Sweats & Morning Loft": {
    setting: "a sunlit industrial loft kitchen in the morning, exposed brick, a coffee machine steaming",
    outfit: "grey sweatpants and a plain white t-shirt, barefoot",
    outfitDetail:
      "heather-grey cotton sweatpants sitting low on the hips with a drawstring; soft plain white crew-neck t-shirt with natural creases; barefoot on concrete; bedhead hair",
    action: "pouring two coffees at the counter, then turning to hand one to the lens",
    light: "soft morning window light with warm brick bounce",
    vibe: "slow, lazy-morning intimacy",
    backdrop: "a sunlit industrial loft kitchen with exposed brick and steel windows, soft morning light falling across the counter",
    candidPlace: "a busy neighbourhood coffee shop in the morning: espresso machine hissing, pastry case, laptops open, people queuing in the background",
    lines: ["Morning. I made two.", "You stole the blanket again.", "Don't look at my hair.", "Stay for breakfast?"],
    xHooks: ["Grey sweats, two coffees, no plans.", "You stayed over. I made breakfast.", "Morning light hits different in here."],
    reddit: ["Lazy Sunday in the loft", "Coffee for two", "Grey sweats season"],
    ppv: ["Morning coffee set (6 photos)", "Loft lazy-day editorial (10 photos)", "Stay for Breakfast story arc (5 photos)", "15-second coffee pour video"],
    sub: 7.99,
  },
  "Surf Break & Sunrise": {
    setting: "a quiet surf break at sunrise, wet sand, a longboard in the shallows",
    outfit: "a black wetsuit peeled down to the waist over board shorts",
    outfitDetail:
      "black neoprene wetsuit unzipped and peeled to the waist, sleeves hanging; navy board shorts showing at the waistband; salt-wet skin and hair; a leash strapped to one ankle",
    action: "carrying a longboard out of the surf, shaking water from his hair",
    light: "low pink-gold sunrise with sea spray glow",
    vibe: "salt-air, sunrise surf-town freedom",
    backdrop: "an empty surf beach at sunrise, wet sand reflecting a pink-gold sky, soft rolling waves behind him",
    candidPlace: "a surf-town beach car park at sunrise: vans with boards on the roof, wetsuits drying on doors, surfers chatting in the background",
    lines: ["You actually got up for sunrise.", "Want me to teach you? First lesson's free.", "Hold my board. Don't drop it.", "Breakfast tacos after?"],
    xHooks: ["Sunrise session. You're on the beach watching.", "Wetsuit's coming off. The board's staying.", "Best waves are before anyone's awake."],
    reddit: ["Sunrise session", "Empty lineup this morning", "Salt water and sunrise"],
    ppv: ["Sunrise surf set (6 photos)", "Wetsuit editorial (10 photos)", "First Lesson story arc (5 photos)", "15-second paddle-out video"],
    sub: 8.99,
  },
  "Rooftop Bar & Tailored Suit": {
    setting: "a rooftop cocktail bar at night with city skyline views and low lounge seating",
    outfit: "a tailored navy suit with a white shirt open at the collar, no tie",
    outfitDetail:
      "slim-cut navy wool two-piece suit, jacket unbuttoned; crisp white poplin shirt open two buttons at the collar; brown leather belt and polished brown oxfords; a steel dress watch",
    action: "loosening his cuff at the bar rail, then raising his glass to the lens",
    light: "warm bar practicals against a blue city skyline",
    vibe: "sharp, after-work rooftop confidence",
    backdrop: "a rooftop cocktail bar at night: city skyline glowing behind him, warm brass bar lights and low lounge seating",
    candidPlace: "a busy rooftop bar at night: backlit bottles, a bartender shaking a drink, groups laughing at high tables in the background",
    lines: ["You found the rooftop. I'm impressed.", "What are you drinking? I'm buying.", "Meeting ran late. Worth the wait?", "One more round, then I'll walk you home."],
    xHooks: ["Meeting's over. Tie's off.", "Rooftop, skyline, one empty seat next to me.", "I'm buying. You're choosing."],
    reddit: ["Rooftop after work", "Navy suit, city lights", "Last round on the roof"],
    ppv: ["After-work rooftop set (6 photos)", "Tailored suit editorial (10 photos)", "Last Round story arc (5 photos)", "15-second cuff-loosening video"],
    sub: 11.99,
  },
  "Open Shirt & Penthouse Night": {
    setting: "a dark penthouse at night with floor-to-ceiling windows over city lights",
    outfit: "an open black silk shirt with tailored black trousers, barefoot",
    outfitDetail:
      "black silk shirt worn fully open with soft liquid drape and sleeves rolled; high-waisted tailored black trousers; barefoot on dark oak floors; a thin silver chain",
    action: "pouring a whiskey by the window, then looking back over his shoulder",
    light: "city glow through the glass with one warm floor lamp",
    vibe: "dark, quiet-luxury late-night tension",
    backdrop: "a dark penthouse living room at night, floor-to-ceiling windows full of city lights, one warm lamp low in the frame",
    candidPlace: "a moody hotel lounge at night: velvet booths, brass lamps, a pianist playing and couples talking in the background",
    lines: ["You came up. Good.", "Lights stay low. The view's better.", "Pour you one?", "Stay till the city goes quiet."],
    xHooks: ["Penthouse, one lamp on, shirt off the hanger.", "City's loud. It's quiet up here.", "Whiskey's poured. Door's open."],
    reddit: ["Night view from up here", "Black silk, city lights", "Late one in the penthouse"],
    ppv: ["Night window set (6 photos)", "Black silk editorial (10 photos)", "Lights Low story arc (5 photos)", "15-second whiskey pour video"],
    sub: 12.99,
  },
  "Mountain Cabin & Firepit": {
    setting: "a timber mountain cabin at dusk with a firepit glowing on the deck and pine forest behind",
    outfit: "an open red-and-black flannel shirt over a white tee and dark jeans",
    outfitDetail:
      "brushed-cotton red-and-black buffalo-check flannel worn open with sleeves pushed up; plain white crew t-shirt; dark selvedge jeans; leather work boots; a canvas watch strap",
    action: "splitting a log by the firepit, then sitting back with a mug and looking at the lens",
    light: "warm firelight against blue mountain dusk",
    vibe: "rugged, cosy mountain-cabin warmth",
    backdrop: "a timber cabin deck at dusk, a firepit glowing, pine trees and blue mountains fading behind him",
    candidPlace: "a busy mountain-town lodge bar: antler lamps, a stone fireplace, skiers in jackets laughing and holding drinks in the background",
    lines: ["Fire's going. Get over here.", "No signal up here. Shame.", "Hold the mug, it's hot.", "One more night?"],
    xHooks: ["No signal, one fire, one cabin.", "Flannel season. Fire's lit.", "Snowed in. Not complaining."],
    reddit: ["Cabin weekend", "Firepit and flannel", "No signal, no problem"],
    ppv: ["Firepit set (6 photos)", "Flannel cabin editorial (10 photos)", "Snowed In story arc (5 photos)", "15-second log-split video"],
    sub: 8.99,
  },
};

/** A niche that suits the model: a man never keeps a woman's niche, and the other way round. */
export function fitNiche(niche: string, male: boolean, womensNiches: readonly string[]): string {
  if (male) return (MALE_NICHES as readonly string[]).includes(niche) ? niche : MALE_NICHES[0];
  return womensNiches.includes(niche) ? niche : womensNiches[0];
}
