import React, { useState, useEffect } from "react";
import { X } from "lucide-react";
import { showSuccess, showError } from "../../../../utils/swalHelper";

const inputClass = (hasError) =>
  `w-full p-3 border ${
    hasError ? "border-red-500" : "border-[#E2E1E5]"
  } rounded-[14px] focus:outline-none focus:border-[#042C89] text-[#383A46] text-sm bg-white transition-colors`;

const labelClass = "text-xs font-bold text-[#042C89] uppercase tracking-wider mb-1.5 block";

const ParentModal = ({ isOpen, onClose, parent = null, onSuccess }) => {
  const isEdit = !!parent;

  const [formData, setFormData] = useState({
    parentFirstName: "",
    parentLastName: "",
    parentEmail: "",
    parentPhoneNumber: "",
    relationToChild: "Mother",
  });
  const [errors, setErrors] = useState({});
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    if (isOpen) {
      if (parent) {
        setFormData({
          parentFirstName: parent.parentFirstName || parent.firstName || "",
          parentLastName: parent.parentLastName || parent.lastName || "",
          parentEmail: parent.parentEmail || parent.email || "",
          parentPhoneNumber: parent.parentPhoneNumber || parent.phoneNumber || parent.phone || "",
          relationToChild: parent.relationToChild || parent.relationship || "Mother",
        });
      } else {
        setFormData({
          parentFirstName: "",
          parentLastName: "",
          parentEmail: "",
          parentPhoneNumber: "",
          relationToChild: "Father",
        });
      }
      setErrors({});
    }
  }, [isOpen, parent]);

  if (!isOpen) return null;

  const handleChange = (field, value) => {
    setFormData((prev) => ({ ...prev, [field]: value }));
    if (errors[field]) {
      setErrors((prev) => ({ ...prev, [field]: null }));
    }
  };

  const validate = () => {
    const errs = {};
    if (!formData.parentFirstName.trim()) errs.parentFirstName = "First name is required";
    if (!formData.parentLastName.trim()) errs.parentLastName = "Last name is required";
    if (!formData.parentEmail.trim()) {
      errs.parentEmail = "Email is required";
    } else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(formData.parentEmail.trim())) {
      errs.parentEmail = "Please enter a valid email address";
    }
    if (!formData.parentPhoneNumber.trim()) errs.parentPhoneNumber = "Phone number is required";
    if (!formData.relationToChild.trim()) errs.relationToChild = "Relationship is required";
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

    const parentId = parent?.parentId || parent?.id || parent?._id;
    const url = isEdit
      ? `${primaryBase}api/parent/my-family/parent/${parentId}`
      : `${primaryBase}api/parent/my-family/parent`;

    const method = isEdit ? "PUT" : "POST";

    const payload = {
      parentFirstName: formData.parentFirstName.trim(),
      parentLastName: formData.parentLastName.trim(),
      parentEmail: formData.parentEmail.trim(),
      parentPhoneNumber: formData.parentPhoneNumber.trim(),
      relationToChild: formData.relationToChild.trim(),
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
            ? `http://localhost:5000/api/parent/my-family/parent/${parentId}`
            : `http://localhost:5000/api/parent/my-family/parent`;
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
        throw new Error(resJson?.message || `Failed to ${isEdit ? "update" : "add"} parent`);
      }

      showSuccess(
        isEdit ? "Parent Updated" : "Parent Added",
        resJson?.message || `${payload.parentFirstName}'s details have been saved successfully.`
      );
      onSuccess?.();
      onClose();
    } catch (err) {
      console.error("Parent submit error:", err);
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
            Parent & Carer Details
          </span>
          <h2 className="text-2xl font-poppins font-bold text-[#042C89]">
            {isEdit ? `Edit ${formData.parentFirstName || "Parent"}` : "Add another parent or carer"}
          </h2>
          <p className="text-xs text-[#797A88] mt-1">
            {isEdit
              ? "Update contact details and relationship to your children."
              : "Allow another parent or carer to access bookings and manage classes."}
          </p>
        </div>

        {/* Form */}
        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className={labelClass}>First Name *</label>
              <input
                type="text"
                value={formData.parentFirstName}
                onChange={(e) => handleChange("parentFirstName", e.target.value)}
                placeholder="e.g. Veena"
                className={inputClass(!!errors.parentFirstName)}
                disabled={submitting}
              />
              {errors.parentFirstName && (
                <p className="text-xs text-red-500 mt-1 font-semibold">{errors.parentFirstName}</p>
              )}
            </div>

            <div>
              <label className={labelClass}>Last Name *</label>
              <input
                type="text"
                value={formData.parentLastName}
                onChange={(e) => handleChange("parentLastName", e.target.value)}
                placeholder="e.g. Devi"
                className={inputClass(!!errors.parentLastName)}
                disabled={submitting}
              />
              {errors.parentLastName && (
                <p className="text-xs text-red-500 mt-1 font-semibold">{errors.parentLastName}</p>
              )}
            </div>
          </div>

          <div>
            <label className={labelClass}>Email Address *</label>
            <input
              type="email"
              value={formData.parentEmail}
              onChange={(e) => handleChange("parentEmail", e.target.value)}
              placeholder="e.g. veena@example.com"
              className={inputClass(!!errors.parentEmail)}
              disabled={submitting}
            />
            {errors.parentEmail && (
              <p className="text-xs text-red-500 mt-1 font-semibold">{errors.parentEmail}</p>
            )}
          </div>

          <div>
            <label className={labelClass}>Phone Number *</label>
            <input
              type="tel"
              value={formData.parentPhoneNumber}
              onChange={(e) => handleChange("parentPhoneNumber", e.target.value)}
              placeholder="e.g. +91 7876060984 or 07700 900123"
              className={inputClass(!!errors.parentPhoneNumber)}
              disabled={submitting}
            />
            {errors.parentPhoneNumber && (
              <p className="text-xs text-red-500 mt-1 font-semibold">{errors.parentPhoneNumber}</p>
            )}
          </div>

          <div>
            <label className={labelClass}>Relationship to Children *</label>
            <select
              value={formData.relationToChild}
              onChange={(e) => handleChange("relationToChild", e.target.value)}
              className={inputClass(!!errors.relationToChild)}
              disabled={submitting}
            >
              <option value="Mother">Mother / Mum</option>
              <option value="Father">Father / Dad</option>
              <option value="Stepparent">Stepparent</option>
              <option value="Guardian">Legal Guardian</option>
              <option value="Grandparent">Grandparent</option>
              <option value="Carer">Carer</option>
              <option value="Other">Other</option>
            </select>
            {errors.relationToChild && (
              <p className="text-xs text-red-500 mt-1 font-semibold">{errors.relationToChild}</p>
            )}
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
                <span>{isEdit ? "Update Details" : "Add Parent"}</span>
              )}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};

export default ParentModal;
