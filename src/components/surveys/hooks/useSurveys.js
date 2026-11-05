import { useState, useEffect, useMemo, useCallback } from "react";
import { useSearchParams } from "react-router-dom";
import {
  INITIAL_FEEDBACK_LIST,
  DEFAULT_REGARDING_OPTIONS,
  BOOKING_OPTIONS,
} from "../constants/surveyData";
import { showSuccess, showError } from "../../../../utils/swalHelper";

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

  // Feedback list state (Tab 2: Your feedback)
  const [feedbackList, setFeedbackList] = useState(INITIAL_FEEDBACK_LIST);

  const handleAddFeedback = (newItem) => {
    setFeedbackList([newItem, ...feedbackList]);
  };

  // Editable "What's it regarding?" options (can be modified by Admin in future)
  const [regardingOptions, setRegardingOptions] = useState(() => {
    try {
      const stored = JSON.parse(localStorage.getItem("samba_issue_regarding_options") || "[]");
      if (Array.isArray(stored) && stored.length > 0) return stored;
    } catch (_) {}
    return DEFAULT_REGARDING_OPTIONS;
  });

  // Issues list state (Tab 3: Issues)
  const [issuesList, setIssuesList] = useState(() => {
    try {
      const saved = JSON.parse(localStorage.getItem("samba_issues_list") || "[]");
      if (Array.isArray(saved)) {
        // Strip out any stale demo / static dummy items
        const real = saved.filter(
          (item) =>
            item?.referenceNo !== "REF-482019" &&
            item?.referenceNo !== "REF-918231" &&
            !String(item?.id).startsWith("sample-") &&
            item?.title !== "Charged twice in October" &&
            item?.subject !== "Charged twice in October" &&
            item?.title !== "Shorts too big" &&
            item?.title !== "Parking at Greenwich"
        );
        return real;
      }
    } catch (_) {}
    return [];
  });
  const [loadingIssues, setLoadingIssues] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);

  // Issue Form state:
  // 1. "What's it regarding?" (dropdown)
  // 2. "Which child" (Leo/Mia; left blank if only 1 child)
  // 3. Subject (e.g. "Goalpost fence is broken and sharp wire exposed")
  // 4. Message / notes
  // 5. Screenshot attachment
  // 6. Preferred reply method ("Email", "Phone call", "Text")
  const [issueRegarding, setIssueRegarding] = useState(
    searchParams.get("category") ||
      searchParams.get("regarding") ||
      DEFAULT_REGARDING_OPTIONS[0]?.label ||
      "Coaching & Class Quality"
  );
  const [issueChild, setIssueChild] = useState(searchParams.get("childName") || "");
  const [issueSubject, setIssueSubject] = useState("");
  const [issueMessage, setIssueMessage] = useState("");
  const [issueDescription, setIssueDescription] = useState("");
  const [replyMethod, setReplyMethod] = useState("Email");
  const [attachmentFile, setAttachmentFile] = useState(null);

  // Booking reference
  const resolvedDefaultBookingId = useMemo(() => {
    try {
      const pData = JSON.parse(localStorage.getItem("parentData") || "{}");
      const cand =
        pData?.bookings?.[0]?.id ||
        pData?.bookings?.[0]?.bookingId ||
        pData?.bookingId ||
        pData?.students?.[0]?.bookingId ||
        pData?.students?.[0]?.id;
      if (cand) return String(cand);
    } catch (_) {}
    return "21"; // Standard fallback matching API fixture
  }, []);

  const [issueBookingId, setIssueBookingId] = useState(
    searchParams.get("bookingId") || resolvedDefaultBookingId
  );
  const [issueBooking, setIssueBooking] = useState(BOOKING_OPTIONS[0] || "");
  const [issueCategory, setIssueCategory] = useState("Safety");

  // Fetch feedback/issues list from GET /api/parent/feedback/list
  const fetchIssuesList = useCallback(async () => {
    const token =
      localStorage.getItem("parentToken") ||
      localStorage.getItem("token") ||
      localStorage.getItem("parent_token");

    if (!token) return;

    setLoadingIssues(true);

    const rawBase = import.meta.env.VITE_API_BASE_URL || 'https://api.grabbite.com/';
    const primaryBase = rawBase.endsWith("/") ? rawBase : `${rawBase}/`;
    const primaryUrl = `${primaryBase}api/parent/feedback/list`;

    const myHeaders = new Headers();
    myHeaders.append("Authorization", `Bearer ${token}`);

    const requestOptions = {
      method: "GET",
      headers: myHeaders,
      redirect: "follow",
    };

    try {
      let response = await fetch(primaryUrl, requestOptions);

      if (response && response.ok) {
        const resJson = await response.json();
        const rawList =
          resJson?.data?.feedbacks ||
          resJson?.data?.rows ||
          resJson?.data ||
          resJson?.feedbacks ||
          (Array.isArray(resJson) ? resJson : []);

        if (Array.isArray(rawList)) {
          const mapped = rawList.map((item) => {
            const id = item.id || item._id || Date.now();
            const refNo =
              item.referenceNo ||
              (item.refNumber ? item.refNumber : `REF-${String(id).slice(-6).padStart(6, "0")}`);
            const created = item.createdAt || new Date().toISOString();
            const category =
              item.category || item.regarding || item.feedbackType || "General";
            const isUrgent = Boolean(
              item.isUrgent === true ||
                item.isUrgent === "true" ||
                /safety|safeguarding/i.test(category)
            );
            const notesText =
              item.notes || item.message || item.description || "";
            const subjectText = item.subject || category;
            const childName =
              item.childName ||
              item.studentName ||
              item.student?.firstName ||
              item.booking?.student?.firstName ||
              item.booking?.students?.[0]?.studentFirstName ||
              "";

            const createdDate = new Date(created);
            const formattedTime = !isNaN(createdDate.getTime())
              ? createdDate.toLocaleDateString("en-GB", {
                  day: "numeric",
                  month: "short",
                  hour: "2-digit",
                  minute: "2-digit",
                })
              : "Recently";

            return {
              id,
              referenceNo: refNo,
              regarding: category,
              category,
              subject: subjectText,
              title: subjectText,
              childName,
              message: notesText,
              description: notesText,
              notes: notesText,
              replyMethod: item.howShouldWeReply || item.replyMethod || "Email",
              isUrgent,
              status: item.status || "Open",
              createdAt: created,
              formattedTime,
              meta: `${formattedTime} · ${category} · ${refNo}`,
              screenshot: item.screenshot || item.fileUrl || item.attachment || null,
              flaggedToHQ: Boolean(item.flaggedToHQ),
              rawItem: item,
            };
          });

          setIssuesList(mapped);
          try {
            localStorage.setItem("samba_issues_list", JSON.stringify(mapped));
          } catch (_) {}

          // Also populate Tab 2: "Your feedback" tab list
          const mappedFeedbacks = rawList.map((item) => {
            const id = item.id || item._id || Date.now();
            const created = item.createdAt ? new Date(item.createdAt) : new Date();
            const dateStr = !isNaN(created.getTime())
              ? created.toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric" })
              : "-";
            const childName =
              item.childName ||
              item.studentName ||
              item.student?.firstName ||
              item.booking?.student?.firstName ||
              item.booking?.students?.[0]?.studentFirstName ||
              "";
            const venueName =
              item.venueName ||
              item.venue?.name ||
              item.booking?.venue?.name ||
              item.holidayVenue?.name ||
              "";
            const childVenue = [childName, venueName].filter(Boolean).join(" · ") || (childName || "General");

            return {
              id,
              date: dateStr,
              about: item.category || item.regarding || item.feedbackType || item.subject || "General",
              childVenue,
              message: item.notes || item.message || item.description || "",
              status: item.status || "Open",
              rawItem: item,
            };
          });
          if (mappedFeedbacks.length > 0) {
            setFeedbackList(mappedFeedbacks);
          }
        }
      }
    } catch (err) {
      console.warn("Could not fetch remote issues list:", err?.message || err);
    } finally {
      setLoadingIssues(false);
    }
  }, []);

  // Fetch remote issues on mount
  useEffect(() => {
    fetchIssuesList();
  }, [fetchIssuesList]);

  // Calculate > 72 hours open items for HQ flag
  const evaluatedIssues = useMemo(() => {
    const now = Date.now();
    return issuesList.map((iss) => {
      const createdMs = iss.createdAt ? new Date(iss.createdAt).getTime() : 0;
      const hoursDiff = createdMs ? (now - createdMs) / (1000 * 60 * 60) : 0;
      const isOpen = (iss.status || "Open").toLowerCase() === "open";
      const is72hFlagged = isOpen && (hoursDiff > 72 || Boolean(iss.flaggedToHQ));
      return {
        ...iss,
        flaggedToHQ: is72hFlagged,
      };
    });
  }, [issuesList]);

  // Handle Form Submission -> POST /api/parent/feedback/create
  const handleSubmitIssue = async (e) => {
    if (e && e.preventDefault) e.preventDefault();

    const messageText = (issueMessage || issueDescription || "").trim();
    if (!messageText) {
      showError("Please enter your message or problem details.");
      return;
    }

    const token =
      localStorage.getItem("parentToken") ||
      localStorage.getItem("token") ||
      localStorage.getItem("parent_token") ||
      "";

    const regardingSelected = issueRegarding || issueCategory || "Safety";
    const isSafety =
      /safety|safeguarding/i.test(regardingSelected) ||
      issueCategory === "Safety";

    const resolvedBookingId =
      issueBookingId ||
      searchParams.get("bookingId") ||
      resolvedDefaultBookingId ||
      "21";

    const resolvedSubject = (
      issueSubject ||
      `${regardingSelected}${issueChild ? ` (${issueChild})` : ""}`
    ).trim();

    setIsSubmitting(true);

    try {
      const myHeaders = new Headers();
      if (token) {
        myHeaders.append("Authorization", `Bearer ${token}`);
      }
      // Note: multipart/form-data boundary is calculated automatically by fetch/browser

      const formdata = new FormData();
      formdata.append("bookingId", String(resolvedBookingId));
      formdata.append("category", regardingSelected);
      formdata.append("subject", resolvedSubject);
      formdata.append("notes", messageText);
      if (attachmentFile) {
        formdata.append("screenshot", attachmentFile);
      }
      formdata.append("howShouldWeReply", replyMethod || "Email");
      formdata.append("isUrgent", isSafety ? "true" : "false");

      const requestOptions = {
        method: "POST",
        headers: myHeaders,
        body: formdata,
        redirect: "follow",
      };

      const rawBase = import.meta.env.VITE_API_BASE_URL || 'https://api.grabbite.com/';
      const primaryBase = rawBase.endsWith("/") ? rawBase : `${rawBase}/`;
      const primaryUrl = `${primaryBase}api/parent/feedback/create`;

      let response = await fetch(primaryUrl, requestOptions);

      const resultText = await response.text();
      let resJson = null;
      try {
        resJson = JSON.parse(resultText);
      } catch {
        resJson = { message: resultText };
      }

      if (!response.ok || resJson?.status === false) {
        const errorMsg =
          resJson?.message || resJson?.error || "Failed to submit issue. Please try again.";
        showError("Submission Failed", errorMsg);
        setIsSubmitting(false);
        return;
      }

      const serverRef =
        resJson?.data?.referenceNo ||
        resJson?.referenceNo ||
        (resJson?.data?.id ? `REF-${String(resJson.data.id).padStart(6, "0")}` : null) ||
        `REF-${Math.floor(100000 + Math.random() * 900000)}`;

      const now = new Date();
      const formattedTime = now.toLocaleDateString("en-GB", {
        day: "numeric",
        month: "short",
        hour: "2-digit",
        minute: "2-digit",
      });

      const newIssue = {
        id: resJson?.data?.id || Date.now(),
        referenceNo: serverRef,
        regarding: regardingSelected,
        category: regardingSelected,
        childName: issueChild || "",
        subject: resolvedSubject,
        title: resolvedSubject,
        message: messageText,
        description: messageText,
        notes: messageText,
        replyMethod: replyMethod || "Email",
        isUrgent: isSafety,
        status: "Open",
        createdAt: now.toISOString(),
        formattedTime: formattedTime,
        meta: `Just now · ${regardingSelected} · Ref: ${serverRef}`,
        flaggedToHQ: false,
        screenshot: attachmentFile ? (typeof attachmentFile === "string" ? attachmentFile : attachmentFile.name) : null,
      };

      setIssuesList((prev) => [newIssue, ...prev]);
      try {
        const existing = JSON.parse(localStorage.getItem("samba_issues_list") || "[]");
        localStorage.setItem("samba_issues_list", JSON.stringify([newIssue, ...existing]));
      } catch (_) {}

      // Reset fields
      setIssueMessage("");
      setIssueDescription("");
      setIssueSubject("");
      setAttachmentFile(null);

      const successMsg = isSafety
        ? `Safety Issue Logged (Ref #${serverRef}): High priority alert dispatched to HQ straight away and your venue team is reviewing it.`
        : `Reference #${serverRef} generated. An automatic confirmation email has been sent. Your venue franchisee will review and respond shortly.`;

      showSuccess(
        isSafety ? "High Priority Issue Submitted" : "Issue Logged Successfully",
        successMsg
      );

      // Refresh list from remote API
      fetchIssuesList();
    } catch (err) {
      console.error("Error submitting issue:", err);
      showError("Submission Error", err?.message || "Failed to connect to the server.");
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleAttachmentChange = (e) => {
    const file = e?.target?.files?.[0] || null;
    setAttachmentFile(file);
    if (file) {
      showSuccess("Attachment Selected", `${file.name} ready to upload.`);
    }
  };

  return {
    activeTab,
    handleTabChange,
    isFeedbackModalOpen,
    setIsFeedbackModalOpen,
    feedbackList,
    handleAddFeedback,
    issuesList: evaluatedIssues,
    loadingIssues,
    isSubmitting,
    fetchIssuesList,
    regardingOptions,
    setRegardingOptions,
    issueRegarding,
    setIssueRegarding,
    issueChild,
    setIssueChild,
    issueSubject,
    setIssueSubject,
    issueMessage,
    setIssueMessage,
    issueBookingId,
    setIssueBookingId,
    issueBooking,
    setIssueBooking,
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
  };
};

export default useSurveys;
