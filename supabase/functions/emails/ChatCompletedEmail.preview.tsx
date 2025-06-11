import { Body, Container, Head, Heading, Hr, Html, Link, Preview, Section, Text } from '@react-email/components';
import * as React from 'react';

const ChatCompletedEmail = ({ 
  agentName, 
  clientName, 
  clientEmail, 
  clientPhone,
  summary, 
  conversationId, 
  organizationName,
  organizationLogoUrl,
  dashboardUrl,
  formFieldValues = {},
  discoveredValues = {},
  preSessionFields = {},
  conversationAnalytics = {},
  messageCount = 0,
  completedAt
}) => {
  // Provide fallback values for potentially undefined props
  const safeAgentName = agentName || "Demo Agent";
  const safeClientName = clientName || "John Doe";
  const safeClientEmail = clientEmail || "john.doe@example.com";
  const safeClientPhone = clientPhone || "+1 (555) 123-4567";
  const safeSummary = summary || "This is a sample conversation summary showing how the agent helped the client with their inquiry. The conversation covered multiple topics and resulted in a successful resolution.";
  const safeConversationId = conversationId || "sample-conversation-id";
  const safeOrganizationName = organizationName || "Demo Organization";
  const safeHubfloLogoUrl = "https://gvaimfxjrywshlnkxrbi.supabase.co/storage/v1/object/public/image_library/public_images/logo%20horizontal%20white%20agents.svg";
  const safeDashboardUrl = dashboardUrl || "https://app.hubflo.app";
  const safeMessageCount = messageCount || 12;
  const safeCompletedAt = completedAt || new Date().toISOString();

  // Helper function to format date
  const formatDate = (dateString) => {
    if (!dateString) return "Not available";
    try {
      return new Date(dateString).toLocaleDateString('en-US', {
        year: 'numeric',
        month: 'long',
        day: 'numeric',
        hour: '2-digit',
        minute: '2-digit'
      });
    } catch {
      return "Not available";
    }
  };

  // Helper function to get priority badge style
  const getPriorityStyle = (priority) => {
    const baseStyle = {
      display: 'inline-block',
      padding: '4px 8px',
      borderRadius: '4px',
      fontSize: '12px',
      fontWeight: '600',
      textTransform: 'uppercase',
      letterSpacing: '0.5px'
    };

    switch(priority?.toLowerCase()) {
      case 'urgent':
        return { ...baseStyle, backgroundColor: '#fef2f2', color: '#dc2626' };
      case 'high':
        return { ...baseStyle, backgroundColor: '#fff7ed', color: '#ea580c' };
      case 'medium':
        return { ...baseStyle, backgroundColor: '#fefce8', color: '#ca8a04' };
      case 'low':
        return { ...baseStyle, backgroundColor: '#f0fdf4', color: '#16a34a' };
      default:
        return { ...baseStyle, backgroundColor: '#f8fafc', color: '#64748b' };
    }
  };

  // Helper function to get sentiment style
  const getSentimentStyle = (sentiment) => {
    const baseStyle = {
      display: 'inline-block',
      padding: '4px 8px',
      borderRadius: '4px',
      fontSize: '12px',
      fontWeight: '600',
      textTransform: 'capitalize'
    };

    switch(sentiment?.toLowerCase()) {
      case 'positive':
        return { ...baseStyle, backgroundColor: '#f0fdf4', color: '#16a34a' };
      case 'negative':
        return { ...baseStyle, backgroundColor: '#fef2f2', color: '#dc2626' };
      case 'neutral':
        return { ...baseStyle, backgroundColor: '#f0f9ff', color: '#2563eb' };
      default:
        return { ...baseStyle, backgroundColor: '#f8fafc', color: '#64748b' };
    }
  };

  return (
    <Html>
      <Head>
        <meta name="viewport" content="width=device-width, initial-scale=1.0" />
        <meta httpEquiv="Content-Type" content="text/html; charset=UTF-8" />
        <style>{`
          @media only screen and (max-width: 600px) {
            .container {
              width: 100% !important;
              margin: 0 !important;
              border-radius: 0 !important;
            }
            .stats-grid {
              grid-template-columns: repeat(2, 1fr) !important;
              gap: 12px !important;
            }
            .client-info-grid {
              grid-template-columns: 1fr !important;
              gap: 8px !important;
            }
            .section {
              padding: 16px !important;
            }
            .header-section {
              padding: 24px 16px !important;
            }
            .stats-section {
              padding: 16px !important;
            }
            .action-section {
              padding: 16px !important;
            }
            .footer {
              padding: 16px !important;
            }
            .logo {
              height: 32px !important;
            }
            .h1 {
              font-size: 24px !important;
            }
            .subtitle {
              font-size: 14px !important;
            }
            .section-title {
              font-size: 16px !important;
            }
            .tags-container {
              justify-content: center !important;
            }
          }
          
          @media only screen and (max-width: 480px) {
            .stats-grid {
              grid-template-columns: 1fr !important;
            }
            .stat-item {
              padding: 12px !important;
              background-color: #f8fafc !important;
              border-radius: 6px !important;
              border: 1px solid #e2e8f0 !important;
            }
          }
        `}</style>
      </Head>
      <Preview>Chat Completed: {safeClientName} - {safeOrganizationName}</Preview>
      <Body style={main}>
        <Container style={container} className="container">
          {/* Header Section */}
          <Section style={headerSection} className="header-section">
            <div style={{ marginBottom: "16px" }}>
              <img 
                src={safeHubfloLogoUrl} 
                alt="Hubflo Agents"
                className="logo"
                style={{
                  height: "40px",
                  width: "auto",
                  maxWidth: "200px",
                  objectFit: "contain"
                }}
              />
            </div>
            <Heading style={h1} className="h1">💬 Chat Completed</Heading>
            <Text style={subtitle} className="subtitle">
              {safeAgentName} has completed a conversation
            </Text>
          </Section>

          {/* Quick Stats Section */}
          <Section style={statsSection} className="stats-section">
            <div style={statsGrid} className="stats-grid">
              <div style={statItem}>
                <Text style={statLabel}>Messages</Text>
                <Text style={statValue}>{safeMessageCount}</Text>
              </div>
              <div style={statItem}>
                <Text style={statLabel}>Priority</Text>
                                 <div style={getPriorityStyle((conversationAnalytics as any)?.priority || 'high')}>
                   {(conversationAnalytics as any)?.priority || 'High'}
                </div>
              </div>
              <div style={statItem}>
                <Text style={statLabel}>Sentiment</Text>
                <div style={getSentimentStyle(conversationAnalytics?.sentiment || 'positive')}>
                  {conversationAnalytics?.sentiment || 'Positive'}
                </div>
              </div>
              <div style={statItem}>
                <Text style={statLabel}>Time Saved</Text>
                <Text style={statValue}>
                  {conversationAnalytics?.estimated_time_saved ? 
                    `${conversationAnalytics.estimated_time_saved}m` : '12m'}
                </Text>
              </div>
            </div>
          </Section>

          {/* Client Information Section */}
          <Section style={section}>
            <Heading style={sectionTitle}>👤 Client Information</Heading>
            <div style={clientInfoGrid}>
              <div style={infoItem}>
                <Text style={infoLabel}>Name:</Text>
                <Text style={infoValue}>{safeClientName}</Text>
              </div>
              <div style={infoItem}>
                <Text style={infoLabel}>Email:</Text>
                <Text style={infoValue}>{safeClientEmail}</Text>
              </div>
              <div style={infoItem}>
                <Text style={infoLabel}>Phone:</Text>
                <Text style={infoValue}>{safeClientPhone}</Text>
              </div>
              <div style={infoItem}>
                <Text style={infoLabel}>Type:</Text>
                <Text style={infoValue}>
                  {conversationAnalytics?.user_type ? 
                    conversationAnalytics.user_type.charAt(0).toUpperCase() + conversationAnalytics.user_type.slice(1) : 
                    'Lead'
                  }
                </Text>
              </div>
              <div style={infoItem}>
                <Text style={infoLabel}>Completed:</Text>
                <Text style={infoValue}>{formatDate(safeCompletedAt)}</Text>
              </div>
            </div>
          </Section>

          {/* Pre-Session Information */}
          {Object.keys(preSessionFields).length > 0 && (
            <Section style={section}>
              <Heading style={sectionTitle}>📝 Pre-Chat Information</Heading>
              <div style={fieldsContainer}>
                {Object.entries(preSessionFields).map(([key, value]) => (
                  value && value !== 'null' && value !== '' && key !== '_timestamp' && (
                    <div key={key} style={preSessionField}>
                      <Text style={fieldTitle}>
                        {key.replace(/_/g, ' ').replace(/\b\w/g, l => l.toUpperCase())}:
                      </Text>
                      <Text style={fieldValue}>{String(value)}</Text>
                    </div>
                  )
                ))}
              </div>
            </Section>
          )}

          {/* Conversation Summary */}
          <Section style={section}>
            <Heading style={sectionTitle}>📄 Conversation Summary</Heading>
            <div style={summaryContainer}>
              <Text style={summaryText}>
                {safeSummary}
              </Text>
            </div>
            
            {/* Intent and Next Steps */}
            {(conversationAnalytics?.intent || conversationAnalytics?.next_step) && (
              <div style={analyticsGrid}>
                {conversationAnalytics?.intent && (
                  <div style={analyticsItem}>
                    <Text style={analyticsLabel}>Intent:</Text>
                    <Text style={analyticsValue}>{conversationAnalytics.intent}</Text>
                  </div>
                )}
                {conversationAnalytics?.next_step && (
                  <div style={analyticsItem}>
                    <Text style={analyticsLabel}>Next Steps:</Text>
                    <Text style={analyticsValue}>{conversationAnalytics.next_step}</Text>
                  </div>
                )}
              </div>
            )}
          </Section>

          {/* Form Fields Section */}
          {Object.keys(formFieldValues).length > 0 && (
            <Section style={section}>
              <Heading style={sectionTitle}>📋 Form Fields</Heading>
              <div style={fieldsContainer}>
                {Object.entries(formFieldValues).map(([key, field]) => (
                  <div key={key} style={formField}>
                    <Text style={fieldTitle}>{field.title}:</Text>
                    <Text style={fieldValue}>{field.value}</Text>
                  </div>
                ))}
              </div>
            </Section>
          )}

          {/* Discovered Information */}
          {Object.keys(discoveredValues).length > 0 && (
            <Section style={section}>
              <Heading style={sectionTitle}>🔍 Discovered Information</Heading>
              <div style={fieldsContainer}>
                {Object.entries(discoveredValues).map(([key, field]) => (
                  <div key={key} style={discoveredField}>
                    <Text style={fieldTitle}>{field.title}:</Text>
                    <Text style={fieldValue}>{field.value}</Text>
                  </div>
                ))}
              </div>
            </Section>
          )}

          {/* Tags Section */}
          {conversationAnalytics?.tags && conversationAnalytics.tags.length > 0 && (
            <Section style={section}>
              <Heading style={sectionTitle}>🏷️ Tags</Heading>
              <div style={tagsContainer}>
                {conversationAnalytics.tags.map((tag, index) => (
                  <span key={index} style={tagStyle}>
                    {tag}
                  </span>
                ))}
              </div>
            </Section>
          )}

          {/* Action Button */}
          <Section style={actionSection}>
            <Link 
              href={`${safeDashboardUrl}/conversations/${safeConversationId}`} 
              style={actionButton}
            >
              View Full Conversation →
            </Link>
          </Section>

          {/* Footer */}
          <Hr style={hr} />
          <Text style={footer}>
            This is an automated notification from {safeOrganizationName}.<br />
            You're receiving this because you have email notifications enabled for your agent.
          </Text>
        </Container>
      </Body>
    </Html>
  );
};

// Enhanced Styles (same as the main template)
const main = {
  backgroundColor: "#f8fafc",
  fontFamily: '-apple-system,BlinkMacSystemFont,"Segoe UI",Roboto,"Helvetica Neue",Ubuntu,sans-serif',
  padding: "20px 0"
};

const container = {
  backgroundColor: "#ffffff",
  margin: "0 auto",
  padding: "0",
  marginBottom: "32px",
  borderRadius: "12px",
  boxShadow: "0 4px 6px -1px rgba(0, 0, 0, 0.1)",
  overflow: "hidden",
  maxWidth: "600px"
};

const headerSection = {
  backgroundColor: "#0f0f23",
  padding: "32px 24px",
  textAlign: "center" as const
};

const h1 = {
  color: "#ffffff",
  fontSize: "28px",
  fontWeight: "700",
  lineHeight: "1.2",
  margin: "0 0 8px 0"
};

const subtitle = {
  color: "#e0e7ff",
  fontSize: "16px",
  margin: "0",
  fontWeight: "400"
};

const statsSection = {
  backgroundColor: "#fafbfc",
  padding: "24px",
  borderBottom: "1px solid #e2e8f0"
};

const statsGrid = {
  display: "grid",
  gridTemplateColumns: "repeat(4, 1fr)",
  gap: "16px"
};

const statItem = {
  textAlign: "center"
};

const statLabel = {
  fontSize: "12px",
  color: "#64748b",
  margin: "0 0 4px 0",
  fontWeight: "500"
};

const statValue = {
  fontSize: "18px",
  color: "#1e293b",
  margin: "0",
  fontWeight: "700"
};

const section = {
  padding: "24px"
};

const sectionTitle = {
  color: "#1e293b",
  fontSize: "18px",
  fontWeight: "600",
  margin: "0 0 16px 0",
  borderBottom: "2px solid #e2e8f0",
  paddingBottom: "8px"
};

const clientInfoGrid = {
  display: "grid",
  gridTemplateColumns: "repeat(2, 1fr)",
  gap: "12px"
};

const infoItem = {
  display: "flex",
  alignItems: "center",
  gap: "8px"
};

const infoLabel = {
  fontSize: "14px",
  color: "#64748b",
  fontWeight: "500",
  margin: "0",
  minWidth: "60px"
};

const infoValue = {
  fontSize: "14px",
  color: "#1e293b",
  margin: "0",
  fontWeight: "400"
};

const summaryContainer = {
  backgroundColor: "#f8fafc",
  padding: "16px",
  borderRadius: "8px",
  borderLeft: "4px solid #0f0f23"
};

const summaryText = {
  fontSize: "14px",
  color: "#374151",
  lineHeight: "1.6",
  margin: "0"
};

const analyticsGrid = {
  display: "grid",
  gridTemplateColumns: "1fr",
  gap: "12px",
  marginTop: "16px"
};

const analyticsItem = {
  backgroundColor: "#fff",
  padding: "12px",
  borderRadius: "6px",
  border: "1px solid #e2e8f0"
};

const analyticsLabel = {
  fontSize: "12px",
  color: "#64748b",
  fontWeight: "500",
  margin: "0 0 4px 0"
};

const analyticsValue = {
  fontSize: "14px",
  color: "#1e293b",
  margin: "0",
  fontWeight: "400"
};

const fieldsContainer = {
  display: "grid",
  gap: "12px"
};

const formField = {
  backgroundColor: "#f1f5f9",
  padding: "12px",
  borderRadius: "6px",
  border: "1px solid #cbd5e1"
};

const preSessionField = {
  backgroundColor: "#eff6ff",
  padding: "12px",
  borderRadius: "6px",
  border: "1px solid #bfdbfe"
};

const discoveredField = {
  backgroundColor: "#faf5ff",
  padding: "12px",
  borderRadius: "6px",
  border: "1px solid #d8b4fe"
};

const fieldTitle = {
  fontSize: "12px",
  color: "#4b5563",
  fontWeight: "600",
  margin: "0 0 4px 0"
};

const fieldValue = {
  fontSize: "14px",
  color: "#1f2937",
  margin: "0",
  fontWeight: "400",
  wordBreak: "break-word"
};

const tagsContainer = {
  display: "flex",
  flexWrap: "wrap",
  gap: "8px"
};

const tagStyle = {
  backgroundColor: "#e2e8f0",
  color: "#475569",
  padding: "4px 8px",
  borderRadius: "4px",
  fontSize: "12px",
  fontWeight: "500"
};

const actionSection = {
  padding: "24px",
  textAlign: "center",
  backgroundColor: "#fafbfc"
};

const actionButton = {
  backgroundColor: "#0f0f23",
  color: "#ffffff",
  padding: "12px 24px",
  borderRadius: "8px",
  textDecoration: "none",
  fontSize: "16px",
  fontWeight: "600",
  display: "inline-block"
};

const hr = {
  borderColor: "#e2e8f0",
  margin: "0"
};

const footer = {
  color: "#64748b",
  fontSize: "12px",
  lineHeight: "1.5",
  textAlign: "center",
  padding: "24px",
  backgroundColor: "#f8fafc"
};

// Enhanced sample data for preview
const sampleProps = {
  agentName: "Customer Success Agent",
  clientName: "Sarah Johnson",
  clientEmail: "sarah.johnson@techcorp.com",
  clientPhone: "+1 (555) 987-6543",
  summary: "Customer had questions about our enterprise pricing plans and implementation timeline. After discussing their team size (50+ users) and specific requirements, I provided detailed information about our Enterprise plan. The customer is interested in a demo and wants to schedule a call with our solutions architect. No immediate issues reported - very positive interaction.",
  conversationId: "conv_abc123def456",
  organizationName: "HubFlo Solutions",
  organizationLogoUrl: "https://gvaimfxjrywshlnkxrbi.supabase.co/storage/v1/object/public/image_library/public_images/logo%20horizontal%20white%20agents.svg",
  dashboardUrl: "https://app.hubflo.app",
  formFieldValues: {
    company_size: { title: "Company Size", value: "51-200 employees", type: "select" },
    budget_range: { title: "Budget Range", value: "$10,000 - $25,000", type: "select" },
    timeline: { title: "Implementation Timeline", value: "Within 3 months", type: "text" },
    main_pain_point: { title: "Main Pain Point", value: "Manual customer service processes", type: "textarea" }
  },
  discoveredValues: {
    industry: { title: "Industry", value: "Technology/SaaS", type: "discovered" },
    current_solution: { title: "Current Solution", value: "Zendesk", type: "discovered" },
    decision_maker: { title: "Decision Maker", value: "Head of Customer Success", type: "discovered" }
  },
  preSessionFields: {
    lead_source: "Website Chat Widget",
    utm_campaign: "Q1_Enterprise_Campaign",
    previous_customer: "No",
    contact_preference: "Email"
  },
  conversationAnalytics: {
    priority: "high",
    sentiment: "positive", 
    intent: "Product Information / Pricing Inquiry",
    next_step: "Schedule enterprise demo call with solutions architect",
    user_type: "lead",
    estimated_time_saved: 12,
    tags: ["Enterprise", "Pricing", "Demo Request", "High Value"]
  },
  messageCount: 18,
  completedAt: new Date().toISOString()
};

// Export with enhanced sample data for preview
export default () => <ChatCompletedEmail {...sampleProps} />; 