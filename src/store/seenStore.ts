import { create } from 'zustand';
import { createJSONStorage, persist } from 'zustand/middleware';

export type SeenBucket = 'admin-requests' | 'shareholder-requests';

interface SeenState {
  seen: Record<SeenBucket, string[]>;
  markSeen: (bucket: SeenBucket, ids: readonly string[]) => void;
  reset: () => void;
}

const EMPTY_SEEN: Record<SeenBucket, string[]> = {
  'admin-requests': [],
  'shareholder-requests': [],
};

/**
 * يتتبّع العناصر المقروءة لشارات القوائم (الطلبات للأدمن، طلباتي للمساهم)
 * حتى لا يظهر رقم الشارة إلا عند وجود عناصر غير مقروءة، ويختفي تمامًا عند قراءتها.
 */
export const useSeenStore = create<SeenState>()(
  persist(
    (set) => ({
      seen: EMPTY_SEEN,
      markSeen: (bucket, ids) =>
        set((state) => {
          if (ids.length === 0) return state;
          const prev = state.seen[bucket];
          const existing = new Set(prev);
          let changed = false;
          const next = [...prev];
          for (const id of ids) {
            if (!existing.has(id)) {
              existing.add(id);
              next.push(id);
              changed = true;
            }
          }
          if (!changed) return state;
          return { seen: { ...state.seen, [bucket]: next } };
        }),
      reset: () => set({ seen: EMPTY_SEEN }),
    }),
    {
      name: 'reemlink-seen-badges',
      storage: createJSONStorage(() => sessionStorage),
    },
  ),
);
