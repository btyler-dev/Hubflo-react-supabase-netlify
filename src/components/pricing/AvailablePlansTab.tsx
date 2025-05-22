import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Check, Loader2, X } from "lucide-react";
import { Plan, Organization } from "@/types/supabase";

interface AvailablePlansTabProps {
  plans: Plan[];
  organization: Organization | null;
  processing: boolean;
  onSubscribe: (planId: string) => void;
}

const renderFeature = (hasFeature: boolean, text: string) => (
  <li className="flex items-start">
    {hasFeature ? (
      <Check className="h-5 w-5 text-green-500 mr-2 flex-shrink-0" />
    ) : (
      <X className="h-5 w-5 text-red-500 mr-2 flex-shrink-0" />
    )}
    <span className={!hasFeature ? "text-gray-500" : ""}>{text}</span>
  </li>
);

const AvailablePlansTab = ({
  plans,
  organization,
  processing,
  onSubscribe,
}: AvailablePlansTabProps) => {
  return (
    <>
      <stripe-pricing-table
        pricing-table-id="prctbl_1RRFidCeIY520d3hqjwCkHnS"
        publishable-key="pk_test_51RMTmdCeIY520d3hUfqz1KSHXYYM23Pm25L18B4Hjqcp3tvb65ASb12VTmGGTYqc2ICY5IfPfnKcQL04uPFHWvP7001oVpDPbv"
      ></stripe-pricing-table>
    </>
    // <div className="grid grid-cols-1 gap-8 md:grid-cols-2 lg:grid-cols-4">
    // {/* {plans.map((plan) => (
    //   <Card
    //     key={plan.id}
    //     className={`flex flex-col relative ${
    //       organization?.plan_id === plan.id
    //         ? "ring-2 ring-primary border-primary"
    //         : ""
    //     }`}
    //   >
    //     {organization?.plan_id === plan.id && (
    //       <div className="absolute -top-3 left-1/2 transform -translate-x-1/2 bg-primary text-primary-foreground px-3 py-1 rounded-full text-sm font-medium">
    //         Current Plan
    //       </div>
    //     )}
    //     <CardHeader>
    //       <CardTitle className="text-2xl font-bold">{plan.name}</CardTitle>
    //       <div className="mt-4 flex items-baseline">
    //         <span className="text-4xl font-bold tracking-tight">
    //           ${plan.monthly_price}
    //         </span>
    //         <span className="ml-1 text-xl text-gray-500">/month</span>
    //       </div>
    //       <CardDescription className="mt-4">
    //         {plan.description}
    //       </CardDescription>
    //     </CardHeader>
    //     <CardContent className="flex-grow">
    //       <ul className="space-y-4">
    //         {renderFeature(
    //           plan.features.max_active_agents === null ||
    //             plan.features.max_active_agents > 0,
    //           `${plan.features.max_active_agents === null ? "Unlimited" : plan.features.max_active_agents} Active Agents`
    //         )}
    //         {renderFeature(
    //           plan.features.max_conversations_per_month === null ||
    //             plan.features.max_conversations_per_month > 0,
    //           `${
    //             plan.features.max_conversations_per_month === null
    //               ? "Unlimited"
    //               : plan.features.max_conversations_per_month.toLocaleString()
    //           } Conversations/Month`
    //         )}
    //         {renderFeature(
    //           true,
    //           `${plan.features.max_knowledge_items === null ? "Unlimited" : plan.features.max_knowledge_items} Knowledge Items`
    //         )}
    //         {renderFeature(
    //           true,
    //           `${plan.features.max_files === null ? "Unlimited" : plan.features.max_files} Files`
    //         )}
    //         {renderFeature(true, `${plan.features.max_storage_mb}MB Storage`)}
    //         {renderFeature(
    //           plan.features.can_human_escalation,
    //           "Human Escalation"
    //         )}
    //         {renderFeature(plan.features.can_web_search, "Web Search")}
    //         {renderFeature(
    //           plan.features.can_collect_files,
    //           "File Collection"
    //         )}
    //         {renderFeature(
    //           plan.features.can_collect_phone,
    //           "Phone Collection"
    //         )}
    //         {renderFeature(
    //           plan.features.can_multi_language,
    //           "Multi-language Support"
    //         )}
    //         {renderFeature(
    //           plan.features.can_remove_powered_by,
    //           "Remove Branding"
    //         )}
    //         {renderFeature(plan.features.can_custom_domain, "Custom Domain")}
    //         {renderFeature(
    //           plan.features.has_custom_onboarding,
    //           "Custom Onboarding"
    //         )}
    //       </ul>
    //     </CardContent>
    //     <CardFooter>
    //       <Button
    //         className="w-full"
    //         size="lg"
    //         onClick={() => onSubscribe(plan.id)}
    //         disabled={processing || organization?.plan_id === plan.id}
    //       >
    //         {processing ? (
    //           <>
    //             <Loader2 className="mr-2 h-4 w-4 animate-spin" />
    //             Processing...
    //           </>
    //         ) : organization?.plan_id === plan.id ? (
    //           "Current Plan"
    //         ) : (
    //           "Subscribe"
    //         )}
    //       </Button>
    //     </CardFooter>
    //   </Card>
    // ))} */}
    // </div>
  );
};

export default AvailablePlansTab;
