
import { ReactNode } from "react";

interface InboxLayoutProps {
  conversationList: ReactNode;
  conversationDetails: ReactNode;
}

const InboxLayout = ({ conversationList, conversationDetails }: InboxLayoutProps) => {
  return (
    <div className="flex flex-col h-[calc(100vh-80px)]">
      <h1 className="text-2xl font-bold p-4">Inbox</h1>
      <div className="flex flex-1 overflow-hidden">
        <div className="w-1/3 border-r min-w-[250px]">
          {conversationList}
        </div>
        <div className="w-2/3 overflow-hidden">
          {conversationDetails}
        </div>
      </div>
    </div>
  );
};

export default InboxLayout;
