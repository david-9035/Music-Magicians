import React, { useEffect } from 'react';
import MarketingShell from '@/components/landing/MarketingShell';
import Reveal from '@/components/landing/Reveal';
import FaqItem from '@/components/landing/FaqItem';
import { Eyebrow, SectionHeading, FinalCTA } from '@/components/landing/MarketingPrimitives';

const SECTIONS = [
  {
    title: 'Getting started',
    items: [
      {
        q: 'What is Music Magicians?',
        a: 'Music Magicians is a music-practice platform designed to help piano students practise consistently and see their progress, while helping parents and teachers stay connected to that practice.',
      },
      {
        q: 'Who is Music Magicians for?',
        a: 'Music Magicians is designed for piano students, parents and piano teachers. Students use it to practise and track progress, parents use it to follow and support their child\u2019s practice, and teachers use it to guide and monitor practice between lessons.',
      },
      {
        q: 'Do I need a teacher to use Music Magicians?',
        a: 'No. A student can use Music Magicians on their own to track practice and progress. Connecting a parent or teacher is optional and adds shared goals, progress and communication.',
      },
      {
        q: 'Can I use Music Magicians alongside my existing piano lessons?',
        a: 'Yes. Music Magicians is designed to complement lessons by helping students practise consistently between them, and by letting parents and teachers see how that practice is going.',
      },
    ],
  },
  {
    title: 'Students',
    items: [
      {
        q: 'How does Music Magicians help me practise?',
        a: 'Music Magicians gives you a daily mission to aim for, a practice timer to record your sessions, a repertoire list for the pieces you\u2019re working on, goals to work towards, and XP, streaks and achievements that recognise consistent practice. Your progress page brings it all together.',
      },
      {
        q: 'Can I track the pieces I am practising?',
        a: 'Yes. Add pieces to your repertoire and Music Magicians tracks how long you\u2019ve practised each one and how many sessions you\u2019ve logged, with a status for each piece from learning through to mastered.',
      },
      {
        q: 'Can I use the metronome?',
        a: 'Yes. Music Magicians includes a metronome you can use while you practise, with tempo, time signature and subdivision settings.',
      },
      {
        q: 'How do XP and streaks work?',
        a: 'You earn XP for practice you record in Music Magicians, and completing your daily mission can earn a bonus. Streaks count the number of days in a row you\u2019ve practised. A rest day can be used to protect a streak when you need a day off.',
      },
      {
        q: 'What happens to my progress?',
        a: 'Your practice and progress are saved to your Music Magicians account. When you sign back in, your sessions, repertoire, goals, XP and achievements should still be there.',
      },
    ],
  },
  {
    title: 'Parents',
    items: [
      {
        q: 'How can I see my child\u2019s practice?',
        a: 'When you\u2019re connected to your child, your parent dashboard shows their practice time, sessions, streaks and a weekly chart. You can see practice recorded in Music Magicians alongside any practice you\u2019ve imported, and open a weekly summary for more detail.',
      },
      {
        q: 'Can I set practice goals for my child?',
        a: 'Yes. You can create goals for your child and Music Magicians tracks progress towards them from their practice automatically.',
      },
      {
        q: 'Can I set goals based on minutes, sessions or daily practice?',
        a: 'Yes. Goals can be based on minutes practised or number of sessions, set per day or per week, and you can choose how many weeks the goal runs for. You can also choose whether a goal counts all practice or only selected technical items.',
      },
      {
        q: 'Can I see their progress without managing every practice session?',
        a: 'Yes. Music Magicians tracks practice for you, so you can follow progress through your dashboard and weekly summary without having to record or check every session yourself.',
      },
      {
        q: 'Can I connect my account to my child\u2019s?',
        a: 'Yes. Your child has a connection code. Enter it in your parent dashboard to send a connection request, which your child approves.',
      },
      {
        q: 'Can teachers and parents both be connected to the same student?',
        a: 'Yes. A student can be connected to a parent and a teacher at the same time, so everyone can support the same practice and progress.',
      },
    ],
  },
  {
    title: 'Teachers',
    items: [
      {
        q: 'How can Music Magicians help me as a piano teacher?',
        a: 'Music Magicians helps you see what happens between lessons. You can connect with students, view their practice and progress, set goals and assign tasks to guide the week\u2019s practice, and work alongside parents.',
      },
      {
        q: 'Can I connect with my students?',
        a: 'Yes. Enter a student\u2019s connection code to send a request. If the student has a connected parent, the parent approves first.',
      },
      {
        q: 'Can I see how much my students have practised?',
        a: 'Yes. For each connected student you can see their practice time, the repertoire they\u2019ve worked on and the technical practice they\u2019ve logged.',
      },
      {
        q: 'Can I monitor progress between lessons?',
        a: 'Yes. A per-student view and weekly summary show whether practice is happening consistently, so you can spot how a student is getting on before the next lesson.',
      },
      {
        q: 'Can I set goals for students?',
        a: 'Yes. You can set the same kinds of goals as parents: by minutes or sessions, per day or per week, over a chosen number of weeks, and assign tasks that appear on the student\u2019s practice list.',
      },
      {
        q: 'Can I work alongside parents?',
        a: 'Yes. When you and a student\u2019s parent are both connected, you can message each other and stay aligned on the student\u2019s goals and progress.',
      },
    ],
  },
  {
    title: 'Practice & progress',
    items: [
      {
        q: 'Is the previous-hours import a one-off?',
        a: 'Yes. The import is a one-off way to bring in practice you\u2019ve already done elsewhere. Practice you record in Music Magicians after that is tracked normally.',
      },
      {
        q: 'What counts towards a practice session?',
        a: 'Practice you record with the Music Magicians practice timer counts as a session. Imported practice from another app is kept separate and does not count as a Music Magicians-recorded session.',
      },
      {
        q: 'Can I take a rest day?',
        a: 'Yes. You can mark a rest day to protect your streak when you need a day off from practising.',
      },
    ],
  },
  {
    title: 'Accounts & connections',
    items: [
      {
        q: 'What age groups can use Music Magicians?',
        a: 'Music Magicians has four account types: Child for ages 1\u201312, Adult for ages 13 and over, Parent and Teacher. Parents and teachers connect to a child or student to support their practice.',
      },
      {
        q: 'Can I change my account role?',
        a: 'You can change your account role once from your settings. If you need to change it again after that, please contact support.',
      },
      {
        q: 'Can I delete my account?',
        a: 'Yes. You can delete your account from your settings. This permanently removes your Music Magicians account and its practice data.',
      },
      {
        q: 'How do connections work?',
        a: 'Connections link a student with the people supporting them. A parent connects to their child using the child\u2019s connection code, and the child approves. A teacher connects to a student using the student\u2019s connection code. Connections are approved before any progress is shared, and you can revoke a connection at any time.',
      },
      {
        q: 'Who approves a teacher connection request?',
        a: 'If a student has an active parent connection, the teacher\u2019s request goes to the connected parent to approve. If the student does not have an active parent connection, the request goes directly to the student. When an active parent connection exists, the student cannot approve or reject the teacher request themselves.',
      },
    ],
  },
];

export default function Faq() {
  useEffect(() => {
    const prevTitle = document.title;
    const prevDesc = document.querySelector('meta[name="description"]');
    const prevDescContent = prevDesc?.getAttribute('content') || '';
    const prevCanonical = document.querySelector('link[rel="canonical"]');
    const prevCanonicalHref = prevCanonical?.getAttribute('href') || '';
    const prevRobots = document.querySelector('meta[name="robots"]');
    const prevRobotsContent = prevRobots?.getAttribute('content') || '';

    document.title = 'FAQ | Music Magicians';

    const desc = prevDesc || document.createElement('meta');
    desc.setAttribute('name', 'description');
    desc.setAttribute('content', 'Find answers about Music Magicians, including piano practice tracking, goals, progress, connections, previous practice hours, parents and teachers.');
    if (!prevDesc) document.head.appendChild(desc);

    const canonical = prevCanonical || document.createElement('link');
    canonical.setAttribute('rel', 'canonical');
    canonical.setAttribute('href', 'https://musicmagicians.app/faq');
    if (!prevCanonical) document.head.appendChild(canonical);

    const robots = prevRobots || document.createElement('meta');
    robots.setAttribute('name', 'robots');
    robots.setAttribute('content', 'index, follow');
    if (!prevRobots) document.head.appendChild(robots);

    return () => {
      document.title = prevTitle;
      if (prevDesc) prevDesc.setAttribute('content', prevDescContent); else desc.remove();
      if (prevCanonical) prevCanonical.setAttribute('href', prevCanonicalHref); else canonical.remove();
      if (prevRobots) prevRobots.setAttribute('content', prevRobotsContent); else robots.remove();
    };
  }, []);

  return (
    <MarketingShell>
      {/* HERO */}
      <section className="relative pt-32 pb-12 sm:pt-40 sm:pb-16">
        <div className="mx-auto max-w-3xl px-5 sm:px-6 text-center">
          <Reveal>
            <Eyebrow className="text-center block">FAQ</Eyebrow>
            <SectionHeading className="mt-4">Frequently asked questions</SectionHeading>
            <p className="mt-6 text-lg text-navy/70 leading-relaxed">
              Everything you need to know about Music Magicians, from getting started to tracking practice and staying connected.
            </p>
          </Reveal>
        </div>
      </section>

      {/* ACCORDION SECTIONS */}
      <section className="py-12 sm:py-16">
        <div className="mx-auto max-w-3xl px-5 sm:px-6 space-y-12">
          {SECTIONS.map((section) => (
            <Reveal key={section.title}>
              <div>
                <h2 className="font-display text-xl sm:text-2xl font-extrabold text-navy mb-4">{section.title}</h2>
                <div className="space-y-3">
                  {section.items.map((it) => (
                    <FaqItem key={it.q} question={it.q} answer={it.a} />
                  ))}
                </div>
              </div>
            </Reveal>
          ))}
        </div>
      </section>

      <FinalCTA
        title="Still have a question?"
        subtitle="Music Magicians is built for students, parents and teachers. Get started or log in to see it in action."
      />
    </MarketingShell>
  );
}