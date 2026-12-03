import { Box, Loader, Stack } from '@mantine/core';
import { lazy, Suspense, useState } from 'react';
import { createHashRouter, Navigate, Route, RouterProvider, Routes, useParams } from 'react-router';
import { AppErrorScreen } from './app/errors/AppErrorScreen';
import { HomePage } from './app/home/HomePage';
import { InstallBanner } from './app/pwa/InstallBanner';
import { UpdateBanner } from './app/pwa/UpdateBanner';
import { PrintPage } from './app/print/PrintPage';
import { ROUTES } from './app/routes';
import { RollEditorPage } from './app/settings/RollEditorPage';
import { SettingsPage } from './app/settings/SettingsPage';
import { SharePage } from './app/share/SharePage';
import { TemplatesPage } from './app/templates/TemplatesPage';
import { usePersistentStorage } from './lib/usePersistentStorage';
import { SURFACES } from './theme';

// The puzzle screens (and their generators) load only when Puzzles is opened.
const PuzzlesPage = lazy(() =>
  import('./app/puzzles/PuzzlesPage').then((module) => ({ default: module.PuzzlesPage })),
);
const PuzzlePage = lazy(() =>
  import('./app/puzzles/PuzzlePage').then((module) => ({ default: module.PuzzlePage })),
);
const PuzzleAnswersRoute = lazy(() =>
  import('./app/puzzles/PuzzleAnswersRoute').then((module) => ({
    default: module.PuzzleAnswersRoute,
  })),
);
const PuzzlePrintRoute = lazy(() =>
  import('./app/puzzles/PuzzlePrintRoute').then((module) => ({ default: module.PuzzlePrintRoute })),
);

// The editor (canvas and its libraries) loads only when a design is opened.
const EditorPage = lazy(() =>
  import('./editor/EditorPage').then((module) => ({ default: module.EditorPage })),
);

function EditRoute() {
  const { id = '' } = useParams();
  return <EditorPage documentId={id} />;
}

function Loading() {
  return (
    <Box p="xl" ta="center">
      <Loader color="ink.9" />
    </Box>
  );
}

function AppRoutes() {
  return (
    <Suspense fallback={<Loading />}>
      <Routes>
        <Route path={ROUTES.home} element={<HomePage />} />
        <Route path={ROUTES.templates} element={<TemplatesPage />} />
        <Route path="/edit/:id" element={<EditRoute />} />
        <Route path="/print/:id" element={<PrintPage />} />
        <Route path={ROUTES.settings} element={<SettingsPage />} />
        <Route path={ROUTES.newRoll} element={<RollEditorPage isNew />} />
        <Route path="/settings/rolls/:id" element={<RollEditorPage />} />
        <Route path={ROUTES.puzzles} element={<PuzzlesPage />} />
        <Route path="/puzzles/:kind" element={<PuzzlePage />} />
        <Route path="/puzzles/:kind/answers" element={<PuzzleAnswersRoute />} />
        <Route path="/puzzles/:kind/print" element={<PuzzlePrintRoute />} />
        <Route path={ROUTES.share} element={<SharePage />} />
        <Route path="*" element={<Navigate to={ROUTES.home} replace />} />
      </Routes>
    </Suspense>
  );
}

/**
 * Hash router: GitHub Pages cannot rewrite deep links, and the app lives under a base path. A data
 * router, so screens can hold a navigation back (`useBlocker`: the editor asks before leaving a
 * new design).
 */
export function App() {
  usePersistentStorage();
  const [router] = useState(() =>
    createHashRouter([{ path: '*', element: <AppRoutes />, errorElement: <AppErrorScreen /> }]),
  );
  return (
    <Box bg={SURFACES.paper} mih="100dvh">
      <Stack gap="xs" maw={560} mx="auto" px={20}>
        <UpdateBanner />
        <InstallBanner />
      </Stack>
      <RouterProvider router={router} />
    </Box>
  );
}
