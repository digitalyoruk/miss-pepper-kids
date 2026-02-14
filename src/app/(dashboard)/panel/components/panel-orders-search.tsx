"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Search } from "lucide-react";

const DEBOUNCE_MS = 300;

interface PanelOrdersSearchProps {
  initialQ: string;
}

export function PanelOrdersSearch({ initialQ }: PanelOrdersSearchProps) {
  const router = useRouter();
  const [value, setValue] = useState(initialQ);
  const timeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const isInitialMount = useRef(true);

  const applyQuery = useCallback(
    (q: string) => {
      const trimmed = q.trim();
      const params = new URLSearchParams();
      if (trimmed) params.set("q", trimmed);
      const s = params.toString();
      router.push(s ? `/panel?${s}` : "/panel");
    },
    [router]
  );

  useEffect(() => {
    if (isInitialMount.current) {
      isInitialMount.current = false;
      return;
    }
    if (timeoutRef.current) clearTimeout(timeoutRef.current);
    timeoutRef.current = setTimeout(() => applyQuery(value), DEBOUNCE_MS);
    return () => {
      if (timeoutRef.current) clearTimeout(timeoutRef.current);
    };
  }, [value, applyQuery]);

  useEffect(() => {
    setValue(initialQ);
  }, [initialQ]);

  return (
    <div className="flex flex-col gap-1.5">
      <Label htmlFor="search" className="sr-only">
        Ara (firma, referans, telefon, e-posta, not)
      </Label>
      <div className="relative">
        <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
        <Input
          id="search"
          type="search"
          placeholder="Firma, referans no, telefon..."
          value={value}
          onChange={(e) => setValue(e.target.value)}
          className="pl-9 min-w-[320px]"
          autoComplete="off"
        />
      </div>
    </div>
  );
}
