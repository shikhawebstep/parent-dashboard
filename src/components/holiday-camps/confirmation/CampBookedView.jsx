import React from 'react';
import BookedHeroBanner from './BookedHeroBanner';
import BookedCampDetails from './BookedCampDetails';
import WhatToBringCard from './WhatToBringCard';
import WhatHappensNextCard from './WhatHappensNextCard';

const CampBookedView = ({ selectedChild, selectedCamp }) => (
    <div className="p-3.5 sm:p-6 lg:p-8 max-w-7xl mx-auto space-y-4 sm:space-y-8 animate-fadeIn">
        {/* CYAN HERO BANNER */}
        <BookedHeroBanner selectedChild={selectedChild} />

        {/* TWO-COLUMN DETAILS */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4 sm:gap-8 xl:gap-12 items-start">
            {/* LEFT COLUMN: Camp Details Card */}
            <BookedCampDetails selectedChild={selectedChild} selectedCamp={selectedCamp} />

            {/* RIGHT COLUMN: What to bring & What happens next */}
            <div className="space-y-4 sm:space-y-8">
                <WhatToBringCard />
                <WhatHappensNextCard />
            </div>
        </div>
    </div>
);

export default CampBookedView;
