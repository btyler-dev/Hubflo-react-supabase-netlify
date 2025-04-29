import React from "react";
import { useNavigate } from "react-router-dom";
import { useAuth } from "@/contexts/AuthContext";
import { Shield } from "lucide-react";
import { useToast } from "@/hooks/use-toast";
import ModernPageHeader from "@/components/layout/ModernPageHeader";

interface SuperAdminLayoutProps {
    children: React.ReactNode;
    title: string;
    description?: string;
    actions?: React.ReactNode;
    tabs?: Array<{
        id: string;
        label: string;
        icon?: React.ReactNode;
        badge?: number;
    }>;
    activeTab?: string;
    onTabChange?: (tabId: string) => void;
}

export const SuperAdminLayout: React.FC<SuperAdminLayoutProps> = ({
    children,
    title,
    description,
    actions,
    tabs,
    activeTab,
    onTabChange
}) => {
    // For now, we'll skip the admin check as per the requirements
    // In the future, we can implement proper authorization checks

    // Add the Shield icon to the title
    const headerTitle = (
        <div className="flex items-center">
            <Shield className="h-5 w-5 text-primary mr-2" />
            {title}
        </div>
    );

    return (
        <div className="container mx-auto max-w-7xl bg-white h-full flex flex-col rounded-lg shadow-sm">
            <ModernPageHeader
                title={headerTitle as any}
                tabs={tabs}
                activeTab={activeTab}
                onTabChange={onTabChange}
                actions={actions}
            />

            {description && (
                <div className="px-8 pt-2 pb-4">
                    <p className="text-sm text-muted-foreground">{description}</p>
                </div>
            )}

            <div className="px-8 pb-8 flex-1 overflow-auto">
                {children}
            </div>
        </div>
    );
}; 