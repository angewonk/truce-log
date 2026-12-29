import { useEffect, useMemo, useState } from 'react';
import { format } from 'date-fns';
import {
  collection,
  limit,
  onSnapshot,
  query,
  where,
} from 'firebase/firestore';
import {
  browserPopupRedirectResolver,
  getRedirectResult,
  onAuthStateChanged,
  signInWithPopup,
  signInWithRedirect,
  signOut,
  type User,
} from 'firebase/auth';
import {
  BarChart3,
  CalendarDays,
  ListChecks,
  Plus,
  Users,
} from 'lucide-react';
import { auth, db, googleProvider, handleFirestoreError, OperationType } from './lib/firebase';
import { computeRoomAnalytics, formatIncidentShareText } from './lib/analytics';
import {
  acceptInvite,
  createIncident,
  createRoom,
  declineInvite,
  deleteIncident,
  deleteRoom,
  fileDefenseStatement,
  removeRoomMember,
  revokeInvite,
  seedSampleIncidents,
  sendRoomInvite,
  settleIncidentCase,
  setVerdictReaction,
  syncUserProfile,
  updateIncidentDetails,
  updateMemberNickname,
  updateRoomMeta,
  type IncidentInput,
} from './lib/firestoreApi';
import type {
  AppTab,
  Incident,
  Invite,
  Reaction,
  Room,
  RoomMember,
  VerdictType,
} from './types';
import { LandingView } from './components/LandingView';
import { RoomSetupView } from './components/RoomSetupView';
import { CalendarView } from './components/CalendarView';
import { FeedView } from './components/FeedView';
import { StatsView } from './components/StatsView';
import { RoomView } from './components/RoomView';
import { LogIncidentSheet } from './components/LogIncidentSheet';
import { IncidentDetailSheet } from './components/IncidentDetailSheet';

const LAST_ROOM_STORAGE_KEY = 'trucelog_active_room';

const NAV_ITEMS: Array<{ id: AppTab; label: string; icon: typeof CalendarDays }> = [
  { id: 'calendar', label: 'Calendar', icon: CalendarDays },
  { id: 'feed', label: 'Incidents', icon: ListChecks },
  { id: 'stats', label: 'Stats', icon: BarChart3 },
  { id: 'room', label: 'Room', icon: Users },
];

export default function App() {
  const [authReady, setAuthReady] = useState(false);
  const [user, setUser] = useState<User | null>(null);
  const [signingIn, setSigningIn] = useState(false);
  const [authError, setAuthError] = useState<string | null>(null);
  const [offerRedirectSignIn, setOfferRedirectSignIn] = useState(false);

  const [roomsLoaded, setRoomsLoaded] = useState(false);
  const [rooms, setRooms] = useState<Room[]>([]);
  const [activeRoomId, setActiveRoomId] = useState<string | null>(() => {
    try {
      return localStorage.getItem(LAST_ROOM_STORAGE_KEY);
    } catch {
      return null;
    }
  });

  const [members, setMembers] = useState<RoomMember[]>([]);
  const [incidents, setIncidents] = useState<Incident[]>([]);
  const [reactions, setReactions] = useState<Reaction[]>([]);
  const [incomingInvites, setIncomingInvites] = useState<Invite[]>([]);
  const [sentInvites, setSentInvites] = useState<Invite[]>([]);

  const [activeTab, setActiveTab] = useState<AppTab>('calendar');
  const [selectedDate, setSelectedDate] = useState(() => format(new Date(), 'yyyy-MM-dd'));
  const [logSheetOpen, setLogSheetOpen] = useState(false);
  const [logDate, setLogDate] = useState(() => format(new Date(), 'yyyy-MM-dd'));
  const [editingIncident, setEditingIncident] = useState<Incident | null>(null);
  const [activeIncidentId, setActiveIncidentId] = useState<string | null>(null);
  const [seeding, setSeeding] = useState(false);
  const [toast, setToast] = useState<string | null>(null);

  const inviteRoomHint = useMemo(() => {
    try {
      return new URLSearchParams(window.location.search).get('room');
    } catch {
      return null;
    }
  }, []);

  const showToast = (msg: string) => {
    setToast(msg);
  };

  useEffect(() => {
    if (!toast) return;
    const t = window.setTimeout(() => setToast(null), 3200);
    return () => window.clearTimeout(t);
  }, [toast]);

  // Auth listener + redirect sign-in completion check
  useEffect(() => {
    getRedirectResult(auth, browserPopupRedirectResolver).catch(
      (error: { code?: string; message?: string }) => {
      const code = error?.code || '';
      if (code === 'auth/unauthorized-domain') {
        setAuthError(
          `This domain (${window.location.hostname}) is not authorized in Firebase Console → Authentication → Settings → Authorized domains.`
        );
      } else if (code && code !== 'auth/popup-closed-by-user') {
        setAuthError(`Sign-in could not finish (${code}). Please try again.`);
      }
    });

    const unsub = onAuthStateChanged(auth, (nextUser) => {
      setUser(nextUser);
      setAuthReady(true);
      if (nextUser) {
        syncUserProfile(nextUser).catch(() => {
          // Non-fatal profile sync warning already logged
        });
      } else {
        setRooms([]);
        setRoomsLoaded(false);
        setMembers([]);
        setIncidents([]);
        setReactions([]);
        setIncomingInvites([]);
        setSentInvites([]);
        setActiveIncidentId(null);
      }
    });
    return unsub;
  }, []);

  const uid = user?.uid ?? null;
  const userEmailLower = user?.email ? user.email.trim().toLowerCase() : null;
  const emailVerified = user?.emailVerified ?? false;

  // Listen to rooms where user is a member
  useEffect(() => {
    if (!authReady || !uid) return;
    const q = query(
      collection(db, 'rooms'),
      where('memberUids', 'array-contains', uid),
      limit(20)
    );
    const unsub = onSnapshot(
      q,
      (snap) => {
        const list: Room[] = snap.docs.map((d) => ({
          id: d.id,
          ...(d.data() as Omit<Room, 'id'>),
        }));
        setRooms(list);
        setRoomsLoaded(true);
        setActiveRoomId((prev) => {
          if (prev && list.some((r) => r.id === prev)) return prev;
          return list[0]?.id ?? null;
        });
      },
      (error) => {
        handleFirestoreError(error, OperationType.LIST, 'rooms');
      }
    );
    return unsub;
  }, [authReady, uid]);

  // Persist selected room choice locally
  useEffect(() => {
    if (!activeRoomId) return;
    try {
      localStorage.setItem(LAST_ROOM_STORAGE_KEY, activeRoomId);
    } catch {
      // ignore storage errors
    }
  }, [activeRoomId]);

  // Listen to incoming invites matching verified email
  useEffect(() => {
    if (!authReady || !uid || !userEmailLower || !emailVerified) return;
    const q = query(
      collection(db, 'invites'),
      where('inviteeEmail', '==', userEmailLower),
      limit(30)
    );
    const unsub = onSnapshot(
      q,
      (snap) => {
        const list: Invite[] = snap.docs
          .map((d) => ({ id: d.id, ...(d.data() as Omit<Invite, 'id'>) }))
          .filter((inv) => inv.status === 'pending');
        setIncomingInvites(list);
      },
      (error) => {
        handleFirestoreError(error, OperationType.LIST, 'invites');
      }
    );
    return unsub;
  }, [authReady, uid, userEmailLower, emailVerified]);

  // Listen to invites created by this user
  useEffect(() => {
    if (!authReady || !uid) return;
    const q = query(
      collection(db, 'invites'),
      where('inviterUid', '==', uid),
      limit(50)
    );
    const unsub = onSnapshot(
      q,
      (snap) => {
        const list: Invite[] = snap.docs.map((d) => ({
          id: d.id,
          ...(d.data() as Omit<Invite, 'id'>),
        }));
        setSentInvites(list);
      },
      (error) => {
        handleFirestoreError(error, OperationType.LIST, 'invites');
      }
    );
    return unsub;
  }, [authReady, uid]);

  // Listen to active room members, incidents, and reactions
  useEffect(() => {
    if (!authReady || !uid || !activeRoomId) {
      setMembers([]);
      setIncidents([]);
      setReactions([]);
      return;
    }

    const roomExists = rooms.some((r) => r.id === activeRoomId);
    if (!roomExists) return;

    const unsubMembers = onSnapshot(
      query(collection(db, 'rooms', activeRoomId, 'members'), limit(10)),
      (snap) => {
        setMembers(
          snap.docs.map((d) => ({
            ...(d.data() as RoomMember),
            uid: d.id,
          }))
        );
      },
      (error) => {
        handleFirestoreError(error, OperationType.LIST, `rooms/${activeRoomId}/members`);
      }
    );

    const unsubIncidents = onSnapshot(
      query(collection(db, 'rooms', activeRoomId, 'incidents'), limit(200)),
      (snap) => {
        const list: Incident[] = snap.docs
          .map((d) => ({ id: d.id, ...(d.data() as Omit<Incident, 'id'>) }))
          .sort((a, b) => {
            const cmp = b.date.localeCompare(a.date);
            if (cmp !== 0) return cmp;
            const tA = a.createdAt?.toMillis?.() ?? 0;
            const tB = b.createdAt?.toMillis?.() ?? 0;
            return tB - tA;
          });
        setIncidents(list);
      },
      (error) => {
        handleFirestoreError(error, OperationType.LIST, `rooms/${activeRoomId}/incidents`);
      }
    );

    const unsubReactions = onSnapshot(
      query(collection(db, 'rooms', activeRoomId, 'reactions'), limit(200)),
      (snap) => {
        setReactions(
          snap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<Reaction, 'id'>) }))
        );
      },
      (error) => {
        handleFirestoreError(error, OperationType.LIST, `rooms/${activeRoomId}/reactions`);
      }
    );

    return () => {
      unsubMembers();
      unsubIncidents();
      unsubReactions();
    };
  }, [authReady, uid, activeRoomId, rooms]);

  const activeRoom = useMemo(
    () => rooms.find((r) => r.id === activeRoomId) ?? null,
    [rooms, activeRoomId]
  );

  const myMember = useMemo(
    () => members.find((m) => m.uid === uid) ?? null,
    [members, uid]
  );

  const actorName =
    myMember?.nickname?.trim() ||
    myMember?.displayName ||
    user?.displayName ||
    user?.email?.split('@')[0] ||
    'Player';

  const analytics = useMemo(() => computeRoomAnalytics(incidents), [incidents]);

  const activeIncident = useMemo(
    () => incidents.find((i) => i.id === activeIncidentId) ?? null,
    [incidents, activeIncidentId]
  );

  const handleSignIn = async () => {
    const isInIframe = (() => {
      try {
        return window.self !== window.top;
      } catch {
        return true;
      }
    })();

    const isMobileOrSafari = (() => {
      const ua = navigator.userAgent || '';
      const isMobile = /iPhone|iPad|iPod|Android|Mobile/i.test(ua);
      const isSafari = /Safari/i.test(ua) && !/Chrome|Chromium|CriOS|FxiOS|EdgiOS/i.test(ua);
      return isMobile || isSafari;
    })();

    // On real mobile browsers and Safari (outside an embedded preview frame), use same-tab
    // redirect sign-in directly so no new tab or popup window opens.
    if (!isInIframe && isMobileOrSafari) {
      const redirectPromise = signInWithRedirect(
        auth,
        googleProvider,
        browserPopupRedirectResolver
      );
      setSigningIn(true);
      setAuthError(null);
      setOfferRedirectSignIn(false);
      try {
        await redirectPromise;
      } catch (error) {
        const code = (error as { code?: string })?.code || '';
        setAuthError(
          code === 'auth/unauthorized-domain'
            ? `Add "${window.location.hostname}" under Firebase Console → Authentication → Settings → Authorized domains to sign in here.`
            : `Could not start Google sign-in${code ? ` (${code})` : ''}. Please try again.`
        );
        setSigningIn(false);
      }
      return;
    }

    // Invoke signInWithPopup immediately inside the click gesture before any state updates
    // so browsers keep the trusted user-activation token (and because Google blocks in-iframe login).
    const popupPromise = signInWithPopup(auth, googleProvider, browserPopupRedirectResolver);
    setSigningIn(true);
    setAuthError(null);
    setOfferRedirectSignIn(false);

    try {
      await popupPromise;
    } catch (error) {
      const errObj = error as { code?: string; message?: string };
      const code = errObj?.code || '';

      if (code === 'auth/popup-closed-by-user' || code === 'auth/cancelled-popup-request') {
        return;
      }
      if (code === 'auth/unauthorized-domain') {
        setAuthError(
          `Add "${window.location.hostname}" under Firebase Console → Authentication → Settings → Authorized domains to sign in here.`
        );
        return;
      }
      if (
        code === 'auth/popup-blocked' ||
        code === 'auth/operation-not-supported-in-this-environment'
      ) {
        if (!isInIframe) {
          // Automatically fall back to redirect sign-in on top-level windows (Safari, iOS, etc.)
          try {
            await signInWithRedirect(auth, googleProvider, browserPopupRedirectResolver);
            return;
          } catch (redirectError) {
            const rCode = (redirectError as { code?: string })?.code || '';
            setOfferRedirectSignIn(true);
            setAuthError(
              rCode === 'auth/unauthorized-domain'
                ? `Add "${window.location.hostname}" to Firebase Authorized domains first.`
                : `Sign-in was blocked by your browser${rCode ? ` (${rCode})` : ''}. Try opening in Chrome or using redirect sign-in below.`
            );
            return;
          }
        }
        setAuthError(
          'Your browser blocked the sign-in window inside this preview frame. Open the app in its own tab to sign in seamlessly.'
        );
        return;
      }
      if (code === 'auth/network-request-failed') {
        setAuthError('Network error during sign-in. Check your connection or content blockers and try again.');
        return;
      }
      if (!isInIframe) {
        setOfferRedirectSignIn(true);
      }
      setAuthError(
        code
          ? `Could not sign in with Google (${code}). Try again or use redirect sign-in.`
          : 'Could not complete Google sign-in. Try again or use redirect sign-in.'
      );
    } finally {
      setSigningIn(false);
    }
  };

  const handleRedirectSignIn = async () => {
    const redirectPromise = signInWithRedirect(auth, googleProvider, browserPopupRedirectResolver);
    setSigningIn(true);
    setAuthError(null);
    try {
      await redirectPromise;
    } catch (error) {
      const code = (error as { code?: string })?.code || '';
      setAuthError(
        code === 'auth/unauthorized-domain'
          ? `Add "${window.location.hostname}" to Firebase Authorized domains first.`
          : `Redirect sign-in failed${code ? ` (${code})` : ''}.`
      );
      setSigningIn(false);
    }
  };

  const handleSignOut = async () => {
    await signOut(auth);
    setActiveTab('calendar');
  };

  const handleCopyText = async (text: string, successMessage: string) => {
    try {
      await navigator.clipboard.writeText(text);
      showToast(successMessage);
    } catch {
      showToast('Copy unavailable in this browser.');
    }
  };

  const handleCopyInviteLink = () => {
    if (!activeRoom) return;
    const url = `${window.location.origin}${window.location.pathname}?room=${encodeURIComponent(
      activeRoom.id
    )}`;
    handleCopyText(url, 'Invite link copied');
  };

  const handleShareIncident = (incident: Incident) => {
    if (!activeRoom) return;
    const text = formatIncidentShareText(incident, activeRoom.name);
    if (navigator.share) {
      navigator
        .share({ title: `TruceLog · ${incident.title}`, text })
        .catch(() => handleCopyText(text, 'Incident summary copied'));
      return;
    }
    handleCopyText(text, 'Incident summary copied');
  };

  const handleShareRecap = () => {
    if (!activeRoom) return;
    const lines = [
      `TruceLog Recap · ${activeRoom.name}`,
      `14-day threat level: ${analytics.threatLevel.label} (index ${analytics.threatLevel.score})`,
      `Peace streak: ${analytics.currentPeaceStreak} day(s) (record: ${analytics.longestPeaceStreak})`,
      `Annoyed: ${analytics.counts.annoy} · Fights: ${analytics.counts.fight} · Kill attempts: ${analytics.counts.kill} · Truces: ${analytics.counts.truce}`,
    ];
    if (analytics.peakChaosDay) {
      lines.push(`Peak chaos day: ${analytics.peakChaosDay}`);
    }
    handleCopyText(lines.join('\n'), 'Recap copied to clipboard');
  };

  const handleCreateRoom = async (name: string, motto: string, nickname: string) => {
    if (!user) return;
    const newId = await createRoom(user, name, motto, nickname);
    setActiveRoomId(newId);
    setActiveTab('calendar');
    showToast('Room created');
  };

  const handleAcceptInvite = async (invite: Invite) => {
    if (!user) return;
    await acceptInvite(user, invite.id, invite.roomId);
    setActiveRoomId(invite.roomId);
    setActiveTab('calendar');
    showToast(`Joined ${invite.roomName}`);
  };

  const handleDeclineInvite = async (inviteId: string) => {
    if (!user) return;
    await declineInvite(user, inviteId);
    showToast('Invitation declined');
  };

  const handleSaveIncident = async (input: IncidentInput, editingId?: string) => {
    if (!user || !activeRoom) return;
    if (editingId) {
      await updateIncidentDetails(activeRoom.id, editingId, input);
      showToast('Entry updated');
    } else {
      await createIncident(user, actorName, activeRoom.id, input);
      setSelectedDate(input.date);
      showToast(input.category === 'truce' ? 'Truce logged' : 'Incident logged');
    }
    setEditingIncident(null);
  };

  const handleSeedSamples = async () => {
    if (!user || !activeRoom) return;
    setSeeding(true);
    try {
      await seedSampleIncidents(user, actorName, activeRoom.id);
      showToast('Added 5 sample moments');
    } finally {
      setSeeding(false);
    }
  };

  if (!authReady) {
    return (
      <div className="min-h-screen bg-[#F7F7F5] flex items-center justify-center">
        <div className="text-center">
          <p className="font-display text-2xl font-bold text-[#16161A] mb-2">TruceLog</p>
          <p className="text-sm text-[#5C5C66]">Loading your calendar...</p>
        </div>
      </div>
    );
  }

  if (!user) {
    return (
      <LandingView
        onSignIn={handleSignIn}
        onRedirectSignIn={offerRedirectSignIn ? handleRedirectSignIn : undefined}
        signingIn={signingIn}
        authError={authError}
        inviteRoomHint={inviteRoomHint}
      />
    );
  }

  if (!roomsLoaded) {
    return (
      <div className="min-h-screen bg-[#F7F7F5] flex items-center justify-center">
        <div className="text-center">
          <p className="font-display text-2xl font-bold text-[#16161A] mb-2">TruceLog</p>
          <p className="text-sm text-[#5C5C66]">Syncing your rooms...</p>
        </div>
      </div>
    );
  }

  if (!activeRoom) {
    return (
      <RoomSetupView
        userName={user.displayName || user.email?.split('@')[0] || 'there'}
        userEmail={user.email || ''}
        incomingInvites={incomingInvites}
        inviteRoomHint={inviteRoomHint}
        onCreateRoom={handleCreateRoom}
        onAcceptInvite={handleAcceptInvite}
        onDeclineInvite={handleDeclineInvite}
        onSignOut={handleSignOut}
      />
    );
  }

  return (
    <div className="min-h-screen bg-[#F7F7F5] text-[#16161A] flex flex-col">
      {/* Desktop Header (Top Bar Contract: 1-line brand, 4 nav links, 1 primary action) */}
      <header className="sticky top-0 z-30 bg-[#F7F7F5]/92 backdrop-blur-md border-b border-[#E4E4E7]">
        <div className="w-full max-w-7xl mx-auto px-4 sm:px-8 h-14 md:h-16 flex items-center justify-between gap-8">
          <button
            type="button"
            onClick={() => setActiveTab('calendar')}
            className="font-display text-lg md:text-xl font-bold tracking-tight text-[#16161A] whitespace-nowrap shrink-0 cursor-pointer"
          >
            TruceLog
          </button>

          <nav className="hidden md:flex items-center gap-7 text-sm font-medium" aria-label="Main navigation">
            {NAV_ITEMS.map((item) => {
              const active = activeTab === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setActiveTab(item.id)}
                  className={`relative py-1 whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
                    active ? 'text-[#16161A]' : 'text-[#5C5C66] hover:text-[#16161A]'
                  }`}
                >
                  {item.label}
                  {item.id === 'room' && incomingInvites.length > 0 && (
                    <span className="ml-1 font-mono tabular-nums text-xs text-[#BE123C]">
                      ({incomingInvites.length})
                    </span>
                  )}
                  {active && (
                    <span className="absolute left-0 right-0 -bottom-0.5 h-[2px] bg-[#16161A] rounded-full" />
                  )}
                </button>
              );
            })}
          </nav>

          <button
            type="button"
            onClick={() => {
              setEditingIncident(null);
              setLogDate(selectedDate);
              setLogSheetOpen(true);
            }}
            className="min-h-[40px] px-4 rounded-xl bg-[#16161A] text-white text-xs sm:text-sm font-semibold hover:bg-[#2A2A32] active:scale-[0.98] transition-all inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 cursor-pointer"
          >
            <Plus className="w-4 h-4" aria-hidden="true" />
            <span>Log incident</span>
          </button>
        </div>
      </header>

      {/* Main Content */}
      <main className="flex-1 w-full max-w-7xl mx-auto px-4 sm:px-8 pt-5 pb-24 md:py-8">
        {/* Room context subheader (below header, outside Top Bar Contract) */}
        <div className="mb-5 flex flex-col sm:flex-row sm:items-baseline justify-between gap-2">
          <div className="min-w-0">
            <h1 className="font-display text-2xl sm:text-3xl font-bold tracking-tight text-[#16161A] truncate">
              {activeRoom.name}
            </h1>
            {activeRoom.motto && (
              <p className="text-sm text-[#5C5C66] truncate">{activeRoom.motto}</p>
            )}
          </div>
          <p className="text-xs text-[#5C5C66] shrink-0">
            {members.length} member{members.length === 1 ? '' : 's'}
            <span aria-hidden="true"> · </span>
            <span className="font-mono tabular-nums">{incidents.length}</span> logged
          </p>
        </div>

        {incomingInvites.length > 0 && activeTab !== 'room' && (
          <div className="mb-5 p-4 rounded-2xl bg-[#FFFBEB] border border-[#FDE68A] flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-sm">
            <div className="min-w-0">
              <p className="font-semibold text-[#92400E] truncate">
                {incomingInvites[0].inviterName} invited you to {incomingInvites[0].roomName}
              </p>
              {incomingInvites.length > 1 && (
                <p className="text-xs text-[#B45309] mt-0.5">
                  +{incomingInvites.length - 1} more pending invitation
                  {incomingInvites.length - 1 === 1 ? '' : 's'} in Room tab
                </p>
              )}
            </div>
            <div className="flex items-center gap-2 shrink-0">
              <button
                type="button"
                onClick={() => handleDeclineInvite(incomingInvites[0].id)}
                className="min-h-[38px] px-3 rounded-xl border border-[#FCD34D] bg-white text-xs font-medium text-[#92400E] hover:bg-[#FEF3C7] whitespace-nowrap cursor-pointer"
              >
                Decline
              </button>
              <button
                type="button"
                onClick={() => handleAcceptInvite(incomingInvites[0])}
                className="min-h-[38px] px-4 rounded-xl bg-[#16161A] text-white text-xs font-semibold hover:bg-[#2A2A32] whitespace-nowrap cursor-pointer"
              >
                Accept &amp; join
              </button>
            </div>
          </div>
        )}

        {activeTab === 'calendar' && (
          <CalendarView
            incidents={incidents}
            reactions={reactions}
            selectedDate={selectedDate}
            onSelectDate={setSelectedDate}
            onOpenNewLog={(dateStr) => {
              setEditingIncident(null);
              setLogDate(dateStr);
              setLogSheetOpen(true);
            }}
            onSelectIncident={(item) => setActiveIncidentId(item.id)}
            onSeedSamples={handleSeedSamples}
            seeding={seeding}
            currentPeaceStreak={analytics.currentPeaceStreak}
            threatLabel={analytics.threatLevel.label}
            threatScore={analytics.threatLevel.score}
            threatTextClass={analytics.threatLevel.textClass}
            threatBgClass={analytics.threatLevel.bgClass}
          />
        )}

        {activeTab === 'feed' && (
          <FeedView
            incidents={incidents}
            reactions={reactions}
            onSelectIncident={(item) => setActiveIncidentId(item.id)}
            onOpenNewLog={() => {
              setEditingIncident(null);
              setLogDate(selectedDate);
              setLogSheetOpen(true);
            }}
          />
        )}

        {activeTab === 'stats' && (
          <StatsView
            analytics={analytics}
            roomName={activeRoom.name}
            onSelectIncident={(item) => setActiveIncidentId(item.id)}
            onShareRecap={handleShareRecap}
          />
        )}

        {activeTab === 'room' && (
          <RoomView
            key={activeRoom.id}
            rooms={rooms}
            activeRoom={activeRoom}
            members={members}
            sentInvites={sentInvites}
            incomingInvites={incomingInvites}
            currentUid={user.uid}
            currentEmail={user.email || ''}
            onSelectRoom={(id) => setActiveRoomId(id)}
            onCreateRoom={handleCreateRoom}
            onUpdateRoom={async (name, motto) => {
              await updateRoomMeta(activeRoom.id, name, motto);
              showToast('Room updated');
            }}
            onUpdateNickname={async (nick) => {
              await updateMemberNickname(activeRoom.id, user, nick);
              showToast('Nickname saved');
            }}
            onSendInvite={async (email) => {
              await sendRoomInvite(user, activeRoom.id, activeRoom.name, email);
            }}
            onRevokeInvite={async (invId) => {
              await revokeInvite(invId);
              showToast('Invite revoked');
            }}
            onAcceptInvite={handleAcceptInvite}
            onDeclineInvite={handleDeclineInvite}
            onRemoveMember={async (targetUid) => {
              await removeRoomMember(activeRoom.id, targetUid);
              showToast(targetUid === user.uid ? 'Left room' : 'Member removed');
            }}
            onDeleteRoom={async () => {
              await deleteRoom(activeRoom.id);
              showToast('Room deleted');
            }}
            onCopyInviteLink={handleCopyInviteLink}
            onSignOut={handleSignOut}
          />
        )}
      </main>

      {/* Mobile Bottom Tab Bar (Thumb-zone navigation, h-16, total sticky height 120px < 15%) */}
      <nav
        className="md:hidden fixed bottom-0 left-0 right-0 z-40 bg-white/95 backdrop-blur-md border-t border-[#E4E4E7] pb-safe"
        aria-label="Mobile navigation"
      >
        <div className="grid grid-cols-4 h-16 items-center">
          {NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            const active = activeTab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => setActiveTab(item.id)}
                className={`min-h-[48px] flex flex-col items-center justify-center gap-0.5 transition-colors cursor-pointer ${
                  active ? 'text-[#16161A]' : 'text-[#71717A]'
                }`}
              >
                <Icon className="w-5 h-5" strokeWidth={active ? 2.4 : 1.8} aria-hidden="true" />
                <span className="text-[11px] font-medium leading-none">{item.label}</span>
              </button>
            );
          })}
        </div>
      </nav>

      {/* Sheets */}
      <LogIncidentSheet
        open={logSheetOpen}
        initialDate={logDate}
        editingIncident={editingIncident}
        onClose={() => {
          setLogSheetOpen(false);
          setEditingIncident(null);
        }}
        onSubmit={handleSaveIncident}
      />

      <IncidentDetailSheet
        incident={activeIncident}
        reactions={reactions}
        currentUid={user.uid}
        isRoomOwner={activeRoom.ownerId === user.uid}
        onClose={() => setActiveIncidentId(null)}
        onEdit={(inc) => {
          setActiveIncidentId(null);
          setEditingIncident(inc);
          setLogDate(inc.date);
          setLogSheetOpen(true);
        }}
        onDelete={async (incidentId) => {
          await deleteIncident(activeRoom.id, incidentId);
          showToast('Entry deleted');
        }}
        onFileDefense={async (incidentId, note, markDisputed) => {
          await fileDefenseStatement(user, actorName, activeRoom.id, incidentId, note, markDisputed);
          showToast('Defense statement filed');
        }}
        onSettle={async (incidentId, offering) => {
          await settleIncidentCase(user, actorName, activeRoom.id, incidentId, offering);
          showToast('Truce accepted');
        }}
        onReact={async (incidentId: string, verdict: VerdictType, isRemoving: boolean) => {
          await setVerdictReaction(user, activeRoom.id, incidentId, verdict, isRemoving);
        }}
        onShare={handleShareIncident}
      />

      {/* Transient toast */}
      {toast && (
        <div
          role="status"
          className="fixed bottom-20 md:bottom-6 left-1/2 -translate-x-1/2 z-50 px-4 py-2.5 rounded-xl bg-[#16161A] text-white text-xs font-medium shadow-lg whitespace-nowrap"
        >
          {toast}
        </div>
      )}
    </div>
  );
}
