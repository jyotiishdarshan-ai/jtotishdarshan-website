import type { Metadata } from "next";
import { ArrowLeft } from "lucide-react";
import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { Suspense } from "react";
import { BookOrderForm } from "@/components/forms/book-order-form";
import { BookCover } from "@/components/shared/book-card";
import { DetailSkeleton } from "@/components/shared/skeletons";
import { orderWay } from "@/lib/book-order";
import { getBookSelling } from "@/lib/book-selling";
import { isCloudinaryConfigured } from "@/lib/cloudinary";
import { getBooks, getSettings } from "@/lib/data";
import { whatsappLink } from "@/lib/format";
import { getCurrentUser } from "@/lib/session";

export const metadata: Metadata = { title: "Order a book", robots: { index: false } };

export default function OrderPage({ params }: PageProps<"/books/[id]/order">) {
  return <Suspense fallback={<DetailSkeleton />}>{params.then(({ id }) => <Order id={id} />)}</Suspense>;
}

async function Order({ id }: { id: string }) {
  const [books, selling, { payments, contact, labels }, user] = await Promise.all([getBooks(), getBookSelling(), getSettings(), getCurrentUser()]);
  const book = books.find((b) => b._id === id);
  if (!book) notFound();
  const way = orderWay(book, selling);
  // An old link, after the admin changed how books are sold. The card on the homepage has the right button.
  if ((way !== "upi" && way !== "razorpay") || !book.price) redirect("/#books");
  return (
    <div className="wrap max-w-5xl! py-8 md:py-12">
      <Link href="/#books" className="inline-flex min-h-11 items-center gap-2 font-medium text-primary underline-offset-4 hover:underline dark:text-gold-text"><ArrowLeft className="size-4" aria-hidden="true" />Back to books</Link>
      <h1 className="mt-2 text-4xl md:text-5xl">Order this book</h1>
      <p className="mt-3 text-muted-foreground">Tell us where to send it, pay online, and we will post the book to you.</p>
      <div className="mt-8">
        <BookOrderForm
          title={book.title} byline={[book.author && `by ${book.author}`, book.language].filter(Boolean).join(" · ")}
          cover={<BookCover book={book} className="[--cover-height:7rem]" />}
          bookId={book._id} price={book.price} currency={book.currency} canAttach={isCloudinaryConfigured()}
          upi={way === "upi" ? { qr: payments.upiQr, upiId: payments.upiId, upiName: payments.upiName } : null}
          user={user?.role === "student" ? { name: user.name, phone: user.phone, email: user.email } : undefined}
          whatsapp={whatsappLink(contact.whatsappNumber, `Namaste, I have ordered the book: ${book.title}.`)} whatsappLabel={labels.whatsapp}
        />
      </div>
    </div>
  );
}
