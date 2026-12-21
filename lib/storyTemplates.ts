// Starter stories the new-model wizard can create at the same moment it saves a model.
//
// A template is a finished story arc with the names and ages left open. `build` fills
// them from the models picked in the wizard. Copy stays at the level of the original
// storyboard: romance up to a kiss, adults only, AI-disclosed in every part.

import { adultAgeShort } from "@/lib/age";
import type { Model, StoryArc } from "@/lib/types";

export interface StoryTemplate {
  id: string;
  title: string;
  /** One line shown in the wizard under the template's name. */
  summary: string;
  /** True when the story needs a second model, picked in the wizard. */
  duo: boolean;
  /** What the wizard calls each role, so it's clear who does what. */
  leadRole: string;
  partnerRole?: string;
  build: (lead: Model, partner?: Model) => Omit<StoryArc, "id" | "createdAt" | "updatedAt">;
}

/** she/her/her or he/him/his, so a male lead or partner reads right. */
function pron(model: Model) {
  return model.gender === "Male" ? { subj: "he", obj: "him", poss: "his" } : { subj: "she", obj: "her", poss: "her" };
}

function cap(word: string): string {
  return word.charAt(0).toUpperCase() + word.slice(1);
}

function firstName(model: Model): string {
  return model.name.trim().split(/\s+/)[0] || model.name;
}

/** "both late-20s adults" or "a late-20s and an early-30s adult" */
function pairAges(a: Model, b: Model): string {
  const x = adultAgeShort(a.age);
  const y = adultAgeShort(b.age);
  if (x === y) return `both ${x} adults`;
  const an = (w: string) => (/^early/.test(w) ? `an ${w}` : `a ${w}`);
  return `${an(x)} and ${an(y)} adult`;
}

export const STORY_TEMPLATES: StoryTemplate[] = [
  {
    id: "after-the-workout",
    title: "After the Workout",
    summary: "Gym partners, coffee at home, one question held back for weeks. Ends on the kiss.",
    duo: true,
    leadRole: "Asks the question · hosts coffee",
    partnerRole: "At the squat rack · says yes",
    build: (lead, partner) => {
      if (!partner) throw new Error("After the Workout needs a partner model");
      const a = firstName(lead);
      const b = firstName(partner);
      const A = pron(lead);
      const B = pron(partner);
      return {
        title: "After the Workout",
        modelIds: [lead.id, partner.id],
        duo: true,
        hook: `One more rep. One coffee. One question ${A.subj}'d been holding for weeks.`,
        draftPrice: "$9.99",
        parts: [
          {
            title: "Part 1 · Free X hook + poll",
            channel: "X · Free",
            copy: `Fictional AI personas · ${lead.name} and ${partner.name}, ${pairAges(lead, partner)}. Same gym, same squat rack, every morning for a year. Today ${a} said “Coffee at mine? The house is empty.” Over two mugs on the counter, ${A.poss} hand found ${b}'s and stayed there. Then ${A.subj} asked: “Can I kiss you?” What did ${b} say?`,
            poll: ["Yes.", "Not yet.", `${cap(B.subj)} picked up ${B.poss} keys.`],
          },
          {
            title: "Part 2 · Fanvue wall teaser",
            channel: "Fanvue · Wall teaser",
            copy: `AI-disclosed teaser. One kitchen frame: two matching orange sets, two coffees going cold, their hands resting together on the marble. Caption: “${cap(B.subj)} said yes. The whole morning is on Fanvue.”`,
          },
          {
            title: "Part 3 · Paid 5-photo Fanvue PPV",
            channel: "Fanvue · PPV",
            price: "$9.99",
            copy: "Draft PPV pack. Five cinematic romance frames, clearly adult, AI-disclosed. Ends on the kiss and the rings, not past it.",
            photoSequence: [
              `Gym wide: ${b} mid-squat, ${a} spotting behind ${B.obj}, “One more. I've got you.”`,
              "Doorway: both walking in with gym bags and keys, sunlit hall, the house empty",
              "Kitchen close: two mugs, hands touching on the marble, neither pulling away",
              "Profile two-shot: foreheads nearly touching, “Can I kiss you?”, golden window light",
              "Closing still: two untouched coffees, two phones, two wedding rings left on the counter",
            ],
          },
        ],
      };
    },
  },
];

export function getStoryTemplate(id: string): StoryTemplate | undefined {
  return STORY_TEMPLATES.find((template) => template.id === id);
}

/** True when this model already has a story made from this template, so saving twice doesn't duplicate it. */
export function hasStoryFromTemplate(stories: StoryArc[], template: StoryTemplate, modelId: string): boolean {
  return stories.some((story) => story.title === template.title && story.modelIds.includes(modelId));
}
