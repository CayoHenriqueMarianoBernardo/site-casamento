import { requireAdmin } from "@/server/auth/session";
import Link from "next/link";
import { GiftForm } from "@/components/admin/gift-form";
import { PageHeader } from "@/components/admin/ui";

export const metadata = { title: "Novo presente" };

export default async function NewGiftPage() {
  await requireAdmin();
  return (
    <>
      <Link href="/admin/presentes" className="text-sm text-olive hover:underline">
        ← Presentes
      </Link>
      <PageHeader title="Novo presente" />
      <GiftForm />
    </>
  );
}
