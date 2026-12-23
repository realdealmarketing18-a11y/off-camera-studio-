// The detailed look of each roster model, written from her own photo and character sheet, so every prompt
// describes HER and not a type. Fictional AI personas, clearly adult.
//
// Each part is used only while the model still has her own typed description for it. Tapping a card in the
// wizard clears that description, and then the card's wording takes over.

export interface ModelProfile {
  face: string;
  skin: string;
  hair: string;
  /** Shape in words, top to bottom. */
  body: string;
  heightIn: number;
  bust: number;
  cup: string;
  waist: number;
  hips: number;
}

export const MODEL_PROFILES: Record<string, ModelProfile> = {
  "marnie-harrow": {
    face: "soft square face with high, wide cheekbones and a firm jaw; straight, low, dark auburn brows; deep-set almond eyes; straight nose with a rounded tip; full lips in a dusty rose, the lower lip fuller; a cheeky closed-lip smirk that lifts more on one side",
    skin: "warm bronze tan with a dense scatter of real freckles over the nose, cheeks and shoulders",
    hair: "chin-length bob in copper-auburn, slightly rounded and turned under at the ends, a full wispy fringe touching the brows, and one bright blonde streak framing each side of the face",
    body: "strong, curvy gym body: broad toned shoulders, defined arms, a full, busty chest that clearly fills out her clothes, a tight waist, round full hips, a high round bottom and thick, muscular thighs",
    heightIn: 67, bust: 38, cup: "DD cup", waist: 26, hips: 40,
  },
  "leona-halden": {
    face: "long oval face with sharp high cheekbones, slightly hollow cheeks and a narrow chin; straight, dark brown brows that contrast with her hair; cool, slightly hooded almond eyes; slim straight nose; full, softly defined lips in pale rose; a cool, dry almost-smile",
    skin: "light golden tan with a few faint freckles across the nose",
    hair: "sleek, poker-straight platinum-ash blonde long bob falling to the collarbone, exact centre part, dark ash roots showing, no fringe",
    body: "tall, long-limbed runway body with curves: square shoulders, long toned arms, a medium, natural, rounded chest, a narrow waist, softly curved hips and long lean legs",
    heightIn: 70, bust: 35, cup: "C cup", waist: 25, hips: 37,
  },
  "aiko-calder": {
    face: "soft heart-shaped face with round, high cheeks and a small chin; neat, softly arched dark brows; dark brown almond eyes with fine winged liner; small, softly rounded nose; full lips in a rosy pink; a warm, playful open smile that shows her top teeth",
    skin: "light golden skin with a natural pink flush on the cheeks and a few tiny real marks",
    hair: "very long loose waves to the waist, split exactly down the centre part: creamy platinum blonde on her right side, jet black on her left side",
    body: "very curvy hourglass: soft shoulders and arms, an extra-large, very busty chest, a small waist, very wide round hips, a large round bottom and thick thighs",
    heightIn: 65, bust: 41, cup: "G cup", waist: 27, hips: 42,
  },
  "saylor-rowan": {
    face: "oval face with high, sculpted cheekbones and a softly tapered jaw; lifted, softly arched light-brown brows; almond eyes in grey-green hazel; slim straight nose; wide, very full lips in a soft rose; a bright, easy, slightly uneven smile",
    skin: "sun-kissed golden skin with light freckles over the nose, shoulders and chest",
    hair: "long, thick, loose beach waves to mid-back in ash-bronde with lighter face-framing pieces, darker roots, and soft pastel-pink streaks through the lower half",
    body: "fit California hourglass: toned shoulders and arms, a large, full, busty chest, a flat, lightly defined stomach, a small waist, round hips, a firm round bottom and strong athletic legs",
    heightIn: 68, bust: 38, cup: "DD cup", waist: 25, hips: 38,
  },
  "tessa-quinn": {
    face: "long oval face with strong cheekbones and a defined jaw; thick, straight, dark brown brows; narrow, intense almond eyes in olive-green hazel; straight nose, slightly wide at the tip; very full lips in a natural brown-pink, slightly parted; a shy, serious look",
    skin: "deep warm tan with a natural sheen on the cheekbones and light freckles across the nose and chest",
    hair: "long tousled waves to mid-back, dark brown roots melting into honey blonde, with dusty-pink ends, thick and slightly messy",
    body: "curvy pear-shaped body: slim toned shoulders, a full, natural chest, a clearly defined waist, wide round hips, a full round bottom and thick, strong thighs",
    heightIn: 66, bust: 36, cup: "D cup", waist: 27, hips: 42,
  },
  "valentina-reyes": {
    face: "diamond-shaped face with high cheekbones and a delicate chin; full, dark, naturally arched brows; large, warm dark-brown eyes with long lashes; straight, slightly strong nose; full lips in a warm berry tone, with a small beauty mark above the left corner; a knowing half-smile",
    skin: "warm golden-brown skin with a natural glow and a few faint sun freckles",
    hair: "very long, thick, dark espresso waves to the lower back with a deep side part, full of movement",
    body: "dancer's body: graceful strong shoulders, a full, rounded chest, a tight defined waist, curvy hips, a high round bottom and long, toned, powerful legs",
    heightIn: 67, bust: 36, cup: "D cup", waist: 26, hips: 39,
  },
  "nia-laurent": {
    face: "elegant oval face with sculpted high cheekbones, a long neck and a softly rounded chin; neat, softly arched black brows; large, dark-brown, slightly sleepy eyes with soft smoky shadow; broad, softly rounded nose; very full, clearly defined lips in deep plum; a slow, confident closed-lip smile",
    skin: "deep, rich espresso-brown skin with warm undertones and natural highlights on the cheekbones and shoulders",
    hair: "big, rounded, shoulder-length natural jet-black curls, dense and springy, with small loose coils at the hairline",
    body: "tall, statuesque hourglass: elegant shoulders, a large, full, busty chest, a small waist, very wide round hips, a full round bottom and long, thick thighs",
    heightIn: 69, bust: 39, cup: "DD cup", waist: 27, hips: 43,
  },
};
