import React, { useState } from 'react';
import { LogOut, Mail } from 'lucide-react';
import { FIELD_LIMITS } from '../lib/constants';
import type { Invite } from '../types';

interface RoomSetupViewProps {
  userName: string;
  userEmail: string;
  incomingInvites: Invite[];
  inviteRoomHint?: string | null;
  onCreateRoom: (name: string, motto: string, nickname: string) => Promise<void>;
  onAcceptInvite: (invite: Invite) => Promise<void>;
  onDeclineInvite: (inviteId: string) => Promise<void>;
  onSignOut: () => Promise<void>;
}

export function RoomSetupView({
  userName,
  userEmail,
  incomingInvites,
  inviteRoomHint,
  onCreateRoom,
  onAcceptInvite,
  onDeclineInvite,
  onSignOut,
}: RoomSetupViewProps) {
  const [name, setName] = useState(`${userName.split(' ')[0]}'s Couple Room`);
  const [motto, setMotto] = useState('All arguments settled by iced coffee');
  const [nickname, setNickname] = useState('');
  const [creating, setCreating] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    setCreating(true);
    setError(null);
    try {
      await onCreateRoom(name, motto, nickname);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not create room.');
    } finally {
      setCreating(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#F7F7F5] text-[#16161A] flex flex-col">
      <header className="w-full max-w-5xl mx-auto px-5 h-16 flex items-center justify-between border-b border-[#E4E4E7]">
        <span className="font-display text-xl font-bold tracking-tight">TruceLog</span>
        <button
          type="button"
          onClick={onSignOut}
          className="min-h-[40px] px-3 rounded-xl text-xs font-medium text-[#5C5C66] hover:text-[#16161A] inline-flex items-center gap-1.5 cursor-pointer"
        >
          <LogOut className="w-3.5 h-3.5" aria-hidden="true" />
          Sign out
        </button>
      </header>

      <main className="flex-1 w-full max-w-2xl mx-auto px-5 py-10 sm:py-16 space-y-6">
        <div>
          <p className="text-sm text-[#5C5C66] mb-1">Welcome, {userName}</p>
          <h1 className="font-display text-3xl font-bold text-[#16161A]">
            {incomingInvites.length > 0 ? 'You have a room invite' : 'Create your shared room'}
          </h1>
          <p className="text-sm text-[#5C5C66] mt-1.5">
            Signed in with {userEmail}. Join an invitation below or start a brand-new shared calendar.
          </p>
        </div>

        {inviteRoomHint && incomingInvites.length === 0 && (
          <section className="bg-[#FFF1F2] border border-[#FECDD3] rounded-3xl p-5 space-y-1.5">
            <p className="text-sm font-semibold text-[#9F1239]">
              Waiting for an email invitation
            </p>
            <p className="text-xs text-[#9F1239]/90 leading-relaxed">
              You opened a shared room link, but no invite has been sent to{' '}
              <span className="font-semibold">{userEmail}</span> yet. Ask the room owner to type
              this exact email in their <strong>Room</strong> tab and click{' '}
              <strong>Send invite</strong> — the <strong>Accept &amp; join</strong> button will
              appear here live without needing to create a separate room.
            </p>
          </section>
        )}

        {incomingInvites.length > 0 && (
          <section className="bg-[#FFFBEB] border border-[#FDE68A] rounded-3xl p-5 space-y-3">
            <div className="flex items-center gap-2 text-sm font-semibold text-[#92400E]">
              <Mail className="w-4 h-4" aria-hidden="true" />
              Invitations sent to your email
            </div>
            {incomingInvites.map((inv) => (
              <div
                key={inv.id}
                className="bg-white border border-[#FDE68A] rounded-2xl p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
              >
                <div>
                  <p className="font-semibold text-[#16161A]">{inv.roomName}</p>
                  <p className="text-xs text-[#5C5C66]">Invited by {inv.inviterName}</p>
                </div>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => onDeclineInvite(inv.id)}
                    className="min-h-[42px] px-4 rounded-xl border border-[#E4E4E7] text-xs font-medium text-[#5C5C66] hover:bg-[#F7F7F5] cursor-pointer"
                  >
                    Decline
                  </button>
                  <button
                    type="button"
                    onClick={() => onAcceptInvite(inv)}
                    className="min-h-[42px] px-4 rounded-xl bg-[#16161A] text-white text-xs font-semibold hover:bg-[#2A2A32] cursor-pointer"
                  >
                    Accept &amp; join
                  </button>
                </div>
              </div>
            ))}
          </section>
        )}

        <form onSubmit={handleCreate} className="bg-white border border-[#E4E4E7] rounded-3xl p-6 sm:p-8 space-y-4">
          <h2 className="font-display text-xl font-bold text-[#16161A]">Start a new room</h2>
          <div>
            <label htmlFor="setup-room-name" className="block text-xs font-medium text-[#5C5C66] mb-1.5">
              Room name
            </label>
            <input
              id="setup-room-name"
              type="text"
              required
              maxLength={FIELD_LIMITS.roomName}
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="e.g. Angelo & Maria"
              className="w-full min-h-[46px] px-3.5 rounded-xl border border-[#E4E4E7] text-sm focus:outline-none focus:border-[#16161A]"
            />
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label htmlFor="setup-nickname" className="block text-xs font-medium text-[#5C5C66] mb-1.5">
                Your nickname (optional)
              </label>
              <input
                id="setup-nickname"
                type="text"
                maxLength={FIELD_LIMITS.nickname}
                value={nickname}
                onChange={(e) => setNickname(e.target.value)}
                placeholder="e.g. Chief Survivor"
                className="w-full min-h-[46px] px-3.5 rounded-xl border border-[#E4E4E7] text-sm focus:outline-none focus:border-[#16161A]"
              />
            </div>
            <div>
              <label htmlFor="setup-motto" className="block text-xs font-medium text-[#5C5C66] mb-1.5">
                House motto (optional)
              </label>
              <input
                id="setup-motto"
                type="text"
                maxLength={FIELD_LIMITS.roomMotto}
                value={motto}
                onChange={(e) => setMotto(e.target.value)}
                className="w-full min-h-[46px] px-3.5 rounded-xl border border-[#E4E4E7] text-sm focus:outline-none focus:border-[#16161A]"
              />
            </div>
          </div>

          {error && <p className="text-xs text-[#BE123C]">{error}</p>}

          <button
            type="submit"
            disabled={creating}
            className="w-full min-h-[48px] rounded-2xl bg-[#16161A] text-white text-sm font-semibold hover:bg-[#2A2A32] transition-colors disabled:opacity-60 cursor-pointer"
          >
            {creating ? 'Creating room...' : 'Create room & open calendar'}
          </button>
        </form>
      </main>
    </div>
  );
}
