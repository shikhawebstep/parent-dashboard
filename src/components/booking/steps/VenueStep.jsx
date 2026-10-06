import Select from "react-select";
import { useStep } from "../../../context/StepContext";


export default function VenueStep() {
  const { formData, setFormData, data } = useStep();

  const serviceOptions = Array.isArray(data) ? data.map((item) => ({
    value: item.venueId,
    label: item.address
  })) : [];



  return (
    <div className="max-w-[696px] mx-auto poppins px-1 sm:px-0">
      <h2 className="text-[17px] sm:text-[20px] md:text-[24px] font-semibold poppins text-center mb-3 sm:mb-4">
        In which venue do you want to book?
      </h2>

      <label className="text-[#282829] poppins text-[13.5px] sm:text-[15px] md:text-[16px] block mb-1.5 sm:mb-2">
        Select venue
      </label>

      <Select
        options={serviceOptions}
        value={serviceOptions.find(
          (opt) => opt.value === formData.venue
        )}
        onChange={(selected) =>
          setFormData({ ...formData, venue: selected?.value })
        }
        placeholder="Choose a venue"
        className="poppins"
        styles={{
          control: (base) => ({
            ...base,
            minHeight: "48px",
            borderRadius: "6px",
            borderColor: "#EBEBEB",
            fontFamily: "poppins",
          }),
          option: (provided, state) => ({
            ...provided,
            fontFamily: "poppins",
          }),
        }}
      />
    </div>
  );
}
