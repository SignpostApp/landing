import Image from "next/image";
import Link from "next/link";

import { ContactCard, LegalHeader, LegalTable, PolicyLinks } from "@/app/_components/legal";
import { pageMetadata } from "@/lib/seo";

export const metadata = pageMetadata({
  title: "Subprocessors",
  description:
    "The companies that process personal data for Signpost, what each one does, what data it handles, and where.",
  path: "/legal/subprocessors",
});

function Service({ logo, children }: { logo: string; children: string }) {
  return (
    <span className="flex items-start gap-3">
      {/* White in both themes: several of these marks are black. */}
      <span className="-my-1.5 flex size-9 shrink-0 items-center justify-center rounded-md border border-slate-200 bg-white">
        <Image
          src={`/icons/services/${logo}.svg`}
          alt=""
          width={20}
          height={20}
          className="size-5 object-contain"
        />
      </span>
      {children}
    </span>
  );
}

export default function SubprocessorsPage() {
  return (
    <article className="legal-page">
      <LegalHeader title="Subprocessors" />

      <section className="legal-section">
        <p className="legal-body">
          These are the companies that process personal data on our behalf to
          run Signpost. Each one only receives the data it needs to provide its
          service to us, and is bound by data processing terms that limit what
          it can do with it.
        </p>
        <p className="legal-body">
          Signpost&rsquo;s application servers are run by our own team, so
          there&rsquo;s no separate hosting company on this list.
        </p>
        <LegalTable
          columns={["Provider", "What they do for us", "Data they handle", "Location"]}
          rows={[
            [
              <Service key="cloudflare" logo="cloudflare">Cloudflare</Service>,
              "DNS, content delivery, and security for every Signpost site. All traffic passes through Cloudflare.",
              "IP addresses and request data, while in transit",
              "Global network, US company",
            ],
            [
              <Service key="neon" logo="neon">Neon</Service>,
              "Hosts our main database.",
              "Account, progress, class, billing, and LMS data",
              "United States (AWS, Oregon)",
            ],
            [
              <Service key="clerk" logo="clerk">Clerk</Service>,
              "Sign-in and account management.",
              "Name, email address, profile picture, and sign-in activity",
              "United States",
            ],
            [
              <Service key="stripe" logo="stripe">Stripe</Service>,
              "Payments and subscriptions.",
              "Name, email address, payment details, and billing address",
              "United States",
            ],
            [
              <Service key="posthog" logo="posthog">PostHog</Service>,
              "Product analytics for the website and app.",
              "Usage events, device and browser details, approximate location, and account ID",
              "United States",
            ],
            [
              <Service key="google-analytics" logo="google-analytics">Google (Google Analytics)</Service>,
              "Website analytics.",
              "Pages viewed, device and browser details, and IP address",
              "United States and other countries",
            ],
          ]}
        />
      </section>

      <section className="legal-section">
        <h2 className="legal-heading">Services your browser connects to</h2>
        <p className="legal-body">
          These services aren&rsquo;t subprocessors, because we don&rsquo;t send
          them your account information. Your browser loads content from them
          directly, so they receive your IP address and basic browser details
          when it does.
        </p>
        <LegalTable
          columns={["Service", "Why"]}
          rows={[
            [
              <Service key="youtube" logo="youtube">YouTube</Service>,
              "Plays embedded sign videos, in privacy-enhanced mode.",
            ],
            [
              <Service key="lifeprint" logo="lifeprint">Lifeprint</Service>,
              "Serves sign images and reference pages.",
            ],
            [
              <Service key="google-cloud" logo="google-cloud">Google Cloud Storage</Service>,
              "Serves the MediaPipe hand and face tracking models.",
            ],
            [
              <Service key="jsdelivr" logo="jsdelivr">jsDelivr</Service>,
              "Serves the MediaPipe tracking library.",
            ],
            [
              <Service key="better-stack" logo="better-stack">Better Stack</Service>,
              "Hosts our status page at status.signpostasl.com.",
            ],
          ]}
        />
        <p className="legal-body">
          If you use Signpost through school, information is also exchanged
          with your school&rsquo;s learning management system. That system is
          run by or for your school, not by us. Our{" "}
          <Link href="/legal/privacy">Privacy Policy</Link> explains what&rsquo;s
          shared.
        </p>
      </section>

      <section className="legal-section">
        <h2 className="legal-heading">Changes to this list</h2>
        <p className="legal-body">
          We update this page when we add or replace a subprocessor. The date at
          the top shows the last change. If you have questions about any
          provider, get in touch.
        </p>
        <ContactCard />
      </section>

      <section className="legal-section">
        <h2 className="legal-heading">Related</h2>
        <PolicyLinks current="/legal/subprocessors" />
      </section>
    </article>
  );
}
