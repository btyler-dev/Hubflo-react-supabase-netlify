import React from "react";
import { useAuth } from "@/contexts/AuthContext";
import MainLayout from "@/components/layout/MainLayout";
import PageHeader from "@/components/layout/PageHeader";
import {
  Accordion,
  AccordionContent,
  AccordionItem,
  AccordionTrigger,
} from "@/components/ui/accordion";
import { MessageCircle, CreditCard, Settings, Zap, Link } from "lucide-react";

const SupportPage = () => {
  const { userProfile } = useAuth();
  const firstName = userProfile?.full_name?.split(' ')[0] || 'there';

  const faqCategories = [
    {
      title: "Billing & Payments",
      icon: <CreditCard className="h-5 w-5" />,
      questions: [
        {
          question: "Do you offer a free trial or a money-back guarantee?",
          answer: "We don't currently offer a free trial, but we provide a 2-week full money-back guarantee, no questions asked. You can start using Hubflo AI Agents today, and if it's not the right fit, we'll refund you in full."
        },
        {
          question: "How does billing work?",
          answer: "Once you subscribe, you'll be charged immediately, and then automatically on the same date each month. This ensures uninterrupted access to your subscription benefits."
        },
        {
          question: "How do I cancel my subscription and get a refund?",
          answer: "You can manage or cancel your subscription at any time through the billing section, which will direct you to your Stripe subscription management dashboard. If you cancel, you'll continue to have access until the end of your current billing period. If you cancel within the first 14 days, you're eligible for a full refund. Just reach out to us or our AI assistant, and we'll process the cancellation and refund within 24 to 48 hours. We always appreciate any feedback you can provide!"
        },
        {
          question: "Do conversation credits roll over each month?",
          answer: "Conversation limits are set on a monthly basis. For example, if your plan includes 300 conversations per month, that's the maximum number of external conversations your agents can have each month. Internal conversations do not count towards this limit. The conversation count resets every month and does not roll over. If you exceed your limit, you'll need to upgrade your plan for now, but we will soon offer the option to purchase additional conversation credits."
        }
      ]
    },
    {
      title: "Getting Started",
      icon: <Settings className="h-5 w-5" />,
      questions: [
        {
          question: "How to Create Your First Agent",
          answer: `Creating an agent is quick and simple. Here's how to get started:

1. **Train it on your website**
   From the homepage, click **"Train agent for my website."**
   It will automatically scan your site and extract key content. This takes about **one minute**.

2. **Create your agent**
   After training, go to the **Agents** section and click **"New Agent."**

3. **Pick a starting point**
   Choose from our ready-to-use templates:
   - **Lexi** – Ideal for lead capture and website chat
   - **Cori** – Designed for customer support
   - Industry-specific templates – Tailored for your niche
   - Or start completely **from scratch**

4. **Customize your agent**
   Your agent will come pre-configured with access to your website content. From there, you can:
   - Fine-tune the **instructions**
   - Adjust the **tone of voice**
   - Add more **custom knowledge**
   - Enable **skills** like booking calls, routing tickets, and more

That's it — your AI agent is live and ready to help.`
        },
        {
          question: "How complex is it to configure a Hubflo AI Agent?",
          answer: "One of the core benefits of Hubflo AI Agents is how easy they are to configure. The platform isn't complex at all. We offer two pre-configured AI employees already trained for different industries, along with a variety of templates. You can get started in just a few minutes by selecting one of these employees and connecting your website. From there, you can gradually refine and add more behavior, making it powerful yet incredibly easy to use."
        },
        {
          question: "How can Hubflo AI Agents help my business?",
          answer: "Hubflo AI Agents come with two default virtual employees: Lexi and Corey. Lexi is your lead intake specialist, turning website visitors into qualified leads by engaging them, booking appointments, and qualifying prospects on autopilot. Corey is your customer support specialist, answering client questions based on your documents, website, and custom instructions, and seamlessly handing off complex issues to you. Plus, you can create fully custom agents tailored to your industry with our ready-made templates."
        }
      ]
    },
    {
      title: "Customization & Control",
      icon: <Settings className="h-5 w-5" />,
      questions: [
        {
          question: "How customizable are the agents?",
          answer: "You can fully customize your agents in numerous ways. We offer more than 30 different settings, allowing you to tailor the agent's instructions, add custom behaviors, and connect it to your website or external resources like Google. You can also customize the UI by adding your banner, logo, custom colors, and avatars. You can fine-tune the agent's personality, response length, tone, and creativity level. This makes Hubflo AI Agents extremely powerful and still very easy to get started with."
        },
        {
          question: "How can I control what my agent says to my clients?",
          answer: "You have a wide range of options to customize your agents. You can fine-tune instructions, add restrictions to prevent certain topics, and implement custom behaviors—like defining specific responses or actions based on client input. You can also adjust the agent's personality, tone of voice, response length, and more. Plus, you have full visibility into all conversation history, so you can review interactions and refine your agent's behavior until it aligns with your preferences."
        },
        {
          question: "What types of files can I upload to train my agents?",
          answer: "Right now, you can upload PDF, DOC, and TXT files to train your agents. We're also planning to support videos, audio files, and even images in the near future, giving you even more ways to enrich your agent's knowledge."
        }
      ]
    },
    {
      title: "Integrations & Setup",
      icon: <Link className="h-5 w-5" />,
      questions: [
        {
          question: "How to Connect Your Hubflo Agents to Your Hubflo Portal",
          answer: `You can integrate your Hubflo agents with your Hubflo portal in a couple of ways:

1. **Via Zapier**:
   - Use Zapier to create a connection between your Hubflo agent and your Hubflo portal.
   - For example, you can set a trigger for when a conversation is completed, and then automate actions like adding a note to a contact, creating a new record, or updating information seamlessly.

2. **Embedding the Agent in Your Hubflo Portal**:
   - First, make sure Google Tag Manager is integrated with your Hubflo portal. You can find a detailed guide for this in the Hubflo Support Center.
   - Once Google Tag Manager is set up, open your Hubflo agent, click on the "Share" button to get the embed code, and then add that code into Google Tag Manager as a new tag. Finally, publish the changes, and your agent will be live in your portal.`
        },
        {
          question: "Can I integrate my AI agents into my website or Hubflo portal?",
          answer: "Absolutely! We provide you with a custom script that can easily be embedded into your website, whether it's on Wix, WordPress, or a custom site. This will display the agent as an embedded widget on your site. Your agent can also be accessed through a direct URL link. If you're using a Hubflo client portal, you can seamlessly embed the agent via Google Tag Manager to display it as a widget."
        },
        {
          question: "Can I integrate Hubflo AI Agents with my existing tools?",
          answer: "Yes! We offer integration with your existing tools through Zapier using webhooks. When an agent completes a conversation with a client or lead, you'll receive a comprehensive summary that includes all the client or lead information, an AI-generated summary, and next steps. This summary can be sent to your CRM or used to trigger other automations, making it easy to sync with your workflows."
        },
        {
          question: "How do AI agents schedule appointments, and how does the Calendly integration work?",
          answer: "Your AI agents can schedule appointments in two ways.\n\nOption 1: Manual Scheduling – The agent will ask the client for their availability during the conversation and then email you with the details, highlighting that the user wants to schedule a meeting. You can then finalize the appointment from there.\n\nOption 2: Calendly Integration – Simply paste your Calendly link, and the agent will automatically display your scheduling page pre-filled with the lead or client's information. The user just needs to pick a time on your calendar and confirm, making the scheduling process smooth and seamless."
        }
      ]
    },
    {
      title: "Features & Capabilities",
      icon: <Zap className="h-5 w-5" />,
      questions: [
        {
          question: "What makes Hubflo AI Agents unique compared to ChatGPT or other AI solutions?",
          answer: "Unlike ChatGPT, which is designed primarily for internal conversational use and can't interact with your leads or clients, Hubflo AI Agents are specifically built for client-facing interactions. They can be integrated into your website or portal and configured to learn about your business in real-time. They also come with preset templates tailored to your industry, making them far more specialized and adaptable than a generic solution like ChatGPT."
        },
        {
          question: "How do I get notified when an agent interacts with a lead or a client?",
          answer: "At the end of every conversation, you'll receive a comprehensive summary delivered to the email of your choice. Conversations automatically close after 10 minutes of inactivity. The summary includes all collected information, a conversation recap, any tags, and the priority level of the interaction. The AI also flags if any action is required on your end, which you can manage directly from your dashboard. Additionally, you can use our webhook feature to get notifications on platforms like Slack or to send data to your CRM using tools like Zapier, Make, or n8n. It's super easy!"
        },
        {
          question: "What AI model powers Hubflo AI Agents?",
          answer: "Our agents are powered by a combination of the latest OpenAI and Claude models, specifically OpenAI 4.1 and Claude 3.7. These state-of-the-art models exhibit human-like capabilities, ensuring high-quality interactions. While they're pre-configured by default, we plan to offer customization options in the future, giving you even more control."
        }
      ]
    },
    {
      title: "Security & Data",
      icon: <Settings className="h-5 w-5" />,
      questions: [
        {
          question: "How secure is my data with Hubflo AI Agents?",
          answer: "Your data security is our top priority. We don't train our models on your data, and everything is securely hosted. We never share your information with any third parties. Rest assured, your data is safe with us."
        },
        {
          question: "Can I export my data or conversation history?",
          answer: "Yes! While we don't yet provide a direct option to export all your information from the dashboard (though it's planned), you can reach out to our support team. If you need it, we'll provide a full export of all your chat history and conversations upon request."
        },
        {
          question: "Can I have multiple internal users on my account?",
          answer: "Currently, we support only one user per organization. However, in the next 2–3 weeks, we'll be rolling out support for multiple team members. The Starter plan will allow one user, while the Pro plan will include two internal users. You'll also be able to purchase additional seats as needed."
        }
      ]
    }
  ];

  return (
    <MainLayout>
      <PageHeader title="Support" />
      
      <div className="flex-1 overflow-auto">
        {/* Full width banner with same styling as home page */}
        <div className="relative w-full">
          <div className="absolute inset-0 w-screen bg-gradient-to-b from-amber-100 via-amber-50 to-white" style={{left: '50%', transform: 'translateX(-50%)'}}></div>
          <div className="relative px-6 sm:px-12 py-12 pt-20 flex flex-col justify-center items-center overflow-hidden">
            {/* WhatsApp-style Background Pattern Overlay with gradient mask */}
            <div
              style={{
                position: "absolute",
                top: 0,
                left: 0,
                right: 0,
                bottom: 0,
                backgroundImage: `url(https://gvaimfxjrywshlnkxrbi.supabase.co/storage/v1/object/public/image_library/chat_backgrounds/Whatsapp-Style-Background.svg)`,
                backgroundSize: "cover",
                backgroundPosition: "center center",
                backgroundRepeat: "no-repeat",
                opacity: 0.06,
                zIndex: 1,
                pointerEvents: "none",
                filter: "sepia(0.3) saturate(0.8) hue-rotate(20deg)",
                mask: "linear-gradient(to bottom, black, rgba(0,0,0,0.5), transparent)",
                WebkitMask: "linear-gradient(to bottom, black, rgba(0,0,0,0.5), transparent)",
              }}
            />

            <div className="text-center relative z-10">
              <h1 className="text-2xl sm:text-[32px] font-bold mb-4 sm:mb-8 tracking-tight leading-tight">
                How can we help{" "}
                <span className="bg-clip-text text-transparent bg-gradient-to-r from-yellow-500 to-amber-500">
                  {firstName}
                </span>
                ?
              </h1>
              <p className="text-lg text-gray-600 max-w-2xl mx-auto">
                Browse our knowledge base articles below or reach out to Lexi to get help. 
                Lexi will forward your conversation to the Hubflo team who will reach back if necessary in less than 24 hours via email.
              </p>
            </div>
          </div>
        </div>

        <div className="container mx-auto py-6 max-w-4xl">

          {/* FAQ Categories */}
          <div className="space-y-8">
            {faqCategories.map((category, categoryIndex) => (
              <div key={categoryIndex} className="bg-white rounded-3xl shadow-sm border border-gray-100 p-6">
                <div className="flex items-center gap-3 mb-6">
                  {category.icon}
                  <h2 className="text-xl font-semibold text-gray-900">{category.title}</h2>
                </div>
                
                <Accordion type="single" collapsible className="w-full space-y-3">
                  {category.questions.map((faq, questionIndex) => (
                    <AccordionItem
                      key={questionIndex}
                      value={`category-${categoryIndex}-item-${questionIndex}`}
                      className="bg-gray-50 rounded-2xl border border-gray-200 px-4"
                    >
                      <AccordionTrigger className="text-left hover:no-underline py-4 text-base font-medium text-gray-900 hover:text-[#8aa3d9]">
                        {faq.question}
                      </AccordionTrigger>
                      <AccordionContent className="pb-4 text-gray-700 leading-relaxed whitespace-pre-line">
                        {faq.answer}
                      </AccordionContent>
                    </AccordionItem>
                  ))}
                </Accordion>
              </div>
            ))}
          </div>


        </div>
      </div>
    </MainLayout>
  );
};

export default SupportPage; 