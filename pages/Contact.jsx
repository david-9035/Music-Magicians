import React, { useState } from 'react';
import MarketingShell from '@/components/landing/MarketingShell';
import Reveal from '@/components/landing/Reveal';
import { Eyebrow } from '@/components/landing/MarketingPrimitives';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { Button } from '@/components/ui/button';
import { Label } from '@/components/ui/label';
import { base44 } from '@/api/base44Client';
import { useToast } from '@/components/ui/use-toast';

export default function Contact() {
  const { toast } = useToast();
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [message, setMessage] = useState('');
  const [submitting, setSubmitting] = useState(false);

  async function handleSubmit(e) {
    e.preventDefault();
    if (submitting) return;
    setSubmitting(true);
    try {
      const res = await base44.functions.invoke('sendContactMessage', { name, email, message });
      if (res?.data?.ok) {
        toast({ title: 'Message sent', description: 'Thanks for getting in touch. We will reply soon.' });
        setName('');
        setEmail('');
        setMessage('');
      } else {
        throw new Error(res?.data?.error || 'Something went wrong');
      }
    } catch (err) {
      const msg = err?.response?.data?.error || err?.message || 'Please try again later.';
      toast({ title: 'Could not send message', description: msg, variant: 'destructive' });
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <MarketingShell>
      <section className="pt-32 pb-12 sm:pt-40 sm:pb-16">
        <div className="mx-auto max-w-2xl px-5 sm:px-6 text-center">
          <Reveal>
            <Eyebrow className="text-center block">Contact</Eyebrow>
            <h1 className="mt-4 font-heading text-3xl sm:text-4xl lg:text-5xl font-extrabold tracking-tight text-navy leading-[1.08]">Get in touch</h1>
            <p className="mt-6 text-lg text-navy/70 leading-relaxed">
              Have a question about Music Magicians, a partnership enquiry, or need a hand getting set up? Send us a message and we will get back to you.
            </p>
          </Reveal>
        </div>
      </section>

      <section className="pb-24">
        <div className="mx-auto max-w-xl px-5 sm:px-6">
          <Reveal>
            <form
              onSubmit={handleSubmit}
              className="space-y-5 bg-white border border-slate-200 rounded-2xl p-6 sm:p-8 shadow-sm"
            >
              <div className="space-y-2">
                <Label htmlFor="name">Name</Label>
                <Input
                  id="name"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  required
                  maxLength={120}
                  placeholder="Your name"
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="email">Email</Label>
                <Input
                  id="email"
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  required
                  maxLength={160}
                  placeholder="you@example.com"
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="message">Message</Label>
                <Textarea
                  id="message"
                  value={message}
                  onChange={(e) => setMessage(e.target.value)}
                  required
                  maxLength={5000}
                  placeholder="How can we help?"
                  rows={5}
                />
              </div>
              <Button
                type="submit"
                disabled={submitting}
                className="w-full h-12 rounded-full bg-navy text-white border-0 hover:bg-navy/90"
              >
                {submitting ? 'Sending…' : 'Send message'}
              </Button>
            </form>
          </Reveal>
        </div>
      </section>
    </MarketingShell>
  );
}