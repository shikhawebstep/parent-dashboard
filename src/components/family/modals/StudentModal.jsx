import React, { useState, useEffect } from "react";
import { X } from "lucide-react";
import { showSuccess, showError } from "../../../../utils/swalHelper";

const inputClass = (hasError) =>
  `w-full p-3 border ${
    hasError ? "border-red-500" : "border-[#E2E1E5]"
  } rounded-[14px] focus:outline-none focus:border-[#042C89] text-[#383A46] text-sm bg-white transition-colors`;

const labelClass = "text-xs font-bold text-[#042C89] uppercase tracking-wider mb-1.5 block";

const calculateAge = (dob) => {
  if (!dob) return "";
  const parts = String(dob).split(/[-/]/);
  let year, month, day;
  if (parts.length === 3) {
    if (parts[0].length === 4) {
      year = Number(parts[0]);
      month = Number(parts[1]);
      day = Number(parts[2]);
    } else {
      day = Number(parts[0]);
      month = Number(parts[1]);
      year = Number(parts[2]);
    }
  } else {
    return "";
  }
  const today = new Date();
  let age = today.getFullYear() - year;
  const m = today.getMonth() + 1 - month;
  if (m < 0 || (m === 0 && today.getDate() < day)) {
    age--;
  }
  return age >= 0 ? age : 0;
};

const formatToIsoDate = (val) => {
  if (!val) return "";
  if (/^\d{4}-\d{2}-\d{2}$/.test(val)) return val;
  const parts = String(val).split(/[-/]/);
  if (parts.length === 3) {
    if (parts[0].length === 4) {
      return `${parts[0]}-${parts[1].padStart(2, "0")}-${parts[2].padStart(2, "0")}`;
    }
    return `${parts[2]}-${parts[1].padStart(2, "0")}-${parts[0].padStart(2, "0")}`;
  }
  return "";
};

const StudentModal = ({ isOpen, onClose, student = null, onSuccess }) => {
  const isEdit = !!student;

  const [formData, setFormData] = useState({
    studentFirstName: "",
    studentLastName: "",
    dateOfBirth: "",
    age: "",
    gender: "male",
    medicalInformation: "NA",
  });
  const [errors, setErrors] = useState({});
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    if (isOpen) {
      if (student) {
        const isoDob = formatToIsoDate(student.dateOfBirth || student.dob);
        setFormData({
          studentFirstName: student.studentFirstName || student.firstName || "",
          studentLastName: student.studentLastName || student.lastName || "",
          dateOfBirth: isoDob,
          age: student.age || (isoDob ? calculateAge(isoDob) : 5),
          gender: (student.gender || "male").toLowerCase(),
          medicalInformation: student.medicalInformation || "NA",
        });
      } else {
        setFormData({
          studentFirstName: "",
          studentLastName: "",
          dateOfBirth: "",
          age: "",
          gender: "male",
          medicalInformation: "NA",
        });
      }
      setErrors({});
    }
  }, [isOpen, student]);

  if (!isOpen) return null;

  const handleChange = (field, value) => {
    setFormData((prev) => {
      const next = { ...prev, [field]: value };
      if (field === "dateOfBirth") {
        const computed = calculateAge(value);
        if (computed !== "") next.age = computed;
      }
      return next;
    });
    if (errors[field]) {
      setErrors((prev) => ({ ...prev, [field]: null }));
    }
  };

  const validate = () => {
    const errs = {};
    if (!formData.studentFirstName.trim()) errs.studentFirstName = "First name is required";
    if (!formData.studentLastName.trim()) errs.studentLastName = "Last name is required";
    if (!formData.dateOfBirth) errs.dateOfBirth = "Date of birth is required";
    if (formData.age === "" || isNaN(formData.age)) errs.age = "Valid age is required";
    setErrors(errs);
    return Object.keys(errs).length === 0;
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!validate()) return;

    setSubmitting(true);
    const token =
      localStorage.getItem("parentToken") ||
      localStorage.getItem("parent_token") ||
      localStorage.getItem("token");

    const rawBaseUrl = import.meta.env.VITE_API_BASE_URL || "http://localhost:5000/";
    const primaryBase = rawBaseUrl.endsWith("/") ? rawBaseUrl : `${rawBaseUrl}/`;

    const adminMetaId = student?.adminMetaId || student?.id || student?._id;
    const url = isEdit
      ? `${primaryBase}api/parent/my-family/student/${adminMetaId}`
      : `${primaryBase}api/parent/my-family/student`;

    const method = isEdit ? "PUT" : "POST";

    const payload = {
      studentFirstName: formData.studentFirstName.trim(),
      studentLastName: formData.studentLastName.trim(),
      dateOfBirth: formData.dateOfBirth,
      age: Number(formData.age),
      gender: formData.gender,
      medicalInformation: formData.medicalInformation.trim() || "NA",
    };

    try {
      let response;
      try {
        response = await fetch(url, {
          method,
          headers: {
            Authorization: `Bearer ${token}`,
            "Content-Type": "application/json",
          },
          body: JSON.stringify(payload),
        });
      } catch (fetchErr) {
        if (!primaryBase.includes("localhost:5000")) {
          const fallbackUrl = isEdit
            ? `http://localhost:5000/api/parent/my-family/student/${adminMetaId}`
            : `http://localhost:5000/api/parent/my-family/student`;
          response = await fetch(fallbackUrl, {
            method,
            headers: {
              Authorization: `Bearer ${token}`,
              "Content-Type": "application/json",
            },
            body: JSON.stringify(payload),
          });
        } else {
          throw fetchErr;
        }
      }

      let resJson = {};
      try {
        resJson = await response.json();
      } catch {
        resJson = {};
      }

      if (!response.ok || resJson?.status === false) {
        throw new Error(resJson?.message || `Failed to ${isEdit ? "update" : "add"} child`);
      }

      showSuccess(
        isEdit ? "Child Updated" : "Child Added",
        resJson?.message || `${payload.studentFirstName}'s details have been saved successfully.`
      );
      onSuccess?.();
      onClose();
    } catch (err) {
      console.error("Student submit error:", err);
      showError("Error", err?.message || "Something went wrong. Please try again.");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="fixed inset-0 z-[120] flex items-center justify-center p-4 bg-black/45 backdrop-blur-xs animate-fadeIn">
      <div className="bg-white rounded-[28px] p-6 sm:p-8 max-w-[560px] w-full max-h-[calc(100vh-2rem)] overflow-y-auto no-scrollbar shadow-2xl relative animate-scaleIn">
        {/* Close Button */}
        <button
          onClick={onClose}
          type="button"
          disabled={submitting}
          className="absolute top-6 right-6 w-9 h-9 rounded-full bg-gray-100 hover:bg-gray-200 text-[#042C89] flex items-center justify-center transition cursor-pointer"
        >
          <X size={18} />
        </button>

        {/* Header */}
        <div className="mb-6">
          <span className="text-[11px] font-bold text-[#00A6E3] uppercase tracking-wider block mb-1">
            Child Information
          </span>
          <h2 className="text-2xl font-poppins font-bold text-[#042C89]">
            {isEdit ? `Edit ${formData.studentFirstName || "Child"}` : "Add a child"}
          </h2>
          <p className="text-xs text-[#797A88] mt-1">
            {isEdit
              ? "Update your child's profile and medical notes."
              : "Register a new child to your Samba Connect family account."}
          </p>
        </div>

        {/* Form */}
        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className={labelClass}>First Name *</label>
              <input
                type="text"
                value={formData.studentFirstName}
                onChange={(e) => handleChange("studentFirstName", e.target.value)}
                placeholder="Enter first name"
                className={inputClass(!!errors.studentFirstName)}
                disabled={submitting}
              />
              {errors.studentFirstName && (
                <p className="text-xs text-red-500 mt-1 font-semibold">{errors.studentFirstName}</p>
              )}
            </div>

            <div>
              <label className={labelClass}>Last Name *</label>
              <input
                type="text"
                value={formData.studentLastName}
                onChange={(e) => handleChange("studentLastName", e.target.value)}
                placeholder="Enter last name"
                className={inputClass(!!errors.studentLastName)}
                disabled={submitting}
              />
              {errors.studentLastName && (
                <p className="text-xs text-red-500 mt-1 font-semibold">{errors.studentLastName}</p>
              )}
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div className="sm:col-span-2">
              <label className={labelClass}>Date of Birth *</label>
              <input
                type="date"
                placeholder="DD/MM/YYYY"
                value={formData.dateOfBirth}
                onChange={(e) => handleChange("dateOfBirth", e.target.value)}
                className={inputClass(!!errors.dateOfBirth)}
                disabled={submitting}
              />
              {errors.dateOfBirth && (
                <p className="text-xs text-red-500 mt-1 font-semibold">{errors.dateOfBirth}</p>
              )}
            </div>

            <div>
              <label className={labelClass}>Age *</label>
              <input
                type="number"
                min="2"
                max="18"
                placeholder="Auto calculated"
                value={formData.age}
                onChange={(e) => handleChange("age", e.target.value)}
                className={inputClass(!!errors.age)}
                disabled={submitting}
              />
              {errors.age && (
                <p className="text-xs text-red-500 mt-1 font-semibold">{errors.age}</p>
              )}
            </div>
          </div>

          <div>
            <label className={labelClass}>Gender</label>
            <select
              value={formData.gender}
              onChange={(e) => handleChange("gender", e.target.value)}
              className={inputClass(false)}
              disabled={submitting}
            >
              <option value="male">Boy (Male)</option>
              <option value="female">Girl (Female)</option>
              <option value="other">Other / Prefer not to say</option>
            </select>
          </div>

          <div>
            <label className={labelClass}>Medical Information & Allergies</label>
            <textarea
              rows={3}
              value={formData.medicalInformation}
              onChange={(e) => handleChange("medicalInformation", e.target.value)}
              placeholder="Enter any medical conditions or allergies (optional)"
              className={`${inputClass(false)} resize-none`}
              disabled={submitting}
            />
            <p className="text-[11px] text-[#797A88] mt-1">
              Confidential — only shared with verified coaching staff during sessions.
            </p>
          </div>

          {/* Action Buttons */}
          <div className="flex items-center justify-end gap-3 pt-4 border-t border-[#042C89]/10">
            <button
              type="button"
              onClick={onClose}
              disabled={submitting}
              className="h-11 px-5 rounded-full border border-gray-300 text-gray-700 font-bold text-sm hover:bg-gray-50 transition cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={submitting}
              className="h-11 px-7 rounded-full bg-[#042C89] hover:bg-[#032063] text-white font-bold text-sm transition cursor-pointer disabled:opacity-60 flex items-center gap-2"
            >
              {submitting ? (
                <span>Saving...</span>
              ) : (
                <span>{isEdit ? "Update Child" : "Add Child"}</span>
              )}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};

export default StudentModal;
