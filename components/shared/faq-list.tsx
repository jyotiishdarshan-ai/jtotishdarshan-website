import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from "@/components/ui/accordion";

type Item = { question: string; answer: string };

export function FaqList({ items }: { items: Item[] }) {
  return (
    <Accordion type="single" collapsible className="border-y">
      {items.map((f, i) => (
        <AccordionItem key={i} value={String(i)}>
          <AccordionTrigger className="gap-4 font-sans tracking-normal">{f.question}</AccordionTrigger>
          <AccordionContent className="max-w-prose text-base whitespace-pre-line text-muted-foreground">{f.answer}</AccordionContent>
        </AccordionItem>
      ))}
    </Accordion>
  );
}

export const faqJsonLd = (items: Item[]) => ({
  "@type": "FAQPage",
  mainEntity: items.map((f) => ({ "@type": "Question", name: f.question, acceptedAnswer: { "@type": "Answer", text: f.answer } })),
});
