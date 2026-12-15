import type { ReactNode } from "react";
import { WorkspaceHeader } from "@/features/auth/components/workspace-header";

export default function ProtectedLayout({ children }: { children: ReactNode }) {
  return (
    <div className="min-h-screen bg-subtle">
      <WorkspaceHeader />
      {children}
    </div>
  );
}
