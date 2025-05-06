// @ts-nocheck
import { Body, Container, Head, Heading, Hr, Html, Link, Preview, Section, Text } from 'npm:@react-email/components@0.0.22';
import * as React from 'npm:react@18.3.1';
const ChatCompletedEmail = ({ agentName, clientName, clientEmail, summary, conversationId, organizationName, dashboardUrl })=>{
  return /*#__PURE__*/ React.createElement(Html, null, /*#__PURE__*/ React.createElement(Head, null), /*#__PURE__*/ React.createElement(Preview, null, "Chat Completed with ", agentName), /*#__PURE__*/ React.createElement(Body, {
    style: main
  }, /*#__PURE__*/ React.createElement(Container, {
    style: container
  }, /*#__PURE__*/ React.createElement(Heading, {
    style: h1
  }, "Chat Completed"), /*#__PURE__*/ React.createElement(Section, {
    style: section
  }, /*#__PURE__*/ React.createElement(Text, {
    style: text
  }, "A chat session has been completed with your agent", " ", /*#__PURE__*/ React.createElement("strong", null, agentName), "."), /*#__PURE__*/ React.createElement(Text, {
    style: text
  }, /*#__PURE__*/ React.createElement("strong", null, "Client Details:"), /*#__PURE__*/ React.createElement("br", null), "Name: ", clientName, /*#__PURE__*/ React.createElement("br", null), "Email: ", clientEmail), /*#__PURE__*/ React.createElement(Text, {
    style: text
  }, /*#__PURE__*/ React.createElement("strong", null, "Conversation Summary:"), /*#__PURE__*/ React.createElement("br", null), summary), /*#__PURE__*/ React.createElement(Hr, {
    style: hr
  }), /*#__PURE__*/ React.createElement(Text, {
    style: text
  }, /*#__PURE__*/ React.createElement(Link, {
    href: `${dashboardUrl}/conversations/${conversationId}`,
    style: button
  }, "View Full Conversation"))), /*#__PURE__*/ React.createElement(Hr, {
    style: hr
  }), /*#__PURE__*/ React.createElement(Text, {
    style: footer
  }, "This is an automated message from ", organizationName, ". Please do not reply to this email."))));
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
