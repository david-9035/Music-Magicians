import React from 'react';
import { Link } from 'react-router-dom';
import MarketingShell from '@/components/landing/MarketingShell';
import Reveal from '@/components/landing/Reveal';
import {
  Eyebrow, SectionHeading, CTAButtons, Section, FinalCTA, FlowStrip,
} from '@/components/landing/MarketingPrimitives';

const PRINCIPLES = [
  { title: 'The product is the proof', text: 'Music Magicians shows its value through real screens and real progress, not claims.' },
  { title: 'Practice first', text: 'Every feature exists to support consistent, meaningful practice between lessons.' },
  { title: 'Privacy by design', text: 'Parents and teachers see what they need to, no more, with approval built in.' },
  { title: 'Approachable, not childish', text: 'A musical tool that respects students and the adults guiding them.' },
];

export default function About() {
  return (
    <MarketingShell>
      {/* HERO */}
      <section className="relative pt-32 pb-16 sm:pt-40 sm:pb-20">
        <div className="mx-auto max-w-3xl px-5 sm:px-6 text-center">
          <Reveal>
            <Eyebrow className="text-center block">About Music Magicians</Eyebrow>
            <h1 className="mt-4 font-heading text-3xl sm:text-4xl lg:text-5xl font-extrabold tracking-tight text-navy leading-[1.08]">The gap between lessons is where progress is made.</h1>
            <p className="mt-6 text-lg text-navy/70 leading-relaxed">
              Lessons happen once a week. The practice that happens at home is where skills are reinforced, pieces are developed and confidence grows. Music Magicians brings that practice into one place, so students stay motivated and the people supporting them can see how it’s going.
            </p>
            <div className="mt-8 flex justify-center">
              <CTAButtons primaryLabel="Get started" />
            </div>
          </Reveal>
        </div>
      </section>

      {/* STORY */}
      <Section className="bg-slate-50">
        <div className="mx-auto max-w-3xl">
          <Reveal>
            <Eyebrow>Why we built it</Eyebrow>
            <SectionHeading className="mt-4">Progress happens between the lessons.</SectionHeading>
            <div className="mt-6 space-y-4">
              <p className="text-lg text-navy/70 leading-relaxed">
                Great piano teaching does not stop when the lesson ends. But the week in between is mostly invisible to the teacher, to the parent, and sometimes even to the student.
              </p>
              <p className="text-lg text-navy/70 leading-relaxed">
                Music Magicians makes that week visible. Students track their practice and earn recognition for consistency. Parents follow along without managing every session. Teachers see what happened at home and guide the next step.
              </p>
              <p className="text-lg text-navy/70 leading-relaxed">
                One practice journey, three perspectives, all working towards the same progress.
              </p>
            </div>
          </Reveal>
        </div>
      </Section>

      {/* PRINCIPLES */}
      <Section>
        <Reveal>
          <Eyebrow>What we believe</Eyebrow>
          <SectionHeading className="mt-4">Principles behind Music Magicians.</SectionHeading>
        </Reveal>
        <div className="mt-12 grid sm:grid-cols-2 gap-6">
          {PRINCIPLES.map((p, i) => (
            <Reveal key={p.title} delay={i * 0.08}>
              <div className="rounded-3xl bg-white border border-slate-200 p-6 h-full">
                <h3 className="font-display text-xl font-extrabold text-navy">{p.title}</h3>
                <p className="mt-2 text-navy/70">{p.text}</p>
              </div>
            </Reveal>
          ))}
        </div>
      </Section>

      {/* HOW IT WORKS */}
      <Section className="bg-slate-50">
        <Reveal>
          <Eyebrow>How it works</Eyebrow>
          <SectionHeading className="mt-4">From lesson to progress.</SectionHeading>
        </Reveal>
        <div className="mt-12">
          <FlowStrip />
        </div>
      </Section>

      <FinalCTA
        title="Make practice feel like progress."
        subtitle="Music Magicians is built for students, parents and teachers, together."
      />
    </MarketingShell>
  );
}