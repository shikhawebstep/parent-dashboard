import React from "react";
import AddFeedbackModal from "../../components/modals/AddFeedbackModal";
import useSurveys from "../../components/surveys/hooks/useSurveys";
import SurveysHeader from "../../components/surveys/common/SurveysHeader";
import SurveysTabs from "../../components/surveys/common/SurveysTabs";
import SurveysListTab from "../../components/surveys/tabs/SurveysListTab";
import FeedbackTableTab from "../../components/surveys/tabs/FeedbackTableTab";
import IssuesTab from "../../components/surveys/tabs/issues/IssuesTab";

const Surveys = () => {
  const {
    activeTab,
    handleTabChange,
    isFeedbackModalOpen,
    setIsFeedbackModalOpen,
    feedbackList,
    handleAddFeedback,
    issuesList,
    loadingIssues,
    isSubmitting,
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
    handleSubmitIssue,
    handleAttachmentChange,
  } = useSurveys();

  return (
    <div className="p-3.5 sm:p-6 lg:p-8 max-w-7xl mx-auto space-y-4 sm:space-y-6 animate-fadeIn">
      {/* Heading */}
      <SurveysHeader
        activeTab={activeTab}
        onOpenFeedbackModal={() => setIsFeedbackModalOpen(true)}
      />

      {/* Tabs */}
      <SurveysTabs activeTab={activeTab} onTabChange={handleTabChange} />

      {/* TAB 1: SURVEYS */}
      {activeTab === "Surveys" && <SurveysListTab />}

      {/* TAB 2: YOUR FEEDBACK */}
      {activeTab === "Your feedback" && (
        <FeedbackTableTab
          feedbackList={feedbackList}
          onOpenFeedbackModal={() => setIsFeedbackModalOpen(true)}
        />
      )}

      {/* TAB 3: ISSUES */}
      {activeTab === "Issues" && (
        <IssuesTab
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
          loadingIssues={loadingIssues}
          onSubmitIssue={handleSubmitIssue}
          onAttachmentChange={handleAttachmentChange}
          issuesList={issuesList}
        />
      )}

      {/* Give Feedback Modal */}
      <AddFeedbackModal
        isOpen={isFeedbackModalOpen}
        onClose={() => setIsFeedbackModalOpen(false)}
        onFeedbackAdded={handleAddFeedback}
      />
    </div>
  );
};

export default Surveys;
