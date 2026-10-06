import React from 'react';
import { Copy, Share2, Smartphone, Mail, Facebook, Instagram, Linkedin } from 'lucide-react';
import { showSuccess, showError } from "../../../utils/swalHelper";
import PhoneInput from "react-phone-input-2";
import "react-phone-input-2/lib/style.css";
import { useState } from "react";
import { useProfile } from "../../context/ProfileContext";
import Loader from "../Loader";
const ReferFriendTab = () => {
    const { profile } = useProfile();
    const [formData, setFormData] = useState({
        firstName: "",
        lastName: "",
        email: "",
        phone: "",
    });

    const [errors, setErrors] = useState({
        firstName: "",
        lastName: "",
        email: "",
        phone: "",
    });
    const [dialCodes, setDialCodes] = useState("+1");
    const [loading, setLoading] = useState(false);
    const handleChange = (e) => {
        const { name, value } = e.target;
        setFormData({
            ...formData,
            [name]: value,
        });
        setErrors({
            ...errors,
            [name]: "",
        });
    };
    const referalCode = profile?.accountInfo?.referralLink || 'N/A';

    const handleCopy = () => {
        navigator.clipboard.writeText(`${referalCode}`);
    };

    const validateEmail = (email) => {
        const re = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
        return re.test(email);
    };
    const validateForm = () => {
        if (!formData.firstName) {
            setErrors({
                ...errors,
                firstName: "First name is required",
            });
            return false;
        }
        if (!formData.lastName) {
            setErrors({
                ...errors,
                lastName: "Last name is required",
            });
            return false;
        }
        if (!formData.email || !validateEmail(formData.email)) {
            setErrors({
                ...errors,
                email: "Email is required",
            });
            return false;
        }
        if (!formData.phone) {
            setErrors({
                ...errors,
                phone: "Phone is required",
            });
            return false;
        }
        return true;
    };

    const handleSubmit = (e) => {
        e.preventDefault();

        const isValid = validateForm();
        if (!isValid) return;

        const token = localStorage.getItem("parentToken");
        const API_URL = import.meta.env.VITE_API_BASE_URL;

        setLoading(true);

        fetch(`${API_URL}api/parent/referral/create`, {
            method: "POST",
            headers: {
                "Content-Type": "application/json",
                Authorization: `Bearer ${token}`,
            },
            body: JSON.stringify({
                firstName: formData.firstName,
                lastName: formData.lastName,
                email: formData.email,
                phone: formData.phone,
            }),
        })
            .then(async (response) => {
                const data = await response.json();

                if (!response.ok) {
                    throw new Error(data.message || "Something went wrong");
                }

                return data;
            })
            .then((result) => {
                showSuccess("Success!", result.message || "Referral submitted successfully 🎉");

                // optional: reset form
                setFormData({
                    firstName: "",
                    lastName: "",
                    email: "",
                    phone: "",
                });
            })
            .catch((error) => {
                showError("Oops!", error.message || "Failed to submit referral");
            })
            .finally(() => setLoading(false));
    };

    if (loading) {
        return <Loader />
    }
    return (
        <>
            <div className="bg-white rounded-[20px] sm:rounded-[30px] p-3.5 sm:p-5 md:p-6 border-0 md:border border-gray-100">
                <div className="md:flex md:items-center xl:items-start lg:gap-12 gap-5">
                    {/* Left Column: Blue Card */}
                    <div style={{ backgroundImage: 'url(/assets/Referr.png)' }} className="bg-cover bg-center rounded-[20px] sm:rounded-[30px] md:w-[525px] w-full p-4 sm:p-6 md:p-8 py-8 md:py-14 text-white relative overflow-hidden flex flex-col items-center text-center justify-center min-h-[320px] sm:min-h-[380px] md:min-h-[400px]">
                        <div className='w-full m-auto max-w-[90px] sm:max-w-[110px]'>
                            <img src="/assets/rewards.png" alt="" />
                        </div>

                        <h2 className="2xl:text-[36px] text-[22px] sm:text-[26px] recline font-bold md:leading-[35px] leading-[28px] mt-5 sm:mt-8 md:mb-2">Refer your friends<br />and get benefits!</h2>
                        <p className="text-[13.5px] sm:text-[16px] font-normal 2xl:my-8 my-3 sm:my-5">
                            Lorem ipsum dolor sit amet consectetur. <br className='2xl:block hidden' /> Pellentesque bibendum id duis <br className='2xl:block hidden' /> sit mi lobortis dictum consectetur venenatis.
                        </p>
                        <span className='text-[14px] sm:text-[16px]'>Copy Link</span>
                        <div className="w-full relative mt-2 bg-[#175299] rounded-lg p-1 justify-between flex items-center border border-[#1e4bb5]">
                            <div className="flex-1 px-3 py-1.5 sm:py-2 text-left text-xs sm:text-sm text-gray-300 truncate">
                                {`${referalCode}`}
                            </div>
                            <button onClick={handleCopy} className="p-2 hover:text-white bg-[#042C89] rounded-full h-8 w-8 sm:h-10 sm:w-10 flex items-center justify-center text-gray-400 shrink-0">
                                <Copy size={15} className='text-white' />
                            </button>
                        </div>
                    </div>

                    {/* Right Column: Form & Share */}
                    <div className="flex flex-col justify-center py-3 sm:py-4 mt-4 md:mt-0">
                        <div className="mb-6 sm:mb-8">
                            <h3 className="text-[#282829] font-bold text-[20px] sm:text-[24px] mb-3 sm:mb-4">Share</h3>
                            <div className="flex gap-2.5 sm:gap-4 flex-wrap">
                                <a href={`whatsapp://send?text=${encodeURIComponent("Join us using my referral link: " + referalCode)}`} target="_blank" rel="noreferrer" className="w-9 h-9 sm:w-10 sm:h-10 rounded-full bg-[#0DD180] text-white flex items-center justify-center hover:bg-[#0bb56e] transition-colors">
                                    <Smartphone size={18} />
                                </a>
                                <a href={`mailto:?subject=${encodeURIComponent("Join me!")}&body=${encodeURIComponent("Use my referral link: " + referalCode)}`} className="w-9 h-9 sm:w-10 sm:h-10 rounded-full bg-[#0DD180] text-white flex items-center justify-center hover:bg-[#0bb56e] transition-colors">
                                    <Mail size={18} />
                                </a>
                                <a href={`https://www.facebook.com/sharer/sharer.php?u=${encodeURIComponent(referalCode)}`} target="_blank" rel="noreferrer" className="w-9 h-9 sm:w-10 sm:h-10 rounded-full bg-[#0DD180] text-white flex items-center justify-center hover:bg-[#0bb56e] transition-colors">
                                    <Facebook size={18} />
                                </a>
                                <a title="Copy Link for Instagram" onClick={(e) => { e.preventDefault(); handleCopy(); showSuccess("Success", "Link copied for Instagram!"); }} href="#" className="w-9 h-9 sm:w-10 sm:h-10 rounded-full bg-[#0DD180] text-white flex items-center justify-center hover:bg-[#0bb56e] transition-colors">
                                    <Instagram size={18} />
                                </a>
                                <a href={`https://www.linkedin.com/sharing/share-offsite/?url=${encodeURIComponent(referalCode)}`} target="_blank" rel="noreferrer" className="w-9 h-9 sm:w-10 sm:h-10 rounded-full bg-[#0DD180] text-white flex items-center justify-center hover:bg-[#0bb56e] transition-colors">
                                    <Linkedin size={18} />
                                </a>
                            </div>
                        </div>

                        <div>
                            <h3 className="text-[#282829] font-bold text-[18px] sm:text-[24px] mb-2">Or send us the referee details</h3>
                            <p className="text-[#87838D] text-[14px] sm:text-[18px] mb-4 sm:mb-6">
                                Prefer to send us their details? Use the form below and we'll contact directly your friend for you and if <br className='hidden md:block' /> they sign up, we'll let you know.
                            </p>

                            <form className="space-y-4 sm:space-y-6" onSubmit={handleSubmit}>
                                <div className="grid grid-cols-1 lg:grid-cols-2 gap-3 sm:gap-4">
                                    <div className="space-y-1">
                                        <label className="text-[13.5px] sm:text-[16px] font-semibold text-[#282829]">First name</label>
                                        <input
                                            type="text"
                                            name='firstName'
                                            onChange={handleChange}
                                            value={formData.firstName}
                                            placeholder="First name"
                                            className={`w-full bg-[#F0F5FF] rounded-lg px-3 sm:px-4 py-2.5 sm:py-3 text-sm focus:ring-2 focus:ring-[#042C89] ${errors.firstName ? "border-red-500 border" : " border-none"}`}
                                        />
                                    </div>
                                    <div className="space-y-1">
                                        <label className="text-[13.5px] sm:text-[16px] font-semibold text-[#282829]">Last name</label>
                                        <input
                                            type="text"
                                            name='lastName'
                                            onChange={handleChange}
                                            value={formData.lastName}
                                            placeholder="Last name"
                                            className={`w-full bg-[#F0F5FF] rounded-lg px-3 sm:px-4 py-2.5 sm:py-3 text-sm focus:ring-2 focus:ring-[#042C89] ${errors.lastName ? "border-red-500 border" : " border-none"}`}
                                        />
                                    </div>
                                </div>

                                <div className="grid grid-cols-1 lg:grid-cols-2 gap-3 sm:gap-4 mb-5 sm:mb-8">
                                    <div className="space-y-1">
                                        <label className="text-[13.5px] sm:text-[16px] font-semibold text-[#282829]">Email</label>
                                        <input
                                            type="email"
                                            name='email'
                                            onChange={handleChange}
                                            value={formData.email}
                                            placeholder="If known"
                                            className={`w-full bg-[#F0F5FF] rounded-lg px-3 sm:px-4 py-2.5 sm:py-3 text-sm focus:ring-2 focus:ring-[#042C89] ${errors.email ? "border-red-500 border" : " border-none"}`}
                                        />
                                    </div>
                                    <div className="space-y-1">
                                        <label className="text-[13.5px] sm:text-[16px] font-semibold text-[#282829]">Phone number</label>
                                        <div className={`w-full flex bg-[#F0F5FF] items-center rounded-lg px-3 sm:px-4 py-2 sm:py-3 text-sm focus:ring-2 focus:ring-[#0496FF] outline-none ${errors.phone ? "border-red-500 border" : " border-none"}`}>
                                            <div className="w-[13%]">
                                                <PhoneInput
                                                    country="us"
                                                    value={dialCodes}
                                                    disableDropdown={true}
                                                    disableCountryCode={true}
                                                    countryCodeEditable={false}
                                                    inputStyle={{
                                                        display: "none",

                                                    }}
                                                />
                                            </div>
                                            <input
                                                type="tel"
                                                name="phone"
                                                onChange={handleChange}
                                                value={formData.phone}
                                                className={`poppins ps-3 text-[14px] outline-none w-full border-l border-gray-300`}
                                            />
                                        </div>



                                    </div>
                                </div>

                                <button
                                    type="button"
                                    disabled={loading}
                                    onClick={handleSubmit}
                                    className="bg-[#042C89] text-white w-full sm:w-auto px-8 sm:px-16 py-2.5 sm:py-3 rounded-xl font-semibold text-[15px] sm:text-[18px] hover:bg-[#032066] transition-colors mt-4 sm:mt-8"
                                >
                                    {loading ? "Submitting..." : "Submit"}
                                </button>
                            </form>
                        </div>
                    </div>
                </div>

                {/* Bottom Reward Info */}
            </div>
            <div className="bg-white rounded-[20px] sm:rounded-[30px] p-4 sm:p-6 md:p-10 flex flex-col shadowCss items-center text-center mt-6 sm:mt-8">
                <div className="flex space-x-2 mb-3 sm:mb-4">
                    <img src="/assets/reward.png" alt="" className='md:w-[100px] w-[65px] sm:w-[80px]' />
                </div>
                <h3 className="text-[#042C89] font-bold recline md:text-[36px] text-[20px] sm:text-[25px] mb-1.5 sm:mb-2">What the reward is?</h3>
                <p className="text-[#87838D] md:text-[24px] text-[14px] sm:text-[16px]">
                    Get one free month for yourself and give your friend one free month as well.
                </p>
            </div>
        </>
    );
};

export default ReferFriendTab;
