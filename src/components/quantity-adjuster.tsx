"use client";

import { useState, useEffect } from "react";
import { Button } from "@/components/ui/button";
import {
  changeCartQuantityWithFeedback,
  setCartQuantityWithFeedback,
} from "@/lib/cart";
import { effectiveIoq, snapQuantityDownToIoq } from "@/lib/ioq";
import { Minus, Plus, Trash2 } from "lucide-react";

const inputClass =
  "h-7 flex-1 min-w-0 text-center text-sm font-medium tabular-nums border border-input rounded-md bg-background px-2 [appearance:textfield] [&::-webkit-outer-spin-button]:appearance-none [&::-webkit-inner-spin-button]:appearance-none focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2";

export type QuantityAdjusterProps = {
  productId: string;
  productName: string;
  quantity: number;
  /** Sipariş artış miktarı; +/- ve adet yuvarlama buna göre. */
  ioq?: number | null;
  className?: string;
  showRemoveButton?: boolean;
};

/**
 * Shared quantity control: minus button, number input, plus button, optional remove.
 * All changes go through cart *WithFeedback so toasts are shown consistently (cart + product card).
 */
export function QuantityAdjuster({
  productId,
  productName,
  quantity,
  ioq: ioqProp,
  className = "",
  showRemoveButton = false,
}: QuantityAdjusterProps) {
  const step = effectiveIoq(ioqProp);
  const [inputValue, setInputValue] = useState("");
  const [focused, setFocused] = useState(false);

  // When not focused, keep input in sync with quantity from cart
  useEffect(() => {
    if (!focused) setInputValue(String(quantity));
  }, [quantity, focused]);

  const displayValue = focused ? inputValue : String(quantity);

  const handleFocus = () => {
    setFocused(true);
    setInputValue(String(quantity));
  };

  const handleBlur = () => {
    setFocused(false);
    const trimmed = inputValue.trim();
    if (trimmed === "") {
      setCartQuantityWithFeedback(productId, 0, productName, step);
      setInputValue("0");
      return;
    }
    const n = parseInt(trimmed, 10);
    if (!Number.isNaN(n) && n >= 0) {
      const snapped = n <= 0 ? 0 : snapQuantityDownToIoq(n, step);
      setCartQuantityWithFeedback(productId, n, productName, step);
      setInputValue(String(snapped));
    } else {
      setInputValue(String(quantity));
    }
  };

  const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const v = e.target.value;
    if (v === "" || /^\d+$/.test(v)) setInputValue(v);
  };

  const handleDelta = (sign: -1 | 1) => {
    const next = changeCartQuantityWithFeedback(
      productId,
      sign * step,
      productName
    );
    setInputValue(String(next));
  };

  const handleRemove = () => {
    setCartQuantityWithFeedback(productId, 0, productName, step);
  };

  return (
    <div className={`flex items-center gap-2 min-w-0 ${className}`}>
      <Button
        type="button"
        variant="outline"
        size="icon"
        className="h-7 w-7 shrink-0"
        onClick={() => handleDelta(-1)}
        aria-label="Azalt"
      >
        <Minus className="h-3.5 w-3.5" />
      </Button>
      <input
        type="text"
        inputMode="numeric"
        value={displayValue}
        onChange={handleChange}
        onFocus={handleFocus}
        onBlur={handleBlur}
        onKeyDown={(e) => {
          if (e.key === "Enter") (e.target as HTMLInputElement).blur();
        }}
        className={inputClass}
        aria-label="Adet"
      />
      <Button
        type="button"
        variant="outline"
        size="icon"
        className="h-7 w-7 shrink-0"
        onClick={() => handleDelta(1)}
        aria-label="Artır"
      >
        <Plus className="h-3.5 w-3.5" />
      </Button>
      {showRemoveButton && (
        <Button
          type="button"
          variant="ghost"
          size="icon"
          className="h-7 w-7 shrink-0 text-destructive hover:text-destructive"
          onClick={handleRemove}
          aria-label="Kaldır"
        >
          <Trash2 className="h-3.5 w-3.5" />
        </Button>
      )}
    </div>
  );
}
