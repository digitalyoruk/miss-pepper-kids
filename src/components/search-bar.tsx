"use client";

import { useRef, useState } from "react";
import { FiSearch } from "react-icons/fi";
import { IoClose } from "react-icons/io5";
import { cn } from "@/lib/utils";

export default function SearchBar() {
  const [value, setValue] = useState("");
  const inputRef = useRef<HTMLInputElement>(null);

  return (
    <form action="/arama" method="GET" className="w-full min-w-0 md:max-w-[18rem]">
      <div
        className={cn(
          "relative flex w-full items-center rounded-md border border-input bg-background text-base ring-offset-background",
          "focus-within:outline-none focus-within:ring-2 focus-within:ring-ring focus-within:ring-offset-2",
          "disabled:cursor-not-allowed disabled:opacity-50"
        )}
      >
        <FiSearch className="pointer-events-none absolute left-3 h-4 w-4 shrink-0 text-muted-foreground" />
        <input
          ref={inputRef}
          type="text"
          name="q"
          role="search"
          value={value}
          onChange={(e) => setValue(e.target.value)}
          placeholder="Ürün ara..."
          autoComplete="off"
          className={cn(
            "flex h-full flex-1 rounded-md border-0 bg-transparent py-2 pl-9 pr-9 text-base placeholder:text-muted-foreground",
            "focus-visible:outline-none focus-visible:ring-0",
            "disabled:cursor-not-allowed disabled:opacity-50 md:text-sm"
          )}
        />
        {value.length > 0 && (
          <button
            type="button"
            onClick={() => {
              setValue("");
              inputRef.current?.focus();
            }}
            className="absolute right-2 flex h-6 w-6 items-center justify-center rounded-sm text-muted-foreground hover:bg-accent hover:text-foreground"
            aria-label="Temizle"
          >
            <IoClose className="h-4 w-4" />
          </button>
        )}
      </div>
    </form>
  );
}
