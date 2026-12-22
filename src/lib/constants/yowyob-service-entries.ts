/**
 * Entrées détaillées des services Yowyob.
 * Chaque "entry" représente une fonctionnalité ou un sous-service précis,
 * avec une description, un emoji, une famille et un lien direct.
 * Ces entrées sont affichées comme des résultats de recherche cliquables.
 */

export interface YowyobServiceEntry {
  id: string;
  /** Nom affiché dans la carte résultat */
  name: string;
  /** Description courte (1-2 phrases) centrée sur l'usage concret */
  description: string;
  /** Famille du service (pour le badge de section) */
  family: string;
  familyEmoji: string;
  emoji: string;
  /** URL de destination au clic */
  href: string;
  /** Mots-clés d'intention qui déclenchent cet entry */
  intentKeywords: RegExp[];
}

export const YOWYOB_SERVICE_ENTRIES: YowyobServiceEntry[] = [

  // ── TRANSPORT & FLOTTE ──────────────────────────────────────────────────
  {
    id: 'fleetman-taxi',
    name: 'Taxi & VTC',
    description: 'Réservez un taxi ou un VTC via FleetMan. Suivi en temps réel du chauffeur, tarif fixé à l\'avance, paiement Mobile Money.',
    family: 'FleetMan',
    familyEmoji: '🚗',
    emoji: '🚕',
    href: 'https://fleetman.yowyob.com',
    intentKeywords: [
      /\b(taxi|vtc|chauffeur|v[eé]hicule\s+de\s+transport|moto\s+taxi|taxi.moto)\b/i,
      /\b(je\s+veux?\s+un\s+taxi|commander\s+un\s+taxi|r[eé]server\s+un\s+taxi)\b/i,
      /\b(d[eé]placer|me\s+d[eé]placer|aller\s+[àa]|transport\s+en\s+commun)\b/i,
    ],
  },
  {
    id: 'fleetman-bus',
    name: 'Bus & Transport en commun',
    description: 'Gérez et consultez les lignes de bus interurbains avec FleetMan. Horaires, trajets Douala ↔ Yaoundé et autres villes.',
    family: 'FleetMan',
    familyEmoji: '🚗',
    emoji: '🚌',
    href: 'https://fleetman.yowyob.com',
    intentKeywords: [
      /\b(bus|autocar|car\s+interurbain|car\s+rapide|voyage\s+en\s+bus|trajet\s+douala|trajet\s+yaound[eé])\b/i,
      /\b(d[eé]placer|voyager|aller\s+[àa]|transport|trip)\b/i,
    ],
  },
  {
    id: 'fleetman-camion',
    name: 'Camions & Fret',
    description: 'Louez ou gérez des camions pour le transport de marchandises avec FleetMan. Suivi GPS, optimisation de tournées.',
    family: 'FleetMan',
    familyEmoji: '🚗',
    emoji: '🚛',
    href: 'https://fleetman.yowyob.com',
    intentKeywords: [
      /\b(camion|fret|marchandise|cargaison|logistique|transport\s+de|livraison\s+grande)\b/i,
      /\b(d[eé]m[eé]nagement|d[eé]m[eé]nager|d[eé]placer\s+des\s+meubles)\b/i,
    ],
  },
  {
    id: 'fleetman-livraison',
    name: 'Livraison & Coursiers',
    description: 'Envoyez un colis en ville ou entre villes. FleetMan connecte vos coursiers et optimise les tournées de livraison.',
    family: 'FleetMan',
    familyEmoji: '🚗',
    emoji: '📦',
    href: 'https://fleetman.yowyob.com',
    intentKeywords: [
      /\b(livraison|livrer|colis|coursier|envoyer\s+un\s+colis|expedier)\b/i,
      /\b(tiibntick.point|point\s+relais|ramassage)\b/i,
    ],
  },
  {
    id: 'geofence-suivi',
    name: 'Suivi GPS & Géofencing',
    description: 'Délimitez des zones géographiques et recevez des alertes dès qu\'un véhicule ou une personne entre ou sort d\'une zone.',
    family: 'Geofence',
    familyEmoji: '📍',
    emoji: '🗺️',
    href: 'https://geofence.yowyob.com',
    intentKeywords: [
      /\b(g[eé]ofence|g[eé]ofencing|zone\s+g[eé]ographique|suivi\s+gps|localisation|tracer|p[eé]rim[eè]tre)\b/i,
      /\b(suivre\s+un\s+v[eé]hicule|position\s+en\s+temps\s+r[eé]el|alerte\s+zone)\b/i,
    ],
  },

  // ── RÉSERVATION & MARKETPLACE ───────────────────────────────────────────
  {
    id: 'tiibntick-hotel',
    name: 'Hôtels & Hébergements',
    description: 'Réservez un hôtel, une chambre ou un logement au Cameroun via TiiBnTick. Disponibilités en temps réel, paiement sécurisé.',
    family: 'TiiBnTick',
    familyEmoji: '🎫',
    emoji: '🏨',
    href: 'https://tiibntick.yowyob.com',
    intentKeywords: [
      /\b(h[oô]tel|h[eé]bergement|chambre|dormir|nuit[eé]e|logement|auberge|s[eé]jour)\b/i,
      /\b(r[eé]server\s+un\s+h[oô]tel|trouver\s+un\s+h[oô]tel|o[uù]\s+dormir)\b/i,
    ],
  },
  {
    id: 'tiibntick-restaurant',
    name: 'Restaurants & Restauration',
    description: 'Trouvez et réservez une table dans les meilleurs restaurants du Cameroun sur TiiBnTick Market.',
    family: 'TiiBnTick',
    familyEmoji: '🎫',
    emoji: '🍽️',
    href: 'https://tiibntick-market.yowyob.com',
    intentKeywords: [
      /\b(restaurant|manger|repas|d[eé]jeuner|d[iî]ner|nourriture|cuisine|table|bo[uû]i)\b/i,
      /\b(je\s+veux\s+manger|o[uù]\s+manger|trouver\s+un\s+restaurant)\b/i,
    ],
  },
  {
    id: 'tiibntick-event',
    name: 'Événements & Billets',
    description: 'Achetez vos billets pour concerts, matchs, festivals et spectacles via TiiBnTick Market.',
    family: 'TiiBnTick',
    familyEmoji: '🎫',
    emoji: '🎟️',
    href: 'https://tiibntick-market.yowyob.com',
    intentKeywords: [
      /\b(billet|ticket|concert|match|festival|[eé]v[eé]nement|spectacle|show|conf[eé]rence)\b/i,
      /\b(r[eé]server\s+une?\s+place|acheter\s+un\s+billet)\b/i,
    ],
  },
  {
    id: 'tiibntick-go',
    name: 'Freelances & Prestataires',
    description: 'Trouvez un plombier, électricien, menuisier ou tout prestataire de service à domicile via TiiBnTick Go.',
    family: 'TiiBnTick',
    familyEmoji: '🎫',
    emoji: '🔧',
    href: 'https://tiibntick-go.yowyob.com',
    intentKeywords: [
      /\b(plombier|[eé]lectricien|menuisier|peintre|ma[çc]on|technicien|r[eé]parer|prestataire|freelance|artisan)\b/i,
      /\b(service\s+[àa]\s+domicile|intervenant|mission|travaux)\b/i,
    ],
  },
  {
    id: 'tiibntick-point',
    name: 'Points Relais & Collecte',
    description: 'Déposez ou retirez vos colis dans les points relais TiiBnTick Point partout au Cameroun.',
    family: 'TiiBnTick',
    familyEmoji: '🎫',
    emoji: '📦',
    href: 'https://tiibntick-point.yowyob.com',
    intentKeywords: [
      /\b(point\s+relais|retrait\s+colis|d[eé]p[oô]t\s+colis|collecte|ramassage)\b/i,
    ],
  },

  // ── FINANCES ────────────────────────────────────────────────────────────
  {
    id: 'banking',
    name: 'Banque & Épargne',
    description: 'Gérez votre trésorerie, ouvrez un compte épargne ou demandez un crédit via Yowyob Banking.',
    family: 'Core ERP',
    familyEmoji: '⚙️',
    emoji: '🏦',
    href: 'https://banking.yowyob.com',
    intentKeywords: [
      /\b(banque|[eé]pargne|cr[eé]dit|pr[eê]t|tr[eé]sorerie|compte\s+bancaire|virement|finance)\b/i,
      /\b(retirer\s+de\s+l.argent|avoir\s+un\s+cr[eé]dit|financer)\b/i,
    ],
  },
  {
    id: 'payment',
    name: 'Paiement Mobile Money',
    description: 'Acceptez les paiements MTN Mobile Money, Orange Money et Wave dans votre commerce via Yowyob Payment.',
    family: 'Core ERP',
    familyEmoji: '⚙️',
    emoji: '💳',
    href: 'https://payment-dev.yowyob.com',
    intentKeywords: [
      /\b(paiement|payer|mobile\s+money|mtn|orange\s+money|wave|virement|transaction)\b/i,
      /\b(encaisser|terminal\s+de\s+paiement|pos)\b/i,
    ],
  },
  {
    id: 'accounting',
    name: 'Comptabilité & Bilan',
    description: 'Gérez votre comptabilité, déclarez la TVA et produisez vos bilans avec Yowyob Accounting.',
    family: 'Core ERP',
    familyEmoji: '⚙️',
    emoji: '📊',
    href: 'https://accounting.yowyob.com',
    intentKeywords: [
      /\b(comptabilit[eé]|bilan|tva|d[eé]claration\s+fiscale|audit|fiscal|taxe|liasse)\b/i,
      /\b(faire\s+ma\s+compta|g[eé]rer\s+mes\s+comptes)\b/i,
    ],
  },
  {
    id: 'cashier',
    name: 'Caisse & Point de Vente',
    description: 'Gérez vos ventes en magasin, émettez des reçus et suivez votre stock avec Yowyob Cashier (POS).',
    family: 'Core ERP',
    familyEmoji: '⚙️',
    emoji: '🏪',
    href: 'https://cashier.yowyob.com',
    intentKeywords: [
      /\b(caisse|point\s+de\s+vente|pos|encaissement|vente\s+en\s+magasin|ticket\s+de\s+caisse|re[çc]u)\b/i,
    ],
  },

  // ── RH ──────────────────────────────────────────────────────────────────
  {
    id: 'hrm',
    name: 'Ressources Humaines',
    description: 'Gérez la paie, les congés, les contrats et le recrutement de vos employés avec Yowyob HRM.',
    family: 'Core ERP',
    familyEmoji: '⚙️',
    emoji: '👥',
    href: 'https://hrm.yowyob.com',
    intentKeywords: [
      /\b(rh|ressources?\s+humaines?|salaire|paie|employ[eé]|contrat|recrutement|cong[eé]|personnel|staff)\b/i,
      /\b(g[eé]rer\s+mes\s+employ[eé]s|payer\s+les\s+salaires|fiche\s+de\s+paie)\b/i,
    ],
  },
];

/**
 * Retourne les entrées Yowyob pertinentes pour une requête donnée.
 * Déduplique par famille pour éviter trop d'entrées similaires.
 */
export function matchYowyobEntries(query: string, maxPerFamily = 2, maxTotal = 6): YowyobServiceEntry[] {
  const q = query.trim();
  if (!q) return [];

  const familyCount: Record<string, number> = {};
  const matched: YowyobServiceEntry[] = [];

  for (const entry of YOWYOB_SERVICE_ENTRIES) {
    if (matched.length >= maxTotal) break;
    const hits = entry.intentKeywords.filter(rx => rx.test(q));
    if (hits.length === 0) continue;

    const count = familyCount[entry.family] ?? 0;
    if (count >= maxPerFamily) continue;

    familyCount[entry.family] = count + 1;
    matched.push(entry);
  }

  return matched;
}
