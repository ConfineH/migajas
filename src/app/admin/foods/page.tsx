import { redirect } from "next/navigation";
import { AppNavBar } from "@/components/AppNavBar";
import { AdminNav } from "@/app/admin/AdminNav";
import { AdminShell } from "@/app/admin/AdminShell";
import { FoodList } from "@/app/admin/foods/FoodList";
import { AppPageLayout } from "@/components/layout/AppPageLayout";
import { isContentAdmin } from "@/lib/domain/admin";
import { getAuthUser } from "@/lib/supabase/auth";
import { listFoodsForReview } from "@/lib/supabase/content-admin";

export const metadata = {
  title: "Admin alimentos — Migajas",
};

export default async function AdminFoodsPage() {
  const user = await getAuthUser();
  if (!isContentAdmin(user?.email)) redirect("/");

  const foods = await listFoodsForReview();

  return (
    <>
      <AppNavBar />
      <main className="flex flex-1 flex-col">
        <AppPageLayout>
          <AdminNav currentPath="/admin/foods" />
          <AdminShell
            title="Alimentos"
            description={`${foods.length} ítems editables`}
          >
            <FoodList foods={foods} />
          </AdminShell>
        </AppPageLayout>
      </main>
    </>
  );
}
