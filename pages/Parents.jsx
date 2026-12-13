import React from 'react';
import MarketingShell from '@/components/landing/MarketingShell';
import Reveal from '@/components/landing/Reveal';
import {
  Eyebrow, SectionHeading, CTAButtons, FeatureSplit, BulletList,
  Section, FinalCTA, body,
} from '@/components/landing/MarketingPrimitives';
import ParentDashboardPreview from '@/components/landing/previews/ParentDashboardPreview';
import GoalPreview from '@/components/landing/previews/GoalPreview';
import ConnectionPreview from '@/components/landing/previews/ConnectionPreview';
import WeeklySummaryPreview from '@/components/landing/previews/WeeklySummaryPreview';
import PassportPreview from '@/components/landing/previews/PassportPreview';
import ProgressPreview from '@/components/landing/previews/ProgressPreview';

export default function Parents() {
  return (
    <MarketingShell>
      {/* HERO */}
      <section className="relative pt-32 pb-16 sm:pt-40 sm:pb-20">
        <div className="mx-auto max-w-3xl px-5 sm:px-6 text-center">
          <Reveal>
            <Eyebrow className="text-center block">For parents</Eyebrow>
            <SectionHeading className="mt-4">Support their practice without having to manage every session.</SectionHeading>
            <p className="mt-6 text-lg text-navy/70 leading-relaxed">
              Music Magicians helps you understand what is happening between piano lessons and encourages better practice habits, so you can step back without losing sight of progress.
            </p>
            <div className="mt-8 flex justify-center">
              <CTAButtons />
            </div>
          </Reveal>
        </div>
      </section>

      {/* PRACTICE VISIBILITY */}
      <Section className="bg-slate-50">
        <FeatureSplit
          eb="Practice visibility"
          title="See how much your child is practising, and how it’s progressing."
          preview={<ParentDashboardPreview />}
          previewMaxW="max-w-[340px]"
          reverse
        >
          <p className={body}>
            A clear, honest picture of practice at home. Music Magicians shows practice time logged in the app alongside practice you import from lessons, so the numbers reflect real effort.
          </p>
          <BulletList items={[
            'Practice time, sessions and streaks at a glance',
            'Separate app practice and imported lesson practice',
            'Weekly chart showing how practice builds over time',
          ]} />
        </FeatureSplit>
      </Section>

      {/* GOALS */}
      <Section>
        <FeatureSplit
          eb="Goals"
          title="Set a goal. Let Music Magicians track it. Celebrate when they reach it."
          preview={<GoalPreview />}
          previewMaxW="max-w-[340px]"
        >
          <p className={body}>
            Create goals tailored to your child and the time you have. Music Magicians tracks progress automatically from their practice: no spreadsheets, no nagging.
          </p>
          <BulletList items={[
            'Minutes practised per week',
            'Number of practice sessions',
            'Daily practice targets',
            'Goals lasting a selected number of weeks',
          ]} />
        </FeatureSplit>
      </Section>

      {/* PARENT + TEACHER CONNECTION */}
      <Section className="bg-slate-50">
        <FeatureSplit
          eb="Parent + teacher connection"
          title="Keep everyone working towards the same progress."
          preview={<ConnectionPreview />}
          previewMaxW="max-w-[340px]"
          reverse
        >
          <p className={body}>
            Share a connection code with your child’s teacher and approve their request to join. When teacher, parent and student are connected, everyone supports the same musical journey.
          </p>
          <BulletList items={[
            'A single connection code keeps sharing simple',
            'Approve teacher requests before they can see your child',
            'Parent and teacher stay aligned on goals and progress',
          ]} />
        </FeatureSplit>
      </Section>

      {/* WEEKLY PROGRESS */}
      <Section>
        <FeatureSplit
          eb="Weekly progress"
          title="A clearer picture, without asking “Have you practised yet?”"
          preview={<WeeklySummaryPreview />}
          previewMaxW="max-w-[340px]"
        >
          <p className={body}>
            Each week, Music Magicians brings practice together into one summary: time, sessions, XP, the pieces worked on, the goals reached, and the ones still in progress.
          </p>
          <BulletList items={[
            'Practice by day, with totals for the week',
            'Goals completed, in progress and not yet met',
            'Pieces and technical work practised',
          ]} />
        </FeatureSplit>
      </Section>

      {/* ACHIEVEMENTS + MUSIC PASSPORT */}
      <Section className="bg-slate-50">
        <FeatureSplit
          eb="Achievements + Music Passport"
          title="Make progress something they can see."
          preview={<PassportPreview />}
          previewMaxW="max-w-[340px]"
          reverse
        >
          <p className={body}>
            Students collect achievement stamps in a Music Passport, a visual record of milestones earned through real practice. You see the progress they’re making; they see a journey worth continuing.
          </p>
          <BulletList items={[
            'Stamps for streaks, sessions, time and milestones',
            'Repertoire tracked from learning to mastered',
            'A record students look back on with pride',
          ]} />
        </FeatureSplit>
      </Section>

      {/* XP + STREAKS */}
      <Section>
        <FeatureSplit
          eb="XP + streaks"
          title="Designed to reward consistency, not just hours."
          preview={<ProgressPreview />}
          previewMaxW="max-w-[340px]"
        >
          <p className={body}>
            XP and streaks encourage showing up regularly. Rest days protect a streak when life gets in the way, so the focus stays on steady, sustainable progress, not hours for the sake of hours.
          </p>
          <BulletList items={[
            'XP earned for real, logged practice',
            'Streaks that reward daily consistency',
            'Rest days to protect a streak when needed',
          ]} />
        </FeatureSplit>
      </Section>

      <FinalCTA
        title="Support better practice with Music Magicians."
        subtitle="Set goals, follow progress and step back from managing every session."
      />
    </MarketingShell>
  );
}