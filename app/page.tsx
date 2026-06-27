import { redirect } from "next/navigation";
import { getSession } from "@/lib/auth/session";
import { dashboardRoutes } from "@/lib/routes";

export default async function HomePage() {
  const session = await getSession();
  redirect(session ? dashboardRoutes.home : "/login");
}
