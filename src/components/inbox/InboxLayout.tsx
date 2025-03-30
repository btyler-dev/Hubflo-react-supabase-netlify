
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
        <div className="w-1/3 border-r min-w-[250px] max-w-[350px] overflow-hidden">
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
