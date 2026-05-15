import Link from 'next/link';

const footerLinks = [
  {
    title: 'À propos',
    links: [
      { href: '/about', label: 'Qui sommes-nous' },
      { href: '/press', label: 'Presse' },
      { href: '/blog', label: 'Blog' },
    ],
  },
  {
    title: 'Support',
    links: [
      { href: '/help', label: 'Centre d\'aide' },
      { href: '/contact', label: 'Nous contacter' },
      { href: '/safety', label: 'Sécurité' },
    ],
  },
  {
    title: 'Hébergement',
    links: [
      { href: '/host', label: 'Devenir hôte' },
      { href: '/host/guide', label: 'Guide pour hôtes' },
      { href: '/host/insurance', label: 'Assurance' },
    ],
  },
  {
    title: 'Légal',
    links: [
      { href: '/terms', label: 'Conditions d\'utilisation' },
      { href: '/privacy', label: 'Confidentialité' },
      { href: '/cookies', label: 'Cookies' },
    ],
  },
];

export function Footer() {
  return (
    <footer className="bg-surface-900 text-surface-300 mt-auto">
      <div className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8">
        <div className="grid grid-cols-2 md:grid-cols-4 gap-8">
          {footerLinks.map((group) => (
            <div key={group.title}>
              <h3 className="font-semibold text-white text-sm mb-4">{group.title}</h3>
              <ul className="space-y-3">
                {group.links.map((link) => (
                  <li key={link.href}>
                    <Link
                      href={link.href}
                      className="text-sm text-surface-400 hover:text-white transition-colors"
                    >
                      {link.label}
                    </Link>
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </div>

        <div className="mt-12 pt-8 border-t border-surface-700 flex flex-col sm:flex-row items-center justify-between gap-4">
          <Link href="/" className="flex items-center gap-2">
            <div className="h-7 w-7 rounded-lg bg-brand-500 flex items-center justify-center">
              <span className="text-white font-display font-bold text-xs">R</span>
            </div>
            <span className="font-display font-semibold text-lg text-white">Réservation</span>
          </Link>
          <p className="text-sm text-surface-500">
            &copy; {new Date().getFullYear()} Réservation. Tous droits réservés.
          </p>
        </div>
      </div>
    </footer>
  );
}
