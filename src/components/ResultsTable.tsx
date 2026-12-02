import { useState } from 'react';
import { css, cx } from 'styled-system/css';
import { Box } from 'styled-system/jsx';

import { type AthleteResult, copy, results } from '../data/fixtures';

type SortColumn = keyof AthleteResult;

type SortDirection = 'asc' | 'desc';

type ColumnDirections = Record<SortColumn, SortDirection>;

const columns: readonly { id: SortColumn; label: string }[] = [
  { id: 'rank', label: copy.rank },
  { id: 'bib', label: copy.bib },
  { id: 'athlete', label: copy.athlete },
  { id: 'noc', label: copy.noc },
  { id: 'standing', label: copy.status },
];

const tableClass = css({
  borderCollapse: 'collapse',
  color: 'text.primary',
  textStyle: 't_small',
  w: 'full',
});

const captionClass = css({
  color: 'text.primary',
  pb: '3',
  textAlign: 'left',
  textStyle: 'h_small',
});

const headerCellClass = css({
  bg: 'surface.base_alt',
  borderBottomColor: 'border.primary',
  borderBottomStyle: 'solid',
  borderBottomWidth: 'xs',
  color: 'text.primary',
  px: '3',
  py: '2',
  textAlign: 'left',
});

const bodyCellClass = css({
  borderBottomColor: 'border.secondary',
  borderBottomStyle: 'solid',
  borderBottomWidth: 'xs',
  px: '3',
  py: '2',
  textAlign: 'left',
});

const sortButtonClass = css({
  bg: 'transparent',
  borderWidth: '0',
  color: 'text.primary',
  cursor: 'pointer',
  p: '0',
  textStyle: 't_small_b',
  _focusVisible: {
    outlineColor: 'focus.default',
    outlineOffset: '0.125rem',
    outlineStyle: 'solid',
    outlineWidth: '0.125rem',
  },
});

const standingClass = {
  Qualified: css({ bg: 'feedback.success.bg', color: 'text.primary' }),
  Eliminated: css({ bg: 'feedback.error.bg', color: 'text.primary' }),
} as const;

const flipDirection = (direction: SortDirection): SortDirection =>
  direction === 'asc' ? 'desc' : 'asc';

const sortResults = (
  rows: readonly AthleteResult[],
  column: SortColumn,
  direction: SortDirection,
): AthleteResult[] =>
  rows.toSorted((left, right) => {
    const delta =
      column === 'rank' || column === 'bib'
        ? left[column] - right[column]
        : left[column].localeCompare(right[column], 'en');
    return direction === 'asc' ? delta : -delta;
  });

export function ResultsTable() {
  const [column, setColumn] = useState<SortColumn>('rank');
  const [directions, setDirections] = useState<ColumnDirections>({
    rank: 'asc',
    bib: 'asc',
    athlete: 'asc',
    noc: 'asc',
    standing: 'asc',
  });

  const handleSort = (nextColumn: SortColumn) => {
    setDirections((current) => ({
      ...current,
      [nextColumn]: flipDirection(current[nextColumn]),
    }));
    setColumn(nextColumn);
  };

  const sortedRows = sortResults(results, column, directions[column]);

  return (
    <Box>
      <Box
        overflowX="auto"
        role="region"
        aria-label="Heat results table"
        tabIndex={0}
        className={css({
          _focusVisible: {
            outlineColor: 'focus.default',
            outlineOffset: '0.125rem',
            outlineStyle: 'solid',
            outlineWidth: '0.125rem',
          },
        })}
      >
        <table className={tableClass}>
          <caption className={captionClass}>{copy.resultsCaption}</caption>
          <thead>
            <tr>
              {columns.map((header) => (
                <th
                  key={header.id}
                  scope="col"
                  aria-sort={
                    column === header.id
                      ? directions[column] === 'asc'
                        ? 'ascending'
                        : 'descending'
                      : undefined
                  }
                  className={headerCellClass}
                >
                  <button
                    type="button"
                    aria-label={`Sort by ${header.label.toLowerCase()}`}
                    className={sortButtonClass}
                    onClick={() => handleSort(header.id)}
                  >
                    {header.label}
                    {column === header.id && (
                      <span aria-hidden="true">
                        {' '}
                        {directions[column] === 'asc' ? '\u2191' : '\u2193'}
                      </span>
                    )}
                  </button>
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {sortedRows.map((row) => (
              <tr key={row.bib}>
                <td className={bodyCellClass}>{row.rank}</td>
                <td className={bodyCellClass}>{row.bib}</td>
                <th scope="row" className={bodyCellClass}>
                  {row.athlete}
                </th>
                <td className={bodyCellClass}>{row.noc}</td>
                <td className={cx(bodyCellClass, standingClass[row.standing])}>
                  <span aria-hidden="true">{copy.statusMark} </span>
                  {row.standing}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </Box>
    </Box>
  );
}

ResultsTable.displayName = 'ResultsTable';
