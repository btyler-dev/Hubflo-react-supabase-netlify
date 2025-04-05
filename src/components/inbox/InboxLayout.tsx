
import { ReactNode } from "react";

interface InboxLayoutProps {
  conversationList: ReactNode;
  conversationDetails: ReactNode;
}

const InboxLayout = ({ conversationList, conversationDetails }: InboxLayoutProps) => {
  return (
    <div className="flex flex-col h-full">
      <h1 className="text-2xl font-bold p-4 text-foreground">Inbox</h1>
      <div className="flex flex-1 overflow-hidden">
        <div className="w-2/5 border-r min-w-[350px] max-w-[500px] overflow-hidden">
          {conversationList}
        </div>
        <div className="flex-1 overflow-hidden">
          {conversationDetails}
        </div>
      </div>
    </div>
  );
};

export default InboxLayout;
