import { Container, Stack, Title } from '@mantine/core';
import { HashRouter, Route, Routes } from 'react-router';
import { InstallBanner } from './app/pwa/InstallBanner';
import { UpdateBanner } from './app/pwa/UpdateBanner';
import { usePersistentStorage } from './lib/usePersistentStorage';

function Home() {
  return <Title order={1}>Inkless Studio</Title>;
}

/** Hash router: GitHub Pages cannot rewrite deep links, and the app lives under a base path. */
export function App() {
  usePersistentStorage();
  return (
    <Container size="sm" py="xl">
      <Stack>
        <UpdateBanner />
        <InstallBanner />
        <HashRouter>
          <Routes>
            <Route path="*" element={<Home />} />
          </Routes>
        </HashRouter>
      </Stack>
    </Container>
  );
}
