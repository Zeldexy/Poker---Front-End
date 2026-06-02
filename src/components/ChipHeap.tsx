/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useMemo } from 'react';

interface ChipHeapProps {
  amount: number;
  className?: string;
}

interface ChipItem {
  value: string;
  color: string;
  borderColor: string;
  textColor: string;
  stripeColor: string;
}

const CHIP_DENOMINATIONS: { value: number; config: ChipItem }[] = [
  { value: 5000, config: { value: '5K', color: 'bg-purple-600', borderColor: 'border-purple-300', textColor: 'text-white', stripeColor: 'border-purple-200' } },
  { value: 1000, config: { value: '1K', color: 'bg-yellow-500', borderColor: 'border-yellow-200', textColor: 'text-slate-900', stripeColor: 'border-yellow-600' } },
  { value: 500, config: { value: '500', color: 'bg-pink-600', borderColor: 'border-pink-300', textColor: 'text-white', stripeColor: 'border-white' } },
  { value: 100, config: { value: '100', color: 'bg-neutral-800', borderColor: 'border-neutral-400', textColor: 'text-white', stripeColor: 'border-neutral-500' } },
  { value: 50, config: { value: '50', color: 'bg-red-600', borderColor: 'border-red-300', textColor: 'text-white', stripeColor: 'border-white' } },
  { value: 10, config: { value: '10', color: 'bg-blue-600', borderColor: 'border-blue-300', textColor: 'text-white', stripeColor: 'border-blue-200' } },
  { value: 5, config: { value: '5', color: 'bg-emerald-600', borderColor: 'border-emerald-300', textColor: 'text-white', stripeColor: 'border-emerald-200' } },
  { value: 1, config: { value: '1', color: 'bg-neutral-100', borderColor: 'border-neutral-400', textColor: 'text-slate-800', stripeColor: 'border-blue-300' } },
];

export const ChipHeap: React.FC<ChipHeapProps> = ({ amount, className = '' }) => {
  // Break down amounts into a neat pile list of <= 24 chips
  const chipsList = useMemo(() => {
    let remaining = amount;
    const items: ChipItem[] = [];

    for (const denom of CHIP_DENOMINATIONS) {
      if (remaining <= 0) break;
      const count = Math.floor(remaining / denom.value);
      if (count > 0) {
        // limit excess chips in stack representation so it looks neat
        const cap = Math.min(count, 5);
        for (let i = 0; i < cap; i++) {
          items.push(denom.config);
        }
        remaining -= count * denom.value;
      }
    }

    // fallback chip for 0 or small amounts
    if (items.length === 0 && amount > 0) {
      items.push(CHIP_DENOMINATIONS[CHIP_DENOMINATIONS.length - 1].config);
    }

    return items;
  }, [amount]);

  if (chipsList.length === 0) return null;

  return (
    <div id="poker_chip_heap" className={`relative w-44 h-24 ${className} flex items-center justify-center`}>
      {chipsList.map((chip, idx) => {
        // High fidelity scatter coordinate calculation based on Index and Golden Angle to form an organic radial pile
        const angle = idx * 137.5 * (Math.PI / 180);
        const radius = Math.min(25, 4 + idx * 2.8);
        const xOffset = Math.cos(angle) * radius;
        const yOffset = Math.sin(angle) * (radius * 0.65) - 4; // Flatten vertically to match 3D table tilt

        return (
          <div
            key={idx}
            className={`absolute flex items-center justify-center rounded-full w-7 h-7 ${chip.color} 
              border-2 border-dashed ${chip.borderColor} shadow-lg shadow-black/40 
              transition-transform duration-500`}
            style={{
              transform: `translate(${xOffset}px, ${yOffset}px)`,
              zIndex: idx,
              boxShadow: '0 3px 6px rgba(0,0,0,0.5), inset 0 0 3px rgba(255,255,255,0.4)',
            }}
          >
            {/* Inner Ring Layer to represent true casino chips */}
            <div className={`absolute w-4.5 h-4.5 rounded-full border border-dotted ${chip.stripeColor} flex items-center justify-center opacity-90`}>
              <span className={`font-sans font-bold select-none ${chip.textColor}`} style={{ fontSize: '7.5px' }}>
                {chip.value}
              </span>
            </div>
          </div>
        );
      })}
    </div>
  );
};
