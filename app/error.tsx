"use client";

import { useEffect } from "react";
import { Button } from "@/components/ui/button";

export default function ErrorPage({ error, retry }: { error: unknown; retry: () => void }) {
  useEffect(() => console.error(error), [error]);
  return (
    <div className="wrap flex flex-1 flex-col items-center justify-center py-24 text-center">
      <h1 className="text-4xl md:text-5xl">Something went wrong</h1>
      <p className="mt-3 max-w-md text-muted-foreground">This page could not load. It is a problem on our side, and trying again often fixes it.</p>
      <div className="mt-7 flex flex-wrap justify-center gap-3">
        <Button size="lg" onClick={retry}>Try again</Button>
        {/* eslint-disable-next-line @next/next/no-html-link-for-pages -- a full reload also recovers from a broken client state */}
        <Button asChild size="lg" variant="outline"><a href="/">Go home</a></Button>
      </div>
    </div>
  );
}
