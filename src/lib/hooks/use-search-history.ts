'use client';

import { useCallback } from 'react';
import { useSession } from 'next-auth/react';
import { useStore } from '@/store';

const EMPTY: string[] = [];

/**
 * Historique de recherche de la personne connectée, gardé dans ce navigateur et séparé par compte.
 * Rien n'est enregistré pour un visiteur, qui ne pourrait ni le voir ni l'effacer.
 */
export function useSearchHistory() {
  const { data: session, status } = useSession();
  const userId = session?.user?.id;
  const history = useStore((state) => (userId && state.userHistory[userId]) || EMPTY);
  const addToHistory = useStore((state) => state.addToHistory);
  const removeFromHistory = useStore((state) => state.removeFromHistory);
  const clearHistory = useStore((state) => state.clearHistory);

  return {
    status,
    history,
    add: useCallback((query: string) => { if (userId) addToHistory(query, userId); }, [userId, addToHistory]),
    remove: useCallback((query: string) => { if (userId) removeFromHistory(query, userId); }, [userId, removeFromHistory]),
    clear: useCallback(() => { if (userId) clearHistory(userId); }, [userId, clearHistory]),
  };
}
