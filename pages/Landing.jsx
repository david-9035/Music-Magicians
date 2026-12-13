import React from 'react';
import { Link } from 'react-router-dom';
import MarketingShell from '@/components/landing/MarketingShell';
import Reveal from '@/components/landing/Reveal';
import PhoneFrame from '@/components/landing/PhoneFrame';
import { Eyebrow, SectionHeading, CTAButtons, FlowStrip, FinalCTA, Section, body } from '@/components/landing/MarketingPrimitives';
import StudentHomePreview from '@/components/landing/previews/StudentHomePreview';
import ParentDashboardPreview from '@/components/landing/previews/ParentDashboardPreview';
import TeacherDashboardPreview from '@/components/landing/previews/TeacherDashboardPreview';
import ScalePracticePreview from '@/components/landing/previews/ScalePracticePreview';
import EarlyAccessPopup from '@/components/landing/EarlyAccessPopup';
import { ArrowRight } from 'lucide-react';

export default function Landing() {
  return (
    <MarketingShell>
      {/* HERO */}
      <section className="relative pt-32 pb-20 sm:pt-40 sm:pb-28">
        <div className="mx-auto max-w-6xl px-5 sm:px-6 grid lg:grid-cols-2 gap-12 lg:gap-16 items-center">
          <div>
            <h1 className="font-heading text-4xl sm:text-5xl lg:text-6xl font-extrabold tracking-tight text-navy leading-[1.05]">
              Make practice feel like progress.
            </h1>
            <p className="mt-6 text-lg text-navy/70 max-w-md leading-relaxed">
              Music Magicians helps piano students build consistent practice habits while giving parents and teachers a clearer view of their progress.
            </p>
            <div className="mt-8">
              <CTAButtons />
            </div>
          </div>
          <Reveal y={24}>
            <PhoneFrame>
              <StudentHomePreview />
            </PhoneFrame>
          </Reveal>
        </div>
      </section>

      {/* GATEWAY TO AUDIENCES */}
      <Section className="bg-slate-50">
        <Reveal>
          <Eyebrow className="text-center block">Built for everyone around the practice</Eyebrow>
          <SectionHeading className="mt-4 text-center max-w-2xl mx-auto">One practice journey. Three perspectives.</SectionHeading>
        </Reveal>
        <div className="mt-12 grid md:grid-cols-2 gap-6 lg:gap-8">
          <Reveal>
            <Link to="/parents" className="group block rounded-3xl bg-white border border-slate-200 p-6 sm:p-8 hover:shadow-xl transition tap-highlight-none">
              <div className="flex items-center justify-between">
                <Eyebrow>For parents</Eyebrow>
                <ArrowRight className="w-5 h-5 text-navy/30 group-hover:text-navy group-hover:translate-x-1 transition" />
              </div>
              <SectionHeading className="mt-4 text-2xl sm:text-3xl">Support their practice without managing every session.</SectionHeading>
              <p className="mt-4 text-navy/70">See how much your child is practising, set goals and follow their progress, without having to ask.</p>
              <div className="mt-6">
                <PhoneFrame>
                  <ParentDashboardPreview />
                </PhoneFrame>
              </div>
            </Link>
          </Reveal>
          <Reveal delay={0.1}>
            <Link to="/teachers" className="group block rounded-3xl bg-white border border-slate-200 p-6 sm:p-8 hover:shadow-xl transition tap-highlight-none">
              <div className="flex items-center justify-between">
                <Eyebrow>For teachers</Eyebrow>
                <ArrowRight className="w-5 h-5 text-navy/30 group-hover:text-navy group-hover:translate-x-1 transition" />
              </div>
              <SectionHeading className="mt-4 text-2xl sm:text-3xl">Keep the lesson going after the student leaves.</SectionHeading>
              <p className="mt-4 text-navy/70">Set goals, monitor practice between lessons and guide students towards steady, visible progress.</p>
              <div className="mt-6">
                <PhoneFrame>
                  <TeacherDashboardPreview />
                </PhoneFrame>
              </div>
            </Link>
          </Reveal>
        </div>
      </Section>

      {/* HOW IT WORKS */}
      <Section>
        <Reveal>
          <Eyebrow>How it works</Eyebrow>
          <SectionHeading className="mt-4">From lesson to progress.</SectionHeading>
        </Reveal>
        <div className="mt-12">
          <FlowStrip />
        </div>
      </Section>

      {/* SCALE PRACTICE */}
      <ScalePracticePreview />

      <FinalCTA
        title="Ready to make practice feel like progress?"
        subtitle="Start building better practice habits with Music Magicians."
      />
      <EarlyAccessPopup />
    </MarketingShell>
  );
}