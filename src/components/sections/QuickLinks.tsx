import type { ReactElement } from 'react';
import Link from 'next/link';
import { useTranslations } from 'next-intl';
import {
  EmailIcon,
  GithubIcon,
  LinkedInIcon,
  ResumeIcon,
} from '@/components/icons/information';
import type { PersonalInfo } from '@/types/information';

interface QuickLinksProps {
  personalInfo: PersonalInfo;
}

interface QuickLink {
  // Also the key of its label in the messages: "information.<id>"
  id: 'email' | 'resume' | 'github' | 'linkedin';
  icon: ReactElement;
  url: string;
  color: string;
}

// The buttons under the name. Where they lead is content (src/content/profile.json);
// their icon and colors are here.
export default function QuickLinks({ personalInfo }: QuickLinksProps) {
  const t = useTranslations('information');
  const links: QuickLink[] = [
    {
      id: 'email',
      icon: <EmailIcon />,
      url: `mailto:${personalInfo.email}`,
      color: 'bg-blue-500 hover:bg-blue-600 text-white',
    },
    {
      id: 'resume',
      icon: <ResumeIcon />,
      url: personalInfo.cv,
      color: 'bg-gray-200 hover:bg-gray-300 text-gray-900',
    },
    {
      id: 'github',
      icon: <GithubIcon />,
      url: personalInfo.github,
      color: 'bg-gray-800 hover:bg-gray-900 text-white',
    },
    {
      id: 'linkedin',
      icon: <LinkedInIcon />,
      url: personalInfo.linkedin,
      color: 'bg-blue-700 hover:bg-blue-800 text-white',
    },
  ];

  return (
    <div className="flex flex-wrap gap-4 justify-center md:justify-start mb-6">
      {links.map((link) => (
        <Link
          key={link.id}
          href={link.url}
          target="_blank"
          className={`flex items-center gap-2 px-4 py-2 rounded-full transition-colors ${link.color}`}
        >
          <div className="h-5 w-5">
            {link.icon}
          </div>
          <span>{t(link.id)}</span>
        </Link>
      ))}
    </div>
  );
}
