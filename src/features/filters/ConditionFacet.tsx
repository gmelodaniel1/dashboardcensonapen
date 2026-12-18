'use client';

import { ChevronDown } from 'lucide-react';
import { useState } from 'react';

import { Checkbox } from '@/components/ui/checkbox';
import type { FacetsDTO } from '@/domain/schemas/dtos';
import { ConditionGroupId } from '@/domain/schemas/enums';
import { getCondition } from '@/domain/taxonomy/conditions';
import { CONDITION_GROUP_LABELS } from '@/domain/taxonomy/labels';
import { cn } from '@/lib/cn';

import { optionAriaLabel } from './FacetGroup';

interface ConditionFacetProps {
  conditions: FacetsDTO['conditions'];
  groups: FacetsDTO['conditionGroups'];
  /** Recebe a nova lista COMPLETA de condições selecionadas. */
  onChange: (next: string[]) => void;
}

/** Faceta de condição clínica em dois níveis: grupo (marca/desmarca todas) → condição. */
export function ConditionFacet({ conditions, groups, onChange }: ConditionFacetProps) {
  const [open, setOpen] = useState(true);
  const selected = conditions.filter((c) => c.selected).map((c) => c.value);

  const toggleCondition = (id: string) => {
    onChange(
      selected.includes(id)
        ? selected.filter((v) => v !== id)
        : conditions.filter((c) => c.selected || c.value === id).map((c) => c.value),
    );
  };

  const toggleGroup = (ids: readonly string[], allSelected: boolean) => {
    const next = allSelected
      ? selected.filter((v) => !ids.includes(v))
      : conditions.filter((c) => c.selected || ids.includes(c.value)).map((c) => c.value);
    onChange(next);
  };

  return (
    <fieldset className="border-b border-border py-3">
      <legend className="sr-only">Condição clínica</legend>
      <button
        type="button"
        aria-expanded={open}
        onClick={() => setOpen((v) => !v)}
        className="flex w-full items-center justify-between text-sm font-semibold text-navy-950"
      >
        Condição clínica
        <ChevronDown
          className={cn('size-4 text-muted transition-transform', !open && '-rotate-90')}
          aria-hidden="true"
        />
      </button>

      {open && (
        <div className="mt-2 flex flex-col gap-2">
          {ConditionGroupId.options.map((group) => {
            const inGroup = conditions.filter((c) => c.group === group);
            const ids = inGroup.map((c) => c.value);
            const selectedInGroup = inGroup.filter((c) => c.selected).length;
            const allSelected = inGroup.length > 0 && selectedInGroup === inGroup.length;
            const partial = selectedInGroup > 0 && !allSelected;
            const count = groups.find((g) => g.group === group)?.count ?? 0;
            const label = CONDITION_GROUP_LABELS[group];

            return (
              <div key={group} className="flex flex-col gap-0.5">
                <label className="flex cursor-pointer items-center gap-2 rounded px-1 py-1 text-sm font-medium hover:bg-surface">
                  <Checkbox
                    id={`cond-group-${group}`}
                    name={`cond-group-${group}`}
                    checked={allSelected}
                    indeterminate={partial}
                    disabled={count === 0 && selectedInGroup === 0}
                    aria-label={optionAriaLabel(label, count)}
                    onChange={() => toggleGroup(ids, allSelected)}
                  />
                  <span className="min-w-0 flex-1 truncate">{label}</span>
                  <span aria-hidden="true" className="text-xs text-muted tabular-nums">
                    {count}
                  </span>
                </label>
                <div className="ml-6 flex flex-col gap-0.5">
                  {inGroup.map((condition) => {
                    const conditionLabel = getCondition(condition.value)?.label ?? condition.value;
                    const disabled = condition.count === 0 && !condition.selected;
                    return (
                      <label
                        key={condition.value}
                        className={cn(
                          'flex cursor-pointer items-center gap-2 rounded px-1 py-0.5 text-sm hover:bg-surface',
                          disabled && 'cursor-not-allowed text-muted',
                        )}
                      >
                        <Checkbox
                          id={`cond-${condition.value}`}
                          name={`cond-${condition.value}`}
                          checked={condition.selected}
                          disabled={disabled}
                          aria-label={optionAriaLabel(conditionLabel, condition.count)}
                          onChange={() => toggleCondition(condition.value)}
                        />
                        <span className="min-w-0 flex-1 truncate">{conditionLabel}</span>
                        <span aria-hidden="true" className="text-xs text-muted tabular-nums">
                          {condition.count}
                        </span>
                      </label>
                    );
                  })}
                </div>
              </div>
            );
          })}
        </div>
      )}
    </fieldset>
  );
}
