import React from 'react';
import { Plus } from 'lucide-react';

const AddCardButton = ({ label, onClick }) => (
  <button
    type="button"
    onClick={onClick}
    className="w-full h-[80px] border-[1.5px] border-dashed border-[#00A6E3] rounded-[20px] text-[15px] font-bold text-[#00A6E3] hover:bg-sky-50/40 transition flex items-center justify-center gap-2 cursor-pointer"
  >
    <Plus size={14} strokeWidth={2.5} />
    <span>{label}</span>
  </button>
);

export default AddCardButton;
