import type { ComponentType } from 'react';
import AboutMe from './AboutMe';
import Experience from './Experience';
import Information from './Information';
import Projects from './Projects';
import Technologies from './Technologies';
import Training from './Training';
import { SECTIONS, type SectionId } from '@/lib/sections';

const components: Record<SectionId, ComponentType> = {
  information: Information,
  technologies: Technologies,
  experience: Experience,
  projects: Projects,
  training: Training,
  about: AboutMe,
};

// Every section of the page, in the order of the list that also decides their backgrounds
export default function Sections() {
  return SECTIONS.map((id) => {
    const Component = components[id];
    return <Component key={id} />;
  });
}
