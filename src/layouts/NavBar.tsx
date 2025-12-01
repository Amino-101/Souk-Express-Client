// src/components/NavBar.tsx
import React from "react";
import useGeneralSettings from "../hooks/useGeneralSettings";

const NavBar: React.FC = () => {
  const { user, loading, error } = useGeneralSettings();

  let content: string = "Marketplace";
  if (loading) {
    content = "Loading…";
  } else if (error) {
    content = "Error";
  } else if (user) {
    content = user.marketplaceName;
  }

  return (
    <header className="w-full h-16 bg-white shadow flex items-center justify-between px-6">
      {/* Marketplace Name */}
      <h1 className="text-lg font-semibold text-bg-main">{content}</h1>

      {/* Action Buttons */}
      <div className="flex gap-4">
        <button className="secondary-button">View Marketplace</button>
        <button className="main-button">Go Live</button>
      </div>
    </header>
  );
};

export default NavBar;
