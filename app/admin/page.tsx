import { redirect } from "next/navigation";
import { isAuthenticatedAdmin } from "@/lib/adminAuth";
import { loadAllNews } from "@/lib/githubStorage";
import { loadAnnouncement } from "@/lib/announcementStorage";
import { AdminNavbar } from "@/components/admin/AdminNavbar";
import { AnnouncementEditor } from "@/components/admin/AnnouncementEditor";
import { NewsListClient } from "@/components/admin/NewsListClient";

export const dynamic = "force-dynamic";

export default async function AdminDashboardPage() {
  const isAuth = await isAuthenticatedAdmin();
  if (!isAuth) {
    redirect("/admin/login");
  }

  const [allNews, announcement] = await Promise.all([
    loadAllNews(),
    loadAnnouncement(),
  ]);

  return (
    <div className="min-h-screen bg-[#FCFAF9] pb-24">
      <AdminNavbar />

      <main className="mx-auto w-full max-w-7xl px-4 pt-10 sm:px-6 lg:px-8">
        <AnnouncementEditor initial={announcement} />
        <NewsListClient initialNews={allNews} />
      </main>
    </div>
  );
}
