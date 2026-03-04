import React from "react";
import ErrorBoundary from "@/components/ErrorBoundary";
import StaffAIChat from "@/components/StaffAIChat";

export default function OfficerChatScreen() {
  return (
    <ErrorBoundary>
      <StaffAIChat role="officer" title="Field Intelligence" />
    </ErrorBoundary>
  );
}
