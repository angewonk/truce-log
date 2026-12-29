import React from 'react';
import { AlertTriangle, RotateCcw } from 'lucide-react';

interface State {
  hasError: boolean;
  message: string;
}

export class ErrorBoundary extends React.Component<{ children: React.ReactNode }, State> {
  constructor(props: { children: React.ReactNode }) {
    super(props);
    this.state = { hasError: false, message: '' };
  }

  static getDerivedStateFromError(error: Error): State {
    let message = 'Something went wrong while syncing your room.';
    try {
      const parsed = JSON.parse(error.message);
      if (parsed && typeof parsed.error === 'string') {
        if (parsed.error.toLowerCase().includes('quota')) {
          message =
            'Daily database quota has been reached. It resets at midnight Pacific time.';
        } else if (parsed.error.toLowerCase().includes('permission')) {
          message =
            'You do not have permission for that action. Make sure you are signed in with a verified Google account belonging to this room.';
        } else {
          message = parsed.error;
        }
      }
    } catch {
      if (error?.message) message = error.message;
    }
    return { hasError: true, message };
  }

  render() {
    if (this.state.hasError) {
      return (
        <div className="min-h-screen bg-[#F7F7F5] flex items-center justify-center p-6">
          <div className="w-full max-w-md bg-white border border-[#E4E4E7] rounded-3xl p-8 text-center">
            <div className="w-12 h-12 rounded-2xl bg-[#FFE4E6] text-[#BE123C] flex items-center justify-center mx-auto mb-4">
              <AlertTriangle className="w-6 h-6" />
            </div>
            <h1 className="text-xl font-bold text-[#16161A] mb-2">Oops, a hiccup</h1>
            <p className="text-sm text-[#5C5C66] leading-relaxed mb-6">{this.state.message}</p>
            <button
              type="button"
              onClick={() => window.location.reload()}
              className="inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-xl bg-[#16161A] text-white text-sm font-medium hover:bg-[#2A2A32] transition-colors cursor-pointer"
            >
              <RotateCcw className="w-4 h-4" />
              Reload app
            </button>
          </div>
        </div>
      );
    }

    return this.props.children;
  }
}
