export const camps = [
    {
        id: 'wimbledon',
        name: 'Wimbledon',
        distance: '0.6 mi',
        address: 'Pelham Road, London SW19 1NX',
        mapQuery: 'Pelham+Road+London+SW19+1NX',
        groups: [
            { age: '4–7 years', label: 'Mini Samba', status: 'spaces' },
            { age: '8–12 years', label: 'Samba Stars', status: 'full' },
        ],
    },
    {
        id: 'raynes-park',
        name: 'Raynes Park',
        distance: '1.8 mi',
        address: 'Taunton Avenue, London SW20 0BH',
        mapQuery: 'Taunton+Avenue+London+SW20+0BH',
        groups: [
            { age: '4–7 years', label: 'Mini Samba', status: 'left' },
            { age: '8–12 years', label: 'Samba Stars', status: 'spaces' },
        ],
    },
];

export const statusStyles = {
    spaces: { text: 'Spaces', pill: 'bg-[#E6FAF2] text-[#00A368]', dot: 'bg-[#00D084]' },
    left: { text: '3 left', pill: 'bg-[#FFF3DC] text-[#D98A00]', dot: 'bg-[#F59E0B]' },
    full: { text: 'Full', pill: 'bg-[#FDECEC] text-[#E5484D]', dot: 'bg-[#E5484D]' },
};

export const AVAILABLE_CHILDREN = [
    {
        id: 'Leo',
        name: 'Leo Smith',
        age: 5,
        group: '4-7 years · Mini Samba',
        initial: 'L',
        avatarBg: 'bg-[#00A6E3]',
    },
    {
        id: 'Mia',
        name: 'Mia Smith',
        age: 7,
        group: '4-7 years · Mini Samba',
        initial: 'M',
        avatarBg: 'bg-[#00D084]',
    },
];

export const BASE_CAMP_PRICE = 99.0;
export const UNIFORM_PRICE = 15.0;
export const MEMBER_CREDIT = 20.0;
export const hasOpenCamps = camps.length > 0;
