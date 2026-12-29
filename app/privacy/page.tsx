import type { Metadata } from "next";
import { GrievanceSection } from "@/components/grievance-section";
import { LegalPage } from "@/components/legal-page";

export const metadata: Metadata = { title: "Privacy policy · Peerpop" };

export default function PrivacyPage() {
  return (
    <LegalPage title="Privacy policy" updated="29 December 2026">
      <p>
        Peerpop helps content creators in India find each other and collaborate. This page explains what we collect,
        why, and the choices you have. Questions? Write to <a className="text-brand-ink" href="mailto:hello@peerpop.in">hello@peerpop.in</a>.
      </p>
      <h2>What we collect</h2>
      <ul>
        <li>Your email address, and your name and photo if you sign in with Google.</li>
        <li>What you add to your profile: name, photo, bio, city, niches, skills, languages, social links and videos.</li>
        <li>Contact details you choose to share (email, WhatsApp, a note). These are shown only to people you connect with.</li>
        <li>
          Public YouTube channel numbers (subscribers, views, uploads) once you verify your channel. We read only
          public data through the YouTube API and never get access to your YouTube account.
        </li>
        <li>Your connection requests and connections, and the notifications we send you about them.</li>
        <li>Your posts, comments, project posts, and the messages you send and receive on Peerpop.</li>
        <li>
          If you join as a brand or agency: your work email, company name, your name, industry, city, website or
          Instagram, logo and the brand deals you post.
        </li>
      </ul>
      <h2>How we use it</h2>
      <ul>
        <li>To show your profile and let other creators find you in search, if you choose to be listed.</li>
        <li>To verify that a YouTube channel belongs to you and keep its numbers up to date daily.</li>
        <li>To email you about connection requests and other activity on your account.</li>
        <li>To keep Peerpop safe, for example by limiting spam requests.</li>
      </ul>
      <p>We don&apos;t sell your data and we don&apos;t show ads inside Peerpop.</p>
      <h2>Visitor counts</h2>
      <p>
        We use Vercel Web Analytics to count visits to peerpop.in: which pages are viewed, which site or app you came from,
        your country and the type of device. It uses no cookies and does not identify you or follow you across other sites.
      </p>
      <h2>Meta Pixel (for our ads)</h2>
      <p>
        We advertise Peerpop on Instagram and Facebook. On peerpop.in we use the Meta Pixel, a small piece of code from
        Meta, to learn which of our ads bring people to the site and to sign up. It tells Meta which page was visited and
        when someone creates an account, along with technical details such as your browser and IP address. We don&apos;t
        send Meta your password, messages or anything you write on Peerpop. Meta handles this under its own{" "}
        <a className="text-brand-ink" href="https://www.facebook.com/privacy/policy/">
          privacy policy
        </a>
        , and you can control ads based on this in your{" "}
        <a className="text-brand-ink" href="https://accountscenter.facebook.com/ad_preferences">
          Meta ad preferences
        </a>
        .
      </p>
      <h2>Who we share it with</h2>
      <p>
        We use a few providers to run Peerpop: Supabase (database and sign-in), Vercel (hosting), Resend (email),
        Google (sign-in and YouTube data) and Meta (measuring our ads, see above).
        They process data only to provide their service to us. Our use of
        information received from Google APIs follows the{" "}
        <a className="text-brand-ink" href="https://developers.google.com/terms/api-services-user-data-policy">
          Google API Services User Data Policy
        </a>
        , including its Limited Use requirements.
      </p>
      <h2>Your choices</h2>
      <ul>
        <li>Turn off &quot;Show my profile in search&quot; at any time to hide your profile.</li>
        <li>Edit or remove anything on your profile, and remove your YouTube channel, from Edit profile.</li>
        <li>
          To delete your account and its data, email <a className="text-brand-ink" href="mailto:hello@peerpop.in">hello@peerpop.in</a>{" "}
          from the address you sign in with. We remove it from Peerpop within 30 days. As Indian law requires, we keep a
          locked copy for 180 days that only we can access, then delete it for good.
        </li>
      </ul>
      <h2>When the law requires it</h2>
      <p>
        If a government agency or court lawfully asks, we may share account information, posts and messages with them, as
        India&apos;s IT Act and IT Rules 2021 require.
      </p>
      <h2>Keeping data safe</h2>
      <p>
        Data is stored with Supabase and protected by access rules so people only see what they are allowed to. YouTube
        numbers stop showing as verified if we can&apos;t refresh them for 7 days.
      </p>
      <GrievanceSection />
      <h2>Changes</h2>
      <p>If we change this policy, we&apos;ll update the date above and tell you by email for any important change.</p>
    </LegalPage>
  );
}
