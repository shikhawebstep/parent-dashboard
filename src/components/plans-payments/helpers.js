export const DETAIL_CARD = 'bg-white rounded-[20px] sm:rounded-[30px] p-3.5 sm:p-8 border border-[#042C89]/10';

export const TILE_STYLES = {
  attended: 'bg-[#00D084] text-white',
  away: 'bg-[#F5A524] text-white',
  next: 'bg-[#042C89] text-white',
  upcoming: 'bg-[#F5F8FD] text-[#042C89] border border-[#042C89]/10',
};

export const formatDate = (dateStr) => {
  if (!dateStr) return '';
  const d = new Date(dateStr);
  if (isNaN(d.getTime())) return String(dateStr);
  return d.toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' });
};
