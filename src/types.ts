import { Timestamp } from 'firebase/firestore';

export type IncidentCategory = 'annoy' | 'fight' | 'kill' | 'truce';
export type IncidentStatus = 'open' | 'disputed' | 'settled';
export type AccusedTarget = 'partner' | 'self' | 'both';
export type VerdictType = 'guilty' | 'petty' | 'worth_it' | 'forgiven' | 'drama';
export type InviteStatus = 'pending' | 'accepted' | 'declined' | 'revoked';
export type AppTab = 'calendar' | 'feed' | 'stats' | 'room';

export interface UserProfile {
  uid: string;
  email: string;
  displayName: string;
  photoURL: string;
  updatedAt?: Timestamp | null;
}

export interface Room {
  id: string;
  name: string;
  motto: string;
  ownerId: string;
  ownerName: string;
  memberUids: string[];
  joinInviteId: string;
  createdAt?: Timestamp | null;
  updatedAt?: Timestamp | null;
}

export interface RoomMember {
  uid: string;
  displayName: string;
  nickname: string;
  role: 'owner' | 'partner';
  photoURL: string;
  joinedAt?: Timestamp | null;
  updatedAt?: Timestamp | null;
}

export interface Incident {
  id: string;
  roomId: string;
  date: string; // YYYY-MM-DD
  category: IncidentCategory;
  severity: number; // 1..5
  title: string;
  notes: string;
  location: string;
  reportedByUid: string;
  reportedByName: string;
  accused: AccusedTarget;
  status: IncidentStatus;
  defenseNote: string;
  defenseByUid: string;
  defenseByName: string;
  peaceOffering: string;
  settledByUid: string;
  settledByName: string;
  createdAt?: Timestamp | null;
  updatedAt?: Timestamp | null;
}

export interface Reaction {
  id: string;
  roomId: string;
  incidentId: string;
  uid: string;
  verdict: VerdictType;
  updatedAt?: Timestamp | null;
}

export interface Invite {
  id: string;
  roomId: string;
  roomName: string;
  inviterUid: string;
  inviterName: string;
  inviteeEmail: string;
  inviteeUid: string;
  status: InviteStatus;
  createdAt?: Timestamp | null;
  updatedAt?: Timestamp | null;
}
