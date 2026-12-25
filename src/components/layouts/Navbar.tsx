'use client';

import { useEffect, useId, useRef, useState, type RefObject } from 'react';
import { useTranslations } from 'next-intl';
import ContactModal from '@/components/modals/ContactModal';
import LanguageSwitcher from '@/components/ui/LanguageSwitcher';
import ThemeToggle from '@/components/ui/ThemeToggle';
import { MenuIcon } from '@/components/icons/navigation';
import { Link } from '@/i18n/navigation';

// The section anchors; their label is the message "nav.<id>"
const navItems = ['technologies', 'experience', 'projects', 'training', 'about'] as const;

interface NavbarProps {
  // For the contact window. A prop: a client component cannot read the content
  contactEmail: string;
}

export default function Navbar({ contactEmail }: NavbarProps) {
  const t = useTranslations('nav');
  const [isScrolled, setIsScrolled] = useState(false);
  const [isContactModalOpen, setIsContactModalOpen] = useState(false);
  const contactRef = useRef<HTMLButtonElement>(null);
  const menuRef = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    const handleScroll = () => {
      if (window.scrollY > 10) {
        setIsScrolled(true);
      } else {
        setIsScrolled(false);
      }
    };

    window.addEventListener('scroll', handleScroll);
    return () => {
      window.removeEventListener('scroll', handleScroll);
    };
  }, []);

  return (
    <nav
      className={`fixed top-0 left-0 right-0 z-50 bg-background transition-shadow duration-300 ${
        isScrolled ? 'shadow-sm dark:shadow-none dark:border-b dark:border-border' : ''
      }`}
    >
      <div className="max-w-7xl mx-auto px-4 max-[359px]:px-3 sm:px-6 lg:px-8">
        <div className="flex items-center justify-between h-16">
          <div className="flex-shrink-0 font-bold text-xl">
            {/* The site switcher shared by every moilolon.com site; the link shows if its script does not load */}
            <moilolon-nav current="portfolio">
              <Link href="/">Portfolio</Link>
            </moilolon-nav>
          </div>
          <div className="hidden lg:block">
            <div className="ml-10 flex items-center space-x-4">
              {navItems.map((item) => (
                <a
                  key={item}
                  href={`#${item}`}
                  className="px-3 py-2 rounded-md text-sm font-medium hover:bg-foreground/10 transition-colors"
                >
                  {t(item)}
                </a>
              ))}
              <button
                ref={contactRef}
                onClick={() => setIsContactModalOpen(true)}
                className="px-3 py-2 rounded-md text-sm font-medium hover:bg-foreground/10 transition-colors disabled:cursor-not-allowed cursor-pointer"
              >
                {t('contact')}
              </button>
              <LanguageSwitcher />
              <ThemeToggle />
              {/* The account, filled by nav.js: the right end of the bar */}
              <moilolon-account />
            </div>
          </div>
          <div className="lg:hidden flex items-center gap-1 max-[359px]:gap-0">
            <LanguageSwitcher />
            <ThemeToggle />
            <moilolon-account />
            <MobileMenu toggleRef={menuRef} onContact={() => setIsContactModalOpen(true)} />
          </div>
        </div>
      </div>

      <ContactModal
        isOpen={isContactModalOpen}
        onClose={() => setIsContactModalOpen(false)}
        openers={[contactRef, menuRef]}
        contactEmail={contactEmail}
      />
    </nav>
  );
}

interface MobileMenuProps {
  // Its button, which stays when the menu closes
  toggleRef: RefObject<HTMLButtonElement | null>;
  // Opens the contact window, which belongs to the bar
  onContact: () => void;
}

function MobileMenu({ toggleRef, onContact }: MobileMenuProps) {
  const t = useTranslations('nav');
  const [isOpen, setIsOpen] = useState(false);
  const menuId = useId();

  // Escape closes the menu and gives the focus back to its button
  useEffect(() => {
    if (!isOpen) {
      return;
    }
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        setIsOpen(false);
        toggleRef.current?.focus();
      }
    };

    document.addEventListener('keydown', handleKeyDown);
    return () => {
      document.removeEventListener('keydown', handleKeyDown);
    };
  }, [isOpen, toggleRef]);

  return (
    <div>
      <button
        ref={toggleRef}
        onClick={() => setIsOpen(!isOpen)}
        className="inline-flex items-center justify-center p-2 rounded-md hover:bg-foreground/10 focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-foreground"
        aria-expanded={isOpen}
        aria-controls={isOpen ? menuId : undefined}
      >
        {/* The same name open or closed: which of the two it is, aria-expanded says */}
        <span className="sr-only">{t('menu')}</span>
        <MenuIcon isOpen={isOpen} />
      </button>

      {isOpen && (
        <div id={menuId} className="absolute top-16 left-0 right-0 bg-background shadow-lg p-4 dark:border-b dark:border-border">
          <div className="px-2 pt-2 pb-3 space-y-1 sm:px-3">
            {navItems.map((item) => (
              <a
                key={item}
                href={`#${item}`}
                className="block px-3 py-2 rounded-md text-base font-medium hover:bg-foreground/10"
                onClick={() => setIsOpen(false)}
              >
                {t(item)}
              </a>
            ))}
            <button
              onClick={() => {
                setIsOpen(false);
                onContact();
              }}
              className="block w-full text-left px-3 py-2 rounded-md text-base font-medium hover:bg-foreground/10"
            >
              {t('contact')}
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
