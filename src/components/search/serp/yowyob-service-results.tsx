'use client';

import { YowyobServiceEntry } from '@/lib/constants/yowyob-service-entries';

interface YowyobServiceResultCardProps {
  entry: YowyobServiceEntry;
}

/**
 * Carte résultat pour un sous-service Yowyob.
 * Cliquable → redirige vers le site du service en nouvel onglet.
 */
export function YowyobServiceResultCard({ entry }: YowyobServiceResultCardProps) {
  return (
    <a
      href={entry.href}
      target="_blank"
      rel="noopener noreferrer"
      className="
        group flex items-start gap-4 p-4
        rounded-2xl border border-blue-100 dark:border-blue-900/40
        bg-gradient-to-br from-white to-blue-50/40
        dark:from-gray-900 dark:to-blue-950/20
        shadow-sm hover:shadow-md
        hover:border-blue-300 dark:hover:border-blue-700
        transition-all duration-200 cursor-pointer
        no-underline
      "
    >
      {/* Icône service */}
      <div className="
        flex-shrink-0 w-12 h-12
        rounded-xl bg-blue-600 dark:bg-blue-700
        flex items-center justify-center
        text-2xl shadow-sm
        group-hover:scale-110 transition-transform duration-200
      ">
        {entry.emoji}
      </div>

      {/* Contenu */}
      <div className="flex-1 min-w-0">
        {/* Badge famille */}
        <span className="inline-flex items-center gap-1 text-[10px] font-bold uppercase tracking-widest text-blue-500 dark:text-blue-400 mb-1">
          {entry.familyEmoji} {entry.family}
        </span>

        {/* Nom du service */}
        <h3 className="text-sm font-bold text-gray-900 dark:text-white leading-tight group-hover:text-blue-600 dark:group-hover:text-blue-400 transition-colors">
          {entry.name}
        </h3>

        {/* Description */}
        <p className="mt-1 text-xs text-gray-500 dark:text-gray-400 leading-relaxed line-clamp-2">
          {entry.description}
        </p>

        {/* Lien */}
        <div className="mt-2 flex items-center gap-1 text-[11px] font-semibold text-blue-600 dark:text-blue-400">
          <span>Accéder au service</span>
          <svg className="w-3 h-3 group-hover:translate-x-0.5 transition-transform" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M10 6H6a2 2 0 00-2 2v10a2 2 0 002 2h10a2 2 0 002-2v-4M14 4h6m0 0v6m0-6L10 14" />
          </svg>
        </div>
      </div>
    </a>
  );
}

interface YowyobServiceResultsSectionProps {
  entries: YowyobServiceEntry[];
}

/**
 * Section complète injectée dans les résultats de recherche.
 * Affiche les sous-services Yowyob correspondant à la requête.
 */
export function YowyobServiceResultsSection({ entries }: YowyobServiceResultsSectionProps) {
  if (entries.length === 0) return null;

  return (
    <div className="mb-6">
      {/* En-tête de section */}
      <div className="flex items-center gap-2 mb-3">
        <span className="inline-flex items-center gap-1.5 text-[11px] font-bold text-blue-600 dark:text-blue-400 uppercase tracking-widest">
          <svg className="w-3.5 h-3.5" viewBox="0 0 24 24" fill="currentColor">
            <path d="M12 2C6.48 2 2 6.48 2 12s4.48 10 10 10 10-4.48 10-10S17.52 2 12 2zm-1 14H9V8h2v8zm4 0h-2V8h2v8z"/>
          </svg>
          Services Yowyob
        </span>
        <div className="flex-1 h-px bg-blue-100 dark:bg-blue-900/40" />
        <span className="text-[10px] text-blue-400 dark:text-blue-500 font-medium">
          {entries.length} service{entries.length > 1 ? 's' : ''} disponible{entries.length > 1 ? 's' : ''}
        </span>
      </div>

      {/* Grille de cartes */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
        {entries.map(entry => (
          <YowyobServiceResultCard key={entry.id} entry={entry} />
        ))}
      </div>
    </div>
  );
}
