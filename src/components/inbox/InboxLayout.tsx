
import { ReactNode } from "react";

interface InboxLayoutProps {
  conversationList: ReactNode;
  conversationDetails: ReactNode;
}

const InboxLayout = ({ conversationList, conversationDetails }: InboxLayoutProps) => {
  return (
    <div className="flex flex-col h-[calc(100vh-120px)]">
      <h1 className="text-2xl font-bold mb-4">Inbox</h1>
      <div className="flex flex-1 overflow-hidden border rounded-lg shadow-sm">
        <div className="w-1/3 border-r">
          {conversationList}
        </div>
        <div className="w-2/3">
          {conversationDetails}
        </div>
      </div>
    </div>
  );
};

export default InboxLayout;
