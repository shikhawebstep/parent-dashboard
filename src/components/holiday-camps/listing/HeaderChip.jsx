import React from 'react';
import ImageIcon from '../../common/ImageIcon';

/**
 * `icon` = PNG name (rendered white on the navy header)
 * `lucide` = fallback lucide component when no PNG exists (e.g. parking)
 */
const HeaderChip = ({ icon, lucide: Lucide, children, href, onClick }) => {
    const cls =
        'inline-flex items-center gap-1.5 px-3.5 py-2 rounded-full bg-white/10 hover:bg-white/20 min-h-[40px] text-white text-[13px] font-bold transition-colors cursor-pointer';
    const glyph = Lucide ? <Lucide size={14} /> : <ImageIcon name={icon} size={14} white />;

    if (href) {
        return (
            <a href={href} target="_blank" rel="noreferrer" className={cls}>
                {glyph}
                <span>{children}</span>
            </a>
        );
    }
    return (
        <button type="button" onClick={onClick} className={cls}>
            {glyph}
            <span>{children}</span>
        </button>
    );
};

export default HeaderChip;
