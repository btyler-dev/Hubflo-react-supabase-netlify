import ChatCompletedEmail from "@/emails/ChatCompletedEmail";
import { Resend } from "resend";

// Initialize Resend with API key from environment variable if available
const apiKey = import.meta.env.VITE_RESEND_API_KEY;
// Create a dummy Resend instance or a real one depending on API key availability
const resend = apiKey ? new Resend(apiKey) : null;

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
      // Check if Resend is properly initialized
      if (!resend) {
        console.warn("Resend API key is missing. Email sending is disabled.");
        return { id: "email-sending-disabled" };
      }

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
