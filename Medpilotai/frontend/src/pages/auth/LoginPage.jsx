import { AuthSplitLayout } from "./components/AuthSplitLayout";
import { AuthVisualPanel } from "./components/AuthVisualPanel";
import { LoginFormCard } from "./components/LoginFormCard";
import { MedPilotMark } from "./components/MedPilotMark";

export function LoginPage() {
  return (
    <AuthSplitLayout
      left={
        <div>
          <div className="flex flex-col items-center text-center">
            <MedPilotMark />
            <div className="mt-4 text-3xl font-semibold tracking-tight text-(--text)">
              MedPilot AI
            </div>
            <div className="mt-2 max-w-sm text-sm text-(--muted)">
              A Clinical Decision Support and Diagnostic Assistant System.
            </div>
          </div>

          <LoginFormCard />

          <div className="mt-6 text-center text-xs text-(--muted)">
            <div>For System Administrators, Doctors &amp; Receptionists</div>
            <div className="mt-1 text-(--timestamp)">
              © 2026 MedPilot AI. All rights reserved.
            </div>
          </div>
        </div>
      }
      right={<AuthVisualPanel />}
    />
  );
}

