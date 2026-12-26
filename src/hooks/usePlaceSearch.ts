import { useEffect, useState } from 'react';
import { api, type PlaceResult } from '../services/api';

const MIN_LENGTH = 3;

type Answer = { q: string; results: PlaceResult[]; failed: boolean };

/** Address search as the customer types, with a short pause so every keystroke is not a request. */
export function usePlaceSearch(query: string) {
  const q = query.trim();
  const active = q.length >= MIN_LENGTH;
  const [answer, setAnswer] = useState<Answer | null>(null);

  useEffect(() => {
    if (!active) return;
    let cancelled = false;
    const timer = setTimeout(async () => {
      let next: Answer;
      try {
        next = { q, results: await api.geo.search(q), failed: false };
      } catch {
        next = { q, results: [], failed: true };
      }
      if (!cancelled) setAnswer(next);
    }, 350);
    return () => {
      cancelled = true;
      clearTimeout(timer);
    };
  }, [q, active]);

  // Only an answer to what is typed right now counts
  const current = active && answer?.q === q ? answer : null;
  return {
    results: current?.results ?? [],
    searching: active && !current,
    failed: !!current?.failed,
    active,
  };
}
