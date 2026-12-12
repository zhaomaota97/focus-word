import { useMemo } from 'react';
import { CapturedStyleLinks } from '@/host/CapturedStyleLinks';
import { legacyStyleManifest } from '@/host/legacyStyleManifest';

const EMPTY_STYLES: readonly string[] = [];

export function LegacyPageStyles({ pathname }: { pathname: string }) {
  const hrefs = useMemo(() => legacyStyleManifest[pathname] ?? EMPTY_STYLES, [pathname]);
  return <CapturedStyleLinks hrefs={hrefs} />;
}
