import React, { useState } from 'react';
import { Check, Copy, LogOut, Mail, Plus, Trash2, UserMinus } from 'lucide-react';
import { FIELD_LIMITS } from '../lib/constants';
import type { Invite, Room, RoomMember } from '../types';

interface RoomViewProps {
  rooms: Room[];
  activeRoom: Room;
  members: RoomMember[];
  sentInvites: Invite[];
  incomingInvites: Invite[];
  currentUid: string;
  currentEmail: string;
  onSelectRoom: (roomId: string) => void;
  onCreateRoom: (name: string, motto: string, nickname: string) => Promise<void>;
  onUpdateRoom: (name: string, motto: string) => Promise<void>;
  onUpdateNickname: (nickname: string) => Promise<void>;
  onSendInvite: (email: string) => Promise<void>;
  onRevokeInvite: (inviteId: string) => Promise<void>;
  onAcceptInvite: (invite: Invite) => Promise<void>;
  onDeclineInvite: (inviteId: string) => Promise<void>;
  onRemoveMember: (uid: string) => Promise<void>;
  onDeleteRoom: () => Promise<void>;
  onCopyInviteLink: () => void;
  onSignOut: () => Promise<void>;
}

export function RoomView({
  rooms,
  activeRoom,
  members,
  sentInvites,
  incomingInvites,
  currentUid,
  currentEmail,
  onSelectRoom,
  onCreateRoom,
  onUpdateRoom,
  onUpdateNickname,
  onSendInvite,
  onRevokeInvite,
  onAcceptInvite,
  onDeclineInvite,
  onRemoveMember,
  onDeleteRoom,
  onCopyInviteLink,
  onSignOut,
}: RoomViewProps) {
  const isOwner = activeRoom.ownerId === currentUid;
  const myMember = members.find((m) => m.uid === currentUid);

  const [inviteEmail, setInviteEmail] = useState('');
  const [inviteBusy, setInviteBusy] = useState(false);
  const [inviteFeedback, setInviteFeedback] = useState<string | null>(null);
  const [inviteError, setInviteError] = useState<string | null>(null);

  const [roomName, setRoomName] = useState(activeRoom.name);
  const [roomMotto, setRoomMotto] = useState(activeRoom.motto);
  const [nickname, setNickname] = useState(myMember?.nickname || '');
  const [savingMeta, setSavingMeta] = useState(false);
  const [savingNick, setSavingNick] = useState(false);

  const [showCreateRoom, setShowCreateRoom] = useState(false);
  const [newRoomName, setNewRoomName] = useState('');
  const [newRoomMotto, setNewRoomMotto] = useState('');
  const [newRoomNick, setNewRoomNick] = useState('');
  const [creatingRoom, setCreatingRoom] = useState(false);

  const [confirmDeleteRoom, setConfirmDeleteRoom] = useState(false);

  const roomInvites = sentInvites.filter((inv) => inv.roomId === activeRoom.id);

  const handleInviteSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setInviteBusy(true);
    setInviteError(null);
    setInviteFeedback(null);
    try {
      await onSendInvite(inviteEmail);
      setInviteFeedback(`Invite ready for ${inviteEmail.trim().toLowerCase()}. Share the app link so they can sign in with Google and accept.`);
      setInviteEmail('');
    } catch (err) {
      setInviteError(err instanceof Error ? err.message : 'Could not send invite.');
    } finally {
      setInviteBusy(false);
    }
  };

  const handleCreateSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setCreatingRoom(true);
    try {
      await onCreateRoom(newRoomName, newRoomMotto, newRoomNick);
      setNewRoomName('');
      setNewRoomMotto('');
      setNewRoomNick('');
      setShowCreateRoom(false);
    } finally {
      setCreatingRoom(false);
    }
  };

  return (
    <div className="space-y-6 fade-enter max-w-4xl">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="font-display text-2xl font-bold text-[#16161A]">Room &amp; invites</h2>
          <p className="text-sm text-[#5C5C66]">
            Signed in as {currentEmail}
          </p>
        </div>
        <button
          type="button"
          onClick={onSignOut}
          className="min-h-[42px] px-4 rounded-xl border border-[#E4E4E7] bg-white text-sm font-medium text-[#16161A] hover:bg-[#F4F4F5] transition-colors inline-flex items-center justify-center gap-2 whitespace-nowrap cursor-pointer"
        >
          <LogOut className="w-4 h-4" aria-hidden="true" />
          Sign out
        </button>
      </div>

      {/* Incoming invitations */}
      {incomingInvites.length > 0 && (
        <section className="bg-[#FFFBEB] border border-[#FDE68A] rounded-3xl p-5 sm:p-6 space-y-3">
          <h3 className="font-display text-lg font-bold text-[#92400E]">
            Pending invitations for you
          </h3>
          <div className="space-y-2.5">
            {incomingInvites.map((inv) => (
              <div
                key={inv.id}
                className="bg-white border border-[#FDE68A] rounded-2xl p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
              >
                <div>
                  <p className="font-semibold text-sm text-[#16161A]">{inv.roomName}</p>
                  <p className="text-xs text-[#5C5C66]">Invited by {inv.inviterName}</p>
                </div>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => onDeclineInvite(inv.id)}
                    className="min-h-[40px] px-3.5 rounded-xl border border-[#E4E4E7] text-xs font-medium text-[#5C5C66] hover:bg-[#F7F7F5] cursor-pointer"
                  >
                    Decline
                  </button>
                  <button
                    type="button"
                    onClick={() => onAcceptInvite(inv)}
                    className="min-h-[40px] px-4 rounded-xl bg-[#16161A] text-white text-xs font-semibold hover:bg-[#2A2A32] cursor-pointer"
                  >
                    Accept &amp; join
                  </button>
                </div>
              </div>
            ))}
          </div>
        </section>
      )}

      {/* Invite Partner Card */}
      <section className="bg-white border border-[#E4E4E7] rounded-3xl p-5 sm:p-6 space-y-5">
        <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-3">
          <div>
            <h3 className="font-display text-lg font-bold text-[#16161A]">
              Invite your partner by email
            </h3>
            <p className="text-sm text-[#5C5C66] mt-0.5">
              Enter their exact Gmail address and click <strong>Send invite</strong> first — the link alone does not add them to this room.
            </p>
          </div>
          <button
            type="button"
            onClick={onCopyInviteLink}
            className="min-h-[40px] px-3.5 rounded-xl border border-[#E4E4E7] text-xs font-medium text-[#16161A] hover:bg-[#F7F7F5] inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 cursor-pointer"
          >
            <Copy className="w-3.5 h-3.5" aria-hidden="true" />
            Copy invite link
          </button>
        </div>

        {isOwner ? (
          <form onSubmit={handleInviteSubmit} className="flex flex-col sm:flex-row gap-2.5">
            <div className="relative flex-1">
              <Mail
                className="w-4 h-4 text-[#71717A] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none"
                aria-hidden="true"
              />
              <input
                type="email"
                required
                maxLength={FIELD_LIMITS.email}
                value={inviteEmail}
                onChange={(e) => setInviteEmail(e.target.value)}
                placeholder="her-email@gmail.com"
                className="w-full min-h-[46px] pl-10 pr-4 rounded-xl border border-[#E4E4E7] text-sm text-[#16161A] placeholder:text-[#A1A1AA] focus:outline-none focus:border-[#16161A]"
              />
            </div>
            <button
              type="submit"
              disabled={inviteBusy || members.length >= 4}
              className="min-h-[46px] px-5 rounded-xl bg-[#16161A] text-white text-sm font-semibold hover:bg-[#2A2A32] transition-colors whitespace-nowrap disabled:opacity-50 cursor-pointer"
            >
              {inviteBusy ? 'Sending...' : 'Send invite'}
            </button>
          </form>
        ) : (
          <p className="text-xs text-[#5C5C66] bg-[#F7F7F5] p-3 rounded-xl">
            Only the room owner can send new email invitations.
          </p>
        )}

        {inviteFeedback && (
          <p className="text-xs text-[#047857] flex items-center gap-1.5">
            <Check className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
            {inviteFeedback}
          </p>
        )}
        {inviteError && <p className="text-xs text-[#BE123C]">{inviteError}</p>}

        {isOwner && roomInvites.length > 0 && (
          <div className="pt-4 border-t border-[#F0F0F2]">
            <p className="text-xs font-medium text-[#5C5C66] mb-2">Invitation history</p>
            <ul className="divide-y divide-[#F0F0F2]">
              {roomInvites.map((inv) => (
                <li key={inv.id} className="py-2.5 flex items-center justify-between gap-3 text-sm">
                  <div className="min-w-0">
                    <p className="text-[#16161A] truncate">{inv.inviteeEmail}</p>
                    <p className="text-xs text-[#5C5C66] capitalize">{inv.status}</p>
                  </div>
                  {inv.status === 'pending' && (
                    <button
                      type="button"
                      onClick={() => onRevokeInvite(inv.id)}
                      className="min-h-[36px] px-3 rounded-lg text-xs font-medium text-[#BE123C] hover:bg-[#FFF1F2] cursor-pointer"
                    >
                      Revoke
                    </button>
                  )}
                </li>
              ))}
            </ul>
          </div>
        )}
      </section>

      {/* Members */}
      <section className="bg-white border border-[#E4E4E7] rounded-3xl p-5 sm:p-6 space-y-4">
        <div className="flex items-center justify-between gap-2">
          <h3 className="font-display text-lg font-bold text-[#16161A]">
            Members ({members.length}/4)
          </h3>
        </div>
        <ul className="divide-y divide-[#F0F0F2]">
          {members.map((member) => {
            const isSelf = member.uid === currentUid;
            const initial = (member.nickname || member.displayName || 'P').charAt(0).toUpperCase();
            return (
              <li key={member.uid} className="py-3 flex items-center justify-between gap-3">
                <div className="flex items-center gap-3 min-w-0">
                  {member.photoURL ? (
                    <img
                      src={member.photoURL}
                      alt={member.displayName}
                      referrerPolicy="no-referrer"
                      className="w-10 h-10 rounded-full object-cover shrink-0 bg-[#F4F4F5]"
                    />
                  ) : (
                    <div className="w-10 h-10 rounded-full bg-[#16161A] text-white text-sm font-semibold flex items-center justify-center shrink-0">
                      {initial}
                    </div>
                  )}
                  <div className="min-w-0">
                    <p className="text-sm font-semibold text-[#16161A] truncate">
                      {member.nickname ? `${member.nickname} (${member.displayName})` : member.displayName}
                    </p>
                    <p className="text-xs text-[#5C5C66] capitalize">
                      {member.role}
                      {isSelf ? ' · You' : ''}
                    </p>
                  </div>
                </div>

                {((isOwner && !isSelf) || (!isOwner && isSelf)) && (
                  <button
                    type="button"
                    onClick={() => onRemoveMember(member.uid)}
                    className="min-h-[38px] px-3 rounded-xl text-xs font-medium text-[#BE123C] hover:bg-[#FFF1F2] inline-flex items-center gap-1.5 cursor-pointer"
                  >
                    <UserMinus className="w-3.5 h-3.5" aria-hidden="true" />
                    {isSelf ? 'Leave' : 'Remove'}
                  </button>
                )}
              </li>
            );
          })}
        </ul>

        <div className="pt-4 border-t border-[#F0F0F2] flex flex-col sm:flex-row gap-2.5 items-stretch sm:items-end">
          <div className="flex-1">
            <label htmlFor="my-nickname" className="block text-xs font-medium text-[#5C5C66] mb-1.5">
              Your nickname in this room
            </label>
            <input
              id="my-nickname"
              type="text"
              maxLength={FIELD_LIMITS.nickname}
              value={nickname}
              onChange={(e) => setNickname(e.target.value)}
              placeholder="e.g. Peacekeeper, Chief Instigator"
              className="w-full min-h-[42px] px-3.5 rounded-xl border border-[#E4E4E7] text-sm text-[#16161A] focus:outline-none focus:border-[#16161A]"
            />
          </div>
          <button
            type="button"
            disabled={savingNick}
            onClick={async () => {
              setSavingNick(true);
              try {
                await onUpdateNickname(nickname);
              } finally {
                setSavingNick(false);
              }
            }}
            className="min-h-[42px] px-4 rounded-xl border border-[#E4E4E7] text-xs font-semibold text-[#16161A] hover:bg-[#F7F7F5] cursor-pointer disabled:opacity-60"
          >
            {savingNick ? 'Saving...' : 'Save nickname'}
          </button>
        </div>
      </section>

      {/* Switch or Create Room */}
      <section className="bg-white border border-[#E4E4E7] rounded-3xl p-5 sm:p-6 space-y-4">
        <div className="flex items-center justify-between gap-3">
          <h3 className="font-display text-lg font-bold text-[#16161A]">Your rooms</h3>
          <button
            type="button"
            onClick={() => setShowCreateRoom((v) => !v)}
            className="min-h-[38px] px-3 rounded-xl border border-[#E4E4E7] text-xs font-medium text-[#16161A] hover:bg-[#F7F7F5] inline-flex items-center gap-1.5 cursor-pointer"
          >
            <Plus className="w-3.5 h-3.5" aria-hidden="true" />
            New room
          </button>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
          {rooms.map((r) => {
            const active = r.id === activeRoom.id;
            return (
              <button
                key={r.id}
                type="button"
                onClick={() => {
                  onSelectRoom(r.id);
                  setRoomName(r.name);
                  setRoomMotto(r.motto);
                }}
                className={`p-3.5 rounded-2xl border text-left transition-colors cursor-pointer ${
                  active
                    ? 'bg-[#16161A] text-white border-[#16161A]'
                    : 'bg-white border-[#E4E4E7] text-[#16161A] hover:bg-[#FAFAFA]'
                }`}
              >
                <p className="text-sm font-semibold truncate">{r.name}</p>
                <p className={`text-xs truncate mt-0.5 ${active ? 'text-white/75' : 'text-[#5C5C66]'}`}>
                  {r.memberUids.length} member{r.memberUids.length === 1 ? '' : 's'}
                  {r.motto ? ` · ${r.motto}` : ''}
                </p>
              </button>
            );
          })}
        </div>

        {showCreateRoom && (
          <form onSubmit={handleCreateSubmit} className="pt-4 border-t border-[#F0F0F2] space-y-3">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <input
                type="text"
                required
                maxLength={FIELD_LIMITS.roomName}
                value={newRoomName}
                onChange={(e) => setNewRoomName(e.target.value)}
                placeholder="Room name (e.g. Angelo & Her)"
                className="min-h-[42px] px-3.5 rounded-xl border border-[#E4E4E7] text-sm focus:outline-none focus:border-[#16161A]"
              />
              <input
                type="text"
                maxLength={FIELD_LIMITS.nickname}
                value={newRoomNick}
                onChange={(e) => setNewRoomNick(e.target.value)}
                placeholder="Your nickname (optional)"
                className="min-h-[42px] px-3.5 rounded-xl border border-[#E4E4E7] text-sm focus:outline-none focus:border-[#16161A]"
              />
            </div>
            <input
              type="text"
              maxLength={FIELD_LIMITS.roomMotto}
              value={newRoomMotto}
              onChange={(e) => setNewRoomMotto(e.target.value)}
              placeholder="Short room motto (optional)"
              className="w-full min-h-[42px] px-3.5 rounded-xl border border-[#E4E4E7] text-sm focus:outline-none focus:border-[#16161A]"
            />
            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setShowCreateRoom(false)}
                className="min-h-[40px] px-4 rounded-xl text-xs font-medium text-[#5C5C66] hover:bg-[#F7F7F5] cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={creatingRoom}
                className="min-h-[40px] px-4 rounded-xl bg-[#16161A] text-white text-xs font-semibold hover:bg-[#2A2A32] cursor-pointer disabled:opacity-60"
              >
                {creatingRoom ? 'Creating...' : 'Create room'}
              </button>
            </div>
          </form>
        )}
      </section>

      {/* Owner Room Settings */}
      {isOwner && (
        <section className="bg-white border border-[#E4E4E7] rounded-3xl p-5 sm:p-6 space-y-4">
          <h3 className="font-display text-lg font-bold text-[#16161A]">Room settings</h3>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label htmlFor="edit-room-name" className="block text-xs font-medium text-[#5C5C66] mb-1.5">
                Room name
              </label>
              <input
                id="edit-room-name"
                type="text"
                maxLength={FIELD_LIMITS.roomName}
                value={roomName}
                onChange={(e) => setRoomName(e.target.value)}
                className="w-full min-h-[42px] px-3.5 rounded-xl border border-[#E4E4E7] text-sm focus:outline-none focus:border-[#16161A]"
              />
            </div>
            <div>
              <label htmlFor="edit-room-motto" className="block text-xs font-medium text-[#5C5C66] mb-1.5">
                Motto
              </label>
              <input
                id="edit-room-motto"
                type="text"
                maxLength={FIELD_LIMITS.roomMotto}
                value={roomMotto}
                onChange={(e) => setRoomMotto(e.target.value)}
                className="w-full min-h-[42px] px-3.5 rounded-xl border border-[#E4E4E7] text-sm focus:outline-none focus:border-[#16161A]"
              />
            </div>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-3 pt-2">
            <button
              type="button"
              disabled={savingMeta}
              onClick={async () => {
                setSavingMeta(true);
                try {
                  await onUpdateRoom(roomName, roomMotto);
                } finally {
                  setSavingMeta(false);
                }
              }}
              className="min-h-[42px] px-4 rounded-xl bg-[#16161A] text-white text-xs font-semibold hover:bg-[#2A2A32] cursor-pointer disabled:opacity-60"
            >
              {savingMeta ? 'Saving...' : 'Save room details'}
            </button>

            {confirmDeleteRoom ? (
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => setConfirmDeleteRoom(false)}
                  className="min-h-[38px] px-3 rounded-lg text-xs text-[#5C5C66] hover:bg-[#F7F7F5] cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="button"
                  onClick={onDeleteRoom}
                  className="min-h-[38px] px-3 rounded-lg bg-[#BE123C] text-white text-xs font-medium hover:bg-[#9F1239] cursor-pointer"
                >
                  Confirm delete
                </button>
              </div>
            ) : (
              <button
                type="button"
                onClick={() => setConfirmDeleteRoom(true)}
                className="min-h-[40px] px-3 rounded-xl text-xs font-medium text-[#BE123C] hover:bg-[#FFF1F2] inline-flex items-center gap-1.5 cursor-pointer"
              >
                <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
                Delete room
              </button>
            )}
          </div>
        </section>
      )}
    </div>
  );
}
