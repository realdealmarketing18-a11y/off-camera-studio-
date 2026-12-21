import { adultAgePhrase, adultAgeShort } from "./age";
import { resolveVal, SCENES, type ScenePreset } from "./catalog";
import type { AspectRatio, Model } from "./types";

export function getScene(id: string): ScenePreset {
  return SCENES.find((scene) => scene.id === id) ?? SCENES[0];
}

export function lookLockBlock(model: Model, enabled: boolean): string {
  if (!enabled) return "";
  return [
    "Look lock:",
    `Preserve exact facial identity, hair lock, eye color, and body proportions for ${model.name} from ${model.masterRefPath || model.portraitUrl || "the master reference"}. Do not drift ethnicity, adult age presentation, or signature features.`,
    "",
  ].join("\n");
}

export function buildEditorialProse(
  model: Model,
  sceneId: string,
  aspectRatio: AspectRatio,
  lookLock = true,
): string {
  const scene = getScene(sceneId);
  const ethnicity = resolveVal(model.ethnicity, model.customEthnicity);
  const skin = resolveVal(model.skinTone, model.customSkinTone);
  const hairStyle = resolveVal(model.hairStyle, model.customHairStyle);
  const hairColor = resolveVal(model.hairColor, model.customHairColor);
  const eyes = resolveVal(model.eyeColor, model.customEyeColor);
  const body = resolveVal(model.bodyType, model.customBodyType);
  const bust = resolveVal(model.bustSize, model.customBustSize);
  const hips = resolveVal(model.hipBuild, model.customHipBuild);
  const agePhrase = adultAgePhrase(model.age, model.gender);
  const ageShort = adultAgeShort(model.age);
  const genderNoun =
    model.gender === "Male" ? "man" : model.gender === "Trans" ? "trans woman" : model.gender === "Non-binary" ? "person" : "woman";
  const styleLead =
    model.style === "Anime"
      ? "High-end semi-realistic luxury anime editorial illustration with crisp cel-shaded rim lighting and rich textural depth"
      : "High-end luxury editorial fashion photography capturing a sun-drenched, scroll-stopping atmosphere with sophisticated appeal";
  const textureLead =
    model.style === "Anime"
      ? "Ultra-detailed 8k anime render with luminous skin shading, fine hair strand highlights, and glossy fabric speculars"
      : "Hyper-photorealistic magazine aesthetic featuring extreme textural fidelity and high-contrast metallic highlights. High-resolution micro-details across skin and fabric weaves, enhanced by gleaming dewy skin sheen and polished unbranded hardware reflections";

  return [
    "Theme:",
    `${styleLead} (${model.engine} · Aspect ${aspectRatio}). Fictional AI persona, AI-disclosed.`,
    "",
    "Composition · Camera:",
    `Full body or three-quarter fashion portrait framed in a dynamic triangular composition from a ${scene.cameraAngle.toLowerCase()} perspective at eye level. Captured with a high-end full-frame DSLR and a ${scene.cameraLens} at f/1.8, achieving razor-sharp subject focus and creamy background bokeh.`,
    "",
    "Background · Light:",
    `Set in ${scene.location} during ${scene.time}. ${scene.lightingDesc}, accompanied by soft rim lighting outlining the silhouette, crisp natural shadows, and warm environmental bounce light.`,
    "",
    "Texture · Style:",
    `${textureLead}. Color grade: ${scene.colorGrade}.`,
    "",
    ...(lookLock
      ? [
          "Look lock:",
          `Preserve exact facial identity, hair lock, eye color, and body proportions for ${model.name} from ${model.masterRefPath || model.portraitUrl || "the master reference"}. Do not drift ethnicity, adult age presentation, or signature features.`,
          "",
        ]
      : []),
    "Subject:",
    `Clearly adult ${ageShort} fictional ${ethnicity} ${genderNoun} (${model.name} — ${agePhrase} — anchored to ${model.masterRefPath || model.portraitUrl || "master reference"}) with a noticeably ${body.toLowerCase()} frame, ${bust.toLowerCase()} bust, narrow defined waist, and ${hips.toLowerCase()} hip/glute build, captured in a dynamic, high-impact pose.`,
    "",
    "Person · Expression:",
    `${eyes} holding an intense, confident gaze directly toward the camera; ${model.customFaceDetails.trim() || "full glossy lips, composed magnetic expression"}. ${hairColor}, ${hairStyle} hair with fine strand details catching warm light. ${skin} skin tone with visible pores, sub-surface scattering, and ${model.customPhysicalDetails.trim() || "dewy-hydrated glow"}.`,
    "",
    "Clothing · Pose:",
    `Wearing ${scene.wardrobe} (${scene.topType} in ${scene.topColor}; ${scene.bottomType} in ${scene.bottomColor}), form-fitting and sculpted to highlight the silhouette, accented by ${scene.jewelry}. Pose: ${scene.pose}. Arms: ${scene.arms}.`,
    "",
    "Avoid:",
    "text, logos, watermarks, slim or flat build, boxy t-shirts, stiff stock poses, teen or youthful features, school or uniform framing, bad hands, deformed limbs, plastic airbrushed skin, flat overcast lighting.",
  ].join("\n");
}

export function buildStructuredJson(
  model: Model,
  sceneId: string,
  aspectRatio: AspectRatio,
  lookLock = true,
): string {
  const scene = getScene(sceneId);
  const ethnicity = resolveVal(model.ethnicity, model.customEthnicity);
  const skin = resolveVal(model.skinTone, model.customSkinTone);
  const hairStyle = resolveVal(model.hairStyle, model.customHairStyle);
  const hairColor = resolveVal(model.hairColor, model.customHairColor);
  const eyes = resolveVal(model.eyeColor, model.customEyeColor);
  const body = resolveVal(model.bodyType, model.customBodyType);
  const bust = resolveVal(model.bustSize, model.customBustSize);
  const hips = resolveVal(model.hipBuild, model.customHipBuild);
  const agePhrase = adultAgePhrase(model.age, model.gender);

  const payload = {
    image_type:
      model.style === "Anime"
        ? "High-end luxury anime editorial illustration"
        : "High-end editorial fashion photography",
    render_target: model.engine,
    shot: "Full body or three-quarter fashion portrait",
    shot_details: `Dynamic triangular composition with ${scene.cameraAngle.toLowerCase()} perspective at eye-level`,
    style:
      model.style === "Anime"
        ? "Ultra-detailed semi-realistic anime glamour aesthetic"
        : "Hyper-photorealistic luxury magazine aesthetic",
    quality: "8k UHD, extreme textural fidelity, natural micro-detail",
    color_grade: scene.colorGrade,
    disclosure: "Fictional AI-generated adult persona. Not a real person.",
    look_lock: lookLock
      ? {
          enabled: true,
          instruction: `Preserve exact facial identity, hair lock, eye color, and body proportions for ${model.name} from the master reference.`,
          master_ref: model.masterRefPath || model.portraitUrl,
        }
      : { enabled: false },
    meta: {
      aspect_ratio: aspectRatio,
      resolution: "8k",
      character_name: model.name,
      master_ref: model.masterRefPath || model.portraitUrl,
    },
    camera: {
      device: "High-end full-frame DSLR",
      lens: scene.cameraLens,
      aperture: "f/1.8",
      angle: scene.cameraAngle,
      framing: "Eye-level",
      focus: "Razor-sharp subject focus",
      lens_effect: "Creamy background bokeh",
    },
    lighting: {
      description: scene.lightingDesc,
      type: scene.lightingType,
      source: scene.lightingSource,
      highlights: "Glistening dewy skin sheen",
      shadows: "Crisp natural shadows with warm environmental bounce light",
    },
    scene: {
      location: scene.location,
      environment: scene.environment,
      time: scene.time,
      atmosphere: scene.atmosphere,
    },
    subject: {
      gender: model.gender,
      age: agePhrase,
      ethnicity,
      appearance: `Noticeably ${body.toLowerCase()} physique with symmetrical adult features`,
      body: {
        type: body,
        bust,
        waist: "Narrow and defined",
        hips_glutes: hips,
        skin: `${skin} tone, ${model.customPhysicalDetails.trim() || "dewy-hydrated texture, visible pores, sub-surface scattering"}`,
      },
      expression: {
        eyes,
        gaze: "Intense, confident, looking directly toward camera",
        details: model.customFaceDetails.trim() || "Full rosy glossy lips, magnetic self-assured vibe",
      },
      hair: {
        color: hairColor,
        style: hairStyle,
        details: "Fine strand detail catching warm rim light",
      },
      pose: {
        description: scene.pose,
        stance: "Dynamic, flattering silhouette framing",
        arms: scene.arms,
        energy: `${resolveVal(model.personality, model.customPersonality)} and magnetic`,
      },
    },
    wardrobe: scene.wardrobe,
    outfit_details: {
      top: {
        type: scene.topType,
        color: scene.topColor,
        fit: "Taut, form-fitting high-tension fit",
        details: "Clean unbranded finish, polished metallic hardware, zero logos",
      },
      bottom: {
        type: scene.bottomType,
        color: scene.bottomColor,
        fit: "Sculpted form-fitting cut",
        details: "Clean stitching, unbranded",
      },
    },
    accessories: {
      jewelry: [scene.jewelry],
    },
    negatives:
      "cartoon, low resolution, blurry clutter, text, logos, watermarks, slim or skinny flat build, boxy t-shirts, stiff standing pose, teen or youthful features, school uniform, extra fingers, deformed limbs, plastic airbrushed skin, flat overcast lighting",
  };

  return JSON.stringify(payload, null, 2);
}

export function buildCharacterCard(model: Model): string {
  const agePhrase = adultAgePhrase(model.age, model.gender);
  return [
    `# ${model.name}`,
    "",
    `**Fictional AI persona** · ${agePhrase} · AI-disclosed · Adult roster 23–38`,
    "",
    `- Style: ${model.style}`,
    `- Engine: ${model.engine}`,
    `- Ethnicity: ${resolveVal(model.ethnicity, model.customEthnicity)}`,
    `- Skin: ${resolveVal(model.skinTone, model.customSkinTone)}`,
    `- Hair: ${model.customHairColor.trim() || model.hairColor} · ${
      model.customHairStyle.trim() && model.customHairStyle.trim() !== model.customHairColor.trim()
        ? model.customHairStyle.trim()
        : model.hairStyle
    }`,
    `- Eyes: ${resolveVal(model.eyeColor, model.customEyeColor)}`,
    `- Body: ${resolveVal(model.bodyType, model.customBodyType)} · ${resolveVal(model.bustSize, model.customBustSize)} · ${resolveVal(model.hipBuild, model.customHipBuild)}`,
    `- Voice: ${resolveVal(model.voice, model.customVoice)}`,
    `- Personality: ${resolveVal(model.personality, model.customPersonality)}`,
    `- Occupation: ${resolveVal(model.occupation, model.customOccupation)}`,
    `- Relationship: ${resolveVal(model.relationship, model.customRelationship)}`,
    `- Hobby: ${resolveVal(model.hobby, model.customHobby)}`,
    `- Niche: ${resolveVal(model.niche, model.customNiche)}`,
    `- Master ref: ${model.masterRefPath || model.portraitUrl || "—"}`,
    "",
    "## Story hook",
    model.bio || "No hook yet.",
    "",
    "## Face lock",
    model.customFaceDetails || "—",
    "",
    "## Physical lock",
    model.customPhysicalDetails || "—",
    "",
    "_OFF-CAMERA · fictional adult talent roster_",
  ].join("\n");
}

export function storyToMarkdown(title: string, body: string): string {
  return `# ${title}\n\n${body}\n`;
}
