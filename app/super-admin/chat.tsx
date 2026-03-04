import React from "react";
import ErrorBoundary from "@/components/ErrorBoundary";
import StaffAIChat from "@/components/StaffAIChat";

export default function SuperAdminChatScreen() {
  return (
    <ErrorBoundary>
      <StaffAIChat role="super-admin" title="National Intelligence" />
    </ErrorBoundary>
  );
}
