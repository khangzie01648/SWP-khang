import React from 'react';
import './MeteorBackground.css';

const MeteorBackground: React.FC = () => {
    // Reverted to 40 meteors as requested
    const meteors = Array.from({ length: 40 }, (_, i) => i);

    return (
        <div className="meteor-background-container">
            <div className="stars"></div>
            <div className="shooting-stars">
                {meteors.map((i) => (
                    <span key={i} style={{ '--i': i } as React.CSSProperties}></span>
                ))}
            </div>
            <div className="bg-glow"></div>
        </div>
    );
};

export default MeteorBackground;
