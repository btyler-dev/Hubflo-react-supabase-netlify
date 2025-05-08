// @ts-nocheck
import { Body, Container, Head, Heading, Hr, Html, Link, Preview, Section, Text } from 'npm:@react-email/components@0.0.22';
import * as React from 'npm:react@18.3.1';

const ChatCompletedEmail = ({ 
  agentName, 
  clientName, 
  clientEmail, 
  summary, 
  conversationId, 
  organizationName, 
  dashboardUrl,
  formFieldValues = {},
  discoveredValues = {}
}) => {
  return (
    <Html>
      <Head />
      <Preview>Chat Completed with {agentName}</Preview>
      <Body style={main}>
        <Container style={container}>
          <Heading style={h1}>Chat Completed</Heading>
          <Section style={section}>
            <Text style={text}>
              A chat session has been completed with your agent{' '}
              <strong>{agentName}</strong>.
            </Text>
            <Text style={text}>
              <strong>Client Details:</strong><br />
              Name: {clientName}<br />
              Email: {clientEmail}
            </Text>
            <Text style={text}>
              <strong>Conversation Summary:</strong><br />
              {summary}
            </Text>

            {/* Display Form Field Values */}
            {Object.keys(formFieldValues).length > 0 && (
              <>
                <Hr style={hr} />
                <Text style={text}>
                  <strong>Form Fields:</strong>
                </Text>
                {Object.entries(formFieldValues).map(([key, field]) => (
                  <Text key={key} style={formField}>
                    <strong>{field.title}:</strong> {field.value}
                  </Text>
                ))}
              </>
            )}

            {/* Display Discovered Values */}
            {Object.keys(discoveredValues).length > 0 && (
              <>
                <Hr style={hr} />
                <Text style={text}>
                  <strong>Discovered Information:</strong>
                </Text>
                {Object.entries(discoveredValues).map(([key, field]) => (
                  <Text key={key} style={formField}>
                    <strong>{field.title}:</strong> {field.value}
                  </Text>
                ))}
              </>
            )}

            <Hr style={hr} />
            <Text style={text}>
              <Link href={`${dashboardUrl}/conversations/${conversationId}`} style={button}>
                View Full Conversation
              </Link>
            </Text>
          </Section>
          <Hr style={hr} />
          <Text style={footer}>
            This is an automated message from {organizationName}. Please do not reply to this email.
          </Text>
        </Container>
      </Body>
    </Html>
  );
};

// Styles
const main = {
  backgroundColor: "#f6f9fc",
  fontFamily: '-apple-system,BlinkMacSystemFont,"Segoe UI",Roboto,"Helvetica Neue",Ubuntu,sans-serif'
};

const container = {
  backgroundColor: "#ffffff",
  margin: "0 auto",
  padding: "20px 0 48px",
  marginBottom: "64px"
};

const section = {
  padding: "24px"
};

const h1 = {
  color: "#484848",
  fontSize: "24px",
  fontWeight: "600",
  lineHeight: "32px",
  margin: "16px 0",
  padding: "0 24px",
  textAlign: "center"
};

const text = {
  color: "#484848",
  fontSize: "16px",
  lineHeight: "24px",
  margin: "16px 0"
};

const formField = {
  color: "#484848",
  fontSize: "14px",
  lineHeight: "20px",
  margin: "8px 0 8px 16px"
};

const button = {
  backgroundColor: "#5850ec",
  borderRadius: "5px",
  color: "#fff",
  display: "inline-block",
  fontSize: "16px",
  fontWeight: "600",
  lineHeight: "100%",
  margin: "16px 0",
  padding: "12px 24px",
  textDecoration: "none",
  textAlign: "center"
};

const hr = {
  borderColor: "#e6ebf1",
  margin: "20px 0"
};

const footer = {
  color: "#9ba2ab",
  fontSize: "14px",
  lineHeight: "24px",
  textAlign: "center",
  marginTop: "32px"
};

export default ChatCompletedEmail;
