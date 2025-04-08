
import { ReactNode } from "react";

interface InboxLayoutProps {
  conversationList: ReactNode;
  conversationDetails: ReactNode;
  formFields?: ReactNode; // Add optional form fields column
}

const InboxLayout = ({ conversationList, conversationDetails, formFields }: InboxLayoutProps) => {
  return (
    <div className="flex flex-col h-screen overflow-hidden bg-white">
      <h1 className="text-2xl font-bold p-4 text-[#060520]">Inbox</h1>
      <div className="flex flex-1 overflow-hidden">
        <div className="w-1/3 border-r overflow-hidden flex">
          {conversationList}
        </div>
        <div className="flex-1 overflow-hidden border-r">
          {conversationDetails}
        </div>
        {formFields && (
          <div className="w-1/5 overflow-hidden bg-[#fafbfc]">
            {formFields}
          </div>
        )}
      </div>
    </div>
  );
};

export default InboxLayout;
