// The 9 story covers, each with a different man reacting behind her.
// Written like a real film photo on purpose: that is what stopped the pictures looking fake.
// refs: photos to attach first, in public/covers-ref/.
const LOOKS = {
  saylor: "The woman in the attached photo is a fictional AI-generated character, age 28. Keep her the same: face, green-hazel eyes, long wavy blonde-brown hair with pink strands, body and natural skin tone.",
  marnie: "The woman in the attached photo is a fictional AI-generated character, age 28. Keep her the same: face, short copper-red bob with bangs and blonde front strands, body and natural skin tone.",
  leona: "The woman in the attached photo is a fictional AI-generated character, age 29. Keep her the same: face, blue-grey eyes, straight platinum blonde shoulder-length hair with darker roots, body and natural skin tone.",
  aiko: "The woman in the attached photo is a fictional AI-generated character, age 27. Keep her the same: face, dark brown eyes, silver hoop earrings, body and natural skin tone. Her long wavy hair is split down the middle: platinum blonde on the left side of the picture and jet black on the right side.",
  both: "The two women in the attached photos are fictional AI-generated characters. Keep both the same: faces, hair, bodies and natural skin tones. One is 28 with a short copper-red bob, bangs and blonde front strands. The other is 29 with straight platinum blonde shoulder-length hair, darker roots and blue-grey eyes. They are two different people and must not look alike.",
};

type Scene = { title: string; girls: string; refs: string[]; look: keyof typeof LOOKS; place: string; scene: string; man: string; light: string; details: string; done?: boolean };

const SCENES: Scene[] = [
  {
    title: "Midnight Sins", girls: "Aiko", refs: ["aiko"], look: "aiko", done: true,
    place: "taken by a person in a bar at night",
    scene: "a small cocktail bar after closing, chairs up on the tables. She leans on the bar close to the camera in a burgundy satin halter dress, sliding a cocktail across the counter. Slow, knowing half-smile, caught mid-moment, looking at the camera. A few strands of hair have fallen across her face.",
    man: "a lean man of about 48 with silver-grey hair combed back and a short grey beard, in a white shirt and loosened dark tie, sits alone at the far end of the bar. His glass has stopped halfway to his mouth and he stares at her",
    light: "one amber lamp from the side and a faint pink neon glow far behind",
    details: "wrinkled satin, water rings and scratches on the bar, fingerprints on the glass. Keep the cocktail glass above the bottom third",
  },
  {
    title: "Sweat For Me", girls: "Marnie", refs: ["marnie"], look: "marnie", done: true,
    place: "taken by a person in a gym at night",
    scene: "a dark gym after midnight. She stands close to the camera in a fitted black tank top and black leggings, a white towel round her neck, dangling one door key from her finger beside her shoulder. Daring half-smile, caught mid-moment, looking at the camera. Her bangs are damp and messy from training.",
    man: "a Korean man of about 30 with short black hair, clean-shaven, in a sweaty grey t-shirt and black shorts, sits on a weight bench. He has just seen the key and stares at it",
    light: "one overhead gym light from the side and dim city glow through the window",
    details: "chalk marks on the bench, scuffed rubber floor, sweat patches on the shirts, a creased towel",
  },
  {
    title: "Share My Bed", girls: "Saylor", refs: ["saylor"], look: "saylor", done: true,
    place: "taken by a person in a cabin at night",
    scene: "a small log cabin in a snowstorm with only one bed. She sits on the edge of the bed close to the camera in an oversized cream knit sweater and black lounge shorts, one hand patting the blanket beside her. Teasing half-smile, caught mid-moment, looking at the camera. Her hair is a little messy.",
    man: "a tall man of about 33 with red hair and a full red beard, in a green flannel shirt and jeans, stands frozen hugging a pillow and stares at the bed",
    light: "firelight from one side and cold blue snow light from the window",
    details: "loose threads on the sweater, a crumpled blanket, snow melting on the window sill",
  },
  {
    title: "Dark Desire", girls: "Saylor", refs: ["saylor"], look: "saylor", done: true,
    place: "taken by a person in a dark living room at night",
    scene: "a Malibu living room with the lights off. She stands close to the camera in a black satin slip dress, holding one lit candle in a glass, her other hand still on the light switch on the wall. Guilty half-smile, caught mid-moment, looking at the camera. A few strands of hair have fallen across her face.",
    man: "a Black man of about 36 with a shaved head and a short beard, in a plain grey t-shirt, stands at the big window. The neighbours' houses are all lit up outside, and he has turned round to stare at her hand on the switch",
    light: "the candle from below on one side of her face and the faint glow of the houses outside",
    details: "candle wax on the glass, wrinkled satin, fingerprints round the light switch",
  },
  {
    title: "Dirty Massage", girls: "Saylor", refs: ["saylor"], look: "saylor", done: true,
    place: "taken by a person in a spa at night",
    scene: "the doorway of a small stone spa room. She leans on the door frame close to the camera in an emerald green satin slip dress, one finger on her lips. Sly half-smile, caught mid-moment, looking at the camera. Her hair is slightly frizzy from the steam.",
    man: "a man of about 35 with dark curly hair and stubble, in a closed white spa robe, sits up on the massage table and stares at her, realising she is not the masseuse",
    light: "a few candles from one side and a dim hallway light",
    details: "wrinkled satin, damp stone, creased towels, a little steam",
  },
  {
    title: "Backstage Affair", girls: "Aiko", refs: ["aiko"], look: "aiko", done: true,
    place: "taken by a person backstage at a concert",
    scene: "a narrow backstage hallway after the show. She stands close to the camera in a dark purple satin dress. One hand is behind her on the handle of a dressing-room door. The other hand holds up a plain blank pass on a cord, beside her shoulder. Sly half-smile, caught mid-moment, looking at the camera. A few strands of hair have fallen across her face.",
    man: "a big, heavy-set Samoan security guard of about 42 with long black hair tied back, in a plain black polo, has just dropped his radio and stares at the pass in her hand",
    light: "one bare hallway bulb from the side and faint magenta stage light far behind",
    details: "scuffed walls, tape on the floor, dented equipment cases, wrinkled satin. No writing on the pass, the cases or his shirt",
  },
  {
    title: "Loser Obeys", girls: "Marnie & Leona", refs: ["marnie", "leona"], look: "both", done: true,
    place: "taken by a friend on a terrace at night",
    scene: "a beach villa terrace in Cabo at night. The two women, best friends, stand side by side close to the camera, the redhead on the left in an emerald satin dress and the blonde on the right in a champagne satin halter dress. The blonde holds up a pair of dice between her fingers, at shoulder height. Both have small smug smiles, caught mid-moment, looking at the camera. The breeze is blowing their hair.",
    man: "a Mexican man of about 36 with wavy black hair and a moustache, in an open-collar white linen shirt, sits at a card table with both hands on his head and stares at the dice",
    light: "one string of warm bulbs from the side and dim blue night sky",
    details: "wrinkled satin, creased linen, playing cards and half-empty glasses on the table",
  },
  {
    title: "Take Us Both", girls: "Marnie & Leona", refs: ["marnie", "leona"], look: "both", done: true,
    place: "taken by a person in a gym at night",
    scene: "a dark gym after closing. The two women, best friends, stand shoulder to shoulder with a gap between their heads, close to the camera, the redhead on the left and the blonde on the right, in plain black tank tops and black leggings. The redhead holds a padlock at her chest and the blonde holds up its key at shoulder height. Both have small daring smiles, caught mid-moment, looking at the camera. Their hair is damp and messy from training.",
    man: "an Indian man of about 34 with thick black hair and a neat full beard, in a navy t-shirt and grey shorts, has one hand on the locked glass door. He has turned round and stares at the key",
    light: "one overhead gym light from the side and a faint red glow by the door",
    details: "scuffed rubber floor, smudges on the glass door, sweat patches, scratches on the padlock",
  },
  {
    title: "Hate Me Harder", girls: "Leona", refs: ["leona"], look: "leona", done: true,
    place: "taken by a person on a yacht at night",
    scene: "the back deck of a yacht just after sunset. She stands close to the camera in a champagne satin halter dress, holding a gold trophy up beside her shoulder. Small smug smile, caught mid-moment, looking at the camera. The sea breeze has blown a few strands of hair across her cheek.",
    man: "a blond, clean-shaven man of about 35 in a soaked white polo and navy shorts has just climbed out of the water. He stares at the trophy",
    light: "the deck lights from one side and dim blue dusk",
    details: "wrinkled satin, fingerprints on the trophy, wet footprints on the deck",
  },
];

const write = (s: Scene) => {
  const two = s.look === "both";
  return `Create a tall vertical photo, 9:16. It must look like a real, unretouched photo ${s.place}, not a render, not an ad, not a beauty shot.

${LOOKS[s.look]}

Scene: ${s.scene}

Several steps behind ${two ? "them, visible in the gap between their heads" : "her"}, ${s.man}, eyebrows raised, mouth open. He is clearly out of focus, but you can still read his shock.

Camera: 35mm film photo, 50mm lens at f/2, ISO 1600, visible film grain, slightly soft, slightly off-level.
Light: only ${s.light}. One side of ${two ? "each woman's" : "her"} face falls into real shadow, but ${two ? "their eyes are" : "her eyes are"} easy to see. There is just enough light on his face to see his expression. Muted, natural colours, no orange glow.
Skin: visible pores, fine lines, small blemishes, uneven tone, a little shine only on the nose and forehead. No smoothing.
Details: ${s.details}.

Everyone is an adult and fully clothed. Keep everyone near the middle, with space above ${two ? "their heads" : "her head"} and a darker, simple bottom third.

Avoid: airbrushed skin, orange tan, glossy skin, perfect hair, HDR, studio lighting, everything in focus. No text, no logo, no watermark.`;
};

export const COVER_PROMPTS = SCENES.map((s) => ({ title: s.title, girls: s.girls, refs: s.refs, done: Boolean(s.done), prompt: write(s) }));
