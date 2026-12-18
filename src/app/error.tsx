'use client';

import { ErrorState } from '@/features/layout/ErrorState';

export default function ErrorPage(props: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  return <ErrorState {...props} />;
}
