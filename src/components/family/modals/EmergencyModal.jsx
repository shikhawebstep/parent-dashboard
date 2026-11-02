import React, { useState, useEffect } from "react";
import { X } from "lucide-react";
import { showSuccess, showError } from "../../../../utils/swalHelper";

const inputClass = (hasError) =>
  `w-full p-3 border ${
    hasError ? "border-red-500" : "border-[#E2E1E5]"
  } rounded-[14px] focus:outline-none focus:border-[#042C89] text-[#383A46] text-sm bg-white transition-colors`;

const labelClass = "text-xs font-bold text-[#042C89] uppercase tracking-wider mb-1.5 block";

const EmergencyModal = ({ isOpen, onClose, contact = null, onSuccess }) => {
  const [formData, setFormData] = useState({
    emergencyFirstName: "",
    emergencyLastName: "",
    emergencyPhoneNumber: "",
    emergencyRelation: "Grandmother",
  });
  const [errors, setErrors] = useState({});
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    if (isOpen && contact) {
      setFormData({
        emergencyFirstName: contact.emergencyFirstName || contact.firstName || "",
        emergencyLastName: contact.emergencyLastName || contact.lastName || "",
        emergencyPhoneNumber:
          contact.emergencyPhoneNumber || contact.phoneNumber || contact.phone || "",
        emergencyRelation: contact.emergencyRelation || contact.relationship || "Grandmother",
      });
      setErrors({});
    }
  }, [isOpen, contact]);

  if (!isOpen) return null;

  const handleChange = (field, value) => {
    setFormData((prev) => ({ ...prev, [field]: value }));
    if (errors[field]) {
      setErrors((prev) => ({ ...prev, [field]: null }));
    }
  };

  const validate = () => {
    const errs = {};
    if (!formData.emergencyFirstName.trim()) errs.emergencyFirstName = "First name is required";
    if (!formData.emergencyLastName.trim()) errs.emergencyLastName = "Last name is required";
    if (!formData.emergencyPhoneNumber.trim()) errs.emergencyPhoneNumber = "Phone number is required";
    if (!formData.emergencyRelation.trim()) errs.emergencyRelation = "Relationship is required";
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

    const emergencyId = contact?.emergencyId || contact?.id || contact?._id || 1;
    const url = `${primaryBase}api/parent/my-family/emergency/${emergencyId}`;

    const payload = {
      emergencyFirstName: formData.emergencyFirstName.trim(),
      emergencyLastName: formData.emergencyLastName.trim(),
      emergencyPhoneNumber: formData.emergencyPhoneNumber.trim(),
      emergencyRelation: formData.emergencyRelation.trim(),
    };

    try {
      let response;
      try {
        response = await fetch(url, {
          method: "PUT",
          headers: {
            Authorization: `Bearer ${token}`,
            "Content-Type": "application/json",
          },
          body: JSON.stringify(payload),
        });
      } catch (fetchErr) {
        if (!primaryBase.includes("localhost:5000")) {
          response = await fetch(`http://localhost:5000/api/parent/my-family/emergency/${emergencyId}`, {
            method: "PUT",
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
        throw new Error(resJson?.message || "Failed to update emergency contact");
      }

      showSuccess(
        "Emergency Contact Updated",
        resJson?.message || `${payload.emergencyFirstName}'s details have been updated successfully.`
      );
      onSuccess?.();
      onClose();
    } catch (err) {
      console.error("Emergency contact update error:", err);
      showError("Error", err?.message || "Something went wrong. Please try again.");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="fixed inset-0 z-[120] flex items-center justify-center p-4 bg-black/45 backdrop-blur-xs animate-fadeIn">
      <div className="bg-white rounded-[28px] p-6 sm:p-8 max-w-[540px] w-full max-h-[calc(100vh-2rem)] overflow-y-auto no-scrollbar shadow-2xl relative animate-scaleIn">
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
            Emergency Contact
          </span>
          <h2 className="text-2xl font-poppins font-bold text-[#042C89]">
            Edit Emergency Contact
          </h2>
          <p className="text-xs text-[#797A88] mt-1">
            Contacted in the unlikely event parents/carers cannot be reached.
          </p>
        </div>

        {/* Form */}
        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className={labelClass}>First Name *</label>
              <input
                type="text"
                value={formData.emergencyFirstName}
                onChange={(e) => handleChange("emergencyFirstName", e.target.value)}
                placeholder="e.g. Anita"
                className={inputClass(!!errors.emergencyFirstName)}
                disabled={submitting}
              />
              {errors.emergencyFirstName && (
                <p className="text-xs text-red-500 mt-1 font-semibold">{errors.emergencyFirstName}</p>
              )}
            </div>

            <div>
              <label className={labelClass}>Last Name *</label>
              <input
                type="text"
                value={formData.emergencyLastName}
                onChange={(e) => handleChange("emergencyLastName", e.target.value)}
                placeholder="e.g. Sharma"
                className={inputClass(!!errors.emergencyLastName)}
                disabled={submitting}
              />
              {errors.emergencyLastName && (
                <p className="text-xs text-red-500 mt-1 font-semibold">{errors.emergencyLastName}</p>
              )}
            </div>
          </div>

          <div>
            <label className={labelClass}>Emergency Phone Number *</label>
            <input
              type="tel"
              value={formData.emergencyPhoneNumber}
              onChange={(e) => handleChange("emergencyPhoneNumber", e.target.value)}
              placeholder="e.g. +44 7000111222"
              className={inputClass(!!errors.emergencyPhoneNumber)}
              disabled={submitting}
            />
            {errors.emergencyPhoneNumber && (
              <p className="text-xs text-red-500 mt-1 font-semibold">{errors.emergencyPhoneNumber}</p>
            )}
          </div>

          <div>
            <label className={labelClass}>Relationship to Child *</label>
            <input
              type="text"
              value={formData.emergencyRelation}
              onChange={(e) => handleChange("emergencyRelation", e.target.value)}
              placeholder="e.g. Grandmother, Aunt, Family Friend"
              className={inputClass(!!errors.emergencyRelation)}
              disabled={submitting}
            />
            {errors.emergencyRelation && (
              <p className="text-xs text-red-500 mt-1 font-semibold">{errors.emergencyRelation}</p>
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
                <span>Update Contact</span>
              )}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};

export default EmergencyModal;
