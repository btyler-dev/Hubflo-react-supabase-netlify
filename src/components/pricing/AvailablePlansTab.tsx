import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Check, Loader2, X, ShieldCheck, XCircle } from "lucide-react";
import { Plan, Organization } from "@/types/supabase";

interface AvailablePlansTabProps {
  plans: Plan[];
  organization: Organization | null;
  processing: boolean;
  onSubscribe: (planId: string) => void;
  hideRedX?: boolean; // Option to hide red X marks for missing features
  hiddenPlans?: string[]; // Array of plan names to hide
  showGuarantee?: boolean; // Option to show money-back guarantee text
  showDiscountPricing?: boolean; // Option to show discounted pricing with original price crossed out
}

const renderFeature = (
  hasFeature: boolean,
  text: string,
  hideRedX: boolean = false,
) => {
  // If hideRedX is true and feature is not available, don't render the feature at all
  if (hideRedX && !hasFeature) {
    return null;
  }

  return (
    <li className="flex items-start">
      {hasFeature ? (
        <Check className="h-4 w-4 sm:h-5 sm:w-5 text-green-500 mr-2 flex-shrink-0 mt-0.5" />
      ) : (
        <X className="h-4 w-4 sm:h-5 sm:w-5 text-red-500 mr-2 flex-shrink-0 mt-0.5" />
      )}
      <span
        className={`text-sm sm:text-base ${!hasFeature ? "text-gray-500" : ""}`}
      >
        {text}
      </span>
    </li>
  );
};

// Helper function to get custom descriptions
const getCustomDescription = (
  planName: string,
  originalDescription: string,
): string => {
  const lowerName = planName.toLowerCase();
  if (lowerName.includes("starter")) {
    return "All the basics to get started";
  }
  if (lowerName.includes("pro")) {
    return "Smarter agents. More conversations.";
  }
  return originalDescription;
};

// Helper function to determine if a plan is starter (based on name or other criteria)
const isStarterPlan = (plan: Plan): boolean => {
  return (
    plan.name.toLowerCase().includes("starter") || plan.monthly_price === 0
  );
};

// Helper function to get the correct number of max files for a plan
const getMaxFiles = (plan: Plan): number => {
  // Override for Pro plan to show 5 files instead of database value
  if (plan.name.toLowerCase().includes("pro")) {
    return 5;
  }
  return plan.features.max_files;
};

// Helper function to get discounted price for specific plans
const getDiscountedPrice = (plan: Plan): number => {
  const planName = plan.name.toLowerCase();
  if (planName.includes("starter")) {
    return 48;
  }
  if (planName.includes("pro")) {
    return 90;
  }
  // For other plans, calculate 30% discount
  return Math.round(plan.monthly_price * 0.7);
};

const AvailablePlansTab = ({
  plans,
  organization,
  processing,
  onSubscribe,
  hideRedX = false,
  hiddenPlans = [],
  showGuarantee = false,
  showDiscountPricing = false,
}: AvailablePlansTabProps) => {
  // Filter out Business+ plan for now (will enable later) and any additional hidden plans
  const filteredPlans = plans.filter((plan) => {
    const isBusinessPlus =
      plan.name.toLowerCase().includes("business+") ||
      plan.name.toLowerCase().includes("business plus");
    
    // Also filter out regular "Business" plan for now
    const isBusiness = plan.name.toLowerCase() === "business";
    
    const isHiddenPlan = hiddenPlans.some((hiddenPlan) =>
      plan.name.toLowerCase().includes(hiddenPlan.toLowerCase()),
    );
    return !isBusinessPlus && !isBusiness && !isHiddenPlan;
  });

  // Determine grid columns based on number of plans
  const gridCols =
    filteredPlans.length === 2 ? "lg:grid-cols-2" : "lg:grid-cols-3";
  const maxWidth = filteredPlans.length === 2 ? "max-w-4xl mx-auto" : "";

  return (
    <div
      className={`grid grid-cols-1 gap-4 sm:gap-6 md:gap-8 md:grid-cols-2 ${gridCols} ${maxWidth} mb-4`}
    >
      {filteredPlans.map((plan) => (
        <Card
          key={plan.id}
          className={`flex flex-col relative bg-white rounded-3xl shadow-sm border border-gray-100 ${
            organization?.plan_id === plan.id
              ? "ring-2 ring-primary border-primary"
              : ""
          }`}
        >
          {organization?.plan_id === plan.id && (
            <div className="absolute -top-3 left-1/2 transform -translate-x-1/2 bg-primary text-primary-foreground px-3 py-1 rounded-full text-sm font-medium">
              Current Plan
            </div>
          )}
          <CardHeader className="p-4 sm:p-6">
            <CardTitle className="text-xl sm:text-2xl font-bold">
              {plan.name}
            </CardTitle>
            <div className="mt-3 sm:mt-4 flex items-baseline">
              {showDiscountPricing ? (
                <>
                  <span
                    className="text-3xl sm:text-4xl font-bold tracking-tight"
                    style={{ color: "#8aa3d9" }}
                  >
                    ${getDiscountedPrice(plan)}
                  </span>
                  <span className="ml-2 text-3xl text-gray-400 line-through">
                    ${plan.monthly_price}
                  </span>
                  <span className="ml-1 text-lg sm:text-xl text-gray-500">
                    /month
                  </span>
                </>
              ) : (
                <>
                  <span
                    className="text-3xl sm:text-4xl font-bold tracking-tight"
                    style={{ color: "#8aa3d9" }}
                  >
                    ${plan.monthly_price}
                  </span>
                  <span className="ml-1 text-lg sm:text-xl text-gray-500">
                    /month
                  </span>
                </>
              )}
            </div>
            <CardDescription
              className="mt-3 sm:mt-4 text-sm sm:text-base"
              style={{ marginBottom: "1.5rem" }}
            >
              {getCustomDescription(plan.name, plan.description)}
            </CardDescription>

            {/* Subscribe button moved here, right after description */}
            <div style={{ marginTop: "0.5rem" }}>
              <Button
                className="w-full text-sm sm:text-base"
                size="lg"
                onClick={() => onSubscribe(plan.id)}
                disabled={processing || organization?.plan_id === plan.id}
                style={{ backgroundColor: "#8aa3d9", borderColor: "#8aa3d9" }}
                onMouseEnter={(e) => {
                  if (!processing && organization?.plan_id !== plan.id) {
                    e.currentTarget.style.backgroundColor = "#7691d1";
                  }
                }}
                onMouseLeave={(e) => {
                  if (!processing && organization?.plan_id !== plan.id) {
                    e.currentTarget.style.backgroundColor = "#8aa3d9";
                  }
                }}
              >
                {processing ? (
                  <>
                    <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                    Processing...
                  </>
                ) : organization?.plan_id === plan.id ? (
                  "Current Plan"
                ) : (
                  "Redeem offer"
                )}
              </Button>

              {/* Money-back guarantee text - only show if showGuarantee prop is true */}
              {showGuarantee && (
                <div className="space-y-1 mt-2">
                  <div className="flex items-center justify-center">
                    <ShieldCheck
                      className="h-3 w-3 sm:h-4 sm:w-4 mr-1"
                      style={{ color: "#8aa3d9" }}
                    />
                    <span className="text-xs sm:text-sm text-gray-500">
                      Full 14 days money back guarantee
                    </span>
                  </div>
                  <div className="flex items-center justify-center">
                    <XCircle
                      className="h-3 w-3 sm:h-4 sm:w-4 mr-1"
                      style={{ color: "#8aa3d9" }}
                    />
                    <span className="text-xs sm:text-sm text-gray-500">
                      Cancel anytime
                    </span>
                  </div>
                </div>
              )}
            </div>
          </CardHeader>
          <CardContent className="flex-grow p-4 sm:p-6 pt-0">
            <ul className="space-y-2 sm:space-y-3 flex-1">
              {/* Active Agents */}
              {renderFeature(
                plan.features.max_active_agents === null ||
                  plan.features.max_active_agents > 0,
                `${plan.features.max_active_agents === null ? "Unlimited" : plan.features.max_active_agents} Active Agents`,
                hideRedX,
              )}

              {/* Conversations per Month */}
              {renderFeature(
                plan.features.max_conversations_per_month === null ||
                  plan.features.max_conversations_per_month > 0,
                `${
                  plan.features.max_conversations_per_month === null
                    ? "Unlimited"
                    : plan.features.max_conversations_per_month.toLocaleString()
                } Conversations/Month`,
                hideRedX,
              )}

              {/* Training with Files & Text Snippets - Available on all plans */}
              {renderFeature(
                true,
                "Train agents with files & text snippets",
                hideRedX,
              )}

              {/* Files & Storage Combined */}
              {renderFeature(
                true,
                `Up to ${getMaxFiles(plan)} files (Max ${plan.features.max_storage_mb}MB)`,
                hideRedX,
              )}

              {/* Train agents on any website - Available on all plans */}
              {renderFeature(true, "Train agents on any website", hideRedX)}

              {/* AI sentiment analysis - Available on all plans */}
              {renderFeature(true, "AI sentiment analysis ✨", hideRedX)}

              {/* Google/Site Search - Not available on Starter */}
              {renderFeature(
                plan.name.toLowerCase() !== "starter",
                "Agents can search Google or any site",
                hideRedX,
              )}

              {/* Connect to your CRM and 5,000 other tools - Not available on Starter */}
              {renderFeature(
                plan.name.toLowerCase() !== "starter",
                "Connect to your CRM and 5,000 other tools",
                hideRedX,
              )}

              {/* Calendly integration - Not available on Starter */}
              {renderFeature(
                plan.name.toLowerCase() !== "starter",
                "Calendly integration",
                hideRedX,
              )}

              {/* Collect custom information - Moved to bottom */}
              {renderFeature(
                plan.features.can_collect_phone,
                "Collect custom information before a conversation starts",
                hideRedX,
              )}

              {/* Remove branding */}
              {renderFeature(
                plan.features.can_remove_powered_by,
                'Remove "Powered by Hubflo"',
                hideRedX,
              )}
            </ul>
          </CardContent>
        </Card>
      ))}
    </div>
  );
};

export default AvailablePlansTab;
