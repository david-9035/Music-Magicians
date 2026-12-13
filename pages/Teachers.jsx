import React from 'react';
import MarketingShell from '@/components/landing/MarketingShell';
import Reveal from '@/components/landing/Reveal';
import {
  Eyebrow, SectionHeading, CTAButtons, FeatureSplit, BulletList,
  Section, FinalCTA, FlowStrip,
} from '@/components/landing/MarketingPrimitives';
import TeacherDashboardPreview from '@/components/landing/previews/TeacherDashboardPreview';
import TeacherGoalPreview from '@/components/landing/previews/TeacherGoalPreview';
import ProgressPreview from '@/components/landing/previews/ProgressPreview';
import TeacherConnectionPreview from '@/components/landing/previews/TeacherConnectionPreview';
import TeacherTaskPreview from '@/components/landing/previews/TeacherTaskPreview';

export default function Teachers() {
  return (
    <MarketingShell>
      {/* HERO */}
      <section className="relative pt-32 pb-16 sm:pt-40 sm:pb-20">
        <div className="mx-auto max-w-3xl px-5 sm:px-6 text-center">
          <Reveal>
            <Eyebrow className="text-center block">For teachers</Eyebrow>
            <SectionHeading className="mt-4">Keep the lesson going after the student leaves.</SectionHeading>
            <p className="mt-6 text-lg text-navy/70 leading-relaxed">
              Music Magicians helps you see what happens between lessons and guide students’ practice, so the work you do in the studio carries through the week.
            </p>
            <div className="mt-8 flex justify-center">
              <CTAButtons />
            </div>
          </Reveal>
        </div>
      </section>

      {/* STUDENT PROGRESS */}
      <Section className="bg-slate-50">
        <FeatureSplit
          eb="Student progress"
          title="See what happens between lessons."
          preview={<TeacherDashboardPreview />}
          previewMaxW="max-w-[340px]"
          reverse
        >
          <p className="text-lg text-navy/70 leading-relaxed">
            For each student, a clear overview of practice time, the repertoire they’re working on and the technical work they’ve done, so you walk into every lesson already knowing where they are.
          </p>
          <BulletList items={[
            'Practice time today and across the week',
            'Repertoire and technical work logged at home',
            'A per-student view, organised in one place',
          ]} />
        </FeatureSplit>
      </Section>

      {/* GOALS */}
      <Section>
        <FeatureSplit
          eb="Goals"
          title="Set goals that keep students focused between lessons."
          preview={<TeacherGoalPreview />}
          previewMaxW="max-w-[340px]"
        >
          <p className="text-lg text-navy/70 leading-relaxed">
            Create goals by minutes, sessions or specific technical items, over a chosen number of weeks. Music Magicians tracks progress from the student’s practice and shows you how they’re getting on.
          </p>
          <BulletList items={[
            'Minutes or sessions per day or per week',
            'Goals tied to specific technical items',
            'Progress synced from the student’s practice',
          ]} />
        </FeatureSplit>
      </Section>

      {/* PRACTICE MONITORING */}
      <Section className="bg-slate-50">
        <FeatureSplit
          eb="Practice monitoring"
          title="Know whether practice is actually happening."
          preview={<ProgressPreview />}
          previewMaxW="max-w-[340px]"
          reverse
        >
          <p className="text-lg text-navy/70 leading-relaxed">
            A weekly chart and running totals show whether a student is practising consistently, or going days without picking up the instrument. You can spot the pattern before the next lesson.
          </p>
          <BulletList items={[
            'Weekly practice chart with day-by-day detail',
            'Streaks and longest streaks at a glance',
            'Sessions, total time and pieces mastered',
          ]} />
        </FeatureSplit>
      </Section>

      {/* STUDENT CONNECTIONS */}
      <Section>
        <FeatureSplit
          eb="Student connections"
          title="Connect with students, and their parents."
          preview={<TeacherConnectionPreview />}
          previewMaxW="max-w-[340px]"
        >
          <p className="text-lg text-navy/70 leading-relaxed">
            Add a student with their connection code. If they have a connected parent, the parent approves first, so you work alongside families with their consent, not around them.
          </p>
          <BulletList items={[
            'Connect by a simple connection code',
            'Parent approval keeps families in control',
            'Message parents directly when connected',
          ]} />
        </FeatureSplit>
      </Section>

      {/* FEEDBACK / GUIDANCE */}
      <Section className="bg-slate-50">
        <FeatureSplit
          eb="Feedback & guidance"
          title="Assign tasks that guide the week’s practice."
          preview={<TeacherTaskPreview />}
          previewMaxW="max-w-[340px]"
          reverse
        >
          <p className="text-lg text-navy/70 leading-relaxed">
            Send specific tasks and technical goals straight to a student’s practice list. They see what to work on; you see whether it got done.
          </p>
          <BulletList items={[
            'Free-text tasks for repertoire and technique',
            'Technical goals with a minute target',
            'Tasks appear on the student’s home screen',
          ]} />
        </FeatureSplit>
      </Section>

      {/* PARENT + TEACHER COLLABORATION */}
      <Section>
        <Reveal>
          <Eyebrow>Parent + teacher collaboration</Eyebrow>
          <SectionHeading className="mt-4">Teach in the lesson. Guide the practice. See the progress.</SectionHeading>
          <p className="mt-6 text-lg text-navy/70 max-w-2xl leading-relaxed">
            Music Magicians connects the people supporting a student’s musical development, so the lesson, the practice at home and the progress over time all point the same way.
          </p>
        </Reveal>
        <div className="mt-14">
          <FlowStrip />
        </div>
      </Section>

      <FinalCTA
        title="Bring Music Magicians into your teaching."
        subtitle="See between lessons, set the week’s practice and watch progress build."
      />
    </MarketingShell>
  );
}