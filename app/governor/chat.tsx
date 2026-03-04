import React from "react";
import ErrorBoundary from "@/components/ErrorBoundary";
import StaffAIChat from "@/components/StaffAIChat";

export default function GovernorChatScreen() {
  return (
    <ErrorBoundary>
      <StaffAIChat role="governor" title="Governor Intelligence" />
    </ErrorBoundary>
  );
}
