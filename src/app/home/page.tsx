import { permanentRedirect } from 'next/navigation';

/** Ancien accueil des personnes connectées : il n'y a plus qu'un accueil, le même pour tout le monde. */
export default function HomePage() {
  permanentRedirect('/');
}
