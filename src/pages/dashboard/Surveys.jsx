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
    handleSubmitIssue,
    handleAttachmentChange,
  } = useSurveys();

  return (
    <div className="p-4 sm:p-6 lg:p-8 max-w-7xl mx-auto space-y-6 animate-fadeIn">
      {/* Heading */}
      <SurveysHeader
        activeTab={activeTab}
        onOpenFeedbackModal={() => setIsFeedbackModalOpen(true)}
      />

      {/* Tabs */}
      <SurveysTabs activeTab={activeTab} onTabChange={handleTabChange} />

      {/* TAB 1: SURVEYS (Screen 13) */}
      {activeTab === "Surveys" && <SurveysListTab />}

      {/* TAB 2: YOUR FEEDBACK (Screen 15) */}
      {activeTab === "Your feedback" && (
        <FeedbackTableTab feedbackList={feedbackList} />
      )}

      {/* TAB 3: ISSUES (Screen 25 - Issues) */}
      {activeTab === "Issues" && (
        <IssuesTab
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