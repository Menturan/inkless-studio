import { Alert, Box, Loader, Stack, Text } from '@mantine/core';
import { useEffect, useRef, useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router';
import { setUpdateBlocker } from '../../lib/appUpdate';
import { friendlyError } from '../errors/friendlyError';
import { editPath, ROUTES } from '../routes';
import { Page } from '../ui/Page';
import { importSharedImages } from './importShared';
import { isEmptyShare, NoSharedImageError, parseShareIds } from './shareIds';

/**
 * `/share?ids=…`: makes a strip from the images another app shared, then opens it. A silent app
 * update must not reload the page halfway (the images leave the share cache as they are read).
 */
export function SharePage() {
  const navigate = useNavigate();
  const { search } = useLocation();
  const [error, setError] = useState<string | null>(null);
  const started = useRef(false);

  useEffect(() => {
    // StrictMode runs effects twice; the shared images may only be imported once.
    if (started.current) return;
    started.current = true;
    setUpdateBlocker(() => true);
    const run = isEmptyShare(search)
      ? Promise.reject(new NoSharedImageError())
      : importSharedImages(parseShareIds(search));
    run.then(
      (created) => {
        setUpdateBlocker(() => false);
        return navigate(editPath(created.id), { replace: true });
      },
      (failure: unknown) => {
        setUpdateBlocker(() => false);
        setError(friendlyError(failure));
      },
    );
  }, [search, navigate]);

  return (
    <Page>
      <Stack align="center" gap="md" py={80}>
        {error === null ? (
          <>
            <Loader color="ink.9" />
            <Text>Preparing your shared images…</Text>
          </>
        ) : (
          <Alert color="red" role="alert" title="The shared images couldn't be opened">
            <Box>{error}</Box>
            <Text component={Link} to={ROUTES.home} c="cobalt.6" mt="xs" display="block">
              Back to Home
            </Text>
          </Alert>
        )}
      </Stack>
    </Page>
  );
}
