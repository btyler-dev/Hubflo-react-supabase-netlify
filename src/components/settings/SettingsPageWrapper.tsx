import React from 'react';

interface SettingsPageWrapperProps {
  children: React.ReactNode;
}

const SettingsPageWrapper: React.FC<SettingsPageWrapperProps> = ({ children }) => {
  // This component extracts the content from pages that use SettingsLayout
  // by rendering the children and extracting just the content part
  
  if (React.isValidElement(children) && children.props?.children) {
    return <div className="max-w-4xl">{children.props.children}</div>;
  }
  
  // Fallback: render as-is
  return <div className="max-w-4xl">{children}</div>;
};

export default SettingsPageWrapper; 