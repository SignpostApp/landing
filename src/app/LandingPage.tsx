"use client";

import { useRef, useState } from "react";
import Image from "next/image";
import Link from "next/link";

import { FAQS } from "./_components/faqData";
import WhiteWaitlistModal from "./WhiteWaitlistModal";
import SiteHeader from "./_components/SiteHeader";
import SiteFooter from "./_components/SiteFooter";
import { DEMO_URL } from "./_components/navData";
import type { Post } from "./blog/posts";
import { useLandingAnimations } from "./useLandingAnimations";
import CompareTable from "./_components/CompareTable";
import { COMPARE_CHECKED_LABEL, homepageFeatures } from "@/data/compare";

type LatestPost = Pick<Post, "slug" | "title" | "category" | "date"> & {
  dateLabel: string;
};

const TESTIMONIALS = [
  {
    quote:
      "My school never offered ASL classes, but Signpost has helped me tremendously in learning how to communicate with the Deaf community!",
    name: "R.C",
    detail: "Student of West Baton Rouge Schools",
  },
  {
    quote:
      "Signpost has allowed me to learn the ASL basics in the event I ever encounter a Deaf person at my job and need to communicate with them.",
    name: "G.W.",
    detail: "Employee at American Airlines",
  },
];

const TESTIMONIAL_GRID_CLASSES: Record<number, string> = {
  1: "max-w-3xl",
  2: "md:grid-cols-2",
};

const testimonialGridClass = TESTIMONIAL_GRID_CLASSES[TESTIMONIALS.length] ?? "lg:grid-cols-3";

const FEATURES = [
  {
    title: "Real-time feedback",
    body: "Signpost grades every sign as you perform it. This enables you to start learning ASL at an accelerated rate compared to traditional learning measures.",
  },
  {
    title: "A built-out ASL curriculum",
    body: "We don't just show important words, we teach culture and meaning alongside the words. Start with the ASL alphabet and fingerspelling and work up to full conversational American Sign Language, lesson by lesson.",
  },
  {
    title: "Free forever, actually",
    body: "You can visit every single one of our units for free, forever. You can learn ASL for entirely free as long as you want! Plans are cosmetic and for helpfulness only, not for limiting learning behind paywalls.",
  },
];

const STEPS = [
  {
    n: "01",
    title: "Open the app",
    body: "Visit demo.signpostasl.com in any modern browser. Hand tracking runs locally on your device, so a webcam is all you need to start. Or, you can opt for traditional learning methods using videos.",
  },
  {
    n: "02",
    title: "Turn on your webcam",
    body: "Allow camera access and start signing. Our machine learning model watches every gesture and tells you within 500ms whether your hand shape, position, and motion match the target sign.",
  },
  {
    n: "03",
    title: "Work through the curriculum",
    body: "Move from the ASL alphabet to fingerspelling drills to conversational signing at your own pace. Progress is tracked automatically against a standardized fluency benchmark.",
  },
];


const LMS_PLATFORMS = [
  { src: "/icons/lms/canvas.svg", alt: "Canvas", width: 420, height: 107, className: "w-[68%]" },
  { src: "/icons/lms/blackboard.png", alt: "Blackboard", width: 526, height: 74, className: "w-[70%]" },
  { src: "/icons/lms/schoology.svg", alt: "Schoology", width: 330, height: 66, className: "w-[70%]" },
  { src: "/icons/lms/google-classroom.svg", alt: "Google Classroom", width: 579, height: 500, className: "w-[40%]" },
  { src: "/icons/lms/moodle.svg", alt: "Moodle", width: 1231, height: 315, className: "w-[62%]" },
  { src: "/icons/lms/brightspace.png", alt: "D2L Brightspace", width: 800, height: 206, className: "w-[66%]" },
];

// One source for the learner count so the stats block and the closing CTA never disagree.
const LEARNER_COUNT = "4,000+";

const STATS = [
  {
    label: "Feedback speed",
    value: "<500",
    unit: "ms",
    detail: "to grade each sign as you make it",
  },
  {
    label: "Curriculum",
    value: "30+",
    unit: "units",
    detail: "from the alphabet to conversation",
  },
  {
    label: "Learners",
    value: LEARNER_COUNT,
    detail: "have already started signing",
  },
  {
    label: "Price",
    value: "$0",
    detail: "to unlock every unit, forever",
  },
];

export default function LandingPage({ latestPosts }: { latestPosts: LatestPost[] }) {
  const [waitlistOpen, setWaitlistOpen] = useState(false);
  const [openFaq, setOpenFaq] = useState<number | null>(null);
  const pageRef = useRef<HTMLDivElement | null>(null);

  useLandingAnimations(pageRef);

  return (
    <div ref={pageRef} className="min-h-screen bg-background text-slate-900 antialiased">
      <noscript
        dangerouslySetInnerHTML={{
          __html:
            "<style>[data-hero-heading],[data-hero-item],[data-hero-visual],[data-hero-chip],[data-reveal],[data-reveal-group] > *{opacity:1 !important}</style>",
        }}
      />

      <SiteHeader />

      <main>
        {/* ═══ HERO ═══ */}
        <section data-hero className="relative overflow-hidden" aria-label="Learn ASL online with Signpost">
          {/* Single, restrained top wash — no floating orbs */}
          <div
            className="pointer-events-none absolute inset-x-0 top-0 h-[520px] -z-0"
            style={{
              background:
                "linear-gradient(180deg, rgba(37,99,235,0.05) 0%, rgba(37,99,235,0) 100%)",
            }}
            aria-hidden="true"
          />

          <div className="relative max-w-[1400px] mx-auto px-6 lg:px-10 pt-10 sm:pt-16 lg:pt-24 pb-20 sm:pb-28">
            <div className="grid lg:grid-cols-[1.05fr_1fr] gap-12 lg:gap-20 items-center">
              {/* LEFT: text content */}
              <div className="flex flex-col items-start text-left">
                {/* Launching badge */}

                {/* Headline (visible H1 for SEO) */}
                <h1 data-hero-heading className="text-[2.5rem] sm:text-5xl lg:text-[3.5rem] xl:text-6xl font-semibold tracking-[-0.035em] leading-[1.04] text-slate-900 text-balance max-w-[18ch]">
                  Learn ASL with real-time feedback on every sign.
                </h1>

                <p data-hero-item className="text-base sm:text-lg text-slate-600 max-w-xl leading-relaxed mt-6 mb-9 text-pretty">
                  Signpost watches your hands through your webcam and gives you information on what you are actually signing. Our product works fully in your browser, and gives you ASL learning for free, forever.
                </p>

                {/* Primary CTA */}
                <a
                  data-hero-item
                  href={DEMO_URL}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="group inline-flex items-center justify-center gap-2 rounded-lg bg-blue-600 hover:bg-blue-700 active:bg-blue-800 text-white px-6 py-3.5 text-sm font-semibold transition-colors duration-150"
                >
                  Try our product
                  <span aria-hidden className="transition-transform duration-150 group-hover:translate-x-0.5">→</span>
                </a>

                {/* Secondary text link */}
                <button
                  data-hero-item
                  onClick={() => setWaitlistOpen(true)}
                  className="mt-4 text-sm text-slate-500 hover:text-slate-900 transition-colors cursor-pointer underline-offset-4 hover:underline"
                >
                  or join the waitlist for the full app
                </button>
              </div>

              {/* RIGHT: phone-as-centerpiece — the actual product UI as the hero artifact,
                  with a floating live-tracking chip to signal that the machine learning model is watching. */}
              <div className="relative w-full flex justify-center lg:justify-end">
                <div data-hero-visual className="relative w-full max-w-[400px] lg:max-w-[440px]">
                  {/* The actual app UI */}
                  <Image
                    data-hero-parallax
                    src="/demo-ss.png"
                    alt="Signpost mobile app showing the ASL alphabet curriculum and lesson progress"
                    width={1857}
                    height={3096}
                    sizes="(max-width: 1024px) 400px, 440px"
                    priority
                    className="relative w-full h-auto drop-shadow-[0_30px_60px_rgba(15,23,42,0.18)]"
                  />

                  {/* Floating activity chip: anchors the latency / live-tracking claim
                      next to the product so the visitor reads the visual as alive. */}
                  <div data-hero-chip className="absolute -left-3 sm:-left-6 lg:-left-10 top-[22%] hidden sm:flex items-center gap-2.5 rounded-xl bg-surface border border-slate-200 px-3.5 py-2.5 shadow-[0_8px_24px_-12px_rgba(15,23,42,0.18)]">
                    <span className="h-2 w-2 shrink-0 rounded-full bg-blue-600" aria-hidden="true" />
                    <div className="leading-tight">
                      <div className="text-[0.7rem] text-slate-500">Sign feedback</div>
                      <div className="text-sm font-semibold tabular-nums text-slate-900">
                        &lt;500&nbsp;ms <span className="text-slate-500 font-medium">live</span>
                      </div>
                    </div>
                  </div>

                  {/* Floating confidence chip: secondary social-proof signal on the
                      opposite side, suggesting accuracy without an unfalsifiable %. */}
                  <div data-hero-chip className="absolute -right-3 sm:-right-6 lg:-right-10 bottom-[18%] hidden md:flex items-center gap-2.5 rounded-xl bg-surface border border-slate-200 px-3.5 py-2.5 shadow-[0_8px_24px_-12px_rgba(15,23,42,0.18)]">
                    <div className="flex items-center justify-center w-7 h-7 rounded-lg bg-emerald-50 border border-emerald-100">
                      <svg width="14" height="14" viewBox="0 0 14 14" fill="none" aria-hidden="true">
                        <path d="M2.5 7.5L5.5 10.5L11.5 4" stroke="#059669" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
                      </svg>
                    </div>
                    <div className="leading-tight">
                      <div className="text-[0.7rem] text-slate-500">Sign detected</div>
                      <div className="text-sm font-semibold text-slate-900">Letter A</div>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </section>

        <section id="learners" className="relative scroll-mt-24 border-t border-slate-100 bg-surface" aria-label="What learners say about Signpost">
          <div className="max-w-[1400px] mx-auto px-6 lg:px-10 py-16 lg:py-20">
            <p data-reveal className="mb-8 lg:mb-10 text-xs font-semibold uppercase tracking-[0.18em] text-accent">
              From our learners
            </p>

            <div data-reveal-group className={`grid gap-5 lg:gap-6 ${testimonialGridClass}`}>
              {TESTIMONIALS.map((testimonial) => (
                <figure
                  key={testimonial.quote}
                  className="flex flex-col rounded-2xl bg-slate-50 p-8 lg:p-10"
                >
                  <blockquote className="text-lg sm:text-xl font-medium tracking-[-0.015em] leading-[1.5] text-slate-900 text-pretty">
                    &ldquo;{testimonial.quote}&rdquo;
                  </blockquote>

                  <figcaption className="mt-auto flex items-center gap-3 pt-8">
                    <span
                      aria-hidden="true"
                      className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full border border-blue-100 bg-blue-50 text-sm font-semibold text-accent"
                    >
                      {testimonial.name.trim().charAt(0)}
                    </span>
                    <span className="leading-tight">
                      <span className="block text-sm font-semibold text-slate-900">{testimonial.name}</span>
                      <span className="block text-xs text-slate-500">{testimonial.detail}</span>
                    </span>
                  </figcaption>
                </figure>
              ))}
            </div>
          </div>
        </section>

        <section id="numbers" className="relative scroll-mt-24 py-24 lg:py-32 border-t border-slate-100 bg-surface" aria-label="Signpost by the numbers">
          <div className="max-w-[1400px] mx-auto px-6 lg:px-10">
            <h2 data-reveal className="mx-auto max-w-3xl text-center text-3xl sm:text-4xl lg:text-5xl font-semibold tracking-[-0.03em] text-slate-900 text-balance">
              Feedback you can measure. <span className="text-slate-500">Down to the millisecond.</span>
            </h2>

            <ul data-reveal-group className="mt-14 lg:mt-20 grid grid-cols-2 gap-4 sm:gap-6 lg:grid-cols-4 lg:items-end">
              {STATS.map((stat, idx) => {
                const accent = idx % 2 === 0;
                return (
                  <li
                    key={stat.label}
                    className={`flex min-h-[13.5rem] flex-col justify-between rounded-[1.375rem] p-5 sm:p-6 ${
                      accent
                        ? "bg-blue-50 text-accent lg:h-[20rem]"
                        : "bg-slate-50 text-slate-500 lg:h-[20rem]"
                    }`}
                  >
                    <p className="text-sm font-medium">{stat.label}</p>
                    <div>
                      <p className={`flex items-baseline gap-2 ${accent ? "" : "text-slate-900"}`}>
                        <span className="text-4xl sm:text-5xl lg:text-6xl font-medium tracking-[-0.045em] tabular-nums">
                          {stat.value}
                        </span>
                        {stat.unit ? <span className="text-sm font-medium">{stat.unit}</span> : null}
                      </p>
                      <p className="mt-2 text-sm leading-snug">{stat.detail}</p>
                    </div>
                  </li>
                );
              })}
            </ul>
          </div>
        </section>

        {/* ═══ FEATURES ═══ */}
        <section id="features" className="relative scroll-mt-24 py-24 lg:py-32 border-t border-slate-100" aria-label="What you get with Signpost">
          <div className="max-w-[1400px] mx-auto px-6 lg:px-10">
            <div data-reveal className="max-w-2xl mb-14 lg:mb-20">
              <p className="text-xs font-semibold uppercase tracking-[0.18em] text-accent mb-4">Why Signpost</p>
              <h2 className="text-3xl sm:text-4xl lg:text-5xl font-semibold tracking-[-0.03em] text-slate-900 text-balance">
                Three things every ASL app has been missing.
              </h2>
            </div>

            <div data-reveal-group className="grid md:grid-cols-3 gap-5 lg:gap-6">
              {FEATURES.map((f) => (
                <div
                  key={f.title}
                  className="relative rounded-2xl bg-slate-100 p-8 lg:p-10"
                >
                  <h3 className="text-lg sm:text-xl font-semibold tracking-tight mb-4 text-slate-900">
                    {f.title}
                  </h3>
                  <p className="text-slate-600 leading-relaxed text-[0.95rem]">{f.body}</p>
                </div>
              ))}
            </div>
          </div>
        </section>

        <section id="compare" className="relative scroll-mt-24 py-24 lg:py-32 border-t border-slate-100 bg-surface" aria-label="How Signpost compares to other ASL apps">
          <div className="max-w-[1400px] mx-auto px-6 lg:px-10">
            <div data-reveal className="max-w-2xl mb-12 lg:mb-16">
              <p className="text-xs font-semibold uppercase tracking-[0.18em] text-blue-600 mb-4">Compared</p>
              <h2 className="text-3xl sm:text-4xl lg:text-5xl font-semibold tracking-[-0.03em] text-slate-900 text-balance">
                How Signpost compares to other ASL apps.
              </h2>
              <p className="mt-5 text-slate-600 leading-relaxed text-base sm:text-lg text-pretty">
                Most ASL apps show you a video and hope you copy it correctly. Signpost watches your hands and grades every sign you make, free, in your browser. Here is where that leaves us, including the rows where others match us.
              </p>
            </div>

            <div data-reveal>
              <CompareTable
                features={homepageFeatures()}
                notesHref="/compare#notes"
                caption="How Signpost compares to Lingvano, ASL Bloom, Start ASL, Lifeprint, and SignSchool"
              />
            </div>

            <div data-reveal className="mt-8 flex flex-wrap items-center gap-x-6 gap-y-3 text-sm text-slate-500">
              <Link
                href="/compare"
                className="group inline-flex items-center gap-2 font-medium text-slate-900 transition-colors hover:text-accent-strong"
              >
                See the full comparison
                <span aria-hidden className="transition-transform duration-150 group-hover:translate-x-0.5">&rarr;</span>
              </Link>
              <span>Checked {COMPARE_CHECKED_LABEL}.</span>
            </div>
          </div>
        </section>

        {/* ═══ HOW IT WORKS ═══ */}
        <section id="how-it-works" className="relative scroll-mt-24 py-24 lg:py-32 border-t border-slate-100 bg-slate-50" aria-label="How to start learning ASL with Signpost">
          <div className="max-w-[1400px] mx-auto px-6 lg:px-10">
            <div data-reveal className="max-w-2xl mb-14 lg:mb-20">
              <p className="text-xs font-semibold uppercase tracking-[0.18em] text-accent mb-4">How it works</p>
              <h2 className="text-3xl sm:text-4xl lg:text-5xl font-semibold tracking-[-0.03em] text-slate-900 text-balance">
                From zero to your first signed conversation in three steps.
              </h2>
              <p className="mt-5 text-slate-600 leading-relaxed text-base sm:text-lg text-pretty">
                Signpost is built for self-teaching. You won&apos;t need an instructor, a classroom, or any equipment beyond a webcam.
              </p>
            </div>

            <ol id="curriculum" data-reveal-group className="scroll-mt-32 grid md:grid-cols-3 gap-12 lg:gap-14 max-w-5xl">
              {STEPS.map((step) => (
                <li key={step.n} className="relative pt-6">
                  {/* Top accent: small number + connector tick */}
                  <div className="absolute -top-px left-0 right-0 flex items-center gap-3">
                    <span className="text-xs font-semibold tabular-nums text-accent">{step.n}</span>
                    <span className="flex-1 h-px bg-gradient-to-r from-slate-300 to-transparent" aria-hidden="true" />
                  </div>
                  <h3 className="text-lg font-semibold tracking-tight mb-3 text-slate-900">
                    {step.title}
                  </h3>
                  <p className="text-slate-600 leading-relaxed text-[0.95rem] max-w-sm">{step.body}</p>
                </li>
              ))}
            </ol>
          </div>
        </section>

        {/* ═══ LTI 1.3 INTEGRATION ═══ */}
        <section id="schools" className="relative scroll-mt-24 py-24 lg:py-32 border-t border-slate-100" aria-label="Signpost for teachers and schools">
          <div className="max-w-[1400px] mx-auto px-6 lg:px-10">
            <div data-reveal className="grid overflow-hidden rounded-2xl bg-slate-100 lg:grid-cols-2">
              <div className="flex flex-col justify-center px-6 py-10 sm:px-10 lg:p-14">
                <div className="max-w-md">
                  <p className="text-xs font-semibold uppercase tracking-[0.18em] text-accent mb-4">For schools</p>
                  <h2 className="text-3xl sm:text-4xl font-semibold tracking-[-0.03em] text-slate-900 text-balance">
                    Drops into the LMS your school already runs.
                  </h2>
                  <p className="mt-6 text-slate-600 leading-relaxed text-base sm:text-lg text-pretty">
                    Signpost ships with full LTI 1.3 support. Teachers place lessons straight into their course gradebooks, and students roster automatically into the tools the school already uses.
                  </p>
                  <Link
                    href="/blog/asl-for-schools-and-districts"
                    className="group mt-6 inline-flex items-center gap-2 text-slate-600 transition-colors hover:text-slate-900"
                  >
                    Signpost for schools
                    <span aria-hidden className="transition-transform duration-150 group-hover:translate-x-0.5">&rarr;</span>
                  </Link>
                </div>
              </div>

              <div className="flex items-center justify-center px-6 pb-10 sm:px-10 lg:p-14">
                <ul
                  role="list"
                  aria-label="Learning platforms Signpost integrates with"
                  className="grid w-full max-w-lg grid-cols-3 gap-2.5 sm:gap-3"
                >
                  {LMS_PLATFORMS.map((platform) => (
                    <li
                      key={platform.src}
                      className="flex aspect-square items-center justify-center rounded-[14%] bg-white"
                    >
                      <Image
                        src={platform.src}
                        alt={platform.alt}
                        width={platform.width}
                        height={platform.height}
                        className={`h-auto object-contain ${platform.className}`}
                      />
                    </li>
                  ))}
                </ul>
              </div>
            </div>
          </div>
        </section>

        {/* ═══ FOUNDERS ═══ */}
        <section id="team" className="relative scroll-mt-24 py-24 lg:py-32 border-t border-slate-100 bg-slate-50" aria-label="About the Signpost team">
          <div className="max-w-[1400px] mx-auto px-6 lg:px-10">
            <div data-reveal className="max-w-2xl mb-14 lg:mb-20">
              <p className="text-xs font-semibold uppercase tracking-[0.18em] text-accent mb-4">Who we are</p>
              <h2 className="text-3xl sm:text-4xl lg:text-5xl font-semibold tracking-[-0.03em] text-slate-900 text-balance">
                Built by ASL students, <span className="text-slate-500">tested by ASL educators</span>
              </h2>

              <Link
                href="/blog/our-origin-story"
                className="group mt-7 inline-flex items-center justify-center gap-2 rounded-lg bg-[rgb(50,209,74)] hover:bg-[rgb(43,184,64)] active:bg-[rgb(37,161,56)] text-white px-6 py-3.5 text-sm font-semibold transition-colors duration-150"
              >
                Read About our Story
                <span aria-hidden className="transition-transform duration-150 group-hover:translate-x-0.5">&rarr;</span>
              </Link>
            </div>

            <div data-reveal-group className="grid md:grid-cols-2 gap-5 lg:gap-6 max-w-5xl">
              {/* Jerry */}
              <article className="rounded-2xl bg-surface p-8 lg:p-10 flex flex-col">
                <div className="flex items-baseline justify-between gap-4 mb-2">
                  <h3 className="text-2xl font-semibold tracking-tight text-slate-900">Built by ASL Students</h3>
                  <p className="text-xs text-slate-500 shrink-0">Max, Jerry, and Rhiley</p>
                </div>
                <p className="text-slate-600 leading-relaxed text-[0.95rem] mb-7 flex-1">
                  This entire startup was built by students who lived through this problem in their respective ASL classes and have a shared passion for improving learning through technology.
                </p>
              </article>

              {/* Max */}
              <article className="rounded-2xl bg-surface p-8 lg:p-10 flex flex-col">
                <div className="flex items-baseline justify-between gap-4 mb-2">
                  <h3 className="text-2xl font-semibold tracking-tight text-slate-900">Tested by ASL educators</h3>
                  <p className="text-xs text-slate-500 shrink-0">Both Deaf and hearing</p>
                </div>
                <p className="text-slate-600 leading-relaxed text-[0.95rem] mb-7 flex-1">
                  The available lessons and product layout has been tested and approved by ASL educators who are both Deaf and hearing. We have made sure that our platform is not only useful, but we also continuously audit our content to ensure accuracy and quality.
                </p>
              </article>
            </div>
          </div>
        </section>

        {latestPosts.length > 0 ? (
          <section id="blog" className="relative scroll-mt-24 py-24 lg:py-32 border-t border-slate-100 bg-surface" aria-label="Latest guides from the Signpost blog">
            <div className="max-w-[1400px] mx-auto px-6 lg:px-10">
              <div data-reveal className="mx-auto max-w-3xl text-center">
                <h2 className="text-3xl sm:text-4xl lg:text-5xl font-semibold tracking-[-0.03em] text-slate-900 text-balance">
                  From the blog. <span className="text-slate-500">Resources to get you started on your learning.</span>
                </h2>
                <Link
                  href="/blog"
                  className="group mt-6 inline-flex items-center gap-1.5 text-sm font-semibold text-slate-600 transition-colors hover:text-slate-900"
                >
                  Visit the blog
                  <span aria-hidden className="transition-transform duration-150 group-hover:translate-x-0.5">&rarr;</span>
                </Link>
              </div>

              <ul data-reveal-group className="mt-12 lg:mt-16 grid gap-6 md:grid-cols-2 lg:grid-cols-3">
                {latestPosts.map((post) => (
                  <li key={post.slug} className="flex">
                    <Link
                      href={`/blog/${post.slug}`}
                      className="group flex min-h-[11.5rem] w-full flex-col justify-between gap-6 rounded-xl bg-slate-100 px-6 py-8 transition-colors duration-200 hover:bg-slate-200/70"
                    >
                      <div className="flex flex-col gap-4">
                        <p className="text-[0.8125rem] uppercase leading-[1.2rem] text-slate-500">
                          {post.category} &middot; <time dateTime={post.date}>{post.dateLabel}</time>
                        </p>
                        <h3 className="text-lg font-medium leading-6 text-slate-900 text-balance">{post.title}</h3>
                      </div>
                      <span className="inline-flex items-center gap-1.5 text-base text-slate-500 transition-colors group-hover:text-slate-900">
                        Read more
                        <span aria-hidden className="transition-transform duration-150 group-hover:translate-x-0.5">&rarr;</span>
                      </span>
                    </Link>
                  </li>
                ))}
              </ul>
            </div>
          </section>
        ) : null}

        <section id="faq"className="relative scroll-mt-24 py-24 lg:py-32 border-t border-slate-100" aria-label="Frequently asked questions about learning ASL">
          <div className="max-w-[1400px] mx-auto px-6 lg:px-10">
            <h2 data-reveal className="text-3xl sm:text-4xl lg:text-5xl font-semibold tracking-[-0.03em] text-slate-900">
              FAQ
            </h2>

            <div data-reveal-group className="mt-10 md:mt-12 lg:mt-16 border-y border-slate-300">
              {FAQS.map((faq, idx) => {
                const isOpen = openFaq === idx;
                return (
                  <div key={faq.q} className="border-t border-slate-300 first:border-t-0">
                    <h3 className="flex">
                      <button
                        type="button"
                        id={`faq-question-${idx}`}
                        aria-controls={`faq-answer-${idx}`}
                        aria-expanded={isOpen}
                        onClick={() => setOpenFaq(isOpen ? null : idx)}
                        className="group flex flex-1 cursor-pointer items-center justify-between gap-6 py-4 text-left text-base text-slate-900 text-balance"
                      >
                        {faq.q}
                        <span
                          aria-hidden="true"
                          className="shrink-0 rounded-lg border border-slate-300 p-2 transition-colors duration-150 group-hover:border-slate-400 group-hover:bg-slate-50"
                        >
                          <svg
                            viewBox="0 0 24 24"
                            fill="none"
                            stroke="currentColor"
                            strokeWidth="2"
                            strokeLinecap="round"
                            strokeLinejoin="round"
                            className={`block h-5 w-5 transition-transform duration-150 ${isOpen ? "rotate-180" : ""}`}
                          >
                            <polyline points="6 9 12 15 18 9" />
                          </svg>
                        </span>
                      </button>
                    </h3>
                    <div
                      className="grid transition-[grid-template-rows] duration-200"
                      style={{ gridTemplateRows: isOpen ? "1fr" : "0fr" }}
                    >
                      <div
                        id={`faq-answer-${idx}`}
                        role="region"
                        aria-labelledby={`faq-question-${idx}`}
                        inert={!isOpen}
                        className="overflow-hidden"
                      >
                        <p className="pb-4 text-slate-600 text-balance lg:max-w-[62.5%]">{faq.a}</p>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </section>

        {/* ═══ CTA ═══ */}
        <section className="relative py-24 lg:py-32 border-t border-slate-100 bg-slate-50" aria-label="Start learning ASL now">
          <div data-reveal className="relative max-w-3xl mx-auto px-6 lg:px-10 text-center">
            <h2 className="text-3xl sm:text-4xl lg:text-5xl font-semibold tracking-[-0.03em] text-slate-900 mb-5 text-balance">
              Sign your first ASL letters right now, actually
            </h2>
            <p className="text-base sm:text-lg text-slate-600 max-w-xl mx-auto mb-10 leading-relaxed text-pretty">
              Open our product, turn on your webcam, and start learning. Our in-house machine learning model will tell you exactly what you are signing. No sign-up, no download, no credit cards.
            </p>
            <div className="flex flex-col sm:flex-row gap-3 sm:gap-4 justify-center items-center">
              <a
                href={DEMO_URL}
                target="_blank"
                rel="noopener noreferrer"
                className="group inline-flex items-center justify-center gap-2 rounded-lg bg-blue-600 hover:bg-blue-700 active:bg-blue-800 text-white px-6 py-3.5 text-sm font-semibold transition-colors duration-150"
              >
                Try our product
                <span aria-hidden className="transition-transform duration-150 group-hover:translate-x-0.5">→</span>
              </a>
              <button
                onClick={() => setWaitlistOpen(true)}
                className="inline-flex items-center justify-center gap-2 rounded-lg bg-surface text-slate-900 border border-slate-200 px-6 py-3.5 text-sm font-semibold transition-colors hover:border-slate-300 hover:bg-slate-50 cursor-pointer"
              >
                Join the waitlist
              </button>
            </div>
            <p className="mt-8 text-sm text-slate-500">
              {LEARNER_COUNT} learners have already started signing. Why not you?
            </p>
          </div>
        </section>

        <SiteFooter />
      </main>

      <WhiteWaitlistModal open={waitlistOpen} onClose={() => setWaitlistOpen(false)} />
    </div>
  );
}
