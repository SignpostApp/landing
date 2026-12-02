import { FAQS } from "@/app/_components/faqData";
import { DEMO_URL } from "@/app/_components/navData";
import { SITE_NAME, SITE_URL } from "@/lib/seo";

const homeJsonLd = {
  "@context": "https://schema.org",
  "@graph": [
    {
      "@type": "SoftwareApplication",
      "@id": `${SITE_URL}/#app`,
      name: SITE_NAME,
      applicationCategory: "EducationalApplication",
      operatingSystem: "Web",
      url: SITE_URL,
      description:
        "Learn American Sign Language online with real-time machine learning feedback. Signpost uses computer vision to watch your hand signs through a webcam and gives instant corrections, so you know exactly what you are signing right and what to fix.",
      browserRequirements: "Requires a modern web browser with webcam access.",
      publisher: { "@id": `${SITE_URL}/#organization` },
      offers: {
        "@type": "Offer",
        price: "0",
        priceCurrency: "USD",
        description: "Free demo available with no sign-up required.",
      },
    },
    {
      "@type": "Course",
      "@id": `${SITE_URL}/#course`,
      name: "Learn American Sign Language with Signpost",
      description:
        "A structured online American Sign Language course that takes you from the ASL alphabet and fingerspelling all the way to full conversational signing. Every lesson uses machine-learning-powered computer vision to watch your hands and give instant feedback on your form.",
      provider: { "@id": `${SITE_URL}/#organization` },
      url: SITE_URL,
      inLanguage: "en-US",
      educationalLevel: "Beginner to Advanced",
      teaches: [
        "ASL alphabet",
        "ASL fingerspelling",
        "Common ASL vocabulary",
        "Conversational American Sign Language",
      ],
      hasCourseInstance: {
        "@type": "CourseInstance",
        courseMode: "Online",
        courseWorkload: "PT15M",
      },
      offers: {
        "@type": "Offer",
        price: "0",
        priceCurrency: "USD",
        category: "Free",
      },
    },
    {
      "@type": "HowTo",
      "@id": `${SITE_URL}/#how-to-learn-asl`,
      name: "How to learn American Sign Language at home with Signpost",
      description:
        "Step-by-step guide to teaching yourself ASL using a webcam and real-time machine learning feedback.",
      totalTime: "PT15M",
      tool: [
        { "@type": "HowToTool", name: "Computer or phone with a webcam" },
        { "@type": "HowToTool", name: "Modern web browser" },
      ],
      step: [
        {
          "@type": "HowToStep",
          name: "Open the Signpost demo in your browser",
          text: "Visit the Signpost demo at demo.signpostasl.com. No sign-up or download is required for the demo.",
          url: DEMO_URL,
        },
        {
          "@type": "HowToStep",
          name: "Allow webcam access",
          text: "Give your browser permission to use your webcam. All hand tracking runs on your device, so your video never leaves your computer.",
        },
        {
          "@type": "HowToStep",
          name: "Start with the ASL alphabet",
          text: "Practice fingerspelling the ASL alphabet. The machine learning model watches your hand and tells you instantly whether you are forming each letter correctly.",
        },
        {
          "@type": "HowToStep",
          name: "Work through the lessons",
          text: "Move through the curriculum at your own pace, from basic signs to full conversational ASL. Your progress is tracked automatically.",
        },
      ],
    },
    {
      "@type": "FAQPage",
      "@id": `${SITE_URL}/#faq`,
      mainEntity: FAQS.map((faq) => ({
        "@type": "Question",
        name: faq.q,
        acceptedAnswer: { "@type": "Answer", text: faq.a },
      })),
    },
  ],
};

export const HOME_JSON_LD = JSON.stringify(homeJsonLd).replace(/</g, "\\u003c");
