import type { KeyboardEvent } from 'react';

/**
 * Roving keyboard handling for a tablist: arrows move focus and selection,
 * Home and End jump to the ends, matching the WAI-ARIA tabs pattern.
 */
export function onTabKeyDown(
  event: KeyboardEvent<HTMLButtonElement>,
  index: number,
  count: number,
  select: (index: number) => void,
  orientation: 'horizontal' | 'vertical' = 'horizontal',
) {
  const nextKey = orientation === 'vertical' ? 'ArrowDown' : 'ArrowRight';
  const prevKey = orientation === 'vertical' ? 'ArrowUp' : 'ArrowLeft';

  let target: number | null = null;
  if (event.key === nextKey) target = (index + 1) % count;
  else if (event.key === prevKey) target = (index - 1 + count) % count;
  else if (event.key === 'Home') target = 0;
  else if (event.key === 'End') target = count - 1;
  if (target === null) return;

  event.preventDefault();
  select(target);
  const tabs =
    event.currentTarget.parentElement?.querySelectorAll<HTMLButtonElement>('[role="tab"]');
  tabs?.[target]?.focus();
}
