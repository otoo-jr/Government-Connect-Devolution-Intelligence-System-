import React from "react";
import ErrorBoundary from "@/components/ErrorBoundary";
import StaffAIChat from "@/components/StaffAIChat";

export default function AdminChatScreen() {
  return (
    <ErrorBoundary>
      <StaffAIChat role="admin" title="Admin Intelligence" />
    </ErrorBoundary>
  );
}
