import React from 'react';

export const PhoneFrame = ({ children }) => {
  return (
    <div className="mobile-app-root">
      <div className="mobile-device-shell">
        <div className="mobile-screen-body">
          {children}
        </div>
      </div>
    </div>
  );
};
