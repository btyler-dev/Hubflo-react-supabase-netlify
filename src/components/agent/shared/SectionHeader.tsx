import React from "react";

interface SectionHeaderProps {
  icon: React.ReactNode;
  title: string;
}

const SectionHeader = ({ icon, title }: SectionHeaderProps) => {
  return (
    <div className="bg-[#fafbfc] px-5 py-4 -mx-5 -mt-5 mb-6 flex items-center gap-2 rounded-t-2xl">
      <div className="p-2 bg-amber-100 rounded-md text-amber-500">
        {icon}
      </div>
      <h3 className="text-lg font-medium">{title}</h3>
    </div>
  );
};

export default SectionHeader; 