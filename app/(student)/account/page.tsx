import type { Metadata } from "next";
import { AccountView } from "@/components/sections/account-view";
import { requireUser } from "@/lib/session";

export const metadata: Metadata = { title: "Account" };

export default async function AccountPage() {
  const { name, email, phone } = await requireUser("/account");
  return <AccountView name={name} email={email} phone={phone} />;
}
