import React from 'react';
import { calculatePriceBreakdown, formatINR } from '../utils/filtering';

interface PriceBreakdownProps {
  pricePerTicket: number;
  ticketCount: number;
  compact?: boolean;
}

export const PriceBreakdown: React.FC<PriceBreakdownProps> = ({
  pricePerTicket,
  ticketCount,
  compact = false,
}) => {
  const { subtotal, convenienceFee, gstAmount, total } = calculatePriceBreakdown(
    pricePerTicket,
    ticketCount
  );

  return (
    <div className={compact ? 'space-y-2 text-sm' : 'space-y-2.5 text-sm'}>
      <div className="flex items-center justify-between text-[var(--text-muted)]">
        <span>
          Base tickets ({ticketCount} × {formatINR(pricePerTicket)})
        </span>
        <span className="font-mono tabular-nums text-[var(--text-ink)]">{formatINR(subtotal)}</span>
      </div>
      <div className="flex items-center justify-between text-[var(--text-muted)]">
        <span>Convenience fee (8%)</span>
        <span className="font-mono tabular-nums text-[var(--text-ink)]">
          {formatINR(convenienceFee)}
        </span>
      </div>
      <div className="flex items-center justify-between text-[var(--text-muted)]">
        <span>Taxes on fee (18% GST)</span>
        <span className="font-mono tabular-nums text-[var(--text-ink)]">
          {formatINR(gstAmount)}
        </span>
      </div>
      <div className="pt-2.5 border-t border-[var(--border-hairline)] flex items-center justify-between font-semibold text-[var(--text-ink)]">
        <span>Total</span>
        <span className="font-mono tabular-nums text-base">{formatINR(total)}</span>
      </div>
    </div>
  );
};
