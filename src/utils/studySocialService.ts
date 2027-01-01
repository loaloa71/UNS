import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  limit,
  onSnapshot,
  orderBy,
  query,
  serverTimestamp,
  setDoc,
  Timestamp,
  updateDoc,
  writeBatch,
} from 'firebase/firestore';
import { auth, db, handleFirestoreError, OperationType } from '../lib/firebase';

export interface StudentProfile {
  uid: string;
  displayName: string;
  studyId: string; // e.g. "#UNS-4821"
  statusText: string;
}

export interface FriendEntry {
  targetUid: string;
  studyId: string;
  displayName: string;
  isLocalDemo?: boolean;
}

export interface StudyInviteEntry {
  id: string;
  roomCode: string;
  roomName: string;
  fromUid: string;
  fromName: string;
  durationMinutes: number;
  status: 'pending' | 'accepted' | 'dismissed';
  createdAtMs: number;
}

export interface StudyChatMessage {
  id: string;
  senderUid: string;
  senderName: string;
  text: string;
  kind: 'chat' | 'break_note' | 'quick';
  createdAtMs: number;
}

export interface CloudStudyRoom {
  code: string;
  name: string;
  hostUid: string;
  hostName: string;
  durationMinutes: number;
  phase: 'focus' | 'break' | 'ended';
}

export interface RoomMemberEntry {
  uid: string;
  displayName: string;
  studyId: string;
  status: 'focus' | 'break' | 'online';
}

const LOCAL_KEYS = {
  profile: 'uns_student_profile_v1',
  friends: 'uns_student_friends_v1',
  invites: 'uns_student_invites_v1',
  messagesPrefix: 'uns_room_chat_v1_',
};

const CODE_CHARS = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';

function randomChars(len: number): string {
  let out = '';
  for (let i = 0; i < len; i++) {
    out += CODE_CHARS[Math.floor(Math.random() * CODE_CHARS.length)];
  }
  return out;
}

export function normalizeStudyIdInput(raw: string): {
  studyId: string;
  dirCode: string;
} | null {
  const cleaned = raw.trim().toUpperCase().replace(/\s+/g, '');
  const withPrefix = cleaned.startsWith('#') ? cleaned : `#${cleaned}`;
  const match = withPrefix.match(/^#?UNS-?([A-Z0-9]{4})$/);
  if (!match) return null;
  const suffix = match[1];
  return { studyId: `#UNS-${suffix}`, dirCode: `UNS-${suffix}` };
}

export function getOrCreateLocalProfile(fallbackName = ''): StudentProfile {
  try {
    const raw = window.localStorage.getItem(LOCAL_KEYS.profile);
    if (raw) {
      const parsed = JSON.parse(raw) as StudentProfile;
      if (parsed && /^#UNS-[A-Z0-9]{4}$/.test(parsed.studyId)) {
        return parsed;
      }
    }
  } catch {
    // ignore
  }
  const suffix = randomChars(4);
  const profile: StudentProfile = {
    uid: `local-${suffix.toLowerCase()}`,
    displayName: fallbackName.trim().slice(0, 50) || 'طالب علم',
    studyId: `#UNS-${suffix}`,
    statusText: 'جاهز للمذاكرة',
  };
  saveLocalProfile(profile);
  return profile;
}

export function saveLocalProfile(profile: StudentProfile): void {
  try {
    window.localStorage.setItem(LOCAL_KEYS.profile, JSON.stringify(profile));
  } catch {
    // ignore
  }
}

export function loadLocalFriends(): FriendEntry[] {
  try {
    const raw = window.localStorage.getItem(LOCAL_KEYS.friends);
    if (!raw) return [];
    return JSON.parse(raw) as FriendEntry[];
  } catch {
    return [];
  }
}

export function saveLocalFriends(list: FriendEntry[]): void {
  try {
    window.localStorage.setItem(LOCAL_KEYS.friends, JSON.stringify(list));
  } catch {
    // ignore
  }
}

export function loadLocalRoomMessages(roomCode: string): StudyChatMessage[] {
  try {
    const raw = window.localStorage.getItem(`${LOCAL_KEYS.messagesPrefix}${roomCode}`);
    if (!raw) return [];
    return JSON.parse(raw) as StudyChatMessage[];
  } catch {
    return [];
  }
}

export function saveLocalRoomMessages(
  roomCode: string,
  messages: StudyChatMessage[]
): void {
  try {
    window.localStorage.setItem(
      `${LOCAL_KEYS.messagesPrefix}${roomCode}`,
      JSON.stringify(messages.slice(-80))
    );
  } catch {
    // ignore
  }
}

function toMs(value: unknown): number {
  if (value instanceof Timestamp) return value.toMillis();
  if (typeof value === 'number') return value;
  return Date.now();
}

// ── Cloud Profile & Directory Sync ──────────────────────────────
export async function ensureCloudStudentProfile(
  uid: string,
  preferredName: string
): Promise<StudentProfile> {
  const path = `studentProfiles/${uid}`;
  try {
    const profileRef = doc(db, 'studentProfiles', uid);
    const snap = await getDoc(profileRef);
    if (snap.exists()) {
      const data = snap.data() as StudentProfile;
      return {
        uid: data.uid,
        displayName: data.displayName,
        studyId: data.studyId,
        statusText: data.statusText ?? '',
      };
    }

    // Generate unique #UNS-XXXX code not taken in studyIdDirectory
    let dirCode = `UNS-${randomChars(4)}`;
    for (let i = 0; i < 4; i++) {
      const existingCode = await getDoc(doc(db, 'studyIdDirectory', dirCode));
      if (!existingCode.exists()) break;
      dirCode = `UNS-${randomChars(4)}`;
    }
    const studyId = `#${dirCode}`;
    const displayName = (preferredName.trim() || auth.currentUser?.displayName || 'طالب علم').slice(0, 50);

    const batch = writeBatch(db);
    batch.set(profileRef, {
      uid,
      displayName,
      studyId,
      statusText: 'جاهز للمذاكرة',
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
    batch.set(doc(db, 'studyIdDirectory', dirCode), {
      code: dirCode,
      uid,
      displayName,
      createdAt: serverTimestamp(),
    });
    await batch.commit();

    return { uid, displayName, studyId, statusText: 'جاهز للمذاكرة' };
  } catch (err) {
    handleFirestoreError(err, OperationType.WRITE, path);
  }
}

export async function updateCloudStudentProfile(
  profile: StudentProfile
): Promise<void> {
  const uid = auth.currentUser?.uid;
  if (!uid) return;
  const cleanName = profile.displayName.trim().slice(0, 50) || 'طالب علم';
  const cleanStatus = profile.statusText.trim().slice(0, 100);
  const dirCode = profile.studyId.replace(/^#/, '');
  const path = `studentProfiles/${uid}`;
  try {
    const batch = writeBatch(db);
    batch.update(doc(db, 'studentProfiles', uid), {
      displayName: cleanName,
      statusText: cleanStatus,
      updatedAt: serverTimestamp(),
    });
    batch.update(doc(db, 'studyIdDirectory', dirCode), {
      displayName: cleanName,
    });
    await batch.commit();
  } catch (err) {
    handleFirestoreError(err, OperationType.UPDATE, path);
  }
}

// ── Friends Lookup & Follow ─────────────────────────────────────
export async function lookupFriendByStudyId(rawCode: string): Promise<FriendEntry | null> {
  const normalized = normalizeStudyIdInput(rawCode);
  if (!normalized) return null;
  const path = `studyIdDirectory/${normalized.dirCode}`;
  try {
    const snap = await getDoc(doc(db, 'studyIdDirectory', normalized.dirCode));
    if (!snap.exists()) return null;
    const data = snap.data() as { uid: string; displayName: string; code: string };
    return {
      targetUid: data.uid,
      displayName: data.displayName,
      studyId: `#${data.code}`,
    };
  } catch (err) {
    handleFirestoreError(err, OperationType.GET, path);
  }
}

export async function followFriendCloud(
  myUid: string,
  friend: FriendEntry
): Promise<void> {
  const path = `studentProfiles/${myUid}/following/${friend.targetUid}`;
  try {
    await setDoc(doc(db, 'studentProfiles', myUid, 'following', friend.targetUid), {
      targetUid: friend.targetUid,
      studyId: friend.studyId,
      displayName: friend.displayName.slice(0, 50),
      createdAt: serverTimestamp(),
    });
  } catch (err) {
    handleFirestoreError(err, OperationType.CREATE, path);
  }
}

export async function unfollowFriendCloud(
  myUid: string,
  targetUid: string
): Promise<void> {
  const path = `studentProfiles/${myUid}/following/${targetUid}`;
  try {
    await deleteDoc(doc(db, 'studentProfiles', myUid, 'following', targetUid));
  } catch (err) {
    handleFirestoreError(err, OperationType.DELETE, path);
  }
}

export function subscribeFollowingCloud(
  myUid: string,
  onData: (friends: FriendEntry[]) => void
) {
  const path = `studentProfiles/${myUid}/following`;
  const q = query(collection(db, path), orderBy('createdAt', 'desc'), limit(50));
  return onSnapshot(
    q,
    (snap) => {
      const list = snap.docs.map((d) => {
        const data = d.data() as { targetUid: string; studyId: string; displayName: string };
        return {
          targetUid: data.targetUid,
          studyId: data.studyId,
          displayName: data.displayName,
        };
      });
      onData(list);
    },
    (err) => {
      handleFirestoreError(err, OperationType.LIST, path);
    }
  );
}

// ── One-Click Room Invitations ──────────────────────────────────
export async function sendRoomInviteCloud(payload: {
  recipientUid: string;
  roomCode: string;
  roomName: string;
  fromUid: string;
  fromName: string;
  durationMinutes: number;
}): Promise<void> {
  const inviteId = `inv-${payload.roomCode}-${payload.fromUid.slice(0, 8)}-${Date.now()}`;
  const path = `studentProfiles/${payload.recipientUid}/invites/${inviteId}`;
  try {
    await setDoc(doc(db, 'studentProfiles', payload.recipientUid, 'invites', inviteId), {
      roomCode: payload.roomCode,
      roomName: payload.roomName.slice(0, 60),
      fromUid: payload.fromUid,
      fromName: payload.fromName.slice(0, 50),
      durationMinutes: Math.min(360, Math.max(5, Math.round(payload.durationMinutes))),
      status: 'pending',
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
  } catch (err) {
    handleFirestoreError(err, OperationType.CREATE, path);
  }
}

export function subscribeMyInvitesCloud(
  myUid: string,
  onData: (invites: StudyInviteEntry[]) => void
) {
  const path = `studentProfiles/${myUid}/invites`;
  const q = query(collection(db, path), orderBy('createdAt', 'desc'), limit(15));
  return onSnapshot(
    q,
    (snap) => {
      const list: StudyInviteEntry[] = snap.docs
        .map((d) => {
          const data = d.data() as {
            roomCode: string;
            roomName: string;
            fromUid: string;
            fromName: string;
            durationMinutes: number;
            status: 'pending' | 'accepted' | 'dismissed';
            createdAt: unknown;
          };
          return {
            id: d.id,
            roomCode: data.roomCode,
            roomName: data.roomName,
            fromUid: data.fromUid,
            fromName: data.fromName,
            durationMinutes: data.durationMinutes,
            status: data.status,
            createdAtMs: toMs(data.createdAt),
          };
        })
        .filter((inv) => inv.status === 'pending');
      onData(list);
    },
    (err) => {
      handleFirestoreError(err, OperationType.LIST, path);
    }
  );
}

export async function respondToInviteCloud(
  myUid: string,
  inviteId: string,
  status: 'accepted' | 'dismissed'
): Promise<void> {
  const path = `studentProfiles/${myUid}/invites/${inviteId}`;
  try {
    await updateDoc(doc(db, 'studentProfiles', myUid, 'invites', inviteId), {
      status,
      updatedAt: serverTimestamp(),
    });
  } catch (err) {
    handleFirestoreError(err, OperationType.UPDATE, path);
  }
}

// ── Shared Study Rooms & Members ────────────────────────────────
export async function createOrJoinCloudRoom(payload: {
  roomCode: string;
  roomName: string;
  durationMinutes: number;
  profile: StudentProfile;
  createIfMissing: boolean;
}): Promise<CloudStudyRoom | null> {
  const code = payload.roomCode.toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 8);
  if (code.length < 4) return null;
  const roomRef = doc(db, 'studyRooms', code);
  const path = `studyRooms/${code}`;
  try {
    const snap = await getDoc(roomRef);
    let room: CloudStudyRoom;

    if (!snap.exists()) {
      if (!payload.createIfMissing) return null;
      const cleanName = payload.roomName.trim().slice(0, 60) || `غرفة ${code}`;
      const duration = Math.min(360, Math.max(5, Math.round(payload.durationMinutes)));
      await setDoc(roomRef, {
        code,
        name: cleanName,
        hostUid: payload.profile.uid,
        hostName: payload.profile.displayName.slice(0, 50),
        durationMinutes: duration,
        phase: 'focus',
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
      room = {
        code,
        name: cleanName,
        hostUid: payload.profile.uid,
        hostName: payload.profile.displayName.slice(0, 50),
        durationMinutes: duration,
        phase: 'focus',
      };
    } else {
      const data = snap.data() as CloudStudyRoom;
      room = {
        code: data.code,
        name: data.name,
        hostUid: data.hostUid,
        hostName: data.hostName,
        durationMinutes: data.durationMinutes,
        phase: data.phase,
      };
    }

    // Add self to members subcollection so chat Master Gate passes immediately
    await setDoc(doc(db, 'studyRooms', code, 'members', payload.profile.uid), {
      uid: payload.profile.uid,
      displayName: payload.profile.displayName.slice(0, 50),
      studyId: payload.profile.studyId,
      status: room.phase === 'break' ? 'break' : 'focus',
      joinedAt: serverTimestamp(),
    });

    return room;
  } catch (err) {
    handleFirestoreError(err, OperationType.WRITE, path);
  }
}

export function subscribeRoomMembersCloud(
  roomCode: string,
  onData: (members: RoomMemberEntry[]) => void
) {
  const path = `studyRooms/${roomCode}/members`;
  const q = query(collection(db, path), limit(30));
  return onSnapshot(
    q,
    (snap) => {
      onData(
        snap.docs.map((d) => {
          const data = d.data() as RoomMemberEntry;
          return {
            uid: data.uid,
            displayName: data.displayName,
            studyId: data.studyId,
            status: data.status,
          };
        })
      );
    },
    (err) => {
      handleFirestoreError(err, OperationType.LIST, path);
    }
  );
}

// ── Real-Time Group Study Chat ──────────────────────────────────
export function subscribeRoomChatCloud(
  roomCode: string,
  onData: (messages: StudyChatMessage[]) => void
) {
  const path = `studyRooms/${roomCode}/messages`;
  const q = query(collection(db, path), orderBy('createdAt', 'asc'), limit(80));
  return onSnapshot(
    q,
    (snap) => {
      onData(
        snap.docs.map((d) => {
          const data = d.data() as {
            senderUid: string;
            senderName: string;
            text: string;
            kind: 'chat' | 'break_note' | 'quick';
            createdAt: unknown;
          };
          return {
            id: d.id,
            senderUid: data.senderUid,
            senderName: data.senderName,
            text: data.text,
            kind: data.kind,
            createdAtMs: toMs(data.createdAt),
          };
        })
      );
    },
    (err) => {
      handleFirestoreError(err, OperationType.LIST, path);
    }
  );
}

export async function sendRoomChatMessageCloud(payload: {
  roomCode: string;
  senderUid: string;
  senderName: string;
  text: string;
  kind?: 'chat' | 'break_note' | 'quick';
}): Promise<void> {
  const cleanText = payload.text.trim().slice(0, 500);
  if (!cleanText) return;
  const msgId = `m-${Date.now()}-${randomChars(4).toLowerCase()}`;
  const path = `studyRooms/${payload.roomCode}/messages/${msgId}`;
  try {
    await setDoc(doc(db, 'studyRooms', payload.roomCode, 'messages', msgId), {
      senderUid: payload.senderUid,
      senderName: payload.senderName.slice(0, 50),
      text: cleanText,
      kind: payload.kind ?? 'chat',
      createdAt: serverTimestamp(),
    });
  } catch (err) {
    handleFirestoreError(err, OperationType.CREATE, path);
  }
}
