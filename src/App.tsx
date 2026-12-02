import { useCallback, useState } from 'react';
import { css } from 'styled-system/css';
import { Flex, Stack } from 'styled-system/jsx';

import { AlertsModal } from './components/AlertsModal';
import { ResultsTable } from './components/ResultsTable';
import { ScheduleList } from './components/ScheduleList';
import { SessionFilters } from './components/SessionFilters';
import { SiteHeader } from './components/SiteHeader';
import { ThemeSwitcher } from './components/ThemeSwitcher';
import { ViewSwitcher } from './components/ViewSwitcher';
import {
  copy,
  filterSessions,
  type SessionFilterId,
  sessions,
  type ViewId,
  views,
} from './data/fixtures';

export function App() {
  const [activeView, setActiveView] = useState<ViewId>('schedule');
  const [activeFilter, setActiveFilter] = useState<SessionFilterId>('all');
  const [isAlertsOpen, setIsAlertsOpen] = useState(false);

  const handleCloseAlerts = useCallback(() => {
    setIsAlertsOpen(false);
  }, []);

  const visibleSessions = filterSessions(sessions, activeFilter);

  return (
    <main
      className={css({
        color: 'text.primary',
        maxW: { md: '48rem' },
        mx: 'auto',
        px: { base: '4', md: '8' },
        py: { base: '6', md: '8' },
        w: 'full',
      })}
    >
      <Stack gap="6">
        <Flex justify="center" textAlign="center">
          <ThemeSwitcher />
        </Flex>
        <SiteHeader onManageAlerts={() => setIsAlertsOpen(true)} />
        {isAlertsOpen && <AlertsModal onClose={handleCloseAlerts} />}
        <ViewSwitcher activeView={activeView} onViewChange={setActiveView} />
        {views.map(({ id: view }) => (
          <section
            key={view}
            id={`${view}-panel`}
            role="tabpanel"
            aria-labelledby={`${view}-tab`}
            hidden={activeView !== view}
            tabIndex={activeView === view ? 0 : -1}
          >
            {activeView === view && (
              <>
                {view === 'schedule' && (
                  <Stack gap="4">
                    <SessionFilters activeFilter={activeFilter} onFilterChange={setActiveFilter} />
                    <p role="status" aria-atomic="true" className={css({ srOnly: true })}>
                      {visibleSessions.length}{' '}
                      {visibleSessions.length === 1 ? 'session' : 'sessions'} shown
                    </p>
                    <ScheduleList sessions={visibleSessions} />
                  </Stack>
                )}
                {view === 'results' && <ResultsTable />}
                {view === 'medals' && (
                  <p className={css({ color: 'text.primary', textStyle: 't_medium' })}>
                    {copy.medals}
                  </p>
                )}
              </>
            )}
          </section>
        ))}
      </Stack>
    </main>
  );
}

App.displayName = 'App';
