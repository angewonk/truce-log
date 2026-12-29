import { useState } from 'react';
import { CalendarDays, Mail, MessageSquareText, ShieldCheck } from 'lucide-react';
import { HERO_ILLUSTRATION } from '../lib/constants';

interface LandingViewProps {
  onSignIn: () => Promise<void>;
  onRedirectSignIn?: () => Promise<void>;
  signingIn: boolean;
  authError: string | null;
  inviteRoomHint?: string | null;
}

export function LandingView({
  onSignIn,
  onRedirectSignIn,
  signingIn,
  authError,
  inviteRoomHint,
}: LandingViewProps) {
  const [imgFailed, setImgFailed] = useState(false);

  return (
    <div id="top" className="min-h-screen bg-[#F7F7F5] text-[#16161A] flex flex-col">
      <header className="w-full max-w-7xl mx-auto px-5 sm:px-8 h-16 flex items-center justify-between gap-8 border-b border-[#E4E4E7]">
        <a
          href="#top"
          className="font-display text-xl font-bold tracking-tight text-[#16161A] whitespace-nowrap shrink-0"
        >
          TruceLog
        </a>
        <div className="hidden md:flex items-center gap-6 text-sm text-[#5C5C66]">
          <a href="#how-it-works" className="hover:text-[#16161A] transition-colors whitespace-nowrap shrink-0">
            How it works
          </a>
          <a href="#categories" className="hover:text-[#16161A] transition-colors whitespace-nowrap shrink-0">
            Categories
          </a>
          <a href="#courtroom" className="hover:text-[#16161A] transition-colors whitespace-nowrap shrink-0">
            Defense notes
          </a>
        </div>
        <button
          type="button"
          onClick={onSignIn}
          disabled={signingIn}
          className="px-4 py-2 rounded-xl bg-[#16161A] text-white text-sm font-medium hover:bg-[#2A2A32] transition-colors disabled:opacity-60 whitespace-nowrap shrink-0 cursor-pointer"
        >
          {signingIn ? 'Signing in...' : 'Sign in'}
        </button>
      </header>

      <main className="flex-1 w-full max-w-7xl mx-auto px-5 sm:px-8 py-10 sm:py-16">
        {inviteRoomHint && (
          <div className="mb-8 p-4 rounded-2xl bg-[#FFF1F2] border border-[#FECDD3] text-sm text-[#9F1239] flex items-center justify-between gap-4">
            <span>You opened a shared room link. Sign in with Google using the invited email to join.</span>
          </div>
        )}

        <section className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-12 items-stretch">
          <div className="lg:col-span-6 flex flex-col justify-center">
            <p className="text-sm font-medium text-[#BE123C] mb-3">
              Shared couple&apos;s calendar
            </p>
            <h1
              className="font-display font-bold tracking-tight text-[#16161A] leading-[1.06] mb-5"
              style={{ fontSize: 'clamp(2.35rem, 4.4vw, 3.85rem)', textWrap: 'balance' }}
            >
              Keep affectionate receipts on the calendar.
            </h1>
            <p className="text-base sm:text-lg text-[#5C5C66] leading-relaxed max-w-xl mb-8">
              Create a private room, invite your partner by email, and log every annoyance, dramatic showdown, cold-feet assassination attempt, and surprise iced-coffee truce in one live calendar.
            </p>

            <div className="flex flex-col sm:flex-row sm:items-center gap-3 mb-4">
              <button
                type="button"
                onClick={onSignIn}
                disabled={signingIn}
                className="min-h-[48px] px-6 py-3 rounded-2xl bg-[#16161A] text-white text-sm font-semibold hover:bg-[#2A2A32] active:scale-[0.98] transition-all inline-flex items-center justify-center gap-2.5 disabled:opacity-60 whitespace-nowrap cursor-pointer"
              >
                <svg className="w-4 h-4 shrink-0" viewBox="0 0 24 24" aria-hidden="true">
                  <path
                    fill="#EA4335"
                    d="M12 10.2v3.9h5.5c-.2 1.2-1.5 3.6-5.5 3.6-3.3 0-6-2.7-6-6.1s2.7-6.1 6-6.1c1.9 0 3.1.8 3.9 1.5l2.7-2.6C16.9 2.8 14.7 1.8 12 1.8 6.4 1.8 1.8 6.4 1.8 12S6.4 22.2 12 22.2c6.9 0 9.6-4.8 9.6-7.3 0-.5 0-.9-.1-1.3H12Z"
                  />
                </svg>
                {signingIn ? 'Opening Google...' : 'Continue with Google'}
              </button>
              <span className="text-xs text-[#5C5C66]">
                Private rooms · Real-time sync · Mobile friendly
              </span>
            </div>

            {authError && (
              <div className="mt-2 space-y-2.5" role="alert">
                <p className="text-sm text-[#BE123C] leading-relaxed">{authError}</p>
                {onRedirectSignIn && (
                  <button
                    type="button"
                    onClick={onRedirectSignIn}
                    disabled={signingIn}
                    className="min-h-[42px] px-4 rounded-xl border border-[#E4E4E7] bg-white text-xs font-semibold text-[#16161A] hover:bg-[#F4F4F5] transition-colors disabled:opacity-60 cursor-pointer"
                  >
                    Sign in via redirect instead
                  </button>
                )}
              </div>
            )}
          </div>

          <div className="lg:col-span-6">
            <div className="h-full rounded-3xl bg-white border border-[#E4E4E7] overflow-hidden flex items-center justify-center min-h-[280px]">
              {imgFailed ? (
                <div className="p-10 text-center">
                  <CalendarDays className="w-12 h-12 text-[#BE123C] mx-auto mb-3" />
                  <p className="font-display text-lg font-semibold text-[#16161A]">
                    Shared calendar &amp; verdict log
                  </p>
                </div>
              ) : (
                <img
                  src={HERO_ILLUSTRATION}
                  alt="Playful illustration of a couple laughing over a stamped desk calendar"
                  referrerPolicy="no-referrer"
                  onError={() => setImgFailed(true)}
                  className="w-full h-full object-cover lg:h-full"
                />
              )}
            </div>
          </div>
        </section>

        <section
          id="how-it-works"
          className="mt-14 pt-10 border-t border-[#E4E4E7] grid grid-cols-1 md:grid-cols-3 gap-8"
        >
          <div>
            <Mail className="w-5 h-5 text-[#16161A] mb-3" aria-hidden="true" />
            <h2 className="font-display text-lg font-semibold text-[#16161A] mb-1.5">
              Private rooms by email
            </h2>
            <p className="text-sm text-[#5C5C66] leading-relaxed">
              Invite your partner with her Google email. Only invited, verified accounts can view your shared calendar and logs.
            </p>
          </div>
          <div id="categories">
            <CalendarDays className="w-5 h-5 text-[#16161A] mb-3" aria-hidden="true" />
            <h2 className="font-display text-lg font-semibold text-[#16161A] mb-1.5">
              Four dramatic tiers
            </h2>
            <p className="text-sm text-[#5C5C66] leading-relaxed">
              Track annoyed moments, fights, dramatic kill attempts, and peaceful truces — complete with severity ratings and peace streaks.
            </p>
          </div>
          <div id="courtroom">
            <MessageSquareText className="w-5 h-5 text-[#16161A] mb-3" aria-hidden="true" />
            <h2 className="font-display text-lg font-semibold text-[#16161A] mb-1.5">
              Defense statements &amp; truces
            </h2>
            <p className="text-sm text-[#5C5C66] leading-relaxed">
              She can file her side of the story, drop a verdict reaction, or settle the case with an official peace offering like iced matcha.
            </p>
          </div>
        </section>
      </main>

      <footer className="w-full max-w-7xl mx-auto px-5 sm:px-8 py-6 border-t border-[#E4E4E7] flex flex-col sm:flex-row items-center justify-between gap-2 text-xs text-[#5C5C66]">
        <span>TruceLog · Made for couples who keep score fondly</span>
        <span className="inline-flex items-center gap-1.5">
          <ShieldCheck className="w-3.5 h-3.5" aria-hidden="true" />
          Protected by private room rules
        </span>
      </footer>
    </div>
  );
}
