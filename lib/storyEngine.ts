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
import { forGender } from "./pro";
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
  /** her direct, teasing lines to the fan — flirty, never explicit */
  flirts: string[];
}

const PREMISES: Premise[] = [
  {
    id: "power-outage",
    label: "The power outage",
    scene: "penthouse-satin",
    duoOk: true,
    places: ["the Malibu house", "a Miami high-rise", "the hotel penthouse"],
    titles: ["She Turned the Lights Back Off", "The Blackout Nobody Reported", "Lights Out. Nobody Moved."],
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
    flirts: ["i'm scared of the dark. come keep me company? 🕯️", "one candle left. guess we'll have to sit really close.", "no lights means no one sees you staring. stare anyway."],
  },
  {
    id: "lost-bet",
    label: "The lost bet",
    scene: "bikini-rocks",
    duoOk: true,
    places: ["Cabo", "Tulum", "the Amalfi coast"],
    titles: ["{first} Lost on Purpose", "The Bet You Should Never Accept", "Loser Does What the Winner Says"],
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
    flirts: ["i lost on purpose. don't tell anyone 😇", "go easy on me. actually… don't.", "loser does whatever the winner says. so… what do you say?"],
  },
  {
    id: "wrong-room",
    label: "The wrong hotel room",
    scene: "penthouse-satin",
    duoOk: false,
    places: ["a Vegas suite", "a Paris boutique hotel", "a Dubai tower"],
    titles: ["She Wasn't Supposed to Be in Your Room", "Wrong Room. She Stayed Anyway.", "Room 1204 Never Checked Out"],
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
    flirts: ["this isn't my room. but it could be ours 🔑", "the champagne's already open. shame to waste it.", "if the owner comes back, you're my alibi."],
  },
  {
    id: "storm-lockin",
    label: "Stuck inside the storm",
    scene: "lingerie-lamp",
    duoOk: true,
    places: ["a mountain cabin", "a beach villa", "a London flat"],
    titles: ["Trapped 48 Hours With {first}", "The Storm Was the Safe Part", "Nobody Could Leave. Nobody Wanted To."],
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
    flirts: ["48 hours, one blanket. i call the middle.", "the roads are closed. i'm not complaining. are you?", "thunder makes me cuddly. you've been warned ⛈️"],
  },
  {
    id: "rival",
    label: "The rival",
    scene: "yacht-sunset",
    duoOk: false,
    places: ["a charter yacht", "a sunset yacht launch party", "a superyacht afterparty off the coast"],
    titles: ["She Hates You. She Wore That Anyway.", "Enemies Don't Look at You Like That", "She Came to Win. Then She Saw You."],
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
    flirts: ["i hate how much i like losing to you.", "admit it. you only compete so you can watch me.", "winner buys dinner. loser picks dessert 😏"],
  },
  {
    id: "after-hours-gym",
    label: "After-hours lock-in",
    scene: "gym-romper",
    duoOk: true,
    places: ["the boutique studio", "a private gym", "a rooftop fitness club"],
    titles: ["The Trainer Locked the Door", "Locked In the Gym After Midnight", "One More Rep. Then Lights Out."],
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
    flirts: ["spot me? i promise i'll make it worth it.", "i'm all sweaty and you're still staring. bold.", "last set's for you. count out loud."],
  },
  {
    id: "photoshoot-off-script",
    label: "The shoot goes off-script",
    scene: "flash-nightlife",
    duoOk: true,
    places: ["a downtown studio", "a neon bar", "an empty warehouse set"],
    titles: ["The Photographer Left. {first} Didn't Stop.", "The Shots They Were Told to Delete", "Off Script and Out of Control"],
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
    flirts: ["the photographer left. you're holding the camera now 📸", "tell me where to look. (i already know.)", "off-script is my favorite script."],
  },
  {
    id: "masquerade",
    label: "The masquerade",
    scene: "flash-nightlife",
    duoOk: false,
    places: ["a Venetian palazzo", "a members-only club", "a New Orleans ballroom"],
    titles: ["Nobody Knew Who Was Under the Mask", "She Took Off the Mask First", "Masks On. Rules Off."],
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
    flirts: ["you'll never guess who's behind the mask. try anyway.", "find me before midnight and i'll take it off 🎭", "the mask stays on. the rest of the night is up to you."],
  },
  {
    id: "fake-date",
    label: "The fake date",
    scene: "penthouse-satin",
    duoOk: false,
    places: ["a rooftop restaurant", "a gallery opening", "a wedding in Napa"],
    titles: ["The Fake Date Forgot It Was Fake", "Just Pretend… Until She Didn't", "Fake Date. Real Problem."],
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
    flirts: ["we're pretending, right? then why am i blushing?", "hold my hand. for the act. obviously.", "fake date, real butterflies. rude."],
  },
  {
    id: "road-trip",
    label: "Road trip, one room left",
    scene: "bikini-rocks",
    duoOk: true,
    places: ["Highway 1", "the Nevada desert", "the Florida Keys"],
    titles: ["One Room Left. Nobody Complained.", "Mile 42: Where the Rules Ended", "The Motel With One Key"],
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
    flirts: ["one bed left at the motel. i don't snore. much.", "you drive, i'll pick the music. and the stops 😘", "every mile with you is my favorite mile."],
  },
  {
    id: "secret-admirer",
    label: "The secret admirer",
    scene: "lingerie-lamp",
    duoOk: false,
    places: ["her apartment", "a hotel in Milan", "her dressing room"],
    titles: ["The Roses Came With a Room Key", "She Found Out Who Sent the Roses", "Unsigned. Unforgettable. Unhinged."],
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
    flirts: ["you've been leaving the notes, haven't you?", "if it isn't you, i'm going to be very disappointed.", "i wrote one back. it's under your door 💌"],
  },
  {
    id: "vacation-diary",
    label: "Vacation, no rules",
    scene: "yacht-sunset",
    duoOk: true,
    places: ["Mykonos", "Bora Bora", "St. Tropez"],
    titles: ["{first} Broke Every Rule in {place}", "The Vacation Nobody Can Post", "What Happened in {place} Is On Here"],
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
    flirts: ["wish you were here. no really. come here.", "sunset, sea salt, and nobody to show my tan to. tragic.", "dear diary: i keep thinking about one subscriber 🌅"],
  },
  {
    id: "dare-night",
    label: "Truth or dare",
    scene: "flash-nightlife",
    duoOk: true,
    places: ["a girls' night in", "a hotel suite after the club", "a rooftop at 2am"],
    titles: ["{first} Always Picks Dare", "The Dare Nobody Else Would Take", "Nobody Says No to {first}"],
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
    flirts: ["truth: i've been waiting for you to pick dare.", "double dare me. i dare you.", "i never back down. test me 😈"],
  },
  {
    id: "assistant-overtime",
    label: "Working late",
    scene: "penthouse-satin",
    duoOk: false,
    places: ["a glass office tower", "a design studio", "a law firm penthouse"],
    titles: ["The Assistant Locked the Office Door", "Overtime Was Never About the Work", "She Stayed Late for One Reason"],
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
    flirts: ["working late again? me too. coincidence 😇", "the office is empty. you can stop pretending to work.", "i'll stay as late as you need me."],
  },
  {
    id: "festival",
    label: "Lost at the festival",
    scene: "flash-nightlife",
    duoOk: true,
    places: ["the desert festival", "a Miami music week party", "an Ibiza closing night"],
    titles: ["The Encore Nobody Was Supposed to See", "Backstage With No Wristband", "Lost the Group. Found the Afterparty."],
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
    flirts: ["lost my friends. found you. fair trade 🎶", "glitter everywhere. you'll be finding it for days.", "dance with me before the headliner. no excuses."],
  },
  {
    id: "spa-day",
    label: "Private spa day",
    scene: "lingerie-lamp",
    duoOk: true,
    places: ["a Beverly Hills spa", "a Bali villa", "a Swiss lake retreat"],
    titles: ["The Spa Closed for One Guest", "Phone Off. Door Locked. Spa Closed.", "Do Not Disturb Means Do Not Disturb"],
    hooks: ["The spa closed to everyone but {first}.", "Phone on silent. 'Do not disturb' on the door. Nobody else booked."],
    setup: "{first} booked out {place} for an afternoon. Steam, candles, cucumber water, and a 'do not disturb' sign.",
    me: "booked the whole spa for myself. phone off, do not disturb. what's first?",
    you: "{first} slips you the key card to {place}: 'Private spa. 3pm. Don't be late.'",
    question: "What's first?",
    poll: ["Steam room", "Rooftop pool", "Massage table"],
    teasers: ["Do not disturb. Unless you subscribe.", "Hour two of the spa day — on the wall."],
    frames: [
      "Walking the candle-lit stone corridor in {outfit}, glancing back",
      "Steam room, soft focus, droplets on glass",
      "Poolside in {outfit}, sunlight on water",
      "Lamp-lit lounge in {outfit}, stretched out on the chaise, relaxed smile",
      "Knock on the door: 'Your 5pm is here'",
    ],
    cliffhanger: "She didn't book a 5pm. Someone did.",
    flirts: ["phone off, door locked, you're the only notification i want.", "the masseuse cancelled. any volunteers? 🌿", "i'm so relaxed i might say something i shouldn't."],
  },
  {
    id: "second-opinion",
    label: "The second opinion",
    scene: "lingerie-lamp",
    duoOk: true,
    places: ["her walk-in closet", "a fitting room on Rodeo", "the hotel suite before the gala"],
    titles: ["You Only Get to Pick One", "Which Look Breaks You First?", "She Asked. You Lied."],
    hooks: ["Eleven PM, Friday. {first} has three outfits on the bed and needs a yes or no.", "She asked you to wait outside. Then she asked you to come in and choose."],
    setup: "Three outfits on the bed in {place}, a gala in an hour, and {first} has decided the only opinion she trusts is yours.",
    me: "ok i need a second opinion and you're it. three looks. one is {outfit}. i'm not leaving {place} until you pick.",
    you: "Eleven PM, Friday. You knock on the door of {place}. {first} opens it halfway, holding up two hangers: “Don't laugh. Just pick.”",
    question: "Which look does she wear out?",
    poll: ["The safe one", "The one she's nervous about", "Neither — stay in"],
    teasers: ["You picked. She wore it. The rest is on the wall.", "Look number three wasn't supposed to leave the closet."],
    frames: [
      "Bed covered in outfits, she holds up two hangers, eyebrow raised",
      "Peeking out from behind the closet door, half-changed, laughing",
      "Mirror pose in {outfit}, checking your reaction in the reflection",
      "Turning to show the back, glance over the shoulder",
      "She grabs her keys — then drops them: 'Actually… I'm not going.'",
    ],
    cliffhanger: "She cancelled the gala. Look number three is still on.",
    flirts: ["pick the one you can't stop looking at 😏", "if you say the safe one i'm ignoring you.", "you're blushing. so it's number three."],
  },
  {
    id: "neighbor-balcony",
    label: "The neighbor across the way",
    scene: "penthouse-satin",
    duoOk: false,
    places: ["a West Hollywood building", "a Brickell high-rise", "a SoHo walk-up"],
    titles: ["Balcony 9B Waved Back", "The Neighbor Who Knows You Look", "She Saw You Looking. She Smiled."],
    hooks: ["Six months of nodding hello across the balcony. Tonight {first} waved back.", "Your neighbor in {place} keeps her curtains open. Tonight she knows you noticed."],
    setup: "Every night at ten, {first} waters the plants on her balcony at {place}. Tonight she's in {outfit}, and she's not watering anything.",
    me: "ok confession: i know which balcony is yours. and tonight i left my curtains open on purpose.",
    you: "Ten PM, Tuesday. Your neighbor across the way at {place} steps onto her balcony in {outfit}, sees you, and holds up a wine glass. Then a second one.",
    question: "What does she do next?",
    poll: ["Invite you over", "Leave a note under your door", "Close the curtains… slowly"],
    teasers: ["The curtains stayed open. The rest is on the wall.", "She left the note. You'll want to read it."],
    frames: [
      "On the balcony at dusk, plants and string lights, catching your eye",
      "Holding up two wine glasses, head tilt, a dare in her smile",
      "{outfit} against the city lights, leaning on the railing",
      "Inside the doorway, curtain in hand, deciding",
      "A folded note slid under a door: 'Same time tomorrow. Your place.'",
    ],
    cliffhanger: "The note says 'your place.' She knows which door is yours.",
    flirts: ["i know you watch. i like it.", "the curtains are open for one person. hi 👋", "borrow a cup of sugar? or just borrow me."],
  },
  {
    id: "reunion",
    label: "The ten-year reunion",
    scene: "flash-nightlife",
    duoOk: true,
    places: ["a rooftop bar in Austin", "the old campus hotel", "a Nashville lounge"],
    titles: ["Ten Years Later, Nobody Recognized {first}", "Ten Years. One Look. Ruined.", "The One Who Never Noticed You Noticed"],
    hooks: ["Ten years ago {first} didn't know your name. Tonight she asked for your number.", "The most popular woman in your class walks across the reunion. Straight to you."],
    setup: "Ten-year reunion at {place}. {first} — who never said a word to you back then — is in {outfit}, and she's been looking your way all night.",
    me: "ok i owe someone an apology from ten years ago. he's at {place} tonight. i'm in {outfit}. wish me luck.",
    you: "Nine PM, Saturday, ten years after graduation. {first} crosses the room at {place}, taps your shoulder and says: “I was awful to you. Let me buy the next round.”",
    question: "How should she make it up to you?",
    poll: ["One dance", "Leave the reunion together", "Make her work for it"],
    teasers: ["She made it up to you. Slowly. Full set on the wall.", "Ten years late. Worth the wait."],
    frames: [
      "Across a crowded rooftop, she spots you and stops mid-sentence",
      "Walking over in {outfit}, flash photo, nervous laugh",
      "Two drinks on the bar, leaning in to hear you over the music",
      "Pulling you toward the dance floor, looking back",
      "Name tag peeled off and pressed to your jacket: 'Call me. For real this time.'",
    ],
    cliffhanger: "She wrote her number on her name tag. Ten years late.",
    flirts: ["ten years and you got so much better. unfair.", "i was an idiot back then. let me make it up to you 🍸", "save me a dance. save me all of them."],
  },
  {
    id: "off-limits",
    label: "Your friend's off-limits roommate",
    scene: "penthouse-satin",
    duoOk: false,
    places: ["your best friend's loft", "a Lake Tahoe cabin", "a Silver Lake house party"],
    titles: ["Your Best Friend's Roommate Has a Rule", "The Roommate You Can't Tell Anyone About", "Off-Limits Never Looked Like This"],
    hooks: ["Your best friend had one rule: not his roommate. {first} didn't agree to it.", "Everyone else went to bed. {first} didn't."],
    setup: "Weekend at {place}. Your best friend's roommate {first} has been 'off-limits' for two years. Everyone's asleep. She's still up, in {outfit}.",
    me: "my roommate made his friends promise i'm off-limits. nobody asked me. and his best friend is still up.",
    you: "One AM, everyone asleep at {place}. You go for water. {first} is already in the kitchen in {outfit}. She hands you a glass and says: “He'll never know.”",
    question: "What happens in the kitchen?",
    poll: ["Talk till sunrise", "Sneak out to the deck", "Respect the rule (for now)"],
    teasers: ["The rule lasted until 1:14 AM. The rest is on the wall.", "He'll never know. You will."],
    frames: [
      "Kitchen lit only by the open fridge, she turns, surprised to see you",
      "Handing you a glass of water, fingers touching",
      "Leaning on the counter in {outfit}, finger to her lips — shh",
      "Out on the deck under the stars, wrapped in a blanket, making room",
      "A door creaks upstairs — she freezes, grins: 'Tomorrow. Same time.'",
    ],
    cliffhanger: "A door creaked upstairs. She said 'tomorrow.'",
    flirts: ["he said i'm off-limits. i say we don't tell him 🤫", "rules are more fun when you break them together.", "it's 1 am and you're still up. thinking about me?"],
  },
  {
    id: "last-call",
    label: "Last call",
    scene: "flash-nightlife",
    duoOk: true,
    places: ["a speakeasy in Chicago", "a beach bar in Miami", "a hotel bar in Vegas"],
    titles: ["{first} Doesn't Flirt. Until Tonight.", "The Bartender Locked Up With You Inside", "Last Call Was Two Hours Ago"],
    hooks: ["{first} has turned down every customer for two years. Then she poured you one on the house.", "Lights up, chairs on tables. The bartender didn't ask you to leave."],
    setup: "Closing time at {place}. Every customer is gone but you. {first} locks the door, kills the music and pours two drinks.",
    me: "rule #1 behind the bar: never flirt with customers. it's 2am. the bar is closed. technically you're not a customer anymore.",
    you: "Two AM at {place}. Chairs are going up on tables. {first} flips the sign to CLOSED, slides you a drink and says: “You're not a customer anymore.”",
    question: "What does she pour next?",
    poll: ["Her secret recipe", "Something strong", "Nothing — dance instead"],
    teasers: ["After-hours at the bar. The full set is on the wall.", "She broke rule #1. In {outfit}."],
    frames: [
      "Behind the bar, polishing a glass, ignoring every other customer",
      "Sliding a drink down the bar to you, deadpan look",
      "Locking the front door in {outfit}, flipping the sign",
      "Sitting on the bar top, music low, two glasses",
      "She hands you the keys: 'Lock up after me. Or don't.'",
    ],
    cliffhanger: "She handed you the keys to the bar. 'Or don't.'",
    flirts: ["last call. last chance. your move 🍸", "i never flirt with customers. lucky you're not one anymore.", "stay till close. i'll make it worth the wait."],
  },
];

/** Bracketed trope tags and a "Name: The X" card role per premise — the card-style hook. */
const CARDS: Record<string, { role: string; tags: string[] }> = {
  "power-outage": { role: "The Blackout", tags: ["Slow Burn", "Candlelight"] },
  "lost-bet": { role: "The Sore Loser", tags: ["Dare", "Playful"] },
  "wrong-room": { role: "The Wrong Room", tags: ["Stranger", "Hotel"] },
  "storm-lockin": { role: "The Storm", tags: ["Forced Proximity", "Slow Burn"] },
  rival: { role: "The Rival", tags: ["Rivals", "Enemies to Lovers"] },
  "after-hours-gym": { role: "The Gym Regular", tags: ["After Hours", "Competitive"] },
  "photoshoot-off-script": { role: "The Off-Script Shoot", tags: ["Behind the Scenes"] },
  masquerade: { role: "The Masked Stranger", tags: ["Mystery", "Masquerade"] },
  "fake-date": { role: "The Fake Date", tags: ["Fake Dating", "Slow Burn"] },
  "road-trip": { role: "The Road Trip", tags: ["Adventure", "Forced Proximity"] },
  "secret-admirer": { role: "The Secret Admirer", tags: ["Mystery", "Notes"] },
  "vacation-diary": { role: "The Vacation", tags: ["Escape", "Diary"] },
  "dare-night": { role: "The Dare", tags: ["Truth or Dare", "Playful"] },
  "assistant-overtime": { role: "The Overtime", tags: ["Workplace", "Slow Burn"] },
  festival: { role: "The Festival", tags: ["Summer", "Spontaneous"] },
  "spa-day": { role: "The Spa Day", tags: ["Pampered", "Slow Burn"] },
  "second-opinion": { role: "The Second Opinion", tags: ["Caught Moment", "Playful"] },
  "neighbor-balcony": { role: "The Neighbor", tags: ["Neighbors", "Slow Burn"] },
  reunion: { role: "The One Who Never Noticed", tags: ["Second Chance", "Redemption"] },
  "off-limits": { role: "The Off-Limits One", tags: ["Forbidden", "Best Friend's Roommate"] },
  "last-call": { role: "The Bartender", tags: ["After Hours", "Rule Breaker"] },
};

const OUTFITS: Record<Heat, string[]> = {
  Flirty: ["a sundress", "a fitted romper", "a crop top and denim", "a silk slip dress"],
  // Spelled out piece by piece: a two-word outfit ("black satin") lets the image model dress her in whatever it likes.
  Spicy: [
    "a black satin corset mini dress with thin straps and a sweetheart neckline",
    "a backless silver sequin mini dress with a low draped back",
    "a fitted black bodysuit with sheer mesh sleeves and high-waisted leather pants",
    "an emerald satin slip dress with a lace-trim neckline, cut mid-thigh",
    "a red one-shoulder satin mini dress, cut high on the thigh",
    "a white corset top with a black satin mini skirt",
  ],
  Sizzling: [
    "a black lace bralette and matching high-waisted set under a short sheer robe",
    "a champagne satin corset top with matching satin shorts",
    "a sheer black mesh bodysuit over a matching lace set",
    "a wine-red corset top with a silk mini skirt and sheer stockings",
  ],
};

/** Caption sign-offs: the tease rises with the heat, never explicit. */
const SIGNOFFS: Record<Heat, string[]> = {
  Flirty: ["Don't make me wait 😉", "Your vote, my move 💋", "Be honest… you'd say yes."],
  Spicy: ["I picked this one with you in mind 😏", "Unlock it. I dare you.", "You'll want to see how this ends 🔥"],
  Sizzling: ["I've never posted one like this. Only for you 🔥", "Lights low. Door locked. Your turn 😈", "The ending is the reason I made this."],
};

/** Male leads: same heat ladder, menswear. Suggestive at most. */
const MALE_OUTFITS: Record<Heat, string[]> = {
  Flirty: ["a fitted white tee and jeans", "a linen shirt with the sleeves rolled", "a fitted polo and chinos", "an open short-sleeve shirt"],
  Spicy: ["a black shirt unbuttoned at the collar", "a fitted knit and tailored trousers", "a tank top and grey sweatpants", "a silk shirt, half-unbuttoned"],
  Sizzling: ["an open silk robe over lounge pants", "a shirt fully unbuttoned", "low-slung grey sweatpants, shirtless", "shirtless in tailored trousers"],
};

export const MALE_HEAT_HINTS: Record<Heat, string> = {
  Flirty: "Easy smile, rolled sleeves, a wink",
  Spicy: "Open collar, lamplight, a slow tease",
  Sizzling: "Shirt off, shadows — the most daring tease, still no explicit content",
};

/** Premise wording that only fits a woman, rewritten for a male lead (pronouns are swapped after). */
const MALE_PHRASES: [RegExp, string][] = [
  [/strap off one shoulder/g, "shirt open at the collar"],
  [/adjusting the strap/g, "adjusting her collar"],
  [/Swimsuit she said/g, "Swimwear she said"],
  [/mock-annoyed pout/g, "mock-annoyed frown"],
  [/no makeup/g, "no effort"],
  [/Little black dress/g, "Sharp black suit"],
  [/same dress/g, "same outfit"],
  [/\ba dress\b/g, "a shirt"],
  [/\bthe dress\b/g, "the shirt"],
  [/\bheels\b/g, "shoes"],
  [/\bHeels\b/g, "Shoes"],
  [/girls' night/g, "guys' night"],
  [/\blingerie\b/g, "loungewear"],
  [/\blace\b/g, "silk"],
];

export function forLead(text: string, male: boolean): string {
  if (!male) return text;
  return forGender(MALE_PHRASES.reduce((t, [re, to]) => t.replace(re, to), text), true);
}

/** POV labels as shown to the user: "His story" for a male lead. */
export function povLabel(pov: Pov, male: boolean) {
  return male ? pov.replace(/^Her /, "His ") : pov;
}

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
  const male = lead.gender === "Male";
  const place = forLead(pick(premise.places, rand), male);
  const outfit = pick((male ? MALE_OUTFITS : OUTFITS)[heat], rand);
  const job = resolveVal(lead.occupation, lead.customOccupation).toLowerCase();

  const fill = (text: string) =>
    forLead(text, male)
      .replaceAll("{first}", first)
      .replaceAll("{place}", place)
      .replaceAll("{outfit}", outfit)
      .replaceAll("{job}", job)
      .replaceAll("{b}", buddy ? firstName(buddy) : "");
  const g = (text: string) => forLead(text, male);

  const disclosure = duo
    ? `Fictional AI personas · ${models.map((m) => `${m.name}, ${adultAgeShort(m.age)} adult`).join(" and ")} · adult best friends / travel partners.`
    : `Fictional AI persona · ${lead.name}, ${adultAgeShort(lead.age)} adult.`;

  let opening: string;
  if (pov === "You POV") opening = fill(premise.you);
  else if (pov === "Diary") opening = `Dear diary — ${fill(premise.me)}`;
  else if (pov === "Her texts")
    opening = `[11:47 PM] ${duo ? firstName(lead) : first}: ${fill(premise.me)}`;
  else opening = fill(premise.setup);

  const card = CARDS[premise.id] ?? { role: premise.label, tags: [] };
  const cardLine = `${first}: ${card.role} ${[...card.tags, heat].map((t) => `[${t}]`).join(" ")}`;

  const flirt = fill(pick(premise.flirts, rand));
  const signoff = g(pick(SIGNOFFS[heat], rand));
  const speaker = duo ? firstName(lead) : first;
  const flirtLine = pov === "Her texts" ? `[11:48 PM] ${speaker}: ${flirt}\n[11:49 PM] ${speaker}: vote below 👇` : `${speaker}: “${flirt}”`;

  const price = (PRICES[heat] + (duo ? 7 : 0)).toFixed(2);
  const frames = premise.frames.map((frame, i) => `Frame ${i + 1} · ${fill(frame)}`);
  const duoNote = duo ? " Two adult best friends on the trip together — friendship framing only." : "";

  return {
    premiseId: premise.id,
    heat,
    pov,
    place,
    outfit,
    // Duo stories skip titles written for one person: she/her, "{first} Picks / Doesn't", or one person losing a bet.
    title: fill(pick(duo ? premise.titles.filter((t) => !/\b(she|her)\b|\{first\} (Always )?(\w+s|Doesn't)\b|Lost on Purpose/i.test(t)) : premise.titles, rand)),
    hook: fill(pick(premise.hooks, rand)),
    modelIds: models.map((m) => m.id),
    duo,
    draftPrice: `$${price}`,
    parts: [
      {
        title: "Part 1 · Free X hook + poll",
        channel: "X · Free",
        copy: `${disclosure}\n\n${cardLine}\n\n${opening}\n\n${flirtLine}\n\n${fill(premise.question)} ${signoff}`,
        poll: premise.poll.map(fill),
      },
      {
        title: "Part 2 · Fanvue wall teaser",
        channel: "Fanvue · Wall teaser",
        copy: `AI-disclosed teaser. One frame: ${fill(premise.frames[2])}. No logos, no text on image.${duoNote}\nCaption: “${fill(pick(premise.teasers, rand))} ${signoff}”`,
      },
      {
        title: `Part 3 · Paid 5-photo Fanvue PPV · ${heat}`,
        channel: "Fanvue · PPV",
        price: `$${price}`,
        copy: `Draft PPV for adult subscribers. Five frames that build, clearly adult, AI-disclosed, suggestive not explicit.${duoNote}\nCliffhanger caption: “${fill(premise.cliffhanger)}”\nUnlock message: “${flirt}”`,
        photoSequence: frames,
      },
    ],
  };
}

/** The story's raw beats, filled in for its models: what a mini drama is written from. */
export interface DramaSource {
  place: string;
  /** the lead's outfit in this story, when the Story Engine wrote it */
  outfit?: string;
  /** the problem, first person: the drama's opening line */
  problem: string;
  /** the decision, said out loud at the turn */
  decision: string;
  setup: string;
  frames: string[];
  flirts: string[];
  question: string;
  cliffhanger: string;
  teaser: string;
}

export function dramaSource(arc: Pick<StoryArc, "premiseId" | "hook" | "title" | "parts" | "place" | "outfit">, models: Model[]): DramaSource {
  const lead = models[0];
  const buddy = models[1];
  const duo = models.length > 1;
  const male = lead?.gender === "Male";
  const first = lead ? (duo && buddy ? `${firstName(lead)} & ${firstName(buddy)}` : firstName(lead)) : "She";
  const premise = PREMISES.find((p) => p.id === arc.premiseId);
  const allCopy = arc.parts.map((p) => p.copy).join("\n");
  const frames = (arc.parts[2]?.photoSequence ?? []).map((f) => f.replace(/^Frame \d+\s*·\s*/, ""));
  if (!premise) {
    // A story written by hand: build from what it says.
    return {
      place: "the location from the story",
      problem: arc.hook,
      decision: "",
      setup: arc.hook,
      frames: frames.length ? frames : [arc.hook],
      flirts: [],
      question: "",
      cliffhanger: arc.hook,
      teaser: arc.title,
    };
  }
  const place = arc.place ?? forLead(premise.places.find((p) => allCopy.includes(forLead(p, male))) ?? premise.places[0], male);
  const fill = (text: string) =>
    forLead(text, male)
      .replaceAll("{first}", first)
      .replaceAll("{place}", place)
      .replaceAll("{outfit}", arc.outfit ?? "the outfit from the story")
      .replaceAll("{job}", lead ? resolveVal(lead.occupation, lead.customOccupation).toLowerCase() : "")
      .replaceAll("{b}", buddy ? firstName(buddy) : "");
  return {
    place,
    outfit: arc.outfit,
    problem: fill(premise.me),
    decision: fill(premise.poll[0]),
    setup: fill(premise.setup),
    frames: frames.length === 5 ? frames : premise.frames.map(fill),
    flirts: premise.flirts.map(fill),
    question: fill(premise.question),
    cliffhanger: fill(premise.cliffhanger),
    teaser: fill(premise.teasers[0]),
  };
}
