import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  limit,
  orderBy,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
  where,
  writeBatch,
  type Timestamp,
} from 'firebase/firestore';
import { db, handleFirestoreError, isFirebaseConfigured, OperationType } from '../firebase';

export const DOUBT_SUBJECTS = [
  'Maths',
  'Reasoning',
  'GK / GS',
  'English',
  'Bengali',
  'Science',
  'Computer',
  'Current Affairs',
  'Other',
] as const;

export type DoubtSubject = (typeof DOUBT_SUBJECTS)[number];

export const DOUBT_LANGUAGES = ['English', 'Bengali', 'Hindi'] as const;
export type DoubtLanguage = (typeof DOUBT_LANGUAGES)[number];

export type DoubtStatus = 'open' | 'solved';
export type DoubtAuthorRole = 'student' | 'admin';

export const DOUBT_LIMITS = {
  TITLE_MIN: 5,
  TITLE_MAX: 180,
  BODY_MIN: 8,
  BODY_MAX: 2000,
  EXAM_TAG_MAX: 60,
  IMAGE_URL_MAX: 1024,
  REPLY_MIN: 2,
  REPLY_MAX: 1500,
  AUTHOR_NAME_MIN: 2,
  AUTHOR_NAME_MAX: 80,
  FEED_PAGE_SIZE: 40,
  REPLIES_PAGE_SIZE: 60,
} as const;

export interface DoubtItem {
  id: string;
  authorUid: string;
  authorName: string;
  authorRole: DoubtAuthorRole;
  subject: DoubtSubject;
  examTag: string;
  language: DoubtLanguage;
  title: string;
  body: string;
  imageUrl: string;
  status: DoubtStatus;
  acceptedReplyId: string;
  lastReplyId: string;
  pinned: boolean;
  published: boolean;
  replyCount: number;
  upvoteCount: number;
  createdAtMs: number;
  updatedAtMs: number;
}

export interface DoubtReplyItem {
  id: string;
  doubtId: string;
  authorUid: string;
  authorName: string;
  authorRole: DoubtAuthorRole;
  body: string;
  imageUrl: string;
  isAccepted: boolean;
  createdAtMs: number;
  updatedAtMs: number;
}

export interface CreateDoubtInput {
  authorUid: string;
  authorName: string;
  authorRole: DoubtAuthorRole;
  subject: DoubtSubject;
  examTag: string;
  language: DoubtLanguage;
  title: string;
  body: string;
  imageUrl: string;
}

export interface CreateReplyInput {
  doubtId: string;
  currentReplyCount: number;
  authorUid: string;
  authorName: string;
  authorRole: DoubtAuthorRole;
  body: string;
  imageUrl: string;
}

function toMillis(val: unknown): number {
  if (!val) return Date.now();
  if (typeof val === 'number') return val;
  if (typeof (val as Timestamp).toMillis === 'function') {
    return (val as Timestamp).toMillis();
  }
  return Date.now();
}

export function sanitizeHttpUrl(raw: string): string {
  const trimmed = raw.trim();
  if (!trimmed) return '';
  if (trimmed.length > DOUBT_LIMITS.IMAGE_URL_MAX) return '';
  try {
    const parsed = new URL(trimmed);
    if (parsed.protocol === 'https:' || parsed.protocol === 'http:') {
      return parsed.toString();
    }
    return '';
  } catch {
    return '';
  }
}

export function normalizeAuthorName(name: string): string {
  const cleaned = name.trim().replace(/\s+/g, ' ');
  if (cleaned.length < DOUBT_LIMITS.AUTHOR_NAME_MIN) return 'Student';
  return cleaned.slice(0, DOUBT_LIMITS.AUTHOR_NAME_MAX);
}

export function makeSafeDocId(prefix: string): string {
  const rand =
    typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function'
      ? crypto.randomUUID().replace(/-/g, '').slice(0, 12)
      : Math.random().toString(36).slice(2, 14);
  return `${prefix}_${Date.now()}_${rand}`.replace(/[^a-zA-Z0-9_-]/g, '');
}

export function formatRelativeTime(ms: number): string {
  const diffSec = Math.max(0, Math.floor((Date.now() - ms) / 1000));
  if (diffSec < 60) return 'Just now';
  const diffMin = Math.floor(diffSec / 60);
  if (diffMin < 60) return `${diffMin}m ago`;
  const diffHr = Math.floor(diffMin / 60);
  if (diffHr < 24) return `${diffHr}h ago`;
  const diffDay = Math.floor(diffHr / 24);
  if (diffDay < 7) return `${diffDay}d ago`;
  try {
    return new Date(ms).toLocaleDateString('en-IN', {
      day: 'numeric',
      month: 'short',
      year: diffDay > 365 ? 'numeric' : undefined,
    });
  } catch {
    return `${diffDay}d ago`;
  }
}

function mapDoubtDoc(id: string, data: Record<string, unknown>): DoubtItem {
  return {
    id,
    authorUid: typeof data.authorUid === 'string' ? data.authorUid : '',
    authorName: typeof data.authorName === 'string' ? data.authorName : 'Student',
    authorRole: data.authorRole === 'admin' ? 'admin' : 'student',
    subject: (DOUBT_SUBJECTS.includes(data.subject as DoubtSubject)
      ? data.subject
      : 'Other') as DoubtSubject,
    examTag: typeof data.examTag === 'string' ? data.examTag : '',
    language: (DOUBT_LANGUAGES.includes(data.language as DoubtLanguage)
      ? data.language
      : 'English') as DoubtLanguage,
    title: typeof data.title === 'string' ? data.title : '',
    body: typeof data.body === 'string' ? data.body : '',
    imageUrl: typeof data.imageUrl === 'string' ? sanitizeHttpUrl(data.imageUrl) : '',
    status: data.status === 'solved' ? 'solved' : 'open',
    acceptedReplyId: typeof data.acceptedReplyId === 'string' ? data.acceptedReplyId : '',
    lastReplyId: typeof data.lastReplyId === 'string' ? data.lastReplyId : '',
    pinned: Boolean(data.pinned),
    published: data.published !== false,
    replyCount: typeof data.replyCount === 'number' && data.replyCount >= 0 ? data.replyCount : 0,
    upvoteCount: typeof data.upvoteCount === 'number' && data.upvoteCount >= 0 ? data.upvoteCount : 0,
    createdAtMs: toMillis(data.createdAt),
    updatedAtMs: toMillis(data.updatedAt),
  };
}

function mapReplyDoc(id: string, data: Record<string, unknown>): DoubtReplyItem {
  return {
    id,
    doubtId: typeof data.doubtId === 'string' ? data.doubtId : '',
    authorUid: typeof data.authorUid === 'string' ? data.authorUid : '',
    authorName: typeof data.authorName === 'string' ? data.authorName : 'Student',
    authorRole: data.authorRole === 'admin' ? 'admin' : 'student',
    body: typeof data.body === 'string' ? data.body : '',
    imageUrl: typeof data.imageUrl === 'string' ? sanitizeHttpUrl(data.imageUrl) : '',
    isAccepted: Boolean(data.isAccepted),
    createdAtMs: toMillis(data.createdAt),
    updatedAtMs: toMillis(data.updatedAt),
  };
}

function ensureConfigured() {
  if (!isFirebaseConfigured || !db) {
    throw new Error('Firebase is not configured for this environment.');
  }
}

export async function fetchDoubts(options?: {
  includeHidden?: boolean;
  maxItems?: number;
}): Promise<DoubtItem[]> {
  ensureConfigured();
  const maxItems = options?.maxItems ?? DOUBT_LIMITS.FEED_PAGE_SIZE;
  const colRef = collection(db, 'doubts');
  try {
    const q = options?.includeHidden
      ? query(colRef, orderBy('createdAt', 'desc'), limit(maxItems))
      : query(
          colRef,
          where('published', '==', true),
          orderBy('createdAt', 'desc'),
          limit(maxItems)
        );
    const snap = await getDocs(q);
    return snap.docs.map((d) => mapDoubtDoc(d.id, d.data() as Record<string, unknown>));
  } catch (err) {
    const msg = err instanceof Error ? err.message : '';
    const lowerMsg = msg.toLowerCase();
    if (
      options?.includeHidden &&
      (lowerMsg.includes('permission-denied') ||
        lowerMsg.includes('missing or insufficient permissions'))
    ) {
      try {
        const publicQ = query(
          colRef,
          where('published', '==', true),
          orderBy('createdAt', 'desc'),
          limit(maxItems)
        );
        const snap = await getDocs(publicQ);
        return snap.docs.map((d) => mapDoubtDoc(d.id, d.data() as Record<string, unknown>));
      } catch (pubErr) {
        handleFirestoreError(pubErr, OperationType.LIST, 'doubts');
      }
    }
    if (!options?.includeHidden && lowerMsg.includes('index')) {
      try {
        const fallbackQ = query(colRef, where('published', '==', true), limit(maxItems));
        const snap = await getDocs(fallbackQ);
        return snap.docs
          .map((d) => mapDoubtDoc(d.id, d.data() as Record<string, unknown>))
          .sort((a, b) => b.createdAtMs - a.createdAtMs);
      } catch (fallbackErr) {
        handleFirestoreError(fallbackErr, OperationType.LIST, 'doubts');
      }
    }
    handleFirestoreError(err, OperationType.LIST, 'doubts');
  }
}

export async function createDoubt(input: CreateDoubtInput): Promise<DoubtItem> {
  ensureConfigured();
  const id = makeSafeDocId('dbt');
  const title = input.title.trim();
  const body = input.body.trim();
  const examTag = input.examTag.trim().slice(0, DOUBT_LIMITS.EXAM_TAG_MAX);
  const safeImageUrl = sanitizeHttpUrl(input.imageUrl);
  const authorName = normalizeAuthorName(input.authorName);

  const payload = {
    id,
    authorUid: input.authorUid,
    authorName,
    authorRole: input.authorRole,
    subject: input.subject,
    examTag,
    language: input.language,
    title,
    body,
    imageUrl: safeImageUrl,
    status: 'open' as const,
    acceptedReplyId: '',
    lastReplyId: '',
    pinned: false,
    published: true,
    replyCount: 0,
    upvoteCount: 0,
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  };

  try {
    await setDoc(doc(db, 'doubts', id), payload);
    const now = Date.now();
    return {
      ...payload,
      createdAtMs: now,
      updatedAtMs: now,
    };
  } catch (err) {
    handleFirestoreError(err, OperationType.CREATE, `doubts/${id}`);
  }
}

export async function updateDoubtContent(
  doubtId: string,
  updates: {
    subject: DoubtSubject;
    examTag: string;
    language: DoubtLanguage;
    title: string;
    body: string;
    imageUrl: string;
  }
): Promise<void> {
  ensureConfigured();
  try {
    await updateDoc(doc(db, 'doubts', doubtId), {
      subject: updates.subject,
      examTag: updates.examTag.trim().slice(0, DOUBT_LIMITS.EXAM_TAG_MAX),
      language: updates.language,
      title: updates.title.trim(),
      body: updates.body.trim(),
      imageUrl: sanitizeHttpUrl(updates.imageUrl),
      updatedAt: serverTimestamp(),
    });
  } catch (err) {
    handleFirestoreError(err, OperationType.UPDATE, `doubts/${doubtId}`);
  }
}

export async function deleteDoubt(doubtId: string): Promise<void> {
  ensureConfigured();
  try {
    await deleteDoc(doc(db, 'doubts', doubtId));
  } catch (err) {
    handleFirestoreError(err, OperationType.DELETE, `doubts/${doubtId}`);
  }
}

export async function setDoubtPinned(doubtId: string, pinned: boolean): Promise<void> {
  ensureConfigured();
  try {
    await updateDoc(doc(db, 'doubts', doubtId), {
      pinned,
      updatedAt: serverTimestamp(),
    });
  } catch (err) {
    handleFirestoreError(err, OperationType.UPDATE, `doubts/${doubtId}`);
  }
}

export async function setDoubtPublished(doubtId: string, published: boolean): Promise<void> {
  ensureConfigured();
  try {
    await updateDoc(doc(db, 'doubts', doubtId), {
      published,
      updatedAt: serverTimestamp(),
    });
  } catch (err) {
    handleFirestoreError(err, OperationType.UPDATE, `doubts/${doubtId}`);
  }
}

export async function fetchDoubtReplies(doubtId: string): Promise<DoubtReplyItem[]> {
  ensureConfigured();
  const colRef = collection(db, 'doubts', doubtId, 'replies');
  try {
    const q = query(colRef, orderBy('createdAt', 'asc'), limit(DOUBT_LIMITS.REPLIES_PAGE_SIZE));
    const snap = await getDocs(q);
    return snap.docs.map((d) => mapReplyDoc(d.id, d.data() as Record<string, unknown>));
  } catch (err) {
    handleFirestoreError(err, OperationType.LIST, `doubts/${doubtId}/replies`);
  }
}

export async function createDoubtReply(input: CreateReplyInput): Promise<DoubtReplyItem> {
  ensureConfigured();
  const replyId = makeSafeDocId('rpl');
  const body = input.body.trim();
  const safeImageUrl = sanitizeHttpUrl(input.imageUrl);
  const authorName = normalizeAuthorName(input.authorName);

  const doubtRef = doc(db, 'doubts', input.doubtId);
  const replyRef = doc(db, 'doubts', input.doubtId, 'replies', replyId);

  try {
    const latestSnap = await getDoc(doubtRef);
    const liveCount = latestSnap.exists()
      ? Math.max(0, Number(latestSnap.data()?.replyCount ?? input.currentReplyCount))
      : input.currentReplyCount;

    const batch = writeBatch(db);
    batch.set(replyRef, {
      id: replyId,
      doubtId: input.doubtId,
      authorUid: input.authorUid,
      authorName,
      authorRole: input.authorRole,
      body,
      imageUrl: safeImageUrl,
      isAccepted: false,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
    batch.update(doubtRef, {
      replyCount: liveCount + 1,
      lastReplyId: replyId,
      updatedAt: serverTimestamp(),
    });
    await batch.commit();

    const now = Date.now();
    return {
      id: replyId,
      doubtId: input.doubtId,
      authorUid: input.authorUid,
      authorName,
      authorRole: input.authorRole,
      body,
      imageUrl: safeImageUrl,
      isAccepted: false,
      createdAtMs: now,
      updatedAtMs: now,
    };
  } catch (err) {
    handleFirestoreError(err, OperationType.WRITE, `doubts/${input.doubtId}/replies/${replyId}`);
  }
}

export async function deleteDoubtReply(
  doubtId: string,
  replyId: string,
  wasAccepted: boolean
): Promise<{ nextReplyCount: number }> {
  ensureConfigured();
  const doubtRef = doc(db, 'doubts', doubtId);
  const replyRef = doc(db, 'doubts', doubtId, 'replies', replyId);
  try {
    const doubtSnap = await getDoc(doubtRef);
    const currentCount = doubtSnap.exists() ? Number(doubtSnap.data()?.replyCount ?? 1) : 1;
    const nextReplyCount = Math.max(0, currentCount - 1);

    const batch = writeBatch(db);
    batch.delete(replyRef);
    const doubtUpdate: Record<string, unknown> = {
      replyCount: nextReplyCount,
      lastReplyId: replyId,
      updatedAt: serverTimestamp(),
    };
    if (wasAccepted) {
      doubtUpdate.status = 'open';
      doubtUpdate.acceptedReplyId = '';
    }
    batch.update(doubtRef, doubtUpdate);
    await batch.commit();
    return { nextReplyCount };
  } catch (err) {
    handleFirestoreError(err, OperationType.DELETE, `doubts/${doubtId}/replies/${replyId}`);
  }
}

export async function acceptDoubtReply(
  doubtId: string,
  replyId: string,
  previousAcceptedReplyId: string
): Promise<void> {
  ensureConfigured();
  const doubtRef = doc(db, 'doubts', doubtId);
  const batch = writeBatch(db);

  try {
    if (previousAcceptedReplyId && previousAcceptedReplyId === replyId) {
      // Unaccept current best answer
      batch.update(doubtRef, {
        status: 'open',
        acceptedReplyId: '',
        updatedAt: serverTimestamp(),
      });
      batch.update(doc(db, 'doubts', doubtId, 'replies', replyId), {
        isAccepted: false,
        updatedAt: serverTimestamp(),
      });
    } else {
      batch.update(doubtRef, {
        status: 'solved',
        acceptedReplyId: replyId,
        updatedAt: serverTimestamp(),
      });
      batch.update(doc(db, 'doubts', doubtId, 'replies', replyId), {
        isAccepted: true,
        updatedAt: serverTimestamp(),
      });
      if (previousAcceptedReplyId) {
        batch.update(doc(db, 'doubts', doubtId, 'replies', previousAcceptedReplyId), {
          isAccepted: false,
          updatedAt: serverTimestamp(),
        });
      }
    }
    await batch.commit();
  } catch (err) {
    handleFirestoreError(err, OperationType.WRITE, `doubts/${doubtId}/replies/${replyId}`);
  }
}

export async function checkUserUpvoted(doubtId: string, uid: string): Promise<boolean> {
  if (!isFirebaseConfigured || !db || !uid) return false;
  try {
    const snap = await getDoc(doc(db, 'doubts', doubtId, 'upvotes', uid));
    return snap.exists();
  } catch {
    return false;
  }
}

export async function toggleDoubtUpvote(
  doubtId: string,
  uid: string
): Promise<{ upvoted: boolean; nextCount: number }> {
  ensureConfigured();
  const doubtRef = doc(db, 'doubts', doubtId);
  const upvoteRef = doc(db, 'doubts', doubtId, 'upvotes', uid);

  try {
    const [doubtSnap, upvoteSnap] = await Promise.all([getDoc(doubtRef), getDoc(upvoteRef)]);
    if (!doubtSnap.exists()) {
      throw new Error('This doubt no longer exists.');
    }
    const currentCount = Math.max(0, Number(doubtSnap.data()?.upvoteCount ?? 0));
    const batch = writeBatch(db);

    if (upvoteSnap.exists()) {
      const nextCount = Math.max(0, currentCount - 1);
      batch.delete(upvoteRef);
      batch.update(doubtRef, { upvoteCount: nextCount });
      await batch.commit();
      return { upvoted: false, nextCount };
    } else {
      const nextCount = currentCount + 1;
      batch.set(upvoteRef, {
        uid,
        doubtId,
        createdAt: serverTimestamp(),
      });
      batch.update(doubtRef, { upvoteCount: nextCount });
      await batch.commit();
      return { upvoted: true, nextCount };
    }
  } catch (err) {
    handleFirestoreError(err, OperationType.WRITE, `doubts/${doubtId}/upvotes/${uid}`);
  }
}
