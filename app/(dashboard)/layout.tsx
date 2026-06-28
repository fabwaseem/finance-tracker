import { DashboardShell } from "@/components/layout/dashboard-shell";
import { OnboardingWizard } from "@/components/onboarding/onboarding-wizard";
import { KeyboardShortcuts } from "@/components/providers/keyboard-shortcuts";

export default function DashboardLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <DashboardShell>
      <KeyboardShortcuts />
      <OnboardingWizard />
      {children}
    </DashboardShell>
  );
}
