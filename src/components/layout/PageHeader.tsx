import React, { useState, useEffect } from "react";
import { Button } from "@/components/ui/button";
import { useNavigate } from "react-router-dom";
import { useAuth } from "@/contexts/AuthContext";
import { supabase } from "@/lib/supabase";
import { Tables } from "@/types/database.types";

type PageHeaderProps = {
  title: string;
  subtitle?: string | JSX.Element;
  children?: React.ReactNode;
};

type PlanRow = Tables<"plans">;

const PageHeader: React.FC<PageHeaderProps> = ({
  title,
  subtitle,
  children,
}) => {
  const navigate = useNavigate();
  const { organization } = useAuth();
  const [plans, setPlans] = useState<PlanRow[]>([]);

  useEffect(() => {
    if (organization?.id) {
      supabase
        .from("plans")
        .select("*")
        .then(({ data, error }) => {
          if (error) {
            console.error("Error fetching plans:", error);
            return;
          }
          setPlans(data || []);
        });
    }
  }, [organization?.id]);

  const currentPlan = plans.find((p) => p.id === organization?.plan_id);
  const isBusinessPlus = currentPlan?.stripe_price_id === "price_business_plus";

  return (
    <div className="sticky top-0 z-50 w-full bg-white border-b border-gray-200 py-3 px-6 flex items-center justify-between">
      <div className="flex items-center gap-2">
        <h1 className="text-lg font-medium">{title}</h1>
        {subtitle && (
          <span className="text-sm text-muted-foreground">{subtitle}</span>
        )}
      </div>
      <div className="flex items-center gap-2">
        {children}
        {!isBusinessPlus && (
          <Button
            size="sm"
            className="bg-[#ecb22d] hover:bg-[#ecb22d]/90 text-white border-0"
            onClick={() => navigate("/pricing")}
          >
            Upgrade
          </Button>
        )}
        {/* Temporarily removed gift emoji button
        <Button
          variant="ghost"
          size="icon"
          className="text-2xl hover:bg-transparent p-0"
        >
          🎁
        </Button>
        */}
      </div>
    </div>
  );
};

export default PageHeader;
