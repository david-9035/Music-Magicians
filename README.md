# Music Magicians

**Your practice. Your progress.**

A gamified piano practice web application designed to help young piano students build consistent daily practice habits while giving parents and teachers clear visibility into progress.

---

## Overview & Problem Statement

Young piano students frequently struggle with consistency between weekly lessons, often finding unstructured practice repetitive or overwhelming. Meanwhile, parents lack clear insight into what their child actually practised, and piano teachers have limited visibility into student habits outside of lessons.

**Music Magicians** addresses this gap by turning daily piano practice into a structured, rewarding routine through practice timers, daily missions, XP progression, and a digital Music Passport—connecting students, parents, and teachers in one platform.

---

## Intended Users

* **Young Piano Students:** Primary daily users who log practice sessions, complete missions, earn XP, and maintain practice streaks.
* **Parents:** Intended paying subscribers who monitor practice consistency, review progress summaries, and support their child's musical milestones.
* **Piano Teachers:** Recommenders and mentors who assign repertoire, set practice goals, and track student progress between lessons.

---

## Key Features

* **Student Profiles & Role Views:** Dedicated experiences tailored to students, parents, and teachers.
* **Practice Tracking & Timers:** Built-in session timers and structured practice logging across ~26 application views.
* **Daily Practice Missions:** Bite-sized daily objectives designed to encourage focused, intentional practice rather than clock-watching.
* **Gamification (XP, Levelling & Streaks):** Experience points, level progression, and daily streak tracking to reinforce habit formation.
* **Repertoire & Goal Management:** Track active pieces, technical exercises, and teacher-assigned milestones.
* **Music Passport:** A visual record of musical achievements, completed pieces, and progress milestones.
* **Parent & Teacher Connections:** Shared progress history and practice visibility across home and studio.

---

## Technology Stack & Architecture

* **Frontend:** React, Vite, Tailwind CSS
* **Backend & Database:** Base44 Cloud Platform (Base44 Entities, Authentication, and Deno serverless backend functions)
* **Deployment:** Custom domain hosting (`musicmagicians.app`)

### Architectural Note (Running Independently of Base44)

This repository preserves the complete frontend React codebase (`src/`) and backend function definitions (`base44/`). While the frontend UI is standard React + Vite, user authentication, entity storage (practice logs, XP, streaks, repertoire), and server-side role verification rely on Base44's managed backend infrastructure. Running the application live without a Base44 subscription would require migrating the data layer and auth provider to an independent backend such as Supabase or Firebase.

---

## Development Process & Commercial Validation

1. **Product Design & Full-Stack Build:** Designed and built the full ~26-page application, database entities, gamification rules, and marketing website (`musicmagicians.app`) using Base44 and AI-assisted development workflows.
2. **Go-to-Market & Outreach:** Attempted to validate commercial demand by launching social media campaigns and reaching out directly to local piano teachers across Buckinghamshire, UK, to recruit early testers and pilot studios.
3. **Outcome & Decision to Archive:** Despite completing the product and conducting direct local outreach, the platform did not gain paying customers or active external testers. Rather than continuing to incur hosting and subscription costs without validated demand, I decided to wind down commercial operations and preserve the codebase as an open-source portfolio case study.

---

## Lessons Learned

* **Validate before building at scale:** Building a 26-page feature-complete application before securing a small group of committed pilot teachers meant investing significant build effort ahead of user feedback.
* **Distribution is harder than building:** Reaching busy independent music teachers and parents requires warm trust channels or in-person demonstrations rather than cold outreach alone.
* **Security & Separation of Concerns:** Auditing the codebase prior to archiving highlighted the importance of keeping administrative authorization strictly server-side and storing configuration values in environment variables rather than hardcoding credentials.
* **Vendor Lock-in Trade-offs:** Full-stack rapid application platforms accelerate initial prototyping, but tightly coupled database and auth SDKs increase the effort required to migrate or self-host later.

---

## Screenshots

<img width="959" height="497" alt="image" src="https://github.com/user-attachments/assets/771f51e1-b1a9-4157-b2a7-979d2a0e7203" />
<img width="791" height="334" alt="image" src="https://github.com/user-attachments/assets/c93e3536-6abd-4fee-a35a-0dd981dcfd31" />
<img width="680" height="479" alt="image" src="https://github.com/user-attachments/assets/c5d9c13c-5758-43c5-a317-1fafd082123e" />
<img width="657" height="434" alt="image" src="https://github.com/user-attachments/assets/36d87f6a-64cc-4a10-b669-ba44edd839c6" />




