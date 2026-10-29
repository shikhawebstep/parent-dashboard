import { useState, useEffect } from "react";
import { useSearchParams } from "react-router-dom";
import {
  INITIAL_FEEDBACK_LIST,
  INITIAL_ISSUES_LIST,
  BOOKING_OPTIONS,
} from "../constants/surveyData";
import { showSuccess } from "../../../../utils/swalHelper";

export const useSurveys = () => {
  const [searchParams, setSearchParams] = useSearchParams();
  const [activeTab, setActiveTab] = useState(searchParams.get("tab") || "Surveys");
  const [isFeedbackModalOpen, setIsFeedbackModalOpen] = useState(false);

  useEffect(() => {
    const tab = searchParams.get("tab");
    if (tab) setActiveTab(tab);
  }, [searchParams]);

  const handleTabChange = (tab) => {
    setActiveTab(tab);
    setSearchParams({ tab });
  };

  // Feedback list state
  const [feedbackList, setFeedbackList] = useState(INITIAL_FEEDBACK_LIST);

  const handleAddFeedback = (newItem) => {
    setFeedbackList([newItem, ...feedbackList]);
  };

  // Issues list state
  const [issuesList, setIssuesList] = useState(INITIAL_ISSUES_LIST);

  // Issue Form state
  const [issueBooking, setIssueBooking] = useState(BOOKING_OPTIONS[0]);
  const [issueCategory, setIssueCategory] = useState("Payment");
  const [issueSubject, setIssueSubject] = useState("Charged twice in October");
  const [issueDescription, setIssueDescription] = useState(
    "I can see two payments of £82.83 on 17 October on my bank statement. Could you check please?"
  );
  const [replyMethod, setReplyMethod] = useState("Email");

  const handleSubmitIssue = (e) => {
    e.preventDefault();
    if (!issueSubject.trim()) return;

    const newIssue = {
      id: Date.now(),
      title: issueSubject,
      badge: "New",
      badgeColor: "bg-[#E0F2FE] text-[#00A6E3]",
      meta: `Just now · ${issueCategory}`,
    };

    setIssuesList([newIssue, ...issuesList]);
    showSuccess("Issue Submitted", "Thanks! We'll get back to you within 2 working days.");
  };

  const handleAttachmentChange = () => {
    showSuccess("File attached", "Screenshot selected.");
  };

  return {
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
  };
};

export default useSurveys;
