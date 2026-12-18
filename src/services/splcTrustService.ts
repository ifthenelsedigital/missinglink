// src/services/splcTrustService.ts
import {
  collection,
  doc,
  getDocs,
  query,
  serverTimestamp,
  setDoc,
  where,
} from 'firebase/firestore';
import { firebaseDb } from '../config/firebase';
import { SupplyChainNode } from '../data/indianStocks';
import { canonicalizeIndianTicker } from './stockDirectoryService';

export const EDGE_FLAG_REASONS = [
  'Wrong company or subsidiary',
  'Not an actual supplier/customer',
  'Outdated relationship',
  'Wrong role (Supplier/Customer/Peer)',
] as const;

export type EdgeFlagReason = (typeof EDGE_FLAG_REASONS)[number];

export interface EdgeFlagSummary {
  count: number;
  latestReason: string;
  flaggedByUser?: boolean;
}

const localFlagsByFocal = new Map<string, Record<string, EdgeFlagSummary>>();

function mergeFlagMaps(
  remote: Record<string, EdgeFlagSummary>,
  local?: Record<string, EdgeFlagSummary>,
): Record<string, EdgeFlagSummary> {
  if (!local) return remote;
  const merged: Record<string, EdgeFlagSummary> = { ...remote };
  for (const [nodeTk, localInfo] of Object.entries(local)) {
    const existing = merged[nodeTk];
    if (!existing) {
      merged[nodeTk] = { ...localInfo };
    } else {
      merged[nodeTk] = {
        count: Math.max(existing.count, localInfo.count),
        latestReason: localInfo.latestReason || existing.latestReason,
        flaggedByUser: Boolean(existing.flaggedByUser || localInfo.flaggedByUser),
      };
    }
  }
  return merged;
}

export async function flagSupplyChainEdge(params: {
  focalTicker: string;
  nodeTicker: string;
  role: SupplyChainNode['role'];
  reason: string;
  userId?: string;
}): Promise<{ ok: boolean; error?: string }> {
  const focalTicker = canonicalizeIndianTicker(params.focalTicker);
  const nodeTicker = canonicalizeIndianTicker(params.nodeTicker);
  const reason = params.reason.trim().slice(0, 120);
  const reportedBy = (params.userId?.trim() || 'guest').slice(0, 80);

  if (!focalTicker || !nodeTicker || !reason) {
    return { ok: false, error: 'Invalid flag parameters.' };
  }

  const prevForFocal = localFlagsByFocal.get(focalTicker) ?? {};
  const prevNode = prevForFocal[nodeTicker];
  localFlagsByFocal.set(focalTicker, {
    ...prevForFocal,
    [nodeTicker]: {
      count: (prevNode?.count ?? 0) + 1,
      latestReason: reason,
      flaggedByUser: true,
    },
  });

  if (!firebaseDb) {
    return { ok: true };
  }

  try {
    const flagId = `${focalTicker}_${nodeTicker}_${reportedBy.replace(/[^A-Za-z0-9_-]/g, '')}_${Date.now()}`;
    await setDoc(doc(firebaseDb, 'splcFlags', flagId), {
      focalTicker,
      nodeTicker,
      role: params.role,
      reason,
      reportedBy,
      createdAt: serverTimestamp(),
    });
    return { ok: true };
  } catch (err) {
    return {
      ok: true,
      error:
        err instanceof Error
          ? err.message
          : 'Saved locally; could not sync flag to Firestore.',
    };
  }
}

export async function fetchEdgeFlagsForStock(
  focalTicker: string,
): Promise<Record<string, EdgeFlagSummary>> {
  const cleanFocal = canonicalizeIndianTicker(focalTicker);
  const local = localFlagsByFocal.get(cleanFocal);
  if (!cleanFocal || !firebaseDb) {
    return local ? { ...local } : {};
  }

  try {
    const q = query(
      collection(firebaseDb, 'splcFlags'),
      where('focalTicker', '==', cleanFocal),
    );
    const snap = await getDocs(q);
    const remote: Record<string, EdgeFlagSummary> = {};

    snap.forEach((docSnap) => {
      const d = docSnap.data() as {
        nodeTicker?: unknown;
        reason?: unknown;
      };
      const nodeTicker =
        typeof d.nodeTicker === 'string'
          ? canonicalizeIndianTicker(d.nodeTicker)
          : '';
      if (!nodeTicker) return;
      const reason =
        typeof d.reason === 'string' && d.reason.trim()
          ? d.reason.trim()
          : 'Flagged by community';
      const existing = remote[nodeTicker];
      remote[nodeTicker] = {
        count: (existing?.count ?? 0) + 1,
        latestReason: reason,
        flaggedByUser: existing?.flaggedByUser,
      };
    });

    return mergeFlagMaps(remote, local);
  } catch {
    return local ? { ...local } : {};
  }
}
