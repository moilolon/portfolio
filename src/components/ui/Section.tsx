import type { ReactNode } from 'react';
import { hasGreyBackground, type SectionId } from '@/lib/sections';

interface SectionProps {
  id: SectionId;
  title: string;
  children: ReactNode;
}

// The frame of a section with a title. Information, which opens the page, has one of its own.
export default function Section({ id, title, children }: SectionProps) {
  return (
    <section id={id} className={hasGreyBackground(id) ? 'py-20 bg-foreground/5' : 'py-20'}>
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <h2 className="text-3xl md:text-4xl font-bold mb-12 text-center">{title}</h2>

        {children}
      </div>
    </section>
  );
}
