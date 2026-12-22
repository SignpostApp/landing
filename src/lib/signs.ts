import generated from "@/data/signs.generated.json";
import {
  CATEGORIES,
  SIGN_CONTENT,
  SIGN_EXTRAS,
  type SignCategory,
  type SignExample,
  type SignParameters,
} from "@/data/sign-content";
import { DEMO_URL } from "@/app/_components/navData";
import type { SignVideo } from "@/lib/youtube";

export { youTubeEmbedUrl, youTubeThumbnail, youTubeWatchUrl, type SignVideo } from "@/lib/youtube";
export type { SignExample, SignParameters } from "@/data/sign-content";

export type SignKind = "gesture" | "letter" | "number";

interface GeneratedEntry {
  slug: string;
  label: string;
  term: string;
  kind: SignKind;
  trained: boolean;
  appCategory: string | null;
  appContent: { summary: string; steps: string[]; tips: string[]; aka: string[] } | null;
  video: SignVideo | null;
}

export interface Sign {
  slug: string;
  term: string;
  label: string;
  kind: SignKind;
  category: SignCategory;
  summary: string;
  steps: string[];
  tips: string[];
  aka: string[];
  video: SignVideo | null;
  image: { src: string; alt: string } | null;
  parameters: SignParameters | null;
  memory: string | null;
  example: SignExample | null;
  variations: string[];
  trained: boolean;
  authored: boolean;
}

export interface CategoryWithSigns {
  category: SignCategory;
  signs: Sign[];
}

const CATEGORY_BY_NAME = new Map(CATEGORIES.map((category) => [category.name, category]));
const CATEGORY_BY_SLUG = new Map(CATEGORIES.map((category) => [category.slug, category]));
const CATEGORY_RANK = new Map(CATEGORIES.map((category, index) => [category.name, index]));

function resolveCategory(name: string | null): SignCategory {
  const category = (name && CATEGORY_BY_NAME.get(name)) || CATEGORY_BY_SLUG.get("everyday-signs");
  if (!category) throw new Error("Sign categories are missing the Everyday Signs fallback");
  return category;
}

function buildSign(entry: GeneratedEntry): Sign {
  const authored = SIGN_CONTENT[entry.slug];
  const extras = SIGN_EXTRAS[entry.slug];
  const content = entry.appContent ?? authored ?? null;
  const categoryName = authored?.category ?? entry.appCategory;
  return {
    slug: entry.slug,
    term: entry.term,
    label: entry.label,
    kind: entry.kind,
    category: resolveCategory(categoryName),
    summary: content?.summary ?? `${entry.term} is a sign in the Signpost ASL dictionary.`,
    steps: content?.steps ?? [],
    tips: content?.tips ?? [],
    aka: content?.aka ?? [],
    video: entry.video,
    image:
      entry.kind === "letter"
        ? {
            src: `/asl-alphabet/${entry.label.toLowerCase()}.svg`,
            alt: `Hand forming the letter ${entry.label} in the ASL manual alphabet`,
          }
        : null,
    parameters: extras?.parameters ?? null,
    memory: extras?.memory ?? null,
    example: extras?.example ?? null,
    variations: extras?.variations ?? [],
    trained: entry.trained,
    authored: content !== null,
  };
}

function compareSigns(a: Sign, b: Sign): number {
  const rank = (CATEGORY_RANK.get(a.category.name) ?? 99) - (CATEGORY_RANK.get(b.category.name) ?? 99);
  if (rank !== 0) return rank;
  if (a.kind === "number" && b.kind === "number") return Number(a.label) - Number(b.label);
  if (a.kind === "letter" && b.kind === "letter") return a.label.localeCompare(b.label);
  return a.term.localeCompare(b.term);
}

const ALL_SIGNS: Sign[] = (generated as { entries: GeneratedEntry[] }).entries
  .map(buildSign)
  .sort(compareSigns);

const SIGN_BY_SLUG = new Map(ALL_SIGNS.map((sign) => [sign.slug, sign]));

export function getAllSigns(): Sign[] {
  return ALL_SIGNS;
}

export function getIndexableSigns(): Sign[] {
  return ALL_SIGNS.filter((sign) => sign.authored);
}

export function getSignBySlug(slug: string): Sign | null {
  return SIGN_BY_SLUG.get(slug.trim().toLowerCase()) ?? null;
}

export function getCategoriesWithSigns(): CategoryWithSigns[] {
  return CATEGORIES.map((category) => ({
    category,
    signs: ALL_SIGNS.filter((sign) => sign.category.slug === category.slug),
  })).filter((group) => group.signs.length > 0);
}

export function getCategoryBySlug(slug: string): CategoryWithSigns | null {
  const category = CATEGORY_BY_SLUG.get(slug.trim().toLowerCase());
  if (!category) return null;
  const signs = ALL_SIGNS.filter((sign) => sign.category.slug === category.slug);
  return signs.length > 0 ? { category, signs } : null;
}

/** The items of `list` from index `start` onward, wrapping around to the beginning. */
function rotate<T>(list: T[], start: number): T[] {
  if (list.length === 0) return list;
  const at = ((start % list.length) + list.length) % list.length;
  return [...list.slice(at), ...list.slice(0, at)];
}

export function getRelatedSigns(sign: Sign, limit = 8): Sign[] {
  // Start just after this sign and wrap around, so every sign in a topic is linked from the same
  // number of siblings. Taking the first `limit` alphabetically sent all of a topic's links to the
  // same few pages and left the rest (YES, SORRY, MOTHER, letters J to Z) linked only from hubs.
  const topic = ALL_SIGNS.filter((candidate) => candidate.category.slug === sign.category.slug);
  const at = topic.findIndex((candidate) => candidate.slug === sign.slug);
  const sameCategory = rotate(topic, at + 1).filter((candidate) => candidate.slug !== sign.slug);
  if (sameCategory.length >= limit) return sameCategory.slice(0, limit);
  // Small topics fill up from the topics that follow them in the curriculum (greetings lead into
  // question words), each sign starting further along so siblings don't all link the same pages.
  const need = limit - sameCategory.length;
  const following = rotate(CATEGORIES, (CATEGORY_RANK.get(sign.category.name) ?? 0) + 1)
    .filter((category) => category.slug !== sign.category.slug)
    .flatMap((category) =>
      ALL_SIGNS.filter((candidate) => candidate.category.slug === category.slug && candidate.kind === "gesture"),
    );
  return [...sameCategory, ...rotate(following, at * need).slice(0, need)];
}

export function signPath(sign: Pick<Sign, "slug">): string {
  return `/sign/${sign.slug}`;
}

export function categoryPath(category: Pick<SignCategory, "slug">): string {
  return category.slug === "alphabet" ? "/asl-alphabet" : `/signs/${category.slug}`;
}

export function demoSignUrl(sign: Pick<Sign, "slug">): string {
  return `${DEMO_URL}/dictionary/${sign.slug}`;
}

// The everyday word people type into search when it differs from the dictionary headword.
const SEARCH_TERMS: Record<string, string> = {
  mother: "Mom (Mother)",
  father: "Dad (Father)",
  grandmother: "Grandma (Grandmother)",
  grandfather: "Grandpa (Grandfather)",
};

// Titles lead with "X in Sign Language", the phrasing most searches use, and keep "ASL" for the
// rest. The H1 (signHeading) still reads "How to sign X in ASL", so the page covers both forms.
export function signTitle(sign: Sign): string {
  if (sign.kind === "letter") return `Letter ${sign.label} in Sign Language (ASL): How to Sign It`;
  if (sign.kind === "number") return `Number ${sign.label} in Sign Language (ASL): How to Sign It`;
  const base = `${SEARCH_TERMS[sign.slug] ?? sign.term} in Sign Language (ASL)`;
  // Past ~34 characters the suffix would push the title out of the space a result shows.
  return base.length <= 34 ? `${base}: ${sign.video ? "Video and Steps" : "How to Sign It"}` : base;
}

export function signHeading(sign: Sign): string {
  if (sign.kind === "letter") return `How to sign the letter ${sign.label} in ASL`;
  if (sign.kind === "number") return `How to sign the number ${sign.label} in ASL`;
  return `How to sign "${sign.term}" in ASL`;
}

export function signDisplayName(sign: Sign): string {
  return sign.kind === "gesture" ? sign.term : sign.label;
}

const DANGLING_WORDS = new Set([
  "a", "an", "and", "are", "as", "at", "but", "by", "for", "from", "in", "into", "is", "it", "its",
  "of", "on", "or", "so", "that", "the", "then", "to", "toward", "until", "which", "with", "your",
]);

export function signDescription(sign: Sign): string {
  const suffix = !sign.video
    ? sign.trained
      ? " Practice it with real-time webcam feedback."
      : " Follow the step-by-step guide."
    : sign.trained
      ? " Watch the clip, then practice it with real-time webcam feedback."
      : " Watch the clip and follow the step-by-step guide.";
  const base = sign.summary.replace(/\s+/g, " ").trim();
  const room = 158 - suffix.length;
  if (base.length <= room) return `${base}${suffix}`;
  const sentences = base.match(/[^.!?]+[.!?]+/g)?.map((sentence) => sentence.trim()) ?? [];
  let head = "";
  for (const sentence of sentences) {
    const next = head ? `${head} ${sentence}` : sentence;
    if (next.length > room) break;
    head = next;
  }
  if (head) return `${head}${suffix}`;
  const cut = base.slice(0, room);
  const lastSpace = cut.lastIndexOf(" ");
  const words = (lastSpace > room * 0.5 ? cut.slice(0, lastSpace) : cut)
    .replace(/[\s,;:.-]+$/, "")
    .split(" ");
  while (words.length > 1 && DANGLING_WORDS.has(words[words.length - 1].toLowerCase())) words.pop();
  return `${words.join(" ")}.${suffix}`;
}
