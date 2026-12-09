import { z } from 'zod';
import { create } from 'zustand';
import { createJSONStorage, persist } from 'zustand/middleware';
import type { LegalTabId } from '@/data/legal';
import { createValidatedStorage } from '@/lib/storage';
import { PREORDER_STORAGE_KEY, usePreorderStore } from './preorder.store';
import { RESERVATION_STORAGE_KEY, useReservationStore } from './reservation.store';

export const CONSENT_STORAGE_KEY = 'pastalicious.consent.v1';

const consentPersistedSchema = z.object({
  status: z.enum(['unset', 'essential', 'all']),
  functionalDrafts: z.boolean(),
  updatedAt: z.string().nullable(),
});

export type ConsentStatus = z.infer<typeof consentPersistedSchema>['status'];

export interface ConsentState {
  status: ConsentStatus;
  functionalDrafts: boolean;
  updatedAt: string | null;
  activeLegalTab: LegalTabId | null;
  lastDeletedAt: string | null;
  openLegalTab: (tab: LegalTabId) => void;
  closeLegalDialog: () => void;
  acceptAll: () => void;
  rejectNonEssential: () => void;
  setFunctionalDrafts: (enabled: boolean) => void;
  deleteAllUserData: () => void;
}

function purgeOptionalDraftStorage(): void {
  usePreorderStore.getState().clear();
  useReservationStore.getState().resetDraft();
  try {
    window.localStorage.removeItem(PREORDER_STORAGE_KEY);
    window.localStorage.removeItem(RESERVATION_STORAGE_KEY);
  } catch {
    // Ignore private-browsing storage restrictions
  }
}

export function isFunctionalDraftsAllowed(): boolean {
  try {
    const raw = window.localStorage.getItem(CONSENT_STORAGE_KEY);
    if (!raw) return true;
    const parsed = JSON.parse(raw) as { state?: { status?: string; functionalDrafts?: boolean } };
    if (parsed?.state?.status === 'essential' || parsed?.state?.functionalDrafts === false) {
      return false;
    }
  } catch {
    return true;
  }
  return true;
}

export const useConsentStore = create<ConsentState>()(
  persist(
    (set) => ({
      status: 'unset',
      functionalDrafts: true,
      updatedAt: null,
      activeLegalTab: null,
      lastDeletedAt: null,
      openLegalTab: (tab) => set({ activeLegalTab: tab }),
      closeLegalDialog: () => set({ activeLegalTab: null }),
      acceptAll: () =>
        set({
          status: 'all',
          functionalDrafts: true,
          updatedAt: new Date().toISOString(),
          lastDeletedAt: null,
        }),
      rejectNonEssential: () => {
        purgeOptionalDraftStorage();
        set({
          status: 'essential',
          functionalDrafts: false,
          updatedAt: new Date().toISOString(),
          lastDeletedAt: null,
        });
      },
      setFunctionalDrafts: (enabled) => {
        if (!enabled) purgeOptionalDraftStorage();
        set({
          status: enabled ? 'all' : 'essential',
          functionalDrafts: enabled,
          updatedAt: new Date().toISOString(),
        });
      },
      deleteAllUserData: () => {
        purgeOptionalDraftStorage();
        set({
          status: 'unset',
          functionalDrafts: false,
          updatedAt: null,
          lastDeletedAt: new Date().toISOString(),
        });
        try {
          window.localStorage.removeItem(PREORDER_STORAGE_KEY);
          window.localStorage.removeItem(RESERVATION_STORAGE_KEY);
          window.localStorage.removeItem(CONSENT_STORAGE_KEY);
        } catch {
          // Ignore storage restrictions
        }
      },
    }),
    {
      name: CONSENT_STORAGE_KEY,
      version: 1,
      storage: createJSONStorage(() => createValidatedStorage(consentPersistedSchema)),
      partialize: (state) => ({
        status: state.status,
        functionalDrafts: state.functionalDrafts,
        updatedAt: state.updatedAt,
      }),
    },
  ),
);
