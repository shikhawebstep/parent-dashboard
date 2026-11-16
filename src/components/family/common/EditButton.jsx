import React from 'react';
import ImageIcon from '../../common/ImageIcon';

const EditButton = ({ onClick }) => (
  <button
    type="button"
    onClick={onClick}
    className="flex items-center gap-1 sm:gap-1.5 text-[11px] sm:text-[14px] font-bold text-[#00A6E3] hover:underline cursor-pointer shrink-0"
  >
    <ImageIcon name="icon-edit-pencil-cyan" size={11} className="w-2.5 sm:w-3 h-auto" />
    <span>Edit</span>
  </button>
);

export default EditButton;
