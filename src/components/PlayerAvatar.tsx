/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React from 'react';

interface PlayerAvatarProps {
  avatarId: string;
  isActiveTurn?: boolean;
  className?: string;
}

export const PlayerAvatar: React.FC<PlayerAvatarProps> = ({ avatarId, isActiveTurn = false, className = '' }) => {
  return (
    <div
      id={`avatar-${avatarId}`}
      className={`relative rounded-none overflow-hidden aspect-[4/5] bg-gradient-to-b from-slate-800 to-slate-950 border border-slate-700/50 ${className}`}
    >
      {/* Glow highlight if it is active player turn */}
      {isActiveTurn && (
        <div className="absolute inset-0 border-2 animate-gold-glow z-10 pointer-events-none" />
      )}

      {/* SVG Avatars to match the custom high quality casino look of the screenshot */}
      <svg
        viewBox="0 0 100 120"
        className="w-full h-full select-none"
        xmlns="http://www.w3.org/2000/svg"
      >
        {/* Definitions for gradients */}
        <defs>
          <radialGradient id="fireGlow" cx="50%" cy="50%" r="50%">
            <stop offset="0%" stopColor="#f97316" />
            <stop offset="50%" stopColor="#ea580c" />
            <stop offset="100%" stopColor="#7c2d12" />
          </radialGradient>
          <linearGradient id="skinGrad1" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#ffedd5" />
            <stop offset="100%" stopColor="#fed7aa" />
          </linearGradient>
          <linearGradient id="skinGradDark" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#c2410c" />
            <stop offset="100%" stopColor="#7c2d12" />
          </linearGradient>
          <linearGradient id="skinGradJoe" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#b45309" />
            <stop offset="100%" stopColor="#78350f" />
          </linearGradient>
          <linearGradient id="hatGrad" x1="0" y1="0" x2="1" y2="0">
            <stop offset="0%" stopColor="#78350f" />
            <stop offset="100%" stopColor="#451a03" />
          </linearGradient>
          <linearGradient id="purpleHat" x1="0" y1="0" x2="1" y2="0">
            <stop offset="0%" stopColor="#8b5cf6" />
            <stop offset="100%" stopColor="#5b21b6" />
          </linearGradient>
          <linearGradient id="metalSilver" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0%" stopColor="#e2e8f0" />
            <stop offset="50%" stopColor="#94a3b8" />
            <stop offset="100%" stopColor="#475569" />
          </linearGradient>
        </defs>

        {avatarId === 'active_player' && (
          <>
            {/* Fiery, glowing orange-yellow abstract background */}
            <rect width="100" height="120" fill="url(#fireGlow)" />
            {/* Flames / sun ray shapes */}
            <path d="M 50 10 L 60 45 L 85 20 L 70 60 L 95 65 L 65 80 L 50 120 L 35 80 L 5 65 L 30 60 L 15 20 L 40 45 Z" fill="#fbbf24" opacity="0.4" />
            <path d="M 50 20 L 57 50 L 75 35 L 65 65 L 85 70 L 60 82 L 50 110 L 40 82 L 15 70 L 35 65 L 25 35 L 43 50 Z" fill="#f59e0b" opacity="0.6" />
            {/* Pure black central silhouette */}
            <ellipse cx="50" cy="98" rx="28" ry="24" fill="#090d16" />
            <circle cx="50" cy="55" r="22" fill="#090d16" />
          </>
        )}

        {avatarId === 'lulu_p' && (
          <>
            {/* Blue background */}
            <rect width="100" height="120" fill="#1e3a8a" />
            {/* Neck / Shoulders */}
            <path d="M 30 120 L 30 95 L 70 95 L 70 120 Z" fill="#fbcfe8" />
            <path d="M 20 100 C 20 90 80 90 80 100 L 85 120 L 15 120 Z" fill="#0369a1" />
            {/* Blonde Hair */}
            <circle cx="28" cy="70" r="14" fill="#fbbf24" />
            <circle cx="72" cy="70" r="14" fill="#fbbf24" />
            <path d="M 28 65 L 28 110 L 38 110 L 38 65 Z" fill="#f59e0b" />
            <path d="M 72 65 L 72 110 L 62 110 L 62 65 Z" fill="#f59e0b" />
            {/* Head */}
            <ellipse cx="50" cy="65" rx="20" ry="24" fill="url(#skinGrad1)" />
            {/* Face Details */}
            <circle cx="43" cy="63" r="1.5" fill="#1e293b" />
            <circle cx="57" cy="63" r="1.5" fill="#1e293b" />
            <path d="M 42 60 C 42 59 44 59 44 60" stroke="#d97706" strokeWidth="1" fill="none" />
            <path d="M 56 60 C 56 59 58 59 58 60" stroke="#d97706" strokeWidth="1" fill="none" />
            <path d="M 50 64 L 50 72 L 48 72" stroke="#f43f5e" strokeWidth="1.2" fill="none" />
            <ellipse cx="50" cy="80" rx="4" ry="1.5" fill="#f43f5e" />
            {/* Cap */}
            <path d="M 28 50 C 28 28 72 28 72 50 Z" fill="url(#hatGrad)" />
            {/* Cap Brim */}
            <path d="M 20 50 C 25 45 75 45 80 50 C 80 50 70 55 50 55 C 30 55 20 50 20 50" fill="#451a03" />
            {/* Eagle/Star Emblem on cap */}
            <polygon points="50,33 52,38 57,38 53,41 55,46 50,43 45,46 47,41 43,38 48,38" fill="#fbbf24" />
          </>
        )}

        {avatarId === 'lefty_c' && (
          <>
            {/* Greenish background */}
            <rect width="100" height="120" fill="#064e3b" />
            {/* Neck / Shoulders */}
            <path d="M 30 120 L 30 95 L 70 95 L 70 120 Z" fill="#a16207" />
            <path d="M 15 102 C 25 92 75 92 85 102 L 85 120 L 15 120 Z" fill="#15803d" />
            {/* Dark Hair */}
            <path d="M 25 40 C 15 50 15 80 25 90 C 30 75 25 55 35 45 Z" fill="#0f172a" />
            <path d="M 75 40 C 85 50 85 80 75 90 C 70 75 75 55 65 45 Z" fill="#0f172a" />
            <circle cx="50" cy="40" r="23" fill="#0f172a" />
            {/* Head */}
            <ellipse cx="50" cy="65" rx="19" ry="24" fill="#9a3412" />
            {/* Glasses */}
            <rect x="33" y="58" width="14" height="10" rx="2" fill="none" stroke="#e2e8f0" strokeWidth="1.5" />
            <rect x="53" y="58" width="14" height="10" rx="2" fill="none" stroke="#e2e8f0" strokeWidth="1.5" />
            <line x1="47" y1="63" x2="53" y2="63" stroke="#e2e8f0" strokeWidth="1.5" />
            {/* Face details */}
            <ellipse cx="50" cy="81" rx="4.5" ry="1.2" fill="#be123c" />
            <path d="M 50 65 L 50 73" stroke="#7c2d12" strokeWidth="1" />
          </>
        )}

        {avatarId === 'joe_r' && (
          <>
            {/* Deep Blue/Gray background */}
            <rect width="100" height="120" fill="#1e293b" />
            {/* Dark Buzzcut */}
            <ellipse cx="50" cy="48" rx="21" ry="21" fill="#020617" />
            {/* Neck / Shoulders */}
            <path d="M 32 120 L 32 95 L 68 95 L 68 120 Z" fill="url(#skinGradJoe)" />
            <path d="M 15 98 C 25 80 75 80 85 98 L 85 120 L 15 120 Z" fill="#1e1b4b" stroke="#312e81" strokeWidth="1" />
            {/* Inner orange/brown shirt */}
            <path d="M 40 95 L 50 115 L 60 95 Z" fill="#7c2d12" />
            {/* Head */}
            <ellipse cx="50" cy="62" rx="19" ry="23" fill="url(#skinGradJoe)" />
            {/* Serious facial features */}
            <rect x="39" y="55" width="7" height="1.5" fill="#020617" />
            <rect x="54" y="55" width="7" height="1.5" fill="#020617" />
            <circle cx="42.5" cy="60" r="1.5" fill="#111" />
            <circle cx="57.5" cy="60" r="1.5" fill="#111" />
            <path d="M 50 60 L 50 70 L 47 71" stroke="#451a03" strokeWidth="1.5" fill="none" />
            <line x1="45" y1="78" x2="55" y2="78" stroke="#451a03" strokeWidth="1.5" />
          </>
        )}

        {avatarId === 'cool_express_curly' && (
          <>
            {/* Dark background */}
            <rect width="100" height="120" fill="#2d063b" />
            {/* Curly brown hair back pile */}
            <circle cx="30" cy="45" r="14" fill="#451a03" />
            <circle cx="70" cy="45" r="14" fill="#451a03" />
            <circle cx="50" cy="35" r="16" fill="#431407" />
            <circle cx="25" cy="65" r="12" fill="#431407" />
            <circle cx="75" cy="65" r="12" fill="#431407" />
            {/* Neck / Shoulders */}
            <path d="M 30 115 L 30 95 L 70 95 L 70 115 Z" fill="#ffedd5" />
            <path d="M 15 100 C 25 90 75 90 85 100 L 85 120 L 15 120 Z" fill="#0f766e" />
            {/* Head */}
            <ellipse cx="50" cy="64" rx="18" ry="23" fill="url(#skinGrad1)" />
            {/* Eyes & Smile */}
            <ellipse cx="43" cy="60" rx="2" ry="1.2" fill="#065f46" />
            <ellipse cx="57" cy="60" rx="2" ry="1.2" fill="#065f46" />
            <path d="M 40 56 C 44 54 46 56 46 56" stroke="#b45309" strokeWidth="1.2" fill="none" />
            <path d="M 60 56 C 56 54 54 56 54 56" stroke="#b45309" strokeWidth="1.2" fill="none" />
            <path d="M 50 60 L 50 71" stroke="#b45309" strokeWidth="1" />
            <path d="M 43 78 C 45 84 55 84 57 78 Z" fill="#be123c" />
          </>
        )}

        {avatarId === 'dazzling_c' && (
          <>
            {/* Dark background */}
            <rect width="100" height="120" fill="#311042" />
            {/* Gold Ponytail behind */}
            <path d="M 70 50 C 85 50 95 80 82 105 C 75 95 72 75 70 50 Z" fill="#fbbf24" stroke="#d97706" strokeWidth="1" />
            {/* Neck / Shoulders */}
            <path d="M 32 115 L 32 95 L 68 95 L 68 115 Z" fill="#ffefdb" />
            <path d="M 15 100 C 25 90 75 90 85 100 L 85 120 L 15 120 Z" fill="#ec4899" />
            {/* Head */}
            <ellipse cx="50" cy="64" rx="18" ry="22" fill="#ffe4e6" />
            {/* Hair front */}
            <path d="M 30 50 C 35 40 65 40 70 50 C 72 40 60 30 50 32 C 40 30 28 40 30 50 Z" fill="#fbbf24" />
            {/* Face */}
            <ellipse cx="43" cy="62" rx="1.5" ry="1.5" fill="#1e293b" />
            <ellipse cx="57" cy="62" rx="1.5" ry="1.5" fill="#1e293b" />
            <path d="M 44 79 C 46 82 54 82 56 79 Z" fill="#e11d48" />
          </>
        )}

        {avatarId === 'texas_gravy' && (
          <>
            {/* Dark green casino wallpaper */}
            <rect width="100" height="120" fill="#022c22" />
            {/* Shoulders */}
            <path d="M 12 102 C 22 88 78 88 88 102 L 88 120 L 12 120 Z" fill="#1e293b" />
            <path d="M 40 102 L 50 115 L 60 102 Z" fill="#0f172a" />
            {/* Beard/Jaw */}
            <ellipse cx="50" cy="66" rx="20" ry="24" fill="#451a03" />
            {/* Clean skin tone */}
            <ellipse cx="50" cy="62" rx="17" ry="20" fill="url(#skinGrad1)" />
            {/* Beard detail under chin */}
            <path d="M 34 70 C 34 88 66 88 66 70 Z" fill="#2d1500" opacity="0.3" />
            {/* Sunglasses */}
            <path d="M 31 58 L 69 58 L 67 67 C 62 70 52 70 51 64 L 49 64 C 48 70 38 70 33 67 Z" fill="#0f172a" stroke="#fbbf24" strokeWidth="0.8" />
            {/* Cowboy Hat */}
            <path d="M 20 48 Q 50 43 80 48 Q 94 48 94 51 Q 94 53 82 53 Q 50 51 18 53 Q 6 53 6 51 Q 6 48 20 48 Z" fill="#111827" />
            <path d="M 28 47 Q 35 20 50 18 Q 65 20 72 47 Z" fill="#111827" />
            <path d="M 28 47 L 72 47" stroke="#9ca3af" strokeWidth="2" />
          </>
        )}

        {avatarId === 'cash_bucks' && (
          <>
            {/* Rich blue/green fill */}
            <rect width="100" height="120" fill="#310e5d" />
            {/* Long brown hair */}
            <path d="M 26 50 C 20 70 20 100 28 115 Z" fill="#582f0e" />
            <path d="M 74 50 C 80 70 80 100 72 115 Z" fill="#582f0e" />
            {/* Neck / Shoulders */}
            <path d="M 32 115 L 32 95 L 68 95 L 68 115 Z" fill="#fed7aa" />
            <path d="M 12 100 C 22 90 78 90 88 100 L 88 120 L 12 120 Z" fill="#a855f7" />
            {/* Face */}
            <ellipse cx="50" cy="65" rx="18" ry="23" fill="#ffedd5" />
            {/* Features */}
            <circle cx="43" cy="63" r="1.5" fill="#311042" />
            <circle cx="57" cy="63" r="1.5" fill="#311042" />
            <ellipse cx="50" cy="78" rx="4.5" ry="1.2" fill="#be123c" />
            {/* Glasses */}
            <rect x="35" y="58" width="12" height="8" rx="1" fill="none" stroke="#a855f7" strokeWidth="1" />
            <rect x="53" y="58" width="12" height="8" rx="1" fill="none" stroke="#a855f7" strokeWidth="1" />
            {/* Purple Cowboy Hat */}
            <path d="M 20 50 Q 50 45 80 50 Q 92 50 92 53 Q 92 55 80 55 Q 50 53 20 55 Q 8 55 8 53 Q 8 50 20 50 Z" fill="url(#purpleHat)" />
            <path d="M 28 49 L 72 49" stroke="#db2777" strokeWidth="2.2" />
          </>
        )}

        {avatarId === 'bot_1' && (
          <>
            <rect width="100" height="120" fill="#1e293b" />
            <path d="M 40 120 L 40 95 L 60 95 L 60 120 Z" fill="#64748b" />
            <rect x="30" y="50" width="40" height="40" rx="4" fill="#334155" stroke="#94a3b8" strokeWidth="2" />
            <rect x="38" y="60" width="8" height="8" rx="2" fill="#38bdf8" />
            <rect x="54" y="60" width="8" height="8" rx="2" fill="#38bdf8" />
            <rect x="42" y="75" width="16" height="4" fill="#0f172a" />
            <line x1="50" y1="50" x2="50" y2="35" stroke="#94a3b8" strokeWidth="2" />
            <circle cx="50" cy="32" r="4" fill="#ef4444" />
          </>
        )}

        {avatarId === 'bot_2' && (
          <>
            <rect width="100" height="120" fill="#0f172a" />
            <path d="M 35 120 L 35 100 L 65 100 L 65 120 Z" fill="#475569" />
            <circle cx="50" cy="65" r="22" fill="#1e293b" stroke="#cbd5e1" strokeWidth="2" />
            <circle cx="50" cy="60" r="10" fill="#020617" />
            <circle cx="50" cy="60" r="4" fill="#22c55e" />
            <path d="M 35 65 A 15 15 0 0 0 65 65" fill="none" stroke="#64748b" strokeWidth="2" />
            <path d="M 20 65 L 28 65 M 72 65 L 80 65" stroke="#cbd5e1" strokeWidth="3" />
          </>
        )}

        {avatarId === 'bot_3' && (
          <>
            <rect width="100" height="120" fill="#312e81" />
            <path d="M 42 120 L 42 105 L 58 105 L 58 120 Z" fill="#94a3b8" />
            <rect x="25" y="45" width="50" height="35" rx="2" fill="#0f172a" stroke="#64748b" strokeWidth="2" />
            <path d="M 30 65 L 40 65 L 45 55 L 55 75 L 60 65 L 70 65" fill="none" stroke="#f43f5e" strokeWidth="2" />
            <circle cx="20" cy="62" r="3" fill="#fbbf24" />
            <circle cx="80" cy="62" r="3" fill="#fbbf24" />
            <line x1="40" y1="45" x2="35" y2="30" stroke="#64748b" strokeWidth="2" />
            <line x1="60" y1="45" x2="65" y2="30" stroke="#64748b" strokeWidth="2" />
          </>
        )}

        {avatarId === 'bot_4' && (
          <>
            <rect width="100" height="120" fill="#171717" />
            <path d="M 30 120 L 35 90 L 65 90 L 70 120 Z" fill="#525252" />
            <polygon points="50,40 25,75 75,75" fill="#262626" stroke="#a3a3a3" strokeWidth="2" />
            <circle cx="50" cy="60" r="6" fill="#eab308" />
            <line x1="42" y1="70" x2="58" y2="70" stroke="#171717" strokeWidth="2" />
            <circle cx="50" cy="35" r="5" fill="#3b82f6" />
          </>
        )}
      </svg>
    </div>
  );
};
