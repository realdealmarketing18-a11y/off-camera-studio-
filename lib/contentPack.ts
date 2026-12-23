// One tap, a model's whole starter set: her profile, 5 posts, 3 stories (each with its 3 video
// scripts) and every picture prompt. Everything is a draft: nothing is posted and no credits are spent.

import { bodyOf, describeModel, genderNoun } from "./modelLook";
import { buildDrama } from "./miniDrama";
import { dramaSource, generateStory } from "./storyEngine";
import type { ContentPack, Model, PackShot, StoryArc } from "./types";

export const PACK_STORIES = 3;

/** The story ideas that suit each personality, best first. Any other idea is used once these run out. */
const FITS: Record<string, string[]> = {
  Playful: ["lost-bet", "power-outage", "dare-night", "road-trip"],
  Flirty: ["neighbor-balcony", "last-call", "wrong-room", "fake-date"],
  Confident: ["after-hours-gym", "rival", "photoshoot-off-script", "wrong-room"],
  Teasing: ["dare-night", "neighbor-balcony", "rival", "last-call"],
  Sweet: ["second-opinion", "neighbor-balcony", "off-limits", "storm-lockin"],
  Mysterious: ["masquerade", "secret-admirer", "last-call", "wrong-room"],
};

/** Every idea she already has a story for comes last, so a second tap gives her new ones. */
export function storyIdeas(model: Model, stories: StoryArc[], allIds: string[]): string[] {
  const used = new Set(stories.filter((s) => s.modelIds.includes(model.id)).map((s) => s.premiseId));
  const order = [...new Set([...(FITS[model.personality] ?? []), ...allIds])];
  return [...order.filter((id) => !used.has(id)), ...order.filter((id) => used.has(id))].slice(0, PACK_STORIES);
}

/** Three stories, ready to save. Dresses, not lingerie: picture apps accept them, and it is the same dress all the way through. */
export function packStories(model: Model, ideas: string[], seed: number): Partial<StoryArc>[] {
  const worn = new Set<string>();
  return ideas.map((premiseId, i) => {
    let story = generateStory({ models: [model], premiseId, heat: "Spicy", pov: "You POV", seed: seed + i * 7919 });
    for (let n = 1; worn.has(story.outfit ?? "") && n < 40; n++)
      story = generateStory({ models: [model], premiseId, heat: "Spicy", pov: "You POV", seed: seed + i * 7919 + n * 104729 });
    worn.add(story.outfit ?? "");
    return { ...story, drama: buildDrama(story as StoryArc, [model]) };
  });
}

// The person reacting in the background of each cover: a different one every time.
const MEN = [
  "a man of about 38 with short dark curls and a trimmed beard, in a charcoal knit polo",
  "a man of about 45 with close-cropped grey hair, clean-shaven, in an open-collar blue shirt",
  "a man of about 33 with long brown hair tied back and light stubble, in a cream linen shirt",
];
const WOMEN = [
  "a woman of about 36 with a short dark bob, in a charcoal knit dress",
  "a woman of about 42 with silver-blonde hair pinned up, in a blue silk shirt",
  "a woman of about 33 with long black hair, in a cream linen dress",
];

/** One beat as a picture: the outfit is described once, further down, so here it is just "her outfit". */
const beat = (text: string, outfit: string | undefined, his: string) => {
  const out = text.replace(/^Frame \d+\s*·\s*/, "").replaceAll(outfit || "\0", `${his} outfit`).replace("half-changed", "still deciding").replace(/[.\s]+$/, "");
  return out.charAt(0).toUpperCase() + out.slice(1);
};

/** Written like a real film photo on purpose: that is what keeps the skin from looking fake. */
function photo(m: Model, scene: string, outfit: string, light: string, aspect: string, layout: string, crowd = ""): string {
  const look = describeModel(m);
  const noun = genderNoun(m);
  const male = m.gender === "Male";
  const them = male ? "him" : "her";
  const his = male ? "his" : "her";
  const eyes = m.customEyeColor.trim().toLowerCase() || look.eyes;
  const hair = look.hair;
  const refs = m.sheetUrl
    ? `The ${noun} in the two attached pictures is one fictional AI-generated character, an adult of ${m.age}. The first picture is ${his} photo, the second is ${his} character sheet. Keep ${them} exactly the same: ${look.face || "face"}; ${eyes}; ${hair}; ${look.skin}. Copy ${his} body from the character sheet, no slimmer and no flatter: ${bodyOf(m)}.`
    : !m.portraitUrl
      ? `There is no reference picture. Create one new fictional AI-generated ${noun}, an adult of ${m.age}, exactly as described: ${[look.ethnicity, look.hair, look.eyes, look.skin, look.face].filter(Boolean).join("; ")}. Body, match exactly: ${bodyOf(m)}. Do not swap any detail.`
      : `The ${noun} in the attached photo is a fictional AI-generated character, an adult of ${m.age}. Keep ${them} exactly the same: ${look.face || "face"}; ${eyes}; ${hair}; ${look.skin}. Body, match exactly: ${bodyOf(m)}.`;
  return `Create a photo, ${aspect}. It must look like a real, unretouched photo taken spontaneously by another person, not a render, not an ad, not a beauty shot.

${refs}

Scene: ${scene}. ${male ? "He" : "She"} wears ${outfit}.${crowd ? `\n\n${crowd}` : ""}

Camera: 35mm analog colour film, 50mm lens at f/2, ISO 1600, handheld, slightly off-level. Focus on the eyes with gradual softness, subtle organic grain.
Light: only ${light}. One side of the face falls into soft shadow, but the eyes are easy to see. Muted, natural colours, realistic white balance, no orange glow, natural reflections in the eyes.
Skin: visible natural pores, fine lines, peach fuzz, small blemishes, uneven pigmentation, natural under-eye texture, a little shine only where the light hits. Keep the natural facial asymmetry. No smoothing.
Hair: individual strands, loose flyaways, a few strands out of place.
Moment: caught mid-expression, relaxed jaw, a slightly uneven smile, relaxed shoulders, natural hands. Real fabric with wrinkles, stitching and folds.

Everyone is clearly an adult and fully dressed. ${layout}

Avoid: plastic or waxy skin, airbrushing, beauty filters, heavy makeup, perfect symmetry, overly white teeth, orange tan, perfect hair, CGI, HDR, studio lighting, artificial glow, body reshaping, extra fingers, everything in focus. No text, no logo, no watermark.`;
}

const TALL = "tall vertical 9:16";
const POST = "vertical 4:5";
const LAMP = "one warm lamp from the side";
const DUSK = "the last blue light from a window and one small lamp";

export function buildPack(m: Model, stories: StoryArc[]): ContentPack {
  const first = m.name.split(" ")[0];
  const male = m.gender === "Male";
  const [He, his, him] = male ? ["He", "his", "him"] : ["She", "her", "her"];
  const from = stories.map((s) => dramaSource(s, [m]));
  const label = `${first} is an AI-generated character, ${m.age}. 18+ only.`;
  const people = male ? WOMEN : MEN;
  const look = describeModel(m);
  const everyday = male ? "a plain white t-shirt and dark jeans" : "a soft cream knit top and dark jeans";
  const evening = stories[0]?.outfit ?? look.outfitDetail;
  const flirt = (i: number, n: number) => from[i]?.flirts[n] ?? m.bio;

  const posts = [
    { title: "Welcome post · pin this one", copy: `Hi. I'm ${first}.\n\nTell me one true thing about you. I'll tell you one about me.\n\n${label}` },
    { title: `Vote · ${stories[0].title}`, copy: `${stories[0].hook}\n\n${from[0].question}\n${stories[0].parts[0].poll?.map((p, i) => `${i + 1}. ${p}`).join("\n")}\n\nComment a number. The most votes wins.\n\n${label}` },
    { title: "Just talking", copy: `${flirt(1, 0)}\n\nOne word. What do you say back?\n\n${label}` },
    { title: `Teaser · ${stories[1].title}`, copy: `${stories[1].hook}\n\n${from[1].teaser}\n\n${label}` },
    { title: `Post when its 5 photos are ready · ${stories[2].title}`, copy: `${from[2].cliffhanger}\n\nThe whole story is open now, in 5 photos.\n\n${label}` },
  ];

  const shots: PackShot[] = [
    { group: "Profile", title: "Profile picture", prompt: photo(m, `a quiet room at home in the evening. ${He} sits close to the camera, head and shoulders, looking straight at it with a small private smile, caught mid-moment`, everyday, DUSK, "square 1:1", `Keep ${his} face in the middle: the picture is cropped to a circle.`) },
    { group: "Profile", title: "Banner", prompt: photo(m, `a dark living room at night with city lights behind the glass. ${He} sits at the right end of a long sofa, turned toward the camera, one arm along the back`, evening, LAMP, "wide 16:9", `Leave the left half simple and dark. Keep ${his} head away from the top edge.`) },
    { group: "Posts", title: "Welcome post", prompt: photo(m, `a small kitchen late at night. ${He} leans on the counter with a mug in both hands, looking at the camera as if you just walked in`, everyday, LAMP, POST, `Keep ${him} near the middle.`) },
    ...[1, 2, 3].map((n) => {
      const s = stories[n === 1 ? 0 : n === 2 ? 1 : 2];
      const f = from[n === 1 ? 0 : n === 2 ? 1 : 2];
      return { group: "Posts", title: ["Vote post", "Teaser post", "Paid story post"][n - 1], prompt: photo(m, `${f.place}. ${beat(f.frames[n - 1], s.outfit, his)}`, s.outfit ?? evening, LAMP, POST, `Keep ${him} near the middle.`) };
    }),
    ...stories.map((s, i) => ({
      group: "Story covers", title: s.title,
      prompt: photo(m, `${from[i].place}. ${beat(from[i].frames[2], s.outfit, his)}. ${He} is close to the camera with a small daring smile, looking at it`, s.outfit ?? evening, LAMP, TALL,
        `Keep everyone near the middle, with space above ${his} head and a darker, simple bottom third.`,
        `Several steps behind ${him}, ${people[i % people.length]}, has just noticed ${him}: eyebrows raised, mouth open. That person is clearly out of focus, but you can still read the shock.`),
    })),
    ...stories.flatMap((s, i) => from[i].frames.map((f, n) => ({
      group: s.title, title: `Paid photo ${n + 1}`,
      prompt: photo(m, `${from[i].place}. ${beat(f, s.outfit, his)}`, `${s.outfit ?? evening}, the same in every picture of this story`, LAMP, POST, `Keep ${him} near the middle.`),
    }))),
  ];

  return {
    tagline: m.bio,
    about: `${m.bio}\n\nThree stories to start with: ${stories.map((s) => s.title).join(" / ")}\n\n${label} ${He} isn't a real person.`,
    posts, shots,
    storyIds: stories.map((s) => s.id),
    createdAt: new Date().toISOString(),
  };
}

export function packText(m: Model, p: ContentPack): string {
  return [
    `${m.name.toUpperCase()} · CONTENT SET (drafts)`,
    `PROFILE\n\n${p.about}`,
    ...p.posts.map((x, i) => `POST ${i + 1} · ${x.title}\n\n${x.copy}`),
    ...p.shots.map((x, i) => `PICTURE ${i + 1} · ${x.group} · ${x.title}\n\n${x.prompt}`),
  ].join("\n\n----------\n\n");
}
