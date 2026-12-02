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
      mainEntity: [
        {
          "@type": "Question",
          name: "How do I learn ASL online?",
          acceptedAnswer: {
            "@type": "Answer",
            text: "You can learn American Sign Language online with Signpost using just a webcam. Our machine learning model watches your hand signs in real time and gives instant feedback on your form. Start with the ASL alphabet and fingerspelling, then work through a structured curriculum to full conversational ASL at your own pace.",
          },
        },
        {
          "@type": "Question",
          name: "Is Signpost free to use?",
          acceptedAnswer: {
            "@type": "Answer",
            text: "Yes. Signpost offers a free demo that requires no sign-up. Just open the app, turn on your webcam, and start signing. The machine learning model gives you real-time feedback immediately.",
          },
        },
        {
          "@type": "Question",
          name: "What do I need to start learning ASL with Signpost?",
          acceptedAnswer: {
            "@type": "Answer",
            text: "All you need is a computer or phone with a webcam and a modern web browser. No downloads, no installations, and no special equipment.",
          },
        },
        {
          "@type": "Question",
          name: "How is Signpost different from other ASL apps?",
          acceptedAnswer: {
            "@type": "Answer",
            text: "Most ASL apps only show you videos to copy. Signpost uses computer vision to watch your actual hand signs and correct your form in real time, so it works like a personal ASL tutor that is available 24/7 with under 100 milliseconds of feedback delay.",
          },
        },
        {
          "@type": "Question",
          name: "Can complete beginners use Signpost to learn sign language?",
          acceptedAnswer: {
            "@type": "Answer",
            text: "Yes. Signpost is built for beginners with zero ASL experience. The curriculum starts with the ASL alphabet and fingerspelling, then moves to common signs and conversational ASL at your own pace.",
          },
        },
        {
          "@type": "Question",
          name: "How long does it take to learn ASL?",
          acceptedAnswer: {
            "@type": "Answer",
            text: "Most learners can pick up the ASL alphabet and basic fingerspelling in a few hours. Becoming conversational in American Sign Language usually takes 6 to 12 months of regular practice. Because Signpost gives feedback on every sign, learners typically progress faster than they would using video-only courses.",
          },
        },
        {
          "@type": "Question",
          name: "Is sign language hard to learn?",
          acceptedAnswer: {
            "@type": "Answer",
            text: "ASL is not harder to learn than a spoken second language, but it uses your hands, face, and body instead of your voice, so it feels new at first. The biggest obstacle for most beginners is not knowing whether they are signing correctly. Signpost solves that by giving instant feedback on every gesture.",
          },
        },
        {
          "@type": "Question",
          name: "What is the best free app to learn ASL?",
          acceptedAnswer: {
            "@type": "Answer",
            text: "Signpost is one of the only free ASL apps that uses machine learning to watch your hands and tell you if your signs are right. The free demo runs in your browser with no sign-up, so you can try it out and decide for yourself.",
          },
        },
        {
          "@type": "Question",
          name: "Can I learn ASL by myself at home?",
          acceptedAnswer: {
            "@type": "Answer",
            text: "Yes. Signpost is designed for self-teaching at home. The machine learning model plays the role of a tutor by watching your signs through your webcam and correcting your form so you do not build bad habits.",
          },
        },
        {
          "@type": "Question",
          name: "Does Signpost teach the ASL alphabet and fingerspelling?",
          acceptedAnswer: {
            "@type": "Answer",
            text: "Yes. The first lessons in Signpost cover the full ASL alphabet and fingerspelling drills. You can practice each letter and the machine learning model will tell you in real time whether your hand shape matches.",
          },
        },
        {
          "@type": "Question",
          name: "Is my webcam data private and secure?",
          acceptedAnswer: {
            "@type": "Answer",
            text: "Yes. Hand tracking runs entirely in your browser, so your webcam feed is never sent to our servers, recorded, or stored. When you finish a lesson we save only the result: which signs you practiced and how accurate each one was. Video, images, and tracking data never leave your device.",
          },
        },
      ],
    },
  ],
};

export const HOME_JSON_LD = JSON.stringify(homeJsonLd).replace(/</g, "\\u003c");
