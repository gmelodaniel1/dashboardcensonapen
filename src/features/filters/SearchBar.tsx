'use client';

import { Search, X } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';

import { Input } from '@/components/ui/input';
import { cn } from '@/lib/cn';

const DEBOUNCE_MS = 300;

interface SearchBarProps {
  /** Valor atual da busca (vem da URL). */
  value: string;
  /** Chamada ~300 ms depois da última tecla; `Esc` e o × chamam na hora, com `''`. */
  onSearch: (query: string) => void;
  placeholder?: string;
  variant?: 'default' | 'inline';
  className?: string;
}

export function SearchBar({
  value,
  onSearch,
  placeholder = 'Buscar centro, sigla, cidade, condição…',
  variant = 'default',
  className,
}: SearchBarProps) {
  const [text, setText] = useState(value);
  const timer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  const lastSent = useRef(value);

  // Acompanha mudanças externas (ex.: "Limpar filtros" zera a busca).
  useEffect(() => {
    if (value !== lastSent.current) {
      lastSent.current = value;
      setText(value);
    }
  }, [value]);

  useEffect(() => () => clearTimeout(timer.current), []);

  const send = (query: string) => {
    clearTimeout(timer.current);
    lastSent.current = query;
    onSearch(query);
  };

  const clear = () => {
    setText('');
    send('');
  };

  return (
    <div
      className={cn(
        'relative w-full',
        variant === 'inline' ? 'lg:w-60 xl:w-72' : 'max-w-xl',
        className,
      )}
    >
      <Search
        className={cn(
          'pointer-events-none absolute top-1/2 -translate-y-1/2 text-muted',
          variant === 'inline' ? 'left-2.5 size-3.5' : 'left-3 size-4',
        )}
        aria-hidden="true"
      />
      <Input
        id="dashboard-search"
        name="q"
        type="search"
        role="searchbox"
        aria-label="Buscar por centro, sigla, instituição, cidade, condição ou pessoa"
        placeholder={placeholder}
        autoComplete="off"
        className={cn(
          variant === 'inline'
            ? 'h-9 border-transparent bg-transparent pr-8 pl-8 text-sm text-ink shadow-none placeholder:text-ink-muted hover:bg-white/70 focus:border-border focus:bg-white'
            : 'pr-9 pl-9',
        )}
        value={text}
        onChange={(event) => {
          const next = event.target.value;
          setText(next);
          clearTimeout(timer.current);
          timer.current = setTimeout(() => send(next), DEBOUNCE_MS);
        }}
        onKeyDown={(event) => {
          if (event.key === 'Escape') {
            event.preventDefault();
            clear();
          }
        }}
      />
      {text !== '' && (
        <button
          type="button"
          aria-label="Limpar busca"
          onClick={clear}
          className="absolute top-1/2 right-2 -translate-y-1/2 rounded p-1 text-muted hover:text-navy-950"
        >
          <X className="size-4" aria-hidden="true" />
        </button>
      )}
    </div>
  );
}
