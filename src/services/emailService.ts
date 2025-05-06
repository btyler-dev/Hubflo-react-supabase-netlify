import ChatCompletedEmail from "@/emails/ChatCompletedEmail";
import { Resend } from "resend";

// Initialize Resend with API key from environment variable
const resend = new Resend(import.meta.env.VITE_RESEND_API_KEY);

interface SendChatCompletionEmailParams {
  agentName: string;
  clientName: string;
  clientEmail: string;
  summary: string;
  conversationId: string;
  organizationName: string;
  dashboardUrl: string;
  toEmail: string;
}

export const emailService = {
  async sendChatCompletionEmail({
    agentName,
    clientName,
    clientEmail,
    summary,
    conversationId,
    organizationName,
    dashboardUrl,
    toEmail,
  }: SendChatCompletionEmailParams) {
    try {
      // Send the email using Resend
      const { data, error } = await resend.emails.send({
        from: "notifications@hubflo.app",
        to: toEmail,
        subject: `Chat Completed with ${agentName}`,
        react: ChatCompletedEmail({
          agentName: agentName,
          clientName: clientName,
          clientEmail: clientEmail,
          summary: summary,
          conversationId: conversationId,
          organizationName: organizationName,
          dashboardUrl: dashboardUrl,
        }),
      });

      if (error) {
        console.error("Failed to send email:", error);
        throw error;
      }

      return data;
    } catch (error) {
      console.error("Error sending chat completion email:", error);
      throw error;
    }
  },
};
