import React from 'react';

const IMG = '/Samba-connect-images';

/**
 * Renders one of the PNG icons from /Samba-connect-images.
 * `white` turns a navy/cyan icon white (for navy backgrounds / selected states).
 */
const ImageIcon = ({ name, size = 14, white = false, className = '' }) => (
    <img
        src={`${IMG}/${name}.png`}
        alt=""
        aria-hidden="true"
        width={size}
        height={size}
        draggable={false}
        className={`shrink-0 object-contain ${white ? 'brightness-0 invert' : ''} ${className}`}
        style={{ width: size, height: size }}
    />
);

export default ImageIcon;
