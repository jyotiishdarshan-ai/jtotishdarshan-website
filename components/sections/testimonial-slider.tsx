"use client";

import { ChevronLeft, ChevronRight } from "lucide-react";
import { useRef } from "react";
import { TestimonialCard } from "@/components/shared/testimonial-card";
import { Button } from "@/components/ui/button";
import type { Testimonial } from "@/types";

/** Native scroll snapping: swipe on a phone, buttons or arrow keys elsewhere. */
export function TestimonialSlider({ items }: { items: Testimonial[] }) {
  const track = useRef<HTMLUListElement>(null);
  const move = (direction: 1 | -1) => {
    const el = track.current;
    const card = el?.firstElementChild as HTMLElement | null;
    if (el && card) el.scrollBy({ left: direction * (card.offsetWidth + 20), behavior: "smooth" });
  };
  return (
    <div>
      <ul
        ref={track} tabIndex={0} aria-label="Testimonials"
        className="-mx-4 flex snap-x snap-mandatory scroll-px-4 gap-5 overflow-x-auto px-4 pb-4 [scrollbar-width:none] focus-visible:rounded-xl focus-visible:ring-3 focus-visible:ring-ring focus-visible:outline-none sm:-mx-6 sm:scroll-px-6 sm:px-6"
      >
        {items.map((t) => <li key={t._id} className="w-[88%] shrink-0 snap-start sm:w-[26rem]"><TestimonialCard item={t} /></li>)}
      </ul>
      {items.length > 1 && (
        <div className={items.length > 2 ? "mt-2 flex gap-2" : "mt-2 flex gap-2 lg:hidden"}>
          <Button variant="outline" size="icon" aria-label="Previous testimonial" onClick={() => move(-1)}><ChevronLeft /></Button>
          <Button variant="outline" size="icon" aria-label="Next testimonial" onClick={() => move(1)}><ChevronRight /></Button>
        </div>
      )}
    </div>
  );
}
