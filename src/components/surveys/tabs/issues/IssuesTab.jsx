import React from "react";
import IssueReportForm from "./IssueReportForm";
import IssuesHistoryCard from "./IssuesHistoryCard";
import UrgentSafetyCard from "./UrgentSafetyCard";

const IssuesTab = ({
  issueBooking,
  setIssueBooking,
  issueCategory,
  setIssueCategory,
  issueSubject,
  setIssueSubject,
  issueDescription,
  setIssueDescription,
  replyMethod,
  setReplyMethod,
  onSubmitIssue,
  onAttachmentChange,
  issuesList,
}) => (
  <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 items-start">
    {/* LEFT 2 COLS: Issue Form */}
    <IssueReportForm
      issueBooking={issueBooking}
      setIssueBooking={setIssueBooking}
      issueCategory={issueCategory}
      setIssueCategory={setIssueCategory}
      issueSubject={issueSubject}
      setIssueSubject={setIssueSubject}
      issueDescription={issueDescription}
      setIssueDescription={setIssueDescription}
      replyMethod={replyMethod}
      setReplyMethod={setReplyMethod}
      onSubmit={onSubmitIssue}
      onAttachmentChange={onAttachmentChange}
    />

    {/* RIGHT COLUMN: Your issues & Urgent Call card */}
    <div className="space-y-6">
      <IssuesHistoryCard issuesList={issuesList} />
      <UrgentSafetyCard />
    </div>
  </div>
);

export default IssuesTab;
