import type { ReactNode } from 'react'
import { Link } from 'react-router-dom'
import { fetchSettings } from '../lib/data'
import { useAsync } from '../lib/useAsync'
import { useSeo } from '../lib/utils'
import { isConfigured } from '../lib/supabase'

function Page({ eyebrow, title, description, children }: { eyebrow: string; title: string; description: string; children: ReactNode }) {
  useSeo(`${title} — PAVANI MNP`, description)
  return (
    <div className="container-x max-w-3xl py-14 sm:py-20">
      <p className="eyebrow">{eyebrow}</p>
      <h1 className="mt-2 text-4xl sm:text-5xl">{title}</h1>
      <div className="mt-8 space-y-5 leading-relaxed text-ink/80 [&_h2]:mt-10 [&_h2]:text-2xl [&_h2]:text-ink [&_ul]:list-disc [&_ul]:space-y-2 [&_ul]:pl-6">{children}</div>
    </div>
  )
}

export function About() {
  return (
    <Page eyebrow="Our story" title="About Us" description="About PAVANI MNP, a premium product discovery platform.">
      <p>PAVANI MNP is a product discovery platform built around one idea: <em>Discover More. Choose Better.</em></p>
      <p>We bring together products from trusted online retailers and present them clearly, so you can explore, compare and decide with confidence.</p>
      <h2>How we work</h2>
      <ul>
        <li>We curate and publish products ourselves.</li>
        <li>When you click “Buy Now” you are taken to the retailer&apos;s own website to complete your purchase.</li>
        <li>We may earn a commission from qualifying purchases, at no extra cost to you. See our <Link className="underline" to="/affiliate-disclosure">Affiliate Disclosure</Link>.</li>
        <li>We do not sell products directly and we do not publish invented reviews or ratings.</li>
      </ul>
    </Page>
  )
}

export function Contact() {
  const { data } = useAsync(() => (isConfigured ? fetchSettings() : Promise.resolve({} as Record<string, string>)), [])
  const email = data?.contact_email
  return (
    <Page eyebrow="Get in touch" title="Contact Us" description="Contact PAVANI MNP.">
      <p>Questions, feedback or a problem with a listing? We would be glad to hear from you.</p>
      {email ? (
        <p>Email us at <a className="underline underline-offset-2 hover:text-goldDark" href={`mailto:${email}`}>{email}</a>.</p>
      ) : (
        <p>Our contact email has not been added yet. The site owner can add it in Admin → Settings.</p>
      )}
      <p>Please note that we are not the seller of the products shown. Questions about orders, delivery, returns or refunds must go to the retailer you bought from.</p>
    </Page>
  )
}

export function Privacy() {
  return (
    <Page eyebrow="Legal" title="Privacy Policy" description="How PAVANI MNP handles your information.">
      <p>This is a general-purpose policy and should be reviewed by a qualified professional to confirm it meets the laws that apply to you.</p>
      <h2>Information we collect</h2>
      <ul>
        <li><strong>Affiliate link clicks:</strong> when you click a Buy Now button we record the product, the time, the affiliate network, the destination website and your approximate market (taken from your browser language). We do not record your name or email with this.</li>
        <li><strong>Newsletter (optional):</strong> if you subscribe, we store your email address and your consent. You can ask us to remove it at any time.</li>
        <li><strong>Comparison list:</strong> stored only in your own browser, never sent to us.</li>
      </ul>
      <h2>Third parties</h2>
      <p>When you click through to a retailer, that retailer and its affiliate network may use cookies and collect data under their own policies. Our fonts are loaded from Google Fonts and our data is hosted with Supabase.</p>
      <h2>Your choices</h2>
      <p>You may request access to or deletion of any personal data we hold by contacting us using the details on the Contact page.</p>
    </Page>
  )
}

export function Terms() {
  return (
    <Page eyebrow="Legal" title="Terms & Conditions" description="Terms of use for PAVANI MNP.">
      <p>This is a general-purpose template and should be reviewed by a qualified professional before you rely on it.</p>
      <h2>Use of this site</h2>
      <p>By using PAVANI MNP you agree to use it lawfully and not to attempt to disrupt it or access areas that are not meant for the public.</p>
      <h2>Products, prices and availability</h2>
      <p>We are not the seller. Product details, prices and availability are shown for convenience, may change without notice and may differ on the retailer&apos;s site. The retailer&apos;s information is always the one that applies to your purchase.</p>
      <h2>Affiliate links</h2>
      <p>Many links on this site are affiliate links. See the <Link className="underline" to="/affiliate-disclosure">Affiliate Disclosure</Link>.</p>
      <h2>Liability</h2>
      <p>To the extent allowed by law, PAVANI MNP is not responsible for the products, services or websites of third-party retailers, or for losses arising from reliance on information shown here.</p>
    </Page>
  )
}

export function AffiliateDisclosure() {
  return (
    <Page eyebrow="Transparency" title="Affiliate Disclosure" description="How PAVANI MNP earns money through affiliate links.">
      <p>PAVANI MNP participates in affiliate programs, which may include Amazon Associates, Flipkart Affiliate, eBay Partner Network and others.</p>
      <p>This means that when you click certain links and make a qualifying purchase on the retailer&apos;s website, we may earn a commission. <strong>It does not cost you anything extra</strong>, and it does not change the price you pay.</p>
      <h2>Our commitments</h2>
      <ul>
        <li>Buy Now buttons are affiliate links and are labelled as such near them.</li>
        <li>We do not publish fabricated reviews, ratings, prices or availability.</li>
        <li>We do not claim any sale or commission unless it has been confirmed by the affiliate network.</li>
      </ul>
      <p>Where required by a specific program, additional wording such as “As an Amazon Associate I earn from qualifying purchases” applies to the relevant links.</p>
    </Page>
  )
}
