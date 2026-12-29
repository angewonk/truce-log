import { format, subDays } from 'date-fns';
import {
  arrayRemove,
  arrayUnion,
  collection,
  deleteDoc,
  doc,
  getDoc,
  serverTimestamp,
  setDoc,
  updateDoc,
  writeBatch,
} from 'firebase/firestore';
import type { User } from 'firebase/auth';
import { db, handleFirestoreError, OperationType } from './firebase';
import { DATE_PATTERN, EMAIL_PATTERN, FIELD_LIMITS } from './constants';
import type { AccusedTarget, IncidentCategory, VerdictType } from '../types';

function clampString(val: string, max: number): string {
  return val.trim().slice(0, max);
}

function makeDocId(prefix: string): string {
  const rand = Math.random().toString(36).slice(2, 10);
  const stamp = Date.now().toString(36);
  return `${prefix}_${stamp}_${rand}`.replace(/[^a-zA-Z0-9_-]/g, '');
}

function safeDisplayName(user: User): string {
  const raw = user.displayName || user.email?.split('@')[0] || 'Player';
  return clampString(raw, FIELD_LIMITS.displayName) || 'Player';
}

function safePhotoUrl(user: User): string {
  return (user.photoURL || '').slice(0, 400);
}

export async function syncUserProfile(user: User): Promise<void> {
  if (!user.email) return;
  const path = `users/${user.uid}`;
  const ref = doc(db, 'users', user.uid);
  const payload = {
    uid: user.uid,
    email: user.email.trim().toLowerCase().slice(0, FIELD_LIMITS.email),
    displayName: safeDisplayName(user),
    photoURL: safePhotoUrl(user),
    updatedAt: serverTimestamp(),
  };

  try {
    const snap = await getDoc(ref);
    if (snap.exists()) {
      const existing = snap.data();
      if (
        existing.email === payload.email &&
        existing.displayName === payload.displayName &&
        existing.photoURL === payload.photoURL
      ) {
        return; // Skip no-op writes for quota efficiency
      }
      await updateDoc(ref, {
        email: payload.email,
        displayName: payload.displayName,
        photoURL: payload.photoURL,
        updatedAt: serverTimestamp(),
      });
    } else {
      await setDoc(ref, payload);
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function createRoom(
  user: User,
  name: string,
  motto: string,
  nickname: string
): Promise<string> {
  const cleanName = clampString(name, FIELD_LIMITS.roomName);
  if (!cleanName) throw new Error('Please enter a room name.');

  const cleanMotto = clampString(motto, FIELD_LIMITS.roomMotto);
  const cleanNick = clampString(nickname, FIELD_LIMITS.nickname);
  const displayName = safeDisplayName(user);
  const roomId = makeDocId('room');

  const batch = writeBatch(db);
  const roomRef = doc(db, 'rooms', roomId);
  const memberRef = doc(db, 'rooms', roomId, 'members', user.uid);

  batch.set(roomRef, {
    name: cleanName,
    motto: cleanMotto,
    ownerId: user.uid,
    ownerName: displayName,
    memberUids: [user.uid],
    joinInviteId: '',
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  });

  batch.set(memberRef, {
    uid: user.uid,
    displayName,
    nickname: cleanNick,
    role: 'owner',
    photoURL: safePhotoUrl(user),
    joinedAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  });

  try {
    await batch.commit();
    return roomId;
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, `rooms/${roomId}`);
  }
}

export async function updateRoomMeta(
  roomId: string,
  name: string,
  motto: string
): Promise<void> {
  const cleanName = clampString(name, FIELD_LIMITS.roomName);
  if (!cleanName) throw new Error('Room name cannot be empty.');
  const cleanMotto = clampString(motto, FIELD_LIMITS.roomMotto);

  try {
    await updateDoc(doc(db, 'rooms', roomId), {
      name: cleanName,
      motto: cleanMotto,
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, `rooms/${roomId}`);
  }
}

export async function updateMemberNickname(
  roomId: string,
  user: User,
  nickname: string
): Promise<void> {
  const cleanNick = clampString(nickname, FIELD_LIMITS.nickname);
  const displayName = safeDisplayName(user);
  try {
    await updateDoc(doc(db, 'rooms', roomId, 'members', user.uid), {
      displayName,
      nickname: cleanNick,
      photoURL: safePhotoUrl(user),
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, `rooms/${roomId}/members/${user.uid}`);
  }
}

export async function removeRoomMember(roomId: string, targetUid: string): Promise<void> {
  const batch = writeBatch(db);
  batch.update(doc(db, 'rooms', roomId), {
    memberUids: arrayRemove(targetUid),
    updatedAt: serverTimestamp(),
  });
  batch.delete(doc(db, 'rooms', roomId, 'members', targetUid));
  try {
    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, `rooms/${roomId}`);
  }
}

export async function deleteRoom(roomId: string): Promise<void> {
  try {
    await deleteDoc(doc(db, 'rooms', roomId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, `rooms/${roomId}`);
  }
}

export async function sendRoomInvite(
  user: User,
  roomId: string,
  roomName: string,
  inviteeEmailRaw: string
): Promise<string> {
  const email = inviteeEmailRaw.trim().toLowerCase().slice(0, FIELD_LIMITS.email);
  if (!EMAIL_PATTERN.test(email)) {
    throw new Error('Please enter a valid email address.');
  }
  if (user.email && email === user.email.trim().toLowerCase()) {
    throw new Error('You are already in this room. Enter your partner’s email instead.');
  }

  const inviteId = makeDocId('inv');
  try {
    await setDoc(doc(db, 'invites', inviteId), {
      roomId,
      roomName: clampString(roomName, FIELD_LIMITS.roomName) || 'Shared Room',
      inviterUid: user.uid,
      inviterName: safeDisplayName(user),
      inviteeEmail: email,
      inviteeUid: '',
      status: 'pending',
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
    return inviteId;
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, `invites/${inviteId}`);
  }
}

export async function revokeInvite(inviteId: string): Promise<void> {
  try {
    await updateDoc(doc(db, 'invites', inviteId), {
      status: 'revoked',
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, `invites/${inviteId}`);
  }
}

export async function declineInvite(user: User, inviteId: string): Promise<void> {
  try {
    await updateDoc(doc(db, 'invites', inviteId), {
      status: 'declined',
      inviteeUid: user.uid,
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, `invites/${inviteId}`);
  }
}

export async function acceptInvite(
  user: User,
  inviteId: string,
  roomId: string
): Promise<void> {
  const batch = writeBatch(db);
  const displayName = safeDisplayName(user);

  batch.update(doc(db, 'invites', inviteId), {
    status: 'accepted',
    inviteeUid: user.uid,
    updatedAt: serverTimestamp(),
  });

  batch.update(doc(db, 'rooms', roomId), {
    memberUids: arrayUnion(user.uid),
    joinInviteId: inviteId,
    updatedAt: serverTimestamp(),
  });

  batch.set(doc(db, 'rooms', roomId, 'members', user.uid), {
    uid: user.uid,
    displayName,
    nickname: '',
    role: 'partner',
    photoURL: safePhotoUrl(user),
    joinedAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  });

  try {
    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, `invites/${inviteId}`);
  }
}

export interface IncidentInput {
  date: string;
  category: IncidentCategory;
  severity: number;
  title: string;
  notes: string;
  location: string;
  accused: AccusedTarget;
}

export async function createIncident(
  user: User,
  actorName: string,
  roomId: string,
  input: IncidentInput
): Promise<string> {
  const title = clampString(input.title, FIELD_LIMITS.incidentTitle);
  if (!title) throw new Error('Add a short title for what happened.');
  if (!DATE_PATTERN.test(input.date)) throw new Error('Please choose a valid date.');

  const severity = Math.min(5, Math.max(1, Math.round(input.severity)));
  const isTruce = input.category === 'truce';
  const incidentId = makeDocId('inc');
  const reporterName = clampString(actorName || safeDisplayName(user), FIELD_LIMITS.displayName) || 'Player';

  try {
    await setDoc(doc(db, 'rooms', roomId, 'incidents', incidentId), {
      roomId,
      date: input.date,
      category: input.category,
      severity,
      title,
      notes: clampString(input.notes, FIELD_LIMITS.incidentNotes),
      location: clampString(input.location, FIELD_LIMITS.incidentLocation),
      reportedByUid: user.uid,
      reportedByName: reporterName,
      accused: input.accused,
      status: isTruce ? 'settled' : 'open',
      defenseNote: '',
      defenseByUid: '',
      defenseByName: '',
      peaceOffering: isTruce ? 'Good vibes' : '',
      settledByUid: isTruce ? user.uid : '',
      settledByName: isTruce ? reporterName : '',
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
    return incidentId;
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, `rooms/${roomId}/incidents/${incidentId}`);
  }
}

export async function updateIncidentDetails(
  roomId: string,
  incidentId: string,
  input: IncidentInput
): Promise<void> {
  const title = clampString(input.title, FIELD_LIMITS.incidentTitle);
  if (!title) throw new Error('Title cannot be empty.');
  if (!DATE_PATTERN.test(input.date)) throw new Error('Please choose a valid date.');

  const severity = Math.min(5, Math.max(1, Math.round(input.severity)));
  try {
    await updateDoc(doc(db, 'rooms', roomId, 'incidents', incidentId), {
      date: input.date,
      category: input.category,
      severity,
      title,
      notes: clampString(input.notes, FIELD_LIMITS.incidentNotes),
      location: clampString(input.location, FIELD_LIMITS.incidentLocation),
      accused: input.accused,
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, `rooms/${roomId}/incidents/${incidentId}`);
  }
}

export async function fileDefenseStatement(
  user: User,
  actorName: string,
  roomId: string,
  incidentId: string,
  defenseNote: string,
  markDisputed: boolean
): Promise<void> {
  const cleanDefense = clampString(defenseNote, FIELD_LIMITS.defenseNote);
  if (!cleanDefense) throw new Error('Write a short defense statement first.');
  const name = clampString(actorName || safeDisplayName(user), FIELD_LIMITS.displayName) || 'Partner';

  try {
    await updateDoc(doc(db, 'rooms', roomId, 'incidents', incidentId), {
      defenseNote: cleanDefense,
      defenseByUid: user.uid,
      defenseByName: name,
      status: markDisputed ? 'disputed' : 'open',
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, `rooms/${roomId}/incidents/${incidentId}`);
  }
}

export async function settleIncidentCase(
  user: User,
  actorName: string,
  roomId: string,
  incidentId: string,
  peaceOffering: string
): Promise<void> {
  const cleanOffering = clampString(peaceOffering, FIELD_LIMITS.peaceOffering);
  const name = clampString(actorName || safeDisplayName(user), FIELD_LIMITS.displayName) || 'Partner';

  try {
    await updateDoc(doc(db, 'rooms', roomId, 'incidents', incidentId), {
      status: 'settled',
      peaceOffering: cleanOffering,
      settledByUid: user.uid,
      settledByName: name,
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, `rooms/${roomId}/incidents/${incidentId}`);
  }
}

export async function deleteIncident(roomId: string, incidentId: string): Promise<void> {
  try {
    await deleteDoc(doc(db, 'rooms', roomId, 'incidents', incidentId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, `rooms/${roomId}/incidents/${incidentId}`);
  }
}

export async function setVerdictReaction(
  user: User,
  roomId: string,
  incidentId: string,
  verdict: VerdictType,
  isRemoving: boolean
): Promise<void> {
  const reactionId = `${incidentId}_${user.uid}`;
  const ref = doc(db, 'rooms', roomId, 'reactions', reactionId);

  try {
    if (isRemoving) {
      await deleteDoc(ref);
      return;
    }
    const existingSnap = await getDoc(ref);
    if (existingSnap.exists()) {
      await updateDoc(ref, {
        verdict,
        updatedAt: serverTimestamp(),
      });
    } else {
      await setDoc(ref, {
        roomId,
        incidentId,
        uid: user.uid,
        verdict,
        updatedAt: serverTimestamp(),
      });
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, `rooms/${roomId}/reactions/${reactionId}`);
  }
}

export async function seedSampleIncidents(
  user: User,
  actorName: string,
  roomId: string
): Promise<void> {
  const today = new Date();
  const reporterName = clampString(actorName || safeDisplayName(user), FIELD_LIMITS.displayName) || 'Player';
  const samples: Array<Omit<IncidentInput, 'date'> & { daysAgo: number; offering?: string }> = [
    {
      daysAgo: 9,
      category: 'annoy',
      severity: 2,
      title: 'Said she did not want fries, ate half of mine',
      notes: 'Ordered a salad with full confidence. Executed a stealth fry raid three minutes later.',
      location: 'Burger spot',
      accused: 'partner',
    },
    {
      daysAgo: 6,
      category: 'fight',
      severity: 3,
      title: 'Debated the best way to load the dishwasher',
      notes: 'Strong opinions on bowls vs plates. Ended in a dramatic sigh and a truce over tea.',
      location: 'Kitchen',
      accused: 'both',
    },
    {
      daysAgo: 4,
      category: 'kill',
      severity: 4,
      title: 'Ice-cold feet ambush directly onto my spine',
      notes: 'Zero warning. Suspect claims her feet were "barely chilly." Evidence suggests arctic.',
      location: 'Bedroom',
      accused: 'partner',
    },
    {
      daysAgo: 2,
      category: 'truce',
      severity: 1,
      title: 'Surprise iced matcha delivered mid-afternoon',
      notes: 'All previous minor crimes temporarily forgiven pending further snacks.',
      location: 'Home office',
      accused: 'partner',
      offering: 'Iced matcha run',
    },
    {
      daysAgo: 0,
      category: 'annoy',
      severity: 1,
      title: 'Asked "what is wrong?" and heard "nothing"',
      notes: 'Tone analysis indicated at least three unspoken thoughts. Monitoring closely.',
      location: 'Living room',
      accused: 'partner',
    },
  ];

  const batch = writeBatch(db);
  for (const sample of samples) {
    const incidentId = makeDocId('inc');
    const isTruce = sample.category === 'truce';
    batch.set(doc(db, 'rooms', roomId, 'incidents', incidentId), {
      roomId,
      date: format(subDays(today, sample.daysAgo), 'yyyy-MM-dd'),
      category: sample.category,
      severity: sample.severity,
      title: clampString(sample.title, FIELD_LIMITS.incidentTitle),
      notes: clampString(sample.notes, FIELD_LIMITS.incidentNotes),
      location: clampString(sample.location, FIELD_LIMITS.incidentLocation),
      reportedByUid: user.uid,
      reportedByName: reporterName,
      accused: sample.accused,
      status: isTruce ? 'settled' : 'open',
      defenseNote: '',
      defenseByUid: '',
      defenseByName: '',
      peaceOffering: isTruce ? clampString(sample.offering || 'Good vibes', FIELD_LIMITS.peaceOffering) : '',
      settledByUid: isTruce ? user.uid : '',
      settledByName: isTruce ? reporterName : '',
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
  }

  try {
    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, `rooms/${roomId}/incidents`);
  }
}
