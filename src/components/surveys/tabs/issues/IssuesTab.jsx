import React from "react";
import IssueReportForm from "./IssueReportForm";
import IssuesHistoryCard from "./IssuesHistoryCard";
import UrgentSafetyCard from "./UrgentSafetyCard";

const IssuesTab = ({
  regardingOptions,
  issueRegarding,
  setIssueRegarding,
  issueChild,
  setIssueChild,
  issueSubject,
  setIssueSubject,
  issueMessage,
  setIssueMessage,
  issueBooking,
  setIssueBooking,
  issueBookingId,
  setIssueBookingId,
  issueCategory,
  setIssueCategory,
  issueDescription,
  setIssueDescription,
  replyMethod,
  setReplyMethod,
  attachmentFile,
  setAttachmentFile,
  isSubmitting,
  loadingIssues,
  onSubmitIssue,
  onAttachmentChange,
  issuesList,
}) => (
  <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 items-start">
    {/* LEFT 2 COLS: Issue Form */}
    <IssueReportForm
      regardingOptions={regardingOptions}
      issueRegarding={issueRegarding}
      setIssueRegarding={setIssueRegarding}
      issueChild={issueChild}
      setIssueChild={setIssueChild}
      issueSubject={issueSubject}
      setIssueSubject={setIssueSubject}
      issueMessage={issueMessage}
      setIssueMessage={setIssueMessage}
      issueBooking={issueBooking}
      setIssueBooking={setIssueBooking}
      issueBookingId={issueBookingId}
      setIssueBookingId={setIssueBookingId}
      issueCategory={issueCategory}
      setIssueCategory={setIssueCategory}
      issueDescription={issueDescription}
      setIssueDescription={setIssueDescription}
      replyMethod={replyMethod}
      setReplyMethod={setReplyMethod}
      attachmentFile={attachmentFile}
      setAttachmentFile={setAttachmentFile}
      isSubmitting={isSubmitting}
      onSubmit={onSubmitIssue}
      onAttachmentChange={onAttachmentChange}
    />

    {/* RIGHT COLUMN: Your issues & Urgent Call card (Desktop) */}
    <div className="hidden lg:block space-y-6">
      <IssuesHistoryCard issuesList={issuesList} loading={loadingIssues} />
      <UrgentSafetyCard />
    </div>
  </div>
);

export default IssuesTab;
