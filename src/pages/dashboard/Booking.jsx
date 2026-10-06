import { ArrowLeft } from "lucide-react";
import Stepper from "../../components/booking/Stepper";
import StepNavigation from "../../components/booking/steps/StepNavigation";
import StepRenderer from "../../components/booking/steps/StepRendrer";
import BookFreeTrial from "../../components/booking/BookFreeTrial";
import { useNavigate } from "react-router-dom";

export default function Booking() {
   const navigate = useNavigate();
   const handleBack = () => {
        navigate(-1);
    };
  return (
    <div className="md:p-6 p-3 sm:p-4">
      <div className="bg-[#125294] rounded-[16px] sm:rounded-[20px] p-3 sm:p-4">
          <div className="flex gap-2 items-center"> <ArrowLeft size={20} className="text-white cursor-pointer" onClick={handleBack}/>
            <h3 className="text-[20px] sm:text-[24px] text-white font-bold">Booking</h3></div>
        </div>
      <div className="p-3.5 sm:p-6 bg-white poppins border rounded-[16px] sm:rounded-[20px] mt-3.5 sm:mt-6 border-[#D3D3D3] space-y-4 sm:space-y-8">
        <Stepper />
        <StepRenderer />
        <StepNavigation />
      </div>
      {/* <BookFreeTrial /> */}

    </div>
  );
}