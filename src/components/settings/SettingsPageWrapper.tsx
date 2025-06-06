import React from 'react';

interface SettingsPageWrapperProps {
  children: React.ReactNode;
}

const SettingsPageWrapper: React.FC<SettingsPageWrapperProps> = ({ children }) => {
  // This component extracts the content from pages that use SettingsLayout
  // by rendering the children and extracting just the content part
  
  if (React.isValidElement(children)) {
    // If the child is a React element, try to extract its content
    const childProps = children.props;
    
    // Look for children prop which would contain the actual content
    if (childProps && childProps.children) {
      return <div className="max-w-4xl">{childProps.children}</div>;
    }
  }
  
  // Fallback: render as-is
  return <div className="max-w-4xl">{children}</div>;
};

export default SettingsPageWrapper; 